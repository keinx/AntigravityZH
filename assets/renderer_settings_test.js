'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const {
  getStrings,
  normalizeLabelText,
  isBrowserTabLabel,
  isNotificationsTabLabel,
  isAppearanceTabLabel,
  isThemeRowLabel,
  matchAppearanceOptionPolarity,
  matchAppearanceIconButtonPolarity,
  isKnownSettingsTabLabel,
  shouldDeactivateOnSidebarClick,
  computeNativeLayoutMetrics,
  computePaneWidthCompensation,
  APP_MENU_HINT_RE,
  sanitizeNativeStyleTokens,
  computeSliderRatio,
  computePaneCornerRadii,
  parseSimpleRgb,
  isNeutralSegmentedControlStyle,
  isDistinctMenuHoverBg,
  hasFocusBgClass,
  parseCssDurationMs,
  sanitizeAppMenuHoverTokens,
  sanitizeSidebarNavStyleTokens,
  resolveFallbackSidebarNavColors,
  combineNestedSelector,
  stripHoverFromSelector,
  deriveSofterHoverBg
} = require('./renderer_settings.js');
const {
  LAUNCHER_VERSION,
  DEFAULT_I18N_CONFIG,
  DEFAULT_SKIN_CONFIG,
  DEFAULT_THEME_CONFIG,
  DEFAULT_SPLASH_CONFIG,
  getThemePolarity,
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
  isDedicatedUiPluginUrl
} = require('./aglaunch_hook.js');

// 1. Settings tab label matching (EN & ZH)
assert.strictEqual(normalizeLabelText('  浏览器 \n '), '浏览器');
assert.strictEqual(isBrowserTabLabel('Browser'), true);
assert.strictEqual(isBrowserTabLabel('浏览器'), true);
assert.strictEqual(isBrowserTabLabel('Built-in Browser'), false);
assert.strictEqual(isNotificationsTabLabel('Notifications'), true);
assert.strictEqual(isNotificationsTabLabel('系统通知'), true);
assert.strictEqual(isNotificationsTabLabel('通知'), true);
assert.strictEqual(isNotificationsTabLabel('Enable Notifications'), false);
assert.strictEqual(isKnownSettingsTabLabel('Voice'), true);
assert.strictEqual(isKnownSettingsTabLabel('语音'), true);
assert.strictEqual(isKnownSettingsTabLabel('Appearance'), true);
assert.strictEqual(isKnownSettingsTabLabel('外观'), true);
assert.strictEqual(isAppearanceTabLabel('Appearance'), true);
assert.strictEqual(isAppearanceTabLabel('外观'), true);
assert.strictEqual(isAppearanceTabLabel('General'), false);
assert.strictEqual(matchAppearanceOptionPolarity('浅色'), 'light');
assert.strictEqual(matchAppearanceOptionPolarity('Light'), 'light');
assert.strictEqual(matchAppearanceOptionPolarity('深色'), 'dark');
assert.strictEqual(matchAppearanceOptionPolarity('Dark'), 'dark');
assert.strictEqual(matchAppearanceOptionPolarity('跟随系统'), 'system');
assert.strictEqual(matchAppearanceOptionPolarity('System'), 'system');
assert.strictEqual(matchAppearanceOptionPolarity('随机文本'), '');
assert.strictEqual(isThemeRowLabel('主题'), true);
assert.strictEqual(isThemeRowLabel('Theme'), true);
assert.strictEqual(isThemeRowLabel('深色主题'), false);
assert.strictEqual(matchAppearanceIconButtonPolarity({ svgClass: 'lucide lucide-monitor' }), 'system');
assert.strictEqual(matchAppearanceIconButtonPolarity({ svgClass: 'lucide lucide-sun' }), 'light');
assert.strictEqual(matchAppearanceIconButtonPolarity({ svgClass: 'lucide lucide-moon' }), 'dark');
assert.strictEqual(matchAppearanceIconButtonPolarity({ ariaLabel: 'Dark' }), 'dark');
assert.strictEqual(isKnownSettingsTabLabel('Random Button'), false);

// 1b. Full-sidebar click deactivation rules (Projects / Conversations / Feedback outside navContainer)
assert.strictEqual(shouldDeactivateOnSidebarClick({
  isLauncherTabActive: true,
  suppressNavDeactivate: false,
  clickedLauncherNav: false,
  clickedInteractiveItem: true
}), true);
assert.strictEqual(shouldDeactivateOnSidebarClick({
  isLauncherTabActive: true,
  suppressNavDeactivate: false,
  clickedLauncherNav: false,
  clickedNavContainerChild: true
}), true);
assert.strictEqual(shouldDeactivateOnSidebarClick({
  isLauncherTabActive: true,
  suppressNavDeactivate: false,
  clickedLauncherNav: false,
  clickedPointerItem: true
}), true);
assert.strictEqual(shouldDeactivateOnSidebarClick({
  isLauncherTabActive: true,
  suppressNavDeactivate: false,
  clickedLauncherNav: true,
  clickedInteractiveItem: true
}), false);
assert.strictEqual(shouldDeactivateOnSidebarClick({
  isLauncherTabActive: true,
  suppressNavDeactivate: true,
  clickedLauncherNav: false,
  clickedInteractiveItem: true
}), false);
assert.strictEqual(shouldDeactivateOnSidebarClick({
  isLauncherTabActive: true,
  suppressNavDeactivate: false,
  clickedLauncherNav: false,
  clickedInteractiveItem: false,
  clickedNavContainerChild: false,
  clickedPointerItem: false
}), false);
assert.strictEqual(shouldDeactivateOnSidebarClick({
  isLauncherTabActive: false,
  suppressNavDeactivate: false,
  clickedLauncherNav: false,
  clickedInteractiveItem: true
}), false);

const settingsSrc = fs.readFileSync(path.join(__dirname, 'renderer_settings.js'), 'utf8');
assert.ok(settingsSrc.includes('data-aglaunch-sidebar-root'), 'must tag full settings sidebar root');
assert.ok(settingsSrc.includes('findSidebarAndContentHost'), 'must locate full sidebar root alongside contentHost');

// 2. Bilingual UI strings
const zh = getStrings(true);
const en = getStrings(false);
assert.strictEqual(zh.navLabel, '启动器');
assert.strictEqual(zh.pageTitle, '启动器');
assert.strictEqual(en.navLabel, 'Launcher');
assert.strictEqual(en.pageTitle, 'Launcher');

// 2b. Native Settings layout & style token sampling helpers (measured against host inner content box)
const centeredMetrics = computeNativeLayoutMetrics(
  { left: 272, right: 968, top: 104, width: 696, height: 600 },
  { left: 320, right: 920, top: 160, width: 600, height: 180 },
  { left: 320, right: 460, top: 128, width: 140, height: 26 }
);
assert.deepStrictEqual(centeredMetrics, {
  maxWidth: '600px',
  marginLeft: 'auto',
  marginRight: 'auto',
  paddingLeft: '0px',
  paddingRight: '0px',
  paddingTop: '24px'
});

