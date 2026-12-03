package launcher

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"hash/fnv"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"time"

	"antigravity-zh/assets"
	"antigravity-zh/internal/fsutil"
	"antigravity-zh/internal/inspector"
	"antigravity-zh/internal/minijson"
)

type RuntimePaths struct {
	HookPath             string
	I18nRendererPath     string
	SkinRendererPath     string
	ThemeRendererPath    string
	SettingsRendererPath string
	DictPath             string
	UserDataDir          string
}

// SyncRuntimeFiles materializes embedded JS hooks and merged dictionary into runtimeDir.
// Warm launches use a lightweight stamp check to skip inflate, JSON merge, and full file reads.
func SyncRuntimeFiles(runtimeDir, externalDictPath string) (RuntimePaths, error) {
	if err := os.MkdirAll(runtimeDir, 0o700); err != nil {
		return RuntimePaths{}, fmt.Errorf("create runtime dir: %w", err)
	}
	if runtime.GOOS != "windows" {
		_ = os.Chmod(runtimeDir, 0o700)
	}

	paths := RuntimePaths{
		HookPath:             filepath.Join(runtimeDir, assets.FileHookJS),
		I18nRendererPath:     filepath.Join(runtimeDir, assets.FileI18nRendererJS),
		SkinRendererPath:     filepath.Join(runtimeDir, assets.FileSkinRendererJS),
		ThemeRendererPath:    filepath.Join(runtimeDir, assets.FileThemeRendererJS),
		SettingsRendererPath: filepath.Join(runtimeDir, assets.FileSettingsRendererJS),
		DictPath:             filepath.Join(runtimeDir, assets.FileDefaultDictJSON),
	}

	outPaths := []string{
		paths.HookPath,
		paths.I18nRendererPath,
		paths.SkinRendererPath,
		paths.ThemeRendererPath,
		paths.SettingsRendererPath,
		paths.DictPath,
	}

	stampPath := filepath.Join(runtimeDir, "runtime_stamp.json")
	bundleFP := assets.BundleFingerprint() + "|merge-v" + dictMergeVersion
	extBytes, extSig, err := readExternalDict(externalDictPath)
	if err != nil {
		return RuntimePaths{}, fmt.Errorf("read external dict: %w", err)
	}

	if runtimeStampMatches(stampPath, bundleFP, extSig, outPaths) {
		return paths, nil
	}

	bundled, err := assets.ExtractRuntimeAssets()
	if err != nil {
		return RuntimePaths{}, fmt.Errorf("extract runtime assets: %w", err)
	}

	mergedDict, err := buildMergedDict(bundled[assets.FileDefaultDictJSON], externalDictPath, extBytes)
	if err != nil {
		return RuntimePaths{}, fmt.Errorf("build dictionary: %w", err)
	}

	files := []struct {
		path string
		data []byte
	}{
		{paths.HookPath, bundled[assets.FileHookJS]},
		{paths.I18nRendererPath, bundled[assets.FileI18nRendererJS]},
		{paths.SkinRendererPath, bundled[assets.FileSkinRendererJS]},
		{paths.ThemeRendererPath, bundled[assets.FileThemeRendererJS]},
		{paths.SettingsRendererPath, bundled[assets.FileSettingsRendererJS]},
		{paths.DictPath, mergedDict},
	}

	for _, f := range files {
		if len(f.data) == 0 {
			return RuntimePaths{}, fmt.Errorf("missing embedded runtime asset for %s", filepath.Base(f.path))
		}
		if err := writeIfChanged(f.path, f.data); err != nil {
			return RuntimePaths{}, err
		}
	}
	writeRuntimeStamp(stampPath, bundleFP, extSig, outPaths)
	return paths, nil
}

// dictMergeVersion must change whenever buildMergedDict's output for the same inputs changes,
// so warm launches regenerate the merged dictionary instead of trusting a stale stamp.
const dictMergeVersion = "2"

// readExternalDict reads the optional external dictionary once and computes a size+mtime+content
// signature from the exact bytes read, avoiding a double-read and TOCTOU between stamp check and merge.
// Missing paths, empty paths, and directories are ignored (returning nil bytes and empty signature).
func readExternalDict(path string) ([]byte, string, error) {
	if path == "" {
		return nil, "", nil
	}
	f, err := os.Open(path)
	if err != nil {
		if errors.Is(err, os.ErrNotExist) {
			return nil, "", nil
		}
		return nil, "", err
	}
	defer f.Close()

	info, err := f.Stat()
	if err != nil {
		return nil, "", err
	}
	if info.IsDir() {
		return nil, "", nil
	}
	data, err := io.ReadAll(f)
	if err != nil {
		return nil, "", err
	}
	h := fnv.New64a()
	_, _ = h.Write(data)
	sig := fmt.Sprintf("%d:%d:%016x", len(data), info.ModTime().UnixNano(), h.Sum64())
	return data, sig, nil
}

