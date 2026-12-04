'use strict';

// AntigravityZH Unified Settings UI Integration (Renderer)
// Injects a native-styled "启动器设置" (Launcher) tab directly below "浏览器" (Browser)
// in Antigravity's Settings sidebar, matching Antigravity's grouped-row design language.

(function initRendererSettings() {
  const BROWSER_LABELS = new Set(['Browser', '浏览器']);
  const APPEARANCE_LABELS = new Set(['Appearance', '外观']);
  const KNOWN_SETTINGS_TABS = new Set([
    'General', '常规',
    'Application', '应用程序',
    'Appearance', '外观',
    'Shortcuts', '快捷键',
    'Notifications', '系统通知', '通知',
    'Models', '模型', 'Models & Usage', '模型与用量',
    'Permissions', '权限管理', '权限',
    'Browser', '浏览器',
    'Account', '账号',
    'Feedback', '反馈'
  ]);

  const UI_STRINGS = {
    zh: {
      navLabel: '启动器',
      pageTitle: '启动器',
      pageSubtitle: '配置汉化、预设主题、自定义皮肤与启动动画。',
      i18nSection: '界面汉化',
      i18nEnableLabel: '简体中文',
      i18nEnableSub: '实时切换界面与菜单语言',
      i18nAutoLabel: '按需翻译',
      i18nAutoSub: '自动翻译插件市场与 MCP 描述',
      dictCacheLabel: '词典与缓存',
      dictCacheSub: (ver, count) => `v${ver} · 已缓存 ${count} 条`,
      clearCache: '清除缓存',
      exportDict: '导出词典',
      themeSection: '预设主题',
      themeDefaultName: '原版默认',
      themeDefaultTag: '跟随系统外观',
      themeIconsLabel: '替换全套主题图标',
      themeIconsSub: '同步替换为 26 处主题定制 SVG 图标',
      themeBackdropLabel: '使用主题专属背景',
      themeBackdropSub: '启用内置矢量氛围背景（自定义图片开启时自动让位）',
      themeBackdropOverridden: '当前由下方「自定义皮肤」图片覆盖背景',
      skinSection: '自定义皮肤',
      skinEnableLabel: '启用皮肤',
      skinStatusEmpty: '未选择图片',
      skinStatusPaused: '已暂停',
      skinStatusActive: (mode, scope) => `${mode === 'overlay' ? '轻量叠层' : '背景融合'} · ${scope === 'main' ? '主内容区' : '全窗口'}`,
      skinImageLabel: '背景图片',
      skinImageEmpty: '支持 PNG / JPG / WebP / BMP / AVIF',
      skinThumbEmpty: '无',
      skinPickBtn: '选择',
      skinClearBtn: '清除',
      skinFloatBtn: '浮窗预览',
      skinModeLabel: '渲染模式',
      skinModeBlend: '背景融合',
      skinModeOverlay: '轻量叠层',
      skinScopeLabel: '覆盖区域',
      skinScopeFull: '全窗口',
      skinScopeMain: '主内容区',
      skinFitLabel: '图片适配',
      skinFitCover: '铺满',
      skinFitContain: '适应',
      skinFitFill: '拉伸',
      skinPosLabel: '对齐位置',
      skinPosCenter: '居中',
      skinPosTop: '顶部',
      skinPosBottom: '底部',
      skinPosLeft: '左侧',
      skinPosRight: '右侧',
      skinOpacity: '背景可见度',
      skinScrim: '遮罩浓度',
      skinSurface: '毛玻璃浓度',
      skinOverlayOpacity: '叠层透明度',
      skinBlur: '背景模糊',
      skinResetLabel: '皮肤参数',
      skinResetBtn: '恢复默认',
      splashSection: '启动动画',
      splashEnableLabel: '启用自定义启动动画',
      splashStatusEmpty: '未选择视频或动图（将显示原版加载动画）',
      splashStatusPaused: '已暂停（下次启动将显示原版加载动画）',
      splashStatusActive: (endMode, minDuration, muted, mediaKind) => {
        const modeStr = mediaKind === 'video' && endMode === 'complete'
          ? '播完后淡出'
          : `加载完成淡出 · 至少 ${Number(minDuration || 0).toFixed(1)}s`;
        const audioStr = mediaKind === 'video' ? (muted ? ' · 静音' : ' · 有声') : ' · 动图';
        return modeStr + audioStr;
      },
      splashMediaLabel: '动画文件',
      splashMediaEmpty: '支持 MP4 / WebM / MOV / GIF / WebP（最大 200 MB）',
      splashBadgeEmpty: '无',
      splashBadgeVideo: '视频',
      splashBadgeImage: '动图',
      splashPickBtn: '选择',
      splashClearBtn: '清除',
      splashPreviewBtn: '预览',
      splashFitLabel: '画面适配',
      splashFitCover: '铺满裁切',
      splashFitContain: '完整适应',
      splashEndModeLabel: '结束时机',
      splashEndLoaded: '加载完成',
      splashEndComplete: '播完动画',
      splashMinDurationLabel: '最短展示时长',
      splashMutedLabel: '静音播放',
      splashMutedSub: '推荐开启，避免每次启动突然出声',
      splashVolumeLabel: '播放音量',
      splashResetLabel: '动画参数',
      splashResetBtn: '恢复默认',
      generalSection: '通用',
      configDirLabel: '配置与数据',
      openConfigDir: '打开目录',
      homepage: '项目主页'
    },
    en: {
      navLabel: 'Launcher',
      pageTitle: 'Launcher',
      pageSubtitle: 'Configure localization, preset themes, custom skin, and startup animation.',
      i18nSection: 'Localization',
      i18nEnableLabel: 'Simplified Chinese',
      i18nEnableSub: 'Switch UI and menus live',
      i18nAutoLabel: 'On-Demand Translation',
      i18nAutoSub: 'Translate Marketplace & MCP descriptions',
      dictCacheLabel: 'Dictionary & Cache',
      dictCacheSub: (ver, count) => `v${ver} · ${count} cached`,
      clearCache: 'Clear Cache',
      exportDict: 'Export',
      themeSection: 'Preset Themes',
      themeDefaultName: 'Default',
      themeDefaultTag: 'Original appearance',
      themeIconsLabel: 'Replace Theme Icons',
      themeIconsSub: 'Swap 26 interface icons with themed custom SVGs',
      themeBackdropLabel: 'Built-in Theme Backdrop',
      themeBackdropSub: 'Render preset vector backdrop (yields to custom image)',
      themeBackdropOverridden: 'Overridden by active Custom Skin image below',
      skinSection: 'Custom Skin',
      skinEnableLabel: 'Enable Skin',
      skinStatusEmpty: 'No image selected',
      skinStatusPaused: 'Paused',
      skinStatusActive: (mode, scope) => `${mode === 'overlay' ? 'Overlay' : 'Blend'} · ${scope === 'main' ? 'Main Area' : 'Full Window'}`,
      skinImageLabel: 'Background Image',
      skinImageEmpty: 'PNG / JPG / WebP / BMP / AVIF',
      skinThumbEmpty: 'None',
      skinPickBtn: 'Choose',
      skinClearBtn: 'Clear',
      skinFloatBtn: 'Preview',
      skinModeLabel: 'Render Mode',
      skinModeBlend: 'Blend',
      skinModeOverlay: 'Overlay',
      skinScopeLabel: 'Coverage',
      skinScopeFull: 'Full',
      skinScopeMain: 'Main',
      skinFitLabel: 'Image Fit',
      skinFitCover: 'Cover',
      skinFitContain: 'Contain',
      skinFitFill: 'Stretch',
      skinPosLabel: 'Alignment',
      skinPosCenter: 'Center',
      skinPosTop: 'Top',
      skinPosBottom: 'Bottom',
      skinPosLeft: 'Left',
      skinPosRight: 'Right',
      skinOpacity: 'Visibility',
      skinScrim: 'Scrim Veil',
      skinSurface: 'Glass Opacity',
      skinOverlayOpacity: 'Overlay Opacity',
      skinBlur: 'Blur',
      skinResetLabel: 'Skin Parameters',
      skinResetBtn: 'Reset',
      splashSection: 'Startup Animation',
      splashEnableLabel: 'Enable Custom Startup Animation',
      splashStatusEmpty: 'No video or animated image selected',
      splashStatusPaused: 'Paused (default loading screen will show)',
      splashStatusActive: (endMode, minDuration, muted, mediaKind) => {
        const modeStr = mediaKind === 'video' && endMode === 'complete'
          ? 'Fade after playback'
          : `Fade when ready · min ${Number(minDuration || 0).toFixed(1)}s`;
        const audioStr = mediaKind === 'video' ? (muted ? ' · Muted' : ' · Audio') : ' · Image';
        return modeStr + audioStr;
      },
      splashMediaLabel: 'Animation Media',
      splashMediaEmpty: 'MP4 / WebM / MOV / GIF / WebP (max 200 MB)',
      splashBadgeEmpty: 'None',
      splashBadgeVideo: 'Video',
      splashBadgeImage: 'Anim',
      splashPickBtn: 'Choose',
      splashClearBtn: 'Clear',
      splashPreviewBtn: 'Preview',
      splashFitLabel: 'Video Fit',
      splashFitCover: 'Cover',
      splashFitContain: 'Contain',
      splashEndModeLabel: 'Dismiss When',
      splashEndLoaded: 'App Ready',
      splashEndComplete: 'Playback Ends',
      splashMinDurationLabel: 'Min Display Time',
      splashMutedLabel: 'Mute Audio',
      splashMutedSub: 'Recommended to avoid unexpected audio on launch',
      splashVolumeLabel: 'Volume',
      splashResetLabel: 'Animation Parameters',
      splashResetBtn: 'Reset',
      generalSection: 'General',
      configDirLabel: 'Config & Data',
      openConfigDir: 'Open Folder',
      homepage: 'Homepage'
    }
  };

  function getStrings(zhEnabled) {
    return zhEnabled ? UI_STRINGS.zh : UI_STRINGS.en;
  }

  function normalizeLabelText(str) {
    return typeof str === 'string' ? str.replace(/\s+/g, ' ').trim() : '';
  }

  function isBrowserTabLabel(text) {
    return BROWSER_LABELS.has(normalizeLabelText(text));
  }

  function isAppearanceTabLabel(text) {
    return APPEARANCE_LABELS.has(normalizeLabelText(text));
  }

  function matchAppearanceOptionPolarity(text) {
    const clean = normalizeLabelText(text);
    if (!clean) return '';
    if (/^(浅色|亮色|浅色模式|亮色模式|浅色主题|Light|Light Mode|Light Theme)$/i.test(clean)) return 'light';
    if (/^(深色|暗色|深色模式|暗色模式|深色主题|Dark|Dark Mode|Dark Theme)$/i.test(clean)) return 'dark';
    if (/^(跟随系统|系统|自动|System|Auto|Follow System|Match System)$/i.test(clean)) return 'system';
    return '';
  }

  function matchAppearanceIconButtonPolarity(desc) {
    if (!desc || typeof desc !== 'object') return '';
    const byText = matchAppearanceOptionPolarity(desc.text) ||
      matchAppearanceOptionPolarity(desc.ariaLabel) ||
      matchAppearanceOptionPolarity(desc.title);
    if (byText) return byText;

    const hint = [desc.ariaLabel, desc.title, desc.value, desc.svgClass].filter(Boolean).join(' ').toLowerCase();
    if (!hint) return '';
    if (/\bsun\b|light|浅色|亮色/.test(hint)) return 'light';
    if (/\bmoon\b|dark|深色|暗色/.test(hint)) return 'dark';
    if (/monitor|laptop|desktop|computer|system|跟随系统|系统/.test(hint)) return 'system';
    return '';
  }

  function isThemeRowLabel(text) {
    const clean = normalizeLabelText(text);
    return clean === '主题' || /^Theme$/i.test(clean);
  }

  function isKnownSettingsTabLabel(text) {
    return KNOWN_SETTINGS_TABS.has(normalizeLabelText(text));
  }

  function shouldDeactivateOnSidebarClick(meta) {
    if (!meta || typeof meta !== 'object') return false;
    if (meta.suppressNavDeactivate) return false;
    if (!meta.isLauncherTabActive) return false;
    if (meta.clickedLauncherNav) return false;
    return Boolean(meta.clickedInteractiveItem || meta.clickedNavContainerChild || meta.clickedPointerItem);
  }

  function parsePxNumber(val) {
    if (typeof val === 'number') return Number.isFinite(val) ? val : null;
    if (typeof val !== 'string') return null;
    const m = /^(-?\d+(?:\.\d+)?)px$/i.exec(val.trim());
    return m ? parseFloat(m[1]) : null;
  }

  function computeNativeLayoutMetrics(hostInnerRect, contentRect, titleRect, cssHints) {
    if (!hostInnerRect || !contentRect) return null;
    if (hostInnerRect.width < 260 || contentRect.width < 220) return null;

    const contentWidth = Math.round(contentRect.width);
    const offsetLeft = Math.round(contentRect.left - hostInnerRect.left);
    const offsetRight = Math.round(hostInnerRect.right - contentRect.right);
    if (offsetLeft < -8 || offsetLeft > 280) return null;

    let padTop = null;
    if (titleRect && Number.isFinite(titleRect.top) && Number.isFinite(hostInnerRect.top)) {
      const rawTop = Math.round(titleRect.top - hostInnerRect.top);
      if (rawTop >= 0 && rawTop <= 88) padTop = rawTop;
    }
    const resolvedPadTop = (padTop !== null ? padTop : 24) + 'px';
    const hints = cssHints && typeof cssHints === 'object' ? cssHints : null;
    const isCentered = (hints && hints.centered === true) || Math.abs(offsetLeft - offsetRight) <= 16;

    // Prefer real CSS layout constraints over one-time rendered pixel snapshots so
    // window resizing and DPI/zoom changes stay pixel-aligned with native Settings tabs.
    if (hints) {
      const hintMaxW = typeof hints.maxWidth === 'number' && Number.isFinite(hints.maxWidth) && hints.maxWidth >= 240 && hints.maxWidth <= 1600
        ? Math.round(hints.maxWidth * 10) / 10
        : null;
      const hintPadL = typeof hints.padLeft === 'number' && Number.isFinite(hints.padLeft) && hints.padLeft >= 0 && hints.padLeft <= 120
        ? Math.round(hints.padLeft * 10) / 10
        : 0;
      const hintPadR = typeof hints.padRight === 'number' && Number.isFinite(hints.padRight) && hints.padRight >= 0 && hints.padRight <= 120
        ? Math.round(hints.padRight * 10) / 10
        : 0;

      if (hintMaxW !== null) {
        const boxMaxW = Math.round((hintMaxW + hintPadL + hintPadR) * 10) / 10;
        if (isCentered) {
          return {
            maxWidth: boxMaxW + 'px',
            marginLeft: 'auto',
            marginRight: 'auto',
            paddingLeft: hintPadL + 'px',
            paddingRight: hintPadR + 'px',
            paddingTop: resolvedPadTop
          };
        }
        return {
          maxWidth: boxMaxW + 'px',
          marginLeft: Math.max(0, offsetLeft - hintPadL) + 'px',
          marginRight: 'auto',
          paddingLeft: hintPadL + 'px',
          paddingRight: hintPadR + 'px',
          paddingTop: resolvedPadTop
        };
      }

      // Fluid full-width native layout (no CSS max-width ancestor): track horizontal padding
      // so the Launcher column stretches identically across resolutions & zoom factors.
      if (hints.fluid === true && isCentered && offsetLeft >= 0 && offsetLeft <= 96 && offsetRight >= 0 && offsetRight <= 96) {
        const pl = hintPadL > 0 ? hintPadL : Math.max(0, offsetLeft);
        const pr = hintPadR > 0 ? hintPadR : Math.max(0, offsetRight);
        return {
          maxWidth: 'none',
          marginLeft: '0px',
          marginRight: '0px',
          paddingLeft: pl + 'px',
          paddingRight: pr + 'px',
          paddingTop: resolvedPadTop
        };
      }
    }

    if (isCentered) {
      return {
        maxWidth: contentWidth + 'px',
        marginLeft: 'auto',
        marginRight: 'auto',
        paddingLeft: '0px',
        paddingRight: '0px',
        paddingTop: resolvedPadTop
      };
    }

    return {
      maxWidth: contentWidth + 'px',
      marginLeft: Math.max(0, offsetLeft) + 'px',
      marginRight: 'auto',
      paddingLeft: '0px',
      paddingRight: '0px',
      paddingTop: resolvedPadTop
    };
  }

  function sanitizeNativeStyleTokens(raw) {
    if (!raw || typeof raw !== 'object') return {};
    const out = {};
    const pickPx = (key, min, max) => {
      const n = parsePxNumber(raw[key]);
      if (n !== null && n >= min && n <= max) out[key] = (Math.round(n * 10) / 10) + 'px';
    };
    const pickWeight = (key) => {
      const w = parseInt(String(raw[key] || ''), 10);
      if (Number.isFinite(w) && w >= 300 && w <= 700) out[key] = String(w);
    };
    const UNSAFE_CSS_FUNC_RE = /(?:url|image-set|expression)\s*\(/i;
    const UNSAFE_COLOR_FUNC_RE = /(?:url|image-set|expression|var)\s*\(/i;
    const SAFE_COLOR_SYNTAX_RE = /^(?:transparent|currentColor|[a-z]{3,24}|#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})|(?:rgba?|hsla?|oklch|oklab|color)\(\s*[a-z0-9.,%\s/+-]+\s*\))$/i;
    const pickColor = (key, allowTransparent) => {
      const v = typeof raw[key] === 'string' ? raw[key].trim() : '';
      if (!v || !/^[^;{}<>]{1,120}$/.test(v) || UNSAFE_COLOR_FUNC_RE.test(v)) return;
      const low = v.toLowerCase();
      if (!allowTransparent && (low === 'transparent' || low === 'rgba(0, 0, 0, 0)')) return;
      if (parseSimpleRgb(v) === null && !SAFE_COLOR_SYNTAX_RE.test(v)) return;
      out[key] = v;
    };
    const pickLineHeight = (key) => {
      const v = typeof raw[key] === 'string' ? raw[key].trim() : '';
      if (!v) return;
      const px = parsePxNumber(v);
      if (px !== null && px >= 13 && px <= 40) {
        out[key] = (Math.round(px * 10) / 10) + 'px';
      } else if (/^\d+(?:\.\d+)?$/.test(v)) {
        const num = parseFloat(v);
        if (num >= 1.0 && num <= 2.0) out[key] = v;
      }
    };
    const pickString = (key, allowedRe) => {
      const v = typeof raw[key] === 'string' ? raw[key].trim() : '';
      if (v && !UNSAFE_CSS_FUNC_RE.test(v) && allowedRe.test(v)) out[key] = v;
    };

    pickString('fontFamily', /^[^;{}<>]{1,220}$/);
    pickPx('titleSize', 15, 28);
    pickWeight('titleWeight');
    pickLineHeight('titleLh');
    pickPx('subSize', 11, 15);
    pickPx('secSize', 11, 18);
    pickWeight('secWeight');
    pickLineHeight('secLh');
    pickPx('secGap', 4, 20);
    pickString('secLs', /^-?\d+(?:\.\d+)?(?:px|em)$|^normal$/i);
    pickString('secTt', /^(none|uppercase|lowercase|capitalize)$/i);
    pickPx('labelSize', 12, 16);
    pickWeight('labelWeight');
    pickLineHeight('labelLh');
    pickPx('descSize', 11, 14);
    pickWeight('descWeight');
    pickLineHeight('descLh');
    pickPx('groupRadius', 4, 20);
    pickPx('rowPadX', 10, 28);
    pickPx('rowPadY', 8, 22);

    // Standalone action buttons
    pickPx('pillRadius', 4, 999);
    pickPx('pillSize', 11, 15);
    pickWeight('pillWeight');
    pickPx('pillHeight', 24, 38);
    pickPx('pillPadX', 8, 22);
    pickString('pillOpacity', /^(?:0(?:\.\d+)?|1(?:\.0+)?)$/);

    // Segmented controls / options
    pickPx('segRadius', 4, 999);
    pickPx('segPadY', 1, 8);
    pickPx('segPadX', 1, 8);
    pickPx('segGap', 0, 8);
    pickPx('segBtnH', 20, 34);
    pickPx('segBtnPadX', 6, 20);
    pickPx('segBtnRadius', 3, 999);
    pickPx('segBtnSize', 11, 15);
    pickWeight('segBtnWeight');
    pickWeight('segActiveWeight');
    pickWeight('segInactiveWeight');
    pickString('segInactiveOpacity', /^(?:0(?:\.\d+)?|1(?:\.0+)?)$/);

    // Switches
    pickPx('swW', 28, 52);
    pickPx('swH', 16, 28);
    pickPx('swRadius', 8, 999);
    pickPx('swThumb', 11, 24);
    pickPx('swPad', 1, 6);
    pickPx('swTravel', 10, 30);
    pickString('swThumbShadow', /^(?:none|[^;{}<>]{4,400})$/i);

    // Sliders
    pickPx('sliderW', 80, 220);
    pickPx('sliderTrackH', 3, 10);
    pickPx('sliderThumb', 10, 20);
    pickPx('sliderGap', 6, 20);
    pickPx('sliderValSize', 11, 15);
    pickWeight('sliderValWeight');
    pickString('sliderValFont', /^[^;{}<>]{1,220}$/);
    pickString('sliderValFvn', /^(?:normal|tabular-nums|proportional-nums|lining-nums|oldstyle-nums)(?:\s+(?:normal|tabular-nums|proportional-nums|lining-nums|oldstyle-nums))*$/i);

    pickColor('fg', false);
    pickColor('muted', false);
    pickColor('secColor', false);
    pickColor('groupBg', true);
    pickColor('border', false);
    pickColor('divider', false);
    pickColor('pillBg', true);
    pickColor('pillBorder', true);
    pickColor('pillFg', false);
    pickColor('segBg', true);
    pickColor('segBorder', true);
    pickColor('segActiveBg', true);
    pickColor('segActiveBorder', true);
    pickColor('segActiveFg', false);
    pickColor('segInactiveFg', false);
    pickString('segActiveShadow', /^(?:none|[^;{}<>]{4,400})$/i);
    pickColor('switchOff', false);
    pickColor('switchOn', false);
    pickColor('swThumbBg', false);
    pickColor('sliderFill', false);
    pickColor('sliderTrackBg', false);
    pickColor('sliderValColor', false);
    return out;
  }

  function computeSliderRatio(value, min, max) {
    const v = Number(value);
    const lo = Number(min);
    const hi = Number(max);
    if (!Number.isFinite(v) || !Number.isFinite(lo) || !Number.isFinite(hi) || hi <= lo) {
      return 0;
    }
    const clamped = Math.max(lo, Math.min(hi, v));
    return Math.round(((clamped - lo) / (hi - lo)) * 10000) / 10000;
  }

  function computePaneCornerRadii(styleDesc) {
    const fallback = 18;
    const parseRadius = (val) => {
      if (typeof val === 'number' && Number.isFinite(val)) return val;
      if (typeof val !== 'string') return NaN;
      const m = val.trim().match(/^(-?\d+(?:\.\d+)?)px$/i);
      return m ? parseFloat(m[1]) : NaN;
    };
    const clampRadius = (n) => {
      if (!Number.isFinite(n) || n < 6) return fallback;
      return Math.round(Math.max(8, Math.min(28, n)));
    };
    const tr = clampRadius(styleDesc ? parseRadius(styleDesc.borderTopRightRadius) : NaN);
    const br = clampRadius(styleDesc ? parseRadius(styleDesc.borderBottomRightRadius) : NaN);
    return {
      topRight: tr + 'px',
      bottomRight: br + 'px'
    };
  }

  function parseAlphaToken(tok) {
    if (tok == null || tok === '') return 1;
    const s = String(tok).trim();
    if (s.endsWith('%')) {
      const n = parseFloat(s.slice(0, -1));
      return Number.isFinite(n) ? Math.max(0, Math.min(1, n / 100)) : 1;
    }
    const n = parseFloat(s);
    return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 1;
  }

  function linearToSrgbByte(x) {
    const c = Math.max(0, Math.min(1, x));
    const srgb = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
    return Math.round(srgb * 255);
  }

  function oklabToSrgb(L, a, b, alpha) {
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
      a: alpha
    };
  }

  function parseSimpleRgb(colorStr) {
    if (typeof colorStr !== 'string') return null;
    const s = colorStr.trim().toLowerCase();
    if (!s) return null;
    if (s === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };

    const hexM = s.match(/^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/);
    if (hexM) {
      const h = hexM[1];
      if (h.length === 3 || h.length === 4) {
        const r = parseInt(h[0] + h[0], 16);
        const g = parseInt(h[1] + h[1], 16);
        const b = parseInt(h[2] + h[2], 16);
        const a = h.length === 4 ? parseInt(h[3] + h[3], 16) / 255 : 1;
        return { r, g, b, a };
      }
      const r = parseInt(h.slice(0, 2), 16);
      const g = parseInt(h.slice(2, 4), 16);
      const b = parseInt(h.slice(4, 6), 16);
      const a = h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1;
      return { r, g, b, a };
    }

    const rgbM = s.match(/^rgba?\(\s*([^)]+)\s*\)$/);
    if (rgbM) {
      const parts = rgbM[1].split(/[,\s/]+/).filter(Boolean);
      if (parts.length < 3) return null;
      const parseCh = (tok) => {
        if (tok.endsWith('%')) {
          const n = parseFloat(tok.slice(0, -1));
          return Number.isFinite(n) ? Math.max(0, Math.min(255, Math.round(n * 2.55))) : NaN;
        }
        const n = parseFloat(tok);
        return Number.isFinite(n) ? Math.max(0, Math.min(255, Math.round(n))) : NaN;
      };
      const r = parseCh(parts[0]);
      const g = parseCh(parts[1]);
      const b = parseCh(parts[2]);
      if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) return null;
      return { r, g, b, a: parseAlphaToken(parts[3]) };
    }

    const srgbM = s.match(/^color\(\s*srgb\s+([^)]+)\s*\)$/);
    if (srgbM) {
      const parts = srgbM[1].split(/[\s/]+/).filter(Boolean);
      if (parts.length < 3) return null;
      const r = parseFloat(parts[0]);
      const g = parseFloat(parts[1]);
      const b = parseFloat(parts[2]);
      if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) return null;
      return {
        r: Math.max(0, Math.min(255, Math.round(r * 255))),
        g: Math.max(0, Math.min(255, Math.round(g * 255))),
        b: Math.max(0, Math.min(255, Math.round(b * 255))),
        a: parseAlphaToken(parts[3])
      };
    }

    const oklabM = s.match(/^oklab\(\s*([^)]+)\s*\)$/);
    if (oklabM) {
      const parts = oklabM[1].split(/[\s/]+/).filter(Boolean);
      if (parts.length < 3) return null;
      const L = parts[0].endsWith('%') ? parseFloat(parts[0]) / 100 : parseFloat(parts[0]);
      const a = parts[1] === 'none' ? 0 : (parts[1].endsWith('%') ? parseFloat(parts[1]) * 0.004 : parseFloat(parts[1]));
      const b = parts[2] === 'none' ? 0 : (parts[2].endsWith('%') ? parseFloat(parts[2]) * 0.004 : parseFloat(parts[2]));
      if (!Number.isFinite(L) || !Number.isFinite(a) || !Number.isFinite(b)) return null;
      return oklabToSrgb(L, a, b, parseAlphaToken(parts[3]));
    }

    const oklchM = s.match(/^oklch\(\s*([^)]+)\s*\)$/);
    if (oklchM) {
      const parts = oklchM[1].split(/[\s/]+/).filter(Boolean);
      if (parts.length < 3) return null;
      const L = parts[0].endsWith('%') ? parseFloat(parts[0]) / 100 : parseFloat(parts[0]);
      const C = parts[1] === 'none' ? 0 : (parts[1].endsWith('%') ? parseFloat(parts[1]) * 0.004 : parseFloat(parts[1]));
      let hRad = 0;
      if (parts[2] !== 'none') {
        if (parts[2].endsWith('rad')) hRad = parseFloat(parts[2]);
        else if (parts[2].endsWith('turn')) hRad = parseFloat(parts[2]) * Math.PI * 2;
        else hRad = parseFloat(parts[2]) * (Math.PI / 180);
      }
      if (!Number.isFinite(L) || !Number.isFinite(C) || !Number.isFinite(hRad)) return null;
      return oklabToSrgb(L, C * Math.cos(hRad), C * Math.sin(hRad), parseAlphaToken(parts[3]));
    }

    return null;
  }

  function isNeutralSegmentedControlStyle(desc) {
    if (!desc || typeof desc !== 'object') return false;
    const chroma = (c) => Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b);
    const lum = (c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
    const isZeroColor = (str) => !str || /^(transparent|none|rgba\(\s*0\s*,\s*0\s*,\s*0\s*,\s*0\s*\))$/i.test(String(str).trim());

    const activeRgb = parseSimpleRgb(desc.activeBg);
    if (!activeRgb || activeRgb.a <= 0.05) return false;
    if (chroma(activeRgb) > 10) return false;

    if (!isZeroColor(desc.activeBorder)) {
      const borderRgb = parseSimpleRgb(desc.activeBorder);
      if (!borderRgb) return false;
      if (borderRgb.a > 0.05 && chroma(borderRgb) > 12) return false;
    }

    let trackRgb = null;
    if (!isZeroColor(desc.trackBg)) {
      trackRgb = parseSimpleRgb(desc.trackBg);
      if (!trackRgb) return false;
      if (trackRgb.a > 0.05 && chroma(trackRgb) > 12) return false;
    }

    if (desc.activeFg && !isZeroColor(desc.activeFg)) {
      const fgRgb = parseSimpleRgb(desc.activeFg);
      if (fgRgb && fgRgb.a > 0.05 && chroma(fgRgb) > 30) return false;
    }

    if (trackRgb && trackRgb.a > 0.5 && activeRgb.a > 0.5) {
      if (desc.polarity === 'light' && lum(trackRgb) > 250 && lum(activeRgb) < lum(trackRgb) - 2) {
        return false;
      }
      if (desc.polarity === 'dark' && lum(activeRgb) < lum(trackRgb) - 2) {
        return false;
      }
    }

    return true;
  }

  // The update row's label follows the updater state (MenuUpdateStep), not just "Check for Updates".
  const APP_MENU_UPDATE_RE = /^(?:Check(?:ing)? for Updates|Downloading Update|Restart to Update|(?:正在)?检查更新(?:中)?|正在下载更新|重启以(?:完成)?更新)(?:\.{3}|…)?$/i;
  const APP_MENU_HINT_RE = /(?:Check(?:ing)? for Updates|Downloading Update|Restart to Update|(?:正在)?检查更新(?:中)?|正在下载更新|重启以(?:完成)?更新)/i;
  const APP_MENU_SETTINGS_RE = /^(?:Settings|设置)(?:\s*(?:Ctrl|Cmd|⌘|Alt|Shift).*)?$/i;

  function computePaneWidthCompensation(paneClientW, rightGutter, layout) {
    let centerComp = 0;
    let prComp = 0;
    if (!(rightGutter > 0)) return { centerComp, prComp };
    const lay = layout || {};
    const isCenteredLay = lay.marginLeft === 'auto' && lay.marginRight === 'auto';
    const maxWNum = parsePxNumber(lay.maxWidth);
    if (isCenteredLay && maxWNum !== null) {
      if (paneClientW >= maxWNum + rightGutter) {
        centerComp = rightGutter;
      } else {
        // Transition & narrow viewport: keep zero extra overflow inflation.
        const hostSlack = paneClientW + rightGutter - maxWNum;
        if (hostSlack > 0) {
          centerComp = Math.round((hostSlack / 2) * 10) / 10;
          prComp = Math.round((rightGutter - centerComp) * 10) / 10;
        } else {
          prComp = rightGutter;
        }
      }
    } else if (maxWNum !== null) {
      const mlNum = parsePxNumber(lay.marginLeft) || 0;
      const overflow = mlNum + maxWNum - paneClientW;
      if (overflow > 0) {
        prComp = Math.min(rightGutter, Math.round(overflow * 10) / 10);
      }
    } else {
      prComp = rightGutter;
    }
    return { centerComp, prComp };
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      BROWSER_LABELS,
      APPEARANCE_LABELS,
      KNOWN_SETTINGS_TABS,
      APP_MENU_UPDATE_RE,
      APP_MENU_HINT_RE,
      getStrings,
      normalizeLabelText,
      isBrowserTabLabel,
      isAppearanceTabLabel,
      isThemeRowLabel,
      matchAppearanceOptionPolarity,
      matchAppearanceIconButtonPolarity,
      isKnownSettingsTabLabel,
      shouldDeactivateOnSidebarClick,
      computeNativeLayoutMetrics,
      computePaneWidthCompensation,
      sanitizeNativeStyleTokens,
      computeSliderRatio,
      computePaneCornerRadii,
      parseSimpleRgb,
      isNeutralSegmentedControlStyle
    };
    return;
  }

  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__AGL_SETTINGS_INSTALLED__) return;

  const isLocalHub = (location.protocol === 'https:' || location.protocol === 'http:') &&
    (location.hostname === '127.0.0.1' || location.hostname === 'localhost');
  if (!isLocalHub) return;

  window.__AGL_SETTINGS_INSTALLED__ = true;

  const init = typeof __AGL_SETTINGS_INIT__ !== 'undefined' && __AGL_SETTINGS_INIT__ ? __AGL_SETTINGS_INIT__ : {};
  const FALLBACK_THEME_PRESETS = [
    { id: 'aurora', nameZh: '液态琉璃', nameEn: 'Aurora Glass', tagZh: '暗色 · 极光毛玻璃', tagEn: 'Dark · Liquid Glass', previewGradient: 'linear-gradient(135deg, #0b1026 0%, #3b2678 46%, #0c4a6e 100%)', accentHex: '#8B5CF6', secondaryHex: '#38BDF8', surfaceHex: '#10152a' },
    { id: 'washi', nameZh: '和纸水墨', nameEn: 'Washi Ink', tagZh: '浅色 · 东方留白', tagEn: 'Light · Sumi Washi', previewGradient: 'linear-gradient(135deg, #F6F1E7 0%, #EBE2D2 60%, #DDD2BE 100%)', accentHex: '#C83E2B', secondaryHex: '#4E7C68', surfaceHex: '#EFE8DB' },
    { id: 'cyber', nameZh: '赛博夜行', nameEn: 'Cyber Nocturne', tagZh: '暗色 · 霓虹 HUD', tagEn: 'Dark · Neon HUD', previewGradient: 'linear-gradient(135deg, #050814 0%, #0d1633 55%, #230c2e 100%)', accentHex: '#00F0FF', secondaryHex: '#FF2A85', surfaceHex: '#080e1d' },
    { id: 'botanical', nameZh: '森系手账', nameEn: 'Botanical Studio', tagZh: '浅色 · 奶油鼠尾草', tagEn: 'Light · Cream Sage', previewGradient: 'linear-gradient(135deg, #FAF6EE 0%, #EDF3E8 55%, #DFEAD7 100%)', accentHex: '#538462', secondaryHex: '#D97D54', surfaceHex: '#EEF3E9' },
    { id: 'pixel', nameZh: '像素复古', nameEn: 'Retro Pixel OS', tagZh: '复古 · 90s 像素', tagEn: 'Retro · 90s Pixel', previewGradient: 'linear-gradient(135deg, #EFE9D8 0%, #E2DAC6 65%, #D5CCB4 100%)', accentHex: '#FF4D1C', secondaryHex: '#2B59FF', surfaceHex: '#E2DAC6' }
  ];
  const state = {
    i18n: Object.assign({ enabled: true, autoTranslate: true }, init.config && init.config.i18n),
    theme: Object.assign({ preset: 'none', replaceIcons: true, useBackdrop: true }, init.config && init.config.theme),
    skin: Object.assign({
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
    }, init.config && init.config.skin),
    splash: Object.assign({
      enabled: false,
      mediaPath: '',
      fit: 'cover',
      muted: true,
      volume: 0.8,
      endMode: 'loaded',
      minDuration: 1.5
    }, init.config && init.config.splash),
    skinImageDataUrl: typeof init.skinImageDataUrl === 'string'
      ? init.skinImageDataUrl
      : ((window.__AGL_SKIN__ && typeof window.__AGL_SKIN__.getState === 'function' && window.__AGL_SKIN__.getState().imageDataUrl) || ''),
    meta: Object.assign({
      launcherVersion: '2.38.0.1',
      dictVersion: '2.38.0.1',
      cacheCount: 0,
      skinMeta: { imageName: '', imageError: '' },
      splashMeta: { mediaName: '', mediaKind: '', mediaSize: 0, mediaError: '', valid: false }
    }, init.meta)
  };

  if (typeof __AGL_SETTINGS_INIT__ !== 'undefined') {
    try { __AGL_SETTINGS_INIT__ = null; } catch (_) {}
  }

  const STYLE_ID = 'aglaunch-settings-style';
  const NAV_ATTR = 'data-aglaunch-settings-nav';
  const SIDEBAR_ROOT_ATTR = 'data-aglaunch-sidebar-root';
  const PANE_ID = 'aglaunch-settings-pane';

  let activeDialog = null;
  let activeSidebarRoot = null;
  let activeNavContainer = null;
  let activeContentHost = null;
  let activeNavItem = null;
  let activePane = null;
  let isLauncherTabActive = false;
  let suppressNavDeactivate = false;
  let savedNativeAppearance = null;
  let pendingAppearanceSyncTimer = null;
  let pendingOpenLauncherTab = false;
  let pendingOpenLauncherTimer = null;
  let openLauncherRetryTimer = null;
  const sessionTimers = new Set();
  let checkTimer = null;

  function sessionTimeout(fn, ms) {
    const id = setTimeout(() => {
      sessionTimers.delete(id);
      fn();
    }, ms);
    sessionTimers.add(id);
    return id;
  }

  function clearSessionTimers() {
    for (const id of sessionTimers) clearTimeout(id);
    sessionTimers.clear();
  }
  let noticeTimer = null;
  let currentNotice = null;
  let sampledNativeLayout = null;
  let sampledNativeTypography = null;
  const sampledNativeColors = { light: null, dark: null };
  let sampledTokensVersion = 0;
  let lastSampledTabSig = '';

  function sendLauncherMsg(payload) {
    try {
      console.debug('__AGL_MSG__' + JSON.stringify(payload));
    } catch (_) {}
  }

  function detectThemeDark() {
    const html = document.documentElement;
    const presetPolarity = html && html.getAttribute('data-aglaunch-theme-polarity');
    if (presetPolarity === 'light') return false;
    if (presetPolarity === 'dark') return true;
    if (window.__AGL_SKIN__ && typeof window.__AGL_SKIN__.getState === 'function') {
      return Boolean(window.__AGL_SKIN__.getState().isDark);
    }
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
    return window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)').matches : true;
  }

  function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.setAttribute('data-aglaunch-skip', '1');
    style.textContent = `
      /* React-safe content switching + physically inset scroll viewport so scrollbar never enters modal rounded corners */
      [data-aglaunch-settings-active="1"] [data-aglaunch-content-host="1"] {
        display: flex !important;
        flex-direction: column !important;
        min-height: 0 !important;
        overflow: hidden !important;
        border-top-right-radius: var(--agl-pane-tr-radius, 18px) !important;
        border-bottom-right-radius: var(--agl-pane-br-radius, 18px) !important;
        clip-path: inset(0 round 0 var(--agl-pane-tr-radius, 18px) var(--agl-pane-br-radius, 18px) 0) !important;
      }
      [data-aglaunch-settings-active="1"] [data-aglaunch-content-host="1"] > :not(#${PANE_ID}):not([data-aglaunch-keep="1"]) {
        display: none !important;
      }

      #${PANE_ID} {
        display: none;
        flex: 1 1 0%;
        min-height: 0;
        height: calc(100% - var(--agl-pane-tr-radius, 18px) - var(--agl-pane-br-radius, 18px));
        width: calc(100% - 3px);
        margin: var(--agl-pane-tr-radius, 18px) 3px var(--agl-pane-br-radius, 18px) 0;
        padding-left: var(--agl-pane-center-comp, 0px);
        overflow-y: auto;
        overflow-x: hidden;
        overscroll-behavior: contain;
        box-sizing: border-box;
        font-family: var(--agl-font-family, inherit);
        color: var(--agl-fg);
      }
      [data-aglaunch-settings-active="1"] #${PANE_ID} {
        display: block;
      }
      #${PANE_ID}::-webkit-scrollbar {
        width: 6px;
      }
      #${PANE_ID}::-webkit-scrollbar-track {
        background: transparent;
      }
      #${PANE_ID}::-webkit-scrollbar-thumb {
        background: var(--agl-scroll-thumb);
        border-radius: 999px;
      }

      /* Suppress native active tab background across the entire Settings sidebar while Launcher tab is selected */
      [data-aglaunch-settings-active="1"] [data-aglaunch-nav-container="1"] > :not([${NAV_ATTR}="1"]),
      [data-aglaunch-settings-active="1"] [data-aglaunch-nav-container="1"] > :not([${NAV_ATTR}="1"]) button,
      [data-aglaunch-settings-active="1"] [data-aglaunch-nav-container="1"] > :not([${NAV_ATTR}="1"]) [role="tab"],
      [data-aglaunch-settings-active="1"] [${SIDEBAR_ROOT_ATTR}="1"] button:not([${NAV_ATTR}="1"]):not([${NAV_ATTR}="1"] *),
      [data-aglaunch-settings-active="1"] [${SIDEBAR_ROOT_ATTR}="1"] a:not([${NAV_ATTR}="1"]):not([${NAV_ATTR}="1"] *),
      [data-aglaunch-settings-active="1"] [${SIDEBAR_ROOT_ATTR}="1"] [role="tab"]:not([${NAV_ATTR}="1"]):not([${NAV_ATTR}="1"] *),
      [data-aglaunch-settings-active="1"] [${SIDEBAR_ROOT_ATTR}="1"] [role="menuitem"]:not([${NAV_ATTR}="1"]):not([${NAV_ATTR}="1"] *),
      [data-aglaunch-settings-active="1"] [${SIDEBAR_ROOT_ATTR}="1"] [role="option"]:not([${NAV_ATTR}="1"]):not([${NAV_ATTR}="1"] *),
      [data-aglaunch-settings-active="1"] [${SIDEBAR_ROOT_ATTR}="1"] [role="treeitem"]:not([${NAV_ATTR}="1"]):not([${NAV_ATTR}="1"] *),
      [data-aglaunch-settings-active="1"] [${SIDEBAR_ROOT_ATTR}="1"] [role="button"]:not([${NAV_ATTR}="1"]):not([${NAV_ATTR}="1"] *),
      [data-aglaunch-settings-active="1"] [${SIDEBAR_ROOT_ATTR}="1"] [aria-selected="true"]:not([${NAV_ATTR}="1"]):not([${NAV_ATTR}="1"] *),
      [data-aglaunch-settings-active="1"] [${SIDEBAR_ROOT_ATTR}="1"] [aria-current="page"]:not([${NAV_ATTR}="1"]):not([${NAV_ATTR}="1"] *),
      [data-aglaunch-settings-active="1"] [${SIDEBAR_ROOT_ATTR}="1"] [data-state="active"]:not([${NAV_ATTR}="1"]):not([${NAV_ATTR}="1"] *) {
        background-color: transparent !important;
        box-shadow: none !important;
      }

      [${NAV_ATTR}="1"][data-active="1"] {
        background-color: var(--agl-nav-active-bg, rgba(255, 255, 255, 0.1)) !important;
        color: var(--agl-nav-active-fg, inherit) !important;
        font-weight: 500 !important;
      }

      /* Native Antigravity dark & light tokens (overridden dynamically by live native Settings sampling) */
      #${PANE_ID}[data-theme="dark"] {
        --agl-fg: #f3f4f6;
        --agl-muted: rgba(255, 255, 255, 0.56);
        --agl-sec-color: rgba(255, 255, 255, 0.62);
        --agl-group-bg: rgba(255, 255, 255, 0.02);
        --agl-card-bg: transparent;
        --agl-card-hover-bg: rgba(255, 255, 255, 0.04);
        --agl-border: rgba(255, 255, 255, 0.09);
        --agl-divider: rgba(255, 255, 255, 0.075);
        --agl-pill-bg: rgba(255, 255, 255, 0.07);
        --agl-pill-border: var(--agl-border);
        --agl-pill-fg: rgba(255, 255, 255, 0.72);
        --agl-pill-hover-fg: #ffffff;
        --agl-seg-bg: rgba(255, 255, 255, 0.06);
        --agl-seg-border: rgba(255, 255, 255, 0.1);
        --agl-seg-active-bg: rgba(255, 255, 255, 0.14);
        --agl-seg-active-fg: #ffffff;
        --agl-seg-active-border: rgba(255, 255, 255, 0.08);
        --agl-seg-active-shadow: 0 1px 2px rgba(0, 0, 0, 0.25);
        --agl-seg-inactive-fg: rgba(255, 255, 255, 0.65);
        --agl-switch-off: rgba(255, 255, 255, 0.18);
        --agl-switch-on: #3b82f6;
        --agl-accent: #3b82f6;
        --agl-slider-fill: var(--agl-switch-on);
        --agl-slider-track-bg: var(--agl-switch-off);
        --agl-slider-val-color: var(--agl-fg);
        --agl-danger: #f87171;
        --agl-success: #4ade80;
        --agl-scroll-thumb: rgba(255, 255, 255, 0.18);
      }
      #${PANE_ID}[data-theme="light"] {
        --agl-fg: #111827;
        --agl-muted: rgba(15, 23, 42, 0.56);
        --agl-sec-color: rgba(15, 23, 42, 0.62);
        --agl-group-bg: transparent;
        --agl-card-bg: transparent;
        --agl-card-hover-bg: rgba(15, 23, 42, 0.03);
        --agl-border: rgba(15, 23, 42, 0.09);
        --agl-divider: rgba(15, 23, 42, 0.075);
        --agl-pill-bg: rgba(15, 23, 42, 0.06);
        --agl-pill-border: var(--agl-border);
        --agl-pill-fg: rgba(15, 23, 42, 0.72);
        --agl-pill-hover-fg: #0a0a0c;
        --agl-seg-bg: #f2f2f2;
        --agl-seg-border: #e5e5e5;
        --agl-seg-active-bg: #ffffff;
        --agl-seg-active-fg: #0a0a0c;
        --agl-seg-active-border: rgba(0, 0, 0, 0.06);
        --agl-seg-active-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
        --agl-seg-inactive-fg: #3f3f46;
        --agl-switch-off: #d8d8d8;
        --agl-switch-on: #2f75c3;
        --agl-accent: #2f75c3;
        --agl-slider-fill: var(--agl-switch-on);
        --agl-slider-track-bg: var(--agl-switch-off);
        --agl-slider-val-color: var(--agl-fg);
        --agl-danger: #dc2626;
        --agl-success: #16a34a;
        --agl-scroll-thumb: rgba(15, 23, 42, 0.2);
      }

      /* Inner column dynamically matched to native Antigravity Settings margins & width
         (top/bottom padding offsets the physical corner-clearance margin on #PANE_ID so page title stays pixel-aligned) */
      .agl-inner {
        width: auto;
        max-width: var(--agl-inner-max-w, none);
        margin-left: var(--agl-inner-ml, 0px);
        margin-right: var(--agl-inner-mr, 0px);
        padding: max(0px, calc(var(--agl-inner-pt, 28px) - var(--agl-pane-tr-radius, 18px))) max(0px, calc(var(--agl-inner-pr, 32px) - var(--agl-pane-sb-pr-comp, 0px))) max(16px, calc(48px - var(--agl-pane-br-radius, 18px))) var(--agl-inner-pl, 32px);
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        gap: 24px;
      }

      .agl-page-head {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .agl-page-title {
        margin: 0;
        font-size: var(--agl-title-size, 18px);
        font-weight: var(--agl-title-weight, 500);
        line-height: var(--agl-title-lh, 1.35);
        color: var(--agl-fg);
      }
      .agl-page-sub {
        margin: 0;
        font-size: var(--agl-sub-size, 13px);
        font-weight: 400;
        color: var(--agl-muted);
      }

      .agl-notice {
        display: none;
        padding: 8px 12px;
        border-radius: var(--agl-group-radius, 10px);
        font-size: var(--agl-desc-size, 12.5px);
        border: 1px solid var(--agl-border);
        background: var(--agl-group-bg);
        color: var(--agl-fg);
      }
      .agl-notice[data-visible="1"] {
        display: block;
      }
      .agl-notice[data-kind="success"] {
        border-color: rgba(74, 222, 128, 0.32);
        color: var(--agl-success);
      }
      .agl-notice[data-kind="error"] {
        border-color: rgba(248, 113, 113, 0.32);
        color: var(--agl-danger);
      }

      /* Section heading sits cleanly outside above the grouped list */
      .agl-section {
        display: flex;
        flex-direction: column;
        gap: var(--agl-sec-gap, 10px);
      }
      .agl-section-title {
        font-size: var(--agl-sec-size, 13px);
        font-weight: var(--agl-sec-weight, 500);
        line-height: var(--agl-sec-lh, 1.35);
        color: var(--agl-sec-color, var(--agl-muted));
        letter-spacing: var(--agl-sec-ls, 0.01em);
        text-transform: var(--agl-sec-tt, none);
      }

      /* Grouped rows container matching native Antigravity Settings */
      .agl-group {
        border-radius: var(--agl-group-radius, 12px);
        border: 1px solid var(--agl-border);
        background-color: var(--agl-group-bg);
        overflow: hidden;
      }
      .agl-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        padding: var(--agl-row-py, 13px) var(--agl-row-px, 16px);
      }
      .agl-row + .agl-row {
        border-top: 1px solid var(--agl-divider);
      }
      .agl-row[data-hidden="1"] {
        display: none;
      }
      .agl-row-left {
        display: flex;
        align-items: center;
        gap: 12px;
        min-width: 0;
        flex: 1;
      }
      .agl-row-text {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }
      .agl-label {
        font-size: var(--agl-label-size, 13px);
        font-weight: var(--agl-label-weight, 400);
        color: var(--agl-fg);
        line-height: var(--agl-label-lh, 1.4);
      }
      .agl-sub {
        font-size: var(--agl-desc-size, 12px);
        font-weight: var(--agl-desc-weight, 400);
        color: var(--agl-muted);
        line-height: var(--agl-desc-lh, 1.4);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .agl-sub.error {
        color: var(--agl-danger);
        white-space: normal;
      }
      .agl-row-right {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-shrink: 0;
      }

      /* Native pill button (hover keeps background unchanged and darkens text only) */
      .agl-pill-btn {
        height: var(--agl-pill-h, 30px);
        padding: 0 var(--agl-pill-px, 14px);
        border-radius: var(--agl-pill-radius, 999px);
        border: 1px solid var(--agl-pill-border, var(--agl-border));
        background-color: var(--agl-pill-bg);
        color: var(--agl-pill-fg);
        opacity: var(--agl-pill-opacity, 1);
        font-family: inherit;
        font-size: var(--agl-pill-size, 12.5px);
        font-weight: var(--agl-pill-weight, 500);
        cursor: pointer;
        white-space: nowrap;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        transition: color 0.14s ease, opacity 0.14s ease;
      }
      .agl-pill-btn:hover:not(:disabled) {
        color: var(--agl-pill-hover-fg, var(--agl-fg));
        opacity: 1;
      }
      .agl-pill-btn:disabled {
        opacity: 0.4;
        cursor: not-allowed;
      }

      /* Native inline pill segmented control (dynamically matched to native Settings segmented options) */
      .agl-seg {
        display: inline-flex;
        align-items: center;
        gap: var(--agl-seg-gap, 2px);
        padding: var(--agl-seg-pad-y, var(--agl-seg-pad-x, 2px)) var(--agl-seg-pad-x, 2px);
        border-radius: var(--agl-seg-radius, 999px);
        background-color: var(--agl-seg-bg);
        border: 1px solid var(--agl-seg-border, var(--agl-border));
        box-sizing: border-box;
      }
      .agl-seg button {
        border: 1px solid transparent;
        border-radius: var(--agl-seg-btn-radius, 999px);
        background: transparent;
        color: var(--agl-seg-inactive-fg, var(--agl-muted));
        opacity: var(--agl-seg-inactive-opacity, 1);
        font-family: inherit;
        font-size: var(--agl-seg-btn-size, 12px);
        font-weight: var(--agl-seg-inactive-weight, var(--agl-seg-btn-weight, 400));
        height: var(--agl-seg-btn-h, 26px);
        padding: 0 var(--agl-seg-btn-px, 11px);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        cursor: pointer;
        white-space: nowrap;
        transition: background 0.14s ease, color 0.14s ease, opacity 0.14s ease, border-color 0.14s ease;
      }
      .agl-seg button:hover {
        color: var(--agl-fg);
        opacity: 1;
      }
      .agl-seg button[data-active="1"] {
        background-color: var(--agl-seg-active-bg);
        border-color: var(--agl-seg-active-border, transparent);
        color: var(--agl-seg-active-fg, var(--agl-fg));
        font-weight: var(--agl-seg-active-weight, var(--agl-seg-btn-weight, 500));
        opacity: 1;
        box-shadow: var(--agl-seg-active-shadow, 0 1px 2px rgba(0, 0, 0, 0.08));
      }

      /* Native switch (pixel-matched to Antigravity Settings 44x24 switch + live sampling) */
      .agl-switch {
        position: relative;
        width: var(--agl-sw-w, 44px);
        height: var(--agl-sw-h, 24px);
        border-radius: var(--agl-sw-radius, 999px);
        border: none;
        background-color: var(--agl-switch-off);
        cursor: pointer;
        transition: background-color 0.16s ease;
        flex-shrink: 0;
        padding: 0;
        box-sizing: border-box;
      }
      .agl-switch[aria-checked="true"] {
        background-color: var(--agl-switch-on);
      }
      .agl-switch::after {
        content: "";
        position: absolute;
        top: var(--agl-sw-pad, 4px);
        left: var(--agl-sw-pad, 4px);
        width: var(--agl-sw-thumb, 16px);
        height: var(--agl-sw-thumb, 16px);
        border-radius: 50%;
        background-color: var(--agl-sw-thumb-bg, #ffffff);
        box-shadow: var(--agl-sw-thumb-shadow, 0 1px 3px rgba(0, 0, 0, 0.14), 0 0 0 0.5px rgba(0, 0, 0, 0.05));
        transition: transform 0.16s ease;
      }
      .agl-switch[aria-checked="true"]::after {
        transform: translateX(var(--agl-sw-travel, 20px));
      }
      .agl-switch:disabled {
        opacity: 0.4;
        cursor: not-allowed;
      }

      /* Compact thumbnail inside the Background Image row */
      .agl-thumb {
        width: 52px;
        height: 34px;
        border-radius: 7px;
        border: 1px solid var(--agl-border);
        background: var(--agl-card-bg, var(--agl-group-bg));
        overflow: hidden;
        flex-shrink: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 11px;
        color: var(--agl-muted);
        cursor: pointer;
      }
      .agl-thumb img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }
      .agl-media-badge {
        width: 52px;
        height: 34px;
        border-radius: 7px;
        border: 1px solid var(--agl-border);
        background: var(--agl-card-bg, var(--agl-group-bg));
        flex-shrink: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 1px;
        font-size: 10.5px;
        font-weight: 500;
        color: var(--agl-muted);
        cursor: pointer;
        transition: border-color 0.14s ease, color 0.14s ease, background 0.14s ease;
      }
      .agl-media-badge[data-active="1"] {
        border-color: color-mix(in srgb, var(--agl-accent) 45%, var(--agl-border));
        background: color-mix(in srgb, var(--agl-accent) 10%, var(--agl-card-bg, transparent));
        color: var(--agl-fg);
      }
      .agl-media-badge svg {
        width: 14px;
        height: 14px;
        display: block;
      }

      /* Inline slider control pixel-matched to native Antigravity Settings slider */
      .agl-slider-wrap {
        display: flex;
        align-items: center;
        gap: var(--agl-slider-gap, 12px);
      }
      .agl-slider {
        -webkit-appearance: none;
        appearance: none;
        width: var(--agl-slider-w, 120px);
        height: 20px;
        background: transparent;
        cursor: pointer;
        margin: 0;
        padding: 0;
        border: none;
        outline: none;
        --agl-slider-ratio: 0;
      }
      .agl-slider::-webkit-slider-runnable-track {
        height: var(--agl-slider-track-h, 6px);
        border-radius: 999px;
        border: none;
        background: linear-gradient(
          to right,
          var(--agl-slider-fill, var(--agl-switch-on, #2f75c3)) 0%,
          var(--agl-slider-fill, var(--agl-switch-on, #2f75c3)) calc(var(--agl-slider-thumb, 12px) / 2 + (100% - var(--agl-slider-thumb, 12px)) * var(--agl-slider-ratio, 0)),
          var(--agl-slider-track-bg, var(--agl-switch-off, #d8d8d8)) calc(var(--agl-slider-thumb, 12px) / 2 + (100% - var(--agl-slider-thumb, 12px)) * var(--agl-slider-ratio, 0)),
          var(--agl-slider-track-bg, var(--agl-switch-off, #d8d8d8)) 100%
        );
      }
      .agl-slider::-webkit-slider-thumb {
        -webkit-appearance: none;
        appearance: none;
        width: var(--agl-slider-thumb, 12px);
        height: var(--agl-slider-thumb, 12px);
        border-radius: 50%;
        border: none;
        background: var(--agl-slider-fill, var(--agl-switch-on, #2f75c3));
        box-shadow: none;
        margin-top: calc((var(--agl-slider-track-h, 6px) - var(--agl-slider-thumb, 12px)) / 2);
        transition: transform 0.12s ease;
      }
      .agl-slider:active::-webkit-slider-thumb {
        transform: scale(1.08);
      }
      .agl-slider:focus-visible::-webkit-slider-thumb {
        box-shadow: 0 0 0 3px color-mix(in srgb, var(--agl-slider-fill, var(--agl-switch-on, #2f75c3)) 28%, transparent);
      }
      .agl-slider-val {
        min-width: 34px;
        text-align: right;
        font-family: var(--agl-slider-val-font, inherit);
        font-size: var(--agl-slider-val-size, var(--agl-label-size, 13px));
        font-weight: var(--agl-slider-val-weight, 400);
        color: var(--agl-slider-val-color, var(--agl-fg));
        font-variant-numeric: var(--agl-slider-val-fvn, normal);
        line-height: 1.2;
      }

      /* Preset Theme Cards Grid */
      .agl-theme-grid-wrap {
        padding: var(--agl-row-py, 14px) var(--agl-row-px, 16px);
      }
      .agl-theme-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 10px;
      }
      .agl-theme-card {
        display: flex;
        flex-direction: column;
        gap: 7px;
        padding: 8px;
        border-radius: 10px;
        border: 1px solid var(--agl-border);
        background: var(--agl-card-bg, var(--agl-group-bg));
        color: var(--agl-fg);
        font-family: inherit;
        cursor: pointer;
        text-align: left;
        transition: border-color 0.16s ease, background-color 0.14s ease, box-shadow 0.16s ease;
      }
      .agl-theme-card:hover {
        border-color: color-mix(in srgb, var(--agl-accent) 65%, var(--agl-border));
        background: var(--agl-card-hover-bg, var(--agl-card-bg));
      }
      .agl-theme-card[data-active="1"] {
        border-color: var(--agl-accent);
        box-shadow: 0 0 0 1.5px color-mix(in srgb, var(--agl-accent) 32%, transparent);
      }
      .agl-theme-swatch {
        position: relative;
        height: 46px;
        border-radius: 6px;
        overflow: hidden;
        border: 1px solid rgba(127, 127, 127, 0.22);
        display: flex;
      }
      .agl-theme-swatch-side {
        width: 28%;
        height: 100%;
        border-right: 1px solid rgba(127, 127, 127, 0.2);
        display: flex;
        flex-direction: column;
        gap: 3px;
        padding: 6px 5px;
      }
      .agl-theme-swatch-bar {
        height: 4px;
        border-radius: 2px;
        width: 100%;
        opacity: 0.85;
      }
      .agl-theme-swatch-main {
        flex: 1;
        position: relative;
        display: flex;
        flex-direction: column;
        justify-content: flex-end;
        align-items: center;
        padding: 6px;
        gap: 4px;
      }
      .agl-theme-swatch-pill {
        width: 72%;
        height: 9px;
        border-radius: 4px;
        opacity: 0.9;
      }
      .agl-theme-swatch-dots {
        position: absolute;
        top: 6px;
        right: 6px;
        display: flex;
        gap: 3px;
      }
      .agl-theme-swatch-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
      }
      .agl-theme-meta {
        display: flex;
        flex-direction: column;
        gap: 1px;
        min-width: 0;
      }
      .agl-theme-name {
        font-size: var(--agl-label-size, 12.5px);
        font-weight: var(--agl-label-weight, 500);
        color: var(--agl-fg);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .agl-theme-tag {
        font-size: var(--agl-desc-size, 11px);
        font-weight: var(--agl-desc-weight, 400);
        color: var(--agl-muted);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  // --- Settings Dialog Discovery & Native Sidebar Injection ---
  function getBoundedRootText(root, maxChars) {
    if (!root) return '';
    let out = '';
    try {
      const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let n;
      while (out.length < maxChars && (n = w.nextNode())) {
        const v = n.nodeValue;
        if (v && v.trim()) out += v.trim() + ' ';
      }
    } catch (_) {}
    return out.slice(0, maxChars);
  }

  function findSettingsContextInRoot(root) {
    if (!root) return null;
    const rect = root.getBoundingClientRect();
    if (rect.width < 460 || rect.height < 300) return null;

    // Bounded text prefix scan (never serialize an entire multi-MB chat <main> tree via root.textContent).
    const text = getBoundedRootText(root, 1800);
    const looksLikeSettings = (text.includes('设置') || text.includes('Settings')) &&
      (text.includes('浏览器') || text.includes('Browser')) &&
      (text.includes('外观') || text.includes('Appearance') || text.includes('常规') || text.includes('General'));
    if (!looksLikeSettings) return null;

    const candidates = root.querySelectorAll('button, [role="tab"], [role="menuitem"], a, li, div[tabindex]');
    for (let j = 0; j < candidates.length; j++) {
      const el = candidates[j];
      if (el.closest('[data-aglaunch-ui]')) continue;
      const label = normalizeLabelText(el.textContent);
      if (!isBrowserTabLabel(label)) continue;

      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) continue;
      if (r.left - rect.left > rect.width * 0.45 || r.width > rect.width * 0.48) continue;

      let navItem = el;
      let navContainer = el.parentElement;
      for (let depth = 0; depth < 2 && navContainer && navContainer !== root; depth++) {
        if (navContainer.tagName === 'LI' || navContainer.children.length === 1) {
          navItem = navContainer;
          navContainer = navContainer.parentElement;
        } else {
          break;
        }
      }
      if (!navContainer || navContainer === root) continue;

      let siblingTabs = 0;
      let inactiveSibling = null;
      let activeBg = '';
      let activeColor = '';
      const children = navContainer.children;
      for (let k = 0; k < children.length; k++) {
        const ch = children[k];
        if (ch.hasAttribute(NAV_ATTR)) continue;
        const t = normalizeLabelText(ch.textContent);
        if (isKnownSettingsTabLabel(t)) {
          siblingTabs++;
          const targetBtn = ch.matches('button, [role="tab"], a') ? ch : (ch.querySelector('button, [role="tab"], a') || ch);
          const cs = getComputedStyle(targetBtn);
          const isSelected = targetBtn.getAttribute('aria-selected') === 'true' ||
            targetBtn.getAttribute('aria-current') === 'page' ||
            targetBtn.getAttribute('data-state') === 'active' ||
            (cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent');
          if (isSelected) {
            if (cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent') {
              activeBg = cs.backgroundColor;
            }
            activeColor = cs.color || '';
          } else if (!inactiveSibling) {
            inactiveSibling = ch;
          }
        }
      }

      if (siblingTabs < 2) continue;

      const layout = findSidebarAndContentHost(root, navContainer, rect);
      if (!layout || !layout.contentHost) continue;

      return {
        dialog: root,
        sidebarRoot: layout.sidebarRoot || navContainer,
        navContainer,
        browserNavItem: navItem,
        templateSibling: inactiveSibling || navItem,
        contentHost: layout.contentHost,
        activeBg,
        activeColor
      };
    }
    return null;
  }

  function findSettingsContext() {
    const dialogs = document.querySelectorAll('[role="dialog"], [aria-modal="true"], dialog');
    for (let i = 0; i < dialogs.length; i++) {
      const dlg = dialogs[i];
      if (dlg.closest('[data-aglaunch-ui]')) continue;
      const found = findSettingsContextInRoot(dlg);
      if (found) return found;
    }
    const mainEl = document.querySelector('main, [role="main"]');
    if (mainEl && !mainEl.closest('[data-aglaunch-ui]')) {
      return findSettingsContextInRoot(mainEl);
    }
    return null;
  }

  function findSidebarAndContentHost(dlg, navContainer, dlgRect) {
    const navRect = navContainer.getBoundingClientRect();
    let cur = navContainer;
    while (cur && cur !== dlg) {
      const parent = cur.parentElement;
      if (!parent) break;
      const siblings = parent.children;
      let best = null;
      let bestArea = 0;
      for (let i = 0; i < siblings.length; i++) {
        const sib = siblings[i];
        if (sib === cur || sib.contains(navContainer)) continue;
        const r = sib.getBoundingClientRect();
        if (r.left >= navRect.right - 12 && r.width >= Math.max(260, dlgRect.width * 0.42) && r.height >= 200) {
          const area = r.width * r.height;
          if (area > bestArea) {
            bestArea = area;
            best = sib;
          }
        }
      }
      if (best) return { sidebarRoot: cur, contentHost: best };
      cur = parent;
    }
    return null;
  }

  function preserveNativeCloseButton(contentHost) {
    if (!contentHost) return;
    const children = contentHost.children;
    const toKeep = [];
    for (let i = 0; i < children.length; i++) {
      const ch = children[i];
      if (ch.id === PANE_ID || ch.getAttribute('data-aglaunch-keep') === '1') continue;
      const aria = (ch.getAttribute('aria-label') || '').toLowerCase();
      const isDirectCloseBtn = ch.tagName === 'BUTTON' &&
        (aria.includes('close') || aria.includes('关闭') || (!ch.textContent.trim() && ch.querySelector('svg')));
      if (isDirectCloseBtn) {
        toKeep.push(ch);
        continue;
      }
      const rect = ch.getBoundingClientRect();
      if (rect.width > 0 && rect.width <= 64 && rect.height > 0 && rect.height <= 64 && ch.querySelector('button svg')) {
        toKeep.push(ch);
      }
    }
    for (let i = 0; i < toKeep.length; i++) {
      toKeep[i].setAttribute('data-aglaunch-keep', '1');
    }
  }

  let paneHeightRaf = 0;

  function scheduleSyncPaneMaxHeight() {
    if (paneHeightRaf) return;
    paneHeightRaf = requestAnimationFrame(() => {
      paneHeightRaf = 0;
      syncPaneMaxHeight();
    });
  }

  function syncPaneMaxHeight() {
    if (!activePane || !activePane.isConnected) return;
    let maxTr = 0;
    let maxBr = 0;
    try {
      const inspectNode = (el) => {
        if (!el || !el.isConnected) return;
        const cs = getComputedStyle(el);
        const tr = parseFloat(cs.borderTopRightRadius || '0');
        const br = parseFloat(cs.borderBottomRightRadius || '0');
        if (Number.isFinite(tr) && tr > maxTr && tr <= 32) maxTr = tr;
        if (Number.isFinite(br) && br > maxBr && br <= 32) maxBr = br;
      };
      let cur = activeContentHost;
      for (let d = 0; d < 6 && cur && cur !== document.body; d++) {
        inspectNode(cur);
        if (cur === activeDialog) break;
        cur = cur.parentElement;
      }
      inspectNode(activeDialog);
      if (activeDialog && activeDialog.firstElementChild) {
        inspectNode(activeDialog.firstElementChild);
      }
    } catch (_) {}
    const radii = computePaneCornerRadii({
      borderTopRightRadius: maxTr >= 6 ? maxTr : NaN,
      borderBottomRightRadius: maxBr >= 6 ? maxBr : NaN
    });
    const trPx = parseInt(radii.topRight, 10) || 18;
    const brPx = parseInt(radii.bottomRight, 10) || 18;

    // Complete all layout geometry reads BEFORE applying style writes (eliminates read-after-write reflow).
    const hostClientH = activeContentHost && activeContentHost.isConnected
      ? activeContentHost.clientHeight
      : 0;
    const hostClientW = activeContentHost && activeContentHost.isConnected
      ? activeContentHost.clientWidth
      : 0;
    let hostPadX = 0;
    let hostPadY = 0;
    if (activeContentHost && activeContentHost.isConnected) {
      try {
        const hCs = getComputedStyle(activeContentHost);
        hostPadX = (parsePxNumber(hCs.paddingLeft) || 0) + (parsePxNumber(hCs.paddingRight) || 0);
        hostPadY = (parsePxNumber(hCs.paddingTop) || 0) + (parsePxNumber(hCs.paddingBottom) || 0);
      } catch (_) {}
    }
    const hostRect = activeContentHost && activeContentHost.isConnected
      ? activeContentHost.getBoundingClientRect()
      : null;
    const dlgRect = activeDialog && activeDialog.isConnected
      ? activeDialog.getBoundingClientRect()
      : null;
    const paneClientW = activePane.clientWidth || 0;
    const paneOffsetW = activePane.offsetWidth || 0;
    const hostInnerW = hostClientW > 0 ? Math.max(0, hostClientW - hostPadX) : 0;
    const hostInnerH = hostClientH > 0 ? Math.max(0, hostClientH - hostPadY) : 0;
    const rightGutter = hostInnerW > 0 && paneClientW > 0
      ? Math.max(0, Math.round(hostInnerW - paneClientW))
      : (paneOffsetW > paneClientW ? Math.round(paneOffsetW - paneClientW) : 0);
    const h = hostInnerH > 120
      ? hostInnerH
      : ((hostRect && hostRect.height > 120)
        ? Math.max(120, hostRect.height - hostPadY)
        : (dlgRect && dlgRect.height > 120 ? dlgRect.height : window.innerHeight * 0.85));

    // Compensate for the right-side inset (3px margin + 6px scrollbar) so centered, left-aligned,
    // & fluid columns match native Settings tabs to the exact pixel across resolutions and DPI zoom levels.
    const { centerComp, prComp } = computePaneWidthCompensation(paneClientW, rightGutter, sampledNativeLayout);

    activePane.style.setProperty('--agl-pane-tr-radius', radii.topRight);
    activePane.style.setProperty('--agl-pane-br-radius', radii.bottomRight);
    activePane.style.setProperty('--agl-pane-center-comp', centerComp + 'px');
    activePane.style.setProperty('--agl-pane-sb-pr-comp', prComp + 'px');
    if (activeContentHost && activeContentHost.isConnected) {
      activeContentHost.style.setProperty('--agl-pane-tr-radius', radii.topRight);
      activeContentHost.style.setProperty('--agl-pane-br-radius', radii.bottomRight);
    }
    if (h > 120) {
      activePane.style.maxHeight = Math.max(120, Math.floor(h - trPx - brPx)) + 'px';
    }
  }

  function createRocketSvg(templateSvg) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    if (templateSvg) {
      const cls = templateSvg.getAttribute('class');
      if (cls) svg.setAttribute('class', cls);
      const w = templateSvg.getAttribute('width');
      const h = templateSvg.getAttribute('height');
      if (w) svg.setAttribute('width', w);
      if (h) svg.setAttribute('height', h);
    } else {
      svg.setAttribute('width', '16');
      svg.setAttribute('height', '16');
    }
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');

    const paths = [
      'M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z',
      'M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z',
      'M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0',
      'M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5'
    ];
    for (let i = 0; i < paths.length; i++) {
      const p = document.createElementNS(ns, 'path');
      p.setAttribute('d', paths[i]);
      svg.appendChild(p);
    }
    return svg;
  }

  function buildNavItemFromTemplate(templateItem, activeBg, activeColor) {
    const clone = templateItem.cloneNode(true);
    clone.setAttribute(NAV_ATTR, '1');
    clone.setAttribute('data-aglaunch-ui', 'settings-nav-item');
    clone.setAttribute('data-aglaunch-skip', '1');
    clone.removeAttribute('id');
    clone.removeAttribute('aria-current');
    if (clone.getAttribute('aria-selected') === 'true') {
      clone.setAttribute('aria-selected', 'false');
    }
    if (clone.getAttribute('data-state') === 'active') {
      clone.setAttribute('data-state', 'inactive');
    }

    if (activeBg) clone.style.setProperty('--agl-nav-active-bg', activeBg);
    if (activeColor) clone.style.setProperty('--agl-nav-active-fg', activeColor);

    const oldSvg = clone.querySelector('svg');
    if (oldSvg && oldSvg.parentNode) {
      oldSvg.parentNode.replaceChild(createRocketSvg(oldSvg), oldSvg);
    }

    const s = getStrings(state.i18n.enabled);
    let labelNode = null;
    const tw = document.createTreeWalker(clone, NodeFilter.SHOW_TEXT);
    let tn;
    while ((tn = tw.nextNode())) {
      if (tn.nodeValue && tn.nodeValue.trim()) {
        tn.nodeValue = s.navLabel;
        labelNode = tn;
        break;
      }
    }
    if (!labelNode) {
      const span = document.createElement('span');
      span.textContent = s.navLabel;
      clone.appendChild(span);
      labelNode = span.firstChild;
    }
    clone.__labelNode = labelNode;

    clone.addEventListener('click', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      activateLauncherTab();
    });

    return clone;
  }

  // --- Native-Style Grouped Row Helpers ---
  function formatPercent(val) {
    return Math.round(val * 100) + '%';
  }

  function createRow(withSub) {
    const row = document.createElement('div');
    row.className = 'agl-row';
    const left = document.createElement('div');
    left.className = 'agl-row-left';
    const textWrap = document.createElement('div');
    textWrap.className = 'agl-row-text';
    const label = document.createElement('div');
    label.className = 'agl-label';
    textWrap.appendChild(label);
    let sub = null;
    if (withSub) {
      sub = document.createElement('div');
      sub.className = 'agl-sub';
      textWrap.appendChild(sub);
    }
    left.appendChild(textWrap);
    const right = document.createElement('div');
    right.className = 'agl-row-right';
    row.appendChild(left);
    row.appendChild(right);
    return { row, left, textWrap, label, sub, right };
  }

  function createSwitch(onClick) {
    const sw = document.createElement('button');
    sw.type = 'button';
    sw.className = 'agl-switch';
    sw.setAttribute('role', 'switch');
    sw.setAttribute('aria-checked', 'false');
    sw.addEventListener('click', onClick);
    return sw;
  }

  function createPillBtn(onClick) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'agl-pill-btn';
    btn.addEventListener('click', onClick);
    return btn;
  }

  function createSeg(options, onSelect) {
    const wrap = document.createElement('div');
    wrap.className = 'agl-seg';
    const buttons = {};
    options.forEach((opt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.val = opt.value;
      btn.addEventListener('click', () => onSelect(opt.value));
      wrap.appendChild(btn);
      buttons[opt.value] = btn;
    });
    return { wrap, buttons };
  }

  function setSliderVisualRatio(input, value) {
    if (!input || !input.style) return;
    const ratio = String(computeSliderRatio(value, input.min, input.max));
    if (input.__lastSliderRatio !== ratio) {
      input.__lastSliderRatio = ratio;
      input.style.setProperty('--agl-slider-ratio', ratio);
    }
  }

  function createSliderRow(min, max, step, formatter, onInput) {
    const { row, label, right } = createRow(false);
    const wrap = document.createElement('div');
    wrap.className = 'agl-slider-wrap';
    const input = document.createElement('input');
    input.type = 'range';
    input.className = 'agl-slider';
    input.min = String(min);
    input.max = String(max);
    input.step = String(step);
    const valSpan = document.createElement('span');
    valSpan.className = 'agl-slider-val';
    input.addEventListener('input', () => {
      const next = Number(input.value);
      setSliderVisualRatio(input, next);
      valSpan.textContent = formatter(next);
      onInput(next);
    });
    wrap.appendChild(input);
    wrap.appendChild(valSpan);
    right.appendChild(wrap);
    return { row, label, input, valSpan, formatter };
  }

  let splashPatchTimer = null;
  let pendingSplashPatch = null;

  function formatMediaSize(bytes) {
    const n = Number(bytes);
    if (!Number.isFinite(n) || n <= 0) return '';
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
    return (n / (1024 * 1024)).toFixed(1) + ' MB';
  }

  let suppressSkinSubSync = false;

  function updateSplashPatch(patch, debounce) {
    state.splash = Object.assign({}, state.splash, patch);
    if (debounce) {
      pendingSplashPatch = Object.assign(pendingSplashPatch || {}, patch);
      if (splashPatchTimer) clearTimeout(splashPatchTimer);
      splashPatchTimer = setTimeout(() => {
        splashPatchTimer = null;
        const toSend = pendingSplashPatch;
        pendingSplashPatch = null;
        if (toSend) {
          sendLauncherMsg({ type: 'splash:update-config', patch: toSend });
          syncSettingsPaneUI();
        }
      }, 180);
      if (patch && patch.minDuration !== undefined && activePane && activePane.__refs) {
        const s = getStrings(state.i18n.enabled);
        const sm = state.meta.splashMeta || {};
        if (state.splash.enabled && state.splash.mediaPath && sm.valid) {
          const nextSub = s.splashStatusActive(state.splash.endMode, state.splash.minDuration, state.splash.muted, sm.mediaKind || 'video');
          if (activePane.__refs.splashEnableRow.sub.textContent !== nextSub) {
            activePane.__refs.splashEnableRow.sub.textContent = nextSub;
          }
        }
      }
      return;
    }
    if (splashPatchTimer) {
      clearTimeout(splashPatchTimer);
      splashPatchTimer = null;
    }
    const merged = Object.assign(pendingSplashPatch || {}, patch);
    pendingSplashPatch = null;
    sendLauncherMsg({ type: 'splash:update-config', patch: merged });
    syncSettingsPaneUI();
  }

  function updateSkinPatch(patch, debounce) {
    state.skin = Object.assign({}, state.skin, patch);
    if (window.__AGL_SKIN__ && typeof window.__AGL_SKIN__.updateConfig === 'function') {
      // During 60Hz debounced slider drags, createSliderRow already updated the slider readout & track ratio.
      suppressSkinSubSync = Boolean(debounce);
      try {
        window.__AGL_SKIN__.updateConfig(patch, { debounce: Boolean(debounce) });
      } finally {
        suppressSkinSubSync = false;
      }
    } else {
      sendLauncherMsg({ type: 'skin:update-config', patch });
      if (!debounce) syncSettingsPaneUI();
    }
  }

  function updateThemePatch(patch) {
    const prevPreset = state.theme.preset || 'none';
    state.theme = Object.assign({}, state.theme, patch);
    if (window.__AGL_THEME__ && typeof window.__AGL_THEME__.updateConfig === 'function') {
      window.__AGL_THEME__.updateConfig(patch);
    } else {
      sendLauncherMsg({ type: 'theme:update-config', patch });
      syncSettingsPaneUI();
    }
    if (patch && Object.prototype.hasOwnProperty.call(patch, 'preset') && patch.preset !== prevPreset) {
      const nextPreset = state.theme.preset || 'none';
      const targetPolarity = resolvePresetPolarity(nextPreset);
      syncNativeAppearanceSetting(targetPolarity || 'restore');
    }
  }

  function resolvePresetPolarity(presetId) {
    if (!presetId || presetId === 'none') return '';
    const list = getThemePresetsList();
    for (let i = 0; i < list.length; i++) {
      if (list[i].id === presetId) {
        if (list[i].polarity) return list[i].polarity;
      }
    }
    if (presetId === 'aurora' || presetId === 'cyber') return 'dark';
    if (presetId === 'washi' || presetId === 'botanical' || presetId === 'pixel') return 'light';
    return '';
  }

  function isElementSelectedOption(el) {
    if (!el) return false;
    if (el.getAttribute('aria-checked') === 'true' ||
        el.getAttribute('aria-selected') === 'true' ||
        el.getAttribute('aria-pressed') === 'true' ||
        el.getAttribute('data-active') === '1' ||
        el.getAttribute('data-active') === 'true' ||
        el.getAttribute('data-state') === 'checked' ||
        el.getAttribute('data-state') === 'on' ||
        el.getAttribute('data-state') === 'active') {
      return true;
    }
    const input = el.tagName === 'INPUT' ? el : (el.querySelector && el.querySelector('input[type="radio"]'));
    if (input && input.checked) return true;
    try {
      const bg = getComputedStyle(el).backgroundColor;
      if (bg && bg !== 'transparent' && bg !== 'rgba(0, 0, 0, 0)') {
        return true;
      }
    } catch (_) {}
    return false;
  }

  // Matches Antigravity's native "外观 -> 主题" row with 3 icon-only segmented buttons: [Monitor/System, Sun/Light, Moon/Dark].
  function findThemeRowIconButtons(container) {
    if (!container) return null;
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
    let tn;
    while ((tn = walker.nextNode())) {
      if (!tn.nodeValue || !isThemeRowLabel(tn.nodeValue)) continue;
      const parentEl = tn.parentElement;
      if (!parentEl || (parentEl.closest && parentEl.closest('[data-aglaunch-ui]'))) continue;

      // Walk up from the "主题 / Theme" label to find the row containing the 3 segmented icon buttons.
      let row = parentEl;
      for (let depth = 0; depth < 5 && row && row !== container; depth++) {
        const rawBtns = row.querySelectorAll('button, [role="radio"], [role="button"], [role="tab"]');
        const btns = [];
        for (let i = 0; i < rawBtns.length; i++) {
          const b = rawBtns[i];
          if (b.closest && b.closest('[data-aglaunch-ui]')) continue;
          btns.push(b);
        }
        if (btns.length === 3) {
          const map = {};
          for (let i = 0; i < btns.length; i++) {
            const b = btns[i];
            const svg = b.querySelector('svg');
            const svgClass = svg
              ? (typeof svg.className === 'string' ? svg.className : (svg.className && svg.className.baseVal) || '')
              : '';
            const pol = matchAppearanceIconButtonPolarity({
              text: b.textContent,
              ariaLabel: b.getAttribute('aria-label') || '',
              title: b.getAttribute('title') || '',
              value: b.getAttribute('data-value') || b.getAttribute('value') || '',
              svgClass
            });
            if (pol && !map[pol]) map[pol] = b;
          }
          // Guaranteed Antigravity visual order in "主题" row: [0]=System(Monitor), [1]=Light(Sun), [2]=Dark(Moon)
          if (!map.system && !map.light && !map.dark) {
            map.system = btns[0];
            map.light = btns[1];
            map.dark = btns[2];
          } else {
            const used = new Set(Object.values(map));
            const remaining = btns.filter((b) => !used.has(b));
            if (!map.system && remaining.length) map.system = remaining.shift();
            if (!map.light && remaining.length) map.light = remaining.shift();
            if (!map.dark && remaining.length) map.dark = remaining.shift();
          }
          if (map.light && map.dark) return map;
        }
        row = row.parentElement;
      }
    }
    return null;
  }

  function findInlineAppearanceOptions(container) {
    if (!container) return null;
    const candidates = container.querySelectorAll('button, [role="radio"], [role="option"], [role="tab"], [role="button"], label');
    const byParent = new Map();
    const byGrandParent = new Map();
    for (let i = 0; i < candidates.length; i++) {
      const el = candidates[i];
      if (el.closest && el.closest('[data-aglaunch-ui]')) continue;
      const pol = matchAppearanceOptionPolarity(el.textContent);
      if (!pol) continue;
      const p1 = el.parentElement;
      const p2 = p1 && p1.parentElement;
      if (p1) {
        let e1 = byParent.get(p1);
        if (!e1) { e1 = {}; byParent.set(p1, e1); }
        if (!e1[pol]) e1[pol] = el;
      }
      if (p2) {
        let e2 = byGrandParent.get(p2);
        if (!e2) { e2 = {}; byGrandParent.set(p2, e2); }
        if (!e2[pol]) e2[pol] = el;
      }
    }
    for (const entry of byParent.values()) {
      if (entry.light && entry.dark) return entry;
    }
    for (const entry of byGrandParent.values()) {
      if (entry.light && entry.dark) return entry;
    }
    return null;
  }

  function findAppearanceSelect(container) {
    if (!container) return null;
    const selects = container.querySelectorAll('select');
    for (let i = 0; i < selects.length; i++) {
      const sel = selects[i];
      if (sel.closest && sel.closest('[data-aglaunch-ui]')) continue;
      const map = {};
      for (let j = 0; j < sel.options.length; j++) {
        const opt = sel.options[j];
        const pol = matchAppearanceOptionPolarity(opt.textContent) || matchAppearanceOptionPolarity(opt.value);
        if (pol && !map[pol]) map[pol] = opt.value;
      }
      if (map.light && map.dark) return { select: sel, map };
    }
    return null;
  }

  function findAppearanceCombobox(container) {
    if (!container) return null;
    const triggers = container.querySelectorAll('button[role="combobox"], button[aria-haspopup], [role="combobox"], button');
    for (let i = 0; i < triggers.length; i++) {
      const btn = triggers[i];
      if (btn.closest && btn.closest('[data-aglaunch-ui]')) continue;
      const pol = matchAppearanceOptionPolarity(btn.textContent);
      if (!pol) continue;
      const hasPopup = btn.getAttribute('role') === 'combobox' ||
        btn.hasAttribute('aria-haspopup') ||
        btn.hasAttribute('aria-expanded');
      if (hasPopup) return { trigger: btn, currentPolarity: pol };
    }
    return null;
  }

  function setReactSelectValue(selectEl, value) {
    const desc = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, 'value');
    if (desc && typeof desc.set === 'function') {
      desc.set.call(selectEl, value);
    } else {
      selectEl.value = value;
    }
    selectEl.dispatchEvent(new Event('input', { bubbles: true }));
    selectEl.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function triggerNativeClick(el) {
    if (!el) return;
    try {
      el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
      el.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
      el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true }));
      el.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true }));
    } catch (_) {}
    el.click();
  }

  function tryApplyAppearanceInHost(desiredPolarity) {
    if (!activeContentHost || !activeContentHost.isConnected) return false;

    // 0. Native Antigravity "主题" row with 3 icon-only buttons: [System/Monitor, Light/Sun, Dark/Moon]
    const themeIconBtns = findThemeRowIconButtons(activeContentHost);
    if (themeIconBtns) {
      if (savedNativeAppearance === null && desiredPolarity !== 'restore') {
        if (isElementSelectedOption(themeIconBtns.system)) savedNativeAppearance = 'system';
        else if (isElementSelectedOption(themeIconBtns.light)) savedNativeAppearance = 'light';
        else if (isElementSelectedOption(themeIconBtns.dark)) savedNativeAppearance = 'dark';
      }
      const targetKey = desiredPolarity === 'restore' ? (savedNativeAppearance || 'system') : desiredPolarity;
      const targetEl = themeIconBtns[targetKey];
      if (targetEl) {
        targetEl.click();
        if (desiredPolarity === 'restore') savedNativeAppearance = null;
        return true;
      }
    }

    // 1. Inline segmented buttons / radio buttons / visual theme cards (Light | Dark | System)
    const inlineOpts = findInlineAppearanceOptions(activeContentHost);
    if (inlineOpts) {
      if (savedNativeAppearance === null && desiredPolarity !== 'restore') {
        if (isElementSelectedOption(inlineOpts.system)) savedNativeAppearance = 'system';
        else if (isElementSelectedOption(inlineOpts.light)) savedNativeAppearance = 'light';
        else if (isElementSelectedOption(inlineOpts.dark)) savedNativeAppearance = 'dark';
      }
      const targetKey = desiredPolarity === 'restore' ? (savedNativeAppearance || 'system') : desiredPolarity;
      const targetEl = inlineOpts[targetKey];
      if (targetEl) {
        if (!isElementSelectedOption(targetEl)) {
          triggerNativeClick(targetEl);
        }
        if (desiredPolarity === 'restore') savedNativeAppearance = null;
        return true;
      }
    }

    // 2. Native <select> dropdown
    const selInfo = findAppearanceSelect(activeContentHost);
    if (selInfo) {
      if (savedNativeAppearance === null && desiredPolarity !== 'restore') {
        const curVal = selInfo.select.value;
        for (const k of ['system', 'light', 'dark']) {
          if (selInfo.map[k] === curVal) {
            savedNativeAppearance = k;
            break;
          }
        }
      }
      const targetKey = desiredPolarity === 'restore' ? (savedNativeAppearance || 'system') : desiredPolarity;
      const targetVal = selInfo.map[targetKey];
      if (targetVal !== undefined) {
        if (selInfo.select.value !== targetVal) {
          setReactSelectValue(selInfo.select, targetVal);
        }
        if (desiredPolarity === 'restore') savedNativeAppearance = null;
        return true;
      }
    }

    // 3. Custom Radix / popup combobox dropdown
    const combo = findAppearanceCombobox(activeContentHost);
    if (combo) {
      if (savedNativeAppearance === null && desiredPolarity !== 'restore') {
        savedNativeAppearance = combo.currentPolarity;
      }
      const targetKey = desiredPolarity === 'restore' ? (savedNativeAppearance || 'system') : desiredPolarity;
      if (combo.currentPolarity === targetKey) {
        if (desiredPolarity === 'restore') savedNativeAppearance = null;
        return true;
      }
      triggerNativeClick(combo.trigger);
      sessionTimeout(() => {
        if (!activeDialog || !activeDialog.isConnected) return;
        const controlsId = combo.trigger.getAttribute('aria-controls');
        let popup = controlsId ? document.getElementById(controlsId) : null;
        if (!popup) {
          const pops = document.querySelectorAll('[data-radix-popper-content-wrapper], [role="listbox"], [role="menu"]');
          popup = pops.length > 0 ? pops[pops.length - 1] : null;
        }
        if (!popup) return;
        const popOpts = popup.querySelectorAll('[role="option"], [role="menuitem"], [role="menuitemradio"], button');
        for (let i = 0; i < popOpts.length; i++) {
          const opt = popOpts[i];
          if (opt === combo.trigger) continue;
          if (opt.closest && opt.closest('[data-aglaunch-ui]')) continue;
          if (matchAppearanceOptionPolarity(opt.textContent) === targetKey) {
            triggerNativeClick(opt);
            if (desiredPolarity === 'restore') savedNativeAppearance = null;
            break;
          }
        }
      }, 65);
      return true;
    }

    return false;
  }

  function findAppearanceTabButton() {
    if (activeNavContainer && activeNavContainer.isConnected) {
      const children = activeNavContainer.children;
      for (let i = 0; i < children.length; i++) {
        const ch = children[i];
        if (ch.hasAttribute(NAV_ATTR)) continue;
        if (isAppearanceTabLabel(ch.textContent)) {
          return ch.matches('button, [role="tab"], a') ? ch : (ch.querySelector('button, [role="tab"], a') || ch);
        }
      }
    }
    if (activeDialog && activeDialog.isConnected) {
      const btns = activeDialog.querySelectorAll('button, [role="tab"], a');
      for (let i = 0; i < btns.length; i++) {
        const b = btns[i];
        if (b.closest && b.closest('[data-aglaunch-ui]')) continue;
        if (isAppearanceTabLabel(b.textContent)) return b;
      }
    }
    return null;
  }

  // Silently syncs Antigravity's native Settings -> Appearance -> Theme (Light / Dark)
  // while keeping the Launcher Settings pane visible (zero tab flash).
  function syncNativeAppearanceSetting(desiredPolarity) {
    if (pendingAppearanceSyncTimer) {
      clearTimeout(pendingAppearanceSyncTimer);
      pendingAppearanceSyncTimer = null;
    }
    if (!desiredPolarity) return;
    if (desiredPolarity === 'restore' && !savedNativeAppearance) return;
    if (!activeDialog || !activeDialog.isConnected || !activeContentHost) return;

    // If the hidden native Appearance view is already mounted, apply immediately.
    if (tryApplyAppearanceInHost(desiredPolarity)) {
      sessionTimeout(syncSettingsPaneUI, 100);
      return;
    }

    const appearanceBtn = findAppearanceTabButton();
    if (!appearanceBtn) return;

    // Silently switch React's hidden native tab to "外观 (Appearance)" without leaving Launcher Settings.
    suppressNavDeactivate = true;
    try {
      appearanceBtn.click();
    } finally {
      suppressNavDeactivate = false;
    }

    let attempts = 0;
    const poll = () => {
      attempts++;
      if (tryApplyAppearanceInHost(desiredPolarity)) {
        pendingAppearanceSyncTimer = null;
        sessionTimeout(syncSettingsPaneUI, 100);
        return;
      }
      if (attempts < 8) {
        pendingAppearanceSyncTimer = setTimeout(poll, 50);
      } else {
        pendingAppearanceSyncTimer = null;
      }
    };
    pendingAppearanceSyncTimer = setTimeout(poll, 45);
  }

  function getThemePresetsList() {
    if (window.__AGL_THEME__ && typeof window.__AGL_THEME__.getPresets === 'function') {
      const list = window.__AGL_THEME__.getPresets();
      if (Array.isArray(list) && list.length > 0) return list;
    }
    return FALLBACK_THEME_PRESETS;
  }

  function updateI18nPatch(patch) {
    state.i18n = Object.assign({}, state.i18n, patch);
    const hasEngine = Boolean(window.__AGL_I18N__ && typeof window.__AGL_I18N__.applyConfig === 'function');
    if (hasEngine) {
      window.__AGL_I18N__.applyConfig(state.i18n);
    }
    sendLauncherMsg({ type: 'i18n:update-config', patch });
    if (!hasEngine) {
      syncSettingsPaneUI();
    }
  }

  function buildSettingsPane() {
    const pane = document.createElement('div');
    pane.id = PANE_ID;
    pane.setAttribute('data-aglaunch-ui', 'settings-pane');
    pane.setAttribute('data-aglaunch-skip', '1');

    const inner = document.createElement('div');
    inner.className = 'agl-inner';

    // Page header (minimal, identical to native "常规" header)
    const pageHead = document.createElement('div');
    pageHead.className = 'agl-page-head';
    const titleEl = document.createElement('h2');
    titleEl.className = 'agl-page-title';
    const subtitleEl = document.createElement('p');
    subtitleEl.className = 'agl-page-sub';
    pageHead.appendChild(titleEl);
    pageHead.appendChild(subtitleEl);
    inner.appendChild(pageHead);

    // Optional notice toast
    const noticeEl = document.createElement('div');
    noticeEl.className = 'agl-notice';
    inner.appendChild(noticeEl);

    // --- Section 1: 界面汉化 ---
    const i18nSec = document.createElement('section');
    i18nSec.className = 'agl-section';
    const i18nSecTitle = document.createElement('div');
    i18nSecTitle.className = 'agl-section-title';
    const i18nGroup = document.createElement('div');
    i18nGroup.className = 'agl-group';

    const i18nEnableRow = createRow(true);
    const i18nEnableSwitch = createSwitch(() => updateI18nPatch({ enabled: !state.i18n.enabled }));
    i18nEnableRow.right.appendChild(i18nEnableSwitch);

    const i18nAutoRow = createRow(true);
    const i18nAutoSwitch = createSwitch(() => updateI18nPatch({ autoTranslate: !state.i18n.autoTranslate }));
    i18nAutoRow.right.appendChild(i18nAutoSwitch);

    const dictCacheRow = createRow(true);
    const clearCacheBtn = createPillBtn(() => sendLauncherMsg({ type: 'i18n:clear-cache' }));
    const exportDictBtn = createPillBtn(() => sendLauncherMsg({ type: 'i18n:export-dict' }));
    dictCacheRow.right.appendChild(clearCacheBtn);
    dictCacheRow.right.appendChild(exportDictBtn);

    i18nGroup.appendChild(i18nEnableRow.row);
    i18nGroup.appendChild(i18nAutoRow.row);
    i18nGroup.appendChild(dictCacheRow.row);
    i18nSec.appendChild(i18nSecTitle);
    i18nSec.appendChild(i18nGroup);
    inner.appendChild(i18nSec);

    // --- Section 1.5: 预设主题（5 套内置方案 + 全套图标替换） ---
    const themeSec = document.createElement('section');
    themeSec.className = 'agl-section';
    const themeSecTitle = document.createElement('div');
    themeSecTitle.className = 'agl-section-title';
    const themeGroup = document.createElement('div');
    themeGroup.className = 'agl-group';

    const themeGridWrap = document.createElement('div');
    themeGridWrap.className = 'agl-theme-grid-wrap';
    const themeGrid = document.createElement('div');
    themeGrid.className = 'agl-theme-grid';

    const themeCards = {};
    const cardItems = [
      {
        id: 'none',
        previewGradient: 'linear-gradient(135deg, #1b1e28 0%, #272b38 50%, #f1f5f9 50%, #e2e8f0 100%)',
        accentHex: '#5b8def',
        secondaryHex: '#94a3b8',
        surfaceHex: 'rgba(127,127,127,0.22)',
        isDefault: true
      }
    ].concat(getThemePresetsList());

    cardItems.forEach((item) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'agl-theme-card';
      card.dataset.presetId = item.id;

      const swatch = document.createElement('div');
      swatch.className = 'agl-theme-swatch';
      swatch.style.background = item.previewGradient;

      const side = document.createElement('div');
      side.className = 'agl-theme-swatch-side';
      side.style.background = item.surfaceHex;
      const ctaBar = document.createElement('div');
      ctaBar.className = 'agl-theme-swatch-bar';
      ctaBar.style.background = item.accentHex;
      const line1 = document.createElement('div');
      line1.className = 'agl-theme-swatch-bar';
      line1.style.background = item.secondaryHex;
      line1.style.width = '70%';
      line1.style.opacity = '0.5';
      const line2 = document.createElement('div');
      line2.className = 'agl-theme-swatch-bar';
      line2.style.background = item.secondaryHex;
      line2.style.width = '55%';
      line2.style.opacity = '0.35';
      side.appendChild(ctaBar);
      side.appendChild(line1);
      side.appendChild(line2);

      const main = document.createElement('div');
      main.className = 'agl-theme-swatch-main';
      const dots = document.createElement('div');
      dots.className = 'agl-theme-swatch-dots';
      const d1 = document.createElement('span');
      d1.className = 'agl-theme-swatch-dot';
      d1.style.background = item.accentHex;
      const d2 = document.createElement('span');
      d2.className = 'agl-theme-swatch-dot';
      d2.style.background = item.secondaryHex;
      dots.appendChild(d1);
      dots.appendChild(d2);

      const pill = document.createElement('div');
      pill.className = 'agl-theme-swatch-pill';
      pill.style.background = item.surfaceHex;
      pill.style.border = `1px solid ${item.accentHex}`;
      main.appendChild(dots);
      main.appendChild(pill);

      swatch.appendChild(side);
      swatch.appendChild(main);

      const meta = document.createElement('div');
      meta.className = 'agl-theme-meta';
      const nameEl = document.createElement('div');
      nameEl.className = 'agl-theme-name';
      const tagEl = document.createElement('div');
      tagEl.className = 'agl-theme-tag';
      meta.appendChild(nameEl);
      meta.appendChild(tagEl);

      card.appendChild(swatch);
      card.appendChild(meta);
      card.addEventListener('click', () => updateThemePatch({ preset: item.id }));

      themeGrid.appendChild(card);
      themeCards[item.id] = { card, nameEl, tagEl, item };
    });

    themeGridWrap.appendChild(themeGrid);

    const themeIconsRow = createRow(true);
    const themeIconsSwitch = createSwitch(() => updateThemePatch({ replaceIcons: !state.theme.replaceIcons }));
    themeIconsRow.right.appendChild(themeIconsSwitch);

    const themeBackdropRow = createRow(true);
    const themeBackdropSwitch = createSwitch(() => updateThemePatch({ useBackdrop: !state.theme.useBackdrop }));
    themeBackdropRow.right.appendChild(themeBackdropSwitch);

    themeGroup.appendChild(themeGridWrap);
    themeGroup.appendChild(themeIconsRow.row);
    themeGroup.appendChild(themeBackdropRow.row);
    themeSec.appendChild(themeSecTitle);
    themeSec.appendChild(themeGroup);
    inner.appendChild(themeSec);

    // --- Section 2: 自定义皮肤 ---
    const skinSec = document.createElement('section');
    skinSec.className = 'agl-section';
    const skinSecTitle = document.createElement('div');
    skinSecTitle.className = 'agl-section-title';
    const skinGroup = document.createElement('div');
    skinGroup.className = 'agl-group';

    const skinEnableRow = createRow(true);
    const skinEnableSwitch = createSwitch(() => {
      const hasSkinImage = Boolean(state.skin.imagePath || state.skinImageDataUrl);
      if (!hasSkinImage && !state.skin.enabled) {
        sendLauncherMsg({ type: 'skin:pick-image' });
        return;
      }
      updateSkinPatch({ enabled: !state.skin.enabled }, false);
    });
    skinEnableRow.right.appendChild(skinEnableSwitch);

    const skinImgRow = createRow(true);
    const thumbEl = document.createElement('div');
    thumbEl.className = 'agl-thumb';
    thumbEl.addEventListener('click', () => sendLauncherMsg({ type: 'skin:pick-image' }));
    skinImgRow.left.insertBefore(thumbEl, skinImgRow.textWrap);

    const pickImgBtn = createPillBtn(() => sendLauncherMsg({ type: 'skin:pick-image' }));
    const clearImgBtn = createPillBtn(() => sendLauncherMsg({ type: 'skin:clear-image' }));
    const floatPreviewBtn = createPillBtn(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      setTimeout(() => {
        if (window.__AGL_SKIN__ && typeof window.__AGL_SKIN__.openFloatingPanel === 'function') {
          window.__AGL_SKIN__.openFloatingPanel();
        }
      }, 60);
    });
    skinImgRow.right.appendChild(pickImgBtn);
    skinImgRow.right.appendChild(clearImgBtn);
    skinImgRow.right.appendChild(floatPreviewBtn);

    const modeRow = createRow(false);
    const modeSeg = createSeg([{ value: 'blend' }, { value: 'overlay' }], (val) => {
      if (state.skin.mode !== val) updateSkinPatch({ mode: val }, false);
    });
    modeRow.right.appendChild(modeSeg.wrap);

    const scopeRow = createRow(false);
    const scopeSeg = createSeg([{ value: 'full' }, { value: 'main' }], (val) => {
      if (state.skin.scope !== val) updateSkinPatch({ scope: val }, false);
    });
    scopeRow.right.appendChild(scopeSeg.wrap);

    const fitRow = createRow(false);
    const fitSeg = createSeg([{ value: 'cover' }, { value: 'contain' }, { value: 'fill' }], (val) => {
      updateSkinPatch({ fit: val }, false);
    });
    fitRow.right.appendChild(fitSeg.wrap);

    const posRow = createRow(false);
    const posSeg = createSeg(
      [{ value: 'center' }, { value: 'top' }, { value: 'bottom' }, { value: 'left' }, { value: 'right' }],
      (val) => updateSkinPatch({ position: val }, false)
    );
    posRow.right.appendChild(posSeg.wrap);

    const opacityCtrl = createSliderRow(0.1, 1.0, 0.01, formatPercent, (v) => updateSkinPatch({ opacity: v }, true));
    const scrimCtrl = createSliderRow(0.0, 0.85, 0.01, formatPercent, (v) => updateSkinPatch({ scrimOpacity: v }, true));
    const surfaceCtrl = createSliderRow(0.0, 0.9, 0.01, formatPercent, (v) => updateSkinPatch({ surfaceOpacity: v }, true));
    const overlayCtrl = createSliderRow(0.03, 0.5, 0.01, formatPercent, (v) => updateSkinPatch({ overlayOpacity: v }, true));
    const blurCtrl = createSliderRow(0, 24, 1, (v) => `${Math.round(v)}px`, (v) => updateSkinPatch({ blur: Math.round(v) }, true));

    const resetSkinRow = createRow(false);
    const resetSkinBtn = createPillBtn(() => sendLauncherMsg({ type: 'skin:reset-defaults' }));
    resetSkinRow.right.appendChild(resetSkinBtn);

    skinGroup.appendChild(skinEnableRow.row);
    skinGroup.appendChild(skinImgRow.row);
    skinGroup.appendChild(modeRow.row);
    skinGroup.appendChild(scopeRow.row);
    skinGroup.appendChild(fitRow.row);
    skinGroup.appendChild(posRow.row);
    skinGroup.appendChild(opacityCtrl.row);
    skinGroup.appendChild(scrimCtrl.row);
    skinGroup.appendChild(surfaceCtrl.row);
    skinGroup.appendChild(overlayCtrl.row);
    skinGroup.appendChild(blurCtrl.row);
    skinGroup.appendChild(resetSkinRow.row);
    skinSec.appendChild(skinSecTitle);
    skinSec.appendChild(skinGroup);
    inner.appendChild(skinSec);

    // --- Section 2.5: 启动动画 ---
    const splashSec = document.createElement('section');
    splashSec.className = 'agl-section';
    const splashSecTitle = document.createElement('div');
    splashSecTitle.className = 'agl-section-title';
    const splashGroup = document.createElement('div');
    splashGroup.className = 'agl-group';

    const splashEnableRow = createRow(true);
    const splashEnableSwitch = createSwitch(() => {
      const hasValid = Boolean(state.splash.mediaPath && state.meta.splashMeta && state.meta.splashMeta.valid);
      if (!hasValid && !state.splash.enabled) {
        sendLauncherMsg({ type: 'splash:pick-media' });
        return;
      }
      updateSplashPatch({ enabled: !state.splash.enabled }, false);
    });
    splashEnableRow.right.appendChild(splashEnableSwitch);

    const splashMediaRow = createRow(true);
    const splashBadgeEl = document.createElement('div');
    splashBadgeEl.className = 'agl-media-badge';
    splashBadgeEl.addEventListener('click', () => sendLauncherMsg({ type: 'splash:pick-media' }));
    splashMediaRow.left.insertBefore(splashBadgeEl, splashMediaRow.textWrap);

    const pickSplashBtn = createPillBtn(() => sendLauncherMsg({ type: 'splash:pick-media' }));
    const clearSplashBtn = createPillBtn(() => sendLauncherMsg({ type: 'splash:clear-media' }));
    const previewSplashBtn = createPillBtn(() => sendLauncherMsg({ type: 'splash:preview' }));
    splashMediaRow.right.appendChild(pickSplashBtn);
    splashMediaRow.right.appendChild(clearSplashBtn);
    splashMediaRow.right.appendChild(previewSplashBtn);

    const splashFitRow = createRow(false);
    const splashFitSeg = createSeg([{ value: 'cover' }, { value: 'contain' }], (val) => {
      if (state.splash.fit !== val) updateSplashPatch({ fit: val }, false);
    });
    splashFitRow.right.appendChild(splashFitSeg.wrap);

    const splashEndRow = createRow(false);
    const splashEndSeg = createSeg([{ value: 'loaded' }, { value: 'complete' }], (val) => {
      if (state.splash.endMode !== val) updateSplashPatch({ endMode: val }, false);
    });
    splashEndRow.right.appendChild(splashEndSeg.wrap);

    const splashMinDurCtrl = createSliderRow(0, 8, 0.5, (v) => `${Number(v).toFixed(1)}s`, (v) => {
      updateSplashPatch({ minDuration: v }, true);
    });

    const splashMutedRow = createRow(true);
    const splashMutedSwitch = createSwitch(() => updateSplashPatch({ muted: !state.splash.muted }, false));
    splashMutedRow.right.appendChild(splashMutedSwitch);

    const splashVolumeCtrl = createSliderRow(0, 1, 0.05, formatPercent, (v) => {
      updateSplashPatch({ volume: v }, true);
    });

    const resetSplashRow = createRow(false);
    const resetSplashBtn = createPillBtn(() => sendLauncherMsg({ type: 'splash:reset-defaults' }));
    resetSplashRow.right.appendChild(resetSplashBtn);

    splashGroup.appendChild(splashEnableRow.row);
    splashGroup.appendChild(splashMediaRow.row);
    splashGroup.appendChild(splashFitRow.row);
    splashGroup.appendChild(splashEndRow.row);
    splashGroup.appendChild(splashMinDurCtrl.row);
    splashGroup.appendChild(splashMutedRow.row);
    splashGroup.appendChild(splashVolumeCtrl.row);
    splashGroup.appendChild(resetSplashRow.row);
    splashSec.appendChild(splashSecTitle);
    splashSec.appendChild(splashGroup);
    inner.appendChild(splashSec);

    // --- Section 3: 通用 ---
    const genSec = document.createElement('section');
    genSec.className = 'agl-section';
    const genSecTitle = document.createElement('div');
    genSecTitle.className = 'agl-section-title';
    const genGroup = document.createElement('div');
    genGroup.className = 'agl-group';

    const configRow = createRow(true);
    const openDirBtn = createPillBtn(() => sendLauncherMsg({ type: 'launcher:open-config-dir' }));
    const homepageBtn = createPillBtn(() => sendLauncherMsg({ type: 'launcher:open-homepage' }));
    configRow.right.appendChild(openDirBtn);
    configRow.right.appendChild(homepageBtn);

    genGroup.appendChild(configRow.row);
    genSec.appendChild(genSecTitle);
    genSec.appendChild(genGroup);
    inner.appendChild(genSec);

    pane.appendChild(inner);

    pane.__refs = {
      titleEl,
      subtitleEl,
      noticeEl,
      i18nSecTitle,
      i18nEnableRow,
      i18nEnableSwitch,
      i18nAutoRow,
      i18nAutoSwitch,
      dictCacheRow,
      clearCacheBtn,
      exportDictBtn,
      themeSecTitle,
      themeCards,
      themeIconsRow,
      themeIconsSwitch,
      themeBackdropRow,
      themeBackdropSwitch,
      skinSecTitle,
      skinEnableRow,
      skinEnableSwitch,
      skinImgRow,
      thumbEl,
      pickImgBtn,
      clearImgBtn,
      floatPreviewBtn,
      modeRow,
      modeSeg,
      scopeRow,
      scopeSeg,
      fitRow,
      fitSeg,
      posRow,
      posSeg,
      opacityCtrl,
      scrimCtrl,
      surfaceCtrl,
      overlayCtrl,
      blurCtrl,
      resetSkinRow,
      resetSkinBtn,
      splashSecTitle,
      splashEnableRow,
      splashEnableSwitch,
      splashMediaRow,
      splashBadgeEl,
      pickSplashBtn,
      clearSplashBtn,
      previewSplashBtn,
      splashFitRow,
      splashFitSeg,
      splashEndRow,
      splashEndSeg,
      splashMinDurCtrl,
      splashMutedRow,
      splashMutedSwitch,
      splashVolumeCtrl,
      resetSplashRow,
      resetSplashBtn,
      genSecTitle,
      configRow,
      openDirBtn,
      homepageBtn
    };

    return pane;
  }

  function syncSettingsPaneUI() {
    const s = getStrings(state.i18n.enabled);

    if (activeNavItem && activeNavItem.isConnected && activeNavItem.__labelNode) {
      if (activeNavItem.__labelNode.nodeValue !== s.navLabel) {
        activeNavItem.__labelNode.nodeValue = s.navLabel;
      }
    }

    // Skip heavy 80+ control and CSS-token updates while the Launcher pane is closed or hidden.
    if (!isLauncherTabActive || !activePane || !activePane.isConnected || !activePane.__refs) return;
    const isDark = detectThemeDark();
    const r = activePane.__refs;
    const polarity = isDark ? 'dark' : 'light';
    if (activePane.getAttribute('data-theme') !== polarity) {
      activePane.setAttribute('data-theme', polarity);
    }
    applyNativeSettingsTokens(activePane, polarity);

    const setText = (el, val) => {
      const next = val == null ? '' : String(val);
      if (el && el.textContent !== next) el.textContent = next;
    };

    setText(r.titleEl, s.pageTitle);
    setText(r.subtitleEl, s.pageSubtitle);

    if (currentNotice) {
      setText(r.noticeEl, currentNotice.text);
      r.noticeEl.setAttribute('data-kind', currentNotice.kind || 'info');
      r.noticeEl.setAttribute('data-visible', '1');
    } else {
      r.noticeEl.removeAttribute('data-visible');
    }

    // Section 1: I18n
    setText(r.i18nSecTitle, s.i18nSection);
    setText(r.i18nEnableRow.label, s.i18nEnableLabel);
    setText(r.i18nEnableRow.sub, s.i18nEnableSub);
    r.i18nEnableSwitch.setAttribute('aria-checked', state.i18n.enabled ? 'true' : 'false');

    setText(r.i18nAutoRow.label, s.i18nAutoLabel);
    setText(r.i18nAutoRow.sub, s.i18nAutoSub);
    r.i18nAutoSwitch.setAttribute('aria-checked', state.i18n.autoTranslate ? 'true' : 'false');
    r.i18nAutoSwitch.disabled = !state.i18n.enabled;

    setText(r.dictCacheRow.label, s.dictCacheLabel);
    setText(r.dictCacheRow.sub, s.dictCacheSub(state.meta.dictVersion || '2.38.0.1', state.meta.cacheCount || 0));
    setText(r.clearCacheBtn, s.clearCache);
    setText(r.exportDictBtn, s.exportDict);

    // Section 1.5: Preset Themes
    setText(r.themeSecTitle, s.themeSection);
    const isPresetActive = state.theme.preset && state.theme.preset !== 'none';
    Object.keys(r.themeCards).forEach((id) => {
      const entry = r.themeCards[id];
      entry.card.dataset.active = (state.theme.preset || 'none') === id ? '1' : '0';
      if (entry.item.isDefault) {
        setText(entry.nameEl, s.themeDefaultName);
        setText(entry.tagEl, s.themeDefaultTag);
      } else {
        setText(entry.nameEl, state.i18n.enabled ? entry.item.nameZh : entry.item.nameEn);
        setText(entry.tagEl, state.i18n.enabled ? entry.item.tagZh : entry.item.tagEn);
      }
    });
    setText(r.themeIconsRow.label, s.themeIconsLabel);
    setText(r.themeIconsRow.sub, s.themeIconsSub);
    r.themeIconsSwitch.setAttribute('aria-checked', state.theme.replaceIcons ? 'true' : 'false');
    r.themeIconsSwitch.disabled = !isPresetActive;

    setText(r.themeBackdropRow.label, s.themeBackdropLabel);
    const customSkinBlocking = Boolean(state.skin.enabled && state.skinImageDataUrl);
    setText(r.themeBackdropRow.sub, customSkinBlocking ? s.themeBackdropOverridden : s.themeBackdropSub);
    r.themeBackdropSwitch.setAttribute('aria-checked', state.theme.useBackdrop ? 'true' : 'false');
    r.themeBackdropSwitch.disabled = !isPresetActive;

    // Section 2: Custom Skin
    const hasSkinImage = Boolean(state.skin.imagePath || state.skinImageDataUrl);
    setText(r.skinSecTitle, s.skinSection);
    setText(r.skinEnableRow.label, s.skinEnableLabel);
    r.skinEnableSwitch.setAttribute('aria-checked', state.skin.enabled ? 'true' : 'false');
    if (!hasSkinImage) {
      setText(r.skinEnableRow.sub, s.skinStatusEmpty);
    } else if (!state.skin.enabled) {
      setText(r.skinEnableRow.sub, s.skinStatusPaused);
    } else {
      setText(r.skinEnableRow.sub, s.skinStatusActive(state.skin.mode, state.skin.scope));
    }

    setText(r.skinImgRow.label, s.skinImageLabel);
    const imgErr = state.meta.skinMeta && state.meta.skinMeta.imageError;
    const imgName = state.meta.skinMeta && state.meta.skinMeta.imageName;
    if (imgErr) {
      setText(r.skinImgRow.sub, imgErr);
      r.skinImgRow.sub.title = '';
      r.skinImgRow.sub.className = 'agl-sub error';
    } else {
      setText(r.skinImgRow.sub, imgName || s.skinImageEmpty);
      r.skinImgRow.sub.title = state.skin.imagePath || imgName || '';
      r.skinImgRow.sub.className = 'agl-sub';
    }

    const curImgUrl = state.skinImageDataUrl || '';
    const curEmptyLabel = curImgUrl ? '' : s.skinThumbEmpty;
    if (r.thumbEl.__renderedImgUrl !== curImgUrl || r.thumbEl.__renderedEmptyLabel !== curEmptyLabel) {
      r.thumbEl.__renderedImgUrl = curImgUrl;
      r.thumbEl.__renderedEmptyLabel = curEmptyLabel;
      r.thumbEl.textContent = '';
      if (curImgUrl) {
        const img = document.createElement('img');
        img.src = curImgUrl;
        img.alt = imgName || 'skin';
        r.thumbEl.appendChild(img);
      } else {
        r.thumbEl.textContent = curEmptyLabel;
      }
    }

    setText(r.pickImgBtn, s.skinPickBtn);
    setText(r.clearImgBtn, s.skinClearBtn);
    r.clearImgBtn.disabled = !hasSkinImage;
    setText(r.floatPreviewBtn, s.skinFloatBtn);
    r.floatPreviewBtn.disabled = !hasSkinImage;

    setText(r.modeRow.label, s.skinModeLabel);
    setText(r.modeSeg.buttons.blend, s.skinModeBlend);
    setText(r.modeSeg.buttons.overlay, s.skinModeOverlay);
    r.modeSeg.buttons.blend.dataset.active = state.skin.mode === 'blend' ? '1' : '0';
    r.modeSeg.buttons.overlay.dataset.active = state.skin.mode === 'overlay' ? '1' : '0';

    setText(r.scopeRow.label, s.skinScopeLabel);
    setText(r.scopeSeg.buttons.full, s.skinScopeFull);
    setText(r.scopeSeg.buttons.main, s.skinScopeMain);
    r.scopeSeg.buttons.full.dataset.active = state.skin.scope === 'full' ? '1' : '0';
    r.scopeSeg.buttons.main.dataset.active = state.skin.scope === 'main' ? '1' : '0';

    setText(r.fitRow.label, s.skinFitLabel);
    setText(r.fitSeg.buttons.cover, s.skinFitCover);
    setText(r.fitSeg.buttons.contain, s.skinFitContain);
    setText(r.fitSeg.buttons.fill, s.skinFitFill);
    ['cover', 'contain', 'fill'].forEach((k) => {
      r.fitSeg.buttons[k].dataset.active = state.skin.fit === k ? '1' : '0';
    });

    setText(r.posRow.label, s.skinPosLabel);
    setText(r.posSeg.buttons.center, s.skinPosCenter);
    setText(r.posSeg.buttons.top, s.skinPosTop);
    setText(r.posSeg.buttons.bottom, s.skinPosBottom);
    setText(r.posSeg.buttons.left, s.skinPosLeft);
    setText(r.posSeg.buttons.right, s.skinPosRight);
    ['center', 'top', 'bottom', 'left', 'right'].forEach((k) => {
      r.posSeg.buttons[k].dataset.active = state.skin.position === k ? '1' : '0';
    });

    const isBlend = state.skin.mode === 'blend';
    const syncSlider = (ctrl, labelText, val, vis) => {
      const hiddenVal = vis ? '0' : '1';
      if (ctrl.row.getAttribute('data-hidden') !== hiddenVal) {
        ctrl.row.setAttribute('data-hidden', hiddenVal);
      }
      setText(ctrl.label, labelText);
      const valStr = String(val);
      if (ctrl.input.value !== valStr) {
        ctrl.input.value = valStr;
      }
      setSliderVisualRatio(ctrl.input, val);
      setText(ctrl.valSpan, ctrl.formatter(val));
    };
    syncSlider(r.opacityCtrl, s.skinOpacity, state.skin.opacity, isBlend);
    syncSlider(r.scrimCtrl, s.skinScrim, state.skin.scrimOpacity, isBlend);
    syncSlider(r.surfaceCtrl, s.skinSurface, state.skin.surfaceOpacity, isBlend);
    syncSlider(r.overlayCtrl, s.skinOverlayOpacity, state.skin.overlayOpacity, !isBlend);
    syncSlider(r.blurCtrl, s.skinBlur, state.skin.blur, true);

    setText(r.resetSkinRow.label, s.skinResetLabel);
    setText(r.resetSkinBtn, s.skinResetBtn);

    // Section 2.5: Startup Animation
    const sm = state.meta.splashMeta || {};
    const hasSplashFile = Boolean(state.splash.mediaPath);
    const hasValidSplash = Boolean(hasSplashFile && sm.valid);
    const isSplashVideo = !sm.mediaKind || sm.mediaKind === 'video';

    setText(r.splashSecTitle, s.splashSection);
    setText(r.splashEnableRow.label, s.splashEnableLabel);
    r.splashEnableSwitch.setAttribute('aria-checked', state.splash.enabled ? 'true' : 'false');
    if (!hasValidSplash) {
      setText(r.splashEnableRow.sub, s.splashStatusEmpty);
    } else if (!state.splash.enabled) {
      setText(r.splashEnableRow.sub, s.splashStatusPaused);
    } else {
      setText(r.splashEnableRow.sub, s.splashStatusActive(
        state.splash.endMode,
        state.splash.minDuration,
        state.splash.muted,
        sm.mediaKind || 'video'
      ));
    }

    setText(r.splashMediaRow.label, s.splashMediaLabel);
    if (sm.mediaError) {
      setText(r.splashMediaRow.sub, sm.mediaError);
      r.splashMediaRow.sub.title = '';
      r.splashMediaRow.sub.className = 'agl-sub error';
    } else if (sm.mediaName) {
      const sz = formatMediaSize(sm.mediaSize);
      setText(r.splashMediaRow.sub, sz ? `${sm.mediaName} · ${sz}` : sm.mediaName);
      r.splashMediaRow.sub.title = state.splash.mediaPath || sm.mediaName;
      r.splashMediaRow.sub.className = 'agl-sub';
    } else {
      setText(r.splashMediaRow.sub, s.splashMediaEmpty);
      r.splashMediaRow.sub.title = '';
      r.splashMediaRow.sub.className = 'agl-sub';
    }

    r.splashBadgeEl.setAttribute('data-active', hasValidSplash ? '1' : '0');
    const nextSplashBadgeKey = hasValidSplash
      ? ((sm.mediaKind === 'image' ? 'img|' + s.splashBadgeImage : 'vid|' + s.splashBadgeVideo))
      : ('empty|' + s.splashBadgeEmpty);
    if (r.splashBadgeEl.__renderedBadgeKey !== nextSplashBadgeKey) {
      r.splashBadgeEl.__renderedBadgeKey = nextSplashBadgeKey;
      r.splashBadgeEl.textContent = '';
      if (hasValidSplash) {
        const ns = 'http://www.w3.org/2000/svg';
        const icon = document.createElementNS(ns, 'svg');
        icon.setAttribute('viewBox', '0 0 24 24');
        icon.setAttribute('fill', 'none');
        icon.setAttribute('stroke', 'currentColor');
        icon.setAttribute('stroke-width', '2');
        icon.setAttribute('stroke-linecap', 'round');
        icon.setAttribute('stroke-linejoin', 'round');
        if (sm.mediaKind === 'image') {
          const rect = document.createElementNS(ns, 'rect');
          rect.setAttribute('x', '3');
          rect.setAttribute('y', '3');
          rect.setAttribute('width', '18');
          rect.setAttribute('height', '18');
          rect.setAttribute('rx', '2');
          const path = document.createElementNS(ns, 'path');
          path.setAttribute('d', 'm21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21');
          icon.appendChild(rect);
          icon.appendChild(path);
        } else {
          const poly = document.createElementNS(ns, 'polygon');
          poly.setAttribute('points', '6 3 20 12 6 21 6 3');
          icon.appendChild(poly);
        }
        const tag = document.createElement('span');
        tag.textContent = sm.mediaKind === 'image' ? s.splashBadgeImage : s.splashBadgeVideo;
        r.splashBadgeEl.appendChild(icon);
        r.splashBadgeEl.appendChild(tag);
      } else {
        r.splashBadgeEl.textContent = s.splashBadgeEmpty;
      }
    }

    setText(r.pickSplashBtn, s.splashPickBtn);
    setText(r.clearSplashBtn, s.splashClearBtn);
    r.clearSplashBtn.disabled = !hasSplashFile;
    setText(r.previewSplashBtn, s.splashPreviewBtn);
    r.previewSplashBtn.disabled = !hasValidSplash;

    setText(r.splashFitRow.label, s.splashFitLabel);
    setText(r.splashFitSeg.buttons.cover, s.splashFitCover);
    setText(r.splashFitSeg.buttons.contain, s.splashFitContain);
    r.splashFitSeg.buttons.cover.dataset.active = state.splash.fit === 'cover' ? '1' : '0';
    r.splashFitSeg.buttons.contain.dataset.active = state.splash.fit === 'contain' ? '1' : '0';

    r.splashEndRow.row.setAttribute('data-hidden', isSplashVideo ? '0' : '1');
    setText(r.splashEndRow.label, s.splashEndModeLabel);
    setText(r.splashEndSeg.buttons.loaded, s.splashEndLoaded);
    setText(r.splashEndSeg.buttons.complete, s.splashEndComplete);
    r.splashEndSeg.buttons.loaded.dataset.active = state.splash.endMode === 'loaded' ? '1' : '0';
    r.splashEndSeg.buttons.complete.dataset.active = state.splash.endMode === 'complete' ? '1' : '0';

    const showMinDur = !isSplashVideo || state.splash.endMode !== 'complete';
    syncSlider(r.splashMinDurCtrl, s.splashMinDurationLabel, state.splash.minDuration, showMinDur);

    r.splashMutedRow.row.setAttribute('data-hidden', isSplashVideo ? '0' : '1');
    setText(r.splashMutedRow.label, s.splashMutedLabel);
    setText(r.splashMutedRow.sub, s.splashMutedSub);
    r.splashMutedSwitch.setAttribute('aria-checked', state.splash.muted ? 'true' : 'false');

    syncSlider(r.splashVolumeCtrl, s.splashVolumeLabel, state.splash.volume, isSplashVideo && !state.splash.muted);

    setText(r.resetSplashRow.label, s.splashResetLabel);
    setText(r.resetSplashBtn, s.splashResetBtn);

    // Section 3: General
    setText(r.genSecTitle, s.generalSection);
    setText(r.configRow.label, s.configDirLabel);
    setText(r.configRow.sub, 'AntigravityZH v' + (state.meta.dictVersion || state.meta.launcherVersion || '2.38.0.1'));
    setText(r.openDirBtn, s.openConfigDir);
    setText(r.homepageBtn, s.homepage);
  }

  function isVisibleNativeNode(el) {
    if (!el || !el.isConnected) return null;
    if (el.id === PANE_ID || (el.closest && el.closest(`[data-aglaunch-ui], #${PANE_ID}`))) return null;
    if (el.getAttribute && el.getAttribute('data-aglaunch-keep') === '1') return null;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    try {
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return null;
      return { rect, cs };
    } catch (_) {
      return null;
    }
  }

  function extractNativeContainerCssHints(targetEl, contentHost) {
    if (!targetEl || !contentHost) return null;
    let tightMaxW = null;
    let padLeft = 0;
    let padRight = 0;
    let outerPadL = 0;
    let outerPadR = 0;
    let centered = false;
    let cumPadLBelow = 0;
    let cumPadRBelow = 0;
    let cur = targetEl;
    for (let depth = 0; depth < 8 && cur && cur !== contentHost && cur !== document.body; depth++) {
      let cs;
      try {
        cs = getComputedStyle(cur);
      } catch (_) {
        break;
      }
      const pl = parsePxNumber(cs.paddingLeft) || 0;
      const pr = parsePxNumber(cs.paddingRight) || 0;
      const ml = parsePxNumber(cs.marginLeft) || 0;
      const mr = parsePxNumber(cs.marginRight) || 0;
      const rawMaxW = parsePxNumber(cs.maxWidth);
      let updatedTight = false;
      if (rawMaxW !== null && rawMaxW >= 240 && rawMaxW <= 1600) {
        const innerCap = cs.boxSizing === 'border-box'
          ? rawMaxW - (cur === targetEl ? 0 : pl + pr) - cumPadLBelow - cumPadRBelow
          : rawMaxW - cumPadLBelow - cumPadRBelow;
        if (innerCap >= 240 && (tightMaxW === null || innerCap < tightMaxW)) {
          tightMaxW = innerCap;
          padLeft = (cur === targetEl ? 0 : pl) + cumPadLBelow;
          padRight = (cur === targetEl ? 0 : pr) + cumPadRBelow;
          outerPadL = 0;
          outerPadR = 0;
          centered = ml > 0 && mr > 0 && Math.abs(ml - mr) <= 4;
          updatedTight = true;
        }
      }
      if (!updatedTight && tightMaxW !== null && cur !== targetEl) {
        outerPadL += pl;
        outerPadR += pr;
      }
      if (cur !== targetEl) {
        cumPadLBelow += pl;
        cumPadRBelow += pr;
      }
      cur = cur.parentElement;
    }
    if (tightMaxW !== null) {
      return {
        maxWidth: tightMaxW,
        padLeft: padLeft + outerPadL,
        padRight: padRight + outerPadR,
        centered,
        fluid: false
      };
    }
    return { maxWidth: null, padLeft: cumPadLBelow, padRight: cumPadRBelow, centered: false, fluid: true };
  }

  function sampleNativeSettingsStyles(contentHost) {
    if (!contentHost || !contentHost.isConnected || isLauncherTabActive) return;
    const hostRect = contentHost.getBoundingClientRect();
    if (hostRect.width < 300 || hostRect.height < 200) return;

    const hostCs = getComputedStyle(contentHost);
    const hostPadL = parsePxNumber(hostCs.paddingLeft) || 0;
    const hostPadR = parsePxNumber(hostCs.paddingRight) || 0;
    const hostPadT = parsePxNumber(hostCs.paddingTop) || 0;
    const hostBorderL = parsePxNumber(hostCs.borderLeftWidth) || 0;
    const hostBorderT = parsePxNumber(hostCs.borderTopWidth) || 0;
    const hostClientW = contentHost.clientWidth || hostRect.width;
    const hostClientH = contentHost.clientHeight || hostRect.height;
    const hostInnerLeft = hostRect.left + hostBorderL + hostPadL;
    const hostInnerW = Math.max(0, hostClientW - hostPadL - hostPadR);
    const hostInnerRect = {
      left: hostInnerLeft,
      right: hostInnerLeft + hostInnerW,
      top: hostRect.top + hostBorderT + hostPadT,
      width: hostInnerW,
      height: Math.max(0, hostClientH - hostPadT)
    };

    const polarity = detectThemeDark() ? 'dark' : 'light';
    const raw = {};

    // 1. Sample native page heading (h1 / h2)
    let titleEl = null;
    let titleRect = null;
    const headings = contentHost.querySelectorAll('h1, h2');
    for (let i = 0; i < headings.length; i++) {
      const h = headings[i];
      const vis = isVisibleNativeNode(h);
      if (!vis) continue;
      const txt = normalizeLabelText(h.textContent);
      if (!txt || txt.length > 48) continue;
      const cs = vis.cs;
      const fs = parsePxNumber(cs.fontSize);
      if (fs !== null && fs >= 15 && fs <= 28) {
        titleEl = h;
        titleRect = vis.rect;
        raw.fontFamily = cs.fontFamily;
        raw.titleSize = cs.fontSize;
        raw.titleWeight = cs.fontWeight;
        raw.titleLh = cs.lineHeight;
        raw.fg = cs.color;
        break;
      }
    }

    const nextSibVis = titleEl && titleEl.nextElementSibling ? isVisibleNativeNode(titleEl.nextElementSibling) : null;
    if (nextSibVis) {
      const subEl = titleEl.nextElementSibling;
      const subTxt = normalizeLabelText(subEl.textContent);
      if (subTxt && subTxt.length <= 160 && !subEl.querySelector('button, input, select')) {
        const scs = nextSibVis.cs;
        const sfs = parsePxNumber(scs.fontSize);
        const tfs = parsePxNumber(raw.titleSize) || 18;
        if (sfs !== null && sfs < tfs && sfs >= 11 && sfs <= 15) {
          raw.subSize = scs.fontSize;
          raw.muted = scs.color;
        }
      }
    }

    // 2. Sample native grouped settings card box (bordered / tinted rounded container holding rows)
    const hostBg = hostCs.backgroundColor;
    let groupEl = null;
    let groupVis = null;
    let bestGroupScore = 0;
    const candidates = contentHost.querySelectorAll('div, section');
    for (let i = 0; i < candidates.length; i++) {
      const el = candidates[i];
      const vis = isVisibleNativeNode(el);
      if (!vis) continue;
      const r = vis.rect;
      if (r.width < Math.max(240, hostInnerRect.width * 0.42) || r.width > hostInnerRect.width + 2) continue;
      if (r.height < 42 || r.height > hostRect.height * 0.92) continue;
      const cs = vis.cs;
      const radius = parsePxNumber(cs.borderTopLeftRadius) || 0;
      const bw = parsePxNumber(cs.borderTopWidth) || 0;
      const hasBorder = bw >= 0.5 && cs.borderTopStyle !== 'none' && cs.borderTopColor !== 'rgba(0, 0, 0, 0)' && cs.borderTopColor !== 'transparent';
      const hasDistinctBg = cs.backgroundColor && cs.backgroundColor !== 'transparent' && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== hostBg;
      if (!hasBorder && !hasDistinctBg) continue;
      if (radius < 6 || radius > 20) continue;

      const hasControls = Boolean(el.querySelector('button, [role="switch"], input, select'));
      const score = (hasBorder ? 40 : 0) + (hasDistinctBg ? 20 : 0) + (hasControls ? 35 : 0) + (el.children.length >= 2 ? 15 : 0);
      if (score > bestGroupScore) {
        bestGroupScore = score;
        groupEl = el;
        groupVis = vis;
      }
    }

    let layoutChanged = false;
    if (groupEl && groupVis) {
      const gRect = groupVis.rect;
      const gCs = groupVis.cs;
      raw.groupBg = gCs.backgroundColor;
      if ((parsePxNumber(gCs.borderTopWidth) || 0) >= 0.5 && gCs.borderTopStyle !== 'none') {
        raw.border = gCs.borderTopColor;
      }
      raw.groupRadius = gCs.borderTopLeftRadius;

      const cssHints = extractNativeContainerCssHints(groupEl, contentHost);
      const layout = computeNativeLayoutMetrics(hostInnerRect, gRect, titleRect, cssHints);
      if (layout) {
        const prevLay = sampledNativeLayout || {};
        for (const k of Object.keys(layout)) {
          if (prevLay[k] !== layout[k]) {
            layoutChanged = true;
            break;
          }
        }
        sampledNativeLayout = layout;
      }

      // Sample section title above groupEl (handles direct sibling, parent sibling, heading tags, or header above card)
      const findSectionHeading = () => {
        const inspectHeading = (el) => {
          if (!el || el === titleEl) return null;
          const vis = isVisibleNativeNode(el);
          if (!vis) return null;
          if (titleEl && (el.contains(titleEl) || titleEl.contains(el))) return null;
          if (el.contains(groupEl) || groupEl.contains(el)) return null;
          if (el.querySelector('button, input, select, [role="switch"]')) return null;
          const txt = normalizeLabelText(el.textContent);
          if (!txt || txt.length > 42) return null;
          if (vis.rect.height <= 0 || vis.rect.height > 36) return null;
          return { el, vis };
        };

        const directChecks = [
          groupEl.previousElementSibling,
          groupEl.parentElement && groupEl.parentElement.previousElementSibling
        ];
        for (let i = 0; i < directChecks.length; i++) {
          const cand = directChecks[i];
          const hit = inspectHeading(cand);
          if (hit) return hit;
          if (cand && cand.firstElementChild) {
            const childHit = inspectHeading(cand.firstElementChild);
            if (childHit) return childHit;
          }
        }

        const semHeadings = contentHost.querySelectorAll('h2, h3, h4, [role="heading"]');
        for (let i = 0; i < semHeadings.length; i++) {
          const hit = inspectHeading(semHeadings[i]);
          if (hit) return hit;
        }

        const aboveNodes = contentHost.querySelectorAll('div, p, span, label');
        for (let i = 0; i < aboveNodes.length; i++) {
          const hit = inspectHeading(aboveNodes[i]);
          if (!hit) continue;
          const nr = hit.vis.rect;
          const dist = gRect.top - nr.bottom;
          if (dist >= 0 && dist <= 24 && Math.abs(nr.left - gRect.left) <= 16) {
            return hit;
          }
        }
        return null;
      };

      const secFound = findSectionHeading();
      if (secFound) {
        const pCs = secFound.vis.cs;
        raw.secSize = pCs.fontSize;
        raw.secWeight = pCs.fontWeight;
        raw.secLh = pCs.lineHeight;
        raw.secColor = pCs.color;
        raw.secLs = pCs.letterSpacing;
        raw.secTt = pCs.textTransform;
        const gap = Math.round(gRect.top - secFound.vis.rect.bottom);
        if (gap >= 4 && gap <= 20) raw.secGap = gap + 'px';
      }

      // Sample first row padding, divider, label & description typography inside groupEl
      const rows = groupEl.children;
      const r0Vis = rows.length >= 1 ? isVisibleNativeNode(rows[0]) : null;
      if (r0Vis) {
        const r0Cs = r0Vis.cs;
        raw.rowPadX = r0Cs.paddingLeft;
        raw.rowPadY = r0Cs.paddingTop;
        const r1Vis = rows.length >= 2 ? isVisibleNativeNode(rows[1]) : null;
        if (r1Vis) {
          const r1Cs = r1Vis.cs;
          if ((parsePxNumber(r1Cs.borderTopWidth) || 0) >= 0.5 && r1Cs.borderTopStyle !== 'none') {
            raw.divider = r1Cs.borderTopColor;
          }
        }
        const textNodes = [];
        const tw = document.createTreeWalker(rows[0], NodeFilter.SHOW_TEXT);
        let tn;
        while ((tn = tw.nextNode()) && textNodes.length < 4) {
          const txt = normalizeLabelText(tn.nodeValue);
          if (!txt) continue;
          const pe = tn.parentElement;
          if (!pe || (pe.closest && pe.closest('button, [role="switch"], [role="radiogroup"], [role="tablist"], select'))) continue;
          textNodes.push(pe);
        }
        if (textNodes.length >= 1) {
          const lCs = getComputedStyle(textNodes[0]);
          raw.labelSize = lCs.fontSize;
          raw.labelWeight = lCs.fontWeight;
          raw.labelLh = lCs.lineHeight;
          if (!raw.fg) raw.fg = lCs.color;
        }
        if (textNodes.length >= 2) {
          const dCs = getComputedStyle(textNodes[1]);
          raw.descSize = dCs.fontSize;
          raw.descWeight = dCs.fontWeight;
          raw.descLh = dCs.lineHeight;
          if (!raw.muted) raw.muted = dCs.color;
        }
      }
    } else if (titleRect) {
      const parentBox = titleEl && titleEl.parentElement && titleEl.parentElement !== contentHost
        ? titleEl.parentElement
        : titleEl;
      if (parentBox) {
        const pRect = parentBox.getBoundingClientRect();
        const cssHints = extractNativeContainerCssHints(parentBox, contentHost);
        const layout = computeNativeLayoutMetrics(hostInnerRect, pRect, titleRect, cssHints);
        if (layout) {
          const prevLay = sampledNativeLayout || {};
          for (const k of Object.keys(layout)) {
            if (prevLay[k] !== layout[k]) {
              layoutChanged = true;
              break;
            }
          }
          sampledNativeLayout = layout;
        }
      }
    }

    // Helper: inspect the actual inner text element inside a button (captures color/weight/opacity even when child <span> overrides button styles)
    const getVisibleTextStyle = (el) => {
      const baseCs = getComputedStyle(el);
      let textEl = el;
      try {
        const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        let tn;
        while ((tn = tw.nextNode())) {
          if (normalizeLabelText(tn.nodeValue) && tn.parentElement) {
            textEl = tn.parentElement;
            break;
          }
        }
      } catch (_) {}
      const textCs = textEl === el ? baseCs : getComputedStyle(textEl);
      const opA = parseFloat(baseCs.opacity);
      const opB = parseFloat(textCs.opacity);
      const effOp = (Number.isFinite(opA) ? opA : 1) * (textEl === el ? 1 : (Number.isFinite(opB) ? opB : 1));
      return {
        color: textCs.color || baseCs.color,
        fontWeight: textCs.fontWeight || baseCs.fontWeight,
        fontSize: textCs.fontSize || baseCs.fontSize,
        opacity: Math.round(Math.max(0, Math.min(1, effOp)) * 1000) / 1000
      };
    };

    // 3. Sample neutral native segmented controls (e.g. "排队发送 | 立即发送" / "Enter | Ctrl+Enter")
    // Strictly rejects chromatic/blue option chip groups on other Settings tabs so they never pollute Launcher segmented pills.
    const segButtonsSet = new Set();
    const visCache = new Map();
    const getVisCached = (el) => {
      if (visCache.has(el)) return visCache.get(el);
      const v = isVisibleNativeNode(el);
      visCache.set(el, v);
      return v;
    };
    const allBtns = Array.from(contentHost.querySelectorAll('button')).filter((b) => Boolean(getVisCached(b)));

    const findNativeSegmentedControl = () => {
      const candidates = [];
      const seenTracks = new Set();
      const pushCandidate = (track, buttons) => {
        if (!track || seenTracks.has(track)) return;
        seenTracks.add(track);
        buttons.forEach((b) => segButtonsSet.add(b));
        candidates.push({ track, buttons });
      };

      const semantic = contentHost.querySelectorAll('[role="radiogroup"], [role="tablist"]');
      for (let i = 0; i < semantic.length; i++) {
        const el = semantic[i];
        if (!getVisCached(el)) continue;
        const btns = Array.from(el.querySelectorAll('button, [role="radio"], [role="tab"]')).filter((b) => Boolean(getVisCached(b)));
        if (btns.length >= 2 && btns.length <= 5) {
          const textBtns = btns.filter((b) => normalizeLabelText(b.textContent).length > 0);
          if (textBtns.length >= 2) pushCandidate(el, textBtns);
        }
      }

      const byParent = new Map();
      for (let i = 0; i < allBtns.length; i++) {
        const b = allBtns[i];
        if (b.getAttribute('role') === 'switch') continue;
        const txt = normalizeLabelText(b.textContent);
        if (!txt || txt.length > 22) continue;
        const p = b.parentElement;
        if (!p || !getVisCached(p)) continue;
        let arr = byParent.get(p);
        if (!arr) { arr = []; byParent.set(p, arr); }
        arr.push(b);
      }
      for (const [track, btns] of byParent.entries()) {
        if (btns.length < 2 || btns.length > 5) continue;
        const tVis = getVisCached(track);
        if (!tVis) continue;
        const tCs = tVis.cs;
        const disp = (tCs.display || '').toLowerCase();
        if (!disp.includes('flex') && !disp.includes('grid')) continue;
        const hasBg = tCs.backgroundColor && tCs.backgroundColor !== 'transparent' && tCs.backgroundColor !== 'rgba(0, 0, 0, 0)';
        const hasBorder = (parsePxNumber(tCs.borderTopWidth) || 0) >= 0.5 && tCs.borderTopStyle !== 'none';
        if (!hasBg && !hasBorder) continue;
        const tr = tVis.rect;
        if (tr.height >= 24 && tr.height <= 44 && tr.width <= 380) {
          pushCandidate(track, btns);
        }
      }

      for (let c = 0; c < candidates.length; c++) {
        const { track, buttons } = candidates[c];
        const tVis = getVisCached(track);
        const tCs = tVis ? tVis.cs : getComputedStyle(track);
        const isDistinctSelected = (b) => {
          if (b.getAttribute('aria-checked') === 'true' ||
              b.getAttribute('aria-selected') === 'true' ||
              b.getAttribute('aria-pressed') === 'true' ||
              b.getAttribute('data-active') === '1' ||
              b.getAttribute('data-active') === 'true' ||
              b.getAttribute('data-state') === 'checked' ||
              b.getAttribute('data-state') === 'on' ||
              b.getAttribute('data-state') === 'active') {
            return true;
          }
          try {
            const bVis = getVisCached(b);
            const bBg = (bVis ? bVis.cs : getComputedStyle(b)).backgroundColor;
            if (bBg && bBg !== 'transparent' && bBg !== 'rgba(0, 0, 0, 0)' && bBg !== tCs.backgroundColor) {
              return true;
            }
          } catch (_) {}
          return false;
        };

        let activeBtn = null;
        let inactiveBtn = null;
        for (let i = 0; i < buttons.length; i++) {
          const b = buttons[i];
          if (isDistinctSelected(b)) {
            if (!activeBtn) activeBtn = b;
          } else if (!inactiveBtn) {
            inactiveBtn = b;
          }
        }
        if (!activeBtn) {
          for (let i = 0; i < buttons.length; i++) {
            if (isElementSelectedOption(buttons[i])) {
              activeBtn = buttons[i];
              break;
            }
          }
        }
        if (!activeBtn) continue;

        const aVis = getVisCached(activeBtn);
        const aCs = aVis ? aVis.cs : getComputedStyle(activeBtn);
        const aTxt = getVisibleTextStyle(activeBtn);
        const activeBorder = ((parsePxNumber(aCs.borderTopWidth) || 0) >= 0.5 && aCs.borderTopStyle !== 'none')
          ? aCs.borderTopColor
          : 'transparent';

        if (!isNeutralSegmentedControlStyle({
          trackBg: tCs.backgroundColor,
          activeBg: aCs.backgroundColor,
          activeBorder,
          activeFg: aTxt.color,
          polarity
        })) {
          continue;
        }
        return { track, buttons, activeBtn, inactiveBtn, tCs, aCs, aTxt, activeBorder };
      }
      return null;
    };

    const segFound = findNativeSegmentedControl();
    if (segFound) {
      const { buttons, activeBtn, inactiveBtn, tCs, aCs, aTxt, activeBorder } = segFound;
      raw.segBg = tCs.backgroundColor;
      if ((parsePxNumber(tCs.borderTopWidth) || 0) >= 0.5 && tCs.borderTopStyle !== 'none') {
        raw.segBorder = tCs.borderTopColor;
      }
      raw.segRadius = tCs.borderTopLeftRadius;
      raw.segPadY = tCs.paddingTop;
      raw.segPadX = tCs.paddingLeft;
      if (tCs.columnGap && tCs.columnGap !== 'normal') raw.segGap = tCs.columnGap;
      else if (tCs.gap && tCs.gap !== 'normal') raw.segGap = tCs.gap;

      const refBtn = activeBtn || buttons[0];
      if (refBtn) {
        const rVis = getVisCached(refBtn);
        const bCs = rVis ? rVis.cs : getComputedStyle(refBtn);
        const br = rVis ? rVis.rect : refBtn.getBoundingClientRect();
        raw.segBtnH = Math.round(br.height) + 'px';
        raw.segBtnPadX = bCs.paddingLeft;
        raw.segBtnRadius = bCs.borderTopLeftRadius;
        raw.segBtnSize = bCs.fontSize;
        raw.segBtnWeight = bCs.fontWeight;
      }
      if (activeBtn) {
        raw.segActiveBg = aCs.backgroundColor;
        raw.segActiveFg = aTxt.color;
        raw.segActiveWeight = aTxt.fontWeight;
        raw.segActiveShadow = aCs.boxShadow;
        raw.segActiveBorder = activeBorder;
      }
      if (inactiveBtn) {
        const iTxt = getVisibleTextStyle(inactiveBtn);
        raw.segInactiveFg = iTxt.color;
        raw.segInactiveWeight = iTxt.fontWeight;
        if (iTxt.opacity < 0.99) {
          raw.segInactiveOpacity = String(iTxt.opacity);
        }
      }
    }

    // 4. Sample neutral standalone action button inside contentHost (excluding segmented controls, switches & chromatic primary CTAs)
    for (let i = 0; i < allBtns.length; i++) {
      const b = allBtns[i];
      if (b.getAttribute('role') === 'switch' || segButtonsSet.has(b)) continue;
      if (b.closest && b.closest('[role="radiogroup"], [role="tablist"]')) continue;
      const txt = normalizeLabelText(b.textContent);
      if (!txt || txt.length > 24) continue;
      const bVis = getVisCached(b);
      if (!bVis) continue;
      const br = bVis.rect;
      if (br.height < 24 || br.height > 38 || br.width < 36 || br.width > 180) continue;
      const bCs = bVis.cs;
      const hasBg = bCs.backgroundColor && bCs.backgroundColor !== 'transparent' && bCs.backgroundColor !== 'rgba(0, 0, 0, 0)';
      const hasBorder = (parsePxNumber(bCs.borderTopWidth) || 0) >= 0.5 && bCs.borderTopStyle !== 'none';
      if (!hasBg && !hasBorder) continue;
      if (hasBg) {
        const bgRgb = parseSimpleRgb(bCs.backgroundColor);
        if (!bgRgb || (bgRgb.a > 0.05 && (Math.max(bgRgb.r, bgRgb.g, bgRgb.b) - Math.min(bgRgb.r, bgRgb.g, bgRgb.b)) > 14)) {
          continue;
        }
      }
      const bTxt = getVisibleTextStyle(b);
      raw.pillBg = bCs.backgroundColor;
      if (hasBorder) raw.pillBorder = bCs.borderTopColor;
      raw.pillFg = bTxt.color;
      if (bTxt.opacity < 0.99) raw.pillOpacity = String(bTxt.opacity);
      raw.pillRadius = bCs.borderTopLeftRadius;
      raw.pillSize = bTxt.fontSize;
      raw.pillWeight = bTxt.fontWeight;
      raw.pillHeight = Math.round(br.height) + 'px';
      raw.pillPadX = bCs.paddingLeft;
      break;
    }

    // 5. Sample native switches (dimensions, thumb, shadow, on/off background colors)
    const switches = contentHost.querySelectorAll('[role="switch"]');
    for (let i = 0; i < switches.length; i++) {
      const sw = switches[i];
      const swVis = getVisCached(sw);
      if (!swVis) continue;
      const swRect = swVis.rect;
      const swCs = swVis.cs;
      const checked = sw.getAttribute('aria-checked') === 'true' || sw.getAttribute('data-state') === 'checked';
      if (!raw.swW && swRect.width >= 28 && swRect.width <= 52 && swRect.height >= 16 && swRect.height <= 28) {
        const w = Math.round(swRect.width);
        const h = Math.round(swRect.height);
        raw.swW = w + 'px';
        raw.swH = h + 'px';
        raw.swRadius = swCs.borderTopLeftRadius;
        const thumbEl = sw.querySelector('span, div');
        const thumbVis = thumbEl ? isVisibleNativeNode(thumbEl) : null;
        if (thumbVis) {
          const tr = thumbVis.rect;
          const tCs = thumbVis.cs;
          const td = Math.round(Math.min(tr.width, tr.height));
          if (td >= 11 && td < h) {
            const pad = Math.max(1, Math.round((h - td) / 2));
            const travel = Math.max(10, w - td - pad * 2);
            raw.swThumb = td + 'px';
            raw.swPad = pad + 'px';
            raw.swTravel = travel + 'px';
            raw.swThumbBg = tCs.backgroundColor;
            if (tCs.boxShadow) raw.swThumbShadow = tCs.boxShadow;
          }
        }
      }
      if (swCs.backgroundColor && swCs.backgroundColor !== 'transparent' && swCs.backgroundColor !== 'rgba(0, 0, 0, 0)') {
        if (checked && !raw.switchOn) raw.switchOn = swCs.backgroundColor;
        if (!checked && !raw.switchOff) raw.switchOff = swCs.backgroundColor;
      }
    }

    // 6. Sample native sliders ([role="slider"] or input[type="range"]) when present
    const sliders = contentHost.querySelectorAll('[role="slider"], input[type="range"]');
    for (let i = 0; i < sliders.length; i++) {
      const sl = sliders[i];
      const slVis = isVisibleNativeNode(sl);
      if (!slVis) continue;
      const isOpaqueBg = (c) => Boolean(c && c !== 'transparent' && c !== 'rgba(0, 0, 0, 0)');
      let sliderRoot = sl;
      if (sl.getAttribute('role') === 'slider') {
        const tr = slVis.rect;
        const tCs = slVis.cs;
        const td = Math.round(Math.min(tr.width, tr.height));
        if (td >= 10 && td <= 20) raw.sliderThumb = td + 'px';
        if (isOpaqueBg(tCs.backgroundColor)) raw.sliderFill = tCs.backgroundColor;
        let p = sl.parentElement;
        for (let d = 0; d < 3 && p && p !== contentHost; d++) {
          const pr = p.getBoundingClientRect();
          if (pr.width >= 80 && pr.width <= 220 && pr.height <= 36) {
            sliderRoot = p;
            break;
          }
          p = p.parentElement;
        }
        const rr = sliderRoot === sl ? slVis.rect : sliderRoot.getBoundingClientRect();
        if (rr.width >= 80 && rr.width <= 220) {
          raw.sliderW = Math.round(rr.width) + 'px';
          const parts = sliderRoot.querySelectorAll('span, div');
          for (let j = 0; j < parts.length; j++) {
            const pt = parts[j];
            if (pt === sl) continue;
            const ptVis = isVisibleNativeNode(pt);
            if (!ptVis) continue;
            const ptr = ptVis.rect;
            const ptCs = ptVis.cs;
            if (ptr.height >= 3 && ptr.height <= 10 && ptr.width >= rr.width * 0.72) {
              raw.sliderTrackH = Math.round(ptr.height) + 'px';
              if (isOpaqueBg(ptCs.backgroundColor) && ptCs.backgroundColor !== raw.sliderFill && !raw.sliderTrackBg) {
                raw.sliderTrackBg = ptCs.backgroundColor;
              }
              const fillChild = pt.firstElementChild;
              const fillVis = fillChild ? isVisibleNativeNode(fillChild) : null;
              if (fillVis) {
                const fCs = fillVis.cs;
                if (isOpaqueBg(fCs.backgroundColor) && !raw.sliderFill) {
                  raw.sliderFill = fCs.backgroundColor;
                }
              }
            }
          }
        }
      } else {
        const sr = slVis.rect;
        if (sr.width >= 80 && sr.width <= 220) {
          raw.sliderW = Math.round(sr.width) + 'px';
        }
      }

      const rootRect = sliderRoot === sl ? slVis.rect : sliderRoot.getBoundingClientRect();
      const valSib = sliderRoot.nextElementSibling;
      const valVis = valSib ? isVisibleNativeNode(valSib) : null;
      if (valVis) {
        const vTxt = normalizeLabelText(valSib.textContent);
        if (vTxt && vTxt.length <= 12 && /\d/.test(vTxt)) {
          const vCs = valVis.cs;
          const vr = valVis.rect;
          raw.sliderValSize = vCs.fontSize;
          raw.sliderValWeight = vCs.fontWeight;
          raw.sliderValColor = vCs.color;
          raw.sliderValFont = vCs.fontFamily;
          if (vCs.fontVariantNumeric) raw.sliderValFvn = vCs.fontVariantNumeric;
          const gap = Math.round(vr.left - rootRect.right);
          if (gap >= 6 && gap <= 20) raw.sliderGap = gap + 'px';
        }
      }
      break;
    }

    const clean = sanitizeNativeStyleTokens(raw);
    const typoKeys = [
      'fontFamily', 'titleSize', 'titleWeight', 'titleLh', 'subSize',
      'secSize', 'secWeight', 'secLh', 'secGap', 'secLs', 'secTt',
      'labelSize', 'labelWeight', 'labelLh', 'descSize', 'descWeight', 'descLh',
      'groupRadius', 'rowPadX', 'rowPadY',
      'pillRadius', 'pillSize', 'pillWeight', 'pillHeight', 'pillPadX', 'pillOpacity',
      'segRadius', 'segPadY', 'segPadX', 'segGap', 'segBtnH', 'segBtnPadX', 'segBtnRadius',
      'segBtnSize', 'segBtnWeight', 'segActiveWeight', 'segInactiveWeight', 'segInactiveOpacity',
      'swW', 'swH', 'swRadius', 'swThumb', 'swPad', 'swTravel', 'swThumbShadow',
      'sliderW', 'sliderTrackH', 'sliderThumb', 'sliderGap', 'sliderValSize', 'sliderValWeight',
      'sliderValFont', 'sliderValFvn'
    ];
    const prevTypo = sampledNativeTypography || {};
    const nextTypo = Object.assign({}, prevTypo);
    let typoChanged = false;
    for (let i = 0; i < typoKeys.length; i++) {
      const k = typoKeys[i];
      if (clean[k] && nextTypo[k] !== clean[k]) {
        nextTypo[k] = clean[k];
        typoChanged = true;
      }
    }
    if (typoChanged) sampledNativeTypography = nextTypo;

    const colorKeys = [
      'fg', 'muted', 'secColor', 'groupBg', 'border', 'divider',
      'pillBg', 'pillBorder', 'pillFg',
      'segBg', 'segBorder', 'segActiveBg', 'segActiveBorder', 'segActiveFg', 'segInactiveFg', 'segActiveShadow',
      'switchOff', 'switchOn', 'swThumbBg',
      'sliderFill', 'sliderTrackBg', 'sliderValColor'
    ];
    const prevColors = sampledNativeColors[polarity] || {};
    const nextColors = Object.assign({}, prevColors);
    let colorChanged = false;
    for (let i = 0; i < colorKeys.length; i++) {
      const k = colorKeys[i];
      if (clean[k] && nextColors[k] !== clean[k]) {
        nextColors[k] = clean[k];
        colorChanged = true;
      }
    }
    if (colorChanged) sampledNativeColors[polarity] = nextColors;
    if (layoutChanged || typoChanged || colorChanged) {
      sampledTokensVersion++;
    }
  }

  function applyNativeSettingsTokens(pane, polarity) {
    if (!pane || !pane.style) return;
    const tokensKey = polarity + '|' + sampledTokensVersion;
    if (pane.__lastAppliedTokensKey === tokensKey) return;
    pane.__lastAppliedTokensKey = tokensKey;
    const setOrClear = (prop, val) => {
      if (val) pane.style.setProperty(prop, val);
      else pane.style.removeProperty(prop);
    };

    const lay = sampledNativeLayout || {};
    setOrClear('--agl-inner-max-w', lay.maxWidth);
    setOrClear('--agl-inner-ml', lay.marginLeft);
    setOrClear('--agl-inner-mr', lay.marginRight);
    setOrClear('--agl-inner-pt', lay.paddingTop);
    setOrClear('--agl-inner-pr', lay.paddingRight);
    setOrClear('--agl-inner-pl', lay.paddingLeft);

    const ty = sampledNativeTypography || {};
    setOrClear('--agl-font-family', ty.fontFamily);
    setOrClear('--agl-title-size', ty.titleSize);
    setOrClear('--agl-title-weight', ty.titleWeight);
    setOrClear('--agl-title-lh', ty.titleLh);
    setOrClear('--agl-sub-size', ty.subSize);
    setOrClear('--agl-sec-size', ty.secSize);
    setOrClear('--agl-sec-weight', ty.secWeight);
    setOrClear('--agl-sec-lh', ty.secLh);
    setOrClear('--agl-sec-gap', ty.secGap);
    setOrClear('--agl-sec-ls', ty.secLs);
    setOrClear('--agl-sec-tt', ty.secTt);
    setOrClear('--agl-label-size', ty.labelSize);
    setOrClear('--agl-label-weight', ty.labelWeight);
    setOrClear('--agl-label-lh', ty.labelLh);
    setOrClear('--agl-desc-size', ty.descSize);
    setOrClear('--agl-desc-weight', ty.descWeight);
    setOrClear('--agl-desc-lh', ty.descLh);
    setOrClear('--agl-group-radius', ty.groupRadius);
    setOrClear('--agl-row-px', ty.rowPadX);
    setOrClear('--agl-row-py', ty.rowPadY);
    setOrClear('--agl-pill-radius', ty.pillRadius);
    setOrClear('--agl-pill-size', ty.pillSize);
    setOrClear('--agl-pill-weight', ty.pillWeight);
    setOrClear('--agl-pill-h', ty.pillHeight);
    setOrClear('--agl-pill-px', ty.pillPadX);
    setOrClear('--agl-pill-opacity', ty.pillOpacity);
    setOrClear('--agl-seg-radius', ty.segRadius);
    setOrClear('--agl-seg-pad-y', ty.segPadY);
    setOrClear('--agl-seg-pad-x', ty.segPadX);
    setOrClear('--agl-seg-gap', ty.segGap);
    setOrClear('--agl-seg-btn-h', ty.segBtnH);
    setOrClear('--agl-seg-btn-px', ty.segBtnPadX);
    setOrClear('--agl-seg-btn-radius', ty.segBtnRadius);
    setOrClear('--agl-seg-btn-size', ty.segBtnSize);
    setOrClear('--agl-seg-btn-weight', ty.segBtnWeight);
    setOrClear('--agl-seg-active-weight', ty.segActiveWeight);
    setOrClear('--agl-seg-inactive-weight', ty.segInactiveWeight);
    setOrClear('--agl-seg-inactive-opacity', ty.segInactiveOpacity);
    setOrClear('--agl-sw-w', ty.swW);
    setOrClear('--agl-sw-h', ty.swH);
    setOrClear('--agl-sw-radius', ty.swRadius);
    setOrClear('--agl-sw-thumb', ty.swThumb);
    setOrClear('--agl-sw-pad', ty.swPad);
    setOrClear('--agl-sw-travel', ty.swTravel);
    setOrClear('--agl-sw-thumb-shadow', ty.swThumbShadow);
    setOrClear('--agl-slider-w', ty.sliderW);
    setOrClear('--agl-slider-track-h', ty.sliderTrackH);
    setOrClear('--agl-slider-thumb', ty.sliderThumb);
    setOrClear('--agl-slider-gap', ty.sliderGap);
    setOrClear('--agl-slider-val-size', ty.sliderValSize);
    setOrClear('--agl-slider-val-weight', ty.sliderValWeight);
    setOrClear('--agl-slider-val-font', ty.sliderValFont);
    setOrClear('--agl-slider-val-fvn', ty.sliderValFvn);

    const col = sampledNativeColors[polarity] || {};
    const accent = col.switchOn || col.sliderFill;
    const pillFgRest = (col.pillFg && col.fg && col.pillFg === col.fg && !ty.pillOpacity)
      ? null
      : col.pillFg;
    setOrClear('--agl-fg', col.fg);
    setOrClear('--agl-muted', col.muted);
    setOrClear('--agl-sec-color', col.secColor);
    setOrClear('--agl-group-bg', col.groupBg);
    setOrClear('--agl-card-bg', col.groupBg);
    setOrClear('--agl-border', col.border);
    setOrClear('--agl-divider', col.divider || col.border);
    setOrClear('--agl-pill-bg', col.pillBg);
    setOrClear('--agl-pill-border', col.pillBorder);
    setOrClear('--agl-pill-fg', pillFgRest);
    setOrClear('--agl-pill-hover-fg', col.fg);
    setOrClear('--agl-seg-bg', col.segBg);
    setOrClear('--agl-seg-border', col.segBorder);
    setOrClear('--agl-seg-active-bg', col.segActiveBg);
    setOrClear('--agl-seg-active-border', col.segActiveBorder);
    setOrClear('--agl-seg-active-fg', col.segActiveFg);
    setOrClear('--agl-seg-inactive-fg', col.segInactiveFg);
    setOrClear('--agl-seg-active-shadow', col.segActiveShadow);
    setOrClear('--agl-switch-off', col.switchOff);
    setOrClear('--agl-switch-on', col.switchOn || col.sliderFill);
    setOrClear('--agl-accent', accent);
    setOrClear('--agl-sw-thumb-bg', col.swThumbBg);
    setOrClear('--agl-slider-fill', col.sliderFill || col.switchOn);
    setOrClear('--agl-slider-track-bg', col.sliderTrackBg || col.switchOff);
    setOrClear('--agl-slider-val-color', col.sliderValColor || col.fg);
  }

  function activateLauncherTab(skipSample) {
    if (!activeDialog || !activeNavItem || !activePane) return;
    // Sample live native Settings layout/typography/colors right BEFORE hiding the native pane.
    if (skipSample !== true && !isLauncherTabActive && activeContentHost) {
      sampleNativeSettingsStyles(activeContentHost);
    }
    isLauncherTabActive = true;
    activeDialog.setAttribute('data-aglaunch-settings-active', '1');
    activeNavItem.setAttribute('data-active', '1');
    activeNavItem.setAttribute('aria-selected', 'true');
    if (state.skin.imagePath && !state.skinImageDataUrl) {
      sendLauncherMsg({ type: 'skin:ensure-image' });
    }
    syncSettingsPaneUI();
    scheduleSyncPaneMaxHeight();
  }

  function deactivateLauncherTab() {
    isLauncherTabActive = false;
    if (activeDialog && activeDialog.isConnected) {
      activeDialog.removeAttribute('data-aglaunch-settings-active');
    }
    if (activeNavItem && activeNavItem.isConnected) {
      activeNavItem.removeAttribute('data-active');
      activeNavItem.setAttribute('aria-selected', 'false');
    }
  }

  function resetSettingsSession() {
    deactivateLauncherTab();
    clearSessionTimers();
    savedNativeAppearance = null;
    if (pendingAppearanceSyncTimer) {
      clearTimeout(pendingAppearanceSyncTimer);
      pendingAppearanceSyncTimer = null;
    }
    if (checkTimer) {
      clearTimeout(checkTimer);
      checkTimer = null;
    }
    if (paneHeightRaf) {
      cancelAnimationFrame(paneHeightRaf);
      paneHeightRaf = 0;
    }
    activeDialog = null;
    activeSidebarRoot = null;
    activeNavContainer = null;
    activeContentHost = null;
    activeNavItem = null;
    activePane = null;
    lastSampledTabSig = '';
  }

  function inspectSidebarClickTarget(target, sidebarRoot, navContainer) {
    const el = target && target.nodeType === 1 ? target : (target && target.parentElement);
    if (!el) return null;
    const clickedLauncherNav = Boolean(el.closest && el.closest(`[${NAV_ATTR}="1"]`));
    if (clickedLauncherNav) {
      return {
        clickedLauncherNav: true,
        clickedInteractiveItem: false,
        clickedNavContainerChild: false,
        clickedPointerItem: false
      };
    }

    const interactiveSel = 'button, a, [role="tab"], [role="menuitem"], [role="option"], [role="treeitem"], [role="button"], [tabindex]';
    const interactive = el.closest ? el.closest(interactiveSel) : null;
    const clickedInteractiveItem = Boolean(
      interactive &&
      sidebarRoot &&
      sidebarRoot.contains(interactive) &&
      interactive !== sidebarRoot
    );

    const clickedNavContainerChild = Boolean(
      navContainer &&
      navContainer.contains(el) &&
      el !== navContainer
    );

    let clickedPointerItem = false;
    if (!clickedInteractiveItem && !clickedNavContainerChild && sidebarRoot) {
      let cur = el;
      for (let d = 0; d < 6 && cur && cur !== sidebarRoot && cur !== document.body; d++) {
        try {
          if (getComputedStyle(cur).cursor === 'pointer') {
            clickedPointerItem = true;
            break;
          }
        } catch (_) {}
        cur = cur.parentElement;
      }
    }

    return {
      clickedLauncherNav,
      clickedInteractiveItem,
      clickedNavContainerChild,
      clickedPointerItem
    };
  }

  function clearPendingOpenLauncherTab() {
    pendingOpenLauncherTab = false;
    if (pendingOpenLauncherTimer) {
      clearTimeout(pendingOpenLauncherTimer);
      pendingOpenLauncherTimer = null;
    }
    if (openLauncherRetryTimer) {
      clearTimeout(openLauncherRetryTimer);
      openLauncherRetryTimer = null;
    }
  }

  function scheduleOpenLauncherRetry() {
    if (openLauncherRetryTimer) {
      clearTimeout(openLauncherRetryTimer);
      openLauncherRetryTimer = null;
    }
    openLauncherRetryTimer = setTimeout(() => {
      openLauncherRetryTimer = null;
      if (!ensureInjectedIntoSettings()) {
        openLauncherRetryTimer = setTimeout(() => {
          openLauncherRetryTimer = null;
          ensureInjectedIntoSettings();
        }, 260);
      }
    }, 120);
  }

  function ensureInjectedIntoSettings(activateNow) {
    const ctx = findSettingsContext();
    if (!ctx) {
      // A still-attached dialog that is momentarily too small (animation, narrow window) keeps its session.
      if (activeDialog && activeDialog.isConnected && activeNavContainer && activeNavContainer.isConnected && activeContentHost && activeContentHost.isConnected) return false;
      if (activeDialog || isLauncherTabActive) {
        resetSettingsSession();
      }
      return false;
    }

    ensureStyles();

    const { dialog, sidebarRoot, navContainer, browserNavItem, templateSibling, contentHost, activeBg, activeColor } = ctx;
    if (activeDialog && activeDialog !== dialog) {
      resetSettingsSession();
    }
    activeDialog = dialog;
    activeSidebarRoot = sidebarRoot || navContainer;
    activeNavContainer = navContainer;
    activeContentHost = contentHost;
    if (activeSidebarRoot) {
      activeSidebarRoot.setAttribute(SIDEBAR_ROOT_ATTR, '1');
    }
    navContainer.setAttribute('data-aglaunch-nav-container', '1');
    contentHost.setAttribute('data-aglaunch-content-host', '1');
    preserveNativeCloseButton(contentHost);

    const clickHost = activeSidebarRoot || navContainer;
    if (clickHost && !clickHost.__aglSidebarClickBound) {
      clickHost.__aglSidebarClickBound = true;
      clickHost.addEventListener('click', (ev) => {
        if (suppressNavDeactivate || !isLauncherTabActive) return;
        const meta = inspectSidebarClickTarget(ev.target, clickHost, activeNavContainer);
        if (meta && shouldDeactivateOnSidebarClick(Object.assign({
          suppressNavDeactivate,
          isLauncherTabActive
        }, meta))) {
          deactivateLauncherTab();
        }
      }, true);
    }

    let navItem = navContainer.querySelector(`[${NAV_ATTR}="1"]`);
    if (!navItem) {
      navItem = buildNavItemFromTemplate(templateSibling, activeBg, activeColor);
      browserNavItem.parentNode.insertBefore(navItem, browserNavItem.nextSibling);
    } else if (navItem.previousElementSibling !== browserNavItem) {
      browserNavItem.parentNode.insertBefore(navItem, browserNavItem.nextSibling);
    }
    activeNavItem = navItem;

    let pane = contentHost.querySelector('#' + PANE_ID);
    if (!pane) {
      pane = buildSettingsPane();
      contentHost.appendChild(pane);
    }
    activePane = pane;

    let sampledNow = false;
    if (!isLauncherTabActive) {
      const headingEl = contentHost.querySelector('h1, h2');
      const dprKey = Math.round((window.devicePixelRatio || 1) * 100);
      const tabSig = (detectThemeDark() ? 'd' : 'l') + '|' +
        (headingEl ? normalizeLabelText(headingEl.textContent) : '') + '|' +
        contentHost.childElementCount + '|' +
        Math.round(contentHost.clientWidth || 0) + '|' + dprKey;
      if (tabSig !== lastSampledTabSig) {
        lastSampledTabSig = tabSig;
        sampleNativeSettingsStyles(contentHost);
        sampledNow = true;
      }
    }

    if (pendingOpenLauncherTab || activateNow === true) {
      clearPendingOpenLauncherTab();
      activateLauncherTab(sampledNow);
    } else {
      if (isLauncherTabActive) {
        dialog.setAttribute('data-aglaunch-settings-active', '1');
        navItem.setAttribute('data-active', '1');
        scheduleSyncPaneMaxHeight();
      }
      syncSettingsPaneUI();
    }
    return true;
  }

  function scheduleSettingsCheck() {
    if (checkTimer) clearTimeout(checkTimer);
    checkTimer = setTimeout(() => {
      checkTimer = null;
      ensureInjectedIntoSettings();
    }, 90);
  }

  function openLauncherSettings() {
    if (ensureInjectedIntoSettings(true)) {
      return;
    }
    pendingOpenLauncherTab = true;
    if (pendingOpenLauncherTimer) clearTimeout(pendingOpenLauncherTimer);
    pendingOpenLauncherTimer = setTimeout(() => {
      pendingOpenLauncherTimer = null;
      pendingOpenLauncherTab = false;
    }, 2500);
    const settingsBtn = document.querySelector(
      'button[aria-label="Settings"], button[aria-label="设置"], button[title="Settings"], button[title="设置"], [role="button"][aria-label="Settings"], [role="button"][aria-label="设置"]'
    ) || findSidebarSettingsButton();
    if (settingsBtn) {
      settingsBtn.click();
    } else {
      const isMac = /mac/i.test(navigator.platform || '');
      const evInit = {
        key: ',',
        code: 'Comma',
        metaKey: isMac,
        ctrlKey: !isMac,
        bubbles: true,
        cancelable: true
      };
      document.dispatchEvent(new KeyboardEvent('keydown', evInit));
      window.dispatchEvent(new KeyboardEvent('keydown', evInit));
    }
    scheduleOpenLauncherRetry();
  }

  function findSidebarSettingsButton() {
    const buttons = document.querySelectorAll('button, [role="button"], a');
    for (let i = 0; i < buttons.length; i++) {
      const btn = buttons[i];
      if (!btn || btn.closest('[data-aglaunch-ui], [role="dialog"], [aria-modal="true"]')) continue;
      const txt = (btn.textContent || '').trim();
      if (txt === 'Settings' || txt === '设置') return btn;
      const aria = (btn.getAttribute('aria-label') || '').trim();
      const title = (btn.getAttribute('title') || '').trim();
      if (/^(?:Settings|设置)(?:\s*\(|$)/i.test(aria) || /^(?:Settings|设置)(?:\s*\(|$)/i.test(title)) {
        return btn;
      }
    }
    return null;
  }

  const APP_MENU_SKIP_SUBTREE_SEL = '[data-aglaunch-ui], .monaco-editor, .xterm, .cm-editor, pre, code, svg, main, [role="main"]';

  function getAppMenuItemLabel() {
    return state.i18n.enabled ? '启动器设置' : 'Launcher Settings';
  }

  function syncAppMenuItemsLabel() {
    const label = getAppMenuItemLabel();
    const items = document.querySelectorAll('[data-aglaunch-appmenu-item="1"]');
    for (let i = 0; i < items.length; i++) {
      const tw = document.createTreeWalker(items[i], NodeFilter.SHOW_TEXT);
      let tn;
      while ((tn = tw.nextNode())) {
        if ((tn.nodeValue || '').trim()) {
          tn.nodeValue = label;
          break;
        }
      }
    }
  }

  function findSettingsItemInMenuContainer(container) {
    if (!container) return null;
    const children = container.children || [];
    for (let i = 0; i < children.length; i++) {
      const ch = children[i];
      if (!ch || ch.getAttribute('data-aglaunch-appmenu-item') === '1') continue;
      const txt = (ch.textContent || '').replace(/\s+/g, ' ').trim();
      if (APP_MENU_SETTINGS_RE.test(txt)) return ch;
    }
    return null;
  }

  const APP_MENU_ROW_SEL = '[role="menuitem"], [role="menuitemradio"], [role="menuitemcheckbox"], [role="option"], button, a, li';
  const APP_MENU_VER_ANY_RE = /(?:^|\s)(?:Version|版本)\s*v?\d+(?:\.\d+)+/i;

  // The clickable row for a label: the nearest menu-item-like ancestor, otherwise the outermost
  // single-child wrapper (a row is whatever its siblings are the other menu entries of).
  function findAppMenuRow(el, root) {
    if (!el) return null;
    const semantic = el.closest ? el.closest(APP_MENU_ROW_SEL) : null;
    let row = semantic && semantic !== root && root.contains(semantic) ? semantic : el;
    for (let depth = 0; depth < 6 && row.parentElement && row.parentElement !== root && row.parentElement !== document.body; depth++) {
      if (row.parentElement.childElementCount !== 1) break;
      row = row.parentElement;
    }
    return row === root ? null : row;
  }

  function menuScopeHasVersion(row, root) {
    let scope = row.parentElement;
    for (let depth = 0; scope && depth < 4; depth++) {
      const txt = (scope.textContent || '').slice(0, 600);
      if (APP_MENU_VER_ANY_RE.test(txt)) return true;
      if (scope === root) break;
      scope = scope.parentElement;
    }
    return false;
  }

  function injectLauncherItemIntoMenuRoot(root) {
    if (!root || !root.isConnected) return false;
    if (root.querySelector && root.querySelector('[data-aglaunch-appmenu-item="1"]')) {
      syncAppMenuItemsLabel();
      return true;
    }
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode(n) {
        if (n.nodeType === 1) {
          try {
            if (n.matches && n.matches(APP_MENU_SKIP_SUBTREE_SEL)) {
              return NodeFilter.FILTER_REJECT;
            }
          } catch (_) {}
          return NodeFilter.FILTER_SKIP;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    let tn;
    let scannedTextNodes = 0;
    while (scannedTextNodes < 250 && (tn = tw.nextNode())) {
      scannedTextNodes++;
      const raw = (tn.nodeValue || '').trim();
      if (!APP_MENU_UPDATE_RE.test(raw)) continue;
      const updateRow = findAppMenuRow(tn.parentElement, root);
      if (!updateRow) continue;
      {
        const container = updateRow.parentElement;
        if (!container) continue;
        // Only the app menu carries "Version x.y.z"; it need not be the adjacent row
        // (groups, separators or hidden rows may sit in between).
        if (!menuScopeHasVersion(updateRow, root)) continue;

        if (container.querySelector('[data-aglaunch-appmenu-item="1"]')) {
          syncAppMenuItemsLabel();
          return true;
        }
        const item = updateRow.cloneNode(true);
        item.removeAttribute('id');
        item.setAttribute('data-aglaunch-appmenu-item', '1');
        item.setAttribute('data-aglaunch-ui', '1');
        item.setAttribute('data-agzh-skip', '1');
        item.removeAttribute('disabled');
        item.removeAttribute('aria-disabled');
        item.removeAttribute('data-disabled');
        if (item.classList) item.classList.remove('pointer-events-none');
        item.style.pointerEvents = 'auto';
        item.style.cursor = 'pointer';

        const disabledNodes = item.querySelectorAll('.pointer-events-none, [disabled], [aria-disabled], [data-disabled]');
        for (let k = 0; k < disabledNodes.length; k++) {
          const d = disabledNodes[k];
          if (d.classList) d.classList.remove('pointer-events-none');
          d.removeAttribute('disabled');
          d.removeAttribute('aria-disabled');
          d.removeAttribute('data-disabled');
          d.style.pointerEvents = 'auto';
        }

        const labelText = getAppMenuItemLabel();
        const itemTw = document.createTreeWalker(item, NodeFilter.SHOW_TEXT);
        let itemTn;
        let replaced = false;
        while ((itemTn = itemTw.nextNode())) {
          if (APP_MENU_UPDATE_RE.test((itemTn.nodeValue || '').trim())) {
            itemTn.nodeValue = labelText;
            replaced = true;
            break;
          }
        }
        if (!replaced) item.textContent = labelText;

        item.addEventListener('click', (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          if (ensureInjectedIntoSettings(true)) {
            document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
            return;
          }
          const settingsItem = findSettingsItemInMenuContainer(container);
          if (settingsItem) {
            pendingOpenLauncherTab = true;
            if (pendingOpenLauncherTimer) clearTimeout(pendingOpenLauncherTimer);
            pendingOpenLauncherTimer = setTimeout(() => {
              pendingOpenLauncherTimer = null;
              pendingOpenLauncherTab = false;
            }, 2500);
            settingsItem.click();
            scheduleOpenLauncherRetry();
          } else {
            document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
            if (document.body) {
              document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
            }
            setTimeout(() => openLauncherSettings(), 30);
          }
        });

        container.insertBefore(item, updateRow.nextElementSibling);
        return true;
      }
    }
    return false;
  }

  function ensureInjectedIntoAppMenu(candidateRoots, fromObserver) {
    if (Array.isArray(candidateRoots) && candidateRoots.length > 0) {
      for (let i = 0; i < candidateRoots.length; i++) {
        if (injectLauncherItemIntoMenuRoot(candidateRoots[i])) return true;
      }
      if (fromObserver) return false;
    }
    const menus = document.querySelectorAll('[role="menu"], [data-radix-menu-content], [data-radix-popper-content-wrapper], [data-browser-occluder]');
    for (let i = 0; i < menus.length; i++) {
      if (injectLauncherItemIntoMenuRoot(menus[i])) return true;
    }
    if (document.body) {
      const topChildren = document.body.children;
      for (let i = 0; i < topChildren.length; i++) {
        const el = topChildren[i];
        if (!el || el.id === 'root' || el.id === 'app' || el.getAttribute('data-aglaunch-ui')) continue;
        if (el.tagName !== 'DIV') continue;
        if (injectLauncherItemIntoMenuRoot(el)) return true;
      }
    }
    return false;
  }

  function showNotice(text, kind) {
    currentNotice = { text: String(text || ''), kind: kind || 'info' };
    syncSettingsPaneUI();
    if (noticeTimer) clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => {
      noticeTimer = null;
      currentNotice = null;
      syncSettingsPaneUI();
    }, 3500);
  }

  function applyState(payload) {
    if (!payload || typeof payload !== 'object') return;
    let i18nChanged = false;
    if (payload.config && typeof payload.config === 'object') {
      if (payload.config.enabled !== undefined || payload.config.autoTranslate !== undefined) {
        if (payload.config.enabled !== undefined && Boolean(payload.config.enabled) !== Boolean(state.i18n.enabled)) {
          i18nChanged = true;
        }
        state.i18n = Object.assign({}, state.i18n, payload.config);
      }
    }
    if (payload.skinConfig && typeof payload.skinConfig === 'object') {
      state.skin = Object.assign({}, state.skin, payload.skinConfig);
    }
    if (payload.themeConfig && typeof payload.themeConfig === 'object') {
      state.theme = Object.assign({}, state.theme, payload.themeConfig);
    }
    if (payload.splashConfig && typeof payload.splashConfig === 'object') {
      state.splash = Object.assign({}, state.splash, payload.splashConfig);
    }
    if (typeof payload.skinImageDataUrl === 'string') {
      state.skinImageDataUrl = payload.skinImageDataUrl;
    }
    if (payload.meta && typeof payload.meta === 'object') {
      const prevSkinMeta = state.meta.skinMeta;
      const prevSplashMeta = state.meta.splashMeta;
      state.meta = Object.assign({}, state.meta, payload.meta);
      if (payload.meta.skinMeta) {
        state.meta.skinMeta = Object.assign({}, prevSkinMeta, payload.meta.skinMeta);
      } else {
        state.meta.skinMeta = prevSkinMeta;
      }
      if (payload.meta.splashMeta) {
        state.meta.splashMeta = Object.assign({}, prevSplashMeta, payload.meta.splashMeta);
      } else {
        state.meta.splashMeta = prevSplashMeta;
      }
    }
    syncSettingsPaneUI();
    if (i18nChanged) syncAppMenuItemsLabel();
  }

  window.__AGL_SETTINGS__ = {
    applyState,
    showNotice,
    open: openLauncherSettings
  };
  window.__AGL_OPEN_LAUNCHER_SETTINGS__ = openLauncherSettings;

  function boot() {
    if (!document.body) return;

    window.addEventListener('pagehide', () => {
      if (splashPatchTimer) {
        clearTimeout(splashPatchTimer);
        splashPatchTimer = null;
      }
      if (pendingSplashPatch) {
        const toSend = pendingSplashPatch;
        pendingSplashPatch = null;
        sendLauncherMsg({ type: 'splash:update-config', patch: toSend });
      }
    });

    let resizeResampleRaf = 0;
    let lastResizeW = window.innerWidth;
    let lastResizeH = window.innerHeight;
    let lastResizeDpr = window.devicePixelRatio || 1;
    window.addEventListener('resize', () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const dpr = window.devicePixelRatio || 1;
      if (Math.abs(w - lastResizeW) < 1 && Math.abs(h - lastResizeH) < 1 && dpr === lastResizeDpr) return;
      lastResizeW = w;
      lastResizeH = h;
      lastResizeDpr = dpr;
      if (isLauncherTabActive) {
        scheduleSyncPaneMaxHeight();
      } else if (activeContentHost && activeContentHost.isConnected) {
        lastSampledTabSig = '';
        // Trailing debounce: a window drag fires dozens of resize events; sample once it settles.
        if (resizeResampleRaf) clearTimeout(resizeResampleRaf);
        resizeResampleRaf = setTimeout(() => {
          resizeResampleRaf = 0;
          if (!isLauncherTabActive && activeContentHost && activeContentHost.isConnected) {
            sampleNativeSettingsStyles(activeContentHost);
          }
        }, 140);
      }
    });

    if (window.__AGL_SKIN__ && typeof window.__AGL_SKIN__.getState === 'function') {
      const initialSkin = window.__AGL_SKIN__.getState();
      if (initialSkin) {
        if (initialSkin.config) state.skin = Object.assign({}, state.skin, initialSkin.config);
        if (typeof initialSkin.imageDataUrl === 'string') state.skinImageDataUrl = initialSkin.imageDataUrl;
        if (initialSkin.meta) state.meta.skinMeta = Object.assign({}, state.meta.skinMeta, initialSkin.meta);
      }
    }

    if (window.__AGL_SKIN__ && typeof window.__AGL_SKIN__.subscribe === 'function') {
      let skinImageRequested = false;
      let skinTransientSyncTimer = null;
      window.__AGL_SKIN__.subscribe((snap) => {
        const hadImage = Boolean(state.skinImageDataUrl);
        state.skin = Object.assign({}, snap.config);
        state.skinImageDataUrl = snap.imageDataUrl;
        if (snap.imageDataUrl) {
          skinImageRequested = false;
        } else if (hadImage && !skinImageRequested && isLauncherTabActive && state.skin.imagePath) {
          // The skin engine frees its wallpaper when disabled; keep the visible thumbnail populated.
          skinImageRequested = true;
          sendLauncherMsg({ type: 'skin:ensure-image' });
        }
        state.meta.skinMeta = Object.assign({}, snap.meta);
        if (suppressSkinSubSync) return;
        if (snap.transient) {
          if (skinTransientSyncTimer) clearTimeout(skinTransientSyncTimer);
          skinTransientSyncTimer = setTimeout(() => {
            skinTransientSyncTimer = null;
            syncSettingsPaneUI();
          }, 200);
          return;
        }
        if (skinTransientSyncTimer) {
          clearTimeout(skinTransientSyncTimer);
          skinTransientSyncTimer = null;
        }
        syncSettingsPaneUI();
      });
    }

    if (window.__AGL_THEME__ && typeof window.__AGL_THEME__.subscribe === 'function') {
      window.__AGL_THEME__.subscribe((snap) => {
        state.theme = Object.assign({}, snap.config);
        syncSettingsPaneUI();
      });
    }

    if (window.__AGL_I18N__ && typeof window.__AGL_I18N__.subscribe === 'function') {
      window.__AGL_I18N__.subscribe((cfg) => {
        state.i18n = Object.assign({}, cfg);
        syncSettingsPaneUI();
        syncAppMenuItemsLabel();
      });
    }

    ensureInjectedIntoSettings();
    ensureInjectedIntoAppMenu();

    let appMenuRaf = 0;
    const pendingMenuRoots = new Set();
    function scheduleAppMenuCheck(candidate) {
      if (candidate) pendingMenuRoots.add(candidate);
      if (appMenuRaf) return;
      appMenuRaf = requestAnimationFrame(() => {
        appMenuRaf = 0;
        const roots = Array.from(pendingMenuRoots);
        pendingMenuRoots.clear();
        ensureInjectedIntoAppMenu(roots, true);
      });
    }

    const MO_COMBINED_MENU_DIALOG_SEL = '[role="menu"], [data-radix-menu-content], [data-radix-popper-content-wrapper], [data-browser-occluder], [role="dialog"], [aria-modal="true"], dialog';
    const MO_MENU_SEL = '[role="menu"], [data-radix-menu-content], [data-radix-popper-content-wrapper], [data-browser-occluder]';
    const MO_DIALOG_SEL = '[role="dialog"], [aria-modal="true"], dialog';
    // Text-level tags that never host the app menu or the settings dialog (menus may be <ul>/<button>
    // based, so list/interactive tags must NOT be listed here); skipping them keeps streamed chat cheap.
    const MO_LEAF_TAGS = new Set(['PRE', 'CODE', 'P', 'SPAN', 'SVG', 'svg', 'B', 'I', 'EM', 'STRONG', 'IMG', 'BR', 'HR', 'KBD', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'CANVAS', 'VIDEO', 'path', 'g']);

    const obs = new MutationObserver((mutations) => {
      if (activeDialog && (!activeDialog.isConnected || (activeNavContainer && !activeNavContainer.isConnected) || (activeContentHost && !activeContentHost.isConnected))) {
        resetSettingsSession();
      }
      const hasOpenSettings = Boolean(activeDialog && activeDialog.isConnected && activeNavContainer && activeNavContainer.isConnected && activeContentHost && activeContentHost.isConnected);
      let sawSettings = false;
      let lastTarget = null;
      let lastTargetSkipped = false;
      let lastTargetInMain = false;
      for (let i = 0; i < mutations.length; i++) {
        const m = mutations[i];
        if (m.type !== 'childList') continue;
        const target = m.target;
        if (target && target.nodeType === 1) {
          if (target !== lastTarget) {
            lastTarget = target;
            lastTargetSkipped = Boolean(target.closest && target.closest('[data-aglaunch-ui], [data-message-id], .chat-message, .monaco-editor, .xterm, .cm-editor, pre, code, svg'));
            lastTargetInMain = !lastTargetSkipped && Boolean(target.closest && target.closest('main, [role="main"]'));
          }
          if (lastTargetSkipped) continue;
        } else {
          lastTarget = null;
          lastTargetSkipped = false;
          lastTargetInMain = false;
        }
        if (hasOpenSettings && (m.addedNodes.length > 0 || m.removedNodes.length > 0)) {
          if (target === activeDialog || (activeDialog && target && activeDialog.contains(target))) {
            sawSettings = true;
          }
        }
        if (m.addedNodes.length > 0) {
          for (let j = 0; j < m.addedNodes.length; j++) {
            const added = m.addedNodes[j];
            if (!added || added.nodeType !== 1) continue;
            const aTag = added.tagName;
            const isMenuEl = !lastTargetInMain && added.matches(MO_MENU_SEL);
            if (isMenuEl) {
              scheduleAppMenuCheck(added);
              if (!hasOpenSettings && !sawSettings) {
                if (added.matches(MO_DIALOG_SEL) || (added.childElementCount > 0 && added.querySelector && added.querySelector(MO_DIALOG_SEL))) {
                  sawSettings = true;
                }
              }
              continue;
            }
            if (MO_LEAF_TAGS.has(aTag)) continue;
            const isSettingsEl = !hasOpenSettings && added.matches('[role="dialog"], [aria-modal="true"], dialog, main, [role="main"]');
            if (isSettingsEl) {
              sawSettings = true;
            } else if (added.childElementCount > 0) {
              if (lastTargetInMain) {
                if (!hasOpenSettings && !sawSettings && (
                  (target && target.matches && target.matches('main, [role="main"]')) ||
                  (target && target.parentElement && target.parentElement.matches && target.parentElement.matches('main, [role="main"]')) ||
                  (added.querySelector && added.querySelector(MO_DIALOG_SEL))
                )) {
                  sawSettings = true;
                }
              } else {
                const hit = added.querySelector && added.querySelector(MO_COMBINED_MENU_DIALOG_SEL);
                if (hit) {
                  if (hit.matches(MO_MENU_SEL)) {
                    scheduleAppMenuCheck(hit);
                    if (!hasOpenSettings && !sawSettings) {
                      if (hit.matches(MO_DIALOG_SEL) || (added.querySelector && added.querySelector(MO_DIALOG_SEL))) {
                        sawSettings = true;
                      }
                    }
                  } else if (!hasOpenSettings) {
                    sawSettings = true;
                  }
                } else if (target === document.body && aTag === 'DIV' && !added.getAttribute('data-aglaunch-ui')) {
                  const head = getBoundedRootText(added, 260);
                  if (head && APP_MENU_HINT_RE.test(head)) {
                    scheduleAppMenuCheck(added);
                  }
                }
              }
            }
          }
        }
      }
      if (sawSettings) scheduleSettingsCheck();
    });
    obs.observe(document.body, { childList: true, subtree: true });

    // Also hook clicks on the top-left "Antigravity" titlebar menu button in case the dropdown
    // is rendered inside #root or toggled via visibility attributes instead of newly mounted.
    document.addEventListener('click', (ev) => {
      const target = ev && ev.target;
      const btn = target && target.closest ? target.closest('button, [role="button"], [role="menuitem"]') : null;
      if (!btn) return;
      if ((btn.textContent || '').trim() === 'Antigravity') {
        setTimeout(() => ensureInjectedIntoAppMenu(), 20);
        setTimeout(() => ensureInjectedIntoAppMenu(), 120);
      }
    }, true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
