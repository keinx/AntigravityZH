'use strict';

// AntigravityZH Optimized Custom Static Image Skin Engine (Renderer)
// Uses TreeWalker surface pruning (zero querySelectorAll + closest thrashing) and rAF-throttled ResizeObserver.
// Exposes window.__AGL_SKIN__ for unified Launcher Settings integration + optional floating live-preview panel.

(function initRendererSkin() {
  const SUPPORTED_SKIN_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp', '.bmp', '.avif'];

  const DEFAULT_SKIN_CONFIG = Object.freeze({
    version: 2,
    enabled: false,
    imagePath: '',
    mode: 'blend',        // 'blend' | 'overlay'
    scope: 'full',        // 'full' | 'main'
    fit: 'cover',         // 'cover' | 'contain' | 'fill'
    position: 'center',   // 'center' | 'top' | 'bottom' | 'left' | 'right'
    opacity: 1.0,         // 0.10 - 1.00
    scrimOpacity: 0.22,   // 0.00 - 0.85
    surfaceOpacity: 0.45, // 0.00 - 0.90
    blur: 0,              // 0 - 24 (px)
    overlayOpacity: 0.18  // 0.03 - 0.50
  });

  const VALID_SKIN_POSITIONS = new Set(['center', 'top', 'bottom', 'left', 'right']);
  const SKIN_POSITION_MAP = Object.freeze({
    center: 'center center',
    top: 'center top',
    bottom: 'center bottom',
    left: 'left center',
    right: 'right center'
  });
  const SKIN_CSS_VAR_KEYS = Object.freeze([
    '--aglaunch-skin-size',
    '--aglaunch-skin-position',
    '--aglaunch-skin-opacity',
    '--aglaunch-skin-overlay-opacity',
    '--aglaunch-skin-scrim-rgb',
    '--aglaunch-skin-scrim-opacity',
    '--aglaunch-skin-filter',
    '--aglaunch-surface-alpha',
    '--aglaunch-panel-backdrop-filter',
    '--aglaunch-modal-backdrop-filter',
    '--aglaunch-skin-bleed',
    '--aglaunch-modal-alpha'
  ]);

  function clampNumber(val, min, max, fallback) {
    if (val === null || val === undefined || typeof val === 'boolean' || (typeof val === 'string' && val.trim() === '')) {
      return fallback;
    }
    const num = typeof val === 'number' ? val : Number(val);
    if (!Number.isFinite(num)) return fallback;
    if (num < min) return min;
    if (num > max) return max;
    return Math.round(num * 1000) / 1000;
  }

  function isUntouchedV1Defaults(src) {
    return (
      src &&
      src.version === 1 &&
      src.opacity === 0.85 &&
      src.scrimOpacity === 0.45 &&
      src.surfaceOpacity === 0.78
    );
  }

  function normalizeSkinConfig(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const migrateV1 = isUntouchedV1Defaults(src);
    const mode = src.mode === 'overlay' ? 'overlay' : 'blend';
    const scope = src.scope === 'main' ? 'main' : 'full';
    const fit = src.fit === 'contain' || src.fit === 'fill' ? src.fit : 'cover';
    const position = VALID_SKIN_POSITIONS.has(src.position) ? src.position : 'center';
    return {
      version: 2,
      enabled: Boolean(src.enabled),
      imagePath: typeof src.imagePath === 'string' ? src.imagePath.trim() : '',
      mode,
      scope,
      fit,
      position,
      opacity: migrateV1 ? DEFAULT_SKIN_CONFIG.opacity : clampNumber(src.opacity, 0.1, 1, DEFAULT_SKIN_CONFIG.opacity),
      scrimOpacity: migrateV1 ? DEFAULT_SKIN_CONFIG.scrimOpacity : clampNumber(src.scrimOpacity, 0, 0.85, DEFAULT_SKIN_CONFIG.scrimOpacity),
      surfaceOpacity: migrateV1 ? DEFAULT_SKIN_CONFIG.surfaceOpacity : clampNumber(src.surfaceOpacity, 0, 0.9, DEFAULT_SKIN_CONFIG.surfaceOpacity),
      blur: Math.round(clampNumber(src.blur, 0, 24, DEFAULT_SKIN_CONFIG.blur)),
      overlayOpacity: clampNumber(src.overlayOpacity, 0.03, 0.5, DEFAULT_SKIN_CONFIG.overlayOpacity)
    };
  }

  function linearToSrgbByte(x) {
    const c = Math.max(0, Math.min(1, x));
    const srgb = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
    return Math.round(srgb * 255);
  }

  function oklabToRgb(L, a, b, alpha) {
    const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
    const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
    const s_ = L - 0.0894841775 * a - 1.2914855480 * b;
    const l = l_ * l_ * l_;
    const m = m_ * m_ * m_;
    const s = s_ * s_ * s_;
    const lr = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
    const lg = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
    const lb = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;
    return {
      r: linearToSrgbByte(lr),
      g: linearToSrgbByte(lg),
      b: linearToSrgbByte(lb),
      a: Math.max(0, Math.min(1, alpha))
    };
  }

  function parseAlphaPart(tok) {
    if (tok === undefined || tok === null || tok === '') return 1;
    const s = String(tok).trim().toLowerCase();
    if (s === 'none') return 0;
    const n = s.endsWith('%') ? Number(s.slice(0, -1)) / 100 : Number(s);
    return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 1;
  }

  const colorParseCache = new Map();

  function parseRgbColor(str) {
    if (typeof str !== 'string' || !str) return null;
    const trimmed = str.trim();
    if (!trimmed || trimmed === 'transparent' || trimmed === 'none') return null;

    if (colorParseCache.has(trimmed)) return colorParseCache.get(trimmed);

    let res = null;
    const m = /^rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+%?|none))?\s*\)$/i.exec(trimmed);
    if (m) {
      res = {
        r: Math.max(0, Math.min(255, Math.round(Number(m[1])))),
        g: Math.max(0, Math.min(255, Math.round(Number(m[2])))),
        b: Math.max(0, Math.min(255, Math.round(Number(m[3])))),
        a: parseAlphaPart(m[4])
      };
    } else if (trimmed[0] === '#') {
      const hexM = /^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(trimmed);
      if (hexM) {
        const h = hexM[1];
        if (h.length === 3 || h.length === 4) {
          res = {
            r: parseInt(h[0] + h[0], 16),
            g: parseInt(h[1] + h[1], 16),
            b: parseInt(h[2] + h[2], 16),
            a: h.length === 4 ? Math.round((parseInt(h[3] + h[3], 16) / 255) * 1000) / 1000 : 1
          };
        } else {
          res = {
            r: parseInt(h.slice(0, 2), 16),
            g: parseInt(h.slice(2, 4), 16),
            b: parseInt(h.slice(4, 6), 16),
            a: h.length === 8 ? Math.round((parseInt(h.slice(6, 8), 16) / 255) * 1000) / 1000 : 1
          };
        }
      }
    } else {
      const srgb = /^color\(\s*srgb\s+([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?%?|none)\s+([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?%?|none)\s+([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?%?|none)(?:\s*\/\s*([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?%?|none))?\s*\)$/i.exec(trimmed);
      if (srgb) {
        const ch = (v) => {
          const low = v.toLowerCase();
          if (low === 'none') return 0;
          const num = low.endsWith('%') ? Number(low.slice(0, -1)) / 100 : Number(low);
          return Number.isFinite(num) ? Math.max(0, Math.min(255, Math.round(num * 255))) : NaN;
        };
        const r = ch(srgb[1]);
        const g = ch(srgb[2]);
        const b = ch(srgb[3]);
        if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
          res = { r, g, b, a: parseAlphaPart(srgb[4]) };
        }
      } else {
        const oklabM = /^oklab\(\s*([^)]+)\s*\)$/i.exec(trimmed);
        if (oklabM) {
          const parts = oklabM[1].split(/[\s/]+/).filter(Boolean);
          if (parts.length >= 3) {
            const p0 = parts[0].toLowerCase();
            const p1 = parts[1].toLowerCase();
            const p2 = parts[2].toLowerCase();
            const L = p0 === 'none' ? 0 : (p0.endsWith('%') ? parseFloat(p0) / 100 : parseFloat(p0));
            const a = p1 === 'none' ? 0 : (p1.endsWith('%') ? parseFloat(p1) * 0.004 : parseFloat(p1));
            const b = p2 === 'none' ? 0 : (p2.endsWith('%') ? parseFloat(p2) * 0.004 : parseFloat(p2));
            if (Number.isFinite(L) && Number.isFinite(a) && Number.isFinite(b)) {
              res = oklabToRgb(L, a, b, parseAlphaPart(parts[3]));
            }
          }
        } else {
          const oklchM = /^oklch\(\s*([^)]+)\s*\)$/i.exec(trimmed);
          if (oklchM) {
            const parts = oklchM[1].split(/[\s/]+/).filter(Boolean);
            if (parts.length >= 3) {
              const p0 = parts[0].toLowerCase();
              const p1 = parts[1].toLowerCase();
              const p2 = parts[2].toLowerCase();
              const L = p0 === 'none' ? 0 : (p0.endsWith('%') ? parseFloat(p0) / 100 : parseFloat(p0));
              const C = p1 === 'none' ? 0 : (p1.endsWith('%') ? parseFloat(p1) * 0.004 : parseFloat(p1));
              let hRad = 0;
              if (p2 !== 'none') {
                if (p2.endsWith('grad')) hRad = parseFloat(p2) * (Math.PI / 200);
                else if (p2.endsWith('rad')) hRad = parseFloat(p2);
                else if (p2.endsWith('turn')) hRad = parseFloat(p2) * Math.PI * 2;
                else hRad = parseFloat(p2) * (Math.PI / 180);
              }
              if (Number.isFinite(L) && Number.isFinite(C) && Number.isFinite(hRad)) {
                res = oklabToRgb(L, C * Math.cos(hRad), C * Math.sin(hRad), parseAlphaPart(parts[3]));
              }
            }
          }
        }
      }
    }

    if (res && res.a <= 0) res = null;
    if (colorParseCache.size < 256) colorParseCache.set(trimmed, res);
    return res;
  }

  function isDarkRgb(rgb) {
    if (!rgb) return true;
    const lum = (0.2126 * rgb.r + 0.7152 * rgb.g + 0.0722 * rgb.b) / 255;
    return lum < 0.5;
  }

  function isNeutralSurfaceColor(rgb) {
    if (!rgb || rgb.a < 0.6) return false;
    const max = Math.max(rgb.r, rgb.g, rgb.b);
    const min = Math.min(rgb.r, rgb.g, rgb.b);
    return max - min <= 36;
  }

  function resolveCssVars(config, isDark, alreadyNormalized) {
    const cfg = alreadyNormalized ? config : normalizeSkinConfig(config);
    const bgSize = cfg.fit === 'fill' ? '100% 100%' : cfg.fit;
    const scrimRgb = isDark ? '11, 13, 18' : '248, 250, 252';
    const modalAlpha = Math.max(0.84, Math.min(0.95, Math.round((0.76 + cfg.surfaceOpacity * 0.2) * 1000) / 1000));
    const skinFilter = cfg.blur > 0 ? `blur(${cfg.blur}px)` : 'none';
    const panelBackdropFilter = cfg.surfaceOpacity > 0.04 ? 'blur(10px)' : 'none';
    const modalBackdropFilter = cfg.blur > 0 ? `blur(${Math.min(24, Math.max(6, cfg.blur))}px)` : 'none';
    // The bleed only exists to push blurred (semi-transparent) edges outside the viewport.
    const skinBleed = cfg.blur > 0 ? Math.max(12, Math.ceil(cfg.blur * 2)) + 'px' : '0px';
    return {
      '--aglaunch-skin-size': bgSize,
      '--aglaunch-skin-position': SKIN_POSITION_MAP[cfg.position] || 'center center',
      '--aglaunch-skin-opacity': String(cfg.opacity),
      '--aglaunch-skin-overlay-opacity': String(cfg.overlayOpacity),
      '--aglaunch-skin-scrim-rgb': scrimRgb,
      '--aglaunch-skin-scrim-opacity': String(cfg.scrimOpacity),
      '--aglaunch-skin-filter': skinFilter,
      '--aglaunch-surface-alpha': String(cfg.surfaceOpacity),
      '--aglaunch-panel-backdrop-filter': panelBackdropFilter,
      '--aglaunch-modal-backdrop-filter': modalBackdropFilter,
      '--aglaunch-skin-bleed': skinBleed,
      '--aglaunch-modal-alpha': String(modalAlpha)
    };
  }

  const ALLOWED_SKIN_URL_RE = /^(?:blob:|data:image\/(?!svg\+xml)(?:png|jpeg|webp|bmp|avif)[;,])/i;

  function escapeCssUrl(url) {
    if (typeof url !== 'string' || !url) return '';
    return url.replace(/[\\"\r\n\f]/g, (c) => '\\' + c.charCodeAt(0).toString(16) + ' ');
  }

  function parseBase64DataUrl(dataUrl) {
    if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) return null;
    const comma = dataUrl.indexOf(',');
    if (comma <= 5) return null;
    const header = dataUrl.slice(0, comma);
    const m = /^data:(image\/(?:png|jpeg|webp|bmp|avif));base64$/i.exec(header);
    if (!m) return null;
    const base64 = dataUrl.slice(comma + 1);
    if (!base64) return null;
    return { mime: m[1].toLowerCase(), base64 };
  }

  function dataUrlToBlobUrl(dataUrl) {
    if (typeof dataUrl !== 'string' || !dataUrl || !ALLOWED_SKIN_URL_RE.test(dataUrl)) {
      return { url: '', isBlob: false };
    }
    if (typeof Blob !== 'function' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function' || typeof atob !== 'function') {
      return { url: dataUrl, isBlob: false };
    }
    const parsed = parseBase64DataUrl(dataUrl);
    if (!parsed) return { url: dataUrl, isBlob: false };
    try {
      const b64 = /\s/.test(parsed.base64) ? parsed.base64.replace(/\s+/g, '') : parsed.base64;
      // Decode in 64 KB base64 chunks (multiple of 4) to avoid peak temporary string bloat.
      const CHUNK = 65536;
      const parts = [];
      for (let off = 0; off < b64.length; off += CHUNK) {
        const bin = atob(b64.slice(off, off + CHUNK));
        const len = bin.length;
        const arr = new Uint8Array(len);
        for (let i = 0; i < len; i++) arr[i] = bin.charCodeAt(i);
        parts.push(arr);
      }
      const blob = new Blob(parts, { type: parsed.mime });
      return { url: URL.createObjectURL(blob), isBlob: true, blob, mime: parsed.mime };
    } catch (_) {
      return { url: dataUrl, isBlob: false };
    }
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      DEFAULT_SKIN_CONFIG,
      SUPPORTED_SKIN_EXTENSIONS,
      clampNumber,
      normalizeSkinConfig,
      parseRgbColor,
      parseBase64DataUrl,
      dataUrlToBlobUrl,
      escapeCssUrl,
      isDarkRgb,
      isNeutralSurfaceColor,
      resolveCssVars
    };
    return;
  }

  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__AGL_SKIN_INSTALLED__) return;

  const isLocalHub = (location.protocol === 'https:' || location.protocol === 'http:') &&
    (location.hostname === '127.0.0.1' || location.hostname === 'localhost');
  if (!isLocalHub) return;

  window.__AGL_SKIN_INSTALLED__ = true;

  const init = typeof __AGL_SKIN_INIT__ !== 'undefined' && __AGL_SKIN_INIT__ ? __AGL_SKIN_INIT__ : {};
  let skinConfig = normalizeSkinConfig(init.config);
  let skinImageDataUrl = '';
  let skinImageIsBlob = false;
  let skinImageDownsampled = false;
  let lastImageFingerprint = '';
  let downsampleToken = 0;
  let skinMeta = init.meta && typeof init.meta === 'object'
    ? Object.assign({ imageName: '', imageError: '' }, init.meta)
    : { imageName: '', imageError: '' };

  function fingerprintImageUrl(rawUrl) {
    if (typeof rawUrl !== 'string' || !rawUrl) return '';
    const len = rawUrl.length;
    if (len <= 192) return len + ':' + rawUrl;
    const mid = Math.floor(len / 2);
    return len + ':' + rawUrl.slice(0, 64) + ':' + rawUrl.slice(mid, mid + 64) + ':' + rawUrl.slice(-64);
  }

  function revokeActiveSkinBlob(ev) {
    if (ev && ev.persisted) return;
    downsampleToken++;
    if (skinImageIsBlob && skinImageDataUrl && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
      try { URL.revokeObjectURL(skinImageDataUrl); } catch (_) {}
    }
    skinImageDataUrl = '';
    skinImageIsBlob = false;
    skinImageDownsampled = false;
    lastImageFingerprint = '';
  }

  // Decoded wallpapers cost width*height*4 bytes of GPU/raster memory (a 6K photo ≈ 100 MB);
  // re-encode anything much larger than the screen down to screen size × DPR.
  function maybeDownsampleSkinImage(blob, mime) {
    if (!blob || typeof createImageBitmap !== 'function' || typeof URL === 'undefined') return;
    if (/gif|svg/i.test(mime || '')) return;
    const token = ++downsampleToken;
    const sourceUrl = skinImageDataUrl;
    const stillCurrent = () => token === downsampleToken && skinImageDataUrl === sourceUrl;
    createImageBitmap(blob).then((probe) => {
      const iw = probe.width;
      const ih = probe.height;
      if (typeof probe.close === 'function') probe.close();
      const dpr = window.devicePixelRatio || 1;
      const scr = window.screen || {};
      const sw = Math.max(scr.width || 0, window.innerWidth || 0) * dpr;
      const sh = Math.max(scr.height || 0, window.innerHeight || 0) * dpr;
      if (!iw || !ih || !sw || !sh || !stillCurrent()) return null;
      const scale = Math.max(sw / iw, sh / ih);
      if (scale >= 0.8) return null;
      return createImageBitmap(blob, {
        resizeWidth: Math.max(1, Math.round(iw * scale)),
        resizeHeight: Math.max(1, Math.round(ih * scale)),
        resizeQuality: 'high'
      });
    }).then((bmp) => {
      if (!bmp) return null;
      let canvas;
      try {
        if (!stillCurrent()) return null;
        if (typeof OffscreenCanvas === 'function') {
          canvas = new OffscreenCanvas(bmp.width, bmp.height);
        } else {
          canvas = document.createElement('canvas');
          canvas.width = bmp.width;
          canvas.height = bmp.height;
        }
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;
        ctx.drawImage(bmp, 0, 0);
      } finally {
        if (typeof bmp.close === 'function') bmp.close();
      }
      const type = mime === 'image/jpeg' ? 'image/jpeg' : 'image/webp';
      if (typeof canvas.convertToBlob === 'function') return canvas.convertToBlob({ type, quality: 0.92 });
      return new Promise((resolve) => canvas.toBlob(resolve, type, 0.92));
    }).then((small) => {
      if (!small || !stillCurrent()) return;
      const prevUrl = skinImageDataUrl;
      skinImageDataUrl = URL.createObjectURL(small);
      skinImageIsBlob = true;
      try { URL.revokeObjectURL(prevUrl); } catch (_) {}
      applySkinVisuals();
    }).catch(() => {});
  }

  function setSkinImageUrlFromData(rawUrl, skipDownsample) {
    const nextRaw = typeof rawUrl === 'string' && ALLOWED_SKIN_URL_RE.test(rawUrl) ? rawUrl : '';
    const nextFp = fingerprintImageUrl(nextRaw);
    if (nextFp && nextFp === lastImageFingerprint && skinImageDataUrl && (skipDownsample || skinImageDownsampled)) {
      return;
    }
    const prevUrl = skinImageDataUrl;
    const prevWasBlob = skinImageIsBlob;
    lastImageFingerprint = nextFp;
    skinImageDownsampled = Boolean(nextRaw && !skipDownsample);
    downsampleToken++;
    let converted = null;
    if (nextRaw) {
      converted = dataUrlToBlobUrl(nextRaw);
      skinImageDataUrl = converted.url;
      skinImageIsBlob = converted.isBlob;
    } else {
      skinImageDataUrl = '';
      skinImageIsBlob = false;
    }
    if (prevWasBlob && prevUrl && prevUrl !== skinImageDataUrl && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
      try { URL.revokeObjectURL(prevUrl); } catch (_) {}
    }
    if (!skipDownsample && converted && converted.blob) maybeDownsampleSkinImage(converted.blob, converted.mime);
  }

  if (skinConfig.enabled && typeof init.imageDataUrl === 'string' && init.imageDataUrl) {
    setSkinImageUrlFromData(init.imageDataUrl);
  }

  if (typeof __AGL_SKIN_INIT__ !== 'undefined') {
    try { __AGL_SKIN_INIT__ = null; } catch (_) {}
  }

  const STYLE_ID = 'aglaunch-skin-style';
  const LAYER_ID = 'aglaunch-skin-layer';
  const PANEL_ID = 'aglaunch-skin-floating-panel';

  const STRUCTURAL_TAGS = new Set(['DIV', 'MAIN', 'ASIDE', 'NAV', 'SECTION', 'HEADER', 'FOOTER', 'ARTICLE']);
  const SKIP_SUBTREE_SELECTOR = [
    '[data-aglaunch-ui]',
    '[data-aglaunch-skip]',
    '.monaco-editor',
    '.xterm',
    '.cm-editor',
    'pre',
    'code',
    'svg',
    'canvas',
    'img',
    'video',
    '.markdown',
    '.markdown-body',
    '.prose'
  ].join(',');

  const SKIP_SELF_SELECTOR = [
    'button',
    'a',
    'input',
    'textarea',
    'select',
    '[role="button"]',
    '[role="switch"]',
    '[role="tab"]',
    '[role="menuitem"]',
    '[role="option"]',
    '[role="tooltip"]'
  ].join(',');

  const MODAL_SELECTOR = '[role="dialog"], [aria-modal="true"], dialog, [role="menu"], [role="listbox"], [data-radix-popper-content-wrapper]';

  let currentIsDark = true;
  let themeDarkInitialized = false;
  let currentScopeEl = null;
  let scopeResizeObserver = null;
  let scopeRebindRafId = 0;
  let scopeRebindBackoffUntil = 0;
  let resizeRafPending = false;
  let panelClampRafPending = false;
  let surfaceScanTimer = null;
  let surfaceScanIdle = 0;
  let pendingSurfaceForce = false;
  let surfaceScanDirtyWhileHidden = false;
  let saveTimer = null;
  let pendingPatch = null;
  let panelEl = null;
  let panelPos = null;
  let cancelPanelDrag = null;
  let themeObs = null;
  let lastThemeSignature = '';
  let lastThemeActiveAttr = '';
  let lastThemePolarityAttr = '';
  let ignoredSurfaces = new WeakSet();

  function resetIgnoredSurfaces() {
    ignoredSurfaces = new WeakSet();
  }

  const stateListeners = new Set();
  // True while a slider drag is applying intermediate values; listeners may coalesce those updates.
  let emittingTransient = false;
  function emitStateChange() {
    const snap = {
      config: Object.assign({}, skinConfig),
      imageDataUrl: skinImageDataUrl,
      meta: Object.assign({}, skinMeta),
      isDark: currentIsDark,
      transient: emittingTransient
    };
    for (const fn of stateListeners) {
      try { fn(snap); } catch (_) {}
    }
  }

  function isZh() {
    if (window.__AGL_I18N__ && typeof window.__AGL_I18N__.getConfig === 'function') {
      return Boolean(window.__AGL_I18N__.getConfig().enabled);
    }
    return true;
  }

  function sendLauncherMsg(payload) {
    try {
      console.debug('__AGL_MSG__' + JSON.stringify(payload));
    } catch (_) {}
  }

  function schedulePersistPatch(patch) {
    pendingPatch = Object.assign(pendingPatch || {}, patch);
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      saveTimer = null;
      const toSend = pendingPatch;
      pendingPatch = null;
      if (toSend) {
        sendLauncherMsg({ type: 'skin:update-config', patch: toSend });
      }
    }, 180);
  }

  function flushPersistNow(patch) {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    const merged = Object.assign(pendingPatch || {}, patch || {});
    pendingPatch = null;
    if (Object.keys(merged).length > 0) {
      sendLauncherMsg({ type: 'skin:update-config', patch: merged });
    }
  }

  function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.setAttribute('data-aglaunch-skip', '1');
    style.textContent = `
      #${LAYER_ID} {
        position: fixed;
        top: 0;
        left: 0;
        width: 100vw;
        height: 100vh;
        pointer-events: none;
        overflow: hidden;
        display: none;
        z-index: -9998;
        contain: strict;
      }
      html[data-aglaunch-skin-active="1"] #${LAYER_ID} {
        display: block;
      }
      html[data-aglaunch-skin-mode="overlay"] #${LAYER_ID} {
        z-index: 2147483000;
      }
      #${LAYER_ID} .aglaunch-skin-img {
        position: absolute;
        inset: calc(var(--aglaunch-skin-bleed, 0px) * -1);
        background-repeat: no-repeat;
        background-size: var(--aglaunch-skin-size, cover);
        background-position: var(--aglaunch-skin-position, center center);
        opacity: var(--aglaunch-skin-opacity, 1);
        filter: var(--aglaunch-skin-filter, none);
      }
      html[data-aglaunch-skin-mode="overlay"] #${LAYER_ID} .aglaunch-skin-img {
        opacity: var(--aglaunch-skin-overlay-opacity, 0.18);
      }
      #${LAYER_ID} .aglaunch-skin-scrim {
        position: absolute;
        inset: 0;
        background-color: rgba(var(--aglaunch-skin-scrim-rgb, 11, 13, 18), var(--aglaunch-skin-scrim-opacity, 0.22));
      }
      html[data-aglaunch-skin-mode="overlay"] #${LAYER_ID} .aglaunch-skin-scrim {
        display: none;
      }

      html[data-aglaunch-skin-mode="blend"][data-aglaunch-skin-scope="full"],
      html[data-aglaunch-skin-mode="blend"][data-aglaunch-skin-scope="full"] body {
        background-color: transparent !important;
        background-image: none !important;
      }
      html[data-aglaunch-skin-mode="blend"] body {
        isolation: isolate !important;
      }
      html[data-aglaunch-skin-mode="blend"] [data-aglaunch-surface="canvas"]:not([data-aglaunch-theme-composer="1"]):not([data-aglaunch-theme-cta="1"]):not([data-aglaunch-theme-sugg="1"]):not([data-aglaunch-theme-send="1"]):not([data-aglaunch-theme-surface="modal"]):not([data-aglaunch-theme-surface="sidebar"]):not([data-aglaunch-theme-surface="panel"]):not([data-aglaunch-theme-surface="inset"]),
      html[data-aglaunch-skin-mode="blend"] [data-aglaunch-surface="clear"]:not([data-aglaunch-theme-composer="1"]):not([data-aglaunch-theme-cta="1"]):not([data-aglaunch-theme-sugg="1"]):not([data-aglaunch-theme-send="1"]):not([data-aglaunch-theme-surface="modal"]):not([data-aglaunch-theme-surface="sidebar"]):not([data-aglaunch-theme-surface="panel"]):not([data-aglaunch-theme-surface="inset"]) {
        background-color: transparent !important;
        background-image: none !important;
      }
      html[data-aglaunch-skin-mode="blend"]:not([data-aglaunch-theme-active="1"]) [data-aglaunch-surface="sidebar"] {
        background-color: rgba(var(--aglaunch-orig-rgb), var(--aglaunch-surface-alpha, 0.45)) !important;
        backdrop-filter: var(--aglaunch-panel-backdrop-filter, none);
        -webkit-backdrop-filter: var(--aglaunch-panel-backdrop-filter, none);
      }
      html[data-aglaunch-skin-mode="blend"]:not([data-aglaunch-theme-active="1"]) [data-aglaunch-surface="panel"] {
        background-color: rgba(var(--aglaunch-orig-rgb), var(--aglaunch-surface-alpha, 0.45)) !important;
      }
      html[data-aglaunch-skin-mode="blend"]:not([data-aglaunch-theme-active="1"]) [data-aglaunch-surface="modal"] {
        background-color: rgba(var(--aglaunch-orig-rgb), var(--aglaunch-modal-alpha, 0.85)) !important;
        backdrop-filter: var(--aglaunch-modal-backdrop-filter, none);
        -webkit-backdrop-filter: var(--aglaunch-modal-backdrop-filter, none);
      }

      /* Compact Floating Live-Preview Panel */
      #${PANEL_ID} {
        position: fixed;
        top: 56px;
        right: 20px;
        width: 336px;
        max-height: calc(100vh - 80px);
        z-index: 2147483640;
        display: none;
        flex-direction: column;
        border-radius: 14px;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
        font-size: 13px;
        line-height: 1.45;
        box-shadow: 0 20px 50px rgba(0, 0, 0, 0.38), 0 0 0 1px var(--agl-ui-border);
        background: var(--agl-ui-bg);
        color: var(--agl-ui-fg);
        backdrop-filter: blur(18px) saturate(140%);
        -webkit-backdrop-filter: blur(18px) saturate(140%);
        overflow: hidden;
        user-select: none;
      }
      #${PANEL_ID}[data-open="1"] {
        display: flex;
      }
      #${PANEL_ID}[data-theme="dark"] {
        --agl-ui-bg: rgba(24, 26, 33, 0.94);
        --agl-ui-fg: #f1f5f9;
        --agl-ui-muted: #94a3b8;
        --agl-ui-border: rgba(255, 255, 255, 0.12);
        --agl-ui-accent: #4f8cff;
        --agl-ui-seg-bg: rgba(255, 255, 255, 0.06);
        --agl-ui-seg-active: rgba(79, 140, 255, 0.24);
      }
      #${PANEL_ID}[data-theme="light"] {
        --agl-ui-bg: rgba(255, 255, 255, 0.95);
        --agl-ui-fg: #0f172a;
        --agl-ui-muted: #64748b;
        --agl-ui-border: rgba(15, 23, 42, 0.12);
        --agl-ui-accent: #2563eb;
        --agl-ui-seg-bg: rgba(15, 23, 42, 0.06);
        --agl-ui-seg-active: rgba(37, 99, 235, 0.14);
      }
      .agl-fp-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 11px 14px;
        border-bottom: 1px solid var(--agl-ui-border);
        cursor: move;
      }
      .agl-fp-title {
        font-size: 13.5px;
        font-weight: 600;
      }
      .agl-fp-close {
        width: 24px;
        height: 24px;
        border: none;
        border-radius: 6px;
        background: transparent;
        color: var(--agl-ui-muted);
        font-size: 17px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .agl-fp-close:hover {
        background: var(--agl-ui-seg-bg);
        color: var(--agl-ui-fg);
      }
      .agl-fp-body {
        padding: 12px 14px;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .agl-fp-slider-item {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .agl-fp-slider-head {
        display: flex;
        justify-content: space-between;
        font-size: 12px;
      }
      .agl-fp-slider-val {
        color: var(--agl-ui-muted);
        font-variant-numeric: tabular-nums;
      }
      .agl-fp-slider {
        width: 100%;
        accent-color: var(--agl-ui-accent);
        cursor: pointer;
        margin: 0;
      }
      .agl-fp-seg {
        display: grid;
        grid-auto-flow: column;
        grid-auto-columns: 1fr;
        gap: 4px;
        padding: 3px;
        border-radius: 8px;
        background: var(--agl-ui-seg-bg);
        border: 1px solid var(--agl-ui-border);
      }
      .agl-fp-seg button {
        border: none;
        border-radius: 6px;
        background: transparent;
        color: var(--agl-ui-muted);
        font-size: 12px;
        font-weight: 500;
        padding: 4px 6px;
        cursor: pointer;
      }
      .agl-fp-seg button[data-active="1"] {
        background: var(--agl-ui-seg-active);
        color: var(--agl-ui-fg);
      }
      .agl-fp-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 9px 14px;
        border-top: 1px solid var(--agl-ui-border);
      }
      .agl-fp-link {
        border: none;
        background: transparent;
        color: var(--agl-ui-muted);
        font-size: 12px;
        cursor: pointer;
        padding: 2px 4px;
      }
      .agl-fp-link:hover {
        color: var(--agl-ui-fg);
        text-decoration: underline;
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  function ensureLayer() {
    let layer = document.getElementById(LAYER_ID);
    if (!layer) {
      layer = document.createElement('div');
      layer.id = LAYER_ID;
      layer.setAttribute('data-aglaunch-ui', 'skin-layer');
      layer.setAttribute('data-aglaunch-skip', '1');
      layer.setAttribute('aria-hidden', 'true');

      const img = document.createElement('div');
      img.className = 'aglaunch-skin-img';
      const scrim = document.createElement('div');
      scrim.className = 'aglaunch-skin-scrim';
      layer.appendChild(img);
      layer.appendChild(scrim);
    }
    if (document.body && layer.parentNode !== document.body) {
      document.body.insertBefore(layer, document.body.firstChild);
    }
    return layer;
  }

  function detectThemeDark() {
    const html = document.documentElement;
    const presetPolarity = html && html.getAttribute('data-aglaunch-theme-polarity');
    if (presetPolarity === 'light') return false;
    if (presetPolarity === 'dark') return true;
    const body = document.body;
    const cls = ((html && html.className) || '') + ' ' + ((body && body.className) || '');
    const dataTheme = (
      (html && (html.getAttribute('data-theme') || html.getAttribute('data-color-scheme'))) ||
      (body && (body.getAttribute('data-theme') || body.getAttribute('data-color-scheme'))) ||
      ''
    ).toLowerCase();

    if (dataTheme.includes('light')) return false;
    if (dataTheme.includes('dark')) return true;
    if (/\blight\b|\btheme-light\b/i.test(cls) && !/\bdark\b/i.test(cls)) return false;
    if (/\bdark\b|\btheme-dark\b/i.test(cls)) return true;

    const candidates = [body, document.querySelector('main'), html];
    for (let i = 0; i < candidates.length; i++) {
      const el = candidates[i];
      if (!el) continue;
      const bg = parseRgbColor(getComputedStyle(el).backgroundColor);
      if (bg && bg.a >= 0.5) {
        return isDarkRgb(bg);
      }
    }
    return window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)').matches : true;
  }

  function findMainContentElement() {
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 720;

    const mains = document.querySelectorAll('main, [role="main"]');
    let best = null;
    let bestArea = 0;
    for (let i = 0; i < mains.length; i++) {
      const el = mains[i];
      if (el.closest('[data-aglaunch-ui]')) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width < 260 || rect.height < 180) continue;
      const area = rect.width * rect.height;
      if (area > bestArea) {
        bestArea = area;
        best = el;
      }
    }
    if (best) return best;

    const sidebars = document.querySelectorAll('aside, nav, [data-sidebar], [class*="sidebar" i]');
    for (let i = 0; i < sidebars.length; i++) {
      const sb = sidebars[i];
      if (sb.closest('[data-aglaunch-ui]')) continue;
      const sRect = sb.getBoundingClientRect();
      if (sRect.left > 40 || sRect.width < 120 || sRect.width > vw * 0.55 || sRect.height < vh * 0.5) continue;
      const parent = sb.parentElement;
      if (!parent) continue;
      const siblings = parent.children;
      for (let j = 0; j < siblings.length; j++) {
        const sib = siblings[j];
        if (sib === sb || sib.id === LAYER_ID || sib.id === PANEL_ID) continue;
        const r = sib.getBoundingClientRect();
        if (r.left >= sRect.right - 8 && r.width >= 260 && r.height >= vh * 0.5) {
          return sib;
        }
      }
    }
    return null;
  }

  function syncLayerBounds(preRect) {
    const layer = document.getElementById(LAYER_ID);
    if (!layer) return;
    if (skinConfig.scope === 'main' && currentScopeEl && currentScopeEl.isConnected && currentScopeEl !== document.body) {
      const rect = preRect || currentScopeEl.getBoundingClientRect();
      if (rect.width >= 100 && rect.height >= 100) {
        layer.style.top = Math.round(rect.top) + 'px';
        layer.style.left = Math.round(rect.left) + 'px';
        layer.style.width = Math.round(rect.width) + 'px';
        layer.style.height = Math.round(rect.height) + 'px';
        return;
      }
    }
    layer.style.top = '0px';
    layer.style.left = '0px';
    layer.style.width = '100vw';
    layer.style.height = '100vh';
  }

  function scheduleSyncLayerBounds() {
    if (resizeRafPending) return;
    resizeRafPending = true;
    requestAnimationFrame(() => {
      resizeRafPending = false;
      syncLayerBounds();
    });
  }

  function resolveScopeElement() {
    if (skinConfig.scope === 'main') return findMainContentElement() || document.body;
    return document.body;
  }

  function cancelScheduledScopeRebind() {
    if (scopeRebindRafId) {
      cancelAnimationFrame(scopeRebindRafId);
      scopeRebindRafId = 0;
    }
    scopeRebindBackoffUntil = 0;
  }

  function scheduleScopeRebind() {
    if (scopeRebindRafId) return;
    if (Date.now() < scopeRebindBackoffUntil) return;
    scopeRebindRafId = requestAnimationFrame(() => {
      scopeRebindRafId = 0;
      if (!isSkinActive() || skinConfig.scope !== 'main') return;
      if (currentScopeEl && currentScopeEl.isConnected && currentScopeEl !== document.body) return;
      const found = findMainContentElement();
      if (!found) {
        scopeRebindBackoffUntil = Date.now() + 250;
        if (!currentScopeEl || !currentScopeEl.isConnected) {
          updateScopeBinding(document.body, null);
        }
        return;
      }
      scopeRebindBackoffUntil = 0;
      const preRect = found.getBoundingClientRect();
      updateScopeBinding(found, preRect);
    });
  }

  // `presolvedScope` and `preRect` let callers measure the layout before they start writing attributes.
  function updateScopeBinding(presolvedScope, preRect) {
    if (scopeResizeObserver) {
      scopeResizeObserver.disconnect();
      scopeResizeObserver = null;
    }

    if (!isSkinActive()) {
      currentScopeEl = null;
      return;
    }

    currentScopeEl = presolvedScope || resolveScopeElement();

    if (currentScopeEl && skinConfig.scope === 'main' && currentScopeEl !== document.body && typeof ResizeObserver === 'function') {
      scopeResizeObserver = new ResizeObserver(scheduleSyncLayerBounds);
      scopeResizeObserver.observe(currentScopeEl);
      if (document.body) scopeResizeObserver.observe(document.body);
    }
    syncLayerBounds(preRect);
  }

  function clearSurfaceMarks() {
    const marked = document.querySelectorAll('[data-aglaunch-surface]');
    for (let i = 0; i < marked.length; i++) {
      marked[i].removeAttribute('data-aglaunch-surface');
      marked[i].style.removeProperty('--aglaunch-orig-rgb');
    }
  }

  function isSidebarContainer(el, rect, vw, vh) {
    if (!el || !rect) return false;
    if (rect.left > 24 || rect.width < 140 || rect.width > Math.min(380, vw * 0.36) || rect.height < vh * 0.55) {
      return false;
    }
    if (el.tagName === 'ASIDE' || el.tagName === 'NAV') return true;
    const cls = typeof el.className === 'string' ? el.className : '';
    if (el.hasAttribute('data-sidebar') || /sidebar/i.test(cls)) return true;
    return rect.top <= 48 && rect.height >= vh * 0.78;
  }

  // Optimized two-phase (Read-then-Write) TreeWalker surface scan:
  // prunes skipped subtrees in O(1) and batches all DOM attribute/style mutations after layout reads (zero layout thrashing).
  function scanSurfaces(forceRefresh) {
    if (!isSkinActive() || skinConfig.mode !== 'blend') return;
    const root = currentScopeEl || document.body;
    if (!root) return;

    const html = document.documentElement;
    let prevThemeActive = null;
    if (forceRefresh) {
      prevThemeActive = html.getAttribute('data-aglaunch-theme-active');
      html.removeAttribute('data-aglaunch-skin-mode');
      if (prevThemeActive !== null) {
        html.removeAttribute('data-aglaunch-theme-active');
      }
      clearSurfaceMarks();
      resetIgnoredSurfaces();
    }

    try {
      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 720;
      let anyModalOpen = true;
      try {
        anyModalOpen = document.querySelector(MODAL_SELECTOR) !== null;
      } catch (_) {}

      const pendingWrites = [];
      const assignedSurface = new Map();

      const getEffectiveSurface = (el) => {
        if (!el || el.nodeType !== 1) return '';
        const queued = assignedSurface.get(el);
        if (queued !== undefined) return queued;
        return el.getAttribute ? (el.getAttribute('data-aglaunch-surface') || '') : '';
      };

      const hasAncestorSurface = (el, matchFn) => {
        let p = el.parentElement;
        while (p && p !== document.documentElement) {
          const s = getEffectiveSurface(p);
          if (s && matchFn(s)) return true;
          p = p.parentElement;
        }
        return false;
      };

      const queueSurface = (el, kind, rgb) => {
        assignedSurface.set(el, kind);
        pendingWrites.push({ el, kind, rgb });
      };

      if (skinConfig.scope === 'main' && root !== document.body) {
        let anc = root.parentElement;
        while (anc && anc !== document.body && anc !== html) {
          queueSurface(anc, 'clear', null);
          anc = anc.parentElement;
        }
      }

      const inspectEl = (el) => {
        if (!el || el.nodeType !== 1) return;
        if (!STRUCTURAL_TAGS.has(el.tagName)) return;
        if (el.id === LAYER_ID || el.id === PANEL_ID) return;
        if (!forceRefresh && (el.hasAttribute('data-aglaunch-surface') || ignoredSurfaces.has(el))) return;
        try {
          if (el.matches(SKIP_SELF_SELECTOR)) {
            ignoredSurfaces.add(el);
            return;
          }
        } catch (_) {}

        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden') return;
        const rgb = parseRgbColor(cs.backgroundColor);
        if (!isNeutralSurfaceColor(rgb)) {
          if (!el.hasAttribute('data-aglaunch-theme-surface')) {
            ignoredSurfaces.add(el);
          }
          return;
        }

        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;
        if (rect.width < 110 || rect.height < 36) {
          ignoredSurfaces.add(el);
          return;
        }

        let isModal = false;
        if (anyModalOpen) {
          try {
            isModal = Boolean(el.closest(MODAL_SELECTOR));
          } catch (_) {}
        }

        if (isModal) {
          if (hasAncestorSurface(el, (s) => s === 'modal')) {
            queueSurface(el, 'clear', null);
          } else {
            queueSurface(el, 'modal', rgb);
          }
          return;
        }

        if (hasAncestorSurface(el, (s) => s === 'sidebar' || s === 'panel')) {
          queueSurface(el, 'clear', null);
          return;
        }

        if (skinConfig.scope === 'full' && isSidebarContainer(el, rect, vw, vh)) {
          queueSurface(el, 'sidebar', rgb);
          return;
        }

        const isLargeCanvas = rect.width >= vw * 0.32 && rect.height >= vh * 0.42;
        const isTopOrBottomBar = rect.width >= vw * 0.38 && rect.height <= 68;
        if (isLargeCanvas || isTopOrBottomBar) {
          queueSurface(el, 'canvas', null);
          return;
        }

        queueSurface(el, 'panel', rgb);
      };

      // Phase 1: Read-only DOM traversal & style/geometry inspection
      inspectEl(root);
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT, {
        acceptNode(n) {
          try {
            if (n.matches(SKIP_SUBTREE_SELECTOR)) {
              return NodeFilter.FILTER_REJECT;
            }
          } catch (_) {}
          return STRUCTURAL_TAGS.has(n.tagName) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
        }
      });

      let visited = 0;
      let curr;
      while (visited < 1500 && (curr = walker.nextNode())) {
        visited++;
        inspectEl(curr);
      }

      // Phase 2: Batch all attribute & CSS variable writes (zero layout thrashing)
      for (let i = 0; i < pendingWrites.length; i++) {
        const w = pendingWrites[i];
        if (w.rgb) {
          w.el.style.setProperty('--aglaunch-orig-rgb', `${w.rgb.r}, ${w.rgb.g}, ${w.rgb.b}`);
        }
        w.el.setAttribute('data-aglaunch-surface', w.kind);
      }
    } finally {
      if (forceRefresh) {
        if (prevThemeActive !== null) {
          html.setAttribute('data-aglaunch-theme-active', prevThemeActive);
        }
        if (isSkinActive() && skinConfig.mode === 'blend') {
          html.setAttribute('data-aglaunch-skin-mode', 'blend');
        }
        if (themeObs && typeof themeObs.takeRecords === 'function') {
          themeObs.takeRecords();
        }
      }
    }
  }

  function runScheduledSurfaceScan() {
    surfaceScanIdle = 0;
    if (!isSkinActive() || skinConfig.mode !== 'blend') return;
    if (document.hidden) {
      surfaceScanDirtyWhileHidden = true;
      return;
    }
    const force = pendingSurfaceForce;
    pendingSurfaceForce = false;
    scanSurfaces(force);
  }

  function cancelScheduledSurfaceScan() {
    if (surfaceScanTimer) {
      clearTimeout(surfaceScanTimer);
      surfaceScanTimer = null;
    }
    if (surfaceScanIdle && typeof cancelIdleCallback === 'function') cancelIdleCallback(surfaceScanIdle);
    surfaceScanIdle = 0;
    pendingSurfaceForce = false;
    surfaceScanDirtyWhileHidden = false;
  }

  function scheduleSurfaceScan(forceRefresh) {
    if (!isSkinActive() || skinConfig.mode !== 'blend') return;
    if (forceRefresh) pendingSurfaceForce = true;
    if (document.hidden) {
      surfaceScanDirtyWhileHidden = true;
      return;
    }
    if (surfaceScanTimer) clearTimeout(surfaceScanTimer);
    surfaceScanTimer = setTimeout(() => {
      surfaceScanTimer = null;
      // Forced rescans (mode/theme flips) are user-visible, run them right away; incremental ones wait for idle time.
      if (pendingSurfaceForce || typeof requestIdleCallback !== 'function') {
        if (surfaceScanIdle && typeof cancelIdleCallback === 'function') cancelIdleCallback(surfaceScanIdle);
        runScheduledSurfaceScan();
      } else if (!surfaceScanIdle) {
        surfaceScanIdle = requestIdleCallback(runScheduledSurfaceScan, { timeout: 400 });
      }
    }, pendingSurfaceForce ? 60 : 200);
  }

  function isSkinActive() {
    return Boolean(skinConfig.enabled && skinImageDataUrl);
  }

  let domObs = null;
  let domObsAttached = false;
  let lastAppliedActive = false;
  let lastAppliedMode = '';
  let lastAppliedScope = '';
  let lastAppliedBgUrl = '';

  function syncDomObserver() {
    if (!domObs || !document.body) return;
    const shouldObserve = isSkinActive() && (skinConfig.mode === 'blend' || skinConfig.scope === 'main');
    if (shouldObserve && !domObsAttached) {
      domObs.observe(document.body, { childList: true, subtree: true });
      domObsAttached = true;
    } else if (!shouldObserve && domObsAttached) {
      domObs.disconnect();
      domObsAttached = false;
      cancelScheduledSurfaceScan();
      cancelScheduledScopeRebind();
    }
  }

  function applySkinVisuals(options) {
    const opts = options || {};
    const html = document.documentElement;
    const active = isSkinActive();

    const activeChanged = active !== lastAppliedActive;
    const modeChanged = skinConfig.mode !== lastAppliedMode;
    const scopeChanged = skinConfig.scope !== lastAppliedScope;

    if (!themeDarkInitialized || opts.forceRescan || opts.recheckTheme || activeChanged) {
      currentIsDark = detectThemeDark();
      themeDarkInitialized = true;
    }

    if (active) {
      const needScopeRebind = activeChanged || scopeChanged ||
        (skinConfig.scope === 'main' && (!currentScopeEl || !currentScopeEl.isConnected));
      const presolvedScope = needScopeRebind ? resolveScopeElement() : null;
      const preRect = (presolvedScope && skinConfig.scope === 'main' && presolvedScope !== document.body)
        ? presolvedScope.getBoundingClientRect()
        : null;

      ensureStyles();
      const layer = ensureLayer();
      const vars = resolveCssVars(skinConfig, currentIsDark, true);
      for (let i = 0; i < SKIN_CSS_VAR_KEYS.length; i++) {
        const k = SKIN_CSS_VAR_KEYS[i];
        const v = vars[k];
        if (html.style.getPropertyValue(k) !== v) {
          html.style.setProperty(k, v);
        }
      }

      if (lastAppliedBgUrl !== skinImageDataUrl) {
        const imgEl = layer.querySelector('.aglaunch-skin-img');
        if (imgEl) {
          imgEl.style.backgroundImage = `url("${escapeCssUrl(skinImageDataUrl)}")`;
        }
        lastAppliedBgUrl = skinImageDataUrl;
      }

      if (activeChanged) html.setAttribute('data-aglaunch-skin-active', '1');
      if (activeChanged || modeChanged) html.setAttribute('data-aglaunch-skin-mode', skinConfig.mode);
      if (activeChanged || scopeChanged) html.setAttribute('data-aglaunch-skin-scope', skinConfig.scope);

      if (needScopeRebind) {
        updateScopeBinding(presolvedScope, preRect);
      }
      if (skinConfig.mode === 'blend') {
        if (opts.forceRescan || activeChanged || modeChanged || scopeChanged) {
          scanSurfaces(true);
        }
      } else if (activeChanged || modeChanged) {
        clearSurfaceMarks();
      }
    } else {
      if (activeChanged) {
        html.removeAttribute('data-aglaunch-skin-active');
        html.removeAttribute('data-aglaunch-skin-mode');
        html.removeAttribute('data-aglaunch-skin-scope');
        for (let i = 0; i < SKIN_CSS_VAR_KEYS.length; i++) {
          html.style.removeProperty(SKIN_CSS_VAR_KEYS[i]);
        }
        closeFloatingPanel();
        updateScopeBinding();
        clearSurfaceMarks();
        resetIgnoredSurfaces();
        colorParseCache.clear();
      }
      if (lastAppliedBgUrl) {
        const existingLayer = document.getElementById(LAYER_ID);
        if (existingLayer) {
          const imgEl = existingLayer.querySelector('.aglaunch-skin-img');
          if (imgEl) imgEl.style.backgroundImage = 'none';
        }
        lastAppliedBgUrl = '';
      }
      // Turning the skin off frees the decoded wallpaper; keep thumbnail blobs pushed while already disabled.
      if (activeChanged && !skinConfig.enabled && (skinImageIsBlob || skinImageDataUrl)) revokeActiveSkinBlob();
    }

    lastAppliedActive = active;
    lastAppliedMode = active ? skinConfig.mode : '';
    lastAppliedScope = active ? skinConfig.scope : '';

    syncDomObserver();
    syncFloatingPanelUI();
    emitStateChange();
  }

  const UPDATABLE_SKIN_KEYS = Object.freeze([
    'enabled',
    'mode',
    'scope',
    'fit',
    'position',
    'opacity',
    'scrimOpacity',
    'surfaceOpacity',
    'blur',
    'overlayOpacity'
  ]);

  function updateConfig(patch, options) {
    if (!patch || typeof patch !== 'object') return;
    const opts = options || {};
    const prevMode = skinConfig.mode;
    const prevScope = skinConfig.scope;
    const prevEnabled = skinConfig.enabled;
    const rawNext = Object.assign({}, skinConfig);
    const presentKeys = [];
    for (let i = 0; i < UPDATABLE_SKIN_KEYS.length; i++) {
      const k = UPDATABLE_SKIN_KEYS[i];
      if (Object.prototype.hasOwnProperty.call(patch, k)) {
        rawNext[k] = patch[k];
        presentKeys.push(k);
      }
    }
    if (presentKeys.length === 0) return;
    skinConfig = normalizeSkinConfig(rawNext);
    const safePatch = {};
    for (let i = 0; i < presentKeys.length; i++) {
      const k = presentKeys[i];
      safePatch[k] = skinConfig[k];
    }
    const needsRescan = (prevMode !== skinConfig.mode || prevScope !== skinConfig.scope || prevEnabled !== skinConfig.enabled) && skinConfig.mode === 'blend';
    const disabling = prevEnabled && !skinConfig.enabled;
    if (disabling) {
      flushPersistNow(safePatch);
    }
    emittingTransient = Boolean(opts.debounce);
    try {
      applySkinVisuals({ forceRescan: needsRescan });
    } finally {
      emittingTransient = false;
    }
    if (!disabling) {
      if (opts.debounce) {
        schedulePersistPatch(safePatch);
      } else {
        flushPersistNow(safePatch);
      }
    }
  }

  // --- Optional Compact Floating Live-Preview Panel ---
  function formatPercent(val) {
    return Math.round(val * 100) + '%';
  }

  function createFpSlider(id, min, max, step, value, formatter, onInput) {
    const item = document.createElement('div');
    item.className = 'agl-fp-slider-item';
    item.dataset.sliderId = id;
    const head = document.createElement('div');
    head.className = 'agl-fp-slider-head';
    const lbl = document.createElement('span');
    const valSpan = document.createElement('span');
    valSpan.className = 'agl-fp-slider-val';
    valSpan.textContent = formatter(value);
    head.appendChild(lbl);
    head.appendChild(valSpan);
    const input = document.createElement('input');
    input.type = 'range';
    input.className = 'agl-fp-slider';
    input.min = String(min);
    input.max = String(max);
    input.step = String(step);
    input.value = String(value);
    input.addEventListener('input', () => {
      const next = Number(input.value);
      valSpan.textContent = formatter(next);
      onInput(next);
    });
    item.appendChild(head);
    item.appendChild(input);
    return { item, lbl, input, valSpan, formatter };
  }

  function buildFloatingPanel() {
    if (panelEl && panelEl.isConnected) return panelEl;

    const panel = document.createElement('div');
    panel.id = PANEL_ID;
    panel.setAttribute('data-aglaunch-ui', 'floating-skin-panel');
    panel.setAttribute('data-aglaunch-skip', '1');
    panel.setAttribute('role', 'dialog');

    const header = document.createElement('div');
    header.className = 'agl-fp-header';
    const title = document.createElement('span');
    title.className = 'agl-fp-title';
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'agl-fp-close';
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', closeFloatingPanel);
    header.appendChild(title);
    header.appendChild(closeBtn);

    let startX = 0;
    let startY = 0;
    let origLeft = 0;
    let origTop = 0;
    let dragW = 336;
    let dragH = 320;
    let dragVw = 1280;
    let dragVh = 720;
    let dragRafId = 0;
    let pendingLeft = 0;
    let pendingTop = 0;
    let dragging = false;

    const applyDragPos = () => {
      dragRafId = 0;
      const dx = pendingLeft - origLeft;
      const dy = pendingTop - origTop;
      panel.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
    };

    const onDragMove = (ev) => {
      pendingLeft = Math.max(8, Math.min(dragVw - dragW - 8, origLeft + (ev.clientX - startX)));
      pendingTop = Math.max(8, Math.min(dragVh - Math.min(dragH, 120), origTop + (ev.clientY - startY)));
      if (!dragRafId) {
        dragRafId = requestAnimationFrame(applyDragPos);
      }
    };
    const stopDrag = (flush) => {
      if (dragRafId) {
        cancelAnimationFrame(dragRafId);
        dragRafId = 0;
      }
      if (dragging) {
        dragging = false;
        panel.style.transform = '';
        panel.style.willChange = '';
        if (flush && (pendingLeft !== origLeft || pendingTop !== origTop)) {
          panelPos = { left: pendingLeft, top: pendingTop };
          panel.style.right = 'auto';
          panel.style.left = pendingLeft + 'px';
          panel.style.top = pendingTop + 'px';
        }
      }
      window.removeEventListener('mousemove', onDragMove);
      window.removeEventListener('mouseup', onDragEnd);
      window.removeEventListener('blur', onDragEnd);
    };
    const onDragEnd = () => stopDrag(true);
    cancelPanelDrag = () => stopDrag(false);
    header.addEventListener('mousedown', (ev) => {
      if (ev.button !== 0 || ev.target === closeBtn) return;
      const rect = panel.getBoundingClientRect();
      startX = ev.clientX;
      startY = ev.clientY;
      origLeft = rect.left;
      origTop = rect.top;
      pendingLeft = origLeft;
      pendingTop = origTop;
      dragW = panel.offsetWidth || 336;
      dragH = panel.offsetHeight || 320;
      dragVw = window.innerWidth || 1280;
      dragVh = window.innerHeight || 720;
      dragging = true;
      panel.style.willChange = 'transform';
      window.addEventListener('mousemove', onDragMove);
      window.addEventListener('mouseup', onDragEnd);
      window.addEventListener('blur', onDragEnd);
      ev.preventDefault();
    });

    const body = document.createElement('div');
    body.className = 'agl-fp-body';

    const modeSeg = document.createElement('div');
    modeSeg.className = 'agl-fp-seg';
    const blendBtn = document.createElement('button');
    blendBtn.type = 'button';
    blendBtn.dataset.val = 'blend';
    blendBtn.addEventListener('click', () => updateConfig({ mode: 'blend' }));
    const overlayBtn = document.createElement('button');
    overlayBtn.type = 'button';
    overlayBtn.dataset.val = 'overlay';
    overlayBtn.addEventListener('click', () => updateConfig({ mode: 'overlay' }));
    modeSeg.appendChild(blendBtn);
    modeSeg.appendChild(overlayBtn);
    body.appendChild(modeSeg);

    const opacityCtrl = createFpSlider('opacity', 0.1, 1.0, 0.01, skinConfig.opacity, formatPercent, (v) => {
      updateConfig({ opacity: v }, { debounce: true });
    });
    const scrimCtrl = createFpSlider('scrimOpacity', 0.0, 0.85, 0.01, skinConfig.scrimOpacity, formatPercent, (v) => {
      updateConfig({ scrimOpacity: v }, { debounce: true });
    });
    const surfaceCtrl = createFpSlider('surfaceOpacity', 0.0, 0.9, 0.01, skinConfig.surfaceOpacity, formatPercent, (v) => {
      updateConfig({ surfaceOpacity: v }, { debounce: true });
    });
    const overlayCtrl = createFpSlider('overlayOpacity', 0.03, 0.5, 0.01, skinConfig.overlayOpacity, formatPercent, (v) => {
      updateConfig({ overlayOpacity: v }, { debounce: true });
    });
    const blurCtrl = createFpSlider('blur', 0, 24, 1, skinConfig.blur, (v) => `${Math.round(v)}px`, (v) => {
      updateConfig({ blur: Math.round(v) }, { debounce: true });
    });

    body.appendChild(opacityCtrl.item);
    body.appendChild(scrimCtrl.item);
    body.appendChild(surfaceCtrl.item);
    body.appendChild(overlayCtrl.item);
    body.appendChild(blurCtrl.item);

    const footer = document.createElement('div');
    footer.className = 'agl-fp-footer';
    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'agl-fp-link';
    resetBtn.addEventListener('click', () => sendLauncherMsg({ type: 'skin:reset-defaults' }));

    const backBtn = document.createElement('button');
    backBtn.type = 'button';
    backBtn.className = 'agl-fp-link';
    backBtn.addEventListener('click', () => {
      closeFloatingPanel();
      if (typeof window.__AGL_OPEN_LAUNCHER_SETTINGS__ === 'function') {
        window.__AGL_OPEN_LAUNCHER_SETTINGS__();
      }
    });
    footer.appendChild(resetBtn);
    footer.appendChild(backBtn);

    panel.appendChild(header);
    panel.appendChild(body);
    panel.appendChild(footer);
    panel.__refs = {
      title,
      closeBtn,
      blendBtn,
      overlayBtn,
      opacityCtrl,
      scrimCtrl,
      surfaceCtrl,
      overlayCtrl,
      blurCtrl,
      resetBtn,
      backBtn
    };

    document.body.appendChild(panel);
    panelEl = panel;
    syncFloatingPanelUI();
    return panel;
  }

  function syncFloatingPanelUI() {
    if (!panelEl || !panelEl.__refs) return;
    const r = panelEl.__refs;
    const zh = isZh();
    panelEl.setAttribute('data-theme', currentIsDark ? 'dark' : 'light');
    r.title.textContent = zh ? '皮肤浮窗实时预览' : 'Skin Live Preview';
    r.closeBtn.title = zh ? '关闭 (Esc)' : 'Close (Esc)';
    r.blendBtn.textContent = zh ? '背景融合（毛玻璃）' : 'Glass Blend';
    r.overlayBtn.textContent = zh ? '轻量叠层' : 'Light Overlay';
    r.blendBtn.dataset.active = skinConfig.mode === 'blend' ? '1' : '0';
    r.overlayBtn.dataset.active = skinConfig.mode === 'overlay' ? '1' : '0';

    r.opacityCtrl.lbl.textContent = zh ? '背景可见度' : 'Background Visibility';
    r.scrimCtrl.lbl.textContent = zh ? '护眼遮罩浓度' : 'Scrim Veil';
    r.surfaceCtrl.lbl.textContent = zh ? '侧栏/卡片毛玻璃浓度' : 'Panel Glass Opacity';
    r.overlayCtrl.lbl.textContent = zh ? '叠层透明度' : 'Overlay Opacity';
    r.blurCtrl.lbl.textContent = zh ? '背景模糊度' : 'Background Blur';
    r.resetBtn.textContent = zh ? '恢复默认参数' : 'Reset Defaults';
    r.backBtn.textContent = zh ? '返回启动器' : 'Back to Launcher';

    const setSlider = (ctrl, val, vis) => {
      ctrl.item.style.display = vis ? 'flex' : 'none';
      ctrl.input.value = String(val);
      ctrl.valSpan.textContent = ctrl.formatter(val);
    };
    const isBlend = skinConfig.mode === 'blend';
    setSlider(r.opacityCtrl, skinConfig.opacity, isBlend);
    setSlider(r.scrimCtrl, skinConfig.scrimOpacity, isBlend);
    setSlider(r.surfaceCtrl, skinConfig.surfaceOpacity, isBlend);
    setSlider(r.overlayCtrl, skinConfig.overlayOpacity, !isBlend);
    setSlider(r.blurCtrl, skinConfig.blur, true);
  }

  function clampPanelPosition() {
    if (!panelEl || !panelPos) return;
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 720;
    const pw = panelEl.offsetWidth || 336;
    const ph = panelEl.offsetHeight || 320;
    const left = Math.max(8, Math.min(vw - pw - 8, panelPos.left));
    const top = Math.max(8, Math.min(vh - Math.min(ph, 120), panelPos.top));
    panelPos = { left, top };
    panelEl.style.right = 'auto';
    panelEl.style.left = left + 'px';
    panelEl.style.top = top + 'px';
  }

  function scheduleClampPanelPosition() {
    if (panelClampRafPending) return;
    panelClampRafPending = true;
    requestAnimationFrame(() => {
      panelClampRafPending = false;
      if (panelEl && panelEl.getAttribute('data-open') === '1') {
        clampPanelPosition();
      }
    });
  }

  function openFloatingPanel() {
    ensureStyles();
    const panel = buildFloatingPanel();
    syncFloatingPanelUI();
    panel.setAttribute('data-open', '1');
    if (panelPos) {
      clampPanelPosition();
    }
  }

  function closeFloatingPanel() {
    if (typeof cancelPanelDrag === 'function') {
      cancelPanelDrag();
    }
    if (panelEl) {
      panelEl.removeAttribute('data-open');
    }
  }

  function toggleFloatingPanel() {
    if (panelEl && panelEl.getAttribute('data-open') === '1') {
      closeFloatingPanel();
    } else {
      openFloatingPanel();
    }
  }

  function applyFromMain(payload) {
    if (!payload || typeof payload !== 'object') return;
    const prevMode = skinConfig.mode;
    const prevScope = skinConfig.scope;
    const prevEnabled = skinConfig.enabled;
    if (payload.config) {
      skinConfig = normalizeSkinConfig(payload.config);
    }
    if (typeof payload.imageDataUrl === 'string') {
      if (payload.imageDataUrl) {
        setSkinImageUrlFromData(payload.imageDataUrl, !skinConfig.enabled);
      } else {
        revokeActiveSkinBlob();
      }
    } else if (prevEnabled && !skinConfig.enabled && (skinImageIsBlob || skinImageDataUrl)) {
      revokeActiveSkinBlob();
    }
    if (payload.meta && typeof payload.meta === 'object') {
      skinMeta = Object.assign({}, skinMeta, payload.meta);
    }
    const modeOrScopeChanged = prevMode !== skinConfig.mode || prevScope !== skinConfig.scope || prevEnabled !== skinConfig.enabled;
    applySkinVisuals({ forceRescan: modeOrScopeChanged && skinConfig.mode === 'blend' });
  }

  window.__AGL_SKIN__ = {
    getState: () => ({
      config: Object.assign({}, skinConfig),
      imageDataUrl: skinImageDataUrl,
      meta: Object.assign({}, skinMeta),
      isDark: currentIsDark
    }),
    updateConfig,
    applyFromMain,
    openFloatingPanel,
    closeFloatingPanel,
    toggleFloatingPanel,
    subscribe(fn) {
      if (typeof fn === 'function') stateListeners.add(fn);
      return () => stateListeners.delete(fn);
    }
  };

  function startObservers() {
    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && panelEl && panelEl.getAttribute('data-open') === '1') {
        closeFloatingPanel();
      }
    });

    window.addEventListener('pagehide', (ev) => {
      if (saveTimer || pendingPatch) flushPersistNow();
      revokeActiveSkinBlob(ev);
    });

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && surfaceScanDirtyWhileHidden) {
        surfaceScanDirtyWhileHidden = false;
        scheduleSurfaceScan(false);
      }
    });

    window.addEventListener('resize', () => {
      if (panelEl && panelEl.getAttribute('data-open') === '1') {
        scheduleClampPanelPosition();
      }
      if (!isSkinActive()) return;
      scheduleSyncLayerBounds();
      if (skinConfig.mode === 'blend') {
        resetIgnoredSurfaces();
        scheduleSurfaceScan(false);
      }
    });

    const readThemeState = () => {
      const html = document.documentElement;
      const body = document.body;
      const cls = ((html && html.className) || '') + ' ' + ((body && body.className) || '');
      const themeActiveAttr = html ? (html.getAttribute('data-aglaunch-theme-active') || '') : '';
      const themePolarityAttr = html ? (html.getAttribute('data-aglaunch-theme-polarity') || '') : '';
      const sig = [
        html ? html.getAttribute('data-theme') : '',
        html ? html.getAttribute('data-color-scheme') : '',
        themeActiveAttr,
        themePolarityAttr,
        body ? body.getAttribute('data-theme') : '',
        body ? body.getAttribute('data-color-scheme') : '',
        /\b(dark|theme-dark)\b/i.test(cls) ? '1' : '0',
        /\b(light|theme-light)\b/i.test(cls) ? '1' : '0'
      ].join('|');
      return { sig, themeActiveAttr, themePolarityAttr };
    };

    const initialThemeState = readThemeState();
    lastThemeSignature = initialThemeState.sig;
    lastThemeActiveAttr = initialThemeState.themeActiveAttr;
    lastThemePolarityAttr = initialThemeState.themePolarityAttr;

    const checkThemeChange = () => {
      const next = readThemeState();
      if (next.sig !== lastThemeSignature) {
        const themeEngineChanged = next.themeActiveAttr !== lastThemeActiveAttr || next.themePolarityAttr !== lastThemePolarityAttr;
        lastThemeSignature = next.sig;
        lastThemeActiveAttr = next.themeActiveAttr;
        lastThemePolarityAttr = next.themePolarityAttr;
        const nextDark = detectThemeDark();
        if (nextDark !== currentIsDark || (themeEngineChanged && isSkinActive() && skinConfig.mode === 'blend')) {
          applySkinVisuals({ forceRescan: isSkinActive() && skinConfig.mode === 'blend', recheckTheme: true });
        }
      }
    };

    themeObs = new MutationObserver(checkThemeChange);
    themeObs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-theme', 'data-color-scheme', 'data-aglaunch-theme-active', 'data-aglaunch-theme-polarity']
    });
    if (document.body) {
      themeObs.observe(document.body, {
        attributes: true,
        attributeFilter: ['class', 'data-theme', 'data-color-scheme']
      });
    }

    if (window.matchMedia) {
      try {
        const mq = window.matchMedia('(prefers-color-scheme: dark)');
        const onColorSchemeChange = () => {
          const nextDark = detectThemeDark();
          if (nextDark !== currentIsDark) {
            applySkinVisuals({ forceRescan: isSkinActive(), recheckTheme: true });
          }
        };
        if (typeof mq.addEventListener === 'function') {
          mq.addEventListener('change', onColorSchemeChange);
        } else if (typeof mq.addListener === 'function') {
          mq.addListener(onColorSchemeChange);
        }
      } catch (_) {}
    }

    domObs = new MutationObserver((mutations) => {
      if (!isSkinActive()) return;
      let sawElementAdd = false;
      let lastTarget = null;
      let lastSkipped = false;
      for (let i = 0; i < mutations.length; i++) {
        const m = mutations[i];
        if (m.type !== 'childList' || m.addedNodes.length === 0) continue;
        const target = m.target;
        if (target && target.nodeType === 1) {
          if (target !== lastTarget) {
            lastTarget = target;
            lastSkipped = Boolean(target.closest && target.closest('[data-aglaunch-ui], [data-message-id], .chat-message, .markdown, .markdown-body, .prose, .monaco-editor, .xterm, .cm-editor, pre, code, svg'));
          }
          if (lastSkipped) continue;
        }
        for (let j = 0; j < m.addedNodes.length; j++) {
          const n = m.addedNodes[j];
          if (!n || n.nodeType !== 1 || n.hasAttribute('data-aglaunch-ui')) continue;
          if (!STRUCTURAL_TAGS.has(n.tagName) && n.childElementCount === 0) continue;
          sawElementAdd = true;
          break;
        }
        if (sawElementAdd) break;
      }
      if (!sawElementAdd) return;
      if (skinConfig.scope === 'main' && (!currentScopeEl || !currentScopeEl.isConnected || currentScopeEl === document.body)) {
        scheduleScopeRebind();
      }
      if (skinConfig.mode === 'blend') {
        scheduleSurfaceScan(false);
      }
    });

    syncDomObserver();

    if (window.__AGL_I18N__ && typeof window.__AGL_I18N__.subscribe === 'function') {
      window.__AGL_I18N__.subscribe(() => syncFloatingPanelUI());
    }
  }

  function boot() {
    if (!document.body) return;
    applySkinVisuals({ forceRescan: true });
    startObservers();
    setTimeout(() => {
      if (isSkinActive()) {
        if (skinConfig.scope === 'main') {
          const presolvedScope = resolveScopeElement();
          const preRect = presolvedScope && presolvedScope !== document.body
            ? presolvedScope.getBoundingClientRect()
            : null;
          updateScopeBinding(presolvedScope, preRect);
        }
        if (skinConfig.mode === 'blend') scanSurfaces(false);
      }
    }, 800);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