// Wide screen left-aligned layout (large right remainder must still preserve exact width & left offset)
const leftAlignedWideMetrics = computeNativeLayoutMetrics(
  { left: 260, right: 1260, top: 80, width: 1000, height: 600 },
  { left: 292, right: 868, top: 150, width: 576, height: 200 },
  { left: 292, right: 420, top: 112, width: 128, height: 26 }
);
assert.deepStrictEqual(leftAlignedWideMetrics, {
  maxWidth: '576px',
  marginLeft: '32px',
  marginRight: 'auto',
  paddingLeft: '0px',
  paddingRight: '0px',
  paddingTop: '32px'
});

assert.strictEqual(
  computeNativeLayoutMetrics({ left: 0, right: 200, top: 0, width: 200, height: 400 }, { left: 10, right: 190, top: 20, width: 180, height: 100 }),
  null
);

// CSS-constraint-driven fluid layout must not freeze rendered pixel width across zoom/resize
const fluidMetrics = computeNativeLayoutMetrics(
  { left: 260, right: 980, top: 80, width: 720, height: 600 },
  { left: 292, right: 948, top: 140, width: 656, height: 220 },
  { left: 292, right: 440, top: 104, width: 148, height: 26 },
  { maxWidth: null, padLeft: 32, padRight: 32, centered: false, fluid: true }
);
assert.deepStrictEqual(fluidMetrics, {
  maxWidth: 'none',
  marginLeft: '0px',
  marginRight: '0px',
  paddingLeft: '32px',
  paddingRight: '32px',
  paddingTop: '24px'
});

// CSS max-width ancestor sampled on narrow viewport must preserve true CSS max-width + horizontal padding
const constrainedNarrowMetrics = computeNativeLayoutMetrics(
  { left: 200, right: 700, top: 80, width: 500, height: 600 },
  { left: 224, right: 676, top: 140, width: 452, height: 220 },
  { left: 224, right: 380, top: 104, width: 156, height: 26 },
  { maxWidth: 672, padLeft: 24, padRight: 24, centered: true, fluid: false }
);
assert.deepStrictEqual(constrainedNarrowMetrics, {
  maxWidth: '720px',
  marginLeft: 'auto',
  marginRight: 'auto',
  paddingLeft: '24px',
  paddingRight: '24px',
  paddingTop: '24px'
});

const twV4Shadow = 'rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(47, 117, 195, 0.25) 0px 0px 0px 1px, rgba(0, 0, 0, 0) 0px 0px 0px 0px';
const sanitized = sanitizeNativeStyleTokens({
  fontFamily: '"Google Sans", system-ui, sans-serif',
  titleSize: '18px',
  titleWeight: '500',
  secSize: '12px',
  secWeight: '600',
  secColor: 'rgb(100, 116, 139)',
  secGap: '8px',
  labelSize: '13px',
  labelWeight: '400',
  descSize: '12px',
  groupBg: 'rgb(255, 255, 255)',
  border: 'rgba(15, 23, 42, 0.08)',
  pillOpacity: '0.78',
  segBtnSize: '12px',
  segBtnH: '26px',
  segPadY: '2px',
  segPadX: '2px',
  segGap: '2px',
  segActiveWeight: '500',
  segInactiveWeight: '400',
  segInactiveOpacity: '0.68',
  segActiveBorder: 'rgba(47, 117, 195, 0.3)',
  segActiveShadow: twV4Shadow,
  swW: '44px',
  swH: '24px',
  swThumb: '16px',
  swPad: '4px',
  swTravel: '20px',
  swThumbShadow: twV4Shadow,
  sliderW: '120px',
  sliderTrackH: '6px',
  sliderThumb: '12px',
  sliderGap: '12px',
  sliderValSize: '13px',
  sliderValFont: '"Google Sans", sans-serif',
  sliderValFvn: 'normal',
  sliderFill: 'rgb(47, 117, 195)',
  sliderTrackBg: 'rgb(216, 216, 216)',
  sliderValColor: 'rgb(10, 10, 12)',
  fg: 'transparent',
  pillSize: '99px'
});
assert.strictEqual(sanitized.fontFamily, '"Google Sans", system-ui, sans-serif');
assert.strictEqual(sanitized.titleSize, '18px');
assert.strictEqual(sanitized.secSize, '12px');
assert.strictEqual(sanitized.secColor, 'rgb(100, 116, 139)');
assert.strictEqual(sanitized.pillOpacity, '0.78');
assert.strictEqual(sanitized.segBtnH, '26px');
assert.strictEqual(sanitized.segActiveBorder, 'rgba(47, 117, 195, 0.3)');
assert.strictEqual(sanitized.segActiveShadow, twV4Shadow);
assert.strictEqual(sanitized.segInactiveOpacity, '0.68');
assert.strictEqual(sanitized.swW, '44px');
assert.strictEqual(sanitized.swTravel, '20px');
assert.strictEqual(sanitized.swThumbShadow, twV4Shadow);
assert.strictEqual(sanitized.sliderW, '120px');
assert.strictEqual(sanitized.sliderTrackH, '6px');
assert.strictEqual(sanitized.sliderThumb, '12px');
assert.strictEqual(sanitized.sliderValFont, '"Google Sans", sans-serif');
assert.strictEqual(sanitized.sliderValFvn, 'normal');
assert.strictEqual(sanitized.sliderFill, 'rgb(47, 117, 195)');
assert.strictEqual(sanitized.sliderValColor, 'rgb(10, 10, 12)');
assert.strictEqual(sanitized.groupBg, 'rgb(255, 255, 255)');
assert.strictEqual(sanitized.fg, undefined);
assert.strictEqual(sanitized.pillSize, undefined);

const badColors = sanitizeNativeStyleTokens({
  secColor: 'rgb(1, 2, 3); background: url(evil)',
  groupBg: 'red { color: blue }',
  border: '<script>alert(1)</script>',
  accent: 'a'.repeat(121)
});
assert.strictEqual(badColors.secColor, undefined, 'pickColor must reject semicolons');
assert.strictEqual(badColors.groupBg, undefined, 'pickColor must reject braces');
assert.strictEqual(badColors.border, undefined, 'pickColor must reject angle brackets');
assert.strictEqual(badColors.accent, undefined, 'pickColor must reject strings longer than 120 chars');

