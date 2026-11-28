package launcher

import (
	"bytes"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"time"

	"antigravity-zh/assets"
	"antigravity-zh/internal/inspector"
	"antigravity-zh/internal/minijson"
)

type PatternRule struct {
	Regex         string `json:"regex"`
	Flags         string `json:"flags,omitempty"`
	Replace       string `json:"replace"`
	AllowMixedCJK bool   `json:"allowMixedCJK,omitempty"`
}

type Dictionary struct {
	Version       string            `json:"version"`
	Menus         map[string]string `json:"menus"`
	Exact         map[string]string `json:"exact"`
	Attributes    map[string]string `json:"attributes"`
	Patterns      []PatternRule     `json:"patterns"`
	SkipSelectors []string          `json:"skipSelectors"`
}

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
// Files are only written when missing or content differs (zero unnecessary disk I/O).
func SyncRuntimeFiles(runtimeDir, externalDictPath string) (RuntimePaths, error) {
	if err := os.MkdirAll(runtimeDir, 0o755); err != nil {
		return RuntimePaths{}, fmt.Errorf("create runtime dir: %w", err)
	}

	bundled, err := assets.ExtractRuntimeAssets()
	if err != nil {
		return RuntimePaths{}, fmt.Errorf("extract runtime assets: %w", err)
	}

	mergedDict, err := buildMergedDict(bundled[assets.FileDefaultDictJSON], externalDictPath)
	if err != nil {
		return RuntimePaths{}, fmt.Errorf("build dictionary: %w", err)
	}

	paths := RuntimePaths{
		HookPath:             filepath.Join(runtimeDir, assets.FileHookJS),
		I18nRendererPath:     filepath.Join(runtimeDir, assets.FileI18nRendererJS),
		SkinRendererPath:     filepath.Join(runtimeDir, assets.FileSkinRendererJS),
		ThemeRendererPath:    filepath.Join(runtimeDir, assets.FileThemeRendererJS),
		SettingsRendererPath: filepath.Join(runtimeDir, assets.FileSettingsRendererJS),
		DictPath:             filepath.Join(runtimeDir, assets.FileDefaultDictJSON),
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
	return paths, nil
}

func mergeStringMap(baseObj, extObj *minijson.Object, key string) {
	extMap, ok := extObj.GetObject(key)
	if !ok || len(extMap.Fields) == 0 {
		return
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
		if s, ok := f.Value.(string); ok {
			if pos, exists := idx[f.Key]; exists {
				baseMap.Fields[pos].Value = s
			} else {
				idx[f.Key] = len(baseMap.Fields)
				baseMap.Fields = append(baseMap.Fields, minijson.Field{Key: f.Key, Value: s})
			}
		}
	}
}

func buildMergedDict(baseBytes []byte, externalDictPath string) ([]byte, error) {
	if externalDictPath == "" {
		return baseBytes, nil
	}
	extBytes, err := os.ReadFile(externalDictPath)
	if err != nil {
		if os.IsNotExist(err) {
			return baseBytes, nil
		}
		return nil, err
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

	mergeStringMap(baseObj, extObj, "menus")
	mergeStringMap(baseObj, extObj, "exact")
	mergeStringMap(baseObj, extObj, "attributes")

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

	return minijson.Marshal(baseObj)
}

func writeIfChanged(path string, content []byte) error {
	if info, err := os.Stat(path); err == nil && info.Size() == int64(len(content)) {
		if existing, err := os.ReadFile(path); err == nil && bytes.Equal(existing, content) {
			return nil
		}
	}
	tmp := fmt.Sprintf("%s.%d.tmp", path, os.Getpid())
	if err := os.WriteFile(tmp, content, 0o644); err != nil {
		_ = os.Remove(tmp)
		return err
	}
	if err := os.Rename(tmp, path); err != nil {
		_ = os.Remove(tmp)
		return err
	}
	return nil
}

// Launch starts Antigravity with a temporary local V8 inspector (--inspect-brk),
// injects aglaunch_hook.js into Electron's main process before dist/main.js executes,
// resumes execution, and returns immediately (0 MB resident memory).
func Launch(exePath string, args []string, rt RuntimePaths, debug bool) error {
	port, err := inspector.PickFreePort()
	if err != nil {
		return fmt.Errorf("allocate inspector port: %w", err)
	}

	launchArgs := make([]string, 0, len(args)+1)
	launchArgs = append(launchArgs, fmt.Sprintf("--inspect-brk=127.0.0.1:%d", port))
	launchArgs = append(launchArgs, args...)

	cmd := exec.Command(exePath, launchArgs...)
	cmd.Dir = filepath.Dir(exePath)

	env := make([]string, 0, len(os.Environ())+6)
	for _, kv := range os.Environ() {
		upper := strings.ToUpper(kv)
		if strings.HasPrefix(upper, "AGLAUNCH_") {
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
	applyDetachedSysProcAttr(cmd)

	if err := cmd.Start(); err != nil {
		return fmt.Errorf("start Antigravity: %w", err)
	}

	if resumed, err := inspector.InjectAndResume(port, filepath.ToSlash(rt.HookPath), 10*time.Second); err != nil {
		if !resumed && cmd.Process != nil {
			_ = cmd.Process.Kill()
			_ = cmd.Wait()
		}
		return fmt.Errorf("inject launcher hook: %w", err)
	}
	return nil
}