func statFileSig(path string) string {
	if path == "" {
		return ""
	}
	info, err := os.Stat(path)
	if err != nil || info.IsDir() {
		return ""
	}
	return fmt.Sprintf("%d:%d", info.Size(), info.ModTime().UnixNano())
}

func runtimeStampMatches(stampPath, bundleFP, extSig string, outPaths []string) bool {
	raw, err := os.ReadFile(stampPath)
	if err != nil {
		return false
	}
	obj, err := minijson.ParseObject(raw)
	if err != nil {
		return false
	}
	if fp, _ := obj.GetString("bundle"); fp != bundleFP {
		return false
	}
	if es, _ := obj.GetString("extDict"); es != extSig {
		return false
	}
	filesObj, ok := obj.GetObject("files")
	if !ok || len(filesObj.Fields) != len(outPaths) {
		return false
	}
	for _, p := range outPaths {
		want, ok := filesObj.GetString(filepath.Base(p))
		if !ok || want == "" {
			return false
		}
		if statFileSig(p) != want {
			return false
		}
	}
	return true
}

func writeRuntimeStamp(stampPath, bundleFP, extSig string, outPaths []string) {
	fileFields := make([]minijson.Field, 0, len(outPaths))
	for _, p := range outPaths {
		sig := statFileSig(p)
		if sig == "" {
			return
		}
		fileFields = append(fileFields, minijson.Field{Key: filepath.Base(p), Value: sig})
	}
	stampObj := &minijson.Object{
		Fields: []minijson.Field{
			{Key: "bundle", Value: bundleFP},
			{Key: "extDict", Value: extSig},
			{Key: "files", Value: &minijson.Object{Fields: fileFields}},
		},
	}
	if data, err := minijson.Marshal(stampObj); err == nil {
		_ = writeIfChanged(stampPath, data)
	}
}

func mergeStringMap(baseObj, extObj *minijson.Object, key string) error {
	extMap, ok := extObj.GetObject(key)
	if !ok || len(extMap.Fields) == 0 {
		return nil
	}
	baseMap, ok := baseObj.GetObject(key)
	if !ok {
		baseMap = &minijson.Object{}
		baseObj.Set(key, baseMap)
	}
	idx := make(map[string]int, len(baseMap.Fields))
	for i := range baseMap.Fields {
		idx[baseMap.Fields[i].Key] = i
	}
	for _, f := range extMap.Fields {
		s, ok := f.Value.(string)
		if !ok {
			// Silently dropping a typo'd entry (number/null/object) leaves users wondering why it has no effect.
			return fmt.Errorf("%s[%q] must be a string", key, f.Key)
		}
		if pos, exists := idx[f.Key]; exists {
			baseMap.Fields[pos].Value = s
		} else {
			idx[f.Key] = len(baseMap.Fields)
			baseMap.Fields = append(baseMap.Fields, minijson.Field{Key: f.Key, Value: s})
		}
	}
	return nil
}

func buildMergedDict(baseBytes []byte, externalDictPath string, extBytes []byte) ([]byte, error) {
	if extBytes == nil {
		return baseBytes, nil
	}
	// Strip UTF-8 BOM so external dictionaries edited in Windows Notepad parse cleanly.
	extBytes = bytes.TrimPrefix(extBytes, []byte{0xEF, 0xBB, 0xBF})

	baseObj, err := minijson.ParseObject(baseBytes)
	if err != nil {
		return nil, err
	}
	extObj, err := minijson.ParseObject(extBytes)
	if err != nil {
		return nil, fmt.Errorf("invalid external dict %s: %w", externalDictPath, err)
	}

	for _, key := range []string{"menus", "exact", "attributes"} {
		if err := mergeStringMap(baseObj, extObj, key); err != nil {
			return nil, fmt.Errorf("invalid external dict %s: %w", externalDictPath, err)
		}
	}

	if extPatterns, ok := extObj.GetArray("patterns"); ok && len(extPatterns) > 0 {
		basePatterns, _ := baseObj.GetArray("patterns")
		merged := make([]any, 0, len(extPatterns)+len(basePatterns))
		seen := make(map[string]struct{}, len(extPatterns)+len(basePatterns))
		addPatterns := func(list []any) {
			for _, item := range list {
				pObj, ok := item.(*minijson.Object)
				if !ok {
					continue
				}
				rx, _ := pObj.GetString("regex")
				fl, _ := pObj.GetString("flags")
				key := fl + "\x00" + rx
				if _, dup := seen[key]; !dup {
					seen[key] = struct{}{}
					merged = append(merged, pObj)
				}
			}
		}
		addPatterns(extPatterns)
		addPatterns(basePatterns)
		baseObj.Set("patterns", merged)
	}

	if extSkip, ok := extObj.GetArray("skipSelectors"); ok && len(extSkip) > 0 {
		baseSkip, _ := baseObj.GetArray("skipSelectors")
		merged := make([]any, 0, len(baseSkip)+len(extSkip))
		seen := make(map[string]struct{}, len(baseSkip)+len(extSkip))
		addSelectors := func(list []any) {
			for _, item := range list {
				s, ok := item.(string)
				if !ok {
					continue
				}
				if _, dup := seen[s]; !dup {
					seen[s] = struct{}{}
					merged = append(merged, s)
				}
			}
		}
		addSelectors(baseSkip)
		addSelectors(extSkip)
		baseObj.Set("skipSelectors", merged)
	}

	return minijson.MarshalHint(baseObj, len(baseBytes)+len(extBytes))
}