// 2b2. Custom native slider ratio helper & CSS regression checks
assert.strictEqual(computeSliderRatio(0, 0, 1), 0);
assert.strictEqual(computeSliderRatio(0.22, 0, 1), 0.22);
assert.strictEqual(computeSliderRatio(1, 0, 1), 1);
assert.strictEqual(computeSliderRatio(10, 0, 24), 0.4167);
assert.strictEqual(computeSliderRatio(-5, 0, 24), 0);
assert.strictEqual(computeSliderRatio(99, 0, 24), 1);
assert.strictEqual(computeSliderRatio(5, 5, 5), 0);
assert.deepStrictEqual(
  computePaneCornerRadii({ borderTopRightRadius: '14px', borderBottomRightRadius: '14px' }),
  { topRight: '14px', bottomRight: '14px' }
);
assert.deepStrictEqual(
  computePaneCornerRadii({ borderTopRightRadius: '0px', borderBottomRightRadius: '' }),
  { topRight: '18px', bottomRight: '18px' }
);
assert.deepStrictEqual(
  computePaneCornerRadii({ borderTopRightRadius: '48px', borderBottomRightRadius: '10px' }),
  { topRight: '28px', bottomRight: '10px' }
);
assert.ok(settingsSrc.includes('margin: var(--agl-pane-tr-radius, 18px) 3px var(--agl-pane-br-radius, 18px) 0;'), 'must physically inset scroll viewport away from modal top/bottom rounded corners');
assert.ok(settingsSrc.includes('clip-path: inset(0 round 0 var(--agl-pane-tr-radius, 18px) var(--agl-pane-br-radius, 18px) 0) !important;'), 'contentHost must clip pane strictly inside modal right rounded corners');
assert.ok(settingsSrc.includes('Math.floor(h - trPx - brPx)'), 'syncPaneMaxHeight must subtract top/bottom corner inset from maxHeight');
assert.ok(settingsSrc.includes('::-webkit-slider-runnable-track'), 'must render custom borderless flat slider track matching native Settings');
assert.ok(settingsSrc.includes('::-webkit-slider-thumb'), 'must render custom flat circular slider thumb matching native Settings');
assert.ok(!settingsSrc.includes('accent-color: var(--agl-accent)'), 'must not rely on browser-default range accent-color (renders gray bordered track)');
assert.ok(!settingsSrc.includes('font-variant-numeric: tabular-nums;'), 'must not force tabular-nums on slider value (alters 1 and % glyphs)');
const pillHoverCss = settingsSrc.slice(settingsSrc.indexOf('.agl-pill-btn:hover:not(:disabled)'), settingsSrc.indexOf('.agl-pill-btn:disabled'));
assert.ok(!pillHoverCss.includes('background'), 'pill button hover must keep background unchanged and darken text only');
assert.ok(settingsSrc.includes('--agl-seg-bg: #f2f2f2;'), 'light mode segmented control track must default to native #f2f2f2');
assert.ok(settingsSrc.includes('--agl-seg-active-bg: #ffffff;'), 'light mode segmented control active pill must default to pure white #ffffff');
assert.ok(!settingsSrc.includes('#eaf1f8'), 'must never default segmented control active pill to polluted light-blue #eaf1f8');
assert.ok(settingsSrc.includes('isNeutralSegmentedControlStyle('), 'native segmented control sampler must reject chromatic/blue option chips');
assert.ok(settingsSrc.includes('border-color: var(--agl-seg-active-border, transparent);'), 'segmented active pill must support native border color');

// 2b3. Chromatic segmented control anti-pollution filters (rgb/hex/srgb/oklab/oklch)
assert.deepStrictEqual(parseSimpleRgb('#f2f2f2'), { r: 242, g: 242, b: 242, a: 1 });
assert.deepStrictEqual(parseSimpleRgb('rgb(234, 241, 248)'), { r: 234, g: 241, b: 248, a: 1 });
assert.deepStrictEqual(parseSimpleRgb('rgba(255, 255, 255, 0.14)'), { r: 255, g: 255, b: 255, a: 0.14 });
const oklchWhite = parseSimpleRgb('oklch(1 0 0)');
assert.ok(oklchWhite && oklchWhite.r === 255 && oklchWhite.g === 255 && oklchWhite.b === 255, 'must parse neutral oklch white');
const oklchBlue = parseSimpleRgb('oklch(0.95 0.025 250)');
assert.ok(oklchBlue && (oklchBlue.b - oklchBlue.r) > 10, 'must decode chromatic oklch light-blue tint');

// Accept native light-mode Image 2 neutral segmented control (#f2f2f2 track + #ffffff white pill)
assert.strictEqual(isNeutralSegmentedControlStyle({
  trackBg: 'rgb(242, 242, 242)',
  activeBg: 'rgb(255, 255, 255)',
  activeBorder: 'rgba(0, 0, 0, 0.06)',
  activeFg: 'rgb(10, 10, 12)',
  polarity: 'light'
}), true);
// Accept native dark-mode neutral segmented control
assert.strictEqual(isNeutralSegmentedControlStyle({
  trackBg: 'rgba(255, 255, 255, 0.06)',
  activeBg: 'rgba(255, 255, 255, 0.14)',
  activeBorder: 'rgba(255, 255, 255, 0.08)',
  activeFg: 'rgb(255, 255, 255)',
  polarity: 'dark'
}), true);
// Reject polluted light-blue option chip group (Image 1: #ffffff track, #eaf1f8 bg, #b0cae8 border)
assert.strictEqual(isNeutralSegmentedControlStyle({
  trackBg: 'rgb(255, 255, 255)',
  activeBg: '#eaf1f8',
  activeBorder: '#b0cae8',
  activeFg: 'rgb(10, 10, 12)',
  polarity: 'light'
}), false);
// Reject blue-only active fill even without blue border
assert.strictEqual(isNeutralSegmentedControlStyle({
  trackBg: 'rgb(242, 242, 242)',
  activeBg: 'rgb(234, 241, 248)',
  activeBorder: 'transparent',
  activeFg: 'rgb(10, 10, 12)',
  polarity: 'light'
}), false);
// Reject Tailwind v4 oklch light-blue active fill
assert.strictEqual(isNeutralSegmentedControlStyle({
  trackBg: 'oklch(0.96 0 0)',
  activeBg: 'oklch(0.95 0.025 250)',
  activeBorder: 'transparent',
  polarity: 'light'
}), false);
// Reject inverted light-mode white track with darker gray active pill
assert.strictEqual(isNeutralSegmentedControlStyle({
  trackBg: 'rgb(255, 255, 255)',
  activeBg: 'rgb(236, 236, 236)',
  activeBorder: 'transparent',
  polarity: 'light'
}), false);
// Reject blue active text tab
assert.strictEqual(isNeutralSegmentedControlStyle({
  trackBg: 'rgb(242, 242, 242)',
  activeBg: 'rgb(255, 255, 255)',
  activeBorder: 'transparent',
  activeFg: '#2f75c3',
  polarity: 'light'
}), false);

// 2c. Launcher version must match dict_zh_cn.json version
const dictJson = JSON.parse(fs.readFileSync(path.join(__dirname, 'dict_zh_cn.json'), 'utf8'));
assert.strictEqual(LAUNCHER_VERSION, dictJson.version, 'LAUNCHER_VERSION must stay in sync with dict_zh_cn.json');
assert.strictEqual(zh.themeSection, '预设主题');
assert.strictEqual(en.themeSection, 'Preset Themes');
assert.strictEqual(zh.splashSection, '启动动画');
assert.strictEqual(en.splashSection, 'Startup Animation');
assert.ok(zh.splashStatusActive('loaded', 1.5, true, 'video').includes('1.5s'));
assert.ok(zh.splashStatusActive('complete', 1.5, false, 'video').includes('播完后淡出'));
assert.ok(en.splashStatusActive('complete', 2, true, 'video').includes('Fade after playback'));
assert.ok(zh.skinStatusActive('blend', 'full').includes('背景融合'));
assert.ok(en.skinStatusActive('overlay', 'main').includes('Overlay'));

