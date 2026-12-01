'use strict';

const assert = require('assert');
const {
  DEFAULT_SKIN_CONFIG,
  SUPPORTED_SKIN_EXTENSIONS,
  normalizeSkinConfig,
  parseRgbColor,
  parseBase64DataUrl,
  isDarkRgb,
  isNeutralSurfaceColor,
  isColorClose,
  resolveCssVars
} = require('./renderer_skin.js');

assert.ok(SUPPORTED_SKIN_EXTENSIONS.includes('.png'));
assert.ok(SUPPORTED_SKIN_EXTENSIONS.includes('.webp'));
assert.ok(SUPPORTED_SKIN_EXTENSIONS.includes('.avif'));
assert.ok(!SUPPORTED_SKIN_EXTENSIONS.includes('.gif'));
assert.ok(!SUPPORTED_SKIN_EXTENSIONS.includes('.svg'));

assert.deepStrictEqual(normalizeSkinConfig(null), Object.assign({}, DEFAULT_SKIN_CONFIG));

const clamped = normalizeSkinConfig({
  enabled: 1,
  imagePath: '  /tmp/wallpaper.png  ',
  mode: 'invalid-mode',
  scope: 'main',
  fit: 'fill',
  position: 'unknown-pos',
  opacity: 5.5,
  scrimOpacity: -1,
  surfaceOpacity: -0.2,
  blur: 99,
  overlayOpacity: 0.99
});
assert.strictEqual(clamped.enabled, true);
assert.strictEqual(clamped.imagePath, '/tmp/wallpaper.png');
assert.strictEqual(clamped.mode, 'blend');
assert.strictEqual(clamped.scope, 'main');
assert.strictEqual(clamped.fit, 'fill');
assert.strictEqual(clamped.position, 'center');
assert.strictEqual(clamped.opacity, 1);
assert.strictEqual(clamped.scrimOpacity, 0);
assert.strictEqual(clamped.surfaceOpacity, 0);
assert.strictEqual(clamped.blur, 24);
assert.strictEqual(clamped.overlayOpacity, 0.5);

assert.deepStrictEqual(parseRgbColor('rgb(18, 20, 26)'), { r: 18, g: 20, b: 26, a: 1 });
assert.deepStrictEqual(parseRgbColor('color(srgb 0.1 0.1 0.1 / 1)'), { r: 26, g: 26, b: 26, a: 1 });
assert.deepStrictEqual(parseRgbColor('#12141a'), { r: 18, g: 20, b: 26, a: 1 });
const oklchNeutral = parseRgbColor('oklch(0.95 0 0)');
assert.ok(oklchNeutral && oklchNeutral.r > 230 && Math.abs(oklchNeutral.r - oklchNeutral.b) <= 2);
const oklabDark = parseRgbColor('oklab(0.2 0 0 / 0.9)');
assert.ok(oklabDark && oklabDark.r < 40 && Math.abs(oklabDark.a - 0.9) < 0.01);
assert.strictEqual(parseRgbColor('transparent'), null);
assert.strictEqual(parseRgbColor('rgba(0, 0, 0, 0)'), null);

assert.deepStrictEqual(parseBase64DataUrl('data:image/png;base64,iVBORw0KGgo='), {
  mime: 'image/png',
  base64: 'iVBORw0KGgo='
});
assert.strictEqual(parseBase64DataUrl('blob:http://127.0.0.1/abc'), null);
assert.strictEqual(parseBase64DataUrl(''), null);

assert.strictEqual(isDarkRgb({ r: 20, g: 22, b: 28, a: 1 }), true);
assert.strictEqual(isDarkRgb({ r: 245, g: 247, b: 250, a: 1 }), false);
assert.strictEqual(isNeutralSurfaceColor({ r: 24, g: 26, b: 33, a: 1 }), true);
assert.strictEqual(isNeutralSurfaceColor({ r: 37, g: 99, b: 235, a: 1 }), false);
assert.strictEqual(isColorClose({ r: 20, g: 22, b: 26 }, { r: 24, g: 24, b: 29 }, 8), true);

const darkVars = resolveCssVars({
  mode: 'blend',
  fit: 'fill',
  position: 'bottom',
  opacity: 0.9,
  scrimOpacity: 0.2,
  surfaceOpacity: 0.5,
  blur: 4,
  overlayOpacity: 0.12
}, true);
assert.strictEqual(darkVars['--aglaunch-skin-size'], '100% 100%');
assert.strictEqual(darkVars['--aglaunch-skin-position'], 'center bottom');
assert.strictEqual(darkVars['--aglaunch-skin-scrim-rgb'], '11, 13, 18');
assert.strictEqual(darkVars['--aglaunch-skin-blur'], '4px');
assert.strictEqual(darkVars['--aglaunch-surface-alpha'], '0.5');
assert.strictEqual(darkVars['--aglaunch-panel-blur'], '10px');

const clearVars = resolveCssVars({ surfaceOpacity: 0 }, true);
assert.strictEqual(clearVars['--aglaunch-panel-blur'], '0px');

// Regression: modal blur follows the user's blur setting, and the image only bleeds past the
// viewport when blurred (otherwise `cover` would be zoomed/cropped by the hidden bleed).
assert.strictEqual(darkVars['--aglaunch-modal-backdrop-filter'], 'blur(6px)');
assert.strictEqual(darkVars['--aglaunch-skin-bleed'], '12px');
const noBlurVars = resolveCssVars({ blur: 0 }, true);
assert.strictEqual(noBlurVars['--aglaunch-modal-backdrop-filter'], 'none');
assert.strictEqual(noBlurVars['--aglaunch-skin-bleed'], '0px');
const heavyBlurVars = resolveCssVars({ blur: 20 }, true);
assert.strictEqual(heavyBlurVars['--aglaunch-modal-backdrop-filter'], 'blur(20px)');
assert.strictEqual(heavyBlurVars['--aglaunch-skin-bleed'], '40px');

// Regression: never override direct body children's position/z-index (breaks fixed modal/dialog portals)
const fs = require('fs');
const path = require('path');
const skinSrc = fs.readFileSync(path.join(__dirname, 'renderer_skin.js'), 'utf8');
assert.ok(!/body\s*>\s*:not\([^)]+\)\s*\{[^}]*position\s*:\s*relative/i.test(skinSrc),
  'must not force position:relative on direct body children (clobbers fixed modals)');
assert.ok(/html\[data-aglaunch-skin-mode="blend"\]\s+body\s*\{[^}]*isolation\s*:\s*isolate/i.test(skinSrc),
  'blend mode should isolate body stacking context instead of repositioning body children');
assert.ok(!skinSrc.includes('lastRawImageDataUrl'), 'must not pin multi-MB raw image data URLs on the heap');
assert.ok(skinSrc.includes('fingerprintImageUrl('), 'must dedupe skin images by a small fingerprint');
assert.ok(skinSrc.includes('themeObs.takeRecords()'), 'scanSurfaces(true) must drain self-triggered theme observer records');
assert.ok(skinSrc.includes('if (rect.width === 0 || rect.height === 0) return;'), 'zero-width or zero-height surfaces must not be permanently ignored');

console.log('ALL JS SKIN ENGINE TESTS PASSED');