func writeIfChanged(path string, content []byte) error {
	if info, err := os.Stat(path); err == nil && info.Size() == int64(len(content)) {
		if existing, err := os.ReadFile(path); err == nil && bytes.Equal(existing, content) {
			return nil
		}
	}
	return fsutil.AtomicWriteFile(path, content, 0o600)
}

// Launch starts Antigravity with a temporary local V8 inspector (--inspect-brk),
// injects aglaunch_hook.js into Electron's main process before dist/main.js executes,
// resumes execution, and returns immediately (0 MB resident memory).
func Launch(exePath string, args []string, rt RuntimePaths, debug bool) error {
	const maxAttempts = 3
	var lastErr error
	for attempt := 0; attempt < maxAttempts; attempt++ {
		retry, err := launchOnce(exePath, args, rt, debug)
		if err == nil {
			return nil
		}
		lastErr = err
		if !retry {
			break
		}
	}
	return lastErr
}

// errExitedEarly marks a child that quit before the inspector answered (e.g. the inspector
// port was taken between PickFreePort and Electron binding it); a fresh port may succeed.
var errExitedEarly = errors.New("Antigravity exited before the launcher hook was injected")

func launchOnce(exePath string, args []string, rt RuntimePaths, debug bool) (retry bool, err error) {
	port, err := inspector.PickFreePort()
	if err != nil {
		return false, fmt.Errorf("allocate inspector port: %w", err)
	}

	launchArgs := make([]string, 0, len(args)+1)
	launchArgs = append(launchArgs, fmt.Sprintf("--inspect-brk=127.0.0.1:%d", port))
	launchArgs = append(launchArgs, args...)

	cmd := exec.Command(exePath, launchArgs...)
	cmd.Dir = filepath.Dir(exePath)

	curEnv := os.Environ()
	env := make([]string, 0, len(curEnv)+7)
	for _, kv := range curEnv {
		if len(kv) >= 9 && strings.EqualFold(kv[:9], "AGLAUNCH_") {
			continue
		}
		env = append(env, kv)
	}

	env = append(env,
		"AGLAUNCH_I18N_RENDERER="+rt.I18nRendererPath,
		"AGLAUNCH_SKIN_RENDERER="+rt.SkinRendererPath,
		"AGLAUNCH_THEME_RENDERER="+rt.ThemeRendererPath,
		"AGLAUNCH_SETTINGS_RENDERER="+rt.SettingsRendererPath,
		"AGLAUNCH_DICT="+rt.DictPath,
	)
	if rt.UserDataDir != "" {
		env = append(env, "AGLAUNCH_USER_DATA="+rt.UserDataDir)
	}
	if debug {
		env = append(env, "AGLAUNCH_DEBUG=1")
	}
	cmd.Env = env

	// Detach child process so AntigravityZH exits immediately after injection.
	cmd, err = startDetached(cmd)
	if err != nil {
		return false, fmt.Errorf("start Antigravity: %w", err)
	}

	exited := make(chan error, 1)
	go func() { exited <- cmd.Wait() }()

	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()

	type injectResult struct {
		resumed bool
		err     error
	}
	injected := make(chan injectResult, 1)
	go func() {
		resumed, err := inspector.InjectAndResumeContext(ctx, port, filepath.ToSlash(rt.HookPath), injectTimeout)
		injected <- injectResult{resumed, err}
	}()

	select {
	case waitErr := <-exited:
		cancel()
		drainTimer := time.NewTimer(1 * time.Second)
		select {
		case <-injected:
			drainTimer.Stop()
		case <-drainTimer.C:
		}
		if waitErr != nil {
			return true, fmt.Errorf("%w: %v", errExitedEarly, waitErr)
		}
		return true, errExitedEarly
	case res := <-injected:
		if res.err != nil || !res.resumed {
			if !res.resumed && cmd.Process != nil {
				_ = cmd.Process.Kill()
				<-exited
			}
			if res.err == nil {
				return false, errors.New("inject launcher hook: failed to confirm debugger resume")
			}
			return false, fmt.Errorf("inject launcher hook: %w", res.err)
		}
	}
	return false, nil
}

// injectTimeout leaves room for slow cold starts (e.g. antivirus scanning Electron) while the
// child is alive; a child that exits is detected immediately through cmd.Wait().
const injectTimeout = 30 * time.Second