// 3. Main-process unified config normalization
const defCfg = normalizeLauncherConfig(null);
assert.strictEqual(defCfg.version, 1);
assert.deepStrictEqual(defCfg.i18n, DEFAULT_I18N_CONFIG);
assert.deepStrictEqual(defCfg.skin, DEFAULT_SKIN_CONFIG);
assert.deepStrictEqual(defCfg.theme, DEFAULT_THEME_CONFIG);
assert.deepStrictEqual(defCfg.splash, DEFAULT_SPLASH_CONFIG);

const customCfg = normalizeLauncherConfig({
  i18n: { enabled: false, autoTranslate: false },
  skin: { enabled: true, mode: 'overlay', blur: 999 },
  theme: { preset: 'cyber', replaceIcons: false, useBackdrop: true },
  splash: { enabled: true, mediaPath: '  /tmp/intro.mp4  ', fit: 'contain', muted: false, volume: 2.5, endMode: 'complete', minDuration: 99, skipOnClick: true }
});
assert.strictEqual(customCfg.i18n.enabled, false);
assert.strictEqual(customCfg.i18n.autoTranslate, false);
assert.strictEqual(customCfg.skin.enabled, true);
assert.strictEqual(customCfg.skin.mode, 'overlay');
assert.strictEqual(customCfg.skin.blur, 24);
assert.strictEqual(customCfg.theme.preset, 'cyber');
assert.strictEqual(customCfg.theme.replaceIcons, false);
assert.strictEqual(customCfg.theme.useBackdrop, true);
assert.strictEqual(customCfg.splash.enabled, true);
assert.strictEqual(customCfg.splash.mediaPath, '/tmp/intro.mp4');
assert.strictEqual(customCfg.splash.fit, 'contain');
assert.strictEqual(customCfg.splash.muted, false);
assert.strictEqual(customCfg.splash.volume, 1);
assert.strictEqual(customCfg.splash.endMode, 'complete');
assert.strictEqual(customCfg.splash.minDuration, 8);
assert.strictEqual(customCfg.splash.skipOnClick, undefined);

const badSplash = normalizeSplashConfig({ fit: 'bogus', endMode: 'weird', minDuration: -5, volume: -1 });
assert.strictEqual(badSplash.fit, 'cover');
assert.strictEqual(badSplash.endMode, 'loaded');
assert.strictEqual(badSplash.minDuration, 0);
assert.strictEqual(badSplash.volume, 0);
assert.strictEqual(badSplash.muted, true);
assert.strictEqual('skipOnClick' in badSplash, false);
assert.strictEqual(getThemePolarity('aurora'), 'dark');
assert.strictEqual(getThemePolarity('cyber'), 'dark');
assert.strictEqual(getThemePolarity('washi'), 'light');
assert.strictEqual(getThemePolarity('botanical'), 'light');
assert.strictEqual(getThemePolarity('pixel'), 'light');
assert.strictEqual(getThemePolarity('none'), '');

// 4. Static image magic-byte detection
assert.strictEqual(detectStaticImageMime(Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0])), 'image/png');
assert.strictEqual(detectStaticImageMime(Buffer.from([0xFF, 0xD8, 0xFF, 0xE0, 0, 0, 0, 0, 0, 0, 0, 0])), 'image/jpeg');
assert.strictEqual(detectStaticImageMime(Buffer.from('GIF89a00000000')), null);

// 5. Splash media magic-byte detection
assert.deepStrictEqual(
  detectSplashMedia(Buffer.from([0, 0, 0, 0x18, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6F, 0x6D]), '.mp4'),
  { mime: 'video/mp4', kind: 'video' }
);
assert.deepStrictEqual(
  detectSplashMedia(Buffer.from([0, 0, 0, 0x14, 0x6D, 0x6F, 0x6F, 0x76, 0, 0, 0, 0]), '.mov'),
  { mime: 'video/mp4', kind: 'video' }
);
assert.deepStrictEqual(
  detectSplashMedia(Buffer.from([0x1A, 0x45, 0xDF, 0xA3, 0x9F, 0x42, 0x86, 0x81]), '.webm'),
  { mime: 'video/webm', kind: 'video' }
);
assert.deepStrictEqual(
  detectSplashMedia(Buffer.from('OggS\x00\x02\x00\x00'), '.ogv'),
  { mime: 'video/ogg', kind: 'video' }
);
assert.deepStrictEqual(
  detectSplashMedia(Buffer.from('GIF89a000000'), '.gif'),
  { mime: 'image/gif', kind: 'image' }
);
assert.deepStrictEqual(
  detectSplashMedia(Buffer.from('RIFF\x12\x34\x56\x78WEBP'), '.webp'),
  { mime: 'image/webp', kind: 'image' }
);
assert.strictEqual(detectSplashMedia(Buffer.from('not-a-video-file'), '.mp4'), null);
assert.strictEqual(detectSplashMedia(Buffer.from('GIF89a000000'), '.exe'), null);

// 6. HTTP byte-range parser for video streaming
assert.deepStrictEqual(parseByteRange('bytes=0-99', 1000), { start: 0, end: 99, unsatisfiable: false });
assert.deepStrictEqual(parseByteRange('bytes=500-', 1000), { start: 500, end: 999, unsatisfiable: false });
assert.deepStrictEqual(parseByteRange('bytes=-200', 1000), { start: 800, end: 999, unsatisfiable: false });
assert.deepStrictEqual(parseByteRange('bytes=0-5000', 1000), { start: 0, end: 999, unsatisfiable: false });
assert.deepStrictEqual(parseByteRange('bytes=1500-2000', 1000), { unsatisfiable: true });
assert.strictEqual(parseByteRange('invalid', 1000), null);

// 7. Splash player HTML generator
const videoHtml = buildSplashPageHtml({
  backgroundColor: '#131313',
  mediaUrl: 'http://127.0.0.1:12345/tok/media/abc',
  mediaKind: 'video',
  fit: 'contain',
  muted: true,
  volume: 0.7,
  loop: false,
  isPreview: false,
  isZh: true
});
assert.ok(videoHtml.includes('<video id="agl-media"'));
assert.ok(videoHtml.includes('object-fit: contain;'));
assert.ok(videoHtml.includes('muted'));
assert.ok(videoHtml.includes('const canSkip = false;'));
assert.ok(!videoHtml.includes('<button id="agl-hint"'));
assert.ok(!videoHtml.includes('点击或按 Esc 跳过'));

const imgHtml = buildSplashPageHtml({
  backgroundColor: '#FAFAFA',
  mediaUrl: 'http://127.0.0.1:12345/tok/media/def',
  mediaKind: 'image',
  fit: 'cover',
  isPreview: true,
  isZh: false
});
assert.ok(imgHtml.includes('<img id="agl-media"'));
assert.ok(imgHtml.includes('object-fit: cover;'));
assert.ok(imgHtml.includes('const canSkip = true;'));
assert.ok(imgHtml.includes('Preview · Click or press Esc to close'));

