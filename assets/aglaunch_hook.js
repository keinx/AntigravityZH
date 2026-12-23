'use strict';

// AntigravityZH Electron Main-Process Runtime Hook
// Injected via temporary loopback V8 inspector (--inspect-brk) without modifying any Antigravity files.

(function initAntigravityZH() {
  const MAX_SKIN_IMAGE_BYTES = 20 * 1024 * 1024; // 20 MB
  const MAX_SPLASH_MEDIA_BYTES = 200 * 1024 * 1024; // 200 MB
  const LAUNCHER_VERSION = '2.43.0.0';
  const HOMEPAGE_URL = 'https://github.com/keinx/AntigravityZH';

  const STATIC_IMAGE_MIME_BY_EXT = {
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.bmp': 'image/bmp',
    '.avif': 'image/avif'
  };

  const SPLASH_MEDIA_BY_EXT = {
    '.mp4': { mime: 'video/mp4', kind: 'video' },
    '.m4v': { mime: 'video/mp4', kind: 'video' },
    '.mov': { mime: 'video/mp4', kind: 'video' },
    '.webm': { mime: 'video/webm', kind: 'video' },
    '.ogv': { mime: 'video/ogg', kind: 'video' },
    '.gif': { mime: 'image/gif', kind: 'image' },
    '.webp': { mime: 'image/webp', kind: 'image' }
  };

  const DEFAULT_SPLASH_CONFIG = {
    enabled: false,
    mediaPath: '',
    fit: 'cover',
    muted: true,
    volume: 0.8,
    endMode: 'loaded',
    minDuration: 1.5
  };

  const DEFAULT_I18N_CONFIG = {
    enabled: true,
    autoTranslate: true
  };

  const DEFAULT_SKIN_CONFIG = {
    version: 2,
    enabled: false,
    imagePath: '',
    mode: 'blend',
    scope: 'full',
    fit: 'cover',
    position: 'center',
    opacity: 1.0,
    scrimOpacity: 0.22,
    surfaceOpacity: 0.45,
    blur: 0,
    overlayOpacity: 0.18
  };

  const THEME_PRESET_IDS = ['none', 'aurora', 'washi', 'cyber', 'botanical', 'pixel'];

  const THEME_POLARITY_BY_PRESET = {
    aurora: 'dark',
    cyber: 'dark',
    washi: 'light',
    botanical: 'light',
    pixel: 'light'
  };

  function getThemePolarity(preset) {
    return (typeof preset === 'string' && THEME_POLARITY_BY_PRESET[preset]) || '';
  }

  const DEFAULT_THEME_CONFIG = {
    preset: 'none',
    replaceIcons: true,
    useBackdrop: true
  };

  function clampNum(val, min, max, fallback) {
    if (val === null || val === undefined || (typeof val === 'string' && val.trim() === '')) {
      return fallback;
    }
    const n = typeof val === 'number' ? val : Number(val);
    if (!Number.isFinite(n)) return fallback;
    if (n < min) return min;
    if (n > max) return max;
    return Math.round(n * 1000) / 1000;
  }

  function normalizeI18nConfig(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    return {
      enabled: src.enabled === undefined ? DEFAULT_I18N_CONFIG.enabled : Boolean(src.enabled),
      autoTranslate: src.autoTranslate === undefined ? DEFAULT_I18N_CONFIG.autoTranslate : Boolean(src.autoTranslate)
    };
  }

  function normalizeSkinConfig(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const migrateV1 = src.version === 1 && src.opacity === 0.85 && src.scrimOpacity === 0.45 && src.surfaceOpacity === 0.78;
    const mode = src.mode === 'overlay' ? 'overlay' : 'blend';
    const scope = src.scope === 'main' ? 'main' : 'full';
    const fit = src.fit === 'contain' || src.fit === 'fill' ? src.fit : 'cover';
    const pos = ['center', 'top', 'bottom', 'left', 'right'].includes(src.position) ? src.position : 'center';
    return {
      version: 2,
      enabled: Boolean(src.enabled),
      imagePath: typeof src.imagePath === 'string' ? src.imagePath.trim() : '',
      mode,
      scope,
      fit,
      position: pos,
      opacity: migrateV1 ? DEFAULT_SKIN_CONFIG.opacity : clampNum(src.opacity, 0.1, 1, DEFAULT_SKIN_CONFIG.opacity),
      scrimOpacity: migrateV1 ? DEFAULT_SKIN_CONFIG.scrimOpacity : clampNum(src.scrimOpacity, 0, 0.85, DEFAULT_SKIN_CONFIG.scrimOpacity),
      surfaceOpacity: migrateV1 ? DEFAULT_SKIN_CONFIG.surfaceOpacity : clampNum(src.surfaceOpacity, 0, 0.9, DEFAULT_SKIN_CONFIG.surfaceOpacity),
      blur: Math.round(clampNum(src.blur, 0, 24, DEFAULT_SKIN_CONFIG.blur)),
      overlayOpacity: clampNum(src.overlayOpacity, 0.03, 0.5, DEFAULT_SKIN_CONFIG.overlayOpacity)
    };
  }

  function normalizeThemeConfig(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const preset = typeof src.preset === 'string' && THEME_PRESET_IDS.includes(src.preset.trim())
      ? src.preset.trim()
      : DEFAULT_THEME_CONFIG.preset;
    return {
      preset,
      replaceIcons: src.replaceIcons === undefined ? DEFAULT_THEME_CONFIG.replaceIcons : Boolean(src.replaceIcons),
      useBackdrop: src.useBackdrop === undefined ? DEFAULT_THEME_CONFIG.useBackdrop : Boolean(src.useBackdrop)
    };
  }

  function normalizeSplashConfig(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const fit = src.fit === 'contain' ? 'contain' : 'cover';
    const endMode = src.endMode === 'complete' ? 'complete' : 'loaded';
    return {
      enabled: Boolean(src.enabled),
      mediaPath: typeof src.mediaPath === 'string' ? src.mediaPath.trim() : '',
      fit,
      muted: src.muted === undefined ? DEFAULT_SPLASH_CONFIG.muted : Boolean(src.muted),
      volume: clampNum(src.volume, 0, 1, DEFAULT_SPLASH_CONFIG.volume),
      endMode,
      minDuration: clampNum(src.minDuration, 0, 8, DEFAULT_SPLASH_CONFIG.minDuration)
    };
  }

  function normalizeLauncherConfig(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    return {
      version: 1,
      i18n: normalizeI18nConfig(src.i18n),
      skin: normalizeSkinConfig(src.skin),
      theme: normalizeThemeConfig(src.theme),
      splash: normalizeSplashConfig(src.splash)
    };
  }

  function detectSplashMedia(buf, ext) {
    const normExt = typeof ext === 'string' ? ext.toLowerCase() : '';
    const byExt = SPLASH_MEDIA_BY_EXT[normExt];
    if (!byExt || !buf || buf.length < 8) return null;

    if (normExt === '.gif') {
      const hdr = buf.slice(0, 6).toString('ascii');
      if (hdr === 'GIF87a' || hdr === 'GIF89a') return { mime: 'image/gif', kind: 'image' };
      return null;
    }
    if (normExt === '.webp') {
      if (buf.length >= 12 &&
          buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 &&
          buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50) {
        return { mime: 'image/webp', kind: 'image' };
      }
      return null;
    }
    if (normExt === '.webm') {
      if (buf[0] === 0x1A && buf[1] === 0x45 && buf[2] === 0xDF && buf[3] === 0xA3) {
        return { mime: 'video/webm', kind: 'video' };
      }
      return null;
    }
    if (normExt === '.ogv') {
      if (buf.slice(0, 4).toString('ascii') === 'OggS') {
        return { mime: 'video/ogg', kind: 'video' };
      }
      return null;
    }
    if (normExt === '.mp4' || normExt === '.m4v' || normExt === '.mov') {
      const box = buf.slice(4, 8).toString('ascii');
      if (box === 'ftyp' || (normExt === '.mov' && (box === 'moov' || box === 'mdat' || box === 'wide' || box === 'free'))) {
        return { mime: 'video/mp4', kind: 'video' };
      }
      return null;
    }
    return null;
  }

  function parseByteRange(rangeHeader, totalSize) {
    if (typeof rangeHeader !== 'string' || !Number.isFinite(totalSize) || totalSize <= 0) {
      return null;
    }
    const m = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());
    if (!m || (m[1] === '' && m[2] === '')) return null;
    let start;
    let end;
    if (m[1] === '') {
      const suffix = Number(m[2]);
      if (!Number.isFinite(suffix)) return null;
      if (suffix <= 0) return { unsatisfiable: true };
      start = Math.max(0, totalSize - suffix);
      end = totalSize - 1;
    } else {
      start = Number(m[1]);
      end = m[2] === '' ? totalSize - 1 : Number(m[2]);
    }
    if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= totalSize || end < start) {
      return { unsatisfiable: true };
    }
    if (end >= totalSize) end = totalSize - 1;
    return { start, end, unsatisfiable: false };
  }

  function escapeSplashHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  const SAFE_SPLASH_BG_RE = /^(?:#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+|1(?:\.0+)?))?\s*\)|transparent)$/i;

  function buildSplashPageHtml(opts) {
    const o = opts && typeof opts === 'object' ? opts : {};
    const rawBg = typeof o.backgroundColor === 'string' ? o.backgroundColor.trim() : '';
    const bg = SAFE_SPLASH_BG_RE.test(rawBg) ? rawBg : '#131313';
    const mediaUrl = typeof o.mediaUrl === 'string' ? o.mediaUrl : '';
    const mediaKind = o.mediaKind === 'image' ? 'image' : 'video';
    const fit = o.fit === 'contain' ? 'contain' : 'cover';
    const muted = o.muted !== false;
    const volume = clampNum(o.volume, 0, 1, 0.8);
    const loop = Boolean(o.loop);
    const isPreview = Boolean(o.isPreview);
    const isZh = o.isZh !== false;
    const skipLabel = isZh ? '预览模式 · 点击或按 Esc 关闭' : 'Preview · Click or press Esc to close';
    const safeBg = escapeSplashHtml(bg);
    const safeUrl = escapeSplashHtml(mediaUrl);
    const safeSkipLabel = escapeSplashHtml(skipLabel);

    const mediaTag = mediaKind === 'image'
      ? `<img id="agl-media" class="agl-media" src="${safeUrl}" alt="" draggable="false" />`
      : `<video id="agl-media" class="agl-media" src="${safeUrl}" autoplay playsinline preload="auto"${muted ? ' muted' : ''}${loop ? ' loop' : ''}></video>`;

    return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  html, body {
    margin: 0;
    padding: 0;
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: transparent;
    -webkit-user-select: none;
    user-select: none;
  }
  #agl-stage {
    position: fixed;
    inset: 0;
    background: ${safeBg};
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    opacity: 1;
    transition: opacity 380ms cubic-bezier(0.22, 1, 0.36, 1), transform 380ms cubic-bezier(0.22, 1, 0.36, 1);
    cursor: ${isPreview ? 'pointer' : 'default'};
  }
  #agl-stage.leaving {
    opacity: 0;
    transform: scale(1.015);
    pointer-events: none;
  }
  .agl-media {
    width: 100%;
    height: 100%;
    object-fit: ${fit};
    object-position: center center;
    display: block;
    opacity: 0;
    transition: opacity 220ms ease-out;
  }
  .agl-media.ready {
    opacity: 1;
  }
  .agl-hint {
    position: fixed;
    right: 20px;
    bottom: 20px;
    padding: 6px 13px;
    border-radius: 999px;
    background: rgba(15, 17, 23, 0.54);
    color: rgba(255, 255, 255, 0.88);
    border: 1px solid rgba(255, 255, 255, 0.14);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    font: 500 12px/1.3 -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
    letter-spacing: 0.01em;
    opacity: 0;
    transform: translateY(4px);
    transition: opacity 260ms ease, transform 260ms ease, background 160ms ease;
    pointer-events: ${isPreview ? 'auto' : 'none'};
    cursor: pointer;
  }
  .agl-hint.visible {
    opacity: 1;
    transform: translateY(0);
  }
  .agl-hint:hover {
    background: rgba(15, 17, 23, 0.78);
  }
</style>
</head>
<body>
  <div id="agl-stage">
    ${mediaTag}
    ${isPreview ? `<button id="agl-hint" class="agl-hint" type="button">${safeSkipLabel}</button>` : ''}
  </div>
  <script>
  (function () {
    const stage = document.getElementById('agl-stage');
    const media = document.getElementById('agl-media');
    const hint = document.getElementById('agl-hint');
    const canSkip = ${isPreview ? 'true' : 'false'};
    const wantMuted = ${muted ? 'true' : 'false'};
    const wantVolume = ${JSON.stringify(volume)};
    let leaving = false;
    let readySent = false;

    function emit(ev, detail) {
      try {
        console.debug('__AGL_SPLASH_EV__' + JSON.stringify({ event: ev, detail: detail || '' }));
      } catch (_) {}
    }

    function markReady() {
      if (readySent) return;
      readySent = true;
      if (media) media.classList.add('ready');
      emit('playing');
    }

    function requestSkip() {
      if (!canSkip || leaving) return;
      emit('skip');
    }

    window.__AGL_SPLASH_REPLAY__ = function () {
      if (leaving || !media || media.tagName !== 'VIDEO') return;
      try {
        media.currentTime = 0;
        const p = media.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } catch (_) {}
    };

    window.__AGL_SPLASH_LEAVE__ = function () {
      if (leaving) return;
      leaving = true;
      if (stage) stage.classList.add('leaving');
      if (media && media.tagName === 'VIDEO' && !media.muted) {
        const startVol = media.volume;
        const t0 = performance.now();
        const stepVol = () => {
          const p = Math.min(1, (performance.now() - t0) / 340);
          try { media.volume = Math.max(0, startVol * (1 - p)); } catch (_) {}
          if (p < 1) requestAnimationFrame(stepVol);
        };
        requestAnimationFrame(stepVol);
      }
      setTimeout(() => emit('faded'), 390);
    };

    if (hint) {
      setTimeout(() => { if (!leaving) hint.classList.add('visible'); }, 120);
      hint.addEventListener('click', (e) => {
        e.stopPropagation();
        requestSkip();
      });
    }

    if (canSkip) {
      stage.addEventListener('click', requestSkip);
      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          requestSkip();
        }
      });
    }

    if (media && media.tagName === 'VIDEO') {
      media.muted = wantMuted;
      try { media.volume = wantVolume; } catch (_) {}
      media.addEventListener('loadeddata', markReady, { once: true });
      media.addEventListener('playing', markReady, { once: true });
      media.addEventListener('ended', () => emit('ended'));
      media.addEventListener('error', () => {
        if (leaving) return;
        const code = media.error ? String(media.error.code) : 'unknown';
        emit('error', 'video_error_' + code);
      });
      const playPromise = media.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          if (leaving) return;
          if (!media.muted) {
            media.muted = true;
            media.play().catch((err) => {
              if (leaving) return;
              emit('error', String(err && err.name || 'play_failed'));
            });
          } else {
            emit('error', 'play_failed');
          }
        });
      }
    } else if (media && media.tagName === 'IMG') {
      if (media.complete && media.naturalWidth > 0) {
        markReady();
      } else {
        media.addEventListener('load', markReady, { once: true });
        media.addEventListener('error', () => {
          if (leaving) return;
          emit('error', 'image_error');
        });
      }
    }
  })();
  </script>
