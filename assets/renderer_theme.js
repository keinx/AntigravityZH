'use strict';

// AntigravityZH Built-in Preset Theme & Custom Icon Pack Engine (Renderer)
// Provides 5 complete preset themes (Aurora Glass, Washi Ink, Cyber Nocturne, Botanical Studio, Retro Pixel OS),
// each with bespoke atmospheric SVG backdrops, full color/surface/radius styling, and 26 custom SVG icons (130 total).
// Icon replacement uses 100% React-safe attribute tagging + CSS data-URI background substitution (zero DOM mutations).

(function initRendererTheme() {
  const THEME_PRESET_IDS = Object.freeze(['none', 'aurora', 'washi', 'cyber', 'botanical', 'pixel']);

  const DEFAULT_THEME_CONFIG = Object.freeze({
    preset: 'none',       // 'none' | 'aurora' | 'washi' | 'cyber' | 'botanical' | 'pixel'
    replaceIcons: true,   // Replace UI icons with theme's custom 26-icon SVG pack
    useBackdrop: true     // Render theme's built-in atmospheric SVG backdrop (yields to custom image skin when active)
  });

  const ICON_KEYS = Object.freeze([
    'sidebarToggle',
    'navBack',
    'navForward',
    'search',
    'moreMenu',
    'newChat',
    'automation',
    'customize',
    'filter',
    'sync',
    'folder',
    'addConv',
    'settings',
    'quickWeb',
    'quickGemini',
    'quickMigrate',
    'deviceLocal',
    'checkout',
    'gitBranch',
    'attach',
    'permReview',
    'permDefault',
    'permAuto',
    'speed',
    'mic',
    'sendVoice'
  ]);

  const THEME_PRESETS = Object.freeze([
    {
      id: 'aurora',
      nameZh: '液态琉璃',
      nameEn: 'Aurora Glass',
      tagZh: '暗色 · 极光毛玻璃',
      tagEn: 'Dark · Liquid Glass',
      polarity: 'dark',
      previewGradient: 'linear-gradient(135deg, #0b1026 0%, #3b2678 46%, #0c4a6e 100%)',
      accentHex: '#8B5CF6',
      secondaryHex: '#38BDF8',
      surfaceHex: '#10152a',
      textHex: '#F2F5FF'
    },
    {
      id: 'washi',
      nameZh: '和纸水墨',
      nameEn: 'Washi Ink',
      tagZh: '浅色 · 东方留白',
      tagEn: 'Light · Sumi Washi',
      polarity: 'light',
      previewGradient: 'linear-gradient(135deg, #F6F1E7 0%, #EBE2D2 60%, #DDD2BE 100%)',
      accentHex: '#C83E2B',
      secondaryHex: '#4E7C68',
      surfaceHex: '#EFE8DB',
      textHex: '#1F1C18'
    },
    {
      id: 'cyber',
      nameZh: '赛博夜行',
      nameEn: 'Cyber Nocturne',
      tagZh: '暗色 · 霓虹 HUD',
      tagEn: 'Dark · Neon HUD',
      polarity: 'dark',
      previewGradient: 'linear-gradient(135deg, #050814 0%, #0d1633 55%, #230c2e 100%)',
      accentHex: '#00F0FF',
      secondaryHex: '#FF2A85',
      surfaceHex: '#080e1d',
      textHex: '#E8FAFF'
    },
    {
      id: 'botanical',
      nameZh: '森系手账',
      nameEn: 'Botanical Studio',
      tagZh: '浅色 · 奶油鼠尾草',
      tagEn: 'Light · Cream Sage',
      polarity: 'light',
      previewGradient: 'linear-gradient(135deg, #FAF6EE 0%, #EDF3E8 55%, #DFEAD7 100%)',
      accentHex: '#538462',
      secondaryHex: '#D97D54',
      surfaceHex: '#EEF3E9',
      textHex: '#27372B'
    },
    {
      id: 'pixel',
      nameZh: '像素复古',
      nameEn: 'Retro Pixel OS',
      tagZh: '复古 · 90s 像素',
      tagEn: 'Retro · 90s Pixel',
      polarity: 'light',
      previewGradient: 'linear-gradient(135deg, #EFE9D8 0%, #E2DAC6 65%, #D5CCB4 100%)',
      accentHex: '#FF4D1C',
      secondaryHex: '#2B59FF',
      surfaceHex: '#E2DAC6',
      textHex: '#171717'
    }
  ]);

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

  function getPresetById(id) {
    for (let i = 0; i < THEME_PRESETS.length; i++) {
      if (THEME_PRESETS[i].id === id) return THEME_PRESETS[i];
    }
    return null;
  }

  function encodeSvgDataUri(svgMarkup) {
    if (typeof svgMarkup !== 'string' || !svgMarkup.trim()) return '';
    let clean = svgMarkup.trim().replace(/\s+/g, ' ');
    if (!/xmlns=/.test(clean)) {
      clean = clean.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    }
    const encoded = clean
      .replace(/%/g, '%25')
      .replace(/#/g, '%23')
      .replace(/"/g, "'")
      .replace(/</g, '%3C')
      .replace(/>/g, '%3E');
    return `url("data:image/svg+xml,${encoded}")`;
  }

  // Explicit-color SVG icon packs (no currentColor, so data:image/svg+xml renders identically everywhere)
  const THEME_ICONS = Object.freeze({
    aurora: {
      sidebarToggle: '<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="16" rx="4" fill="#8B5CF6" fill-opacity="0.2" stroke="#CBD5FF" stroke-width="1.6"/><path d="M9 4.5v15" stroke="#38BDF8" stroke-width="1.6"/><circle cx="6" cy="9" r="1.1" fill="#A78BFA"/></svg>',
      navBack: '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" fill="#8B5CF6" fill-opacity="0.16"/><path d="M14.5 7.5L9.5 12l5 4.5" stroke="#CBD5FF" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      navForward: '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" fill="#38BDF8" fill-opacity="0.16"/><path d="M9.5 7.5l5 4.5-5 4.5" stroke="#CBD5FF" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      search: '<svg viewBox="0 0 24 24" fill="none"><circle cx="10.5" cy="10.5" r="6.5" fill="#38BDF8" fill-opacity="0.2" stroke="#CBD5FF" stroke-width="1.6"/><path d="M15.6 15.6L20 20" stroke="#A78BFA" stroke-width="2" stroke-linecap="round"/></svg>',
      moreMenu: '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="6" r="1.8" fill="#A78BFA"/><circle cx="12" cy="12" r="1.8" fill="#38BDF8"/><circle cx="12" cy="18" r="1.8" fill="#F472B6"/></svg>',
      newChat: '<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="3" width="18" height="18" rx="6" fill="#38BDF8" fill-opacity="0.22" stroke="#C4B5FD" stroke-width="1.5"/><path d="M12 8v8M8 12h8" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round"/></svg>',
      automation: '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8.5" fill="#8B5CF6" fill-opacity="0.2" stroke="#A78BFA" stroke-width="1.5"/><path d="M12 7.5V12l3.2 2" stroke="#38BDF8" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="12" r="1.4" fill="#F472B6"/></svg>',
      customize: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 3l7.5 4.3v9.4L12 21l-7.5-4.3V7.3L12 3z" fill="#38BDF8" fill-opacity="0.2" stroke="#7DD3FC" stroke-width="1.5"/><path d="M12 12l7.2-4.2M12 12v8.8M12 12L4.8 7.8" stroke="#C4B5FD" stroke-width="1.4"/></svg>',
      filter: '<svg viewBox="0 0 24 24" fill="none"><path d="M4 6h16M7 12h10M10 18h4" stroke="#7DD3FC" stroke-width="1.8" stroke-linecap="round"/></svg>',
      sync: '<svg viewBox="0 0 24 24" fill="none"><path d="M4.5 11A7.5 7.5 0 0118.2 7.2M19.5 13A7.5 7.5 0 015.8 16.8" stroke="#A78BFA" stroke-width="1.6" stroke-linecap="round"/><path d="M18.5 4.5v3.2h-3.2M5.5 19.5v-3.2h3.2" stroke="#38BDF8" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      folder: '<svg viewBox="0 0 24 24" fill="none"><path d="M3 7.5A2.5 2.5 0 015.5 5h4.1l2 2.2h6.9A2.5 2.5 0 0121 9.7v7.8a2.5 2.5 0 01-2.5 2.5h-13A2.5 2.5 0 013 17.5v-10z" fill="#8B5CF6" fill-opacity="0.24" stroke="#A5B4FC" stroke-width="1.5"/><path d="M6.5 11.5h11" stroke="#38BDF8" stroke-opacity="0.75" stroke-width="1.3" stroke-linecap="round"/></svg>',
      addConv: '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8" fill="#38BDF8" fill-opacity="0.2" stroke="#7DD3FC" stroke-width="1.5"/><path d="M12 8.5v7M8.5 12h7" stroke="#FFFFFF" stroke-width="1.7" stroke-linecap="round"/></svg>',
      settings: '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="7.5" fill="#8B5CF6" fill-opacity="0.18" stroke="#A78BFA" stroke-width="1.5" stroke-dasharray="3.2 2.2"/><circle cx="12" cy="12" r="3" fill="#38BDF8" fill-opacity="0.38" stroke="#7DD3FC" stroke-width="1.5"/></svg>',
      quickWeb: '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" fill="#38BDF8" fill-opacity="0.24" stroke="#7DD3FC" stroke-width="1.6"/><ellipse cx="12" cy="12" rx="4.2" ry="9" stroke="#C4B5FD" stroke-width="1.4"/><path d="M3.5 9.5h17M3.5 14.5h17" stroke="#F472B6" stroke-opacity="0.85" stroke-width="1.3"/></svg>',
      quickGemini: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 2.5C12.8 8 16 11.2 21.5 12 16 12.8 12.8 16 12 21.5 11.2 16 8 12.8 2.5 12 8 11.2 11.2 8 12 2.5z" fill="#A78BFA" fill-opacity="0.36" stroke="#E0E7FF" stroke-width="1.5" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.2" fill="#38BDF8"/></svg>',
      quickMigrate: '<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="5" width="8" height="14" rx="3" fill="#8B5CF6" fill-opacity="0.28" stroke="#A78BFA" stroke-width="1.5"/><rect x="13" y="5" width="8" height="14" rx="3" fill="#38BDF8" fill-opacity="0.28" stroke="#7DD3FC" stroke-width="1.5"/><path d="M9.5 12h5m0 0l-2-2m2 2l-2 2" stroke="#F472B6" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      deviceLocal: '<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="4.5" width="18" height="12" rx="3" fill="#38BDF8" fill-opacity="0.2" stroke="#93C5FD" stroke-width="1.5"/><path d="M8.5 19.5h7M12 16.5v3" stroke="#A78BFA" stroke-width="1.6" stroke-linecap="round"/></svg>',
      checkout: '<svg viewBox="0 0 24 24" fill="none"><rect x="4" y="4" width="16" height="16" rx="4" fill="#8B5CF6" fill-opacity="0.2" stroke="#A5B4FC" stroke-width="1.5"/><path d="M9 12l2.2 2.2L15.5 9.8" stroke="#38BDF8" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      gitBranch: '<svg viewBox="0 0 24 24" fill="none"><circle cx="7" cy="6.5" r="2.3" fill="#A78BFA" fill-opacity="0.38" stroke="#C4B5FD" stroke-width="1.5"/><circle cx="7" cy="17.5" r="2.3" fill="#38BDF8" fill-opacity="0.38" stroke="#7DD3FC" stroke-width="1.5"/><circle cx="17" cy="9.5" r="2.3" fill="#F472B6" fill-opacity="0.38" stroke="#F9A8D4" stroke-width="1.5"/><path d="M7 8.8v6.4M17 11.8c0 3-2.5 5.7-7.7 5.7" stroke="#CBD5FF" stroke-width="1.5" stroke-linecap="round"/></svg>',
      attach: '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8.5" fill="#8B5CF6" fill-opacity="0.18" stroke="#A5B4FC" stroke-width="1.5"/><path d="M12 8.2v7.6M8.2 12h7.6" stroke="#E0E7FF" stroke-width="1.7" stroke-linecap="round"/></svg>',
      permReview: '<svg viewBox="0 0 24 24" fill="none"><path d="M2.5 12s3.8-6.5 9.5-6.5S21.5 12 21.5 12s-3.8 6.5-9.5 6.5S2.5 12 2.5 12z" fill="#8B5CF6" fill-opacity="0.2" stroke="#A5B4FC" stroke-width="1.5" stroke-linejoin="round"/><circle cx="12" cy="12" r="3" fill="#38BDF8" fill-opacity="0.45" stroke="#7DD3FC" stroke-width="1.5"/></svg>',
      permDefault: '<svg viewBox="0 0 24 24" fill="none"><rect x="4.5" y="10.5" width="15" height="10" rx="3" fill="#8B5CF6" fill-opacity="0.22" stroke="#A5B4FC" stroke-width="1.5"/><path d="M8 10.5V7.5a4 4 0 018 0v3" stroke="#7DD3FC" stroke-width="1.5" stroke-linecap="round"/><circle cx="12" cy="15.5" r="1.4" fill="#F472B6"/></svg>',
      permAuto: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 3l7.5 3.2v5.6c0 4.6-3.2 8.2-7.5 9.5-4.3-1.3-7.5-4.9-7.5-9.5V6.2L12 3z" fill="#38BDF8" fill-opacity="0.2" stroke="#7DD3FC" stroke-width="1.5" stroke-linejoin="round"/><path d="M9.2 12.2l2 2 3.8-4.2" stroke="#C4B5FD" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      speed: '<svg viewBox="0 0 24 24" fill="none"><path d="M13 2.8L5.5 13h5.7L10.3 21.2 18.5 11h-5.7L13 2.8z" fill="#38BDF8" fill-opacity="0.3" stroke="#7DD3FC" stroke-width="1.5" stroke-linejoin="round"/></svg>',
      mic: '<svg viewBox="0 0 24 24" fill="none"><rect x="8.8" y="3.5" width="6.4" height="10.5" rx="3.2" fill="#F472B6" fill-opacity="0.28" stroke="#F9A8D4" stroke-width="1.5"/><path d="M5.8 11.5a6.2 6.2 0 0012.4 0M12 17.7V21" stroke="#A5B4FC" stroke-width="1.6" stroke-linecap="round"/></svg>',
      sendVoice: '<svg viewBox="0 0 24 24" fill="none"><path d="M5 12v0M8.5 8.5v7M12 5.5v13M15.5 8.5v7M19 12v0" stroke="#090B14" stroke-width="2.2" stroke-linecap="round"/></svg>'
    },
    washi: {
      sidebarToggle: '<svg viewBox="0 0 24 24" fill="none"><rect x="3.5" y="4.5" width="17" height="15" rx="1.5" stroke="#23201C" stroke-width="1.4"/><path d="M9.5 4.5v15" stroke="#23201C" stroke-width="1.4"/><rect x="5.5" y="8" width="2" height="5" fill="#C83E2B"/></svg>',
      navBack: '<svg viewBox="0 0 24 24" fill="none"><path d="M15 6.5c-2.5 2-4.5 3.8-6.5 5.5 2 1.7 4 3.5 6.5 5.5" stroke="#23201C" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      navForward: '<svg viewBox="0 0 24 24" fill="none"><path d="M9 6.5c2.5 2 4.5 3.8 6.5 5.5-2 1.7-4 3.5-6.5 5.5" stroke="#23201C" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      search: '<svg viewBox="0 0 24 24" fill="none"><circle cx="10.5" cy="10.5" r="6" stroke="#23201C" stroke-width="1.5"/><path d="M15 15l4.8 4.8" stroke="#C83E2B" stroke-width="1.8" stroke-linecap="round"/></svg>',
      moreMenu: '<svg viewBox="0 0 24 24" fill="none"><rect x="10.6" y="4.8" width="2.8" height="2.8" fill="#23201C"/><rect x="10.6" y="10.6" width="2.8" height="2.8" fill="#C83E2B"/><rect x="10.6" y="16.4" width="2.8" height="2.8" fill="#23201C"/></svg>',
      newChat: '<svg viewBox="0 0 24 24" fill="none"><path d="M16.5 4.5l3 3-9.5 9.5-4 1 1-4 9.5-9.5z" stroke="#F7F2E8" stroke-width="1.6" stroke-linejoin="round"/><path d="M14.2 6.8l3 3" stroke="#E06D58" stroke-width="1.6"/></svg>',
      automation: '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8" stroke="#23201C" stroke-width="1.4"/><circle cx="12" cy="12" r="1.6" fill="#C83E2B"/><path d="M12 6.5v3.8M12 12l4 2.2M12 4v1.2M12 18.8V20M4 12h1.2M18.8 12H20" stroke="#23201C" stroke-width="1.3" stroke-linecap="round"/></svg>',
      customize: '<svg viewBox="0 0 24 24" fill="none"><rect x="4" y="4" width="16" height="16" rx="1.5" stroke="#23201C" stroke-width="1.4"/><path d="M4 12h16M12 4v16" stroke="#23201C" stroke-width="1.2"/><rect x="13.8" y="6.2" width="4" height="4" fill="#C83E2B" fill-opacity="0.85"/></svg>',
      filter: '<svg viewBox="0 0 24 24" fill="none"><path d="M4.5 6.5h15M7.5 12h9M10.5 17.5h3" stroke="#5F574C" stroke-width="1.5" stroke-linecap="round"/></svg>',
      sync: '<svg viewBox="0 0 24 24" fill="none"><path d="M5.5 10.5A7 7 0 0118 7.5M18.5 13.5A7 7 0 016 16.5" stroke="#5F574C" stroke-width="1.4" stroke-linecap="round"/><path d="M17.8 4.8l.6 3.1-3.1-.5M6.2 19.2l-.6-3.1 3.1.5" stroke="#C83E2B" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      folder: '<svg viewBox="0 0 24 24" fill="none"><path d="M4.5 5.5h13a1.5 1.5 0 011.5 1.5v10a1.5 1.5 0 01-1.5 1.5h-13V5.5z" fill="#E8DFCE" stroke="#363029" stroke-width="1.35"/><path d="M8 5.5v13M5.5 9h2.5M5.5 15h2.5" stroke="#363029" stroke-width="1.2"/><rect x="11.5" y="8.5" width="4.5" height="2" fill="#C83E2B" fill-opacity="0.82"/></svg>',
      addConv: '<svg viewBox="0 0 24 24" fill="none"><rect x="5" y="5" width="14" height="14" rx="1.5" stroke="#5F574C" stroke-width="1.3"/><path d="M12 8.5v7M8.5 12h7" stroke="#C83E2B" stroke-width="1.5" stroke-linecap="round"/></svg>',
      settings: '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="7.5" stroke="#23201C" stroke-width="1.4"/><rect x="9.5" y="9.5" width="5" height="5" stroke="#C83E2B" stroke-width="1.4"/><path d="M12 2.8v2.2M12 19v2.2M2.8 12h2.2M19 12h2.2" stroke="#23201C" stroke-width="1.4"/></svg>',
      quickWeb: '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8.5" fill="#4E7C68" fill-opacity="0.14" stroke="#23201C" stroke-width="1.4"/><path d="M12 3.5v17M3.5 12h17" stroke="#4E7C68" stroke-width="1.2"/><path d="M12 7l2.5 5-2.5 5-2.5-5L12 7z" fill="#C83E2B" fill-opacity="0.88"/></svg>',
      quickGemini: '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="6.8" r="2.8" fill="#C83E2B" fill-opacity="0.18" stroke="#C83E2B" stroke-width="1.3"/><circle cx="12" cy="17.2" r="2.8" fill="#C83E2B" fill-opacity="0.18" stroke="#C83E2B" stroke-width="1.3"/><circle cx="6.8" cy="12" r="2.8" fill="#C83E2B" fill-opacity="0.18" stroke="#C83E2B" stroke-width="1.3"/><circle cx="17.2" cy="12" r="2.8" fill="#C83E2B" fill-opacity="0.18" stroke="#C83E2B" stroke-width="1.3"/><circle cx="12" cy="12" r="2" fill="#C83E2B"/></svg>',
      quickMigrate: '<svg viewBox="0 0 24 24" fill="none"><path d="M4 17l7.5-12L19 17l-7.5-3.2L4 17z" fill="#23201C" fill-opacity="0.1" stroke="#23201C" stroke-width="1.4" stroke-linejoin="round"/><path d="M11.5 5v8.8" stroke="#C83E2B" stroke-width="1.4"/></svg>',
      deviceLocal: '<svg viewBox="0 0 24 24" fill="none"><rect x="3.5" y="5" width="17" height="11" rx="1.5" stroke="#4A443B" stroke-width="1.4"/><path d="M8 19h8M12 16v3" stroke="#4A443B" stroke-width="1.4"/></svg>',
      checkout: '<svg viewBox="0 0 24 24" fill="none"><rect x="4.5" y="4.5" width="15" height="15" rx="1.5" stroke="#4A443B" stroke-width="1.4"/><path d="M8.5 12.2l2.4 2.4 4.8-5.2" stroke="#4E7C68" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      gitBranch: '<svg viewBox="0 0 24 24" fill="none"><circle cx="7" cy="6.5" r="2" stroke="#4A443B" stroke-width="1.4"/><circle cx="7" cy="17.5" r="2" stroke="#4A443B" stroke-width="1.4"/><circle cx="17" cy="9.5" r="2" fill="#C83E2B"/><path d="M7 8.5v7M17 11.5c0 3.2-2.5 6-8 6" stroke="#4A443B" stroke-width="1.4"/></svg>',
      attach: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 5.5v13M5.5 12h13" stroke="#23201C" stroke-width="1.6" stroke-linecap="round"/></svg>',
      permReview: '<svg viewBox="0 0 24 24" fill="none"><path d="M2.8 12c2.4-4 5.5-6 9.2-6s6.8 2 9.2 6c-2.4 4-5.5 6-9.2 6s-6.8-2-9.2-6z" fill="#E8DFCE" fill-opacity="0.5" stroke="#23201C" stroke-width="1.4" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.6" stroke="#23201C" stroke-width="1.3"/><circle cx="12" cy="12" r="1.2" fill="#C83E2B"/></svg>',
      permDefault: '<svg viewBox="0 0 24 24" fill="none"><rect x="5" y="10.5" width="14" height="9.5" rx="1.8" fill="#E8DFCE" stroke="#23201C" stroke-width="1.4"/><path d="M8.5 10.5V7.6a3.5 3.5 0 017 0v2.9" stroke="#23201C" stroke-width="1.4" stroke-linecap="round"/><rect x="11" y="13.8" width="2" height="3.2" fill="#C83E2B"/></svg>',
      permAuto: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 3.2l7 3v5.4c0 4.4-3 7.8-7 9.2-4-1.4-7-4.8-7-9.2V6.2l7-3z" fill="#4E7C68" fill-opacity="0.16" stroke="#23201C" stroke-width="1.4" stroke-linejoin="round"/><path d="M9.5 12l1.8 1.8 3.4-3.8" stroke="#4E7C68" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      speed: '<svg viewBox="0 0 24 24" fill="none"><path d="M5 16c2-5 6.5-9 13.5-10.5-1.5 6.5-5.5 11-10.5 12.5L5 16z" fill="#4E7C68" fill-opacity="0.24" stroke="#4E7C68" stroke-width="1.4" stroke-linejoin="round"/></svg>',
      mic: '<svg viewBox="0 0 24 24" fill="none"><rect x="9" y="4" width="6" height="10" rx="3" stroke="#363029" stroke-width="1.4"/><path d="M6 11.5a6 6 0 0012 0M12 17.5V20.5" stroke="#363029" stroke-width="1.4" stroke-linecap="round"/></svg>',
      sendVoice: '<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="3" width="18" height="18" rx="3" fill="#C83E2B"/><path d="M8 14.5v-5M12 16.5v-9M16 14.5v-5" stroke="#FAF5EB" stroke-width="1.8" stroke-linecap="square"/></svg>'
    },
    cyber: {
      sidebarToggle: '<svg viewBox="0 0 24 24" fill="none"><path d="M5 4h16v13l-3 3H3V6l2-2z" stroke="#00F0FF" stroke-width="1.5"/><path d="M9.5 4v16" stroke="#FF2A85" stroke-width="1.5"/><path d="M5.5 9h2M5.5 12h2" stroke="#00F0FF" stroke-width="1.5"/></svg>',
      navBack: '<svg viewBox="0 0 24 24" fill="none"><path d="M15 6l-6 6 6 6M19 12H9.5" stroke="#00F0FF" stroke-width="1.6" stroke-linejoin="miter"/></svg>',
      navForward: '<svg viewBox="0 0 24 24" fill="none"><path d="M9 6l6 6-6 6M5 12h9.5" stroke="#00F0FF" stroke-width="1.6" stroke-linejoin="miter"/></svg>',
      search: '<svg viewBox="0 0 24 24" fill="none"><path d="M7.5 4h6l3.5 3.5v6L13.5 17h-6L4 13.5v-6L7.5 4z" stroke="#00F0FF" stroke-width="1.5"/><path d="M16 16l4.5 4.5" stroke="#FF2A85" stroke-width="2"/></svg>',
      moreMenu: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 4.5l2 2-2 2-2-2 2-2z" fill="#00F0FF"/><path d="M12 10l2 2-2 2-2-2 2-2z" fill="#FF2A85"/><path d="M12 15.5l2 2-2 2-2-2 2-2z" fill="#00F0FF"/></svg>',
      newChat: '<svg viewBox="0 0 24 24" fill="none"><path d="M6 3h12l3 3v12l-3 3H6l-3-3V6l3-3z" fill="#00F0FF" fill-opacity="0.16" stroke="#00F0FF" stroke-width="1.5"/><path d="M12 7.5v9M7.5 12h9" stroke="#00F0FF" stroke-width="1.8"/></svg>',
      automation: '<svg viewBox="0 0 24 24" fill="none"><path d="M8 3.5h8l4.5 4.5v8L16 20.5H8L3.5 16V8L8 3.5z" stroke="#00F0FF" stroke-width="1.5"/><path d="M12 7v5l3.5 2.5" stroke="#FF2A85" stroke-width="1.7"/></svg>',
      customize: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" stroke="#00F0FF" stroke-width="1.5"/><path d="M12 8l3.5 2v4L12 16l-3.5-2v-4L12 8z" fill="#FF2A85" fill-opacity="0.38" stroke="#FF2A85" stroke-width="1.3"/></svg>',
      filter: '<svg viewBox="0 0 24 24" fill="none"><path d="M3.5 6h17l-5.5 6v6l-4 2v-8L3.5 6z" stroke="#00F0FF" stroke-width="1.5"/></svg>',
      sync: '<svg viewBox="0 0 24 24" fill="none"><path d="M4 9l3-3h10l3 3M20 15l-3 3H7l-3-3" stroke="#00F0FF" stroke-width="1.5"/><path d="M17 3.5l3 2.5-3 2.5M7 15.5L4 18l3 2.5" stroke="#FF2A85" stroke-width="1.5"/></svg>',
      folder: '<svg viewBox="0 0 24 24" fill="none"><path d="M3 6h6.5l2 2H21v10l-2 2H3V6z" fill="#00F0FF" fill-opacity="0.1" stroke="#00F0FF" stroke-width="1.4"/><rect x="6" y="12" width="3" height="1.8" fill="#FF2A85"/></svg>',
      addConv: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 5v14M5 12h14" stroke="#00F0FF" stroke-width="1.8"/></svg>',
      settings: '<svg viewBox="0 0 24 24" fill="none"><path d="M9 3.5h6l4.5 4.5v8L15 20.5H9L4.5 16V8L9 3.5z" stroke="#00F0FF" stroke-width="1.5"/><path d="M12 8.5l3 3.5-3 3.5-3-3.5 3-3.5z" stroke="#FF2A85" stroke-width="1.5"/></svg>',
      quickWeb: '<svg viewBox="0 0 24 24" fill="none"><path d="M8 3.5h8l4.5 4.5v8L16 20.5H8L3.5 16V8L8 3.5z" fill="#00F0FF" fill-opacity="0.14" stroke="#00F0FF" stroke-width="1.5"/><path d="M3.5 12h17M12 3.5v17" stroke="#00F0FF" stroke-opacity="0.6" stroke-width="1.2"/><rect x="10" y="10" width="4" height="4" fill="#FF2A85"/></svg>',
      quickGemini: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 2.5l3 6.5 6.5 3-6.5 3-3 6.5-3-6.5-6.5-3 6.5-3 3-6.5z" fill="#FF2A85" fill-opacity="0.24" stroke="#00F0FF" stroke-width="1.5"/><path d="M12 9l1.8 3-1.8 3-1.8-3L12 9z" fill="#FFB800"/></svg>',
      quickMigrate: '<svg viewBox="0 0 24 24" fill="none"><path d="M4 6l5 6-5 6M10.5 6l5 6-5 6" stroke="#00F0FF" stroke-width="1.7"/><path d="M17.5 6h2.5v12h-2.5" stroke="#FF2A85" stroke-width="1.7"/></svg>',
      deviceLocal: '<svg viewBox="0 0 24 24" fill="none"><path d="M3 5h18v11l-2 2H5l-2-2V5z" stroke="#00F0FF" stroke-width="1.4"/><path d="M8 21h8M12 18v3" stroke="#FF2A85" stroke-width="1.5"/></svg>',
      checkout: '<svg viewBox="0 0 24 24" fill="none"><path d="M5 4h14l1 1v14l-1 1H5l-1-1V5l1-1z" stroke="#00F0FF" stroke-width="1.4"/><path d="M8 12l3 3 5-6" stroke="#FFB800" stroke-width="1.7"/></svg>',
      gitBranch: '<svg viewBox="0 0 24 24" fill="none"><rect x="5" y="4.5" width="4" height="4" stroke="#00F0FF" stroke-width="1.4"/><rect x="5" y="15.5" width="4" height="4" stroke="#00F0FF" stroke-width="1.4"/><rect x="15" y="8" width="4" height="4" stroke="#FF2A85" stroke-width="1.4"/><path d="M7 8.5v7M17 12v3.5l-2 2H9" stroke="#00F0FF" stroke-width="1.4"/></svg>',
      attach: '<svg viewBox="0 0 24 24" fill="none"><path d="M6 4h12l2 2v12l-2 2H6l-2-2V6l2-2z" stroke="#00F0FF" stroke-width="1.4"/><path d="M12 8v8M8 12h8" stroke="#FF2A85" stroke-width="1.7"/></svg>',
      permReview: '<svg viewBox="0 0 24 24" fill="none"><path d="M2.5 12L7 6.5h10L21.5 12 17 17.5H7L2.5 12z" fill="#00F0FF" fill-opacity="0.1" stroke="#00F0FF" stroke-width="1.5"/><path d="M12 9l3 3-3 3-3-3 3-3z" fill="#FF2A85"/></svg>',
      permDefault: '<svg viewBox="0 0 24 24" fill="none"><path d="M5 10.5h14v8l-2 2H7l-2-2v-8z" fill="#00F0FF" fill-opacity="0.12" stroke="#00F0FF" stroke-width="1.5"/><path d="M8.5 10.5V7l2-2.5h3L15.5 7v3.5" stroke="#00F0FF" stroke-width="1.5"/><rect x="11" y="13.5" width="2" height="3.8" fill="#FF2A85"/></svg>',
      permAuto: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 3l7.5 3v6.5L12 21l-7.5-8.5V6L12 3z" fill="#00F0FF" fill-opacity="0.12" stroke="#00F0FF" stroke-width="1.5"/><path d="M12 8l2.5 3.5L12 15l-2.5-3.5L12 8z" fill="#FF2A85"/></svg>',
      speed: '<svg viewBox="0 0 24 24" fill="none"><path d="M13.5 3L5 13h6l-1.5 8L19 11h-6l.5-8z" fill="#FFB800" fill-opacity="0.3" stroke="#FFB800" stroke-width="1.5"/></svg>',
      mic: '<svg viewBox="0 0 24 24" fill="none"><path d="M9.5 4h5l1 1v8l-1 1h-5l-1-1V5l1-1z" stroke="#00F0FF" stroke-width="1.5"/><path d="M6 12v2l2 2h8l2-2v-2M12 16v4.5" stroke="#FF2A85" stroke-width="1.5"/></svg>',
      sendVoice: '<svg viewBox="0 0 24 24" fill="none"><path d="M5 10v4M8.5 7v10M12 4.5v15M15.5 7v10M19 10v4" stroke="#050914" stroke-width="2.1"/></svg>'
    },
    botanical: {
      sidebarToggle: '<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="4.5" width="18" height="15" rx="4.5" fill="#DCE9D5" stroke="#2D4232" stroke-width="1.7"/><path d="M9.5 5v14" stroke="#2D4232" stroke-width="1.7"/><circle cx="6.2" cy="9.5" r="1.1" fill="#D97D54"/></svg>',
      navBack: '<svg viewBox="0 0 24 24" fill="none"><path d="M14.5 7L9 12l5.5 5" stroke="#2D4232" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      navForward: '<svg viewBox="0 0 24 24" fill="none"><path d="M9.5 7l5.5 5-5.5 5" stroke="#2D4232" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      search: '<svg viewBox="0 0 24 24" fill="none"><circle cx="10.8" cy="10.8" r="6" fill="#DCE9D5" stroke="#2D4232" stroke-width="1.8"/><path d="M15.4 15.4L19.8 19.8" stroke="#D97D54" stroke-width="2.2" stroke-linecap="round"/></svg>',
      moreMenu: '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="6" r="1.8" fill="#538462"/><circle cx="12" cy="12" r="1.8" fill="#D97D54"/><circle cx="12" cy="18" r="1.8" fill="#538462"/></svg>',
      newChat: '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8.5" fill="#FFFFFF" fill-opacity="0.22"/><path d="M12 7.5v9M7.5 12h9" stroke="#FBF9F4" stroke-width="2.2" stroke-linecap="round"/></svg>',
      automation: '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12.5" r="7.8" fill="#DCE9D5" stroke="#2D4232" stroke-width="1.7"/><path d="M12 8.5V12.5l3 1.8" stroke="#D97D54" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 3.2h4" stroke="#538462" stroke-width="1.8" stroke-linecap="round"/></svg>',
      customize: '<svg viewBox="0 0 24 24" fill="none"><rect x="4" y="4" width="6.8" height="6.8" rx="2.5" fill="#B9D6BA" stroke="#2D4232" stroke-width="1.6"/><rect x="13.2" y="4" width="6.8" height="6.8" rx="2.5" fill="#F2C8AC" stroke="#2D4232" stroke-width="1.6"/><rect x="4" y="13.2" width="6.8" height="6.8" rx="2.5" fill="#F2DFB2" stroke="#2D4232" stroke-width="1.6"/><circle cx="16.6" cy="16.6" r="3.4" fill="#DCE9D5" stroke="#2D4232" stroke-width="1.6"/></svg>',
      filter: '<svg viewBox="0 0 24 24" fill="none"><path d="M4.5 7h15M7.5 12h9M10.5 17h3" stroke="#538462" stroke-width="2" stroke-linecap="round"/></svg>',
      sync: '<svg viewBox="0 0 24 24" fill="none"><path d="M5 11A7 7 0 0118 7.5M19 13A7 7 0 016 16.5" stroke="#538462" stroke-width="1.8" stroke-linecap="round"/><path d="M18.3 4.8v3h-3M5.7 19.2v-3h3" stroke="#D97D54" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      folder: '<svg viewBox="0 0 24 24" fill="none"><path d="M3 8a3 3 0 013-3h3.6l2 2.2H18a3 3 0 013 3v6.8a3 3 0 01-3 3H6a3 3 0 01-3-3V8z" fill="#D4E5CE" stroke="#36523D" stroke-width="1.6"/><path d="M13.5 14c1.2-1.8 3-2.5 4.2-2.2-.3 1.4-1.3 3-3 3.4-.5.1-1-.4-1.2-1.2z" fill="#538462"/></svg>',
      addConv: '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8" fill="#DCE9D5" stroke="#538462" stroke-width="1.6"/><path d="M12 8.8v6.4M8.8 12h6.4" stroke="#2D4232" stroke-width="1.8" stroke-linecap="round"/></svg>',
      settings: '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="6.2" r="2.5" fill="#DCE9D5" stroke="#2D4232" stroke-width="1.5"/><circle cx="12" cy="17.8" r="2.5" fill="#DCE9D5" stroke="#2D4232" stroke-width="1.5"/><circle cx="6.2" cy="12" r="2.5" fill="#DCE9D5" stroke="#2D4232" stroke-width="1.5"/><circle cx="17.8" cy="12" r="2.5" fill="#DCE9D5" stroke="#2D4232" stroke-width="1.5"/><circle cx="12" cy="12" r="3.2" fill="#F2C8AC" stroke="#2D4232" stroke-width="1.6"/></svg>',
      quickWeb: '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8.5" fill="#CDE2CC" stroke="#2D4232" stroke-width="1.7"/><path d="M12 3.5c-2.5 2.4-3.8 5.2-3.8 8.5s1.3 6.1 3.8 8.5c2.5-2.4 3.8-5.2 3.8-8.5S14.5 5.9 12 3.5z" fill="#F4D3B6" fill-opacity="0.7" stroke="#2D4232" stroke-width="1.4"/><path d="M4 12h16" stroke="#2D4232" stroke-width="1.5"/></svg>',
      quickGemini: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 3c1.2 5.2 3.8 7.8 9 9-5.2 1.2-7.8 3.8-9 9-1.2-5.2-3.8-7.8-9-9 5.2-1.2 7.8-3.8 9-9z" fill="#F2B892" stroke="#2D4232" stroke-width="1.6" stroke-linejoin="round"/><circle cx="12" cy="12" r="2" fill="#538462"/></svg>',
      quickMigrate: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 19V9" stroke="#2D4232" stroke-width="1.8" stroke-linecap="round"/><path d="M12 11C12 6.8 15.2 4.5 19 4.8c-.2 3.8-2.6 6.2-7 6.2z" fill="#A6CFA8" stroke="#2D4232" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 14C12 10.6 9.3 8.5 5.5 8.8c.2 3.2 2.4 5.2 6.5 5.2z" fill="#F2C8AC" stroke="#2D4232" stroke-width="1.6" stroke-linejoin="round"/></svg>',
      deviceLocal: '<svg viewBox="0 0 24 24" fill="none"><rect x="3.5" y="4.5" width="17" height="11.5" rx="3" fill="#DCE9D5" stroke="#36523D" stroke-width="1.6"/><path d="M8.5 19.2h7M12 16v3.2" stroke="#36523D" stroke-width="1.6" stroke-linecap="round"/></svg>',
      checkout: '<svg viewBox="0 0 24 24" fill="none"><rect x="4" y="4" width="16" height="16" rx="5" fill="#DCE9D5" stroke="#36523D" stroke-width="1.6"/><path d="M8.5 12.2l2.3 2.3 4.8-5" stroke="#538462" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      gitBranch: '<svg viewBox="0 0 24 24" fill="none"><circle cx="7" cy="6.5" r="2.2" fill="#A6CFA8" stroke="#36523D" stroke-width="1.5"/><circle cx="7" cy="17.5" r="2.2" fill="#A6CFA8" stroke="#36523D" stroke-width="1.5"/><circle cx="17" cy="9.5" r="2.2" fill="#F2C8AC" stroke="#36523D" stroke-width="1.5"/><path d="M7 8.8v6.4M17 11.8c0 3.2-2.4 5.7-7.8 5.7" stroke="#36523D" stroke-width="1.6" stroke-linecap="round"/></svg>',
      attach: '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8.5" fill="#DCE9D5" stroke="#36523D" stroke-width="1.6"/><path d="M12 8.5v7M8.5 12h7" stroke="#2D4232" stroke-width="1.9" stroke-linecap="round"/></svg>',
      permReview: '<svg viewBox="0 0 24 24" fill="none"><path d="M2.8 12s3.6-6 9.2-6 9.2 6 9.2 6-3.6 6-9.2 6-9.2-6-9.2-6z" fill="#DCE9D5" stroke="#2D4232" stroke-width="1.7" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.8" fill="#F2C8AC" stroke="#2D4232" stroke-width="1.6"/></svg>',
      permDefault: '<svg viewBox="0 0 24 24" fill="none"><rect x="4.5" y="10.2" width="15" height="10" rx="3.5" fill="#F2DFB2" stroke="#2D4232" stroke-width="1.7"/><path d="M8.2 10.2V7.6a3.8 3.8 0 017.6 0v2.6" stroke="#2D4232" stroke-width="1.7" stroke-linecap="round"/><circle cx="12" cy="15.2" r="1.6" fill="#538462"/></svg>',
      permAuto: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 3.2l7.2 3v5.5c0 4.5-3.1 8-7.2 9.2-4.1-1.2-7.2-4.7-7.2-9.2V6.2l7.2-3z" fill="#CDE2CC" stroke="#2D4232" stroke-width="1.7" stroke-linejoin="round"/><path d="M9.2 12.2l2 2 3.8-4.2" stroke="#538462" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      speed: '<svg viewBox="0 0 24 24" fill="none"><path d="M13 3L6 13h5.5L10.5 21 18 11h-5.5L13 3z" fill="#F2C8AC" stroke="#2D4232" stroke-width="1.6" stroke-linejoin="round"/></svg>',
      mic: '<svg viewBox="0 0 24 24" fill="none"><rect x="8.8" y="3.5" width="6.4" height="10.2" rx="3.2" fill="#F2C8AC" stroke="#2D4232" stroke-width="1.6"/><path d="M6 11.5a6 6 0 0012 0M12 17.6V20.5" stroke="#2D4232" stroke-width="1.7" stroke-linecap="round"/></svg>',
      sendVoice: '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" fill="#D97D54"/><path d="M6 12.5v-1M9.5 8.8v6.4M12.5 6.5v11M15.5 9.2v5.6M18.5 12.5v-1" stroke="#FFFBF6" stroke-width="2" stroke-linecap="round"/></svg>'
    },
    pixel: {
      sidebarToggle: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="1" y="2" width="14" height="12" fill="#1A1A1A"/><rect x="2" y="3" width="4" height="10" fill="#FFD43B"/><rect x="7" y="3" width="7" height="10" fill="#FFFDF7"/><rect x="3" y="5" width="2" height="1" fill="#1A1A1A"/><rect x="3" y="7" width="2" height="1" fill="#1A1A1A"/></svg>',
      navBack: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="8" y="3" width="2" height="2" fill="#1A1A1A"/><rect x="6" y="5" width="2" height="2" fill="#1A1A1A"/><rect x="4" y="7" width="9" height="2" fill="#1A1A1A"/><rect x="6" y="9" width="2" height="2" fill="#1A1A1A"/><rect x="8" y="11" width="2" height="2" fill="#1A1A1A"/></svg>',
      navForward: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="6" y="3" width="2" height="2" fill="#1A1A1A"/><rect x="8" y="5" width="2" height="2" fill="#1A1A1A"/><rect x="3" y="7" width="9" height="2" fill="#1A1A1A"/><rect x="8" y="9" width="2" height="2" fill="#1A1A1A"/><rect x="6" y="11" width="2" height="2" fill="#1A1A1A"/></svg>',
      search: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="4" y="2" width="6" height="2" fill="#1A1A1A"/><rect x="2" y="4" width="2" height="6" fill="#1A1A1A"/><rect x="10" y="4" width="2" height="6" fill="#1A1A1A"/><rect x="4" y="10" width="6" height="2" fill="#1A1A1A"/><rect x="4" y="4" width="6" height="6" fill="#7DD3FC"/><rect x="10" y="10" width="2" height="2" fill="#FF4D1C"/><rect x="12" y="12" width="2" height="2" fill="#FF4D1C"/></svg>',
      moreMenu: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="7" y="2" width="2" height="2" fill="#1A1A1A"/><rect x="7" y="7" width="2" height="2" fill="#FF4D1C"/><rect x="7" y="12" width="2" height="2" fill="#1A1A1A"/></svg>',
      newChat: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="1" y="1" width="14" height="14" fill="#FF4D1C"/><rect x="7" y="3" width="2" height="10" fill="#FFFDF7"/><rect x="3" y="7" width="10" height="2" fill="#FFFDF7"/></svg>',
      automation: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="5" y="1" width="6" height="2" fill="#1A1A1A"/><rect x="3" y="3" width="10" height="10" fill="#1A1A1A"/><rect x="4" y="4" width="8" height="8" fill="#FFD43B"/><rect x="7" y="5" width="2" height="4" fill="#1A1A1A"/><rect x="7" y="8" width="4" height="2" fill="#FF4D1C"/></svg>',
      customize: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="2" y="2" width="5" height="5" fill="#FF4D1C"/><rect x="9" y="2" width="5" height="5" fill="#2B59FF"/><rect x="2" y="9" width="5" height="5" fill="#22C55E"/><rect x="9" y="9" width="5" height="5" fill="#FFD43B"/><rect x="3" y="3" width="1" height="1" fill="#FFFFFF"/><rect x="10" y="3" width="1" height="1" fill="#FFFFFF"/></svg>',
      filter: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="2" y="3" width="12" height="2" fill="#1A1A1A"/><rect x="4" y="7" width="8" height="2" fill="#1A1A1A"/><rect x="6" y="11" width="4" height="2" fill="#FF4D1C"/></svg>',
      sync: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="4" y="2" width="8" height="2" fill="#1A1A1A"/><rect x="2" y="4" width="2" height="4" fill="#1A1A1A"/><rect x="11" y="4" width="3" height="2" fill="#2B59FF"/><rect x="4" y="12" width="8" height="2" fill="#1A1A1A"/><rect x="12" y="8" width="2" height="4" fill="#1A1A1A"/><rect x="2" y="10" width="3" height="2" fill="#FF4D1C"/></svg>',
      folder: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="1" y="3" width="6" height="2" fill="#1A1A1A"/><rect x="1" y="5" width="14" height="9" fill="#1A1A1A"/><rect x="2" y="4" width="4" height="2" fill="#FFD43B"/><rect x="2" y="6" width="12" height="7" fill="#FFD43B"/><rect x="2" y="6" width="12" height="1" fill="#FFF5B8"/><rect x="2" y="12" width="12" height="1" fill="#D99B00"/></svg>',
      addConv: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="2" y="2" width="12" height="12" fill="#1A1A1A"/><rect x="3" y="3" width="10" height="10" fill="#FFFDF7"/><rect x="7" y="5" width="2" height="6" fill="#FF4D1C"/><rect x="5" y="7" width="6" height="2" fill="#FF4D1C"/></svg>',
      settings: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="6" y="1" width="4" height="14" fill="#1A1A1A"/><rect x="1" y="6" width="14" height="4" fill="#1A1A1A"/><rect x="3" y="3" width="10" height="10" fill="#1A1A1A"/><rect x="4" y="4" width="8" height="8" fill="#B8B09C"/><rect x="6" y="6" width="4" height="4" fill="#FFFDF7"/></svg>',
      quickWeb: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="4" y="1" width="8" height="14" fill="#1A1A1A"/><rect x="1" y="4" width="14" height="8" fill="#1A1A1A"/><rect x="3" y="3" width="10" height="10" fill="#2B59FF"/><rect x="4" y="4" width="4" height="3" fill="#22C55E"/><rect x="9" y="8" width="4" height="4" fill="#22C55E"/><rect x="5" y="9" width="2" height="3" fill="#22C55E"/></svg>',
      quickGemini: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="7" y="1" width="2" height="14" fill="#1A1A1A"/><rect x="1" y="7" width="14" height="2" fill="#1A1A1A"/><rect x="5" y="5" width="6" height="6" fill="#1A1A1A"/><rect x="7" y="2" width="2" height="12" fill="#FFD43B"/><rect x="2" y="7" width="12" height="2" fill="#FFD43B"/><rect x="6" y="6" width="4" height="4" fill="#FFF7CC"/></svg>',
      quickMigrate: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="2" y="2" width="12" height="12" fill="#1A1A1A"/><rect x="3" y="3" width="10" height="10" fill="#FF4D1C"/><rect x="5" y="3" width="6" height="4" fill="#FFFDF7"/><rect x="5" y="9" width="6" height="4" fill="#FFD43B"/></svg>',
      deviceLocal: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="2" y="2" width="12" height="9" fill="#1A1A1A"/><rect x="3" y="3" width="10" height="7" fill="#7DD3FC"/><rect x="6" y="11" width="4" height="2" fill="#1A1A1A"/><rect x="4" y="13" width="8" height="2" fill="#1A1A1A"/></svg>',
      checkout: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="2" y="2" width="12" height="12" fill="#1A1A1A"/><rect x="3" y="3" width="10" height="10" fill="#FFFDF7"/><rect x="5" y="8" width="2" height="2" fill="#22C55E"/><rect x="7" y="10" width="2" height="2" fill="#22C55E"/><rect x="9" y="6" width="2" height="4" fill="#22C55E"/></svg>',
      gitBranch: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="3" y="2" width="3" height="3" fill="#FF4D1C"/><rect x="3" y="11" width="3" height="3" fill="#2B59FF"/><rect x="10" y="5" width="3" height="3" fill="#22C55E"/><rect x="4" y="5" width="1" height="6" fill="#1A1A1A"/><rect x="11" y="8" width="1" height="4" fill="#1A1A1A"/><rect x="6" y="12" width="6" height="1" fill="#1A1A1A"/></svg>',
      attach: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="7" y="3" width="2" height="10" fill="#1A1A1A"/><rect x="3" y="7" width="10" height="2" fill="#1A1A1A"/></svg>',
      permReview: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="4" y="4" width="8" height="1" fill="#1A1A1A"/><rect x="2" y="5" width="2" height="1" fill="#1A1A1A"/><rect x="12" y="5" width="2" height="1" fill="#1A1A1A"/><rect x="1" y="6" width="1" height="4" fill="#1A1A1A"/><rect x="14" y="6" width="1" height="4" fill="#1A1A1A"/><rect x="2" y="10" width="2" height="1" fill="#1A1A1A"/><rect x="12" y="10" width="2" height="1" fill="#1A1A1A"/><rect x="4" y="11" width="8" height="1" fill="#1A1A1A"/><rect x="2" y="6" width="12" height="4" fill="#FFFDF7"/><rect x="4" y="5" width="8" height="6" fill="#FFFDF7"/><rect x="6" y="6" width="4" height="4" fill="#2B59FF"/><rect x="7" y="7" width="2" height="2" fill="#1A1A1A"/><rect x="6" y="6" width="1" height="1" fill="#7DD3FC"/></svg>',
      permDefault: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="5" y="2" width="6" height="1" fill="#1A1A1A"/><rect x="4" y="3" width="2" height="4" fill="#1A1A1A"/><rect x="10" y="3" width="2" height="4" fill="#1A1A1A"/><rect x="2" y="7" width="12" height="7" fill="#1A1A1A"/><rect x="3" y="8" width="10" height="5" fill="#FFD43B"/><rect x="3" y="8" width="10" height="1" fill="#FFF5B8"/><rect x="7" y="9" width="2" height="3" fill="#FF4D1C"/></svg>',
      permAuto: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="3" y="2" width="10" height="2" fill="#1A1A1A"/><rect x="2" y="3" width="12" height="6" fill="#1A1A1A"/><rect x="3" y="9" width="10" height="2" fill="#1A1A1A"/><rect x="4" y="11" width="8" height="2" fill="#1A1A1A"/><rect x="6" y="13" width="4" height="1" fill="#1A1A1A"/><rect x="3" y="3" width="10" height="6" fill="#22C55E"/><rect x="4" y="9" width="8" height="2" fill="#22C55E"/><rect x="6" y="11" width="4" height="2" fill="#22C55E"/><rect x="4" y="4" width="2" height="3" fill="#86EFAC"/><rect x="7" y="6" width="2" height="3" fill="#FFFDF7"/><rect x="6" y="7" width="4" height="1" fill="#FFFDF7"/></svg>',
      speed: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="8" y="1" width="3" height="4" fill="#FF4D1C"/><rect x="5" y="5" width="6" height="3" fill="#FFD43B"/><rect x="5" y="8" width="6" height="3" fill="#FF4D1C"/><rect x="5" y="11" width="3" height="4" fill="#FFD43B"/></svg>',
      mic: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="6" y="2" width="4" height="7" fill="#1A1A1A"/><rect x="7" y="3" width="2" height="5" fill="#FF4D1C"/><rect x="4" y="7" width="1" height="3" fill="#1A1A1A"/><rect x="11" y="7" width="1" height="3" fill="#1A1A1A"/><rect x="5" y="10" width="6" height="1" fill="#1A1A1A"/><rect x="7" y="11" width="2" height="3" fill="#1A1A1A"/></svg>',
      sendVoice: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="1" y="1" width="14" height="14" fill="#2B59FF"/><rect x="3" y="7" width="2" height="2" fill="#FFFFFF"/><rect x="6" y="4" width="2" height="8" fill="#FFFFFF"/><rect x="9" y="3" width="2" height="10" fill="#FFFFFF"/><rect x="12" y="5" width="2" height="6" fill="#FFFFFF"/></svg>'
    }
  });

  const THEME_BACKDROPS = Object.freeze({
    aurora: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 800" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="ag_au1" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#7C3AED" stop-opacity="0.58"/><stop offset="48%" stop-color="#3B82F6" stop-opacity="0.22"/><stop offset="100%" stop-color="#080A14" stop-opacity="0"/></radialGradient><radialGradient id="ag_au2" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#06B6D4" stop-opacity="0.5"/><stop offset="50%" stop-color="#6366F1" stop-opacity="0.18"/><stop offset="100%" stop-color="#080A14" stop-opacity="0"/></radialGradient><radialGradient id="ag_au3" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#EC4899" stop-opacity="0.34"/><stop offset="55%" stop-color="#7C3AED" stop-opacity="0.14"/><stop offset="100%" stop-color="#080A14" stop-opacity="0"/></radialGradient><radialGradient id="ag_au4" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#38BDF8" stop-opacity="0.22"/><stop offset="52%" stop-color="#A78BFA" stop-opacity="0.14"/><stop offset="100%" stop-color="#080A14" stop-opacity="0"/></radialGradient><radialGradient id="ag_au5" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#8B5CF6" stop-opacity="0.2"/><stop offset="56%" stop-color="#22D3EE" stop-opacity="0.12"/><stop offset="100%" stop-color="#080A14" stop-opacity="0"/></radialGradient><linearGradient id="ag_r1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#38BDF8" stop-opacity="0"/><stop offset="35%" stop-color="#38BDF8" stop-opacity="0.18"/><stop offset="68%" stop-color="#A78BFA" stop-opacity="0.22"/><stop offset="100%" stop-color="#F472B6" stop-opacity="0"/></linearGradient><linearGradient id="ag_r2" x1="1" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#F472B6" stop-opacity="0"/><stop offset="45%" stop-color="#8B5CF6" stop-opacity="0.16"/><stop offset="80%" stop-color="#22D3EE" stop-opacity="0.14"/><stop offset="100%" stop-color="#080A14" stop-opacity="0"/></linearGradient></defs><rect width="1280" height="800" fill="#080A14"/><ellipse cx="282" cy="144" rx="742" ry="464" fill="url(#ag_au1)"/><ellipse cx="1050" cy="224" rx="666" ry="416" fill="url(#ag_au2)"/><ellipse cx="691" cy="672" rx="640" ry="400" fill="url(#ag_au3)"/><ellipse cx="486" cy="352" rx="563" ry="352" fill="url(#ag_au4)"/><ellipse cx="922" cy="448" rx="538" ry="336" fill="url(#ag_au5)"/><path d="M-80 310 C 220 120, 540 430, 880 190 C 1060 80, 1210 170, 1360 120 L 1360 350 C 1100 440, 850 320, 600 490 C 340 620, 80 460, -80 520 Z" fill="url(#ag_r1)"/><path d="M-60 500 C 280 290, 640 520, 1020 290 C 1170 210, 1280 265, 1360 240 L 1360 470 C 1060 550, 720 550, 420 630 C 190 680, 30 600, -60 650 Z" fill="url(#ag_r2)"/><circle cx="940" cy="230" r="165" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="1.2"/><circle cx="940" cy="230" r="225" fill="none" stroke="rgba(167,139,250,0.09)" stroke-width="1"/><g fill="#FFFFFF" opacity="0.5"><circle cx="220" cy="120" r="1.2"/><circle cx="420" cy="84" r="1.6"/><circle cx="640" cy="142" r="1.1"/><circle cx="840" cy="96" r="1.5"/><circle cx="1080" cy="138" r="1.2"/><circle cx="1140" cy="310" r="1.4"/><circle cx="260" cy="340" r="1.1"/><circle cx="1010" cy="450" r="1.2"/><circle cx="480" cy="230" r="1"/><circle cx="720" cy="275" r="1.3"/></g></svg>',
    washi: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 800" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="ag_ws" cx="76%" cy="22%" r="28%"><stop offset="0%" stop-color="#D96B52" stop-opacity="0.22"/><stop offset="55%" stop-color="#E5B98A" stop-opacity="0.1"/><stop offset="100%" stop-color="#F6F1E7" stop-opacity="0"/></radialGradient><linearGradient id="ag_m1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#4A4A46" stop-opacity="0.14"/><stop offset="100%" stop-color="#F6F1E7" stop-opacity="0"/></linearGradient><linearGradient id="ag_m2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#2D2D29" stop-opacity="0.24"/><stop offset="100%" stop-color="#F6F1E7" stop-opacity="0.02"/></linearGradient><linearGradient id="ag_m3" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1E1D1A" stop-opacity="0.19"/><stop offset="100%" stop-color="#F6F1E7" stop-opacity="0"/></linearGradient></defs><rect width="1280" height="800" fill="#F6F1E7"/><rect width="1280" height="800" fill="url(#ag_ws)"/><circle cx="965" cy="175" r="64" fill="#C83E2B" fill-opacity="0.11"/><circle cx="965" cy="175" r="42" fill="#C83E2B" fill-opacity="0.09"/><path d="M-20 475 Q 190 320, 360 405 T 710 345 T 1050 400 T 1300 325 L 1300 800 L -20 800 Z" fill="url(#ag_m1)"/><path d="M-20 550 Q 240 395, 445 480 T 860 415 T 1300 485 L 1300 800 L -20 800 Z" fill="url(#ag_m2)"/><path d="M-20 635 Q 290 530, 560 590 T 1100 520 T 1300 580 L 1300 800 L -20 800 Z" fill="url(#ag_m3)"/><g stroke="#2B2722" stroke-opacity="0.22" fill="none" stroke-linecap="round"><path d="M210 125 C 295 118, 365 86, 445 102 C 490 112, 535 88, 575 72" stroke-width="2.4"/><path d="M365 96 C 388 68, 422 48, 460 40" stroke-width="1.5"/><path d="M425 100 C 455 124, 480 138, 512 142" stroke-width="1.2"/></g><g fill="#C83E2B" fill-opacity="0.34"><circle cx="448" cy="44" r="3.8"/><circle cx="468" cy="38" r="2.8"/><circle cx="505" cy="92" r="3.5"/><circle cx="560" cy="75" r="3.1"/><circle cx="490" cy="136" r="2.9"/></g><g stroke="#2C2924" stroke-opacity="0.32" stroke-width="1.6" fill="none" stroke-linecap="round"><path d="M815 182 q 8 -7 16 0 q 8 -7 16 0"/><path d="M862 206 q 6 -5 12 0 q 6 -5 12 0"/><path d="M780 214 q 5 -4 10 0 q 5 -4 10 0"/></g></svg>',
    cyber: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 800" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="ag_cs" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#050814"/><stop offset="56%" stop-color="#0C1129"/><stop offset="100%" stop-color="#190B26"/></linearGradient><radialGradient id="ag_cg" cx="56%" cy="54%" r="46%"><stop offset="0%" stop-color="#FF2A85" stop-opacity="0.24"/><stop offset="55%" stop-color="#00F0FF" stop-opacity="0.1"/><stop offset="100%" stop-color="#050814" stop-opacity="0"/></radialGradient><linearGradient id="ag_gf" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#00F0FF" stop-opacity="0.02"/><stop offset="40%" stop-color="#00F0FF" stop-opacity="0.24"/><stop offset="100%" stop-color="#FF2A85" stop-opacity="0.32"/></linearGradient></defs><rect width="1280" height="800" fill="url(#ag_cs)"/><rect width="1280" height="800" fill="url(#ag_cg)"/><g fill="#080D1D" stroke="rgba(0,240,255,0.14)" stroke-width="1"><rect x="260" y="270" width="76" height="235"/><rect x="348" y="205" width="64" height="300"/><rect x="424" y="305" width="90" height="200"/><rect x="965" y="230" width="74" height="275"/><rect x="1052" y="170" width="86" height="335"/><rect x="1152" y="260" width="96" height="245"/></g><g fill="#00F0FF" opacity="0.35"><rect x="364" y="230" width="32" height="2.5"/><rect x="364" y="244" width="22" height="2.5"/><rect x="1068" y="198" width="50" height="2.5"/><rect x="1068" y="214" width="34" height="2.5"/><rect x="1172" y="288" width="48" height="2.5"/></g><g fill="#FF2A85" opacity="0.45"><rect x="278" y="296" width="38" height="2.5"/><rect x="984" y="260" width="36" height="2.5"/><rect x="1068" y="232" width="52" height="2.5"/></g><g stroke="url(#ag_gf)" stroke-width="1"><line x1="0" y1="505" x2="1280" y2="505"/><line x1="0" y1="540" x2="1280" y2="540"/><line x1="0" y1="585" x2="1280" y2="585"/><line x1="0" y1="645" x2="1280" y2="645"/><line x1="0" y1="720" x2="1280" y2="720"/><line x1="720" y1="505" x2="720" y2="800"/><line x1="720" y1="505" x2="500" y2="800"/><line x1="720" y1="505" x2="260" y2="800"/><line x1="720" y1="505" x2="-40" y2="800"/><line x1="720" y1="505" x2="940" y2="800"/><line x1="720" y1="505" x2="1180" y2="800"/><line x1="720" y1="505" x2="1460" y2="800"/></g><circle cx="720" cy="300" r="185" fill="none" stroke="rgba(0,240,255,0.12)" stroke-width="1" stroke-dasharray="6 8"/><circle cx="720" cy="300" r="245" fill="none" stroke="rgba(255,42,133,0.1)" stroke-width="1" stroke-dasharray="2 10"/></svg>',
    botanical: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 800" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="ag_bs" cx="82%" cy="16%" r="55%"><stop offset="0%" stop-color="#F6DFB7" stop-opacity="0.56"/><stop offset="55%" stop-color="#E7F0DF" stop-opacity="0.24"/><stop offset="100%" stop-color="#FAF6EE" stop-opacity="0"/></radialGradient><radialGradient id="ag_bg" cx="20%" cy="84%" r="48%"><stop offset="0%" stop-color="#CBE0C8" stop-opacity="0.45"/><stop offset="100%" stop-color="#FAF6EE" stop-opacity="0"/></radialGradient></defs><rect width="1280" height="800" fill="url(#ag_bs)"/><rect width="1280" height="800" fill="url(#ag_bg)"/><g fill="#538462" fill-opacity="0.07"><path d="M1040 -20 C 950 95, 1005 215, 1150 250 C 1185 135, 1155 35, 1040 -20 Z"/><path d="M1230 45 C 1085 112, 1040 245, 1155 340 C 1245 258, 1285 148, 1230 45 Z"/><path d="M880 35 C 835 122, 885 205, 995 218 C 1008 135, 962 68, 880 35 Z"/></g><g stroke="#538462" stroke-opacity="0.26" stroke-width="1.7" fill="none" stroke-linecap="round"><path d="M1260 18 C 1170 86, 1105 160, 1055 268"/><path d="M1165 92 C 1120 74, 1082 84, 1066 112 C 1106 122, 1142 114, 1165 92 Z" fill="#A9CCA9" fill-opacity="0.24"/><path d="M1122 148 C 1158 158, 1192 178, 1198 208 C 1156 202, 1128 182, 1122 148 Z" fill="#EBB896" fill-opacity="0.22"/><path d="M1088 204 C 1042 192, 1008 202, 996 228 C 1032 238, 1068 228, 1088 204 Z" fill="#A9CCA9" fill-opacity="0.24"/></g><ellipse cx="320" cy="680" rx="140" ry="80" fill="#E39B6D" fill-opacity="0.1"/></svg>',
    pixel: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 800" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges"><rect x="1028" y="96" width="64" height="64" fill="#FFD43B"/><rect x="1038" y="86" width="44" height="84" fill="#FFD43B"/><rect x="1018" y="106" width="84" height="44" fill="#FFD43B"/><rect x="1042" y="106" width="36" height="36" fill="#FFF3B0"/><g fill="#FFFDF7"><rect x="340" y="120" width="112" height="18"/><rect x="358" y="102" width="76" height="18"/><rect x="376" y="88" width="40" height="14"/><rect x="780" y="156" width="92" height="16"/><rect x="798" y="140" width="56" height="16"/></g><g fill="#D7CEB7"><rect x="340" y="138" width="112" height="6"/><rect x="780" y="172" width="92" height="6"/></g><g fill="#DCD3BC"><rect x="0" y="540" width="1280" height="260"/><rect x="290" y="502" width="180" height="38"/><rect x="326" y="466" width="108" height="36"/><rect x="362" y="438" width="36" height="28"/><rect x="890" y="484" width="250" height="56"/><rect x="944" y="444" width="144" height="40"/><rect x="990" y="412" width="54" height="32"/></g></svg>'
  });

  const STOP_CANCEL_RE = /\b(?:stop|cancel|abort)\b|(?:停止|取消)/i;

  function isComposerStopButton(label, btnRect, composerRect) {
    if (!label || !btnRect || !composerRect) return false;
    if (btnRect.width <= 0 || btnRect.height <= 0) return false;
    if (btnRect.top < composerRect.top + composerRect.height * 0.45) return false;
    if (btnRect.left < composerRect.left + composerRect.width * 0.5) return false;
    return STOP_CANCEL_RE.test(label);
  }

  // Classify an icon element (SVG or static non-composer SVG IMG) into one of the 26 semantic icon keys.
  // Pure function usable in Node.js tests with minimal mock objects.
  function classifyIconDescriptor(desc) {
    if (!desc || typeof desc !== 'object') return '';
    const tagName = String(desc.tagName || '').toLowerCase();
    const src = String(desc.src || '').toLowerCase();
    const own = String(desc.ownText || '').toLowerCase();
    const cls = String(desc.className || '').toLowerCase();
    const containerText = String(desc.containerText || '').toLowerCase();
    const containerAria = String(desc.containerAria || '').toLowerCase();
    const combined = (own + ' ' + containerAria + ' ' + containerText).trim();
    const inTopbar = Boolean(desc.inTopbar);
    const inSidebar = Boolean(desc.inSidebar);
    const inComposer = Boolean(desc.inComposer);

    // 0. Never replace user/content images (e.g. uploaded image previews in composer, avatars, raster/blob images)
    if (tagName === 'img') {
      if (inComposer) return '';
      if (/^(blob:|file:|data:image\/(?!svg\+xml))/i.test(src)) return '';
      if (/\.(png|jpe?g|webp|gif|bmp|avif)([?#]|$)/i.test(src)) return '';
      if (/(user_uploaded|attachment|media_|avatar|googleusercontent)/i.test(src)) return '';
    }

    // 0b. Never replace dropdown chevrons, carets, close X, or remove/delete/preview controls
    if (/chevron|caret|triangle|lucide-x\b|close/.test(cls)) return '';
    if (/\b(remove|delete|dismiss|preview)\b|(移除|删除|预览)/i.test(combined)) return '';

    // 1. Quick-start suggestions on main canvas
    if (/(帮我构建一个\s*web|build\s+a\s+web\s+app|web\s+应用)/i.test(combined)) return 'quickWeb';
    if (/(添加\s*gemini|add\s+gemini|gemini\s+功能)/i.test(combined)) return 'quickGemini';
    if (/(迁移.*配置|migrate.*config|其他\s*ai\s*开发工具)/i.test(combined)) return 'quickMigrate';

    // 2. Sidebar icon-only add-conversation button (e.g. "+" next to 对话列表) before newChat
    if (inSidebar && desc.isCompactIconOnly && !desc.isTopCta && (/(新建对话|新对话|new conversation|new chat|add conversation|新增对话|添加对话)/i.test(combined) || /lucide-plus\b/.test(cls))) {
      return 'addConv';
    }

    // 3. Primary sidebar navigation & controls
    if (/(新建对话|新对话|new conversation|new chat)/i.test(combined)) return 'newChat';
    if (/(自动化任务|自动化|automations?|scheduled)/i.test(combined)) return 'automation';
    if (/(自定义配置|自定义|customizations?|customize)/i.test(combined)) return 'customize';
    if (/(^|\s)(设置|settings?)(\s|$)/i.test(containerText) || /(^|\s)(设置|settings?)(\s|$)/i.test(containerAria)) return 'settings';

    // 3. Topbar controls
    if (/(toggle sidebar|sidebar|侧边栏|折叠|展开)/i.test(combined) || /panel-left/.test(cls)) return 'sidebarToggle';
    if (inTopbar && (/(go back|back|后退|返回)/i.test(combined) || /arrow-left/.test(cls))) return 'navBack';
    if (inTopbar && (/(go forward|forward|前进)/i.test(combined) || /arrow-right/.test(cls))) return 'navForward';
    if (/(^|\s)(搜索|查找|search|find)(\s|$)/i.test(combined) || /lucide-search|\bsearch\b/.test(cls)) return 'search';
    if (inTopbar && (/(more|menu|更多|选项)/i.test(combined) || /ellipsis|more-vertical/.test(cls))) return 'moreMenu';

    // 4. Permission modes (Local Permissions menu + composer pill) & composer controls
    if (/(执行前请求确认|每条命令都需要手动批准|ask for review|request review|always ask)/i.test(combined) || /lucide-eye\b/.test(cls)) return 'permReview';
    if (/(极速|无限制运行所有命令|fast|turbo|planning|规划)/i.test(combined) || /lucide-zap|lucide-gauge/.test(cls)) return 'speed';
    if (/(敏感操作前请求确认|ask before sensitive)/i.test(combined) || /lucide-lock\b/.test(cls) || (inComposer && /^(默认|default)(\s|$)/i.test(containerText))) return 'permDefault';
    if (/(自动判断是否允许运行命令|auto[- ]?decide)/i.test(combined) || /lucide-shield/.test(cls) || (inComposer && /^(自动|auto)(\s|$)/i.test(containerText))) return 'permAuto';
    if (/(本机电脑|本机|local machine|this computer|local computer)/i.test(combined) || /lucide-monitor|lucide-laptop/.test(cls)) return 'deviceLocal';
    if (/(本地检出|local checkout|checkout|worktree)/i.test(combined)) return 'checkout';
    if (/(configure branch|branch|分支)/i.test(combined) || /git-branch/.test(cls)) return 'gitBranch';
    if (/(麦克风|语音输入|microphone|dictate|voice input)/i.test(combined) || /lucide-mic\b/.test(cls)) return 'mic';
    if (inComposer && !STOP_CANCEL_RE.test(combined) && (/(语音对话|发送|send|submit|audio|voice mode|start voice)/i.test(combined) || /audio-lines|waveform|lucide-send|arrow-up/.test(cls))) return 'sendVoice';
    const isExistingAttachment = /\b(attached|attachments?)\b/i.test(combined) && !/\b(add|upload|attach\s+a?)\b/i.test(combined);
    if (
      inComposer &&
      !isExistingAttachment &&
      (/(add\s+(context|file|files|image|images|media|attachment|attachments)|attach(\s+a)?\s+(file|files|image|images|media|context)|upload\s+(image|images|file|files)|^attach$|添加上下文|添加附件|添加文件|添加图片|附加文件|上传图片|上传文件|^添加$|^附件$)/i.test(combined) ||
        /lucide-plus\b|lucide-paperclip\b/.test(cls))
    ) {
      return 'attach';
    }

    // 5. Sidebar section actions & folders
    if (/(filter|sort|筛选|排序)/i.test(combined) || /list-filter|lucide-filter/.test(cls)) return 'filter';
    if (/(refresh|sync|reload|刷新|同步)/i.test(combined) || /refresh-cw|rotate-cw|lucide-sync/.test(cls)) return 'sync';
    if (inSidebar && (/lucide-plus\b/.test(cls) || /(add conversation|新增对话|添加对话)/i.test(combined))) return 'addConv';
    if (/lucide-folder|folder-open|\bfolder\b/.test(cls) || /folder|文件夹/.test(containerAria)) return 'folder';

    // 6. General Lucide fallbacks
    if (/lucide-clock|lucide-timer/.test(cls)) return 'automation';
    if (/lucide-blocks|lucide-sliders|lucide-puzzle/.test(cls)) return 'customize';
    if (/lucide-settings|lucide-cog/.test(cls)) return 'settings';
    if (/lucide-globe/.test(cls)) return 'quickWeb';
    if (/lucide-sparkles/.test(cls)) return 'quickGemini';
    if (/lucide-ellipsis-vertical|lucide-more-vertical/.test(cls)) return 'moreMenu';

    return '';
  }

  function buildIconCssRules(targetPresetId) {
    const lines = [
      `html[data-aglaunch-theme-active="1"][data-aglaunch-theme-icons="1"] svg[data-agl-icon] {`,
      `  background-repeat: no-repeat !important;`,
      `  background-position: center center !important;`,
      `  background-size: contain !important;`,
      `}`,
      `html[data-aglaunch-theme-active="1"][data-aglaunch-theme-icons="1"] svg[data-agl-icon] > * {`,
      `  opacity: 0 !important;`,
      `  visibility: hidden !important;`,
      `}`,
      `html[data-aglaunch-theme-active="1"][data-aglaunch-theme-icons="1"] img[data-agl-icon] {`,
      `  object-position: -9999px -9999px !important;`,
      `  background-repeat: no-repeat !important;`,
      `  background-position: center center !important;`,
      `  background-size: contain !important;`,
      `}`
    ];

    const presetList = targetPresetId
      ? THEME_PRESETS.filter((p) => p.id === targetPresetId)
      : THEME_PRESETS;

    for (let i = 0; i < presetList.length; i++) {
      const id = presetList[i].id;
      const pack = THEME_ICONS[id];
      if (!pack) continue;
      for (let j = 0; j < ICON_KEYS.length; j++) {
        const key = ICON_KEYS[j];
        const uri = encodeSvgDataUri(pack[key]);
        if (!uri) continue;
        lines.push(
          `html[data-aglaunch-theme="${id}"][data-aglaunch-theme-icons="1"] [data-agl-icon="${key}"] { background-image: ${uri} !important; }`
        );
      }
    }
    return lines.join('\n');
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      THEME_PRESET_IDS,
      DEFAULT_THEME_CONFIG,
      ICON_KEYS,
      THEME_PRESETS,
      THEME_ICONS,
      THEME_BACKDROPS,
      STOP_CANCEL_RE,
      normalizeThemeConfig,
      getPresetById,
      encodeSvgDataUri,
      classifyIconDescriptor,
      isComposerStopButton,
      buildIconCssRules
    };
    return;
  }

  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__AGL_THEME_INSTALLED__) return;

  const isLocalHub = (location.protocol === 'https:' || location.protocol === 'http:') &&
    (location.hostname === '127.0.0.1' || location.hostname === 'localhost');
  if (!isLocalHub) return;

  window.__AGL_THEME_INSTALLED__ = true;

  const init = typeof __AGL_THEME_INIT__ !== 'undefined' && __AGL_THEME_INIT__ ? __AGL_THEME_INIT__ : {};
  let themeConfig = normalizeThemeConfig(init.config);
  if (typeof __AGL_THEME_INIT__ !== 'undefined') {
    try { __AGL_THEME_INIT__ = null; } catch (_) {}
  }

  const STYLE_ID = 'aglaunch-theme-style';
  const ICON_STYLE_ID = 'aglaunch-theme-icons-style';
  const BACKDROP_ID = 'aglaunch-theme-backdrop';
  const SKIP_SUBTREE_SELECTOR = [
    '[data-aglaunch-ui]',
    '[data-aglaunch-skip]',
    '.monaco-editor',
    '.xterm',
    '.cm-editor',
    'pre',
    'code',
    'canvas',
    'video',
    '.markdown',
    '.markdown-body',
    '.prose'
  ].join(',');
  const STRUCTURAL_TAGS = new Set(['DIV', 'MAIN', 'ASIDE', 'NAV', 'SECTION', 'HEADER', 'FOOTER', 'ARTICLE']);
  const SKIP_SELF_SELECTOR = 'button, a, input, textarea, select, [role="button"], [role="switch"], [role="tab"], [role="menuitem"], [role="option"], [role="tooltip"]';
  const MODAL_SELECTOR = '[role="dialog"], [aria-modal="true"], dialog, [role="menu"], [role="listbox"], [data-radix-popper-content-wrapper]';

  let scanTimer = null;
  let scanIdleHandle = 0;
  let scanDirtyWhileHidden = false;
  let pendingForceRescan = false;
  let lastAppliedPolarity = '';
  let lastAppearanceSig = '';
  let ignoredIcons = new WeakSet();
  let ignoredSurfaces = new WeakSet();
  let checkedCtaNodes = new WeakSet();
  let dynamicModeIcons = new WeakSet();
  const stateListeners = new Set();

  function resetScanCaches() {
    ignoredIcons = new WeakSet();
    ignoredSurfaces = new WeakSet();
    checkedCtaNodes = new WeakSet();
  }

  function detectNativeAppearanceSig() {
    const html = document.documentElement;
    const body = document.body;
    const hAttr = (html && (html.getAttribute('data-theme') || html.getAttribute('data-color-scheme'))) || '';
    const bAttr = (body && (body.getAttribute('data-theme') || body.getAttribute('data-color-scheme'))) || '';
    const cls = ((html && html.className) || '') + ' ' + ((body && body.className) || '');
    const hasDark = /\b(dark|theme-dark)\b/i.test(cls) ? '1' : '0';
    const hasLight = /\b(light|theme-light)\b/i.test(cls) ? '1' : '0';
    return hAttr + '|' + bAttr + '|' + hasDark + '|' + hasLight;
  }

  function emitStateChange() {
    const preset = getPresetById(themeConfig.preset);
    const snap = {
      config: Object.assign({}, themeConfig),
      preset,
      active: Boolean(preset),
      polarity: preset ? preset.polarity : ''
    };
    for (const fn of stateListeners) {
      try { fn(snap); } catch (_) {}
    }
  }

  function sendLauncherMsg(payload) {
    try {
      console.debug('__AGL_MSG__' + JSON.stringify(payload));
    } catch (_) {}
  }

  function buildThemeStylesheet() {
    return `
      /* Built-in Theme Backdrop Layer */
      #${BACKDROP_ID} {
        position: fixed;
        inset: 0;
        width: 100vw;
        height: 100vh;
        pointer-events: none;
        overflow: hidden;
        display: none;
        z-index: -9999;
        contain: strict;
      }
      #${BACKDROP_ID} svg {
        width: 100%;
        height: 100%;
        display: block;
      }
      html[data-aglaunch-theme="botanical"] #${BACKDROP_ID} {
        background-color: #FAF6EE;
        background-image: radial-gradient(circle at 2px 2px, rgba(111, 140, 116, 0.16) 1px, transparent 0);
        background-size: 24px 24px;
        background-repeat: repeat;
      }
      html[data-aglaunch-theme="pixel"] #${BACKDROP_ID} {
        background-color: #EFE9D8;
        background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='8' height='8'%3E%3Crect x='0' y='0' width='2' height='2' fill='%23E1D8C1'/%3E%3Crect x='4' y='4' width='2' height='2' fill='%23E1D8C1'/%3E%3C/svg%3E");
        background-size: 8px 8px;
        background-repeat: repeat;
        image-rendering: pixelated;
      }
      html[data-aglaunch-theme-active="1"][data-aglaunch-theme-backdrop="1"]:not([data-aglaunch-skin-mode="blend"][data-aglaunch-skin-scope="full"]) #${BACKDROP_ID} {
        display: block;
      }

      /* Reveal backdrop cleanly behind neutral app surfaces (when no full-window blend skin overrides it) */
      html[data-aglaunch-theme-active="1"]:not([data-aglaunch-skin-mode="blend"][data-aglaunch-skin-scope="full"]),
      html[data-aglaunch-theme-active="1"]:not([data-aglaunch-skin-mode="blend"][data-aglaunch-skin-scope="full"]) body {
        background-color: var(--aglt-bg) !important;
        background-image: none !important;
      }
      html[data-aglaunch-theme-active="1"] body {
        isolation: isolate !important;
      }
      html[data-aglaunch-theme-active="1"] [data-aglaunch-theme-surface="canvas"],
      html[data-aglaunch-theme-active="1"] [data-aglaunch-theme-surface="clear"] {
        background-color: transparent !important;
        background-image: none !important;
      }
      html[data-aglaunch-theme-active="1"] [data-aglaunch-theme-surface="sidebar"],
      html[data-aglaunch-theme-active="1"] [data-aglaunch-surface="sidebar"] {
        background-color: var(--aglt-sidebar-bg) !important;
        border-color: var(--aglt-sidebar-border) !important;
        backdrop-filter: var(--aglt-sidebar-backdrop-filter, none) !important;
        -webkit-backdrop-filter: var(--aglt-sidebar-backdrop-filter, none) !important;
      }
      /* When custom wallpaper skin is also active, blend the theme's sidebar hue with user's surfaceOpacity slider */
      html[data-aglaunch-theme-active="1"][data-aglaunch-skin-active="1"][data-aglaunch-skin-mode="blend"][data-aglaunch-skin-scope="full"] [data-aglaunch-theme-surface="sidebar"],
      html[data-aglaunch-theme-active="1"][data-aglaunch-skin-active="1"][data-aglaunch-skin-mode="blend"][data-aglaunch-skin-scope="full"] [data-aglaunch-surface="sidebar"] {
        background-color: rgba(var(--aglt-sidebar-rgb), max(0.32, var(--aglaunch-surface-alpha, 0.45))) !important;
      }
      /* Prevent nested neutral/sticky sidebar wrappers & headers from showing mismatched cool-gray patches */
      /* Exclusions live inside :where() so the hover/selected rules below always out-rank this reset. */
      html[data-aglaunch-theme-active="1"] [data-aglt-sidebar="1"] :where(div, section, header, footer, nav, ul, li, a, button):where(:not([data-aglaunch-theme-cta="1"]):not([data-aglaunch-ui]):not([aria-selected="true"]):not([aria-current="page"]):not([data-active="true"]):not([data-state="active"]):not([data-selected="true"])) {
        background-color: transparent !important;
        background-image: none !important;
      }
      html[data-aglaunch-theme-active="1"] [data-aglt-sidebar="1"] :where(a, button, [role="button"], [role="treeitem"], [role="listitem"]):not([data-aglaunch-theme-cta="1"]):hover {
        background-color: var(--aglt-hover-bg) !important;
      }
      html[data-aglaunch-theme-active="1"] [data-aglt-sidebar="1"] :where([aria-selected="true"], [aria-current="page"], [data-active="true"], [data-state="active"], [data-selected="true"]):not([data-aglaunch-theme-cta="1"]) {
        background-color: var(--aglt-accent-soft) !important;
      }
      html[data-aglaunch-theme-active="1"] [data-aglaunch-theme-surface="panel"] {
        background-color: var(--aglt-panel-bg) !important;
        border-color: var(--aglt-panel-border) !important;
        box-shadow: var(--aglt-panel-shadow, none) !important;
      }
      /* Neutral fills inside the main canvas (chat bubbles, inline cards): recolor only, no card chrome. */
      html[data-aglaunch-theme-active="1"] [data-aglaunch-theme-surface="inset"] {
        background-color: var(--aglt-panel-bg) !important;
      }
      html[data-aglaunch-theme-active="1"][data-aglaunch-skin-active="1"][data-aglaunch-skin-mode="blend"] :is([data-aglaunch-theme-surface="panel"], [data-aglaunch-theme-surface="inset"]):not([data-aglaunch-theme-composer="1"]) {
        background-color: rgba(var(--aglt-panel-rgb), max(0.36, var(--aglaunch-surface-alpha, 0.45))) !important;
      }
      html[data-aglaunch-theme-active="1"] [data-aglaunch-theme-surface="modal"] {
        background-color: var(--aglt-modal-bg) !important;
        border-color: var(--aglt-panel-border) !important;
        backdrop-filter: var(--aglt-panel-backdrop-filter, none) !important;
        -webkit-backdrop-filter: var(--aglt-panel-backdrop-filter, none) !important;
      }

      /* Shared theme semantic token overrides */
      html[data-aglaunch-theme-active="1"] {
        color-scheme: var(--aglt-color-scheme);
        --background: var(--aglt-bg);
        --foreground: var(--aglt-fg);
        --card: var(--aglt-panel-bg);
        --card-border: var(--aglt-panel-border);
        --sidebar: var(--aglt-sidebar-bg);
        --border: var(--aglt-border);
        --muted-foreground: var(--aglt-muted);
        --primary: var(--aglt-accent);
        --accent: var(--aglt-accent-soft);
      }

      html[data-aglaunch-theme-active="1"] body {
        color: var(--aglt-fg) !important;
        font-family: var(--aglt-font-ui) !important;
      }

      /* High-legibility text & input harmonization (excluding code editors & launcher overlay UI) */
      html[data-aglaunch-theme-active="1"] :where(h1, h2, h3, button, a, input, textarea, [contenteditable="true"]):not([data-aglaunch-theme-cta="1"]):not([data-aglaunch-theme-send="1"]):not([data-aglaunch-ui]):not([data-aglaunch-ui] *):not(.monaco-editor *):not(.xterm *):not(.cm-editor *):not(pre *) {
        color: var(--aglt-fg);
      }
      html[data-aglaunch-theme-active="1"] :where(input, textarea):not([data-aglaunch-ui] *)::placeholder {
        color: var(--aglt-placeholder) !important;
        opacity: 1 !important;
      }
      html[data-aglaunch-theme-active="1"] :where(h1):not([data-aglaunch-ui] *) {
        font-family: var(--aglt-font-display) !important;
        text-shadow: var(--aglt-heading-shadow, none);
      }

      /* Composer highlight */
      html[data-aglaunch-theme-active="1"] [data-aglaunch-theme-composer="1"] {
        background-color: var(--aglt-composer-bg) !important;
        border: var(--aglt-composer-border) !important;
        border-radius: var(--aglt-composer-radius) !important;
        box-shadow: var(--aglt-composer-shadow) !important;
        backdrop-filter: var(--aglt-panel-backdrop-filter, blur(20px)) !important;
        -webkit-backdrop-filter: var(--aglt-panel-backdrop-filter, blur(20px)) !important;
      }
      html[data-aglaunch-theme-active="1"] [data-aglaunch-theme-composer="1"] [data-aglaunch-theme-send="1"] {
        background: var(--aglt-send-bg) !important;
        color: var(--aglt-send-fg) !important;
        border: var(--aglt-send-border) !important;
        border-radius: var(--aglt-send-radius) !important;
        box-shadow: var(--aglt-send-shadow, none) !important;
      }

      /* Primary New Chat CTA highlight */
      html[data-aglaunch-theme-active="1"] [data-aglaunch-theme-cta="1"] {
        background: var(--aglt-cta-bg) !important;
        color: var(--aglt-cta-fg) !important;
        border: var(--aglt-cta-border) !important;
        border-radius: var(--aglt-cta-radius) !important;
        box-shadow: var(--aglt-cta-shadow, none) !important;
      }
      html[data-aglaunch-theme-active="1"] [data-aglaunch-theme-cta="1"] :where(span, div, p, svg, kbd) {
        color: var(--aglt-cta-fg) !important;
      }

      /* Quick suggestion chips */
      html[data-aglaunch-theme-active="1"] [data-aglaunch-theme-sugg="1"] {
        background: var(--aglt-sugg-bg) !important;
        border: var(--aglt-sugg-border) !important;
        border-radius: var(--aglt-sugg-radius) !important;
        box-shadow: var(--aglt-sugg-shadow, none) !important;
      }

      /* Custom Scrollbar */
      html[data-aglaunch-theme-active="1"] ::-webkit-scrollbar-thumb {
        background: var(--aglt-scroll-thumb) !important;
        border-radius: 999px;
      }

      /* === THEME 1: AURORA GLASS (液态琉璃) === */
      html[data-aglaunch-theme="aurora"] {
        --aglt-color-scheme: dark;
        --aglt-font-ui: -apple-system, BlinkMacSystemFont, "PingFang SC", "SF Pro Text", sans-serif;
        --aglt-font-display: -apple-system, BlinkMacSystemFont, "PingFang SC", "SF Pro Display", sans-serif;
        --aglt-bg: #080A14;
        --aglt-fg: #F2F5FF;
        --aglt-muted: rgba(186, 198, 240, 0.68);
        --aglt-placeholder: rgba(196, 208, 242, 0.48);
        --aglt-border: rgba(255, 255, 255, 0.11);
        --aglt-accent: #8B5CF6;
        --aglt-accent-soft: rgba(139, 92, 246, 0.22);
        --aglt-hover-bg: rgba(255, 255, 255, 0.08);
        --aglt-sidebar-rgb: 13, 16, 30;
        --aglt-sidebar-bg: rgba(13, 16, 30, 0.58);
        --aglt-sidebar-border: rgba(255, 255, 255, 0.1);
        --aglt-sidebar-backdrop-filter: blur(14px);
        --aglt-panel-rgb: 16, 20, 38;
        --aglt-panel-bg: rgba(16, 20, 38, 0.58);
        --aglt-panel-border: rgba(255, 255, 255, 0.16);
        --aglt-panel-backdrop-filter: blur(14px);
        --aglt-panel-shadow: 0 12px 32px rgba(4, 6, 18, 0.42);
        --aglt-modal-bg: rgba(14, 18, 34, 0.9);
        --aglt-composer-bg: rgba(16, 20, 38, 0.62);
        --aglt-composer-border: 1px solid rgba(255, 255, 255, 0.22);
        --aglt-composer-radius: 20px;
        --aglt-composer-shadow: 0 20px 50px rgba(4, 6, 18, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.2);
        --aglt-cta-bg: linear-gradient(135deg, rgba(139, 92, 246, 0.34), rgba(56, 189, 248, 0.26));
        --aglt-cta-fg: #F4F7FF;
        --aglt-cta-border: 1px solid rgba(255, 255, 255, 0.24);
        --aglt-cta-radius: 12px;
        --aglt-cta-shadow: 0 4px 16px rgba(99, 102, 241, 0.22);
        --aglt-send-bg: linear-gradient(135deg, #A78BFA 0%, #38BDF8 55%, #F472B6 100%);
        --aglt-send-fg: #090B14;
        --aglt-send-border: 1px solid rgba(255, 255, 255, 0.4);
        --aglt-send-radius: 999px;
        --aglt-send-shadow: 0 4px 16px rgba(139, 92, 246, 0.4);
        --aglt-sugg-bg: rgba(255, 255, 255, 0.06);
        --aglt-sugg-border: 1px solid rgba(255, 255, 255, 0.12);
        --aglt-sugg-radius: 12px;
        --aglt-heading-shadow: 0 4px 26px rgba(124, 58, 237, 0.36);
        --aglt-scroll-thumb: rgba(167, 139, 250, 0.34);
      }

      /* === THEME 2: WASHI INK (和纸水墨) === */
      html[data-aglaunch-theme="washi"] {
        --aglt-color-scheme: light;
        --aglt-font-ui: "PingFang SC", "Hiragino Sans GB", -apple-system, sans-serif;
        --aglt-font-display: "Songti SC", "STSong", "Noto Serif SC", Georgia, serif;
        --aglt-bg: #F6F1E7;
        --aglt-fg: #1F1C18;
        --aglt-muted: #6C6357;
        --aglt-placeholder: #948A7B;
        --aglt-border: rgba(58, 48, 36, 0.16);
        --aglt-accent: #C83E2B;
        --aglt-accent-soft: rgba(200, 62, 43, 0.1);
        --aglt-hover-bg: rgba(35, 32, 28, 0.06);
        --aglt-sidebar-rgb: 238, 231, 218;
        --aglt-sidebar-bg: rgba(238, 231, 218, 0.88);
        --aglt-sidebar-border: rgba(58, 48, 36, 0.15);
        --aglt-sidebar-backdrop-filter: none;
        --aglt-panel-rgb: 252, 249, 243;
        --aglt-panel-bg: rgba(252, 249, 243, 0.9);
        --aglt-panel-border: rgba(45, 38, 28, 0.18);
        --aglt-panel-backdrop-filter: none;
        --aglt-panel-shadow: 0 8px 24px rgba(42, 34, 22, 0.08);
        --aglt-modal-bg: rgba(248, 243, 234, 0.96);
        --aglt-composer-bg: rgba(252, 249, 243, 0.92);
        --aglt-composer-border: 1px solid rgba(45, 38, 28, 0.24);
        --aglt-composer-radius: 10px;
        --aglt-composer-shadow: 0 12px 30px rgba(42, 34, 22, 0.1);
        --aglt-cta-bg: #23201C;
        --aglt-cta-fg: #F7F2E8;
        --aglt-cta-border: 1px solid #23201C;
        --aglt-cta-radius: 6px;
        --aglt-cta-shadow: 0 3px 10px rgba(35, 32, 28, 0.16);
        --aglt-send-bg: #C83E2B;
        --aglt-send-fg: #FAF5EB;
        --aglt-send-border: 1px solid #A83222;
        --aglt-send-radius: 6px;
        --aglt-send-shadow: 0 3px 10px rgba(200, 62, 43, 0.28);
        --aglt-sugg-bg: rgba(252, 249, 243, 0.82);
        --aglt-sugg-border: 1px solid rgba(58, 48, 36, 0.16);
        --aglt-sugg-radius: 6px;
        --aglt-sugg-shadow: 0 2px 8px rgba(45, 36, 24, 0.05);
        --aglt-scroll-thumb: rgba(58, 48, 36, 0.24);
      }

      /* === THEME 3: CYBER NOCTURNE (赛博夜行) === */
      html[data-aglaunch-theme="cyber"] {
        --aglt-color-scheme: dark;
        --aglt-font-ui: -apple-system, "PingFang SC", "Noto Sans SC", sans-serif;
        --aglt-font-display: -apple-system, "PingFang SC", sans-serif;
        --aglt-bg: #060913;
        --aglt-fg: #E8FAFF;
        --aglt-muted: #84A8BE;
        --aglt-placeholder: #50738A;
        --aglt-border: rgba(0, 240, 255, 0.26);
        --aglt-accent: #00F0FF;
        --aglt-accent-soft: rgba(255, 42, 133, 0.16);
        --aglt-hover-bg: rgba(0, 240, 255, 0.1);
        --aglt-sidebar-rgb: 7, 11, 22;
        --aglt-sidebar-bg: rgba(7, 11, 22, 0.88);
        --aglt-sidebar-border: rgba(0, 240, 255, 0.26);
        --aglt-sidebar-backdrop-filter: blur(14px);
        --aglt-panel-rgb: 8, 13, 27;
        --aglt-panel-bg: rgba(8, 13, 27, 0.86);
        --aglt-panel-border: rgba(0, 240, 255, 0.36);
        --aglt-panel-backdrop-filter: blur(14px);
        --aglt-panel-shadow: 0 0 22px rgba(0, 240, 255, 0.12);
        --aglt-modal-bg: rgba(8, 12, 24, 0.94);
        --aglt-composer-bg: rgba(8, 13, 27, 0.88);
        --aglt-composer-border: 1px solid rgba(0, 240, 255, 0.44);
        --aglt-composer-radius: 4px;
        --aglt-composer-shadow: 0 16px 38px rgba(0, 0, 0, 0.72), 0 0 22px rgba(0, 240, 255, 0.14);
        --aglt-cta-bg: rgba(0, 240, 255, 0.12);
        --aglt-cta-fg: #00F0FF;
        --aglt-cta-border: 1px solid #00F0FF;
        --aglt-cta-radius: 3px;
        --aglt-cta-shadow: 0 0 14px rgba(0, 240, 255, 0.2);
        --aglt-send-bg: linear-gradient(135deg, #00F0FF, #00B8D4);
        --aglt-send-fg: #050914;
        --aglt-send-border: 1px solid #8AF8FF;
        --aglt-send-radius: 3px;
        --aglt-send-shadow: 0 0 14px rgba(0, 240, 255, 0.45);
        --aglt-sugg-bg: rgba(9, 15, 30, 0.8);
        --aglt-sugg-border: 1px solid rgba(0, 240, 255, 0.3);
        --aglt-sugg-radius: 3px;
        --aglt-heading-shadow: 0 0 22px rgba(0, 240, 255, 0.42);
        --aglt-scroll-thumb: rgba(0, 240, 255, 0.32);
      }

      /* === THEME 4: BOTANICAL STUDIO (森系手账) === */
      html[data-aglaunch-theme="botanical"] {
        --aglt-color-scheme: light;
        --aglt-font-ui: "PingFang SC", "Hiragino Sans GB", -apple-system, sans-serif;
        --aglt-font-display: "PingFang SC", "Hiragino Sans GB", sans-serif;
        --aglt-bg: #FAF6EE;
        --aglt-fg: #27372B;
        --aglt-muted: #657D6A;
        --aglt-placeholder: #8DA191;
        --aglt-border: rgba(71, 100, 77, 0.16);
        --aglt-accent: #538462;
        --aglt-accent-soft: rgba(83, 132, 98, 0.14);
        --aglt-hover-bg: rgba(83, 132, 98, 0.1);
        --aglt-sidebar-rgb: 238, 243, 233;
        --aglt-sidebar-bg: rgba(238, 243, 233, 0.92);
        --aglt-sidebar-border: rgba(71, 100, 77, 0.16);
        --aglt-sidebar-backdrop-filter: none;
        --aglt-panel-rgb: 255, 254, 250;
        --aglt-panel-bg: rgba(255, 254, 250, 0.94);
        --aglt-panel-border: rgba(83, 132, 98, 0.22);
        --aglt-panel-backdrop-filter: none;
        --aglt-panel-shadow: 0 8px 24px rgba(48, 70, 52, 0.08);
        --aglt-modal-bg: rgba(251, 249, 243, 0.96);
        --aglt-composer-bg: rgba(255, 254, 250, 0.95);
        --aglt-composer-border: 1.5px solid rgba(83, 132, 98, 0.24);
        --aglt-composer-radius: 22px;
        --aglt-composer-shadow: 0 14px 36px rgba(48, 70, 52, 0.1);
        --aglt-cta-bg: #538462;
        --aglt-cta-fg: #FBF9F4;
        --aglt-cta-border: 1px solid #487556;
        --aglt-cta-radius: 14px;
        --aglt-cta-shadow: 0 4px 14px rgba(83, 132, 98, 0.25);
        --aglt-send-bg: #D97D54;
        --aglt-send-fg: #FFFBF6;
        --aglt-send-border: 1px solid #C56B43;
        --aglt-send-radius: 999px;
        --aglt-send-shadow: 0 4px 12px rgba(217, 125, 84, 0.34);
        --aglt-sugg-bg: rgba(255, 255, 255, 0.88);
        --aglt-sugg-border: 1px solid rgba(83, 132, 98, 0.22);
        --aglt-sugg-radius: 999px;
        --aglt-sugg-shadow: 0 3px 12px rgba(45, 68, 50, 0.06);
        --aglt-scroll-thumb: rgba(83, 132, 98, 0.3);
      }

      /* === THEME 5: RETRO PIXEL OS (像素复古) === */
      html[data-aglaunch-theme="pixel"] {
        --aglt-color-scheme: light;
        --aglt-font-ui: "PingFang SC", "Hiragino Sans GB", monospace;
        --aglt-font-display: "PingFang SC", monospace;
        --aglt-bg: #EFE9D8;
        --aglt-fg: #171717;
        --aglt-muted: #5C5548;
        --aglt-placeholder: #837A69;
        --aglt-border: #1A1A1A;
        --aglt-accent: #FF4D1C;
        --aglt-accent-soft: #FFD43B;
        --aglt-hover-bg: #D5CCB4;
        --aglt-sidebar-rgb: 226, 218, 198;
        --aglt-sidebar-bg: #E2DAC6;
        --aglt-sidebar-border: #1A1A1A;
        --aglt-sidebar-backdrop-filter: none;
        --aglt-panel-rgb: 255, 253, 247;
        --aglt-panel-bg: #FFFDF7;
        --aglt-panel-border: #1A1A1A;
        --aglt-panel-backdrop-filter: none;
        --aglt-panel-shadow: 4px 4px 0px #1A1A1A;
        --aglt-modal-bg: #F5EFE0;
        --aglt-composer-bg: #FFFDF7;
        --aglt-composer-border: 2px solid #1A1A1A;
        --aglt-composer-radius: 3px;
        --aglt-composer-shadow: 5px 5px 0px #1A1A1A;
        --aglt-cta-bg: #FF4D1C;
        --aglt-cta-fg: #FFFDF7;
        --aglt-cta-border: 2px solid #1A1A1A;
        --aglt-cta-radius: 2px;
        --aglt-cta-shadow: 3px 3px 0px #1A1A1A;
        --aglt-send-bg: #2B59FF;
        --aglt-send-fg: #FFFFFF;
        --aglt-send-border: 2px solid #1A1A1A;
        --aglt-send-radius: 2px;
        --aglt-send-shadow: 2px 2px 0px #1A1A1A;
        --aglt-sugg-bg: #FFFBF0;
        --aglt-sugg-border: 2px solid #1A1A1A;
        --aglt-sugg-radius: 2px;
        --aglt-sugg-shadow: 3px 3px 0px #1A1A1A;
        --aglt-heading-shadow: 2px 2px 0px #FFFFFF;
        --aglt-scroll-thumb: #1A1A1A;
      }
    `;
  }

  const iconCssCache = new Map();
  let renderedIconPreset = '';

  function ensureBaseStyle() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.setAttribute('data-aglaunch-skip', '1');
    style.textContent = buildThemeStylesheet();
    (document.head || document.documentElement).appendChild(style);
  }

  function ensureIconStyleForPreset(presetId) {
    let style = document.getElementById(ICON_STYLE_ID);
    if (!presetId || !themeConfig.replaceIcons) {
      if (style && style.textContent) style.textContent = '';
      renderedIconPreset = '';
      return;
    }
    if (!style) {
      style = document.createElement('style');
      style.id = ICON_STYLE_ID;
      style.setAttribute('data-aglaunch-skip', '1');
      (document.head || document.documentElement).appendChild(style);
    }
    if (renderedIconPreset !== presetId) {
      let css = iconCssCache.get(presetId);
      if (!css) {
        css = buildIconCssRules(presetId);
        iconCssCache.set(presetId, css);
      }
      style.textContent = css;
      renderedIconPreset = presetId;
    }
  }

  function ensureBackdrop(presetId) {
    let el = document.getElementById(BACKDROP_ID);
    if (!presetId) {
      if (el) el.remove();
      return null;
    }
    if (!el) {
      el = document.createElement('div');
      el.id = BACKDROP_ID;
      el.setAttribute('data-aglaunch-ui', 'theme-backdrop');
      el.setAttribute('data-aglaunch-skip', '1');
      el.setAttribute('aria-hidden', 'true');
      if (document.body) {
        document.body.insertBefore(el, document.body.firstChild);
      }
    }
    if (el.dataset.renderedPreset !== presetId) {
      el.dataset.renderedPreset = presetId;
      el.innerHTML = THEME_BACKDROPS[presetId] || '';
    }
    return el;
  }

  function clearThemeMarkers(clearIcons) {
    const surfs = document.querySelectorAll('[data-aglaunch-theme-surface]');
    for (let i = 0; i < surfs.length; i++) surfs[i].removeAttribute('data-aglaunch-theme-surface');
    const sbs = document.querySelectorAll('[data-aglt-sidebar]');
    for (let i = 0; i < sbs.length; i++) sbs[i].removeAttribute('data-aglt-sidebar');
    const ctas = document.querySelectorAll('[data-aglaunch-theme-cta]');
    for (let i = 0; i < ctas.length; i++) ctas[i].removeAttribute('data-aglaunch-theme-cta');
    const suggs = document.querySelectorAll('[data-aglaunch-theme-sugg]');
    for (let i = 0; i < suggs.length; i++) suggs[i].removeAttribute('data-aglaunch-theme-sugg');
    const comps = document.querySelectorAll('[data-aglaunch-theme-composer]');
    for (let i = 0; i < comps.length; i++) comps[i].removeAttribute('data-aglaunch-theme-composer');
    const sends = document.querySelectorAll('[data-aglaunch-theme-send]');
    for (let i = 0; i < sends.length; i++) sends[i].removeAttribute('data-aglaunch-theme-send');
    if (clearIcons) {
      const icons = document.querySelectorAll('[data-agl-icon]');
      for (let i = 0; i < icons.length; i++) icons[i].removeAttribute('data-agl-icon');
    }
  }

  const themeColorCache = new Map();
  const STREAM_LEAF_SKIP_TAGS = new Set(['SPAN', 'P', 'STRONG', 'EM', 'B', 'I', 'LI', 'BR', 'HR', 'SMALL', 'SUB', 'SUP']);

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
    const r = linearToSrgbByte(+4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s);
    const g = linearToSrgbByte(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s);
    const bl = linearToSrgbByte(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s);
    return { r, g, b: bl, a: Math.max(0, Math.min(1, alpha)) };
  }

  function parseThemeAlpha(tok) {
    if (tok === undefined || tok === null || tok === '') return 1;
    const s = String(tok).trim().toLowerCase();
    if (s === 'none') return 0;
    const n = s.endsWith('%') ? Number(s.slice(0, -1)) / 100 : Number(s);
    return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 1;
  }

  function parseAlphaAndNeutral(bgStr) {
    if (!bgStr || bgStr === 'transparent' || bgStr === 'rgba(0, 0, 0, 0)') return null;
    const trimmed = bgStr.trim();
    if (themeColorCache.has(trimmed)) return themeColorCache.get(trimmed);
    let parsed = null;
    const m = /^rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+%?|none))?\s*\)$/i.exec(trimmed);
    if (m) {
      parsed = { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: parseThemeAlpha(m[4]) };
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
          parsed = { r, g, b, a: parseThemeAlpha(srgb[4]) };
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
              parsed = oklabToSrgb(L, a, b, parseThemeAlpha(parts[3]));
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
                parsed = oklabToSrgb(L, C * Math.cos(hRad), C * Math.sin(hRad), parseThemeAlpha(parts[3]));
              }
            }
          }
        }
      }
    }
    let out = null;
    if (parsed && Number.isFinite(parsed.a) && parsed.a >= 0.5) {
      const spread = Math.max(parsed.r, parsed.g, parsed.b) - Math.min(parsed.r, parsed.g, parsed.b);
      out = { r: parsed.r, g: parsed.g, b: parsed.b, a: parsed.a, neutral: spread <= 38 };
    }
    if (themeColorCache.size < 256) themeColorCache.set(trimmed, out);
    return out;
  }

  function scanThemeSurfacesAndIcons(forceRefresh) {
    const preset = getPresetById(themeConfig.preset);
    if (!preset || !document.body) return;

    const html = document.documentElement;
    let prevThemeActive = null;
    if (forceRefresh) {
      prevThemeActive = html.getAttribute('data-aglaunch-theme-active');
      if (prevThemeActive !== null) html.removeAttribute('data-aglaunch-theme-active');
      clearThemeMarkers(false);
      resetScanCaches();
    }

    const pendingAttrs = [];
    const pendingRemovals = [];
    const queuedSurfaces = new Map();
    const queuedComposers = new Set();
    const queuedCtas = new Set();
    const queuedIcons = new Set();
    const staleSendSvgs = new Set();

    try {
      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 720;
      let anyModalOpen = true;
      try {
        anyModalOpen = document.querySelector(MODAL_SELECTOR) !== null;
      } catch (_) {}

      const queueAttr = (el, attr, val) => {
        pendingAttrs.push({ el, attr, val });
        if (attr === 'data-aglaunch-theme-surface') {
          queuedSurfaces.set(el, val);
          if (val === 'sidebar') {
            pendingAttrs.push({ el, attr: 'data-aglt-sidebar', val: '1' });
          } else if (el.hasAttribute && el.hasAttribute('data-aglt-sidebar')) {
            pendingRemovals.push({ el, attr: 'data-aglt-sidebar' });
          }
        } else if (attr === 'data-aglaunch-theme-composer') queuedComposers.add(el);
        else if (attr === 'data-aglaunch-theme-cta') queuedCtas.add(el);
        else if (attr === 'data-agl-icon') queuedIcons.add(el);
      };

      const hasAncestorThemeSurface = (el, matchFn) => {
        let p = el.parentElement;
        while (p && p !== document.documentElement) {
          const s = queuedSurfaces.get(p) || (p.getAttribute && (p.getAttribute('data-aglaunch-theme-surface') || p.getAttribute('data-aglaunch-surface'))) || '';
          if (s && matchFn(s)) return true;
          p = p.parentElement;
        }
        return false;
      };

      const isInsideComposer = (el) => {
        let p = el;
        while (p && p !== document.body) {
          if (queuedComposers.has(p) || (p.getAttribute && p.getAttribute('data-aglaunch-theme-composer') === '1')) return true;
          p = p.parentElement;
        }
        return false;
      };

      // Pre-scan composers before the main TreeWalker so controls/SVGs appearing BEFORE
      // <textarea>/[contenteditable="true"] in DOM order still get inComposer === true and complete staleSendSvgs.
      const composerInputs = document.querySelectorAll('textarea, [contenteditable="true"]');
      for (let i = 0; i < composerInputs.length; i++) {
        const inputEl = composerInputs[i];
        if (!inputEl || inputEl.closest('[data-aglaunch-ui], [data-aglaunch-skip], [role="dialog"], .monaco-editor, .xterm, .cm-editor')) continue;
        let p = inputEl.parentElement;
        for (let d = 0; d < 5 && p && p !== document.body; d++) {
          const pr = p.getBoundingClientRect();
          if (pr.width >= 320 && pr.width <= vw * 0.78 && pr.height >= 64 && pr.height <= 280) {
            queueAttr(p, 'data-aglaunch-theme-composer', '1');
            const cBtns = p.querySelectorAll('button, [role="button"]');
            let rightmost = null;
            let maxRight = -1;
            let hasStopBtn = false;
            for (let b = 0; b < cBtns.length; b++) {
              const btn = cBtns[b];
              const br = btn.getBoundingClientRect();
              const bLabel = [
                btn.getAttribute('aria-label'),
                btn.getAttribute('title'),
                btn.textContent
              ].filter(Boolean).join(' ').trim();
              if (isComposerStopButton(bLabel, br, pr)) {
                hasStopBtn = true;
                const stopSvgs = btn.querySelectorAll('svg');
                for (let s = 0; s < stopSvgs.length; s++) {
                  queuedIcons.add(stopSvgs[s]);
                  if (stopSvgs[s].hasAttribute('data-agl-icon')) {
                    dynamicModeIcons.add(stopSvgs[s]);
                    pendingRemovals.push({ el: stopSvgs[s], attr: 'data-agl-icon' });
                  }
                }
              }
              if (br.width >= 22 && br.width <= 46 && br.height >= 22 && br.height <= 46 && br.top >= pr.top + pr.height * 0.45 && br.right > maxRight) {
                maxRight = br.right;
                rightmost = btn;
              }
            }
            const tagSend = Boolean(rightmost && !hasStopBtn);
            for (let b = 0; b < cBtns.length; b++) {
              if ((!tagSend || cBtns[b] !== rightmost) && cBtns[b].hasAttribute('data-aglaunch-theme-send')) {
                pendingRemovals.push({ el: cBtns[b], attr: 'data-aglaunch-theme-send' });
                const oldSvg = cBtns[b].querySelector('svg[data-agl-icon="sendVoice"]');
                if (oldSvg) {
                  staleSendSvgs.add(oldSvg);
                  dynamicModeIcons.add(oldSvg);
                  pendingRemovals.push({ el: oldSvg, attr: 'data-agl-icon' });
                }
              }
            }
            if (tagSend) {
              queueAttr(rightmost, 'data-aglaunch-theme-send', '1');
              const sSvg = rightmost.querySelector('svg');
              if (sSvg && themeConfig.replaceIcons) {
                dynamicModeIcons.add(sSvg);
                queueAttr(sSvg, 'data-agl-icon', 'sendVoice');
              }
            }
            break;
          }
          p = p.parentElement;
        }
      }

      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT, {
        acceptNode(n) {
          if (n.namespaceURI === 'http://www.w3.org/2000/svg' && n.tagName.toLowerCase() !== 'svg') {
            return NodeFilter.FILTER_REJECT;
          }
          try {
            if (n.matches(SKIP_SUBTREE_SELECTOR)) return NodeFilter.FILTER_REJECT;
          } catch (_) {}
          return NodeFilter.FILTER_ACCEPT;
        }
      });

      let visited = 0;
      let node;
      while (visited < 2200 && (node = walker.nextNode())) {
        visited++;
        const tag = node.tagName;

        // Tag interactive CTA / quick suggestion controls (supports button, a, div[role="button"], div[tabindex])
        if ((tag === 'BUTTON' || tag === 'A' || node.getAttribute('role') === 'button' || node.getAttribute('tabindex') === '0') && !checkedCtaNodes.has(node)) {
          const txt = (node.textContent || '').replace(/\s+/g, ' ').trim();
          if (txt.length > 0) {
            if (txt.length <= 48) {
              if (/^(新建对话|新对话|New conversation|New chat)(\s|$)/i.test(txt)) {
                const nr = node.getBoundingClientRect();
                if (nr.width > 0 && nr.height > 0) {
                  if (nr.top < 140 && nr.left < 280 && nr.width >= 100 && nr.height >= 26 && nr.height <= 52) {
                    queueAttr(node, 'data-aglaunch-theme-cta', '1');
                  }
                  checkedCtaNodes.add(node);
                }
              } else {
                if (/(帮我构建一个\s*Web|Build a web app|添加\s*Gemini|Add Gemini|迁移我的配置|Migrate)/i.test(txt)) {
                  queueAttr(node, 'data-aglaunch-theme-sugg', '1');
                }
                checkedCtaNodes.add(node);
              }
            } else {
              checkedCtaNodes.add(node);
            }
          } else if (node.querySelector('svg, img')) {
            checkedCtaNodes.add(node);
          }
        }

        // Tag Icons (SVG & small IMG) without mutating DOM children
        if (themeConfig.replaceIcons && (tag === 'svg' || tag === 'SVG' || tag === 'IMG')) {
          if (queuedIcons.has(node)) continue;
          const existingKey = node.getAttribute('data-agl-icon');
          const isDynamicModeIcon = existingKey === 'speed' || existingKey === 'permReview' || existingKey === 'permDefault' || existingKey === 'permAuto' || staleSendSvgs.has(node) || dynamicModeIcons.has(node);
          if (isDynamicModeIcon) dynamicModeIcons.add(node);
          if ((!existingKey && !ignoredIcons.has(node)) || isDynamicModeIcon) {
            const rect = node.getBoundingClientRect();
            if (rect.width === 0 || rect.height === 0) continue;
            if (rect.width >= 10 && rect.width <= 34 && rect.height >= 10 && rect.height <= 34) {
              const interactive = node.closest('button, a, [role="button"], [role="menuitem"], [role="menuitemradio"], [role="option"], [role="tab"], li') || node.parentElement;

              let sibSvgs = null;
              if (interactive && (tag === 'svg' || tag === 'SVG')) {
                sibSvgs = interactive.querySelectorAll('svg');
                if (sibSvgs.length > 1 && sibSvgs[0] !== node && (interactive.textContent || '').trim().length > 0) {
                  const firstSvg = sibSvgs[0];
                  const firstCls = typeof firstSvg.className === 'string'
                    ? firstSvg.className
                    : (firstSvg.className && typeof firstSvg.className.baseVal === 'string' ? firstSvg.className.baseVal : '');
                  const firstHint = [
                    firstCls,
                    firstSvg.getAttribute('data-icon'),
                    firstSvg.getAttribute('data-lucide'),
                    firstSvg.getAttribute('aria-label')
                  ].filter(Boolean).join(' ');
                  const firstIsDisclosure = /(chevron|caret|triangle|arrow|expand|collapse|disclosure)/i.test(firstHint) ||
                    Boolean(interactive.hasAttribute && interactive.hasAttribute('aria-expanded'));
                  if (!firstIsDisclosure || sibSvgs[1] !== node) {
                    if (!isDynamicModeIcon) ignoredIcons.add(node);
                    continue;
                  }
                }
              }

              const cText = interactive ? (interactive.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80) : '';
              const cAria = [
                interactive && interactive.getAttribute('aria-label'),
                interactive && interactive.getAttribute('title'),
                node.getAttribute('aria-label'),
                node.getAttribute('title'),
                node.getAttribute('alt')
              ].filter(Boolean).join(' ');
              const cls = typeof node.className === 'string'
                ? node.className
                : (node.className && typeof node.className.baseVal === 'string' ? node.className.baseVal : '');
              const inTopbar = rect.top <= 54;
              const inSidebar = rect.left <= 290 && rect.top > 42;
              const inComposer = isInsideComposer(node);
              const isCompactIconOnly = !cText && interactive && interactive.getBoundingClientRect().width <= 44;
              const isTopCta = Boolean(interactive && (queuedCtas.has(interactive) || interactive.hasAttribute('data-aglaunch-theme-cta'))) || (inSidebar && rect.top < 110 && cText.length > 0);

              const isSvg = tag === 'svg' || tag === 'SVG';
              const imgSrc = !isSvg ? (node.getAttribute('src') || node.currentSrc || '') : '';

              let key = classifyIconDescriptor({
                tagName: isSvg ? 'svg' : 'img',
                src: imgSrc,
                ownText: node.getAttribute('data-icon') || node.getAttribute('data-lucide') || '',
                className: cls,
                containerText: cText,
                containerAria: cAria,
                inTopbar,
                inSidebar,
                inComposer,
                isCompactIconOnly,
                isTopCta
              });

              if (!key && isSvg && inSidebar && rect.left < 56 && cText && cText.length <= 44 && rect.top > 120 && rect.top < vh - 64) {
                const disclosureHint = cls + ' ' + cAria + ' ' + (node.getAttribute('data-icon') || '') + ' ' + (node.getAttribute('data-lucide') || '');
                const isDisclosure = /(chevron|caret|arrow|expand|collapse|disclosure|toggle)/i.test(disclosureHint) ||
                  Boolean(interactive && interactive.hasAttribute && interactive.hasAttribute('aria-expanded') && sibSvgs && sibSvgs.length > 1 && sibSvgs[0] === node);
                if (!isDisclosure && !/(新建对话|自动化|自定义|设置|New|Automation|Custom|Setting|项目|对话列表|Projects|Conversations)/i.test(cText)) {
                  key = 'folder';
                }
              }

              if (key) {
                if (key === 'speed' || key === 'permReview' || key === 'permDefault' || key === 'permAuto' || key === 'sendVoice') {
                  dynamicModeIcons.add(node);
                }
                queueAttr(node, 'data-agl-icon', key);
              } else {
                if (existingKey) pendingRemovals.push({ el: node, attr: 'data-agl-icon' });
                if (!isDynamicModeIcon) ignoredIcons.add(node);
              }
            } else if (rect.width > 34 || rect.height > 34) {
              if (!isDynamicModeIcon) ignoredIcons.add(node);
            }
          }
          continue;
        }

        // Tag structural surfaces for backdrop transparency & themed sidebar/cards
        if (!STRUCTURAL_TAGS.has(tag)) continue;
        if (node.id === BACKDROP_ID || node.id === 'aglaunch-skin-layer' || node.id === 'aglaunch-skin-floating-panel') continue;
        if (node.hasAttribute('data-aglaunch-theme-surface') || ignoredSurfaces.has(node)) continue;
        try {
          if (node.matches(SKIP_SELF_SELECTOR)) {
            ignoredSurfaces.add(node);
            continue;
          }
        } catch (_) {}

        const skinSurf = node.getAttribute('data-aglaunch-surface');
        if (skinSurf === 'sidebar' || skinSurf === 'canvas' || skinSurf === 'panel' || skinSurf === 'modal' || skinSurf === 'clear') {
          const mapped = skinSurf === 'panel' && hasAncestorThemeSurface(node, (s) => s === 'canvas') ? 'inset' : skinSurf;
          queueAttr(node, 'data-aglaunch-theme-surface', mapped);
          continue;
        }

        const cs = getComputedStyle(node);
        if (cs.display === 'none' || cs.visibility === 'hidden') continue;
        const parsed = parseAlphaAndNeutral(cs.backgroundColor);
        if (!parsed && tag !== 'ASIDE' && tag !== 'NAV') {
          ignoredSurfaces.add(node);
          continue;
        }
        const rect = node.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) continue;
        if (rect.width < 110 || rect.height < 36) {
          ignoredSurfaces.add(node);
          continue;
        }

        const isSidebar = rect.left <= 24 && rect.width >= 140 && rect.width <= Math.min(380, vw * 0.36) && rect.height >= vh * 0.55;
        if (isSidebar && (tag === 'ASIDE' || tag === 'NAV' || (parsed && parsed.neutral))) {
          queueAttr(node, 'data-aglaunch-theme-surface', hasAncestorThemeSurface(node, (s) => s === 'sidebar') ? 'clear' : 'sidebar');
          continue;
        }

        if (!parsed || !parsed.neutral) {
          ignoredSurfaces.add(node);
          continue;
        }

        let isModal = false;
        if (anyModalOpen) {
          try {
            isModal = Boolean(node.closest(MODAL_SELECTOR));
          } catch (_) {}
        }

        if (isModal) {
          queueAttr(node, 'data-aglaunch-theme-surface', hasAncestorThemeSurface(node, (s) => s === 'modal') ? 'clear' : 'modal');
          continue;
        }

        if (hasAncestorThemeSurface(node, (s) => s === 'sidebar' || s === 'panel' || s === 'inset')) {
          queueAttr(node, 'data-aglaunch-theme-surface', 'clear');
          continue;
        }

        const isLargeCanvas = rect.width >= vw * 0.32 && rect.height >= vh * 0.42;
        const isTopOrBottomBar = rect.width >= vw * 0.38 && rect.height <= 68;
        if (isLargeCanvas || isTopOrBottomBar) {
          queueAttr(node, 'data-aglaunch-theme-surface', 'canvas');
          continue;
        }

        queueAttr(node, 'data-aglaunch-theme-surface', hasAncestorThemeSurface(node, (s) => s === 'canvas') ? 'inset' : 'panel');
      }
    } finally {
      if (forceRefresh && prevThemeActive !== null) {
        html.setAttribute('data-aglaunch-theme-active', prevThemeActive);
      }
    }

    // Phase 2: Batch all attribute writes
    for (let i = 0; i < pendingRemovals.length; i++) {
      const rem = pendingRemovals[i];
      rem.el.removeAttribute(rem.attr);
    }
    for (let i = 0; i < pendingAttrs.length; i++) {
      const item = pendingAttrs[i];
      if (item.el.getAttribute(item.attr) !== item.val) {
        item.el.setAttribute(item.attr, item.val);
      }
    }
    syncLayoutResizeObserver();
  }

  // Splitter drags resize the sidebar/main area without a window resize; re-classify once they settle.
  let layoutResizeObs = null;
  let layoutResizeTimer = null;
  const layoutObservedSizes = new Map();

  function syncLayoutResizeObserver() {
    if (typeof ResizeObserver !== 'function' || !document.body) return;
    if (!layoutResizeObs) {
      layoutResizeObs = new ResizeObserver((entries) => {
        let changed = false;
        for (let i = 0; i < entries.length; i++) {
          const el = entries[i].target;
          const rect = entries[i].contentRect;
          const prev = layoutObservedSizes.get(el);
          if (!prev) continue;
          if (prev.w < 0) {
            prev.w = rect.width;
            continue;
          }
          if (Math.abs(prev.w - rect.width) >= 2) {
            prev.w = rect.width;
            changed = true;
          }
        }
        if (!changed) return;
        if (layoutResizeTimer) clearTimeout(layoutResizeTimer);
        layoutResizeTimer = setTimeout(() => {
          layoutResizeTimer = null;
          resetScanCaches();
          scheduleScan(false);
        }, 220);
      });
    }
    layoutObservedSizes.forEach((_, el) => {
      if (!el.isConnected) {
        layoutResizeObs.unobserve(el);
        layoutObservedSizes.delete(el);
      }
    });
    const targets = document.querySelectorAll('[data-aglaunch-theme-surface="sidebar"], [data-aglaunch-theme-surface="canvas"]');
    for (let i = 0; i < targets.length && layoutObservedSizes.size < 12; i++) {
      const el = targets[i];
      if (layoutObservedSizes.has(el)) continue;
      layoutObservedSizes.set(el, { w: -1 });
      layoutResizeObs.observe(el);
    }
  }

  function disconnectLayoutResizeObserver() {
    if (layoutResizeObs) layoutResizeObs.disconnect();
    layoutObservedSizes.clear();
    if (layoutResizeTimer) {
      clearTimeout(layoutResizeTimer);
      layoutResizeTimer = null;
    }
  }

  function runScheduledScan() {
    scanIdleHandle = 0;
    if (!getPresetById(themeConfig.preset)) return;
    if (document.hidden) {
      scanDirtyWhileHidden = true;
      return;
    }
    const force = pendingForceRescan;
    pendingForceRescan = false;
    scanThemeSurfacesAndIcons(force);
  }

  function cancelScheduledScan() {
    if (scanTimer) {
      clearTimeout(scanTimer);
      scanTimer = null;
    }
    if (scanIdleHandle && typeof cancelIdleCallback === 'function') cancelIdleCallback(scanIdleHandle);
    scanIdleHandle = 0;
  }

  function scheduleScan(forceRefresh) {
    if (!getPresetById(themeConfig.preset)) return;
    if (forceRefresh) pendingForceRescan = true;
    if (document.hidden) {
      scanDirtyWhileHidden = true;
      return;
    }
    if (scanTimer) clearTimeout(scanTimer);
    scanTimer = setTimeout(() => {
      scanTimer = null;
      if (scanIdleHandle) return;
      if (typeof requestIdleCallback === 'function') {
        scanIdleHandle = requestIdleCallback(runScheduledScan, { timeout: 300 });
      } else {
        runScheduledScan();
      }
    }, 90);
  }

  function onVisibilityChange() {
    if (!document.hidden && scanDirtyWhileHidden) {
      scanDirtyWhileHidden = false;
      scheduleScan(false);
    }
  }

  function onWindowResize() {
    resetScanCaches();
    scheduleScan(false);
  }

  let domObs = null;
  let appearanceObs = null;
  let observersAttached = false;

  function syncThemeObservers(active) {
    if (active && !observersAttached) {
      if (!domObs || !appearanceObs || !document.body) return;
      domObs.observe(document.body, { childList: true, subtree: true });
      lastAppearanceSig = detectNativeAppearanceSig();
      appearanceObs.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class', 'data-theme', 'data-color-scheme']
      });
      appearanceObs.observe(document.body, {
        attributes: true,
        attributeFilter: ['class', 'data-theme', 'data-color-scheme']
      });
      window.addEventListener('resize', onWindowResize);
      observersAttached = true;
    } else if (!active && observersAttached) {
      if (domObs) domObs.disconnect();
      if (appearanceObs) appearanceObs.disconnect();
      window.removeEventListener('resize', onWindowResize);
      cancelScheduledScan();
      disconnectLayoutResizeObserver();
      pendingForceRescan = false;
      scanDirtyWhileHidden = false;
      observersAttached = false;
    }
  }

  function applyThemeVisuals() {
    const html = document.documentElement;
    const preset = getPresetById(themeConfig.preset);
    const nextPolarity = preset ? preset.polarity : '';
    const polarityChanged = nextPolarity !== lastAppliedPolarity;
    lastAppliedPolarity = nextPolarity;

    if (preset) {
      ensureBaseStyle();
      ensureIconStyleForPreset(preset.id);
      html.setAttribute('data-aglaunch-theme', preset.id);
      html.setAttribute('data-aglaunch-theme-active', '1');
      html.setAttribute('data-aglaunch-theme-polarity', preset.polarity);
      html.setAttribute('data-aglaunch-theme-icons', themeConfig.replaceIcons ? '1' : '0');
      html.setAttribute('data-aglaunch-theme-backdrop', themeConfig.useBackdrop ? '1' : '0');
      ensureBackdrop(themeConfig.useBackdrop ? preset.id : '');
      scanThemeSurfacesAndIcons(polarityChanged);
      syncThemeObservers(true);
    } else {
      syncThemeObservers(false);
      html.removeAttribute('data-aglaunch-theme');
      html.removeAttribute('data-aglaunch-theme-active');
      html.removeAttribute('data-aglaunch-theme-polarity');
      html.removeAttribute('data-aglaunch-theme-icons');
      html.removeAttribute('data-aglaunch-theme-backdrop');
      ensureBackdrop('');
      ensureIconStyleForPreset('');
      clearThemeMarkers(true);
      resetScanCaches();
      themeColorCache.clear();
    }

    emitStateChange();
  }

  function updateConfig(patch) {
    if (!patch || typeof patch !== 'object') return;
    themeConfig = normalizeThemeConfig(Object.assign({}, themeConfig, patch));
    applyThemeVisuals();
    sendLauncherMsg({ type: 'theme:update-config', patch: Object.assign({}, themeConfig) });
  }

  function applyFromMain(payload) {
    if (!payload || typeof payload !== 'object') return;
    if (payload.config) {
      themeConfig = normalizeThemeConfig(payload.config);
    }
    applyThemeVisuals();
  }

  window.__AGL_THEME__ = {
    getPresets: () => THEME_PRESETS.slice(),
    getState: () => {
      const preset = getPresetById(themeConfig.preset);
      return {
        config: Object.assign({}, themeConfig),
        preset,
        active: Boolean(preset),
        polarity: preset ? preset.polarity : ''
      };
    },
    updateConfig,
    applyFromMain,
    subscribe(fn) {
      if (typeof fn === 'function') stateListeners.add(fn);
      return () => stateListeners.delete(fn);
    }
  };

  function boot() {
    if (!document.body) return;

    domObs = new MutationObserver((mutations) => {
      if (!getPresetById(themeConfig.preset)) return;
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
          const added = m.addedNodes[j];
          if (!added || added.nodeType !== 1 || added.hasAttribute('data-aglaunch-ui')) continue;
          if (added.childElementCount === 0 && STREAM_LEAF_SKIP_TAGS.has(added.tagName)) continue;
          scheduleScan(false);
          return;
        }
      }
    });

    // Re-scan surfaces only when Antigravity's native Light/Dark appearance actually changes
    // (ignoring unrelated transient classes like modal scroll-locks to prevent visual flash).
    appearanceObs = new MutationObserver(() => {
      if (!getPresetById(themeConfig.preset)) return;
      const nextSig = detectNativeAppearanceSig();
      if (nextSig !== lastAppearanceSig) {
        lastAppearanceSig = nextSig;
        scheduleScan(true);
      }
    });

    document.addEventListener('visibilitychange', onVisibilityChange);

    applyThemeVisuals();

    setTimeout(() => {
      if (getPresetById(themeConfig.preset)) scheduleScan(false);
    }, 750);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