// 8. Native Electron menu label & relative timestamp translation
const sampleMenuMap = { 'Copy Message': '复制消息', 'Undo to Here': '撤销至此处', 'just now': '刚刚', View: '视图' };
assert.strictEqual(translateMenuLabelText('Copy Message', sampleMenuMap, false), '复制消息');
assert.strictEqual(translateMenuLabelText('Undo to Here', sampleMenuMap, false), '撤销至此处');
assert.strictEqual(translateMenuLabelText('just now', sampleMenuMap, false), '刚刚');
assert.strictEqual(translateMenuLabelText('5m ago', sampleMenuMap, false), '5 分钟前');
assert.strictEqual(translateMenuLabelText('2 minutes ago', sampleMenuMap, false), '2 分钟前');
assert.strictEqual(translateMenuLabelText('3 hours ago', sampleMenuMap, false), '3 小时前');
assert.strictEqual(translateMenuLabelText('1 day ago', sampleMenuMap, false), '1 天前');
assert.strictEqual(translateMenuLabelText('2 months ago', sampleMenuMap, false), '2 个月前');
assert.strictEqual(translateMenuLabelText('Version 2.35.2', sampleMenuMap, false), '版本 2.35.2');
assert.strictEqual(translateMenuLabelText('View', sampleMenuMap, true), null);
assert.strictEqual(translateMenuLabelText('version 1.2', sampleMenuMap, false), '版本 1.2');
assert.strictEqual(translateMenuLabelText('Versions', sampleMenuMap, false), null);
assert.strictEqual(translateMenuLabelText('Open Recent', sampleMenuMap, false), null);
assert.strictEqual(translateMenuLabelText('12 wks ago', sampleMenuMap, false), '12 周前');

// Regression: aglaunch_hook.js must not call deleted looksLikeMainAppMenu and must guard buildFromTemplate re-entrancy
const hookSrc = fs.readFileSync(path.join(__dirname, 'aglaunch_hook.js'), 'utf8');
assert.ok(!hookSrc.includes('looksLikeMainAppMenu('), 'must not call undefined looksLikeMainAppMenu');
assert.ok(hookSrc.includes('menuRawTemplateMap.set('), 'must track raw templates via menuRawTemplateMap');
assert.ok(hookSrc.includes('inBuildFromTemplateDepth'), 'must guard Menu.prototype.append/insert against buildFromTemplate re-entrancy');
assert.ok(hookSrc.includes('translatedMenuSet'), 'popup/setApplicationMenu must skip menus that were already translated');
assert.ok(hookSrc.includes("if (typeof cloned.label === 'string' && cloned.label)"), 'empty-label role items must fall back to MENU_ROLE_DEFAULT_LABELS');
assert.ok(hookSrc.includes('function isFrameAlive(frame)'), 'child frame registry must skip detached/destroyed frames');
assert.strictEqual((settingsSrc.match(/\[data-radix-popper-content-wrapper\], \[data-browser-occluder\]/g) || []).length, 3, 'Hub title-bar dropdown (data-browser-occluder, no role=menu, inside #root) must be detected as an app menu by the observer and the fallback query');
assert.ok(settingsSrc.includes('padLeft: padLeft + outerPadL'), 'native container hints must keep outer horizontal padding above the max-width ancestor');
assert.ok(settingsSrc.includes('paneClientW >= maxWNum + rightGutter)'), 'centered compensation threshold must use a single right gutter');

// 9. Regression: pane width compensation (left-aligned wide, left-aligned overflow, centered 3-segment)
const leftWideComp = computePaneWidthCompensation(900, 9, { maxWidth: '576px', marginLeft: '32px', marginRight: 'auto' });
assert.deepStrictEqual(leftWideComp, { centerComp: 0, prComp: 0 }, 'left-aligned wide layout must not inflate .agl-inner width by rightGutter');
const leftPartialOverflow = computePaneWidthCompensation(604, 9, { maxWidth: '576px', marginLeft: '32px', marginRight: 'auto' });
assert.deepStrictEqual(leftPartialOverflow, { centerComp: 0, prComp: 4 }, 'left-aligned layout should only compensate actual overflow');
const leftFullOverflow = computePaneWidthCompensation(550, 9, { maxWidth: '576px', marginLeft: '32px', marginRight: 'auto' });
assert.deepStrictEqual(leftFullOverflow, { centerComp: 0, prComp: 9 }, 'left-aligned full overflow should clamp prComp to rightGutter');

const centeredWideComp = computePaneWidthCompensation(800, 9, { maxWidth: '720px', marginLeft: 'auto', marginRight: 'auto' });
assert.deepStrictEqual(centeredWideComp, { centerComp: 9, prComp: 0 }, 'centered wide layout uses full rightGutter centerComp');
const centeredTransComp = computePaneWidthCompensation(724, 9, { maxWidth: '720px', marginLeft: 'auto', marginRight: 'auto' });
assert.deepStrictEqual(centeredTransComp, { centerComp: 6.5, prComp: 2.5 }, 'centered transition band must split compensation without over-expanding width');
const centeredNarrowEdge = computePaneWidthCompensation(716, 9, { maxWidth: '720px', marginLeft: 'auto', marginRight: 'auto' });
assert.deepStrictEqual(centeredNarrowEdge, { centerComp: 2.5, prComp: 6.5 }, 'centered narrow upper edge must keep zero overflow inflation');
const centeredNarrowFull = computePaneWidthCompensation(600, 9, { maxWidth: '720px', marginLeft: 'auto', marginRight: 'auto' });
assert.deepStrictEqual(centeredNarrowFull, { centerComp: 0, prComp: 9 }, 'centered narrow viewport below maxWNum - rightGutter uses prComp = rightGutter');

// 10. Regression: APP_MENU_HINT_RE matches non-idle updater states
for (const label of [
  'Check for Updates',
  'Checking for Updates...',
  'Downloading Update',
  'Restart to Update',
  '检查更新',
  '正在检查更新中',
  '正在下载更新',
  '重启以更新',
  '重启以完成更新'
]) {
  assert.ok(APP_MENU_HINT_RE.test(label), `APP_MENU_HINT_RE must match "${label}"`);
}

// 11. Regression: .agl-inner uses width: auto (no left-aligned overflow clipping) and solid-color background-color
{
  const innerCss = settingsSrc.slice(settingsSrc.indexOf('.agl-inner {'), settingsSrc.indexOf('.agl-page-head {'));
  assert.ok(innerCss.includes('width: auto;'), '.agl-inner must use width: auto to prevent left-aligned overflow clipping');
  assert.ok(!innerCss.includes('width: 100%;'), '.agl-inner must not use width: 100%');
  assert.ok(!settingsSrc.includes('--agl-track-bg'), 'dead --agl-track-bg variable must be removed');
  assert.ok(!settingsSrc.includes("setOrClear('--agl-seg-pad',"), 'redundant --agl-seg-pad variable must be removed');
  assert.ok(settingsSrc.includes('background-color: var(--agl-group-bg);'));
  assert.ok(settingsSrc.includes('background-color: var(--agl-pill-bg);'));
  assert.ok(settingsSrc.includes('background-color: var(--agl-seg-bg);'));
  assert.ok(settingsSrc.includes('background-color: var(--agl-seg-active-bg);'));
  assert.ok(settingsSrc.includes('background-color: var(--agl-switch-off);'));
  assert.ok(settingsSrc.includes('background-color: var(--agl-switch-on);'));
  assert.ok(settingsSrc.includes('background-color: var(--agl-sw-thumb-bg, #ffffff);'));
}