</body>
</html>`;
  }

  function detectStaticImageMime(buf) {
    if (!buf || buf.length < 12) return null;
    if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4E && buf[3] === 0x47 &&
        buf[4] === 0x0D && buf[5] === 0x0A && buf[6] === 0x1A && buf[7] === 0x0A) {
      return 'image/png';
    }
    if (buf[0] === 0xFF && buf[1] === 0xD8 && buf[2] === 0xFF) {
      return 'image/jpeg';
    }
    if (buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 &&
        buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50) {
      return 'image/webp';
    }
    if (buf[0] === 0x42 && buf[1] === 0x4D) {
      return 'image/bmp';
    }
    if (buf[4] === 0x66 && buf[5] === 0x74 && buf[6] === 0x79 && buf[7] === 0x70) {
      const brand = buf.slice(8, 12).toString('ascii');
      if (brand === 'avif' || brand === 'avis' || brand === 'mif1') {
        return 'image/avif';
      }
    }
    return null;
  }

  function translateMenuLabelText(rawLabel, map, isTopLevel) {
    if (typeof rawLabel !== 'string' || !rawLabel) return null;
    const clean = rawLabel.replace(/&/g, '').trim();
    if (!clean) return null;
    if (clean === 'Launcher Settings...') return '启动器设置...';
    const first = clean.charCodeAt(0);
    if ((first === 86 || first === 118) && clean.length > 8) {
      const versionMatch = /^Version\s+([\d.]+)$/i.exec(clean);
      if (versionMatch) {
        return '版本 ' + versionMatch[1];
      }
    }
    if (isTopLevel && clean === 'View') return null;
    if (map) {
      if (Object.prototype.hasOwnProperty.call(map, rawLabel) && map[rawLabel]) return map[rawLabel];
      if (Object.prototype.hasOwnProperty.call(map, clean) && map[clean]) return map[clean];
    }
    if (first < 48 || first > 57) return null;
    const rel = /^(\d+)\s*(s|sec|secs|second|seconds|m|min|mins|minute|minutes|h|hr|hrs|hour|hours|d|day|days|w|wk|wks|week|weeks|mo|mos|month|months)\s+ago$/i.exec(clean);
    if (rel) {
      const n = rel[1];
      const u = rel[2].toLowerCase();
      if (u === 's' || u.startsWith('sec')) return n + ' 秒前';
      if (u === 'mo' || u.startsWith('mon')) return n + ' 个月前';
      if (u === 'm' || u.startsWith('min')) return n + ' 分钟前';
      if (u === 'h' || u.startsWith('hr') || u.startsWith('hour')) return n + ' 小时前';
      if (u === 'd' || u.startsWith('day')) return n + ' 天前';
      if (u === 'w' || u.startsWith('wk') || u.startsWith('week')) return n + ' 周前';
    }
    return null;
  }

  const LOOPBACK_IPV4_RE = /^127\.(?:25[0-5]|2[0-4]\d|1?\d?\d)\.(?:25[0-5]|2[0-4]\d|1?\d?\d)\.(?:25[0-5]|2[0-4]\d|1?\d?\d)$/;
  const NON_APP_PROTOCOLS = new Set([
    'http:', 'https:', 'file:', 'ftp:', 'ftps:', 'ws:', 'wss:',
    'javascript:', 'vbscript:', 'data:', 'blob:', 'about:',
    'devtools:', 'chrome:', 'chrome-extension:', 'chrome-untrusted:',
    'view-source:', 'mailto:', 'tel:'
  ]);

  function isLoopbackHostname(hostname) {
    if (!hostname || typeof hostname !== 'string') return false;
    const h = hostname.toLowerCase();
    return h === 'localhost' ||
      h.endsWith('.localhost') ||
      h === '127.0.0.1' ||
      h === '[::1]' ||
      h === '::1' ||
      LOOPBACK_IPV4_RE.test(h);
  }

  function isCustomAppProtocol(protocol) {
    if (!protocol || typeof protocol !== 'string') return false;
    const p = protocol.toLowerCase();
    if (NON_APP_PROTOCOLS.has(p)) return false;
    return /^[a-z][a-z0-9+.-]*:$/.test(p);
  }

  // Read-only i18n child-frame injection allowlist (e.g. Swarm / MCP App isolated iframes
  // on fresh *.localhost / 127.x / [::1] / custom Electron app-scheme origins, or opaque
  // about:blank / about:srcdoc / data:text/html / blob: frames). Never used for privileged IPC.
  function isInjectableChildFrameUrl(rawUrl, splashPort, splashToken) {
    if (!rawUrl || typeof rawUrl !== 'string') return false;
    if (rawUrl === 'about:srcdoc' || rawUrl === 'about:blank' || rawUrl.startsWith('data:text/html') || rawUrl.startsWith('blob:null/')) {
      return true;
    }
    const target = rawUrl.startsWith('blob:') ? rawUrl.slice(5) : rawUrl;
    try {
      const u = new URL(target);
      if (u.protocol === 'http:' || u.protocol === 'https:') {
        if (!isLoopbackHostname(u.hostname)) return false;
        if (splashPort > 0 && String(u.port) === String(splashPort)) return false;
        if (splashToken && u.pathname && u.pathname.startsWith('/' + splashToken + '/')) return false;
        return true;
      }
      return isCustomAppProtocol(u.protocol);
    } catch (_) {
      return false;
    }
  }

  // Dedicated UI plugin / MCP App WebContents (not Hub, not built-in browser http(s)://localhost:<devPort>).
  function isDedicatedUiPluginUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string') return false;
    if (rawUrl === 'about:srcdoc' || rawUrl.startsWith('data:text/html')) return true;
    const target = rawUrl.startsWith('blob:') ? rawUrl.slice(5) : rawUrl;
    try {
      const u = new URL(target);
      return isCustomAppProtocol(u.protocol);
    } catch (_) {
      return false;
    }
  }

  function chunkTranslateBatch(items, maxItems, maxChars) {
    const chunks = [];
    if (!Array.isArray(items) || items.length === 0) return chunks;
    const itemCap = Math.max(1, maxItems || 25);
    const charCap = Math.max(200, maxChars || 6000);
    let cur = [];
    let curChars = 0;
    for (let i = 0; i < items.length; i++) {
      const t = items[i];
      if (typeof t !== 'string' || !t) continue;
      if (cur.length > 0 && (cur.length >= itemCap || curChars + t.length > charCap)) {
        chunks.push(cur);
        cur = [];
        curChars = 0;
      }
      cur.push(t);
      curChars += t.length;
    }
    if (cur.length > 0) chunks.push(cur);
    return chunks;
  }

  function parseEdgeTranslateResponse(data, originals) {
    const out = Object.create(null);
    if (!Array.isArray(data) || !Array.isArray(originals)) return out;
    const n = Math.min(data.length, originals.length);
    for (let i = 0; i < n; i++) {
      const orig = originals[i];
      const entry = data[i];
      if (typeof orig !== 'string' || !orig || !entry || !Array.isArray(entry.translations)) continue;
      const first = entry.translations[0];
      const translated = first && typeof first.text === 'string' ? first.text.trim() : '';
      if (translated && translated !== orig) {
        out[orig] = translated;
      }
    }
    return out;
  }

  // Export pure helpers for Node.js unit testing when loaded outside Electron.
  if ((!process.versions || !process.versions.electron) && typeof module !== 'undefined' && module.exports) {
    module.exports = {
      LAUNCHER_VERSION,
      DEFAULT_I18N_CONFIG,
      DEFAULT_SKIN_CONFIG,
      THEME_PRESET_IDS,
      DEFAULT_THEME_CONFIG,
      DEFAULT_SPLASH_CONFIG,
      SPLASH_MEDIA_BY_EXT,
      getThemePolarity,
      normalizeI18nConfig,
      normalizeSkinConfig,
      normalizeThemeConfig,
      normalizeSplashConfig,
      normalizeLauncherConfig,
      detectStaticImageMime,
      detectSplashMedia,
      parseByteRange,
      buildSplashPageHtml,
      translateMenuLabelText,
      isLoopbackHostname,
      isCustomAppProtocol,
      isInjectableChildFrameUrl,
      isDedicatedUiPluginUrl,
      chunkTranslateBatch,
      parseEdgeTranslateResponse
    };
    return;
  }

  if (!process.versions || !process.versions.electron) return;
  if (process.type && process.type !== 'browser') return;
  if (global.__AGLAUNCH_MAIN_HOOKED__) return;
  global.__AGLAUNCH_MAIN_HOOKED__ = true;

  const fs = require('fs');
  const http = require('http');
  const crypto = require('crypto');
  const os = require('os');
  const path = require('path');
  const Module = require('module');
  const debug = process.env.AGLAUNCH_DEBUG === '1';

  const dictPath = process.env.AGLAUNCH_DICT || '';
  const i18nRendererPath = process.env.AGLAUNCH_I18N_RENDERER || '';
  const skinRendererPath = process.env.AGLAUNCH_SKIN_RENDERER || '';
  const themeRendererPath = process.env.AGLAUNCH_THEME_RENDERER || '';
  const settingsRendererPath = process.env.AGLAUNCH_SETTINGS_RENDERER || '';
  const userDataDir = process.env.AGLAUNCH_USER_DATA || '';

  delete process.env.AGLAUNCH_DICT;
  delete process.env.AGLAUNCH_I18N_RENDERER;
  delete process.env.AGLAUNCH_SKIN_RENDERER;
  delete process.env.AGLAUNCH_THEME_RENDERER;
  delete process.env.AGLAUNCH_SETTINGS_RENDERER;
  delete process.env.AGLAUNCH_USER_DATA;
  delete process.env.AGLAUNCH_DEBUG;

  const runtimeDir = dictPath ? path.dirname(dictPath) : '';
  const configBaseDir = userDataDir || (runtimeDir ? path.dirname(runtimeDir) : '');
  const launcherConfigPath = configBaseDir ? path.join(configBaseDir, 'launcher_config.json') : '';
  const cachePath = runtimeDir ? path.join(runtimeDir, 'plugin_cache_zh.json') : '';
  const logFile = debug && runtimeDir ? path.join(runtimeDir, 'debug.log') : '';

  let logStream = null;
  function logDebug(msg) {
    if (!debug || !logFile) return;
    try {
      if (!logStream) {
        logStream = fs.createWriteStream(logFile, { flags: 'a', encoding: 'utf8' });
        logStream.on('error', () => { logStream = null; });
      }
      logStream.write(`[${new Date().toISOString()}] ${msg}\n`);
    } catch (_) {}
  }

  logDebug('aglaunch_hook.js loaded in Electron main process');

  // Close temporary V8 inspector port right after Debugger.resume completes.
  const closeInspectorTimer = setTimeout(() => {
    try {
      const inspector = require('inspector');
      if (inspector && typeof inspector.close === 'function') {
        inspector.close();
        logDebug('Closed temporary V8 inspector port');
      }
    } catch (_) {}
  }, 500);
  if (closeInspectorTimer && typeof closeInspectorTimer.unref === 'function') {
    closeInspectorTimer.unref();
  }

  function stripUtf8Bom(str) {
    return typeof str === 'string' && str.charCodeAt(0) === 0xFEFF ? str.slice(1) : str;
  }

  // Load core runtime scripts and dictionary once at startup.
  let dict = { menus: {}, exact: {}, attributes: {}, patterns: [], skipSelectors: [] };
  function readOptionalAsset(filePath, label) {
    if (!filePath) return '';
    try {
      return fs.readFileSync(filePath, 'utf8');
    } catch (err) {
      logDebug('Failed to load ' + label + ': ' + String(err));
      return '';
    }
  }

  let i18nRendererCode = readOptionalAsset(i18nRendererPath, 'i18n renderer');
  const skinRendererCode = readOptionalAsset(skinRendererPath, 'skin renderer');
  const themeRendererCode = readOptionalAsset(themeRendererPath, 'theme renderer');
  const settingsRendererCode = readOptionalAsset(settingsRendererPath, 'settings renderer');
  try {
    const dictRaw = readOptionalAsset(dictPath, 'dictionary');
    if (dictRaw) dict = JSON.parse(stripUtf8Bom(dictRaw));
    if (!dict || typeof dict !== 'object') throw new Error('dictionary is not an object');
  } catch (err) {
    logDebug('Dictionary invalid, disabling i18n injection: ' + String(err));
    dict = { menus: {}, exact: {}, attributes: {}, patterns: [], skipSelectors: [] };
    i18nRendererCode = '';
  }

  const dictVersion = (dict && typeof dict.version === 'string' && dict.version.trim()) || LAUNCHER_VERSION;
  const dictJsonStr = JSON.stringify(dict);
  const menuMap = Object.assign(Object.create(null), dict.menus || {});
  dict = null; // Free parsed dict object from Electron main-process heap.

  // Load optional auto-translation cache in isolated try/catch.
  let autoCache = Object.create(null);
  const MAX_CACHE_ENTRIES = 2000;
  try {
    if (cachePath && fs.existsSync(cachePath)) {
      const parsed = JSON.parse(stripUtf8Bom(fs.readFileSync(cachePath, 'utf8')));
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const keys = Object.keys(parsed);
        const loaded = Object.create(null);
        const start = keys.length > MAX_CACHE_ENTRIES ? keys.length - MAX_CACHE_ENTRIES : 0;
        for (let i = start; i < keys.length; i++) {
          const val = parsed[keys[i]];
          if (typeof val === 'string' && val) {
            loaded[keys[i]] = val;
          }
        }
        autoCache = loaded;
      }
    }
  } catch (err) {
    logDebug('Auto-cache corrupted, resetting: ' + String(err));
    autoCache = Object.create(null);
  }

  let autoCacheSize = Object.keys(autoCache).length;
  let cacheJsonStr = JSON.stringify(autoCache);
  let cacheJsonVersion = 0;
  let cacheJsonDirty = false;
  let cacheDiskDirty = false;
  let cacheSaving = false;
  let cacheSaveEpoch = 0;
  let cacheSavingEpoch = -1;
  let cachePendingUnlink = false;
  let cacheSaveTimer = null;
  let cacheInflightTmp = '';
  let tmpFileSeq = 0;

  function setAutoCacheEntry(key, val) {
    if (!Object.prototype.hasOwnProperty.call(autoCache, key)) {
      if (autoCacheSize >= MAX_CACHE_ENTRIES) {
        for (const oldest in autoCache) {
          if (Object.prototype.hasOwnProperty.call(autoCache, oldest)) {
            delete autoCache[oldest];
            autoCacheSize--;
            break;
          }
        }
      }
      autoCacheSize++;
    }
    autoCache[key] = val;
    cachePendingUnlink = false;
    cacheJsonDirty = true;
    cacheDiskDirty = true;
    scheduleSaveCache();
  }

  function scheduleSaveCache() {
    if (!cachePath || cacheSaveTimer) return;
    cacheSaveTimer = setTimeout(() => {
      cacheSaveTimer = null;
      if (cacheSaving) {
        scheduleSaveCache();
        return;
      }
      cacheSaving = true;
      const epoch = cacheSaveEpoch;
      cacheSavingEpoch = epoch;
      const serialized = JSON.stringify(autoCache);
      if (serialized !== cacheJsonStr) {
        cacheJsonStr = serialized;
        cacheJsonVersion++;
      }
      cacheJsonDirty = false;
      cacheDiskDirty = false;
      let saveFailed = false;
      const tmp = `${cachePath}.${process.pid}.${++tmpFileSeq}.tmp`;
      cacheInflightTmp = tmp;
      fs.promises.writeFile(tmp, serialized, 'utf8')
        .then(() => {
          if (epoch !== cacheSaveEpoch) {
            return fs.promises.unlink(tmp).catch(() => {});
          }
          return fs.promises.rename(tmp, cachePath);
        })
        .catch((e) => {
          saveFailed = true;
          if (epoch === cacheSaveEpoch) cacheDiskDirty = true;
          logDebug('Cache save failed: ' + String(e));
          fs.promises.unlink(tmp).catch(() => {});
        })
        .finally(() => {
          cacheSaving = false;
          cacheSavingEpoch = -1;
          if (cacheInflightTmp === tmp) cacheInflightTmp = '';
          if (cachePendingUnlink && !cacheDiskDirty) {
            const unlinkEpoch = cacheSaveEpoch;
            fs.promises.unlink(cachePath)
              .catch(() => {})
              .finally(() => {
                if (unlinkEpoch === cacheSaveEpoch && !cacheDiskDirty && !cacheSaving) {
                  cachePendingUnlink = false;
                }
              });
            return;
          }
          if (cacheDiskDirty && !saveFailed) scheduleSaveCache();
        });
    }, 1000);
    if (cacheSaveTimer && typeof cacheSaveTimer.unref === 'function') {
      cacheSaveTimer.unref();
    }
  }

  function flushCacheSync() {
    if (!cachePath) return;
    if (cachePendingUnlink && !cacheDiskDirty) {
      cacheSaveEpoch++;
      if (cacheSaveTimer) {
        clearTimeout(cacheSaveTimer);
        cacheSaveTimer = null;
      }
      if (!cacheSaving) {
        cachePendingUnlink = false;
      }
      if (cacheInflightTmp) {
        try { fs.unlinkSync(cacheInflightTmp); } catch (_) {}
        cacheInflightTmp = '';
      }
      try { fs.unlinkSync(cachePath); } catch (_) {}
      return;
    }
    if (!cacheDiskDirty && !(cacheSaving && cacheSavingEpoch === cacheSaveEpoch)) return;
    if (cacheSaveTimer) {
      clearTimeout(cacheSaveTimer);
      cacheSaveTimer = null;
    }
    cacheSaveEpoch++;
    cacheDiskDirty = false;
    if (cacheInflightTmp) {
      try { fs.unlinkSync(cacheInflightTmp); } catch (_) {}
      cacheInflightTmp = '';
    }
    const tmp = `${cachePath}.${process.pid}.sync.tmp`;
    try {
      const serialized = JSON.stringify(autoCache);
      cacheJsonStr = serialized;
      cacheJsonDirty = false;
      cacheJsonVersion++;
      fs.writeFileSync(tmp, serialized, 'utf8');
      fs.renameSync(tmp, cachePath);
    } catch (e) {
      cacheDiskDirty = true;
      logDebug('Sync cache flush failed: ' + String(e));
      try { fs.unlinkSync(tmp); } catch (_) {}
    }
  }

  // --- Unified Launcher Config Persistence (preserving antigravity_exe & unknown fields) ---
  let rawConfigExtra = {};
  let launcherConfig = normalizeLauncherConfig(null);
  let hasSkinImage = false;
  let skinImageDataUrlJson = '""';
  const skinPayloadCache = { key: '', payload: '' };
  let skinImageLoadPromise = null;
  let skinImageLoadPath = '';
  let skinImageLoadEpoch = 0;
  const skinImageWaiters = new Set();
  let skinMeta = { imageName: '', imageError: '' };
  let splashMeta = { mediaName: '', mediaKind: '', mediaSize: 0, mediaError: '', valid: false };
  let splashMetaVersion = 0;
  let cachedSplashInspection = null; // { resolvedPath, mtimeMs, size, result }
  let configDiskDirty = false;
  let configSaving = false;
  let configSaveEpoch = 0;
  let configSavingEpoch = -1;
  let configSaveTimer = null;
  let configInflightTmp = '';
  let configSaveRetries = 0;
  let skinDialogOpen = false;
  let splashDialogOpen = false;

  function setSplashMeta(nextMeta) {
    splashMeta = nextMeta;
    return ++splashMetaVersion;
  }

  function setSkinImageDataUrl(val) {
    const str = typeof val === 'string' ? val : '';
    hasSkinImage = str.length > 0;
    skinImageDataUrlJson = hasSkinImage ? JSON.stringify(str) : '""';
    skinPayloadCache.key = '';
    skinPayloadCache.payload = '';
  }

  function resolveLocalFilePath(rawPath) {
    if (!rawPath || typeof rawPath !== 'string') return '';
    let p = rawPath.trim();
    if (!p) return '';
    if (p.startsWith('~/') || p.startsWith('~\\')) {
      p = path.join(os.homedir(), p.slice(2));
    }
    if (!path.isAbsolute(p) && configBaseDir) {
      p = path.resolve(configBaseDir, p);
    }
    return p;
  }

  function makeSplashInvalidResult(mediaName, mediaSize, mediaError) {
    return {
      valid: false,
      resolvedPath: '',
      mime: '',
      meta: {
        mediaName: mediaName || '',
        mediaKind: '',
        mediaSize: mediaSize || 0,
        mediaError: mediaError || '',
        valid: false
      }
    };
  }

  function validateSplashPathAndExt(rawPath) {
    const resolved = resolveLocalFilePath(rawPath);
    if (!resolved) {
      return { ok: false, result: makeSplashInvalidResult('', 0, '') };
    }
    const mediaName = path.basename(resolved);
    const ext = path.extname(resolved).toLowerCase();
    if (!SPLASH_MEDIA_BY_EXT[ext]) {
      return {
        ok: false,
        result: makeSplashInvalidResult(
          mediaName,
          0,
          launcherConfig.i18n.enabled
            ? '仅支持 MP4 / WebM / MOV / M4V / OGV 视频或 GIF / WebP 动图。'
            : 'Only MP4 / WebM / MOV / M4V / OGV video or GIF / WebP image is supported.'
        )
      };
    }
    return { ok: true, resolved, mediaName, ext };
  }

  function validateSplashStat(resolved, mediaName, stat) {
    const clearCached = () => {
      if (cachedSplashInspection && cachedSplashInspection.resolvedPath === resolved) {
        cachedSplashInspection = null;
      }
    };
    if (!stat.isFile()) {
      clearCached();
      return {
        done: true,
        result: makeSplashInvalidResult(
          mediaName,
          0,
          launcherConfig.i18n.enabled ? '所选路径不是有效文件，请重新选择。' : 'Selected path is not a valid file.'
        )
      };
    }
    if (stat.size <= 0) {
      clearCached();
      return {
        done: true,
        result: makeSplashInvalidResult(
          mediaName,
          0,
          launcherConfig.i18n.enabled ? '媒体文件为空，请重新选择。' : 'Media file is empty.'
        )
      };
    }
    if (stat.size > MAX_SPLASH_MEDIA_BYTES) {
      clearCached();
      return {
        done: true,
        result: makeSplashInvalidResult(
          mediaName,
          stat.size,
          launcherConfig.i18n.enabled ? '媒体文件超过 200 MB 限制，请压缩后再试。' : 'Media file exceeds 200 MB limit.'
        )
      };
    }
    if (cachedSplashInspection &&
        cachedSplashInspection.resolvedPath === resolved &&
        cachedSplashInspection.mtimeMs === stat.mtimeMs &&
        cachedSplashInspection.size === stat.size &&
        cachedSplashInspection.result &&
        cachedSplashInspection.result.valid) {
      return { done: true, result: cachedSplashInspection.result };
    }
    return { done: false };
  }

  function finalizeSplashInspection(resolved, mediaName, ext, stat, headerBuf) {
    const detected = detectSplashMedia(headerBuf, ext);
    if (!detected) {
      if (cachedSplashInspection && cachedSplashInspection.resolvedPath === resolved) {
        cachedSplashInspection = null;
      }
      return makeSplashInvalidResult(
        mediaName,
        stat.size,
        launcherConfig.i18n.enabled ? '文件内容不是有效的视频或动图格式，请重新选择。' : 'File content is not a valid video or animated image.'
      );
    }
    const result = {
      valid: true,
      resolvedPath: resolved,
      mime: detected.mime,
      meta: {
        mediaName,
        mediaKind: detected.kind,
        mediaSize: stat.size,
        mediaError: '',
        valid: true
      }
    };
    cachedSplashInspection = {
      resolvedPath: resolved,
      mtimeMs: stat.mtimeMs,
      size: stat.size,
      result
    };
    return result;
  }

  function makeSplashReadError(resolved, mediaName, err, label) {
    if (cachedSplashInspection && cachedSplashInspection.resolvedPath === resolved) {
      cachedSplashInspection = null;
    }
    logDebug(label + ' failed: ' + String(err));
    return makeSplashInvalidResult(
      mediaName,
      0,
      launcherConfig.i18n.enabled ? '媒体文件不存在或无法读取，请重新选择。' : 'Media file does not exist or cannot be read.'
    );
  }

  function inspectSplashMedia(rawPath) {
    const pre = validateSplashPathAndExt(rawPath);
    if (!pre.ok) return pre.result;
    const { resolved, mediaName, ext } = pre;
    try {
      const stat = fs.statSync(resolved);
      const statCheck = validateSplashStat(resolved, mediaName, stat);
      if (statCheck.done) return statCheck.result;
      const header = Buffer.alloc(16);
      const fd = fs.openSync(resolved, 'r');
      let bytesRead = 0;
      try {
        bytesRead = fs.readSync(fd, header, 0, header.length, 0);
      } finally {
        fs.closeSync(fd);
      }
      return finalizeSplashInspection(resolved, mediaName, ext, stat, header.slice(0, bytesRead));
    } catch (e) {
      return makeSplashReadError(resolved, mediaName, e, 'inspectSplashMedia');
    }
  }

  async function inspectSplashMediaAsync(rawPath) {
    const pre = validateSplashPathAndExt(rawPath);
    if (!pre.ok) return pre.result;
    const { resolved, mediaName, ext } = pre;
    try {
      const stat = await fs.promises.stat(resolved);
      const statCheck = validateSplashStat(resolved, mediaName, stat);
      if (statCheck.done) return statCheck.result;
      const header = Buffer.alloc(16);
      const fh = await fs.promises.open(resolved, 'r');
      let bytesRead = 0;
      try {
        const res = await fh.read(header, 0, header.length, 0);
        bytesRead = res && typeof res.bytesRead === 'number' ? res.bytesRead : 0;
      } finally {
        await fh.close();
      }
      return finalizeSplashInspection(resolved, mediaName, ext, stat, header.slice(0, bytesRead));
    } catch (e) {
      return makeSplashReadError(resolved, mediaName, e, 'inspectSplashMediaAsync');
    }
  }

  function loadStaticSkinImageAsync(filePath) {
    const resolved = resolveLocalFilePath(filePath);
    if (!resolved) return Promise.resolve({ dataUrl: '', imageName: '', error: '' });
    const imageName = path.basename(resolved);
    const ext = path.extname(resolved).toLowerCase();
    if (!STATIC_IMAGE_MIME_BY_EXT[ext]) {
      return Promise.resolve({
        dataUrl: '',
        imageName,
        error: launcherConfig.i18n.enabled
          ? '仅支持静态图片格式（PNG / JPG / WebP / BMP / AVIF）。'
          : 'Only static image formats are supported (PNG / JPG / WebP / BMP / AVIF).'
      });
    }
    return fs.promises.stat(resolved)
      .then((stat) => {
        if (!stat.isFile()) {
          return {
            dataUrl: '',
            imageName,
            error: launcherConfig.i18n.enabled ? '所选路径不是有效文件，请重新选择。' : 'Selected path is not a valid file.'
          };
        }
        if (stat.size <= 0) {
          return {
            dataUrl: '',
            imageName,
            error: launcherConfig.i18n.enabled ? '图片文件为空，请重新选择。' : 'Image file is empty.'
          };
        }
        if (stat.size > MAX_SKIN_IMAGE_BYTES) {
          return {
            dataUrl: '',
            imageName,
            error: launcherConfig.i18n.enabled ? '图片体积超过 20 MB 限制，请压缩后再试。' : 'Image exceeds 20 MB limit.'
          };
        }
        return fs.promises.readFile(resolved).then((buf) => {
          const mime = detectStaticImageMime(buf);
          if (!mime) {
            return {
              dataUrl: '',
              imageName,
              error: launcherConfig.i18n.enabled ? '文件内容不是有效的静态图片，请重新选择。' : 'File content is not a valid static image.'
            };
          }
          return {
            dataUrl: `data:${mime};base64,${buf.toString('base64')}`,
            imageName,
            error: ''
          };
        });
      })
      .catch((e) => {
        logDebug('loadStaticSkinImageAsync failed: ' + String(e));
        return {
          dataUrl: '',
          imageName,
          error: launcherConfig.i18n.enabled ? '图片文件不存在或无法读取，请重新选择。' : 'Image file does not exist or cannot be read.'
        };
      });
  }

  function ensureSkinImageLoaded(senderWc) {
    const targetPath = launcherConfig.skin.imagePath;
    if (!targetPath) return Promise.resolve(false);
    if (hasSkinImage) {
      if (senderWc && !senderWc.isDestroyed()) {
        sendSkinUpdateToWc(senderWc, {
          config: launcherConfig.skin,
          includeImage: true,
          meta: skinMeta
        });
      }
      return Promise.resolve(true);
    }
    if (!launcherConfig.skin.enabled && (!senderWc || senderWc.isDestroyed())) {
      return Promise.resolve(false);
    }
    if (skinImageLoadPromise && skinImageLoadPath === targetPath) {
      if (senderWc && !senderWc.isDestroyed()) {
        skinImageWaiters.add(senderWc);
      }
      return skinImageLoadPromise;
    }
    skinImageWaiters.clear();
    if (senderWc && !senderWc.isDestroyed()) {
      skinImageWaiters.add(senderWc);
    }
    const epoch = ++skinImageLoadEpoch;
    skinImageLoadPath = targetPath;
    skinImageLoadPromise = loadStaticSkinImageAsync(targetPath)
      .then((loaded) => {
        if (epoch !== skinImageLoadEpoch || launcherConfig.skin.imagePath !== targetPath) return false;
        skinMeta = { imageName: loaded.imageName, imageError: loaded.error };
        const waiters = Array.from(skinImageWaiters);
        skinImageWaiters.clear();
        if (launcherConfig.skin.enabled) {
          setSkinImageDataUrl(loaded.dataUrl);
          broadcastSkinUpdate({
            config: launcherConfig.skin,
            includeImage: true,
            meta: skinMeta
          });
          for (const wc of waiters) {
            if (wc && !wc.isDestroyed() && !hubWebContents.has(wc)) {
              sendSkinUpdateToWc(wc, {
                config: launcherConfig.skin,
                includeImage: true,
                meta: skinMeta
              });
            }
          }
          return Boolean(loaded.dataUrl);
        }
        const previewDataUrlJson = loaded.dataUrl ? JSON.stringify(loaded.dataUrl) : '""';
        for (const wc of waiters) {
          if (wc && !wc.isDestroyed()) {
            sendSkinUpdateToWc(
              wc,
              {
                config: launcherConfig.skin,
                meta: skinMeta
              },
              previewDataUrlJson
            );
          }
        }
        return Boolean(loaded.dataUrl);
      })
      .finally(() => {
        if (epoch === skinImageLoadEpoch) {
          skinImageLoadPromise = null;
          skinImageLoadPath = '';
          skinImageWaiters.clear();
        }
      });
    return skinImageLoadPromise;
  }

  function loadInitialLauncherConfig() {
    try {
      if (launcherConfigPath && fs.existsSync(launcherConfigPath)) {
        const parsed = JSON.parse(stripUtf8Bom(fs.readFileSync(launcherConfigPath, 'utf8')));
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          rawConfigExtra = Object.assign({}, parsed);
          delete rawConfigExtra.version;
          delete rawConfigExtra.i18n;
          delete rawConfigExtra.skin;
          delete rawConfigExtra.theme;
          delete rawConfigExtra.splash;
          launcherConfig = normalizeLauncherConfig(parsed);
        }
      }
    } catch (err) {
      logDebug('Launcher config load failed, using defaults: ' + String(err));
      launcherConfig = normalizeLauncherConfig(null);
    }

    if (launcherConfig.skin.imagePath) {
      skinMeta = { imageName: path.basename(launcherConfig.skin.imagePath), imageError: '' };
      if (launcherConfig.skin.enabled) {
        // Read and encode active skin asynchronously on libuv worker pool so cold startup never blocks the main thread.
        ensureSkinImageLoaded();
      }
    }
    if (launcherConfig.splash.mediaPath) {
      const targetSplashPath = launcherConfig.splash.mediaPath;
      const ver = setSplashMeta({ mediaName: path.basename(targetSplashPath), mediaKind: '', mediaSize: 0, mediaError: '', valid: false });
      inspectSplashMediaAsync(targetSplashPath)
        .then((inspected) => {
          if (ver !== splashMetaVersion || launcherConfig.splash.mediaPath !== targetSplashPath) return;
          setSplashMeta(inspected.meta);
          broadcastSplashUpdate(null);
        })
        .catch(() => {});
    }
  }

  loadInitialLauncherConfig();

  function buildSerializedConfig() {
    const merged = Object.assign({}, rawConfigExtra, {
      version: launcherConfig.version,
      i18n: launcherConfig.i18n,
      skin: launcherConfig.skin,
      theme: launcherConfig.theme,
      splash: launcherConfig.splash
    });
    return JSON.stringify(merged, null, 2);
  }

  function scheduleSaveLauncherConfig(delayMs, isRetry) {
    if (!launcherConfigPath) return;
    configDiskDirty = true;
    if (!isRetry) {
      configSaveRetries = 0;
    }
    if (configSaveTimer) return;
    configSaveTimer = setTimeout(() => {
      configSaveTimer = null;
      if (configSaving) {
        scheduleSaveLauncherConfig(undefined, isRetry);
        return;
      }
      configSaving = true;
      const epoch = configSaveEpoch;
      configSavingEpoch = epoch;
      configDiskDirty = false;
      let saveFailed = false;
      const serialized = buildSerializedConfig();
      const tmp = `${launcherConfigPath}.${process.pid}.${++tmpFileSeq}.tmp`;
      configInflightTmp = tmp;
      fs.promises.mkdir(path.dirname(launcherConfigPath), { recursive: true })
        .then(() => fs.promises.writeFile(tmp, serialized, 'utf8'))
        .then(() => {
          if (epoch !== configSaveEpoch) {
            return fs.promises.unlink(tmp).catch(() => {});
          }
          return fs.promises.rename(tmp, launcherConfigPath);
        })
        .catch((e) => {
          saveFailed = true;
          if (epoch === configSaveEpoch) configDiskDirty = true;
          logDebug('Launcher config save failed: ' + String(e));
          fs.promises.unlink(tmp).catch(() => {});
        })
        .finally(() => {
          configSaving = false;
          configSavingEpoch = -1;
          if (configInflightTmp === tmp) configInflightTmp = '';
          if (!saveFailed) {
            configSaveRetries = 0;
            if (configDiskDirty) scheduleSaveLauncherConfig();
          } else if (configDiskDirty && configSaveRetries < 3) {
            configSaveRetries++;
            scheduleSaveLauncherConfig(500 * Math.pow(2, configSaveRetries), true);
          }
        });
    }, typeof delayMs === 'number' ? delayMs : 180);
    if (configSaveTimer && typeof configSaveTimer.unref === 'function') {
      configSaveTimer.unref();
    }
  }

  function flushLauncherConfigSync() {
    if (!launcherConfigPath || (!configDiskDirty && !(configSaving && configSavingEpoch === configSaveEpoch))) return;
    if (configSaveTimer) {
      clearTimeout(configSaveTimer);
      configSaveTimer = null;
    }
    configSaveEpoch++;
    configDiskDirty = false;
    if (configInflightTmp) {
      try { fs.unlinkSync(configInflightTmp); } catch (_) {}
      configInflightTmp = '';
    }
    const tmp = `${launcherConfigPath}.${process.pid}.sync.tmp`;
    try {
      fs.mkdirSync(path.dirname(launcherConfigPath), { recursive: true });
      fs.writeFileSync(tmp, buildSerializedConfig(), 'utf8');
      fs.renameSync(tmp, launcherConfigPath);
    } catch (e) {
      configDiskDirty = true;
      logDebug('Sync launcher config flush failed: ' + String(e));
      try { fs.unlinkSync(tmp); } catch (_) {}
    }
  }

  // --- On-Demand Lightweight Translation via Electron net.fetch ---
  let electronNet = null;
  let electronShell = null;
  let electronDialog = null;
  let electronBrowserWindow = null;
  let electronBaseWindow = null;
  let electronWebContentsView = null;
  let electronNativeTheme = null;
  let antigravityGetHubWebContents = null;
  let antigravityGetHubWindows = null;
  const splashWebContentsSet = new WeakSet();
  let nativeThemeOverridden = false;
  let originalNativeThemeSource = 'system';
  let origBuildFromTemplate = null;
  let origSetApplicationMenu = null;
  let lastRawAppMenuTemplate = null;
  let inBuildFromTemplateDepth = 0;
  let inMenuInsertDepth = 0;
  const menuRawTemplateMap = new WeakMap();
  const translatedMenuSet = new WeakSet();
  const hasTranslatedItemsSet = new WeakSet();
  const menuItemOriginals = new WeakMap();

  const hubWebContents = new Set();
  const i18nWebviews = new Set();
  const childFrameRegistry = new Map(); // wc -> Set<WebFrameMain>
  const wcNavGenMap = new WeakMap(); // wc -> committed navigation generation
  const inflight = new Map();
  const activeTranslateControllers = new Set();
  let translateGeneration = 0;
  let childInjectSeq = 0;
  const MAX_TRANSLATE_CONCURRENCY = 4;
  let activeTranslateCount = 0;
  const translateQueue = [];
  const cachedI18nSlots = [
    { key: '', payload: '' }, // allowFrame = false
    { key: '', payload: '' }  // allowFrame = true
  ];

  function runWithTranslateLimit(fn) {
    return new Promise((resolve, reject) => {
      const task = () => {
        activeTranslateCount++;
        Promise.resolve()
          .then(fn)
          .then(resolve, reject)
          .finally(() => {
            activeTranslateCount--;
            if (translateQueue.length > 0 && activeTranslateCount < MAX_TRANSLATE_CONCURRENCY) {
              const next = translateQueue.shift();
              next.run();
            }
          });
      };
      if (activeTranslateCount < MAX_TRANSLATE_CONCURRENCY) {
        task();
      } else {
        translateQueue.push({ run: task, cancel: () => resolve(null) });
      }
    });
  }

  function isFrameAlive(frame) {
    if (!frame) return false;
    try {
      if (frame.detached) return false;
      if (typeof frame.isDestroyed === 'function' && frame.isDestroyed()) return false;
      return true;
    } catch (_) {
      return false;
    }
  }

  function removeChildFrame(wc, frame) {
    const frameSet = childFrameRegistry.get(wc);
    if (!frameSet) return;
    frameSet.delete(frame);
    if (frameSet.size === 0) {
      childFrameRegistry.delete(wc);
    }
  }

  function safeExecChildFrame(wc, frame, jsCode) {
    if (!isFrameAlive(frame)) {
      removeChildFrame(wc, frame);
      return;
    }
    try {
      frame.executeJavaScript(jsCode, true).catch(() => {
        if (!isFrameAlive(frame)) removeChildFrame(wc, frame);
      });
    } catch (_) {
      removeChildFrame(wc, frame);
    }
  }

  const EDGE_TRANSLATE_URL = 'https://edge.microsoft.com/translate/translatetext?from=en&to=zh-Hans&isEnterpriseClient=false';
  const EDGE_COOLDOWN_MS = 180000;
  const GOOGLE_COOLDOWN_MS = 600000;
  const MYMEMORY_COOLDOWN_MS = 600000;
  let edgeCooldownUntil = 0;
  let googleCooldownUntil = 0;
  let myMemoryCooldownUntil = 0;

  async function fetchJsonWithTimeout(url, options, timeoutMs, generation) {
    if (!electronNet || typeof electronNet.fetch !== 'function') return { ok: false, status: 0, data: null };
    let timer = null;
    let controller = null;
    try {
      controller = new AbortController();
      activeTranslateControllers.add(controller);
      timer = setTimeout(() => controller.abort(), timeoutMs);
      const reqOpts = Object.assign({}, options || {}, { signal: controller.signal });
      const resp = await electronNet.fetch(url, reqOpts);
      if (generation !== translateGeneration) return { ok: false, status: 0, data: null, stale: true };
      const status = typeof resp.status === 'number' ? resp.status : 0;
      if (!resp.ok) return { ok: false, status, data: null };
      const data = await resp.json();
      if (generation !== translateGeneration) return { ok: false, status: 0, data: null, stale: true };
      return { ok: true, status, data };
    } catch (e) {
      logDebug('translate fetch error: ' + String(e));
      return { ok: false, status: 0, data: null };
    } finally {
      if (timer) clearTimeout(timer);
      if (controller) activeTranslateControllers.delete(controller);
    }
  }

  async function translateChunkViaEdge(chunk, generation) {
    if (!Array.isArray(chunk) || chunk.length === 0) return null;
    if (Date.now() < edgeCooldownUntil) return null;
    const res = await fetchJsonWithTimeout(
      EDGE_TRANSLATE_URL,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify(chunk)
      },
      8000,
      generation
    );
    if (res.stale) return null;
    if (!res.ok) {
      if (res.status === 429 || res.status === 403 || res.status >= 500) {
        edgeCooldownUntil = Date.now() + EDGE_COOLDOWN_MS;
        logDebug(`edge translate cooldown status=${res.status}`);
      }
      return null;
    }
    const parsed = parseEdgeTranslateResponse(res.data, chunk);
    return Object.keys(parsed).length > 0 ? parsed : null;
  }

  async function translateOneViaGoogle(text, generation) {
    if (Date.now() < googleCooldownUntil) return null;
    const url = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=zh-CN&dt=t&q=' + encodeURIComponent(text);
    const res = await fetchJsonWithTimeout(url, null, 6000, generation);
    if (res.stale) return null;
    if (!res.ok) {
      if (res.status === 429 || res.status === 403) {
        googleCooldownUntil = Date.now() + GOOGLE_COOLDOWN_MS;
        logDebug(`google translate cooldown status=${res.status}`);
      }
      return null;
    }
    if (Array.isArray(res.data) && Array.isArray(res.data[0])) {
      const translated = res.data[0].map((seg) => (Array.isArray(seg) ? seg[0] : '')).join('').trim();
      if (translated && translated !== text) return translated;
    }
    return null;
  }

  async function translateOneViaMyMemory(text, generation) {
    if (text.length > 450 || Date.now() < myMemoryCooldownUntil) return null;
    const url = 'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(text) + '&langpair=en|zh-CN';
    const res = await fetchJsonWithTimeout(url, null, 6000, generation);
    if (res.stale) return null;
    if (!res.ok) {
      if (res.status === 429 || res.status === 403) {
        myMemoryCooldownUntil = Date.now() + MYMEMORY_COOLDOWN_MS;
      }
      return null;
    }
    const status = res.data && res.data.responseStatus;
    const translated = res.data && res.data.responseData && typeof res.data.responseData.translatedText === 'string'
      ? res.data.responseData.translatedText.trim()
      : '';
    if (status === 429 || /MYMEMORY WARNING/i.test(translated)) {
      myMemoryCooldownUntil = Date.now() + MYMEMORY_COOLDOWN_MS;
      return null;
    }
    if (status === 200 && translated && translated !== text) return translated;
    return null;
  }

  async function translateOneFallback(text) {
    if (autoCache[text]) return autoCache[text];
    if (inflight.has(text)) return inflight.get(text);

    const generation = translateGeneration;
    const p = runWithTranslateLimit(async () => {
      try {
        if (generation !== translateGeneration) return null;
        if (autoCache[text]) return autoCache[text];
        let translated = await translateOneViaGoogle(text, generation);
        if (!translated && generation === translateGeneration) {
          translated = await translateOneViaMyMemory(text, generation);
        }
        if (translated && generation === translateGeneration) {
          setAutoCacheEntry(text, translated);
          return translated;
        }
      } finally {
        if (generation === translateGeneration) inflight.delete(text);
      }
      return null;
    });

    inflight.set(text, p);
    return p;
  }

  async function translateBatch(texts) {
    const batchGen = translateGeneration;
    const out = Object.create(null);
    const failed = [];
    const pendingInflight = [];
    const toFetch = [];
    if (Array.isArray(texts)) {
      for (let i = 0; i < texts.length; i++) {
        const t = texts[i];
        if (autoCache[t]) {
          out[t] = autoCache[t];
        } else if (inflight.has(t)) {
          pendingInflight.push(t);
        } else {
          toFetch.push(t);
        }
      }
    }
    if (toFetch.length === 0 && pendingInflight.length === 0) {
      return { out, failed, stale: batchGen !== translateGeneration };
    }

    const waitInflight = pendingInflight.map(async (item) => {
      const p = inflight.get(item);
      let res = p ? await p : autoCache[item];
      if (batchGen !== translateGeneration) return;
      if (!res && autoCache[item]) res = autoCache[item];
      if (!res) res = await translateOneFallback(item);
      if (batchGen !== translateGeneration) return;
      if (res) out[item] = res;
      else failed.push(item);
    });

    const fallbackItems = [];
    if (toFetch.length > 0 && Date.now() >= edgeCooldownUntil) {
      const chunks = chunkTranslateBatch(toFetch, 25, 6000);
      await Promise.all(chunks.map(async (chunk) => {
        const chunkPromise = runWithTranslateLimit(async () => {
          if (batchGen !== translateGeneration) return null;
          return translateChunkViaEdge(chunk, batchGen);
        });
        for (let i = 0; i < chunk.length; i++) {
          const item = chunk[i];
          const itemPromise = chunkPromise.then((map) => (map && map[item]) || null);
          inflight.set(item, itemPromise);
        }
        let edgeMap = null;
        try {
          edgeMap = await chunkPromise;
        } finally {
          if (batchGen === translateGeneration) {
            for (let i = 0; i < chunk.length; i++) {
              inflight.delete(chunk[i]);
            }
          }
        }
        if (batchGen !== translateGeneration) return;
        for (let i = 0; i < chunk.length; i++) {
          const item = chunk[i];
          const tr = edgeMap && edgeMap[item];
          if (tr) {
            setAutoCacheEntry(item, tr);
            out[item] = tr;
          } else {
            fallbackItems.push(item);
          }
        }
      }));
    } else {
      for (let i = 0; i < toFetch.length; i++) fallbackItems.push(toFetch[i]);
    }

    const waitFallbacks = fallbackItems.map(async (item) => {
      if (batchGen !== translateGeneration) return;
      const res = await translateOneFallback(item);
      if (batchGen !== translateGeneration) return;
      if (res) out[item] = res;
      else failed.push(item);
    });

    await Promise.all(waitInflight.concat(waitFallbacks));
    return { out, failed, stale: batchGen !== translateGeneration };
  }

  // --- Renderer Broadcast Helpers ---
  function getLauncherMeta() {
    return {
      launcherVersion: dictVersion,
      dictVersion,
      cacheCount: autoCacheSize,
      configPath: launcherConfigPath,
      configBaseDir,
      homepageUrl: HOMEPAGE_URL,
      skinMeta: Object.assign({}, skinMeta),
      splashMeta: Object.assign({}, splashMeta)
    };
  }

  let lastBroadcastCacheCount = autoCacheSize;
  let cacheCountBroadcastTimer = null;

  function scheduleCacheCountBroadcast() {
    if (autoCacheSize === lastBroadcastCacheCount || cacheCountBroadcastTimer) return;
    cacheCountBroadcastTimer = setTimeout(() => {
      cacheCountBroadcastTimer = null;
      if (autoCacheSize === lastBroadcastCacheCount) return;
      lastBroadcastCacheCount = autoCacheSize;
      broadcastToHubs(
        `window.__AGL_SETTINGS__ && window.__AGL_SETTINGS__.applyState(${JSON.stringify({ meta: getLauncherMeta() })});`
      );
    }, 300);
    if (cacheCountBroadcastTimer && typeof cacheCountBroadcastTimer.unref === 'function') {
      cacheCountBroadcastTimer.unref();
    }
  }

  function broadcastToHubs(jsCode, excludeWc) {
    for (const target of hubWebContents) {
      if (!target || target.isDestroyed()) {
        hubWebContents.delete(target);
        continue;
      }
      if (excludeWc && target === excludeWc) continue;
      target.executeJavaScript(jsCode, true).catch(() => {});
    }
  }

  function broadcastI18nConfig() {
    const payload = JSON.stringify({
      config: launcherConfig.i18n,
      meta: getLauncherMeta()
    });
    const js = `window.__AGL_I18N__ && window.__AGL_I18N__.applyConfig(${JSON.stringify(launcherConfig.i18n)}); window.__AGL_SETTINGS__ && window.__AGL_SETTINGS__.applyState(${payload});`;
    broadcastToHubs(js);

    // Also update live local webviews and child frames (e.g. Swarm UI panels).
    const childJs = `window.__AGL_I18N__ && window.__AGL_I18N__.applyConfig(${JSON.stringify(launcherConfig.i18n)});`;
    for (const target of i18nWebviews) {
      if (!target || target.isDestroyed()) {
        i18nWebviews.delete(target);
        continue;
      }
      target.executeJavaScript(childJs, true).catch(() => {});
    }
    for (const [wc, frames] of childFrameRegistry.entries()) {
      if (!wc || wc.isDestroyed()) {
        childFrameRegistry.delete(wc);
        continue;
      }
      for (const frame of frames) {
        safeExecChildFrame(wc, frame, childJs);
      }
    }
  }

  function buildSkinUpdateJs(payload, explicitImageDataUrlJson) {
    let skinPayloadJson;
    if (explicitImageDataUrlJson !== undefined) {
      const rest = Object.assign({}, payload);
      delete rest.includeImage;
      delete rest.imageDataUrl;
      const restJson = JSON.stringify(rest);
      skinPayloadJson = restJson === '{}'
        ? `{"imageDataUrl":${explicitImageDataUrlJson}}`
        : `${restJson.slice(0, -1)},"imageDataUrl":${explicitImageDataUrlJson}}`;
    } else if (payload && payload.includeImage) {
      const rest = Object.assign({}, payload);
      delete rest.includeImage;
      delete rest.imageDataUrl;
      const restJson = JSON.stringify(rest);
      skinPayloadJson = restJson === '{}'
        ? `{"imageDataUrl":${skinImageDataUrlJson}}`
        : `${restJson.slice(0, -1)},"imageDataUrl":${skinImageDataUrlJson}}`;
    } else {
      skinPayloadJson = JSON.stringify(payload);
    }
    // Send imageDataUrl ONLY once (to __AGL_SKIN__); __AGL_SETTINGS__ subscribes to __AGL_SKIN__
    // and receives snap.imageDataUrl automatically, avoiding 2x multi-MB serialization.
    return `window.__AGL_SKIN__ && window.__AGL_SKIN__.applyFromMain(${skinPayloadJson}); window.__AGL_SETTINGS__ && window.__AGL_SETTINGS__.applyState(${JSON.stringify({
      skinConfig: launcherConfig.skin,
      meta: getLauncherMeta()
    })});`;
  }

  function sendSkinUpdateToWc(targetWc, payload, explicitImageDataUrlJson) {
    if (!targetWc || targetWc.isDestroyed()) return;
    const js = buildSkinUpdateJs(payload, explicitImageDataUrlJson);
    targetWc.executeJavaScript(js, true).catch(() => {});
  }

  function broadcastSkinUpdate(payload, excludeWc) {
    const js = buildSkinUpdateJs(payload);
    broadcastToHubs(js, excludeWc);
  }

  function syncNativeThemeForPreset(preset) {
    if (!electronNativeTheme) return;
    const polarity = getThemePolarity(preset);
    try {
      if (polarity === 'dark' || polarity === 'light') {
        if (!nativeThemeOverridden) {
          originalNativeThemeSource = electronNativeTheme.themeSource || 'system';
          nativeThemeOverridden = true;
        }
        if (electronNativeTheme.themeSource !== polarity) {
          electronNativeTheme.themeSource = polarity;
          logDebug('Synced electron.nativeTheme.themeSource -> ' + polarity);
        }
      } else if (nativeThemeOverridden) {
        const restoreTo = originalNativeThemeSource || 'system';
        nativeThemeOverridden = false;
        if (electronNativeTheme.themeSource !== restoreTo) {
          electronNativeTheme.themeSource = restoreTo;
          logDebug('Restored electron.nativeTheme.themeSource -> ' + restoreTo);
        }
      }
    } catch (e) {
      logDebug('syncNativeThemeForPreset failed: ' + String(e));
    }
  }

  function broadcastThemeUpdate(payload, excludeWc) {
    const js = `window.__AGL_THEME__ && window.__AGL_THEME__.applyFromMain(${JSON.stringify(payload)}); window.__AGL_SETTINGS__ && window.__AGL_SETTINGS__.applyState(${JSON.stringify({
      themeConfig: launcherConfig.theme
    })});`;
    broadcastToHubs(js, excludeWc);
  }

  function broadcastSplashUpdate(excludeWc) {
    const js = `window.__AGL_SETTINGS__ && window.__AGL_SETTINGS__.applyState(${JSON.stringify({
      splashConfig: launcherConfig.splash,
      meta: getLauncherMeta()
    })});`;
    broadcastToHubs(js, excludeWc);
  }

  // --- Loopback Streaming Server & Custom Video Splash Overlay (Plan A) ---
  let splashServer = null;
  let splashServerPort = 0;
  let splashServerPromise = null;
  let splashServerIdleTimer = null;
  const splashServerToken = crypto.randomBytes(16).toString('hex');
  const splashServerTokenBuf = Buffer.from(splashServerToken, 'utf8');
  const activeSplashSessions = new Map(); // sessionId -> { html, mediaPath, mime }
  const activeSplashByWindow = new WeakMap(); // BrowserWindow -> disposeFn

  function isValidSplashToken(token) {
    if (typeof token !== 'string') return false;
    const buf = Buffer.from(token, 'utf8');
    if (buf.length !== splashServerTokenBuf.length) return false;
    return crypto.timingSafeEqual(buf, splashServerTokenBuf);
  }

  function closeSplashServerNow() {
    if (splashServerIdleTimer) {
      clearTimeout(splashServerIdleTimer);
      splashServerIdleTimer = null;
    }
    const srv = splashServer;
    splashServer = null;
    splashServerPort = 0;
    splashServerPromise = null;
    if (srv) {
      try { srv.close(); } catch (_) {}
      try {
        if (typeof srv.closeAllConnections === 'function') {
          srv.closeAllConnections();
        }
      } catch (_) {}
    }
  }

  function scheduleCloseSplashServerIfIdle() {
    if (activeSplashSessions.size > 0 || !splashServer) return;
    if (splashServerIdleTimer) clearTimeout(splashServerIdleTimer);
    splashServerIdleTimer = setTimeout(() => {
      splashServerIdleTimer = null;
      if (activeSplashSessions.size === 0) {
        closeSplashServerNow();
      }
    }, 5000);
    if (splashServerIdleTimer && typeof splashServerIdleTimer.unref === 'function') {
      splashServerIdleTimer.unref();
    }
  }

  function ensureSplashServer() {
    if (splashServer && splashServerPort > 0) {
      if (splashServerIdleTimer) {
        clearTimeout(splashServerIdleTimer);
        splashServerIdleTimer = null;
      }
      return Promise.resolve(splashServerPort);
    }
    if (splashServerPromise) return splashServerPromise;

    splashServerPromise = new Promise((resolve, reject) => {
      const srv = http.createServer((req, res) => {
        try {
          if (req.method !== 'GET' && req.method !== 'HEAD') {
            res.writeHead(405);
            res.end();
            return;
          }
          const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
          const parts = reqUrl.pathname.split('/').filter(Boolean);
          if (parts.length !== 3 || !isValidSplashToken(parts[0])) {
            res.writeHead(403);
            res.end();
            return;
          }
          const kind = parts[1];
          const sessionId = parts[2];
          const sess = activeSplashSessions.get(sessionId);
          if (!sess) {
            res.writeHead(404);
            res.end();
            return;
          }

          if (kind === 'splash') {
            const body = Buffer.from(sess.html, 'utf8');
            res.writeHead(200, {
              'Content-Type': 'text/html; charset=utf-8',
              'Content-Length': body.length,
              'Cache-Control': 'no-store',
              'X-Content-Type-Options': 'nosniff',
              'Content-Security-Policy': "default-src 'none'; media-src 'self'; img-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'"
            });
            if (req.method === 'HEAD') res.end();
            else res.end(body);
            return;
          }

          if (kind === 'media') {
            const pipeMediaStream = (streamOpts) => {
              const stream = streamOpts ? fs.createReadStream(sess.mediaPath, streamOpts) : fs.createReadStream(sess.mediaPath);
              const stopStream = () => { try { stream.destroy(); } catch (_) {} };
              stream.on('error', () => { try { res.destroy(); } catch (_) {} });
              res.on('close', stopStream);
              res.on('error', stopStream);
              stream.pipe(res);
            };
            const serveSplashMedia = (err, stat) => {
              if (req.destroyed || res.destroyed || res.writableEnded) return;
              if (err || !stat || !stat.isFile() || stat.size <= 0 || stat.size > MAX_SPLASH_MEDIA_BYTES) {
                if (!res.headersSent) res.writeHead(404);
                res.end();
                return;
              }
              const totalSize = stat.size;
              const rangeHeader = req.headers && req.headers.range;
              if (rangeHeader) {
                const parsedRange = parseByteRange(rangeHeader, totalSize);
                if (parsedRange && parsedRange.unsatisfiable) {
                  res.writeHead(416, { 'Content-Range': `bytes */${totalSize}` });
                  res.end();
                  return;
                }
                if (parsedRange) {
                  const { start, end } = parsedRange;
                  const chunkSize = end - start + 1;
                  res.writeHead(206, {
                    'Content-Range': `bytes ${start}-${end}/${totalSize}`,
                    'Accept-Ranges': 'bytes',
                    'Content-Length': chunkSize,
                    'Content-Type': sess.mime,
                    'Cache-Control': 'no-store',
                    'X-Content-Type-Options': 'nosniff'
                  });
                  if (req.method === 'HEAD') {
                    res.end();
                    return;
                  }
                  pipeMediaStream({ start, end });
                  return;
                }
              }

              res.writeHead(200, {
                'Content-Type': sess.mime,
                'Content-Length': totalSize,
                'Accept-Ranges': 'bytes',
                'Cache-Control': 'no-store',
                'X-Content-Type-Options': 'nosniff'
              });
              if (req.method === 'HEAD') {
                res.end();
                return;
              }
              pipeMediaStream(null);
            };
            fs.stat(sess.mediaPath, (err, stat) => {
              try {
                serveSplashMedia(err, stat);
              } catch (e) {
                logDebug('Splash media response error: ' + String(e));
                try { res.destroy(); } catch (_) {}
              }
            });
            return;
          }

          res.writeHead(404);
          res.end();
        } catch (e) {
          logDebug('Splash server request error: ' + String(e));
          try {
            if (!res.headersSent) res.writeHead(500);
            res.end();
          } catch (_) {}
        }
      });

      splashServer = srv;

      srv.on('error', (err) => {
        splashServerPromise = null;
        if (splashServer === srv) {
          splashServer = null;
          splashServerPort = 0;
        }
        reject(err);
      });

      srv.listen(0, '127.0.0.1', () => {
        if (splashServer !== srv) {
          try { srv.close(); } catch (_) {}
          reject(new Error('Splash server closed before listening'));
          return;
        }
        const addr = srv.address();
        splashServerPort = addr && typeof addr === 'object' ? addr.port : 0;
        splashServerPromise = null;
        if (typeof srv.unref === 'function') srv.unref();
        logDebug('Splash loopback server listening on 127.0.0.1:' + splashServerPort);
        resolve(splashServerPort);
      });
    });

    return splashServerPromise;
  }

  function resolveHubWebContentsForWindow(win, predicate) {
    if (!win) return null;
    const matches = (wc) => Boolean(wc && !wc.isDestroyed() && (predicate ? predicate(wc) : !splashWebContentsSet.has(wc)));
    try {
      if (typeof antigravityGetHubWebContents === 'function') {
        const wc = antigravityGetHubWebContents(win);
        if (matches(wc)) return wc;
      }
    } catch (_) {}
    try {
      if (matches(win.webContents)) {
        return win.webContents;
      }
    } catch (_) {}
    try {
      if (win.contentView && Array.isArray(win.contentView.children)) {
        for (const child of win.contentView.children) {
          if (child && matches(child.webContents)) {
            return child.webContents;
          }
        }
      }
    } catch (_) {}
    return null;
  }

  function attachCustomSplashOverlay(win, opts) {
    const o = opts && typeof opts === 'object' ? opts : {};
    const isPreview = o.mode === 'preview';
    const fallbackFn = typeof o.fallbackFn === 'function' ? o.fallbackFn : null;
    const senderWc = o.senderWc || null;

    if (!win || (typeof win.isDestroyed === 'function' && win.isDestroyed()) || !win.contentView || !electronWebContentsView) {
      return false;
    }

    // Re-validate media file right before playback so moved/deleted files degrade cleanly.
    let hadPrevMediaError = Boolean(splashMeta.mediaError);
    const inspected = (o.inspected && typeof o.inspected === 'object')
      ? o.inspected
      : inspectSplashMedia(launcherConfig.splash.mediaPath);
    setSplashMeta(inspected.meta);
    if (!inspected.valid || !inspected.resolvedPath || !inspected.mime) {
      broadcastSplashUpdate(null);
      if (isPreview && senderWc) {
        sendToast(
          senderWc,
          inspected.meta.mediaError || (launcherConfig.i18n.enabled ? '请先选择有效的启动视频或动图' : 'Please choose a valid video or animated image first'),
          'error'
        );
      }
      return false;
    }

    // Dispose any existing splash overlay on the same window (e.g. re-clicking Preview).
    const prevDispose = activeSplashByWindow.get(win);
    if (typeof prevDispose === 'function') {
      try { prevDispose(); } catch (_) {}
    }

    const cfg = normalizeSplashConfig(launcherConfig.splash);
    const isDark = electronNativeTheme ? Boolean(electronNativeTheme.shouldUseDarkColors) : true;
    const bgColor = (typeof o.backgroundColor === 'string' && o.backgroundColor.trim())
      ? o.backgroundColor.trim()
      : (isDark ? '#131313' : '#FAFAFA');

    let hubContents = isPreview ? null : resolveHubWebContentsForWindow(win);
    let hubListenersAttached = false;

    let view;
    try {
      view = new electronWebContentsView({
        webPreferences: {
          nodeIntegration: false,
          contextIsolation: true,
          sandbox: true,
          autoplayPolicy: 'no-user-gesture-required'
        }
      });
    } catch (e) {
      logDebug('Failed to construct WebContentsView for splash: ' + String(e));
      return false;
    }

    if (view.webContents) {
      splashWebContentsSet.add(view.webContents);
    }

    try {
      if (typeof view.setBackgroundColor === 'function') {
        view.setBackgroundColor(bgColor);
      }
    } catch (_) {}

    const updateBounds = () => {
      try {
        if (!win || win.isDestroyed() || !view.webContents || view.webContents.isDestroyed()) return;
        const [width, height] = win.getContentSize();
        view.setBounds({ x: 0, y: 0, width, height });
      } catch (_) {}
    };

    try {
      win.contentView.addChildView(view);
      updateBounds();
      win.on('resize', updateBounds);
    } catch (e) {
      logDebug('Failed to attach splash WebContentsView: ' + String(e));
      try { if (view.webContents && !view.webContents.isDestroyed()) view.webContents.close(); } catch (_) {}
      return false;
    }

    const sessionId = crypto.randomBytes(8).toString('hex');
    const startedAt = Date.now();
    const minDurationMs = isPreview
      ? Math.max(Math.round(cfg.minDuration * 1000), 2000)
      : Math.round(cfg.minDuration * 1000);
    const maxSafetyMs = cfg.endMode === 'complete'
      ? 35000
      : Math.max(20000, minDurationMs + 15000);

    let disposed = false;
    let leaving = false;
    let appReady = isPreview;
    let videoEnded = false;
    let mediaStarted = false;
    let hubLoaded = isPreview;
    let readyConsecutiveHits = 0;
    let readinessProbeInFlight = false;
    let minTimer = null;
    let safetyTimer = null;
    let loadWatchdogTimer = null;
    let fadeCleanupTimer = null;
    let readinessPollTimer = null;

    const clearAllTimers = () => {
      if (minTimer) { clearTimeout(minTimer); minTimer = null; }
      if (safetyTimer) { clearTimeout(safetyTimer); safetyTimer = null; }
      if (loadWatchdogTimer) { clearTimeout(loadWatchdogTimer); loadWatchdogTimer = null; }
      if (fadeCleanupTimer) { clearTimeout(fadeCleanupTimer); fadeCleanupTimer = null; }
      if (readinessPollTimer) { clearInterval(readinessPollTimer); readinessPollTimer = null; }
    };

    const detachHubContentsListeners = (target) => {
      hubListenersAttached = false;
      if (!target) return;
      try {
        if (!target.isDestroyed()) {
          target.off('did-finish-load', onHubDidFinishLoad);
          target.off('did-fail-load', onHubDidFailLoad);
        }
      } catch (_) {}
    };

    const cleanupImmediate = () => {
      if (disposed) return;
      disposed = true;
      clearAllTimers();
      if (activeSplashByWindow.get(win) === cleanupImmediate) {
        activeSplashByWindow.delete(win);
      }
      activeSplashSessions.delete(sessionId);
      scheduleCloseSplashServerIfIdle();
      detachHubContentsListeners(hubContents);
      try {
        if (win && !win.isDestroyed()) {
          win.off('resize', updateBounds);
          win.off('closed', onWindowClosed);
          win.contentView.removeChildView(view);
        }
      } catch (_) {}
      try {
        if (view.webContents && !view.webContents.isDestroyed()) {
          view.webContents.close();
        }
      } catch (_) {}
    };

    activeSplashByWindow.set(win, cleanupImmediate);

    const triggerFadeOut = () => {
      if (disposed || leaving) return;
      leaving = true;
      clearAllTimers();
      try {
        if (typeof view.setBackgroundColor === 'function') {
          view.setBackgroundColor('#00000000');
        }
      } catch (_) {}
      try {
        if (view.webContents && !view.webContents.isDestroyed()) {
          view.webContents.executeJavaScript('window.__AGL_SPLASH_LEAVE__ && window.__AGL_SPLASH_LEAVE__();', true).catch(() => {});
        }
      } catch (_) {}
      fadeCleanupTimer = setTimeout(cleanupImmediate, 460);
    };

    const evaluateDismiss = () => {
      if (disposed || leaving) return;
      if (!appReady) return;
      if (inspected.meta.mediaKind === 'video' && cfg.endMode === 'complete') {
        if (videoEnded) {
          triggerFadeOut();
        }
        return;
      }
      const remaining = minDurationMs - (Date.now() - startedAt);
      if (remaining <= 0) {
        triggerFadeOut();
      } else if (!minTimer) {
        minTimer = setTimeout(() => {
          minTimer = null;
          evaluateDismiss();
        }, remaining);
      }
    };

    const handleMediaError = (reason) => {
      if (disposed || leaving) return;
      logDebug('Splash playback error: ' + String(reason));
      const errText = launcherConfig.i18n.enabled
        ? '视频解码或播放失败，请尝试转换为 H.264 MP4 或 WebM 格式。'
        : 'Failed to decode or play video. Please convert to H.264 MP4 or WebM.';
      setSplashMeta(Object.assign({}, splashMeta, { mediaError: errText }));
      broadcastSplashUpdate(null);
      if (isPreview && senderWc) {
        sendToast(senderWc, errText, 'error');
      }
      cleanupImmediate();
      if (!isPreview && !hubLoaded && fallbackFn) {
        try { fallbackFn(); } catch (_) {}
      }
    };

    // Synchronous Hub UI readiness probe (immune to auth-bootstrap redirects and SPA loading spinners).
    const hubReadinessProbeScript = `(function(){
      try {
        if (document.readyState === 'loading' || !document.body) return false;
        var vw = window.innerWidth || 1280;
        var vh = window.innerHeight || 720;
        var isVisible = function(el) {
          if (!el || (el.closest && el.closest('[data-aglaunch-ui]'))) return false;
          var r = el.getBoundingClientRect();
          if (r.width < 18 || r.height < 14) return false;
          var cs = getComputedStyle(el);
          return cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity || '1') > 0.05;
        };
        var inputs = document.querySelectorAll('textarea, [contenteditable="true"], input:not([type="hidden"])');
        for (var i = 0; i < inputs.length; i++) {
          if (isVisible(inputs[i])) return true;
        }
        var landmarks = document.querySelectorAll('aside, nav, [role="navigation"]');
        for (var k = 0; k < landmarks.length; k++) {
          var lr = landmarks[k].getBoundingClientRect();
          if (lr.width >= 120 && lr.height >= 160 && isVisible(landmarks[k])) return true;
        }
        var actions = document.querySelectorAll('button, [role="button"], [role="tab"], a[href]');
        var visibleActions = 0;
        for (var j = 0; j < actions.length; j++) {
          var act = actions[j];
          if (!isVisible(act)) continue;
          var ar = act.getBoundingClientRect();
          if (ar.top < 40 && ar.height <= 36) continue; // skip window titlebar buttons
          visibleActions++;
          if (visibleActions >= 3) return true;
        }
        // A centered loading spinner only vetoes the text heuristic below, never real controls above.
        var spinners = document.querySelectorAll('[role="progressbar"], [aria-busy="true"], [class*="spin" i], [class*="loader" i]');
        for (var s = 0; s < spinners.length; s++) {
          var sp = spinners[s];
          if (sp.closest && sp.closest('[data-aglaunch-ui]')) continue;
          var sr = sp.getBoundingClientRect();
          if (sr.width >= 10 && sr.width <= 96 && sr.height >= 10 && sr.height <= 96) {
            var cx = sr.left + sr.width / 2;
            var cy = sr.top + sr.height / 2;
            if (Math.abs(cx - vw / 2) < vw * 0.15 && Math.abs(cy - vh / 2) < vh * 0.15) {
              var spCs = getComputedStyle(sp);
              if (spCs.display !== 'none' && spCs.visibility !== 'hidden' && parseFloat(spCs.opacity || '1') > 0.05) {
                return false;
              }
            }
          }
        }
        var rawText = '';
        var tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        var tn;
        while (rawText.length < 80 && (tn = tw.nextNode())) {
          var v = tn.nodeValue && tn.nodeValue.trim();
          if (v && (!tn.parentElement || !tn.parentElement.closest || !tn.parentElement.closest('[data-aglaunch-ui], script, style'))) {
            rawText += (rawText ? ' ' : '') + v;
          }
        }
        if (rawText.length >= 32 && !/^(loading|initializing|connecting|starting|加载中|正在加载|正在启动|请稍候)[.。…!！\\s]*$/i.test(rawText)) {
          return true;
        }
        return false;
      } catch (_) {
        return false;
      }
    })();`;

    const isBlankContents = (target) => {
      try {
        const u = typeof target.getURL === 'function' ? target.getURL() : '';
        return !u || u === 'about:blank';
      } catch (_) {
        return true;
      }
    };

    const attachHubContentsListeners = (target) => {
      if (!target || target.isDestroyed() || hubListenersAttached) return;
      hubListenersAttached = true;
      target.on('did-finish-load', onHubDidFinishLoad);
      target.on('did-fail-load', onHubDidFailLoad);
      if (!isPreview && typeof target.isLoadingMainFrame === 'function' && !target.isLoadingMainFrame()) {
        const curUrl = typeof target.getURL === 'function' ? target.getURL() : '';
        if (curUrl && curUrl !== 'about:blank') {
          hubLoaded = true;
        }
      }
    };

    const pollHubReadinessOnce = () => {
      if (disposed || leaving || appReady || readinessProbeInFlight) return;
      if (hubContents && !hubContents.isDestroyed() && !isPreview && isBlankContents(hubContents)) {
        const resolved = resolveHubWebContentsForWindow(win);
        if (resolved && resolved !== hubContents && !resolved.isDestroyed()) {
          detachHubContentsListeners(hubContents);
          hubContents = resolved;
          readyConsecutiveHits = 0;
          attachHubContentsListeners(hubContents);
        }
      }
      if (!hubContents || hubContents.isDestroyed()) {
        detachHubContentsListeners(hubContents);
        const resolved = !isPreview ? resolveHubWebContentsForWindow(win) : null;
        if (resolved && !resolved.isDestroyed()) {
          hubContents = resolved;
          readyConsecutiveHits = 0;
          attachHubContentsListeners(hubContents);
        } else {
          if (Date.now() - startedAt >= 2000) {
            if (readinessPollTimer) {
              clearInterval(readinessPollTimer);
              readinessPollTimer = null;
            }
            appReady = true;
            evaluateDismiss();
          }
          return;
        }
      }
      if (typeof hubContents.isLoadingMainFrame === 'function' && hubContents.isLoadingMainFrame()) {
        readyConsecutiveHits = 0;
        return;
      }
      readinessProbeInFlight = true;
      let probePromise;
      try {
        probePromise = hubContents.executeJavaScript(hubReadinessProbeScript, true);
      } catch (_) {
        readinessProbeInFlight = false;
        readyConsecutiveHits = 0;
        return;
      }
      if (!probePromise || typeof probePromise.then !== 'function') {
        readinessProbeInFlight = false;
        readyConsecutiveHits = 0;
        return;
      }
      probePromise
        .then((ready) => {
          if (disposed || leaving || appReady) return;
          if (ready) {
            readyConsecutiveHits++;
            if (readyConsecutiveHits >= 2) {
              if (readinessPollTimer) {
                clearInterval(readinessPollTimer);
                readinessPollTimer = null;
              }
              appReady = true;
              logDebug('Hub UI ready after ' + (Date.now() - startedAt) + 'ms');
              evaluateDismiss();
            }
          } else {
            readyConsecutiveHits = 0;
          }
        })
        .catch(() => {
          // Transient rejection during auth-bootstrap redirect; keep polling until main UI mounts.
          readyConsecutiveHits = 0;
        })
        .finally(() => {
          readinessProbeInFlight = false;
        });
    };

    const startHubReadinessPolling = () => {
      if (disposed || leaving || appReady || readinessPollTimer) return;
      readinessPollTimer = setInterval(pollHubReadinessOnce, 300);
      pollHubReadinessOnce();
    };

    const onHubDidFinishLoad = () => {
      hubLoaded = true;
      if (disposed) return;
      readyConsecutiveHits = 0;
      startHubReadinessPolling();
    };

    const onHubDidFailLoad = (_ev, code, _desc, _url, isMainFrame) => {
      if (code === -3 || isMainFrame === false) return;
      hubLoaded = true;
      appReady = true;
      evaluateDismiss();
    };

    const onWindowClosed = () => {
      cleanupImmediate();
    };

    win.once('closed', onWindowClosed);
    if (hubContents && !hubContents.isDestroyed()) {
      attachHubContentsListeners(hubContents);
      if (hubLoaded || (!isPreview && isBlankContents(hubContents))) {
        startHubReadinessPolling();
      }
    } else if (!isPreview) {
      // Hub WebContentsView may attach right after attachLoadingOverlay(win); poll to resolve it without stalling 20-35s.
      startHubReadinessPolling();
    }

    if (view.webContents && !view.webContents.isDestroyed()) {
      if (isPreview) {
        view.webContents.once('dom-ready', () => {
          try {
            if (!disposed && view.webContents && !view.webContents.isDestroyed()) {
              view.webContents.focus();
            }
          } catch (_) {}
        });
      }

      view.webContents.on('before-input-event', (ev, input) => {
        if (!input || input.type !== 'keyDown') return;
        if (isPreview && (input.key === 'Escape' || input.key === ' ')) {
          try { if (ev && typeof ev.preventDefault === 'function') ev.preventDefault(); } catch (_) {}
          triggerFadeOut();
        }
      });

      view.webContents.on('console-message', (ev, _level, message) => {
        const msg = typeof message === 'string'
          ? message
          : (ev && typeof ev.message === 'string' ? ev.message : '');
        if (!msg || !msg.startsWith('__AGL_SPLASH_EV__')) return;
        let data;
        try {
          data = JSON.parse(msg.slice('__AGL_SPLASH_EV__'.length));
        } catch (_) {
          return;
        }
        if (!data || typeof data !== 'object') return;
        switch (data.event) {
          case 'playing':
            mediaStarted = true;
            if (loadWatchdogTimer) {
              clearTimeout(loadWatchdogTimer);
              loadWatchdogTimer = null;
            }
            if (hadPrevMediaError || splashMeta.mediaError) {
              hadPrevMediaError = false;
              if (splashMeta.mediaError) {
                setSplashMeta(Object.assign({}, splashMeta, { mediaError: '' }));
              }
              broadcastSplashUpdate(null);
            }
            if (isPreview) evaluateDismiss();
            break;
          case 'ended':
            videoEnded = true;
            if (!appReady && !isPreview && !disposed && !leaving && view.webContents && !view.webContents.isDestroyed()) {
              view.webContents.executeJavaScript('window.__AGL_SPLASH_REPLAY__ && window.__AGL_SPLASH_REPLAY__();', true).catch(() => {});
            } else {
              evaluateDismiss();
            }
            break;
          case 'skip':
            if (isPreview) triggerFadeOut();
            break;
          case 'faded':
            cleanupImmediate();
            break;
          case 'error':
            handleMediaError(data.detail || 'media_error');
            break;
          default:
            break;
        }
      });

      view.webContents.on('did-fail-load', (_ev, code, desc) => {
        if (code === -3) return; // ERR_ABORTED on fast cleanup
        handleMediaError(`load_failed_${code}_${desc}`);
      });
    }

    // Watchdog: if media fails to start within 3.5s, fall back gracefully so startup never stalls.
    loadWatchdogTimer = setTimeout(() => {
      loadWatchdogTimer = null;
      if (!disposed && !mediaStarted) {
        handleMediaError('media_timeout');
      }
    }, 3500);

    safetyTimer = setTimeout(() => {
      safetyTimer = null;
      appReady = true;
      videoEnded = true;
      triggerFadeOut();
    }, maxSafetyMs);

    ensureSplashServer()
      .then((port) => {
        if (disposed || !view.webContents || view.webContents.isDestroyed()) {
          scheduleCloseSplashServerIfIdle();
          return;
        }
        const baseUrl = `http://127.0.0.1:${port}/${splashServerToken}`;
        const mediaUrl = `${baseUrl}/media/${sessionId}`;
        const splashUrl = `${baseUrl}/splash/${sessionId}`;
        const html = buildSplashPageHtml({
          backgroundColor: bgColor,
          mediaUrl,
          mediaKind: inspected.meta.mediaKind,
          fit: cfg.fit,
          muted: cfg.muted,
          volume: cfg.volume,
          loop: cfg.endMode !== 'complete',
          isPreview,
          isZh: launcherConfig.i18n.enabled
        });
        activeSplashSessions.set(sessionId, {
          html,
          mediaPath: inspected.resolvedPath,
          mime: inspected.mime
        });
        view.webContents.loadURL(splashUrl).catch((err) => {
          if (err && (err.code === 'ERR_ABORTED' || err.errno === -3 || String(err).includes('ERR_ABORTED'))) return;
          handleMediaError('loadURL_' + String(err));
        });
      })
      .catch((err) => {
        handleMediaError('server_' + String(err));
      });

    return true;
  }

  function sendToast(wc, text, kind) {
    if (!wc || wc.isDestroyed()) return;
    wc.executeJavaScript(
      `window.__AGL_SETTINGS__ && window.__AGL_SETTINGS__.showNotice(${JSON.stringify(text)}, ${JSON.stringify(kind || 'info')});`,
      true
    ).catch(() => {});
  }

  function openLauncherSettingsInFocusedWindow() {
    let targetWc = null;
    const isHubWc = (wc) => hubWebContents.has(wc);
    try {
      if (electronBrowserWindow && typeof electronBrowserWindow.getFocusedWindow === 'function') {
        targetWc = resolveHubWebContentsForWindow(electronBrowserWindow.getFocusedWindow(), isHubWc);
      }
      if (!targetWc && electronBaseWindow && typeof electronBaseWindow.getFocusedWindow === 'function') {
        targetWc = resolveHubWebContentsForWindow(electronBaseWindow.getFocusedWindow(), isHubWc);
      }
    } catch (_) {}
    if (!targetWc) {
      for (const wc of hubWebContents) {
        if (wc && !wc.isDestroyed()) {
          targetWc = wc;
          break;
        }
      }
    }
    if (!targetWc) return;
    targetWc.executeJavaScript('window.__AGL_OPEN_LAUNCHER_SETTINGS__ && window.__AGL_OPEN_LAUNCHER_SETTINGS__();', true).catch(() => {});
  }

  // --- Native Electron Menu Integration (Live EN <-> ZH Switching) ---
  function cloneMenuTemplate(items) {
    if (!Array.isArray(items)) return items;
    return items.map((item) => {
      if (!item || typeof item !== 'object') return item;
      const copy = Object.assign({}, item);
      if (Array.isArray(copy.submenu)) {
        copy.submenu = cloneMenuTemplate(copy.submenu);
      }
      return copy;
    });
  }

  const MENU_ROLE_DEFAULT_LABELS = Object.freeze({
    copy: 'Copy',
    cut: 'Cut',
    paste: 'Paste',
    pasteandmatchstyle: 'Paste and Match Style',
    delete: 'Delete',
    selectall: 'Select All',
    undo: 'Undo',
    redo: 'Redo',
    reload: 'Reload',
    forcereload: 'Force Reload',
    toggledevtools: 'Toggle Developer Tools',
    resetzoom: 'Actual Size',
    zoomin: 'Zoom In',
    zoomout: 'Zoom Out',
    togglefullscreen: 'Toggle Full Screen',
    minimize: 'Minimize',
    close: 'Close',
    quit: 'Quit'
  });

  function transformMenuTemplate(items, isTopLevel, i18nEnabled) {
    if (!Array.isArray(items)) return items;
    const out = [];
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (!item || typeof item !== 'object') {
        out.push(item);
        continue;
      }
      const cloned = Object.assign({}, item);
      let versionMatch = null;
      if (typeof cloned.label === 'string' && cloned.label) {
        const clean = cloned.label.replace(/&/g, '').trim();
        versionMatch = /^Version\s+([\d.]+)$/i.exec(clean);
        if (i18nEnabled) {
          const translated = translateMenuLabelText(cloned.label, menuMap, isTopLevel);
          if (translated) {
            cloned.label = translated;
          }
        }
      } else if (i18nEnabled && typeof cloned.role === 'string') {
        const fallbackLabel = MENU_ROLE_DEFAULT_LABELS[cloned.role.toLowerCase()];
        if (fallbackLabel) {
          const translated = translateMenuLabelText(fallbackLabel, menuMap, isTopLevel);
          if (translated) {
            cloned.label = translated;
          }
        }
      }
      if (i18nEnabled && typeof cloned.toolTip === 'string' && menuMap[cloned.toolTip]) {
        cloned.toolTip = menuMap[cloned.toolTip];
      }
      if (Array.isArray(cloned.submenu)) {
        cloned.submenu = transformMenuTemplate(cloned.submenu, false, i18nEnabled);
      }
      out.push(cloned);

      if (versionMatch) {
        const nextItem = items[i + 1];
        const nextLabel = nextItem && typeof nextItem.label === 'string'
          ? nextItem.label.replace(/&/g, '').trim()
          : '';
        if (/^(Check for Updates|检查更新)/i.test(nextLabel)) {
          out.push({
            label: i18nEnabled ? '启动器设置...' : 'Launcher Settings...',
            click: openLauncherSettingsInFocusedWindow
          });
        }
      }
    }
    return out;
  }

  function rememberMenuItemOriginal(item, fallbackLabel) {
    if (menuItemOriginals.has(item)) return;
    const origLabel = (typeof item.label === 'string' && item.label)
      ? item.label
      : (typeof fallbackLabel === 'string' ? fallbackLabel : '');
    menuItemOriginals.set(item, {
      label: origLabel,
      toolTip: typeof item.toolTip === 'string' ? item.toolTip : ''
    });
  }

  function translateLiveMenuItem(item, isTopLevel) {
    if (!launcherConfig.i18n.enabled || !item || typeof item !== 'object') return;
    if (!menuItemOriginals.has(item)) {
      if (typeof item.label === 'string' && item.label) {
        const translated = translateMenuLabelText(item.label, menuMap, isTopLevel);
        if (translated && translated !== item.label) {
          rememberMenuItemOriginal(item);
          try { item.label = translated; } catch (_) {}
        }
      } else if (typeof item.role === 'string') {
        const fallbackLabel = MENU_ROLE_DEFAULT_LABELS[item.role.toLowerCase()];
        if (fallbackLabel) {
          const translated = translateMenuLabelText(fallbackLabel, menuMap, isTopLevel);
          if (translated) {
            rememberMenuItemOriginal(item, fallbackLabel);
            try { item.label = translated; } catch (_) {}
          }
        }
      }
      if (typeof item.toolTip === 'string' && menuMap[item.toolTip]) {
        rememberMenuItemOriginal(item);
        try { item.toolTip = menuMap[item.toolTip]; } catch (_) {}
      }
    }
    if (item.submenu) {
      translateLiveMenu(item.submenu, false);
    }
  }

  function rememberTemplateOriginals(menu, rawItems) {
    if (!menu || !Array.isArray(menu.items) || !Array.isArray(rawItems)) return;
    let j = 0;
    for (const item of menu.items) {
      if (!item || typeof item !== 'object') continue;
      if (item.label === '启动器设置...' || item.label === 'Launcher Settings...') {
        if (item.label === '启动器设置...' && !menuItemOriginals.has(item)) {
          menuItemOriginals.set(item, { label: 'Launcher Settings...', toolTip: '' });
        }
        continue;
      }
      const raw = rawItems[j++];
      if (!raw || typeof raw !== 'object') continue;
      let label = typeof raw.label === 'string' ? raw.label : '';
      if (!label && typeof raw.role === 'string') label = MENU_ROLE_DEFAULT_LABELS[raw.role.toLowerCase()] || '';
      const rawToolTip = typeof raw.toolTip === 'string' ? raw.toolTip : '';
      const labelChanged = Boolean(label && label !== item.label);
      const toolTipChanged = Boolean(rawToolTip && rawToolTip !== item.toolTip);
      if ((labelChanged || toolTipChanged) && !menuItemOriginals.has(item)) {
        menuItemOriginals.set(item, {
          label: label || (typeof item.label === 'string' ? item.label : ''),
          toolTip: rawToolTip
        });
      }
      if (item.submenu && Array.isArray(raw.submenu)) rememberTemplateOriginals(item.submenu, raw.submenu);
    }
  }

  function restoreLiveMenu(menu) {
    if (!menu || !Array.isArray(menu.items)) return;
    translatedMenuSet.delete(menu);
    hasTranslatedItemsSet.delete(menu);
    for (const item of menu.items) {
      if (!item || typeof item !== 'object') continue;
      const orig = menuItemOriginals.get(item);
      if (orig) {
        if (orig.label) {
          try { item.label = orig.label; } catch (_) {}
        }
        if (orig.toolTip) {
          try { item.toolTip = orig.toolTip; } catch (_) {}
        }
        menuItemOriginals.delete(item);
      }
      if (item.submenu) restoreLiveMenu(item.submenu);
    }
  }

  function syncLiveMenuLanguage(menu, isTopLevel) {
    if (!menu) return;
    if (launcherConfig.i18n.enabled) {
      if (!translatedMenuSet.has(menu)) {
        translateLiveMenu(menu, isTopLevel);
        translatedMenuSet.add(menu);
        hasTranslatedItemsSet.add(menu);
      }
    } else if (translatedMenuSet.has(menu) || hasTranslatedItemsSet.has(menu)) {
      restoreLiveMenu(menu);
    }
  }

  function translateLiveMenu(menu, isTopLevel) {
    if (!launcherConfig.i18n.enabled) return;
    if (!menu || !Array.isArray(menu.items)) return;
    for (const item of menu.items) {
      translateLiveMenuItem(item, isTopLevel);
    }
  }

  function rebuildApplicationMenu() {
    if (!lastRawAppMenuTemplate || !origBuildFromTemplate || !origSetApplicationMenu) return;
    try {
      let rebuilt;
      inBuildFromTemplateDepth++;
      try {
        rebuilt = origBuildFromTemplate(
          transformMenuTemplate(lastRawAppMenuTemplate, true, launcherConfig.i18n.enabled)
        );
      } finally {
        inBuildFromTemplateDepth--;
      }
      if (rebuilt) {
        menuRawTemplateMap.set(rebuilt, lastRawAppMenuTemplate);
        if (launcherConfig.i18n.enabled) {
          translatedMenuSet.add(rebuilt);
          hasTranslatedItemsSet.add(rebuilt);
          rememberTemplateOriginals(rebuilt, lastRawAppMenuTemplate);
        }
      }
      origSetApplicationMenu(rebuilt);
    } catch (e) {
      logDebug('rebuildApplicationMenu failed: ' + String(e));
    }
  }

  // --- Action Handlers for Renderer Messages ---
  async function handlePickSkinImage(senderWc) {
    if (skinDialogOpen || !electronDialog || typeof electronDialog.showOpenDialog !== 'function') return;
    skinDialogOpen = true;
    try {
      const parentWin = resolveBrowserWindowForWebContents(senderWc) || undefined;
      const opts = {
        title: launcherConfig.i18n.enabled ? '选择自定义皮肤图片（静态图片）' : 'Choose Custom Skin Image (Static Image)',
        properties: ['openFile'],
        filters: [
          {
            name: launcherConfig.i18n.enabled ? '静态图片' : 'Static Images',
            extensions: ['png', 'jpg', 'jpeg', 'webp', 'bmp', 'avif']
          }
        ]
      };
      const res = parentWin
        ? await electronDialog.showOpenDialog(parentWin, opts)
        : await electronDialog.showOpenDialog(opts);
      if (!res || res.canceled || !Array.isArray(res.filePaths) || res.filePaths.length === 0) {
        return;
      }
      const picked = res.filePaths[0];
      const loaded = await loadStaticSkinImageAsync(picked);
      if (loaded.error) {
        skinMeta = Object.assign({}, skinMeta, { imageError: loaded.error });
        broadcastSkinUpdate({ meta: { imageError: loaded.error } });
        return;
      }
      skinImageLoadEpoch++;
      skinImageLoadPromise = null;
      skinImageLoadPath = '';
      skinImageWaiters.clear();
      launcherConfig.skin = normalizeSkinConfig(Object.assign({}, launcherConfig.skin, {
        imagePath: picked,
        enabled: true
      }));
      setSkinImageDataUrl(loaded.dataUrl);
      skinMeta = { imageName: loaded.imageName, imageError: '' };
      scheduleSaveLauncherConfig();
      broadcastSkinUpdate({
        config: launcherConfig.skin,
        includeImage: true,
        meta: skinMeta
      });
    } catch (e) {
      logDebug('handlePickSkinImage error: ' + String(e));
    } finally {
      skinDialogOpen = false;
    }
  }

  async function handlePickSplashMedia(senderWc) {
    if (splashDialogOpen || !electronDialog || typeof electronDialog.showOpenDialog !== 'function') return;
    splashDialogOpen = true;
    try {
      const parentWin = resolveBrowserWindowForWebContents(senderWc) || undefined;
      const opts = {
        title: launcherConfig.i18n.enabled ? '选择自定义启动动画（视频 / 动图）' : 'Choose Custom Startup Animation (Video / Animated Image)',
        properties: ['openFile'],
        filters: [
          {
            name: launcherConfig.i18n.enabled ? '视频与动图' : 'Videos & Animated Images',
            extensions: ['mp4', 'webm', 'mov', 'm4v', 'ogv', 'gif', 'webp']
          }
        ]
      };
      const res = parentWin
        ? await electronDialog.showOpenDialog(parentWin, opts)
        : await electronDialog.showOpenDialog(opts);
      if (!res || res.canceled || !Array.isArray(res.filePaths) || res.filePaths.length === 0) {
        return;
      }
      const picked = res.filePaths[0];
      const inspected = await inspectSplashMediaAsync(picked);
      if (!inspected.valid) {
        setSplashMeta(Object.assign({}, splashMeta, { mediaError: inspected.meta.mediaError }));
        broadcastSplashUpdate(null);
        return;
      }
      launcherConfig.splash = normalizeSplashConfig(Object.assign({}, launcherConfig.splash, {
        mediaPath: picked,
        enabled: true
      }));
      setSplashMeta(inspected.meta);
      scheduleSaveLauncherConfig();
      broadcastSplashUpdate(null);
    } catch (e) {
      logDebug('handlePickSplashMedia error: ' + String(e));
    } finally {
      splashDialogOpen = false;
    }
  }

  function collectAllCandidateWindows() {
    const out = [];
    const seen = new Set();
    const addList = (list) => {
      if (!Array.isArray(list)) return;
      for (let i = 0; i < list.length; i++) {
        const w = list[i];
        if (!w || seen.has(w)) continue;
        if (typeof w.isDestroyed === 'function' && w.isDestroyed()) continue;
        seen.add(w);
        out.push(w);
      }
    };
    try { if (typeof antigravityGetHubWindows === 'function') addList(antigravityGetHubWindows()); } catch (_) {}
    try { if (electronBaseWindow && typeof electronBaseWindow.getAllWindows === 'function') addList(electronBaseWindow.getAllWindows()); } catch (_) {}
    try { if (electronBrowserWindow && typeof electronBrowserWindow.getAllWindows === 'function') addList(electronBrowserWindow.getAllWindows()); } catch (_) {}
    return out;
  }

  function resolveBrowserWindowForWebContents(wc) {
    try {
      if (wc && !wc.isDestroyed()) {
        if (electronBaseWindow && typeof electronBaseWindow.fromWebContents === 'function') {
          const directBase = electronBaseWindow.fromWebContents(wc);
          if (directBase && !directBase.isDestroyed()) return directBase;
        }
        if (electronBrowserWindow && typeof electronBrowserWindow.fromWebContents === 'function') {
          const direct = electronBrowserWindow.fromWebContents(wc);
          if (direct && !direct.isDestroyed()) return direct;
        }
        const wins = collectAllCandidateWindows();
        for (let i = 0; i < wins.length; i++) {
          const w = wins[i];
          if (w.webContents === wc) return w;
          if (typeof antigravityGetHubWebContents === 'function' && antigravityGetHubWebContents(w) === wc) {
            return w;
          }
          if (w.contentView && Array.isArray(w.contentView.children)) {
            for (let j = 0; j < w.contentView.children.length; j++) {
              const ch = w.contentView.children[j];
              if (ch && ch.webContents === wc) return w;
            }
          }
        }
      }
      if (electronBaseWindow && typeof electronBaseWindow.getFocusedWindow === 'function') {
        const focusedBase = electronBaseWindow.getFocusedWindow();
        if (focusedBase && !focusedBase.isDestroyed()) return focusedBase;
      }
      if (electronBrowserWindow && typeof electronBrowserWindow.getFocusedWindow === 'function') {
        const focused = electronBrowserWindow.getFocusedWindow();
        if (focused && !focused.isDestroyed()) return focused;
      }
      const wins = collectAllCandidateWindows();
      if (wins.length > 0) return wins[0];
    } catch (_) {}
    return null;
  }

  async function handlePreviewSplash(senderWc) {
    const targetPath = launcherConfig.splash.mediaPath;
    const inspected = await inspectSplashMediaAsync(targetPath);
    if (launcherConfig.splash.mediaPath !== targetPath) return;
    const targetWin = resolveBrowserWindowForWebContents(senderWc);
    if (!targetWin || (typeof targetWin.isDestroyed === 'function' && targetWin.isDestroyed())) {
      setSplashMeta(inspected.meta);
      broadcastSplashUpdate(null);
      return;
    }
    attachCustomSplashOverlay(targetWin, {
      mode: 'preview',
      senderWc,
      inspected
    });
  }

  async function handleExportDict(senderWc) {
    if (!configBaseDir || !dictPath) return;
    let tmpPath = '';
    try {
      await fs.promises.mkdir(configBaseDir, { recursive: true });
      const outPath = path.join(configBaseDir, 'dict_zh_cn.json');
      tmpPath = `${outPath}.${process.pid}.${++tmpFileSeq}.tmp`;
      const raw = stripUtf8Bom(await fs.promises.readFile(dictPath, 'utf8'));
      let formatted = raw;
      try {
        formatted = JSON.stringify(JSON.parse(raw), null, 2) + '\n';
      } catch (_) {}
      await fs.promises.writeFile(tmpPath, formatted, 'utf8');
      await fs.promises.rename(tmpPath, outPath);
      if (electronShell && typeof electronShell.showItemInFolder === 'function') {
        electronShell.showItemInFolder(outPath);
      }
      sendToast(
        senderWc,
        launcherConfig.i18n.enabled
          ? '已导出词典至配置目录（修改后下次启动自动生效）'
          : 'Dictionary exported to config folder (takes effect on next launch)',
        'success'
      );
    } catch (e) {
      if (tmpPath) {
        await fs.promises.unlink(tmpPath).catch(() => {});
      }
      logDebug('handleExportDict error: ' + String(e));
      sendToast(
        senderWc,
        launcherConfig.i18n.enabled ? '导出词典失败：' + String(e.message || e) : 'Failed to export dictionary',
        'error'
      );
    }
  }

  function handleClearAutoCache(senderWc) {
    translateGeneration++;
    edgeCooldownUntil = 0;
    googleCooldownUntil = 0;
    myMemoryCooldownUntil = 0;
    inflight.clear();
    while (translateQueue.length > 0) {
      const queued = translateQueue.shift();
      if (queued && typeof queued.cancel === 'function') queued.cancel();
    }
    for (const controller of activeTranslateControllers) {
      try { controller.abort(); } catch (_) {}
    }
    activeTranslateControllers.clear();
    autoCache = Object.create(null);
    autoCacheSize = 0;
    lastBroadcastCacheCount = 0;
    if (cacheCountBroadcastTimer) {
      clearTimeout(cacheCountBroadcastTimer);
      cacheCountBroadcastTimer = null;
    }
    cacheJsonStr = '{}';
    cacheJsonDirty = false;
    cacheDiskDirty = false;
    cacheSaveEpoch++;
    cacheJsonVersion++;
    cachePendingUnlink = true;
    cachedI18nSlots[0].key = '';
    cachedI18nSlots[0].payload = '';
    cachedI18nSlots[1].key = '';
    cachedI18nSlots[1].payload = '';
    if (cacheSaveTimer) {
      clearTimeout(cacheSaveTimer);
      cacheSaveTimer = null;
    }
    if (cachePath && !cacheSaving) {
      const clearEpoch = cacheSaveEpoch;
      fs.promises.unlink(cachePath)
        .catch((e) => {
          if (e && e.code === 'ENOENT') return;
          if (clearEpoch === cacheSaveEpoch) {
            logDebug('clear cache unlink error: ' + String(e));
          }
        })
        .finally(() => {
          if (clearEpoch === cacheSaveEpoch && !cacheDiskDirty && !cacheSaving) {
            cachePendingUnlink = false;
          }
        });
    }
    broadcastToHubs(
      `window.__AGL_I18N__ && window.__AGL_I18N__.clearAutoCache(); window.__AGL_SETTINGS__ && window.__AGL_SETTINGS__.applyState(${JSON.stringify({ meta: getLauncherMeta() })});`
    );
    const childClearJs = 'window.__AGL_I18N__ && window.__AGL_I18N__.clearAutoCache();';
    for (const target of i18nWebviews) {
      if (!target || target.isDestroyed()) {
        i18nWebviews.delete(target);
        continue;
      }
      target.executeJavaScript(childClearJs, true).catch(() => {});
    }
    for (const [wc, frames] of childFrameRegistry.entries()) {
      if (!wc || wc.isDestroyed()) {
        childFrameRegistry.delete(wc);
        continue;
      }
      for (const frame of frames) {
        safeExecChildFrame(wc, frame, childClearJs);
      }
    }
    sendToast(
      senderWc,
      launcherConfig.i18n.enabled ? '已清除自动翻译缓存' : 'Auto-translation cache cleared',
      'success'
    );
  }

  const UNSAFE_PATCH_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
  const MAX_TRANSLATE_BATCH_ITEMS = 40;
  const MAX_TRANSLATE_TEXT_LEN = 1200;
  const MAX_TRANSLATE_BATCH_CHARS = 24000;

  function sanitizePatch(patch, excludeKeys) {
    const out = {};
    if (!patch || typeof patch !== 'object' || Array.isArray(patch)) return out;
    for (const key of Object.keys(patch)) {
      if (UNSAFE_PATCH_KEYS.has(key)) continue;
      if (excludeKeys && excludeKeys.includes(key)) continue;
      const val = patch[key];
      if (val !== null && typeof val === 'object') continue;
      out[key] = val;
    }
    return out;
  }

  function sanitizeTranslateTexts(texts) {
    const out = [];
    const seen = new Set();
    let total = 0;
    for (let i = 0; i < texts.length && out.length < MAX_TRANSLATE_BATCH_ITEMS; i++) {
      const t = texts[i];
      if (typeof t !== 'string' || !t || t.length > MAX_TRANSLATE_TEXT_LEN || seen.has(t)) continue;
      if (total + t.length > MAX_TRANSLATE_BATCH_CHARS) break;
      seen.add(t);
      total += t.length;
      out.push(t);
    }
    return out;
  }

  function handleLauncherMessage(senderWc, rawJson, isMainFrameMsg) {
    let msg;
    try {
      msg = JSON.parse(rawJson);
    } catch (_) {
      return;
    }
    if (!msg || typeof msg !== 'object') return;
    if (isMainFrameMsg !== true && msg.type !== 'i18n:translate-batch') return;

    switch (msg.type) {
      case 'i18n:update-config': {
        if (!msg.patch || typeof msg.patch !== 'object') return;
        const prevEnabled = launcherConfig.i18n.enabled;
        launcherConfig.i18n = normalizeI18nConfig(Object.assign({}, launcherConfig.i18n, sanitizePatch(msg.patch)));
        scheduleSaveLauncherConfig();
        if (prevEnabled !== launcherConfig.i18n.enabled) {
          rebuildApplicationMenu();
        }
        broadcastI18nConfig();
        return;
      }
      case 'i18n:translate-batch': {
        if (!launcherConfig.i18n.enabled || !launcherConfig.i18n.autoTranslate) return;
        if (!Array.isArray(msg.texts) || msg.texts.length === 0) return;
        const texts = sanitizeTranslateTexts(msg.texts);
        if (texts.length === 0) return;
        const batchGen = translateGeneration;
        const navGen = wcNavGenMap.get(senderWc) || 0;
        translateBatch(texts).then(({ out, failed, stale }) => {
          if (stale || batchGen !== translateGeneration) return;
          const outCount = Object.keys(out).length;
          if (outCount > 0) {
            scheduleCacheCountBroadcast();
          }
          if (!launcherConfig.i18n.enabled || !launcherConfig.i18n.autoTranslate) return;
          if (!senderWc || senderWc.isDestroyed()) return;
          if ((wcNavGenMap.get(senderWc) || 0) !== navGen) return;
          if (outCount === 0 && failed.length === 0) return;
          const applyJs = `window.__AGL_I18N__ && window.__AGL_I18N__.applyTranslations(${JSON.stringify(out)},${JSON.stringify(failed)});`;
          senderWc.executeJavaScript(applyJs, true).catch(() => {});
          const frames = childFrameRegistry.get(senderWc);
          if (frames) {
            for (const frame of frames) {
              safeExecChildFrame(senderWc, frame, applyJs);
            }
          }
        }).catch(() => {});
        return;
      }
      case 'i18n:clear-cache':
        handleClearAutoCache(senderWc);
        return;
      case 'i18n:export-dict':
        handleExportDict(senderWc).catch((e) => logDebug('handleExportDict error: ' + String(e)));
        return;
      case 'skin:pick-image':
        handlePickSkinImage(senderWc);
        return;
      case 'skin:ensure-image':
        ensureSkinImageLoaded(senderWc).catch((e) => logDebug('ensureSkinImageLoaded error: ' + String(e)));
        return;
      case 'skin:update-config': {
        if (!msg.patch || typeof msg.patch !== 'object') return;
        const safePatch = sanitizePatch(msg.patch, ['imagePath']);
        const wasEnabled = launcherConfig.skin.enabled;
        launcherConfig.skin = normalizeSkinConfig(Object.assign({}, launcherConfig.skin, safePatch));
        // Drop the multi-MB base64 copy while the skin is off; ensureSkinImageLoaded() reloads it on demand.
        if (wasEnabled && !launcherConfig.skin.enabled && hasSkinImage) {
          setSkinImageDataUrl('');
        }
        scheduleSaveLauncherConfig();
        broadcastSkinUpdate({ config: launcherConfig.skin }, senderWc);
        if (launcherConfig.skin.enabled && launcherConfig.skin.imagePath && !hasSkinImage) {
          ensureSkinImageLoaded(senderWc).catch((e) => logDebug('ensureSkinImageLoaded error: ' + String(e)));
        }
        return;
      }
      case 'skin:clear-image':
        skinImageLoadEpoch++;
        skinImageLoadPromise = null;
        skinImageLoadPath = '';
        skinImageWaiters.clear();
        launcherConfig.skin = normalizeSkinConfig(Object.assign({}, launcherConfig.skin, {
          imagePath: '',
          enabled: false
        }));
        setSkinImageDataUrl('');
        skinMeta = { imageName: '', imageError: '' };
        scheduleSaveLauncherConfig();
        broadcastSkinUpdate({
          config: launcherConfig.skin,
          imageDataUrl: '',
          meta: skinMeta
        });
        return;
      case 'skin:reset-defaults':
        launcherConfig.skin = normalizeSkinConfig(Object.assign({}, DEFAULT_SKIN_CONFIG, {
          imagePath: launcherConfig.skin.imagePath,
          enabled: launcherConfig.skin.enabled
        }));
        scheduleSaveLauncherConfig();
        broadcastSkinUpdate({ config: launcherConfig.skin });
        return;
      case 'theme:update-config': {
        if (!msg.patch || typeof msg.patch !== 'object') return;
        launcherConfig.theme = normalizeThemeConfig(Object.assign({}, launcherConfig.theme, sanitizePatch(msg.patch)));
        syncNativeThemeForPreset(launcherConfig.theme.preset);
        scheduleSaveLauncherConfig();
        broadcastThemeUpdate({ config: launcherConfig.theme }, senderWc);
        return;
      }
      case 'splash:pick-media':
        handlePickSplashMedia(senderWc);
        return;
      case 'splash:update-config': {
        if (!msg.patch || typeof msg.patch !== 'object') return;
        const safePatch = sanitizePatch(msg.patch, ['mediaPath']);
        launcherConfig.splash = normalizeSplashConfig(Object.assign({}, launcherConfig.splash, safePatch));
        scheduleSaveLauncherConfig();
        broadcastSplashUpdate(senderWc);
        return;
      }
      case 'splash:clear-media':
        launcherConfig.splash = normalizeSplashConfig(Object.assign({}, launcherConfig.splash, {
          mediaPath: '',
          enabled: false
        }));
        cachedSplashInspection = null;
        setSplashMeta({ mediaName: '', mediaKind: '', mediaSize: 0, mediaError: '', valid: false });
        scheduleSaveLauncherConfig();
        broadcastSplashUpdate(null);
        return;
      case 'splash:reset-defaults':
        launcherConfig.splash = normalizeSplashConfig(Object.assign({}, DEFAULT_SPLASH_CONFIG, {
          mediaPath: launcherConfig.splash.mediaPath,
          enabled: launcherConfig.splash.enabled
        }));
        scheduleSaveLauncherConfig();
        broadcastSplashUpdate(null);
        return;
      case 'splash:preview':
        handlePreviewSplash(senderWc).catch((e) => logDebug('handlePreviewSplash error: ' + String(e)));
        return;
      case 'launcher:open-config-dir':
        if (configBaseDir && electronShell && typeof electronShell.openPath === 'function') {
          fs.promises.mkdir(configBaseDir, { recursive: true })
            .then(() => electronShell.openPath(configBaseDir))
            .catch((e) => logDebug('open-config-dir error: ' + String(e)));
        }
        return;
      case 'launcher:open-homepage':
        try {
          if (electronShell && typeof electronShell.openExternal === 'function') {
            electronShell.openExternal(HOMEPAGE_URL);
          }
        } catch (_) {}
        return;
      default:
        return;
    }
  }

  // --- Renderer Payload Builders ---
  function buildI18nPayload(allowFrame) {
    if (!i18nRendererCode) return '';
    if (cacheJsonDirty) {
      const serialized = JSON.stringify(autoCache);
      cacheJsonDirty = false;
      if (serialized !== cacheJsonStr) {
        cacheJsonStr = serialized;
        cacheJsonVersion++;
      }
    }
    const slot = cachedI18nSlots[allowFrame ? 1 : 0];
    const cfgJson = JSON.stringify(launcherConfig.i18n);
    const key = `${cfgJson}|${cacheJsonVersion}`;
    if (slot.payload && slot.key === key) {
      return slot.payload;
    }
    slot.key = key;
    slot.payload = `(function(){try{var __AGL_I18N_INIT__={config:${cfgJson},dict:${dictJsonStr},cache:${cacheJsonStr},debug:${debug ? 'true' : 'false'},allowFrame:${allowFrame ? 'true' : 'false'}};\n${i18nRendererCode}\n}catch(e){}})();`;
    return slot.payload;
  }

  // Each window load would otherwise re-concatenate (and V8 re-flatten) the renderer source plus
  // a possibly multi-MB skin image string; reuse the last payload while its inputs are unchanged.
  const themePayloadCache = { key: '', payload: '' };
  const settingsPayloadCache = { key: '', payload: '' };

  function buildSkinPayload() {
    if (!skinRendererCode) return '';
    const cfgJson = JSON.stringify(launcherConfig.skin);
    const metaJson = JSON.stringify(skinMeta);
    if (hasSkinImage) {
      // Avoid caching a duplicate multi-MB string containing the Base64 image in skinPayloadCache;
      // keep skinImageDataUrlJson as the single copy and assemble on demand.
      return `(function(){try{var __AGL_SKIN_INIT__={config:${cfgJson},imageDataUrl:${skinImageDataUrlJson},meta:${metaJson}};\n${skinRendererCode}\n}catch(e){}})();`;
    }
    const key = `${cfgJson}|${metaJson}`;
    if (skinPayloadCache.payload && skinPayloadCache.key === key) return skinPayloadCache.payload;
    skinPayloadCache.key = key;
    skinPayloadCache.payload = `(function(){try{var __AGL_SKIN_INIT__={config:${cfgJson},imageDataUrl:"",meta:${metaJson}};\n${skinRendererCode}\n}catch(e){}})();`;
    return skinPayloadCache.payload;
  }

  function buildThemePayload() {
    if (!themeRendererCode) return '';
    const cfgJson = JSON.stringify(launcherConfig.theme);
    if (themePayloadCache.payload && themePayloadCache.key === cfgJson) return themePayloadCache.payload;
    themePayloadCache.key = cfgJson;
    themePayloadCache.payload = `(function(){try{var __AGL_THEME_INIT__={config:${cfgJson}};\n${themeRendererCode}\n}catch(e){}})();`;
    return themePayloadCache.payload;
  }

  function buildSettingsPayload() {
    if (!settingsRendererCode) return '';
    // Omit skinImageDataUrl here: renderer_settings reads it directly from window.__AGL_SKIN__
    // (avoiding a 2nd multi-MB Base64 JSON.stringify + V8 script parse on every window load).
    const cfgJson = JSON.stringify(launcherConfig);
    const metaJson = JSON.stringify(getLauncherMeta());
    const key = cfgJson + '|' + metaJson;
    if (settingsPayloadCache.payload && settingsPayloadCache.key === key) return settingsPayloadCache.payload;
    settingsPayloadCache.key = key;
    settingsPayloadCache.payload = `(function(){try{var __AGL_SETTINGS_INIT__={config:${cfgJson},meta:${metaJson}};\n${settingsRendererCode}\n}catch(e){}})();`;
    return settingsPayloadCache.payload;
  }

  function hasLocalHttpPrefix(rawUrl) {
    return rawUrl.startsWith('http://127.0.0.1') ||
      rawUrl.startsWith('https://127.0.0.1') ||
      rawUrl.startsWith('http://localhost') ||
      rawUrl.startsWith('https://localhost');
  }

  function isAntigravityHubUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string' || !hasLocalHttpPrefix(rawUrl)) return false;
    try {
      const u = new URL(rawUrl);
      if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
      if (u.hostname !== '127.0.0.1' && u.hostname !== 'localhost') return false;
      if (splashServerPort > 0 && String(u.port) === String(splashServerPort)) return false;
      if (u.pathname && u.pathname.startsWith('/' + splashServerToken + '/')) return false;
      return true;
    } catch (_) {
      return false;
    }
  }

  function isLocalUiFrameUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string') return false;
    if (rawUrl === 'about:srcdoc' || rawUrl.startsWith('data:text/html')) return true;
    const target = rawUrl.startsWith('blob:') ? rawUrl.slice(5) : rawUrl;
    if (!hasLocalHttpPrefix(target)) return false;
    try {
      const u = new URL(target);
      return (u.protocol === 'http:' || u.protocol === 'https:') &&
        (u.hostname === '127.0.0.1' || u.hostname === 'localhost');
    } catch (_) {
      return false;
    }
  }

  function isInjectableChildFrame(rawUrl) {
    return isInjectableChildFrameUrl(rawUrl, splashServerPort, splashServerToken);
  }

  function isI18nOnlyWebContents(wcType, rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string') return false;
    if (wcType === 'webview') {
      return rawUrl !== 'about:blank' && isInjectableChildFrame(rawUrl);
    }
    return isDedicatedUiPluginUrl(rawUrl);
  }

  // Pin the Hub origin once Antigravity's own getHubWebContents() confirms it, so other
  // localhost pages (e.g. the built-in browser) never receive injection or privileged IPC.
  let pinnedHubOrigin = '';
  const officialHubWcs = new WeakSet();

  function urlOrigin(rawUrl) {
    try {
      return new URL(rawUrl).origin;
    } catch (_) {
      return '';
    }
  }

  function isOfficialHubWebContents(wc) {
    if (!wc || typeof antigravityGetHubWebContents !== 'function') return false;
    if (officialHubWcs.has(wc)) return true;
    const wins = collectAllCandidateWindows();
    for (let i = 0; i < wins.length; i++) {
      try {
        if (antigravityGetHubWebContents(wins[i]) === wc) {
          officialHubWcs.add(wc);
          return true;
        }
      } catch (_) {}
    }
    return false;
  }

  function hasForeignChildFrame(wc) {
    try {
      const frames = wc.mainFrame && wc.mainFrame.framesInSubtree;
      if (!Array.isArray(frames)) return true;
      const expectedOrigin = pinnedHubOrigin || urlOrigin(typeof wc.getURL === 'function' ? wc.getURL() : '');
      if (!expectedOrigin || expectedOrigin === 'null') return true;
      for (const f of frames) {
        if (f === wc.mainFrame) continue;
        let fOriginProp = '';
        try { fOriginProp = f.origin; } catch (_) {}
        if (typeof fOriginProp === 'string' && fOriginProp && fOriginProp !== expectedOrigin) return true;
        let fUrl = '';
        try { fUrl = f.url || ''; } catch (_) {}
        if (!fUrl || fUrl === 'about:blank') continue;
        const fOrigin = urlOrigin(fUrl);
        if (!fOrigin || fOrigin === 'null' || fOrigin !== expectedOrigin) return true;
      }
      return false;
    } catch (_) {
      return true;
    }
  }

  function isTrustedHub(wc, rawUrl) {
    if (!isAntigravityHubUrl(rawUrl)) return false;
    if (isOfficialHubWebContents(wc)) {
      const origin = urlOrigin(rawUrl);
      if (origin && origin !== pinnedHubOrigin) {
        pinnedHubOrigin = origin;
        for (const other of hubWebContents) {
          if (other === wc || officialHubWcs.has(other)) continue;
          let otherUrl = '';
          try { otherUrl = other.isDestroyed() ? '' : other.getURL(); } catch (_) {}
          if (urlOrigin(otherUrl) !== origin) hubWebContents.delete(other);
        }
      }
      return true;
    }
    if (!pinnedHubOrigin) return true;
    return urlOrigin(rawUrl) === pinnedHubOrigin;
  }

  let electronHooked = false;
  let loadingOverlayHooked = false;
  let utilsHooked = false;

  function attachElectronHooks(electron) {
    if (!electron || electron.__AGLAUNCH_PATCHED__) {
      if (electron && electron.__AGLAUNCH_PATCHED__) electronHooked = true;
      return;
    }
    electron.__AGLAUNCH_PATCHED__ = true;
    electronHooked = true;
    logDebug('Attaching Electron hooks (Menu + web-contents-created + unified IPC)');

    const { app, Menu, net, webFrameMain, shell, dialog, BrowserWindow, BaseWindow, WebContentsView, nativeTheme } = electron;
    if (net) electronNet = net;
    if (shell) electronShell = shell;
    if (dialog) electronDialog = dialog;
    if (BrowserWindow) electronBrowserWindow = BrowserWindow;
    if (BaseWindow) electronBaseWindow = BaseWindow;
    if (WebContentsView) electronWebContentsView = WebContentsView;
    if (nativeTheme) {
      electronNativeTheme = nativeTheme;
      syncNativeThemeForPreset(launcherConfig.theme.preset);
    }

    if (Menu && typeof Menu.buildFromTemplate === 'function') {
      origBuildFromTemplate = Menu.buildFromTemplate.bind(Menu);
      Menu.buildFromTemplate = function patchedBuildFromTemplate(template) {
        try {
          const rawCopy = Array.isArray(template) ? cloneMenuTemplate(template) : null;
          const transformed = transformMenuTemplate(template, true, launcherConfig.i18n.enabled);
          let menu;
          inBuildFromTemplateDepth++;
          try {
            menu = origBuildFromTemplate(transformed);
          } finally {
            inBuildFromTemplateDepth--;
          }
          if (menu) {
            if (rawCopy) menuRawTemplateMap.set(menu, rawCopy);
            if (launcherConfig.i18n.enabled) {
              translatedMenuSet.add(menu);
              hasTranslatedItemsSet.add(menu);
              if (rawCopy) rememberTemplateOriginals(menu, rawCopy);
            }
          }
          return menu;
        } catch (err) {
          logDebug('Menu.buildFromTemplate hook error: ' + String(err));
          return origBuildFromTemplate(template);
        }
      };
    }

    if (Menu && typeof Menu.setApplicationMenu === 'function') {
      origSetApplicationMenu = Menu.setApplicationMenu.bind(Menu);
      Menu.setApplicationMenu = function patchedSetApplicationMenu(menu) {
        try {
          if (!menu) {
            lastRawAppMenuTemplate = null;
          } else {
            lastRawAppMenuTemplate = menuRawTemplateMap.get(menu) || null;
            syncLiveMenuLanguage(menu, true);
          }
        } catch (_) {}
        return origSetApplicationMenu(menu);
      };
    }

    if (Menu && Menu.prototype) {
      if (typeof Menu.prototype.append === 'function') {
        const origAppend = Menu.prototype.append;
        Menu.prototype.append = function patchedMenuAppend(menuItem) {
          const shouldSync = inBuildFromTemplateDepth === 0 && inMenuInsertDepth === 0;
          if (shouldSync) {
            if (launcherConfig.i18n.enabled) {
              try {
                translateLiveMenuItem(menuItem, false);
              } catch (_) {}
              hasTranslatedItemsSet.add(this);
            } else {
              translatedMenuSet.delete(this);
            }
          }
          inMenuInsertDepth++;
          try {
            return origAppend.call(this, menuItem);
          } finally {
            inMenuInsertDepth--;
          }
        };
      }
      if (typeof Menu.prototype.insert === 'function') {
        const origInsert = Menu.prototype.insert;
        Menu.prototype.insert = function patchedMenuInsert(pos, menuItem) {
          const shouldSync = inBuildFromTemplateDepth === 0 && inMenuInsertDepth === 0;
          if (shouldSync) {
            if (launcherConfig.i18n.enabled) {
              try {
                translateLiveMenuItem(menuItem, false);
              } catch (_) {}
              hasTranslatedItemsSet.add(this);
            } else {
              translatedMenuSet.delete(this);
            }
          }
          return origInsert.call(this, pos, menuItem);
        };
      }
      if (typeof Menu.prototype.popup === 'function') {
        const origPopup = Menu.prototype.popup;
        Menu.prototype.popup = function patchedMenuPopup() {
          try {
            syncLiveMenuLanguage(this, false);
          } catch (_) {}
          return origPopup.apply(this, arguments);
        };
      }
    }

    if (app && typeof app.on === 'function') {
      // before-quit can still be cancelled (e.g. an unsaved-changes prompt), so only persist there;
      // the splash server keeps serving until the quit is final.
      app.on('before-quit', () => {
        flushCacheSync();
        flushLauncherConfigSync();
      });
      app.on('will-quit', () => {
        closeSplashServerNow();
        flushCacheSync();
        flushLauncherConfigSync();
        if (logStream) {
          try { logStream.end(); } catch (_) {}
          logStream = null;
        }
      });
    }

    if (app) {
      app.on('web-contents-created', (_event, wc) => {
        if (!wc || wc.isDestroyed()) return;
        const wcType = typeof wc.getType === 'function' ? wc.getType() : '';
        if (wcType === 'devtools') return;

        // Unified renderer -> main IPC bridge over console-message (gated strictly to local Hub URLs & origin frame).
        wc.on('console-message', (ev, _level, message, _line, sourceId) => {
          const msg = typeof message === 'string'
            ? message
            : (ev && typeof ev.message === 'string' ? ev.message : '');
          if (!msg || !msg.startsWith('__AGL_MSG__')) return;
          if (wc.isDestroyed()) return;
          const curUrl = typeof wc.getURL === 'function' ? wc.getURL() : '';
          const trustedHub = wcType !== 'webview' && isTrustedHub(wc, curUrl);
          const localWebview = !trustedHub && isI18nOnlyWebContents(wcType, curUrl);
          if (!trustedHub && !localWebview) return;
          let isMainFrameMsg = trustedHub;
          const senderFrame = ev && ev.frame;
          if (senderFrame) {
            if (!wc.mainFrame || senderFrame !== wc.mainFrame) {
              isMainFrameMsg = false;
              let fUrl = '';
              try { fUrl = senderFrame.url || ''; } catch (_) {}
              if (!isInjectableChildFrame(fUrl)) return;
            }
          } else {
            // Without a verifiable sender frame, privileged messages are only trusted when no foreign frame could have sent them.
            if (isMainFrameMsg && hasForeignChildFrame(wc)) isMainFrameMsg = false;
            const src = typeof sourceId === 'string'
              ? sourceId
              : (ev && typeof ev.sourceId === 'string' ? ev.sourceId : '');
            const srcAllowed = isMainFrameMsg ? isLocalUiFrameUrl(src) : isInjectableChildFrame(src);
            if (src && !srcAllowed && !src.startsWith('debugger') && !src.startsWith('VM') && !src.startsWith('electron/') && !src.startsWith('node:')) {
              return;
            }
          }
          handleLauncherMessage(wc, msg.slice('__AGL_MSG__'.length), isMainFrameMsg);
        });

        wc.once('destroyed', () => {
          hubWebContents.delete(wc);
          i18nWebviews.delete(wc);
          childFrameRegistry.delete(wc);
        });

        let injectedChildFrames = new WeakMap();

        const injectChildFrame = (frame, forceReinject) => {
          if (!i18nRendererCode) return;
          let frameSet = childFrameRegistry.get(wc);
          if (frameSet) {
            for (const existing of frameSet) {
              if (!isFrameAlive(existing)) {
                frameSet.delete(existing);
              }
            }
            if (frameSet.size === 0) {
              childFrameRegistry.delete(wc);
              frameSet = null;
            }
          }
          if (!isFrameAlive(frame)) return;
          let fUrl = '';
          try { fUrl = frame.url || ''; } catch (_) { return; }
          if (!isInjectableChildFrame(fUrl)) {
            if (fUrl) logDebug(`wc skip child-frame url=${fUrl.slice(0, 80)}`);
            return;
          }
          const prev = injectedChildFrames.get(frame);
          if (!forceReinject && prev && prev.url === fUrl) return;
          const entry = { url: fUrl, id: ++childInjectSeq };
          injectedChildFrames.set(frame, entry);
          if (!frameSet) {
            frameSet = new Set();
            childFrameRegistry.set(wc, frameSet);
          }
          frameSet.add(frame);
          logDebug(`wc child-frame url=${fUrl.slice(0, 80)}`);
          const onFail = (e) => {
            if (injectedChildFrames.get(frame) !== entry) return;
            injectedChildFrames.delete(frame);
            removeChildFrame(wc, frame);
            logDebug('child frame executeJavaScript failed: ' + String(e));
          };
          try {
            frame.executeJavaScript(buildI18nPayload(true), true).catch(onFail);
          } catch (e) {
            onFail(e);
          }
        };

        const sweepChildFrames = (rootFrame, forceReinject) => {
          if (!rootFrame || !Array.isArray(rootFrame.framesInSubtree)) return;
          for (const f of rootFrame.framesInSubtree) {
            if (f !== wc.mainFrame && f !== rootFrame) {
              injectChildFrame(f, forceReinject);
            }
          }
        };

        wc.on('did-frame-navigate', (ev, _url, _code, _status, isMainFrame, frameProcessId, frameRoutingId) => {
          const mainFrame = typeof isMainFrame === 'boolean' ? isMainFrame : Boolean(ev && ev.isMainFrame);
          if (mainFrame) return;
          const frame = (ev && ev.senderFrame) ||
            (webFrameMain && typeof webFrameMain.fromId === 'function'
              ? webFrameMain.fromId(frameProcessId, frameRoutingId)
              : null);
          if (frame) {
            injectedChildFrames.delete(frame);
            removeChildFrame(wc, frame);
          }
        });

        let docInjectedI18n = false;
        let docInjectedSkin = false;
        let docInjectedTheme = false;
        let docInjectedSettings = false;
        wcNavGenMap.set(wc, 0);

        wc.on('did-navigate', (_ev, url) => {
          wcNavGenMap.set(wc, (wcNavGenMap.get(wc) || 0) + 1);
          docInjectedI18n = false;
          docInjectedSkin = false;
          docInjectedTheme = false;
          docInjectedSettings = false;
          injectedChildFrames = new WeakMap();
          childFrameRegistry.delete(wc);
          const navUrl = typeof url === 'string' && url
            ? url
            : (typeof wc.getURL === 'function' ? wc.getURL() : '');
          const trustedHub = wcType !== 'webview' && isTrustedHub(wc, navUrl);
          if (!trustedHub) {
            hubWebContents.delete(wc);
          }
          const isLocalWebview = !trustedHub && isI18nOnlyWebContents(wcType, navUrl);
          if (!isLocalWebview) {
            i18nWebviews.delete(wc);
          }
        });

        const injectIfHub = (evName) => {
          if (wc.isDestroyed()) return;
          if (splashWebContentsSet.has(wc)) return;
          const url = typeof wc.getURL === 'function' ? wc.getURL() : '';
          logDebug(`wc event=${evName} type=${wcType} url=${url.slice(0, 80)}`);
          const trustedHub = wcType !== 'webview' && isTrustedHub(wc, url);
          const isLocalWebview = !trustedHub && isI18nOnlyWebContents(wcType, url);
          if (!trustedHub) {
            hubWebContents.delete(wc);
          }
          if (!isLocalWebview) {
            i18nWebviews.delete(wc);
          }
          if (!trustedHub && !isLocalWebview) return;
          if (trustedHub) {
            hubWebContents.add(wc);
            syncNativeThemeForPreset(launcherConfig.theme.preset);
          } else if (isLocalWebview) {
            i18nWebviews.add(wc);
          }

          const navGen = wcNavGenMap.get(wc) || 0;

          if (i18nRendererCode && !docInjectedI18n) {
            docInjectedI18n = true;
            wc.executeJavaScript(buildI18nPayload(isLocalWebview), true).catch((e) => {
              if ((wcNavGenMap.get(wc) || 0) === navGen) docInjectedI18n = false;
              logDebug('i18n executeJavaScript failed: ' + String(e));
            });
          }

          if (trustedHub) {
            if (themeRendererCode && !docInjectedTheme) {
              docInjectedTheme = true;
              wc.executeJavaScript(buildThemePayload(), true).catch((e) => {
                if ((wcNavGenMap.get(wc) || 0) === navGen) docInjectedTheme = false;
                logDebug('theme executeJavaScript failed: ' + String(e));
              });
            }
            if (skinRendererCode && !docInjectedSkin) {
              docInjectedSkin = true;
              wc.executeJavaScript(buildSkinPayload(), true).catch((e) => {
                if ((wcNavGenMap.get(wc) || 0) === navGen) docInjectedSkin = false;
                logDebug('skin executeJavaScript failed: ' + String(e));
              });
            }
            if (settingsRendererCode && !docInjectedSettings) {
              docInjectedSettings = true;
              wc.executeJavaScript(buildSettingsPayload(), true).catch((e) => {
                if ((wcNavGenMap.get(wc) || 0) === navGen) docInjectedSettings = false;
                logDebug('settings executeJavaScript failed: ' + String(e));
              });
            }
          }

          // Sweep already-loaded local UI plugin child frames (e.g. Swarm panel).
          sweepChildFrames(wc.mainFrame, false);
        };

        wc.on('dom-ready', () => injectIfHub('dom-ready'));
        wc.on('did-finish-load', () => injectIfHub('did-finish-load'));

        wc.on('did-frame-finish-load', (ev, isMainFrame, frameProcessId, frameRoutingId) => {
          if (isMainFrame || wc.isDestroyed()) return;
          const mainUrl = typeof wc.getURL === 'function' ? wc.getURL() : '';
          const trustedHub = wcType !== 'webview' && isTrustedHub(wc, mainUrl);
          const isLocalWebview = !trustedHub && isI18nOnlyWebContents(wcType, mainUrl);
          if (!trustedHub && !isLocalWebview) return;
          const frame = (ev && ev.senderFrame) ||
            (webFrameMain && typeof webFrameMain.fromId === 'function'
              ? webFrameMain.fromId(frameProcessId, frameRoutingId)
              : null);
          if (frame) {
            injectChildFrame(frame, true);
            sweepChildFrames(frame, false);
          } else {
            sweepChildFrames(wc.mainFrame, true);
          }
        });
      });
    }
  }

  try {
    attachElectronHooks(require('electron'));
  } catch (_) {}

  function patchLoadingOverlayModule(exported) {
    if (!exported || typeof exported !== 'object' || exported.__AGLAUNCH_SPLASH_PATCHED__) return;
    if (typeof exported.attachLoadingOverlay !== 'function') return;
    exported.__AGLAUNCH_SPLASH_PATCHED__ = true;
    loadingOverlayHooked = true;
    const origAttachLoadingOverlay = exported.attachLoadingOverlay;
    exported.attachLoadingOverlay = function patchedAttachLoadingOverlay(win, foregroundColor, backgroundColor) {
      try {
        if (launcherConfig.splash && launcherConfig.splash.enabled && launcherConfig.splash.mediaPath) {
          const started = attachCustomSplashOverlay(win, {
            backgroundColor,
            mode: 'startup',
            fallbackFn: () => origAttachLoadingOverlay.call(exported, win, foregroundColor, backgroundColor)
          });
          if (started) {
            logDebug('Attached custom video splash overlay');
            return;
          }
        }
      } catch (err) {
        logDebug('Custom splash attach failed, falling back to native overlay: ' + String(err));
      }
      return origAttachLoadingOverlay.call(exported, win, foregroundColor, backgroundColor);
    };
    logDebug('Hooked Antigravity loadingOverlay.attachLoadingOverlay');
  }

  function inspectAndPatchLoadedModule(modId, exported) {
    if (loadingOverlayHooked && utilsHooked) return;
    if (!exported || typeof exported !== 'object' || typeof modId !== 'string') return;
    if (!loadingOverlayHooked && /loadingOverlay(?:\.js)?$/i.test(modId)) {
      try {
        if (typeof exported.attachLoadingOverlay === 'function') {
          patchLoadingOverlayModule(exported);
        }
      } catch (err) {
        logDebug('loadingOverlay hook error: ' + String(err));
      }
      return;
    }
    if (!utilsHooked && /(?:^|[\\/])utils(?:\.js)?$/i.test(modId)) {
      try {
        if (typeof exported.getHubWebContents === 'function') {
          antigravityGetHubWebContents = exported.getHubWebContents;
          if (typeof exported.getHubWindows === 'function') {
            antigravityGetHubWindows = exported.getHubWindows;
          }
          utilsHooked = true;
        }
      } catch (err) {
        logDebug('utils hook error: ' + String(err));
      }
    }
  }

  function scanRequireCacheForAppModules() {
    try {
      const cache = (Module && Module._cache) || (typeof require !== 'undefined' && require.cache);
      if (!cache || typeof cache !== 'object') return;
      const keys = Object.keys(cache);
      for (let i = 0; i < keys.length; i++) {
        const key = keys[i];
        const mod = cache[key];
        if (mod && mod.exports) {
          inspectAndPatchLoadedModule(key, mod.exports);
        }
      }
    } catch (err) {
      logDebug('scanRequireCacheForAppModules failed: ' + String(err));
    }
  }

  scanRequireCacheForAppModules();

  if (!(electronHooked && loadingOverlayHooked && utilsHooked)) {
    const origLoad = Module._load;
    Module._load = function patchedLoad(request) {
      const exported = origLoad.apply(this, arguments);
      if (!electronHooked && request === 'electron' && exported && typeof exported === 'object') {
        try {
          attachElectronHooks(exported);
        } catch (err) {
          logDebug('Hook error: ' + String(err));
        }
      } else if ((!loadingOverlayHooked || !utilsHooked) && typeof request === 'string' && exported && typeof exported === 'object') {
        try {
          inspectAndPatchLoadedModule(request, exported);
        } catch (_) {}
      }
      if (electronHooked && loadingOverlayHooked && utilsHooked) {
        if (Module._load === patchedLoad) {
          Module._load = origLoad;
          logDebug('All hooks attached; restored Module._load');
        }
      }
      return exported;
    };
  }
})();