// 12. Regression: sanitizeNativeStyleTokens rejects url()/image-set()/var()/expression() and non-color values
{
  const unsafeTokens = sanitizeNativeStyleTokens({
    fg: 'url(https://evil.example/a.png)',
    muted: 'URL(https://evil.example/b.png)',
    secColor: 'image-set(url(a.png) 1x)',
    groupBg: 'var(--agl-evil)',
    border: 'linear-gradient(red, blue)',
    pillBg: 'red url(https://evil.example/c.png)',
    swThumbShadow: '0 1px 2px url(https://evil.example/d.png)',
    segActiveShadow: '0 1px 2px black; background: red',
    fontFamily: 'Arial, url(https://evil.example/e.woff2)',
    sliderValFont: 'expression(alert(1))'
  });
  assert.strictEqual(unsafeTokens.fg, undefined, 'pickColor must reject url(...)');
  assert.strictEqual(unsafeTokens.muted, undefined, 'pickColor must reject case-insensitive URL(...)');
  assert.strictEqual(unsafeTokens.secColor, undefined, 'pickColor must reject image-set(...)');
  assert.strictEqual(unsafeTokens.groupBg, undefined, 'pickColor must reject var(...)');
  assert.strictEqual(unsafeTokens.border, undefined, 'pickColor must reject non-color CSS functions');
  assert.strictEqual(unsafeTokens.pillBg, undefined, 'pickColor must reject compound color + url(...)');
  assert.strictEqual(unsafeTokens.swThumbShadow, undefined, 'swThumbShadow must reject url(...)');
  assert.strictEqual(unsafeTokens.segActiveShadow, undefined, 'segActiveShadow must reject semicolons');
  assert.strictEqual(unsafeTokens.fontFamily, undefined, 'fontFamily must reject url(...)');
  assert.strictEqual(unsafeTokens.sliderValFont, undefined, 'sliderValFont must reject expression(...)');

  const safeColorFormats = sanitizeNativeStyleTokens({
    fg: 'hsl(210, 50%, 40%)',
    muted: 'oklch(0.6 0.05 240 / 0.8)',
    secColor: 'color(display-p3 0.2 0.4 0.6 / 0.9)',
    border: 'currentColor',
    divider: 'rebeccapurple',
    groupBg: 'transparent',
    swThumbShadow: 'none'
  });
  assert.strictEqual(safeColorFormats.fg, 'hsl(210, 50%, 40%)');
  assert.strictEqual(safeColorFormats.muted, 'oklch(0.6 0.05 240 / 0.8)');
  assert.strictEqual(safeColorFormats.secColor, 'color(display-p3 0.2 0.4 0.6 / 0.9)');
  assert.strictEqual(safeColorFormats.border, 'currentColor');
  assert.strictEqual(safeColorFormats.divider, 'rebeccapurple');
  assert.strictEqual(safeColorFormats.groupBg, 'transparent');
  assert.strictEqual(safeColorFormats.swThumbShadow, 'none');
}

// 13. Regression: inline <main> unmount resets session when activeNavContainer disconnects & nested route-outlet detection
{
  assert.ok(
    settingsSrc.includes('if (activeDialog && activeDialog.isConnected && activeNavContainer && activeNavContainer.isConnected && activeContentHost && activeContentHost.isConnected) return false;'),
    'ensureInjectedIntoSettings must reset session when activeNavContainer or activeContentHost disconnects inside a persistent <main>'
  );
  assert.ok(
    settingsSrc.includes("target.parentElement.matches('main, [role=\"main\"]')"),
    'MutationObserver must detect shallow route outlet mounts directly under <main>'
  );
  assert.ok(
    settingsSrc.includes('function ensureInjectedIntoSettings(activateNow)') &&
    settingsSrc.includes('if (ensureInjectedIntoSettings(true))'),
    'openLauncherSettings and app menu click must pass activateNow=true to avoid double sampleNativeSettingsStyles'
  );
}

// 14. Regression: MCP App / Swarm isolated iframe URL allowlist & force-reinject on did-frame-finish-load
{
  assert.strictEqual(isLoopbackHostname('localhost'), true);
  assert.strictEqual(isLoopbackHostname('mcp-app-abc123.localhost'), true);
  assert.strictEqual(isLoopbackHostname('127.0.0.1'), true);
  assert.strictEqual(isLoopbackHostname('127.0.1.42'), true);
  assert.strictEqual(isLoopbackHostname('[::1]'), true);
  assert.strictEqual(isLoopbackHostname('localhost.evil.com'), false);
  assert.strictEqual(isLoopbackHostname('127.0.0.1.evil.com'), false);
  assert.strictEqual(isLoopbackHostname('127.999.0.1'), false);

  assert.strictEqual(isCustomAppProtocol('mcp-app:'), true);
  assert.strictEqual(isCustomAppProtocol('antigravity-mcp-app:'), true);
  assert.strictEqual(isCustomAppProtocol('vscode-webview:'), true);
  assert.strictEqual(isCustomAppProtocol('ui:'), true);
  assert.strictEqual(isCustomAppProtocol('https:'), false);
  assert.strictEqual(isCustomAppProtocol('file:'), false);
  assert.strictEqual(isCustomAppProtocol('javascript:'), false);
  assert.strictEqual(isCustomAppProtocol('devtools:'), false);

  assert.strictEqual(isInjectableChildFrameUrl('https://swarm-1a2b3c.localhost:54321/index.html', 9999, 'tok'), true);
  assert.strictEqual(isInjectableChildFrameUrl('http://127.0.0.2:54321/', 9999, 'tok'), true);
  assert.strictEqual(isInjectableChildFrameUrl('http://[::1]:54321/', 9999, 'tok'), true);
  assert.strictEqual(isInjectableChildFrameUrl('antigravity-mcp-app://swarm-123/index.html', 9999, 'tok'), true);
  assert.strictEqual(isInjectableChildFrameUrl('blob:https://swarm-1a2b3c.localhost:54321/uuid', 9999, 'tok'), true);
  assert.strictEqual(isInjectableChildFrameUrl('blob:antigravity-mcp-app://swarm-123/uuid', 9999, 'tok'), true);
  assert.strictEqual(isInjectableChildFrameUrl('blob:null/uuid', 9999, 'tok'), true);
  assert.strictEqual(isInjectableChildFrameUrl('about:srcdoc', 9999, 'tok'), true);
  assert.strictEqual(isInjectableChildFrameUrl('about:blank', 9999, 'tok'), true);
  assert.strictEqual(isInjectableChildFrameUrl('data:text/html,<h1>Swarm</h1>', 9999, 'tok'), true);
  assert.strictEqual(isInjectableChildFrameUrl('http://127.0.0.1:9999/tok/splash', 9999, 'tok'), false);
  assert.strictEqual(isInjectableChildFrameUrl('https://example.com/', 9999, 'tok'), false);
  assert.strictEqual(isInjectableChildFrameUrl('http://localhost.evil.com/', 9999, 'tok'), false);
  assert.strictEqual(isInjectableChildFrameUrl('file:///C:/test.html', 9999, 'tok'), false);

  assert.strictEqual(isDedicatedUiPluginUrl('antigravity-mcp-app://swarm/index.html'), true);
  assert.strictEqual(isDedicatedUiPluginUrl('about:srcdoc'), true);
  assert.strictEqual(isDedicatedUiPluginUrl('data:text/html,<div>hi</div>'), true);
  assert.strictEqual(isDedicatedUiPluginUrl('http://localhost:3000/'), false);
  assert.strictEqual(isDedicatedUiPluginUrl('https://swarm.localhost:3000/'), false);
  assert.strictEqual(isDedicatedUiPluginUrl('about:blank'), false);

  assert.ok(hookSrc.includes('injectChildFrame(frame, true);'), 'did-frame-finish-load must force re-injection in case srcdoc/document.write replaced the window');
  assert.ok(hookSrc.includes('sweepChildFrames(wc.mainFrame, true);'), 'did-frame-finish-load must fall back to sweeping framesInSubtree when frame lookup misses');
}

// 15. Regression: top-left app menu injected "启动器设置" hover highlight helpers & CSS/JS hooks
{
  // Distinct hover background detection (transparent / identical / faint fade-in vs real highlight)
  assert.strictEqual(isDistinctMenuHoverBg('transparent', 'rgba(0, 0, 0, 0)', 'rgb(255, 255, 255)'), false);
  assert.strictEqual(isDistinctMenuHoverBg('rgba(0, 0, 0, 0)', 'rgba(0, 0, 0, 0)', 'rgb(255, 255, 255)'), false);
  assert.strictEqual(isDistinctMenuHoverBg('rgba(0, 0, 0, 0.01)', 'rgba(0, 0, 0, 0)', 'rgb(255, 255, 255)'), false);
  assert.strictEqual(isDistinctMenuHoverBg('rgb(255, 255, 255)', 'rgba(0, 0, 0, 0)', 'rgb(255, 255, 255)'), false);
  assert.strictEqual(isDistinctMenuHoverBg('rgb(240, 240, 240)', 'rgb(240, 240, 240)', 'rgb(255, 255, 255)'), false);
  assert.strictEqual(isDistinctMenuHoverBg('rgba(0, 0, 0, 0.06)', 'rgba(0, 0, 0, 0)', 'rgb(255, 255, 255)'), true);
  assert.strictEqual(isDistinctMenuHoverBg('rgb(240, 240, 240)', 'rgba(0, 0, 0, 0)', 'rgb(255, 255, 255)'), true);
  assert.strictEqual(isDistinctMenuHoverBg('rgba(255, 255, 255, 0.08)', 'rgba(0, 0, 0, 0)', 'rgb(24, 24, 27)'), true);
  assert.strictEqual(isDistinctMenuHoverBg('oklch(0.95 0 0)', 'rgba(0, 0, 0, 0)', 'rgb(255, 255, 255)'), true);

  // Tailwind focus:bg-* class detection
  assert.strictEqual(hasFocusBgClass('flex items-center focus:bg-accent text-sm'), true);
  assert.strictEqual(hasFocusBgClass('dark:focus-visible:bg-white/10 rounded-md'), true);
  assert.strictEqual(hasFocusBgClass('flex items-center rounded-md px-2 py-1.5'), false);

  // Transition duration parser
  assert.strictEqual(parseCssDurationMs('0s'), 0);
  assert.strictEqual(parseCssDurationMs('0.15s'), 150);
  assert.strictEqual(parseCssDurationMs('120ms, 0.2s'), 200);
  assert.strictEqual(parseCssDurationMs('5s'), 1000);
  assert.strictEqual(parseCssDurationMs(''), 0);

  // Sanitized app menu hover tokens
  assert.deepStrictEqual(
    sanitizeAppMenuHoverTokens({ bg: 'rgb(240, 240, 240)', fg: 'rgb(10, 10, 12)', radius: '8px' }),
    { bg: 'rgb(240, 240, 240)', fg: 'rgb(10, 10, 12)', radius: '8px' }
  );
  assert.deepStrictEqual(
    sanitizeAppMenuHoverTokens({ bg: 'transparent', fg: 'url(https://evil.example/a.png)', radius: '0px' }),
    {}
  );
  assert.deepStrictEqual(
    sanitizeAppMenuHoverTokens({ bg: 'rgba(0, 0, 0, 0.06)', fg: 'oklch(0.2 0 0)', radius: '6px 6px 6px 6px' }),
    { bg: 'rgba(0, 0, 0, 0.06)', fg: 'oklch(0.2 0 0)', radius: '6px 6px 6px 6px' }
  );

  // Source wiring checks: styles must be ensured during app menu injection and hover handlers bound
  assert.ok(settingsSrc.includes('[data-aglaunch-appmenu-hover="1"]'), 'must define fallback hover CSS rule for injected app menu item');
  assert.ok(settingsSrc.includes('observeAppMenuHoverStyle(root, container, updateRow);'), 'must observe native menu hover style for pixel-accurate sampling');
  assert.ok(settingsSrc.includes('bindAppMenuItemHover(item, hoverTarget, root, updateRow);'), 'must bind hover handling on injected app menu item');
  const injectMenuBody = settingsSrc.slice(settingsSrc.indexOf('function injectLauncherItemIntoMenuRoot('), settingsSrc.indexOf('function ensureInjectedIntoAppMenu('));
  assert.ok(injectMenuBody.includes('ensureStyles();'), 'injectLauncherItemIntoMenuRoot must call ensureStyles() before Settings is ever opened');
}

// 16. Regression: Settings sidebar Launcher tab position (below Notifications) & active highlight sampling
{
  assert.deepStrictEqual(
    sanitizeSidebarNavStyleTokens({
      activeBg: 'rgb(235, 235, 238)',
      activeFg: 'rgb(10, 10, 12)',
      activeWeight: '500',
      activeShadow: 'none',
      activeRadius: '8px',
      inactiveFg: 'rgb(100, 116, 139)',
      inactiveWeight: '400',
      inactiveSvgFg: 'rgb(113, 113, 122)'
    }),
    {
      activeBg: 'rgb(235, 235, 238)',
      activeFg: 'rgb(10, 10, 12)',
      activeWeight: '500',
      activeRadius: '8px',
      inactiveFg: 'rgb(100, 116, 139)',
      inactiveWeight: '400',
      inactiveSvgFg: 'rgb(113, 113, 122)'
    }
  );
  assert.deepStrictEqual(
    sanitizeSidebarNavStyleTokens({
      activeBg: 'transparent',
      activeFg: 'url(https://evil.example/x.png)',
      activeRadius: '0px',
      inactiveFg: 'var(--bad)'
    }),
    {}
  );

  // Light fallback must have a visible dark-tinted background (never white-on-white)
  const lightFallback = resolveFallbackSidebarNavColors(false, false);
  const lightRgb = parseSimpleRgb(lightFallback.activeBg);
  assert.ok(lightRgb && lightRgb.r < 32 && lightRgb.g < 32 && lightRgb.b < 32 && lightRgb.a >= 0.04, 'light mode sidebar active fallback must be visible on white sidebar');
  const darkFallback = resolveFallbackSidebarNavColors(true, false);
  const darkRgb = parseSimpleRgb(darkFallback.activeBg);
  assert.ok(darkRgb && darkRgb.r > 220 && darkRgb.a >= 0.06, 'dark mode sidebar active fallback must be visible on dark sidebar');
  assert.strictEqual(resolveFallbackSidebarNavColors(false, true).activeBg, 'var(--aglt-accent-soft)');

  // Placement & pre-hide active style sampling wiring checks
  assert.ok(
    settingsSrc.includes('return findAnchorMatch(isNotificationsTabLabel) || findAnchorMatch(isBrowserTabLabel);'),
    'Settings sidebar must anchor Launcher tab directly below Notifications (系统通知) with Browser fallback'
  );
  const activateBody = settingsSrc.slice(settingsSrc.indexOf('function activateLauncherTab('), settingsSrc.indexOf('function deactivateLauncherTab('));
  const sampleIdx = activateBody.indexOf('sampleSidebarNavStyles(activeSidebarRoot)');
  const setActiveIdx = activateBody.indexOf("activeDialog.setAttribute('data-aglaunch-settings-active', '1')");
  assert.ok(sampleIdx > 0 && setActiveIdx > sampleIdx, 'activateLauncherTab must sample live active tab styles BEFORE suppressing native tab backgrounds');
  assert.ok(settingsSrc.includes('[data-aglaunch-nav-target="1"]'), 'must target interactive nav button element for active background');
  assert.ok(settingsSrc.includes('[data-aglaunch-native-tab="1"]'), 'must reset previously active native tab text & SVG color while Launcher is active');
  const suppressCss = settingsSrc.slice(
    settingsSrc.indexOf('/* Suppress native active tab background across the entire Settings sidebar'),
    settingsSrc.indexOf('[${NAV_ATTR}="1"][data-active="1"][data-aglaunch-nav-target="1"]')
  );
  assert.ok(suppressCss.includes('button:not([${NAV_ATTR}="1"]):not([${NAV_ATTR}="1"] *):not(:hover)'), 'native sidebar tab background suppression must preserve :hover highlight when Launcher is active');
  assert.ok(suppressCss.includes('[data-aglaunch-native-tab="1"]:not(:hover)'), 'native sidebar tab inactive color reset must preserve :hover text/icon feedback');

  // 16b. Previously active native tab must hover with the same lighter color as unselected tabs
  assert.strictEqual(combineNestedSelector('.hover\\:bg-black\\/5', '&:hover'), '.hover\\:bg-black\\/5:hover');
  assert.strictEqual(combineNestedSelector('.hover\\:bg-black\\/5:hover', '&'), '.hover\\:bg-black\\/5:hover');
  assert.strictEqual(combineNestedSelector('.dark', '.hover\\:bg-white\\/5:hover'), '.dark .hover\\:bg-white\\/5:hover');

  assert.strictEqual(stripHoverFromSelector('.hover\\:bg-black\\/5:hover'), '.hover\\:bg-black\\/5');
  assert.strictEqual(stripHoverFromSelector('.dark .dark\\:hover\\:bg-white\\/10:hover'), '.dark .dark\\:hover\\:bg-white\\/10');
  assert.strictEqual(stripHoverFromSelector('.dark .dark\\:hover\\:bg-white\\/10'), '');
  assert.strictEqual(stripHoverFromSelector('.btn:hover:not(:disabled)'), '.btn:not(:disabled)');
  assert.strictEqual(stripHoverFromSelector('.a:hover, .b:focus'), '.a');
  assert.strictEqual(stripHoverFromSelector('.btn:hover::before'), '');
  assert.strictEqual(stripHoverFromSelector('.btn:focus-visible:hover'), '');
  assert.strictEqual(stripHoverFromSelector('[data-aglaunch-ui]:hover'), '');

  assert.strictEqual(deriveSofterHoverBg('rgba(0, 0, 0, 0.08)', 'rgb(255, 255, 255)', false), 'rgba(0, 0, 0, 0.04)');
  assert.strictEqual(deriveSofterHoverBg('rgba(255, 255, 255, 0.12)', 'rgb(24, 24, 27)', true), 'rgba(255, 255, 255, 0.06)');
  assert.strictEqual(deriveSofterHoverBg('rgb(235, 235, 235)', 'rgb(255, 255, 255)', false), 'rgb(245, 245, 245)');

  assert.deepStrictEqual(
    sanitizeSidebarNavStyleTokens({
      hoverBg: 'rgba(0, 0, 0, 0.04)',
      hoverFg: 'rgb(20, 20, 24)',
      hoverSvgFg: 'rgb(20, 20, 24)'
    }),
    {
      hoverBg: 'rgba(0, 0, 0, 0.04)',
      hoverFg: 'rgb(20, 20, 24)',
      hoverSvgFg: 'rgb(20, 20, 24)'
    }
  );
  assert.ok(settingsSrc.includes('[data-aglaunch-prev-active-tab="1"]:hover'), 'must override previously active native tab :hover background with unselected tab hover color');
  assert.ok(settingsSrc.includes('sampleInactiveHoverFromStylesheets('), 'must extract native :hover style from stylesheets before first hover');
  assert.ok(settingsSrc.includes('observeSidebarHoverStyle('), 'must live-calibrate hover style when user hovers unselected sidebar tabs');
  const deactivateBody = settingsSrc.slice(settingsSrc.indexOf('function deactivateLauncherTab('), settingsSrc.indexOf('function resetSettingsSession('));
  assert.ok(deactivateBody.includes("removeAttribute('data-aglaunch-prev-active-tab')"), 'deactivateLauncherTab must clear data-aglaunch-prev-active-tab');
}

// 17. Regression: unified CSS color parsing edge cases (grad, oklch none, color(srgb %/none)) & skip attr
{
  const gradC = parseSimpleRgb('oklch(0.5 0.1 200grad)');
  const degC = parseSimpleRgb('oklch(0.5 0.1 180deg)');
  assert.ok(gradC && degC, 'oklch with grad and deg must both parse');
  assert.strictEqual(gradC.r, degC.r);
  assert.strictEqual(gradC.g, degC.g);
  assert.strictEqual(gradC.b, degC.b);

  const noneL = parseSimpleRgb('oklch(none 0.1 180deg)');
  assert.deepStrictEqual(noneL, { r: 0, g: 0, b: 0, a: 1 }, 'oklch(none ...) must treat L=none as 0');

  const srgbPct = parseSimpleRgb('color(srgb 50% none 100% / 50%)');
  assert.ok(srgbPct && Math.abs(srgbPct.r - 128) <= 1 && srgbPct.g === 0 && srgbPct.b === 255 && Math.abs(srgbPct.a - 0.5) < 0.01);

  assert.deepStrictEqual(parseSimpleRgb('transparent'), { r: 0, g: 0, b: 0, a: 0 });
  assert.ok(!settingsSrc.includes('data-agzh-skip'), 'legacy data-agzh-skip typo must be replaced with data-aglaunch-skip');
  assert.ok(settingsSrc.includes("item.setAttribute('data-aglaunch-skip', '1')"), 'injected app menu item must carry data-aglaunch-skip');
}

console.log('ALL JS LAUNCHER SETTINGS & HOOK TESTS PASSED');
