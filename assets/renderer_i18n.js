'use strict';

// AntigravityZH Optimized Renderer DOM Localization Engine
// Supports lazy compilation, live ON/OFF toggling with DOM restoration, and configurable auto-translation.

(function initRendererI18n() {
  const NEEDS_NORM_RE = /[\u00A0\u200B\u2018\u2019\u201C\u201D\u2026\u202F]/;
  const CJK_CHAR_RE = /[\u4e00-\u9fff]/;
  const ASCII_LETTER_RE = /[A-Za-z]/;

  function normalizeKey(str) {
    if (!NEEDS_NORM_RE.test(str)) return str;
    return str
      .replace(/\u2026/g, '...')       // Unicode ellipsis … -> ...
      .replace(/[\u2018\u2019]/g, "'") // Smart single quotes -> '
      .replace(/[\u201C\u201D]/g, '"') // Smart double quotes -> "
      .replace(/[\u00A0\u202F]/g, ' ') // Non-breaking / narrow space -> space
      .replace(/\u200B/g, '');         // Zero-width space -> empty
  }

  function createTranslator(dict, initialCache) {
    const exactMap = new Map();
    const addExact = (obj) => {
      if (!obj) return;
      for (const [k, v] of Object.entries(obj)) {
        if (k && v) exactMap.set(normalizeKey(k), v);
      }
    };
    addExact(dict && dict.menus);
    addExact(dict && dict.exact);

    const autoCache = new Map();
    if (initialCache && typeof initialCache === 'object') {
      for (const [k, v] of Object.entries(initialCache)) {
        if (k && v) autoCache.set(normalizeKey(k), v);
      }
    }

    const attrOnlyMap = new Map();
    if (dict && dict.attributes) {
      for (const [k, v] of Object.entries(dict.attributes)) {
        if (!k || !v) continue;
        const nk = normalizeKey(k);
        if (exactMap.get(nk) !== v) {
          attrOnlyMap.set(nk, v);
        }
      }
    }

    const patterns = [];
    const patternsByChar = new Map();
    const digitPatterns = [];
    const fallbackPatterns = [];
    const mixedCjkPatterns = [];

    function tryExtractLiteralPrefix(regexStr, flags, replaceStr) {
      if (flags || replaceStr.includes('$')) return null;
      if (!regexStr.startsWith('^') || !regexStr.endsWith('.*$')) return null;
      const body = regexStr.slice(1, -3);
      if (!body) return null;
      let out = '';
      for (let i = 0; i < body.length; i++) {
        const ch = body[i];
        if (ch === '\\') {
          if (i + 1 >= body.length) return null;
          const next = body[++i];
          if (/[A-Za-z0-9]/.test(next)) return null;
          out += next;
        } else if ('[](){}*+?|.^$'.includes(ch)) {
          return null;
        } else {
          out += ch;
        }
      }
      return out;
    }

    function hasTopLevelPipe(regexStr) {
      let depth = 0;
      let inClass = false;
      for (let i = 0; i < regexStr.length; i++) {
        const ch = regexStr[i];
        if (ch === '\\') { i++; continue; }
        if (inClass) {
          if (ch === ']') inClass = false;
          continue;
        }
        if (ch === '[') { inClass = true; continue; }
        if (ch === '(') { depth++; continue; }
        if (ch === ')') { if (depth > 0) depth--; continue; }
        if (depth === 0 && ch === '|') return true;
      }
      return false;
    }

    function extractLiteralSuffix(regexStr, flags) {
      if ((flags && /[^is]/.test(flags)) || !regexStr.endsWith('$') || regexStr.endsWith('\\$') || hasTopLevelPipe(regexStr)) return null;
      const body = regexStr.slice(0, -1);
      const tokens = [];
      let inBrace = false;
      for (let i = 0; i < body.length; i++) {
        const ch = body[i];
        if (inBrace) {
          tokens.push({ lit: null });
          if (ch === '}') inBrace = false;
          continue;
        }
        if (ch === '\\') {
          if (i + 1 >= body.length) return null;
          const next = body[++i];
          if (next === 'x' || next === 'u' || next === 'c' || next === 'p' || next === 'P') {
            return null;
          }
          if (/[A-Za-z0-9]/.test(next)) {
            tokens.push({ lit: null });
          } else {
            tokens.push({ lit: next });
          }
        } else if (ch === '{') {
          if (tokens.length > 0) tokens[tokens.length - 1].lit = null;
          tokens.push({ lit: null });
          inBrace = true;
        } else if ('[](){}*+?|.^$'.includes(ch)) {
          if ((ch === '?' || ch === '*' || ch === '+') && tokens.length > 0) {
            tokens[tokens.length - 1].lit = null;
          }
          tokens.push({ lit: null });
        } else {
          tokens.push({ lit: ch });
        }
      }
      let out = '';
      for (let i = tokens.length - 1; i >= 0; i--) {
        if (tokens[i].lit === null) break;
        out = tokens[i].lit + out;
      }
      return out.length >= 1 ? out : null;
    }

    function extractLiteralContains(regexStr, flags, excludeSuffix) {
      if ((flags && /[^isg]/.test(flags)) || hasTopLevelPipe(regexStr)) return null;
      const icase = Boolean(flags && flags.includes('i'));
      const excl = excludeSuffix ? (icase ? excludeSuffix.toLowerCase() : excludeSuffix) : '';
      let depth = 0;
      let inClass = false;
      let inBrace = false;
      let cur = '';
      let best = '';
      const flush = () => {
        if (cur.length >= 4 && cur.length > best.length) {
          const cmp = icase ? cur.toLowerCase() : cur;
          if (!excl || !excl.includes(cmp)) {
            best = cur;
          }
        }
        cur = '';
      };
      for (let i = 0; i < regexStr.length; i++) {
        const ch = regexStr[i];
        if (ch === '\\') {
          if (i + 1 >= regexStr.length) break;
          const next = regexStr[++i];
          if (next === 'x' || next === 'u' || next === 'c' || next === 'p' || next === 'P') {
            return null;
          }
          if (depth === 0 && !inClass && !inBrace && !/[A-Za-z0-9]/.test(next)) {
            const after = regexStr[i + 1] || '';
            if (after === '?' || after === '*' || after === '{') {
              flush();
            } else {
              cur += next;
            }
          } else {
            flush();
          }
          continue;
        }
        if (inClass) {
          if (ch === ']') inClass = false;
          continue;
        }
        if (inBrace) {
          if (ch === '}') inBrace = false;
          continue;
        }
        if (ch === '[') { flush(); inClass = true; continue; }
        if (ch === '(') { flush(); depth++; continue; }
        if (ch === ')') { flush(); if (depth > 0) depth--; continue; }
        if (depth > 0) continue;
        if (ch === '{') { flush(); inBrace = true; continue; }
        if ('}*+?|.^$'.includes(ch)) {
          flush();
          continue;
        }
        const after = regexStr[i + 1] || '';
        if (after === '?' || after === '*' || after === '{') {
          flush();
          continue;
        }
        cur += ch;
      }
      flush();
      return best.length >= 4 ? best : null;
    }

    function extractBucket(regexStr, literalPrefix) {
      if (literalPrefix && literalPrefix.length > 0) {
        const ch = literalPrefix[0];
        if (CJK_CHAR_RE.test(ch)) return { kind: 'cjk-only' };
        if (ch >= '0' && ch <= '9') return { kind: 'digit' };
        return { kind: 'char', ch: ch.toLowerCase() };
      }
      if (!regexStr || regexStr[0] !== '^') return { kind: 'fallback' };
      if (hasTopLevelPipe(regexStr)) return { kind: 'fallback' };
      const next = regexStr[1];
      if (!next) return { kind: 'fallback' };
      if (CJK_CHAR_RE.test(next)) {
        const after = regexStr[2] || '';
        if (after !== '?' && after !== '*' && after !== '{') {
          return { kind: 'cjk-only' };
        }
        return { kind: 'fallback' };
      }
      if (next === '\\' && regexStr.length >= 3 && !/[A-Za-z0-9]/.test(regexStr[2])) {
        const after = regexStr[3] || '';
        if (after !== '?' && after !== '*' && after !== '|' && after !== '{') {
          return { kind: 'char', ch: regexStr[2] };
        }
      }
      if (/^[A-Za-z]$/.test(next)) {
        const after = regexStr[2] || '';
        if (after !== '?' && after !== '*' && after !== '|' && after !== '{') {
          return { kind: 'char', ch: next.toLowerCase() };
        }
      }
      if (!'[](){}*+?|.^$\\'.includes(next) && !(next >= '0' && next <= '9')) {
        const after = regexStr[2] || '';
        if (after !== '?' && after !== '*' && after !== '|' && after !== '{') {
          return { kind: 'char', ch: next };
        }
      }
      if (regexStr.startsWith('^(')) {
        if (!regexStr.startsWith('^(\\d')) return { kind: 'fallback' };
        const afterDigit = regexStr.slice(4);
        if (afterDigit[0] === '?' || afterDigit[0] === '*' || afterDigit.startsWith('{0')) {
          return { kind: 'fallback' };
        }
        let depth = 1;
        let inClass = false;
        let closeIdx = -1;
        for (let i = 2; i < regexStr.length; i++) {
          const ch = regexStr[i];
          if (ch === '\\') { i++; continue; }
          if (inClass) {
            if (ch === ']') inClass = false;
            continue;
          }
          if (ch === '[') { inClass = true; continue; }
          if (ch === '(') { depth++; continue; }
          if (ch === ')') {
            depth--;
            if (depth === 0) { closeIdx = i; break; }
            continue;
          }
          if (depth === 1 && ch === '|') {
            return { kind: 'fallback' };
          }
        }
        if (closeIdx === -1) return { kind: 'fallback' };
        const afterGroup = regexStr.slice(closeIdx + 1);
        if (afterGroup[0] === '?' || afterGroup[0] === '*' || afterGroup.startsWith('{0')) {
          return { kind: 'fallback' };
        }
        return { kind: 'digit' };
      }
      if (regexStr.startsWith('^\\d')) {
        const afterDigit = regexStr.slice(3);
        if (afterDigit[0] !== '?' && afterDigit[0] !== '*' && !afterDigit.startsWith('{0')) {
          return { kind: 'digit' };
        }
      }
      return { kind: 'fallback' };
    }

    if (dict && Array.isArray(dict.patterns)) {
      for (let i = 0; i < dict.patterns.length; i++) {
        const p = dict.patterns[i];
        if (!p || !p.regex || typeof p.replace !== 'string') continue;
        try {
          const literalPrefix = tryExtractLiteralPrefix(p.regex, p.flags || '', p.replace);
          let compiled;
          if (literalPrefix !== null) {
            compiled = {
              idx: i,
              prefix: literalPrefix,
              rep: p.replace,
              allowMixedCJK: Boolean(p.allowMixedCJK),
              fullMatch: true
            };
          } else {
            const fl = p.flags || '';
            const icase = fl.includes('i');
            const suffix = extractLiteralSuffix(p.regex, fl);
            const contains = extractLiteralContains(p.regex, fl, suffix);
            compiled = {
              idx: i,
              re: new RegExp(p.regex, fl),
              rep: p.replace,
              allowMixedCJK: Boolean(p.allowMixedCJK),
              fullMatch: p.regex.startsWith('^') && p.regex.endsWith('$'),
              icase,
              suffix: suffix !== null ? (icase ? suffix.toLowerCase() : suffix) : undefined,
              contains: contains !== null ? (icase ? contains.toLowerCase() : contains) : undefined
            };
          }
          patterns.push(compiled);
          if (compiled.allowMixedCJK) {
            mixedCjkPatterns.push(compiled);
          }
          const b = extractBucket(p.regex, literalPrefix);
          if (b.kind === 'cjk-only') {
            // Only matches strings with CJK; already in mixedCjkPatterns if allowMixedCJK.
          } else if (b.kind === 'char') {
            let list = patternsByChar.get(b.ch);
            if (!list) {
              list = [];
              patternsByChar.set(b.ch, list);
            }
            list.push(compiled);
          } else if (b.kind === 'digit') {
            digitPatterns.push(compiled);
          } else {
            fallbackPatterns.push(compiled);
          }
        } catch (_) {}
      }
    }

    const mergedByChar = new Map();
    for (const [ch, list] of patternsByChar.entries()) {
      mergedByChar.set(ch, list.concat(fallbackPatterns).sort((a, b) => a.idx - b.idx));
    }
    const mergedDigits = digitPatterns.concat(fallbackPatterns).sort((a, b) => a.idx - b.idx);

    function getCandidatePatterns(norm, hasCJK) {
      if (hasCJK) return mixedCjkPatterns;
      const code = norm.charCodeAt(0);
      if (code >= 65 && code <= 90) {
        return mergedByChar.get(String.fromCharCode(code + 32)) || fallbackPatterns;
      }
      if (code >= 48 && code <= 57) {
        return mergedDigits;
      }
      return mergedByChar.get(norm[0]) || fallbackPatterns;
    }

    const MAX_LEN = 640;
    const MAX_LONG_LEN = 4000;

    function lookupTable(normKey, useAttrMap) {
      if (useAttrMap) {
        const attrHit = attrOnlyMap.get(normKey);
        if (attrHit !== undefined) return attrHit;
      }
      return exactMap.get(normKey);
    }

    function translateLine(trimmed, useAttrMap, allowAutoCache) {
      const norm = normalizeKey(trimmed);
      const hasCJK = CJK_CHAR_RE.test(norm);

      let hit;
      if (!hasCJK) {
        hit = lookupTable(norm, useAttrMap);
        if (hit === undefined && allowAutoCache) {
          hit = autoCache.get(norm);
        }
        if (hit === undefined && norm.includes('\n')) {
          const collapsed = norm.replace(/\s+/g, ' ');
          hit = lookupTable(collapsed, useAttrMap) || (allowAutoCache ? autoCache.get(collapsed) : undefined);
        }
      }
      if (hit === undefined && patterns.length > 0) {
        const candidates = getCandidatePatterns(norm, hasCJK);
        let current = norm;
        let currentLower = null;
        let changed = false;
        for (let i = 0; i < candidates.length; i++) {
          const p = candidates[i];
          if (p.prefix !== undefined) {
            if (current.startsWith(p.prefix) && !current.includes('\n')) {
              current = p.rep;
              changed = true;
              break;
            }
          } else {
            if (p.suffix !== undefined || p.contains !== undefined) {
              const hay = p.icase ? (currentLower === null ? (currentLower = current.toLowerCase()) : currentLower) : current;
              if (p.suffix !== undefined && !hay.endsWith(p.suffix)) continue;
              if (p.contains !== undefined && !hay.includes(p.contains)) continue;
            }
            if (p.re.global) p.re.lastIndex = 0;
            if (p.re.test(current)) {
              if (p.re.global) p.re.lastIndex = 0;
              const replaced = current.replace(p.re, p.rep);
              if (replaced !== current) {
                current = replaced;
                currentLower = null;
                changed = true;
                if (p.fullMatch) {
                  break;
                }
              }
            }
          }
        }
        if (changed) hit = current;
      }
      return hit;
    }

    // Texts longer than MAX_LEN only try literal-prefix rules (e.g. long plugin descriptions).
    const prefixByChar = new Map();
    for (let i = 0; i < patterns.length; i++) {
      const p = patterns[i];
      if (p.prefix === undefined || p.prefix.length === 0) continue;
      const ch = p.prefix[0].toLowerCase();
      let list = prefixByChar.get(ch);
      if (!list) {
        list = [];
        prefixByChar.set(ch, list);
      }
      list.push(p);
    }

    function translateLongPrefix(raw) {
      if (raw.length > MAX_LONG_LEN || prefixByChar.size === 0) return null;
      const trimmed = raw.trim();
      if (!trimmed || trimmed.includes('\n')) return null;
      const norm = normalizeKey(trimmed);
      if (!norm) return null;
      const bucket = prefixByChar.get(norm[0].toLowerCase());
      if (!bucket) return null;
      const hasCJK = CJK_CHAR_RE.test(norm);
      for (let i = 0; i < bucket.length; i++) {
        const p = bucket[i];
        if (hasCJK && !p.allowMixedCJK) continue;
        if (norm.startsWith(p.prefix)) {
          const startIdx = raw.indexOf(trimmed);
          return raw.slice(0, startIdx) + p.rep + raw.slice(startIdx + trimmed.length);
        }
      }
      return null;
    }

    function translateString(raw, useAttrMap, allowAutoCache) {
      if (typeof raw !== 'string' || raw.length === 0) return null;
      if (!ASCII_LETTER_RE.test(raw)) return null;
      if (raw.length > MAX_LEN) return translateLongPrefix(raw);

      const trimmed = raw.trim();
      if (!trimmed) return null;

      let hit = translateLine(trimmed, useAttrMap, allowAutoCache);

      if (hit === undefined && trimmed.includes('\n')) {
        const lines = trimmed.split('\n');
        let anyChanged = false;
        const out = lines.map((line) => {
          const lt = line.trim();
          if (!lt || !ASCII_LETTER_RE.test(lt)) return line;
          const lh = translateLine(lt, useAttrMap, allowAutoCache);
          if (lh !== undefined && lh !== lt) {
            anyChanged = true;
            return lh;
          }
          return line;
        });
        if (anyChanged) hit = out.join('\n');
      }

      if (hit === undefined) return null;

      const startIdx = raw.indexOf(trimmed);
      const prefix = startIdx > 0 ? raw.slice(0, startIdx) : '';
      const suffix = startIdx + trimmed.length < raw.length ? raw.slice(startIdx + trimmed.length) : '';
      return prefix + hit + suffix;
    }

    return { translateString, exactMap, attrOnlyMap, autoCache, patterns, fallbackPatterns };
  }

  // Export for Node.js unit testing.
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { createTranslator, normalizeKey };
    return;
  }

  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__AGL_I18N_INSTALLED__) return;

  const init = typeof __AGL_I18N_INIT__ !== 'undefined' && __AGL_I18N_INIT__ ? __AGL_I18N_INIT__ : {};
  const allowFrame = Boolean(init.allowFrame);
  const isHttpsLocal = (location.protocol === 'https:' || location.protocol === 'http:') &&
    (location.hostname === '127.0.0.1' || location.hostname === 'localhost');
  const titleLooksLikeAG = /antigravity/i.test(document.title || '');
  if (!allowFrame && !isHttpsLocal && !titleLooksLikeAG) {
    return;
  }

  window.__AGL_I18N_INSTALLED__ = true;

  let rawDict = init.dict || {};
  let rawCache = init.cache || {};
  const debug = Boolean(init.debug);
  let i18nConfig = {
    enabled: init.config && init.config.enabled !== undefined ? Boolean(init.config.enabled) : true,
    autoTranslate: init.config && init.config.autoTranslate !== undefined ? Boolean(init.config.autoTranslate) : true
  };

  const skipSelector = Array.isArray(rawDict.skipSelectors) && rawDict.skipSelectors.length > 0
    ? rawDict.skipSelectors.join(',')
    : '[data-aglaunch-skip],[data-aglaunch-ui]';
  const TEXT_ANCESTOR_SKIP_TAGS = 'pre,code,textarea,script,style,noscript,svg,math';
  const textSkipSelector = skipSelector
    ? `${skipSelector},${TEXT_ANCESTOR_SKIP_TAGS}`
    : TEXT_ANCESTOR_SKIP_TAGS;

  if (typeof __AGL_I18N_INIT__ !== 'undefined') {
    try { __AGL_I18N_INIT__ = null; } catch (_) {}
  }

  // Lazy-compiled translator: zero compilation cost if user launches with i18n disabled.
  let translator = null;
  function ensureTranslator() {
    if (translator) return translator;
    translator = createTranslator(rawDict || {}, rawCache || {});
    rawDict = null;
    rawCache = null;
    return translator;
  }

  const SKIP_TAGS = new Set([
    'SCRIPT', 'STYLE', 'NOSCRIPT', 'CODE', 'PRE', 'TEXTAREA',
    'SVG', 'PATH', 'MATH', 'CANVAS', 'IFRAME', 'VIDEO', 'AUDIO'
  ]);
  const ATTR_SKIP_TAGS = new Set([
    'SCRIPT', 'STYLE', 'NOSCRIPT', 'SVG', 'PATH', 'MATH', 'CANVAS', 'IFRAME', 'VIDEO', 'AUDIO'
  ]);
  const ATTRS = ['placeholder', 'data-placeholder', 'title', 'aria-label'];
  const DIALOG_SELECTOR = '[role="dialog"], [aria-modal="true"], dialog';
  const MAX_AUTO_REQUESTED = 2000;
  const MAX_OBSERVED_TEXT_LEN = 4000;

  let lastProcessed = new WeakMap();
  let attrCache = new WeakMap();
  let originalTextMap = new WeakMap(); // TextNode -> original untranslated string
  let originalAttrMap = new WeakMap(); // Element -> { [attr]: originalVal }
  let trackedTextNodes = new WeakSet(); // TextNode -> already tracked in trackedTextRefs
  let trackedAttrNodes = new WeakSet(); // Element -> already tracked in trackedAttrRefs
  let mergedRunNodes = new WeakSet(); // TextNode -> currently part of a multi-node merged translation
  let dirtyMergedContainers = new WeakSet(); // Element -> had a mergedRunNodes child removed
  const hasWeakRef = typeof WeakRef === 'function';
  const trackedTextRefs = new Set(); // Set<WeakRef<Text>>
  const trackedAttrRefs = new Set(); // Set<WeakRef<Element>>
  let nextTextPruneAt = 1024;
  let nextAttrPruneAt = 512;
  const untranslatedSet = debug ? new Set() : null;

  function recordOriginalText(node, origVal) {
    originalTextMap.set(node, origVal);
    if (hasWeakRef && !trackedTextNodes.has(node)) {
      trackedTextNodes.add(node);
      trackedTextRefs.add(new WeakRef(node));
      if (trackedTextRefs.size >= nextTextPruneAt) {
        pruneWeakRefs(trackedTextRefs, trackedTextNodes);
        nextTextPruneAt = Math.max(1024, trackedTextRefs.size * 2);
      }
    }
  }

  function recordOriginalAttr(el, attr, origVal) {
    let rec = originalAttrMap.get(el);
    if (!rec) {
      rec = Object.create(null);
      originalAttrMap.set(el, rec);
    }
    if (hasWeakRef && !trackedAttrNodes.has(el)) {
      trackedAttrNodes.add(el);
      trackedAttrRefs.add(new WeakRef(el));
      if (trackedAttrRefs.size >= nextAttrPruneAt) {
        pruneWeakRefs(trackedAttrRefs, trackedAttrNodes);
        nextAttrPruneAt = Math.max(512, trackedAttrRefs.size * 2);
      }
    }
    rec[attr] = origVal;
  }

  function pruneWeakRefs(set, trackedSet) {
    for (const ref of set) {
      const target = ref.deref();
      if (!target || !target.isConnected) {
        if (target && trackedSet) trackedSet.delete(target);
        set.delete(ref);
      }
    }
  }

  function restoreOriginalDom() {
    if (hasWeakRef) {
      for (const ref of trackedTextRefs) {
        const node = ref.deref();
        if (!node || !node.isConnected) {
          trackedTextRefs.delete(ref);
          continue;
        }
        const orig = originalTextMap.get(node);
        if (orig !== undefined && node.nodeValue === lastProcessed.get(node)) {
          node.nodeValue = orig;
        }
      }
      for (const ref of trackedAttrRefs) {
        const el = ref.deref();
        if (!el || !el.isConnected) {
          trackedAttrRefs.delete(ref);
          continue;
        }
        const origAttrs = originalAttrMap.get(el);
        const seen = attrCache.get(el);
        if (origAttrs) {
          for (const attr of Object.keys(origAttrs)) {
            if (!seen || el.getAttribute(attr) === seen[attr]) {
              el.setAttribute(attr, origAttrs[attr]);
            }
          }
        }
      }
    }
    lastProcessed = new WeakMap();
    attrCache = new WeakMap();
    originalTextMap = new WeakMap();
    originalAttrMap = new WeakMap();
    trackedTextNodes = new WeakSet();
    trackedAttrNodes = new WeakSet();
    mergedRunNodes = new WeakSet();
    dirtyMergedContainers = new WeakSet();
    trackedTextRefs.clear();
    trackedAttrRefs.clear();
    nextTextPruneAt = 1024;
    nextAttrPruneAt = 512;
  }

  // --- On-demand auto-translation ONLY for Plugin Detail / Marketplace / MCP Store descriptions ---
  const AUTO_FAIL_COOLDOWN_MS = 90000;
  const pendingAutoTexts = new Set();
  const requestedAutoTexts = new Set();
  const failedAutoTexts = new Map();
  const autoNodeBindings = new Map();
  let nextAutoBindPruneAt = 32;
  let autoFlushTimer = null;

  function clearPendingAutoTexts() {
    for (const key of pendingAutoTexts) {
      requestedAutoTexts.delete(key);
      autoNodeBindings.delete(key);
    }
    pendingAutoTexts.clear();
    if (autoFlushTimer) {
      clearTimeout(autoFlushTimer);
      autoFlushTimer = null;
    }
  }

  function pruneDisconnectedBindings() {
    for (const [key, set] of autoNodeBindings.entries()) {
      for (const entry of set) {
        const node = hasWeakRef ? entry.deref() : entry;
        if (!node || !node.isConnected) set.delete(entry);
      }
      if (set.size === 0) autoNodeBindings.delete(key);
    }
    nextAutoBindPruneAt = Math.max(32, autoNodeBindings.size * 2);
  }

  let currentPassId = 1;
  let cachedPluginPagePass = 0;
  let cachedPluginPageVal = false;
  let cachedPluginPageRoute = '';
  let cachedPluginPageAt = 0;
  let cachedOpenDialogPass = 0;
  let cachedOpenDialogVal = false;
  const dialogKindCache = new WeakMap();

  function hasOpenDialogInPass() {
    if (cachedOpenDialogPass === currentPassId) return cachedOpenDialogVal;
    cachedOpenDialogPass = currentPassId;
    cachedOpenDialogVal = Boolean(document.querySelector(DIALOG_SELECTOR));
    return cachedOpenDialogVal;
  }

  function getHeadText(root, maxChars) {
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

  const nativeConsoleDebug = typeof console !== 'undefined' && typeof console.debug === 'function'
    ? console.debug.bind(console)
    : null;

  const MAX_AUTO_TEXT_LEN = 1200;

  function hasPluginDetailTabsText(text) {
    if (!text) return false;
    const hasOverview = text.includes('概览') || text.includes('Overview');
    if (!hasOverview) return false;
    return (
      text.includes('技能') || text.includes('Skills') ||
      text.includes('MCP') || text.includes('规则') || text.includes('Rules') ||
      text.includes('权限管理') || text.includes('示例提示词') ||
      text.includes('Example prompts') || text.includes('Suggested prompts')
    );
  }

  function hasPluginPageSignature(head) {
    if (!head) return false;
    if (hasPluginDetailTabsText(head)) return true;
    if (head.includes('Google 不控制第三方开发工具') || head.includes('Google does not control the availability')) return true;
    const hasPluginNav =
      head.includes('插件市场') || head.includes('自定义配置') || head.includes('应用内置') || head.includes('删除插件') ||
      head.includes('Marketplace') || head.includes('Customizations') || head.includes('Delete plugin');
    if (!hasPluginNav) return false;
    return (
      head.includes('概览') || head.includes('技能') || head.includes('命令') || head.includes('智能体') ||
      head.includes('权限管理') || head.includes('连接') || head.includes('示例提示词') || head.includes('MCP 服务') ||
      head.includes('Overview') || head.includes('Skills') || head.includes('Commands') || head.includes('Agents') ||
      head.includes('Connections') || head.includes('Example prompts') || head.includes('Suggested prompts') || head.includes('MCP Server')
    );
  }

  const PLUGIN_OVERVIEW_LABELS = new Set(['概览', 'Overview']);
  const PLUGIN_SECONDARY_TAB_LABELS = new Set([
    '技能 (Skills)', '技能', 'Skills', 'MCP', '规则 (Rules)', '规则', 'Rules', '权限管理', 'Permissions'
  ]);

  function hasPluginDetailTabButtons() {
    if (typeof document.querySelectorAll !== 'function') return false;
    let hasOverviewBtn = false;
    let hasSecondaryBtn = false;
    const btns = document.querySelectorAll('button, [role="tab"]');
    const limit = Math.min(btns.length, 200);
    for (let i = 0; i < limit; i++) {
      const t = (btns[i].textContent || '').trim();
      if (!t || t.length > 24) continue;
      if (!hasOverviewBtn && PLUGIN_OVERVIEW_LABELS.has(t)) hasOverviewBtn = true;
      else if (!hasSecondaryBtn && PLUGIN_SECONDARY_TAB_LABELS.has(t)) hasSecondaryBtn = true;
      if (hasOverviewBtn && hasSecondaryBtn) return true;
    }
    return false;
  }

  function isOnPluginPageCached() {
    const route = location.pathname + location.hash;
    if (cachedPluginPagePass === currentPassId && cachedPluginPageRoute === route) {
      return cachedPluginPageVal;
    }
    const now = Date.now();
    // Only cache positive (true) detections across passes; never stale-cache false
    // so SPA navigation into Marketplace / Customizations detects immediately on the next pass.
    if (cachedPluginPageVal && cachedPluginPageRoute === route && now - cachedPluginPageAt < 400) {
      cachedPluginPagePass = currentPassId;
      return true;
    }
    cachedPluginPagePass = currentPassId;
    cachedPluginPageRoute = route;
    cachedPluginPageAt = now;
    if (/\/(customizations|marketplace|plugins)/i.test(route)) {
      cachedPluginPageVal = true;
      return true;
    }
    try {
      if (typeof document.querySelectorAll === 'function') {
        const tablists = document.querySelectorAll('[role="tablist"]');
        for (let i = 0; i < tablists.length && i < 6; i++) {
          if (hasPluginDetailTabsText(tablists[i].textContent || '')) {
            cachedPluginPageVal = true;
            return true;
          }
        }
        if (hasPluginDetailTabButtons()) {
          cachedPluginPageVal = true;
          return true;
        }
        const mains = document.querySelectorAll('main');
        for (let i = 0; i < mains.length && i < 4; i++) {
          if (hasPluginPageSignature(getHeadText(mains[i], 2400))) {
            cachedPluginPageVal = true;
            return true;
          }
        }
      }
    } catch (_) {}
    if (document.body && hasPluginPageSignature(getHeadText(document.body, 3000))) {
      cachedPluginPageVal = true;
      return true;
    }
    cachedPluginPageVal = false;
    return false;
  }

  function getDialogKind(dialog) {
    if (!dialog) return 'none';
    const cached = dialogKindCache.get(dialog);
    if (cached && cached.pass === currentPassId) return cached.kind;

    const head = getHeadText(dialog, 1200);
    let kind = 'other';
    if (head.includes('添加 MCP 服务') || head.includes('Add MCP Server') ||
        head.includes('搜索 MCP 服务') || head.includes('Search MCP servers')) {
      kind = 'mcp-store';
    } else if (
      (head.includes('设置') || head.includes('Settings')) &&
      (head.includes('外观') || head.includes('Appearance') || head.includes('快捷键') || head.includes('Shortcuts') || head.includes('应用程序') || head.includes('Application') || head.includes('常规') || head.includes('General'))
    ) {
      kind = 'settings';
    } else if (hasPluginDetailTabsText(head)) {
      kind = 'plugin-detail';
    } else if (/SKILL\.md|skills\/|agents\/|commands\/|rules\/|plugins\//i.test(head)) {
      kind = 'plugin-item-modal';
    } else if (hasPluginPageSignature(head)) {
      kind = 'plugin-detail';
    } else {
      const heading = dialog.querySelector('h1, h2, h3, [role="heading"]');
      if (heading && /^\/[a-z0-9_:-]+/i.test((heading.textContent || '').trim())) {
        kind = 'plugin-item-modal';
      } else if (isOnPluginPageCached() && dialog.querySelector('.markdown, [class*="markdown" i], [class*="prose" i]')) {
        kind = 'plugin-item-modal';
      }
    }

    dialogKindCache.set(dialog, { pass: currentPassId, kind });
    return kind;
  }

  function isInsidePluginItemModal(el) {
    if (!el || el.nodeType !== 1) return false;
    if (!hasOpenDialogInPass()) return false;
    const dialog = el.closest(DIALOG_SELECTOR);
    if (!dialog) return false;
    return getDialogKind(dialog) === 'plugin-item-modal';
  }

  function isInPluginPageContext(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.closest('[data-message-id], .chat-message')) return false;
    if (hasOpenDialogInPass()) {
      const dialog = el.closest(DIALOG_SELECTOR);
      if (dialog) {
        const kind = getDialogKind(dialog);
        return kind === 'mcp-store' || kind === 'plugin-detail';
      }
    }
    if (!isOnPluginPageCached()) return false;
    return true;
  }

  function isPluginTitleElement(el, text) {
    if (!el || el.nodeType !== 1) return false;
    if (el.closest('h1, h2, h3, h4, h5, h6, [role="heading"], nav')) return true;
    const inHeaderOrTitleClass = Boolean(
      el.closest('header, [class*="title" i], [class*="name" i], [class*="heading" i], [class*="brand" i]')
    );
    if (!inHeaderOrTitleClass) return false;
    // Allow full sentences/prompts/descriptions inside header or wrapper containers whose class contains "title"/"name".
    if (text && text.length >= 24) {
      const words = text.split(/\s+/).filter(Boolean);
      if (words.length >= 5) return false;
    }
    return true;
  }

  function isInlineCodeProse(el) {
    if (!el || el.nodeType !== 1) return false;
    const block = el.closest('p, li');
    return Boolean(block && block.querySelector && block.querySelector('code'));
  }

  const AUTO_SKIP_PREFIX_RE = /^(https?:\/\/|\/[a-z0-9_-]+|[A-Za-z]:\\|~\/|--?[a-z0-9-]+|v?\d+\.\d+)/i;

  function looksLikeAutoTranslatableText(text) {
    if (!text || text.length < 6 || text.length > MAX_AUTO_TEXT_LEN) return false;
    if (CJK_CHAR_RE.test(text)) return false;
    if (AUTO_SKIP_PREFIX_RE.test(text)) return false;
    if (!/\s/.test(text)) return false;
    const letters = (text.match(/[A-Za-z]/g) || []).length;
    return letters >= 5 && letters / text.length >= 0.4;
  }

  function looksLikePluginDescription(text, el) {
    if (!text || text.length < 6 || text.length > MAX_AUTO_TEXT_LEN) return false;
    if (CJK_CHAR_RE.test(text)) return false;
    if (AUTO_SKIP_PREFIX_RE.test(text)) return false;
    const words = text.split(/\s+/).filter(Boolean);
    if (words.length < 2) return false;
    const letters = (text.match(/[A-Za-z]/g) || []).length;
    if (letters < 5 || letters / text.length < 0.4) return false;

    if (isInlineCodeProse(el)) {
      return true;
    }

    if (text.length < 12) return false;
    const endsWithPunct = /[.!?:。！？：]$/.test(text);
    if (words.length < 3 || (words.length < 4 && !endsWithPunct)) return false;
    if (!endsWithPunct && words.length <= 6 && text.length < 60) {
      let capCount = 0;
      for (let i = 0; i < words.length; i++) {
        if (/^[A-Z(]/.test(words[i])) capCount++;
      }
      if (capCount / words.length >= 0.65) return false;
    }
    return letters >= 8 && letters / text.length >= 0.45;
  }

  function flushAutoBatch() {
    autoFlushTimer = null;
    if (!i18nConfig.enabled || !i18nConfig.autoTranslate || pendingAutoTexts.size === 0) {
      clearPendingAutoTexts();
      return;
    }
    const batch = Array.from(pendingAutoTexts).slice(0, 30);
    for (const item of batch) pendingAutoTexts.delete(item);
    const payload = '__AGL_MSG__' + JSON.stringify({ type: 'i18n:translate-batch', texts: batch });
    if (nativeConsoleDebug) {
      nativeConsoleDebug(payload);
    } else if (typeof console !== 'undefined' && typeof console.debug === 'function') {
      console.debug(payload);
    }
    if (pendingAutoTexts.size > 0) {
      autoFlushTimer = setTimeout(flushAutoBatch, 250);
    }
  }

  function applySingleNode(node, raw, trimmed, hit) {
    if (!node || !node.isConnected) return;
    recordOriginalText(node, raw);
    const startIdx = raw.indexOf(trimmed);
    const prefix = startIdx > 0 ? raw.slice(0, startIdx) : '';
    const suffix = startIdx + trimmed.length < raw.length ? raw.slice(startIdx + trimmed.length) : '';
    const out = prefix + hit + suffix;
    lastProcessed.set(node, out);
    node.nodeValue = out;
  }

  function scheduleAutoTranslate(node, rawText) {
    if (!i18nConfig.enabled || !i18nConfig.autoTranslate) return;
    const tx = ensureTranslator();
    const trimmed = rawText.trim();
    const norm = normalizeKey(trimmed);

    let hit = tx.autoCache.get(norm);
    if (hit === undefined && norm.includes('\n')) {
      hit = tx.autoCache.get(norm.replace(/\s+/g, ' '));
    }
    if (hit !== undefined) {
      applySingleNode(node, rawText, trimmed, hit);
      return;
    }

    const failedAt = failedAutoTexts.get(norm);
    if (failedAt !== undefined) {
      if (Date.now() - failedAt < AUTO_FAIL_COOLDOWN_MS) return;
      failedAutoTexts.delete(norm);
    }

    let set = autoNodeBindings.get(norm);
    if (!set) {
      set = new Set();
      autoNodeBindings.set(norm, set);
    }
    set.add(hasWeakRef ? new WeakRef(node) : node);
    if (autoNodeBindings.size >= nextAutoBindPruneAt) {
      pruneDisconnectedBindings();
    }

    if (requestedAutoTexts.has(norm)) return;
    if (requestedAutoTexts.size >= MAX_AUTO_REQUESTED) {
      const first = requestedAutoTexts.values().next().value;
      if (first !== undefined) {
        requestedAutoTexts.delete(first);
        pendingAutoTexts.delete(first);
        autoNodeBindings.delete(first);
      }
    }
    requestedAutoTexts.add(norm);
    pendingAutoTexts.add(norm);

    if (!autoFlushTimer) {
      autoFlushTimer = setTimeout(flushAutoBatch, 150);
    }
  }

  let skipCachePass = 0;
  const skipAncestorCache = new WeakMap(); // Element -> { pass, val }

  function hasSkipAncestor(el) {
    const cached = skipAncestorCache.get(el);
    if (cached && cached.pass === skipCachePass) return cached.val;
    let val = false;
    try {
      val = Boolean(el.closest(textSkipSelector));
    } catch (_) {
      try { val = Boolean(el.closest(TEXT_ANCESTOR_SKIP_TAGS)); } catch (__) {}
    }
    if (cached) {
      cached.pass = skipCachePass;
      cached.val = val;
    } else {
      skipAncestorCache.set(el, { pass: skipCachePass, val });
    }
    return val;
  }

  function shouldSkipTextContainer(el) {
    if (!el || el.nodeType !== 1) return false;
    if (SKIP_TAGS.has(el.tagName)) return true;
    if (el.isContentEditable) return true;
    if (isInsidePluginItemModal(el)) return true;
    return hasSkipAncestor(el);
  }

  function shouldSkipSelfInWalk(el) {
    if (!el || el.nodeType !== 1) return false;
    if (SKIP_TAGS.has(el.tagName)) return true;
    if (el.isContentEditable) return true;
    try {
      if (skipSelector && el.matches(skipSelector)) return true;
      if (el.matches(DIALOG_SELECTOR) && getDialogKind(el) === 'plugin-item-modal') return true;
    } catch (_) {}
    return false;
  }

  function processTextNode(node, skipChecked, recheckAuto) {
    if (!i18nConfig.enabled || !node || node.nodeType !== 3) return;
    const val = node.nodeValue;
    if (!val) return;
    const alreadyProcessed = lastProcessed.get(node) === val;
    if (alreadyProcessed && !(recheckAuto && i18nConfig.autoTranslate && !originalTextMap.has(node))) return;
    // The host replaced our translation with new text: the old original no longer applies.
    if (!alreadyProcessed) {
      originalTextMap.delete(node);
      mergedRunNodes.delete(node);
    }
    if (!ASCII_LETTER_RE.test(val)) {
      lastProcessed.set(node, val);
      return;
    }
    const parent = node.parentElement;
    if (!skipChecked && parent && shouldSkipTextContainer(parent)) {
      lastProcessed.set(node, val);
      return;
    }

    if (!alreadyProcessed) {
      const tx = ensureTranslator();
      const translated = tx.translateString(val, false, false);
      if (translated !== null && translated !== val) {
        recordOriginalText(node, val);
        lastProcessed.set(node, translated);
        node.nodeValue = translated;
        return;
      }
    }

    const trimmed = val.trim();
    if (
      i18nConfig.autoTranslate &&
      parent &&
      trimmed.length >= 6 &&
      trimmed.length <= MAX_AUTO_TEXT_LEN &&
      looksLikeAutoTranslatableText(trimmed) &&
      isInPluginPageContext(parent) &&
      !isPluginTitleElement(parent, trimmed) &&
      looksLikePluginDescription(trimmed, parent)
    ) {
      lastProcessed.set(node, val);
      scheduleAutoTranslate(node, val);
      return;
    }

    lastProcessed.set(node, val);
    if (untranslatedSet && untranslatedSet.size < 5000 && trimmed.length >= 2 && trimmed.length <= 160 && ASCII_LETTER_RE.test(trimmed)) {
      untranslatedSet.add(trimmed);
    }
  }

  function processOneAttribute(el, tx, attr, seen) {
    const val = el.getAttribute(attr);
    if (!val || !ASCII_LETTER_RE.test(val)) return seen;
    if (seen && seen[attr] === val) return seen;
    const translated = tx.translateString(val, true, false);
    if (!seen) {
      seen = Object.create(null);
      attrCache.set(el, seen);
    }
    if (translated !== null && translated !== val) {
      recordOriginalAttr(el, attr, val);
      seen[attr] = translated;
      el.setAttribute(attr, translated);
    } else {
      seen[attr] = val;
      const origAttrs = originalAttrMap.get(el);
      if (origAttrs) delete origAttrs[attr];
    }
    return seen;
  }

  function processAttributes(el, skipChecked, onlyAttr) {
    if (!i18nConfig.enabled || !el || el.nodeType !== 1) return;
    if (ATTR_SKIP_TAGS.has(el.tagName) || !el.hasAttributes()) return;
    if (!skipChecked && skipSelector) {
      try {
        if (el.closest(skipSelector)) return;
      } catch (_) {}
    }
    const tx = ensureTranslator();
    let seen = attrCache.get(el);
    if (onlyAttr) {
      processOneAttribute(el, tx, onlyAttr, seen);
      return;
    }
    for (let i = 0; i < ATTRS.length; i++) {
      seen = processOneAttribute(el, tx, ATTRS[i], seen);
    }
  }

  function tryTranslateConsecutiveTextRuns(el, skipChecked) {
    if (!i18nConfig.enabled || !el || el.nodeType !== 1) return false;
    const childLen = el.childNodes.length;
    if (childLen === 0 || childLen > 24) return false;
    const forceRecheck = dirtyMergedContainers.has(el);
    if (childLen === 1) {
      const only = el.childNodes[0];
      if (!only || only.nodeType !== 3 || !mergedRunNodes.has(only)) {
        if (forceRecheck) dirtyMergedContainers.delete(el);
        return false;
      }
    }
    if (!skipChecked && shouldSkipTextContainer(el)) {
      if (forceRecheck) dirtyMergedContainers.delete(el);
      return false;
    }

    const tx = ensureTranslator();
    let anyTranslated = false;
    let i = 0;
    const nodes = el.childNodes;
    while (i < nodes.length) {
      if (nodes[i].nodeType !== 3) {
        i++;
        continue;
      }
      const runStart = i;
      let combined = '';
      let anyChanged = false;
      let hadPrevMerged = false;
      let nonEmptyOrigCount = 0;
      const logicalOrigs = [];
      while (i < nodes.length && nodes[i].nodeType === 3) {
        const n = nodes[i];
        const cur = n.nodeValue || '';
        const unchanged = lastProcessed.has(n) && cur === lastProcessed.get(n);
        if (!unchanged) anyChanged = true;
        if (mergedRunNodes.has(n)) hadPrevMerged = true;
        const hasPrev = unchanged && originalTextMap.has(n);
        const orig = hasPrev ? originalTextMap.get(n) : cur;
        if (orig.length > 0) nonEmptyOrigCount++;
        logicalOrigs.push(orig);
        combined += orig;
        i++;
      }
      if (i - runStart <= 1) {
        if (hadPrevMerged) {
          const n = nodes[runStart];
          const orig = logicalOrigs[0];
          mergedRunNodes.delete(n);
          originalTextMap.delete(n);
          lastProcessed.delete(n);
          if (n.nodeValue !== orig) n.nodeValue = orig;
          processTextNode(n, true);
        }
        continue;
      }
      if (!anyChanged && !(hadPrevMerged && forceRecheck)) continue;

      const translated = nonEmptyOrigCount > 1 ? tx.translateString(combined, false, false) : null;
      if (translated !== null && translated !== combined) {
        for (let k = runStart; k < i; k++) {
          recordOriginalText(nodes[k], logicalOrigs[k - runStart]);
          mergedRunNodes.add(nodes[k]);
        }
        lastProcessed.set(nodes[runStart], translated);
        nodes[runStart].nodeValue = translated;
        for (let k = runStart + 1; k < i; k++) {
          lastProcessed.set(nodes[k], '');
          nodes[k].nodeValue = '';
        }
        anyTranslated = true;
      } else if (hadPrevMerged) {
        // Merged translation no longer applies: restore only previously merged nodes,
        // preserving any sibling that was translated individually.
        const runNodes = [];
        for (let k = runStart; k < i; k++) {
          const n = nodes[k];
          if (!mergedRunNodes.has(n)) continue;
          const orig = logicalOrigs[k - runStart];
          mergedRunNodes.delete(n);
          originalTextMap.delete(n);
          lastProcessed.delete(n);
          if (n.nodeValue !== orig) n.nodeValue = orig;
          runNodes.push(n);
        }
        for (let k = 0; k < runNodes.length; k++) {
          processTextNode(runNodes[k], true);
        }
      }
    }
    if (forceRecheck) dirtyMergedContainers.delete(el);
    return anyTranslated;
  }

  function walkAndTranslate(root, recheckAuto) {
    if (!i18nConfig.enabled || !root) return;
    if (root.nodeType === 3) {
      const parent = root.parentElement;
      if (parent) {
        if (shouldSkipTextContainer(parent)) {
          lastProcessed.set(root, root.nodeValue || '');
          return;
        }
        tryTranslateConsecutiveTextRuns(parent, true);
      }
      processTextNode(root, true, recheckAuto);
      return;
    }
    if (root.nodeType !== 1 && root.nodeType !== 11 && root.nodeType !== 9) return;
    if (root.nodeType === 1) {
      if (shouldSkipTextContainer(root)) {
        // Still translate attributes (e.g. placeholder/aria-label/title) on <textarea> and contenteditable inputs
        // while keeping user-entered text content inside them completely untouched.
        if (root.tagName === 'TEXTAREA' || root.isContentEditable) {
          processAttributes(root, false);
        }
        return;
      }
      processAttributes(root, true);
      tryTranslateConsecutiveTextRuns(root, true);
    }

    const walker = document.createTreeWalker(
      root,
      NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
      {
        acceptNode(n) {
          if (n.nodeType === 1) {
            if (shouldSkipSelfInWalk(n)) {
              if (n.tagName === 'TEXTAREA' || n.isContentEditable) {
                processAttributes(n, false);
              }
              return NodeFilter.FILTER_REJECT;
            }
            processAttributes(n, true);
            tryTranslateConsecutiveTextRuns(n, true);
          }
          return NodeFilter.FILTER_ACCEPT;
        }
      }
    );

    let curr;
    while ((curr = walker.nextNode())) {
      if (curr.nodeType === 3) {
        processTextNode(curr, true, recheckAuto);
      }
    }
  }

  const pendingNodes = new Set();
  let rafScheduled = false;
  let rafId = 0;

  function hasAncestorInSet(node, set) {
    let p = node.parentNode;
    while (p) {
      if (set.has(p)) return true;
      p = p.parentNode;
    }
    return false;
  }

  function flushPending() {
    rafScheduled = false;
    rafId = 0;
    if (!i18nConfig.enabled) {
      pendingNodes.clear();
      return;
    }
    currentPassId++;
    skipCachePass++;
    if (pendingNodes.size === 0) return;
    const snapshot = new Set(pendingNodes);
    pendingNodes.clear();
    const dedup = snapshot.size > 1;
    for (const node of snapshot) {
      if (!node || !node.isConnected) continue;
      if (dedup && hasAncestorInSet(node, snapshot)) continue;
      walkAndTranslate(node);
    }
  }

  function getObserveRoot() {
    return document.body || document.documentElement;
  }

  function enqueue(node) {
    const root = getObserveRoot();
    if (!i18nConfig.enabled || !node || (root && pendingNodes.has(root))) return;
    pendingNodes.add(node);
    if (!rafScheduled) {
      rafScheduled = true;
      rafId = requestAnimationFrame(flushPending);
    }
  }

  function isHotSkipTarget(node) {
    const el = node && (node.nodeType === 1 ? node : node.parentElement);
    if (!el) return false;
    if (SKIP_TAGS.has(el.tagName)) return true;
    if (el.isContentEditable) return true;
    return hasSkipAncestor(el);
  }

  function isHotAttrSkipTarget(el) {
    if (!el || el.nodeType !== 1) return true;
    if (ATTR_SKIP_TAGS.has(el.tagName)) return true;
    if (skipSelector) {
      try {
        if (el.closest(skipSelector)) return true;
      } catch (_) {}
    }
    return false;
  }

  let observing = false;
  const observer = new MutationObserver((mutations) => {
    if (!i18nConfig.enabled) return;
    if (mutations.length > 0) skipCachePass++;
    for (let i = 0; i < mutations.length; i++) {
      const m = mutations[i];
      if (m.type === 'characterData') {
        const t = m.target;
        const val = t && t.nodeValue;
        const isMerged = Boolean(t && mergedRunNodes.has(t));
        if (val == null || val.length > MAX_OBSERVED_TEXT_LEN || lastProcessed.get(t) === val) continue;
        if (!val && !isMerged) continue;
        if (!isMerged && !ASCII_LETTER_RE.test(val)) {
          const prev = t.previousSibling;
          const next = t.nextSibling;
          if ((!prev || prev.nodeType !== 3) && (!next || next.nodeType !== 3)) continue;
        }
        if (!isHotSkipTarget(t)) enqueue(t);
      } else if (m.type === 'attributes') {
        const el = m.target;
        if (!el || el.nodeType !== 1) continue;
        const seen = attrCache.get(el);
        if (seen && m.attributeName && seen[m.attributeName] === el.getAttribute(m.attributeName)) continue;
        if (!isHotAttrSkipTarget(el)) {
          processAttributes(el, true, m.attributeName);
        }
      } else if (m.type === 'childList') {
        if (isHotSkipTarget(m.target)) continue;
        if (m.removedNodes && m.removedNodes.length > 0) {
          let removedMerged = false;
          for (let j = 0; j < m.removedNodes.length; j++) {
            const removed = m.removedNodes[j];
            if (removed && removed.nodeType === 3 && mergedRunNodes.has(removed)) {
              mergedRunNodes.delete(removed);
              removedMerged = true;
            }
          }
          if (removedMerged && m.target && m.target.nodeType === 1) {
            dirtyMergedContainers.add(m.target);
            enqueue(m.target);
          }
        }
        if (m.addedNodes.length === 0) continue;
        for (let j = 0; j < m.addedNodes.length; j++) {
          const added = m.addedNodes[j];
          const nt = added && added.nodeType;
          if (!nt) continue;
          if (nt !== 3 && m.target && m.target.nodeType === 1) {
            const prev = added.previousSibling;
            const next = added.nextSibling;
            if ((prev && prev.nodeType === 3 && mergedRunNodes.has(prev)) ||
                (next && next.nodeType === 3 && mergedRunNodes.has(next))) {
              dirtyMergedContainers.add(m.target);
              enqueue(m.target);
            }
          }
          if (nt !== 1 && nt !== 3) continue;
          if (nt === 1) {
            if (ATTR_SKIP_TAGS.has(added.tagName) || added.tagName === 'PRE' || added.tagName === 'CODE') continue;
          }
          if (nt === 3) {
            const val = added.nodeValue;
            if (!val || val.length > MAX_OBSERVED_TEXT_LEN || lastProcessed.get(added) === val) continue;
            if (!ASCII_LETTER_RE.test(val)) {
              const prev = added.previousSibling;
              const next = added.nextSibling;
              if ((!prev || prev.nodeType !== 3) && (!next || next.nodeType !== 3)) continue;
            }
          }
          enqueue(added);
        }
      }
    }
  });

  function startObserver() {
    const root = getObserveRoot();
    if (!root || !i18nConfig.enabled) return;
    ensureTranslator();
    currentPassId++;
    skipCachePass++;
    walkAndTranslate(root);
    if (!observing) {
      observer.observe(root, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: ATTRS
      });
      observing = true;
    }
  }

  function stopObserver(restoreDom) {
    if (observing) {
      observer.disconnect();
      observing = false;
    }
    if (rafId && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafId);
    }
    rafId = 0;
    rafScheduled = false;
    pendingNodes.clear();
    clearPendingAutoTexts();
    if (restoreDom) {
      restoreOriginalDom();
    }
  }

  const listeners = new Set();
  function emitConfigChange() {
    const snap = Object.assign({}, i18nConfig);
    for (const cb of listeners) {
      try { cb(snap); } catch (_) {}
    }
  }

  function applyConfig(nextCfg) {
    if (!nextCfg || typeof nextCfg !== 'object') return;
    const prevEnabled = i18nConfig.enabled;
    const prevAuto = i18nConfig.autoTranslate;
    if (nextCfg.enabled !== undefined) i18nConfig.enabled = Boolean(nextCfg.enabled);
    if (nextCfg.autoTranslate !== undefined) i18nConfig.autoTranslate = Boolean(nextCfg.autoTranslate);

    if (prevEnabled !== i18nConfig.enabled || prevAuto !== i18nConfig.autoTranslate) {
      cachedPluginPagePass = -1;
      cachedPluginPageAt = 0;
    }

    if (prevEnabled !== i18nConfig.enabled) {
      if (i18nConfig.enabled) {
        startObserver();
      } else {
        stopObserver(true);
      }
    } else if (!prevAuto && i18nConfig.autoTranslate && i18nConfig.enabled && getObserveRoot()) {
      // Re-scan current page so Marketplace/MCP descriptions translate immediately when re-enabled
      // without wiping lastProcessed (which preserves consecutive text runs and restoreOriginalDom).
      failedAutoTexts.clear();
      currentPassId++;
      skipCachePass++;
      walkAndTranslate(getObserveRoot(), true);
    } else if (prevAuto && !i18nConfig.autoTranslate) {
      clearPendingAutoTexts();
    }
    emitConfigChange();
  }

  function applyTranslations(resultMap, failedKeys) {
    if (!translator && !i18nConfig.enabled) return;
    const tx = ensureTranslator();
    const canApplyDom = i18nConfig.enabled && i18nConfig.autoTranslate;
    if (resultMap && typeof resultMap === 'object') {
      for (const [k, v] of Object.entries(resultMap)) {
        if (!k || !v) continue;
        const norm = normalizeKey(k);
        failedAutoTexts.delete(norm);
        requestedAutoTexts.delete(norm);
        tx.autoCache.set(norm, v);
        const nodes = autoNodeBindings.get(norm);
        if (nodes) {
          if (canApplyDom) {
            for (const entry of nodes) {
              const node = hasWeakRef ? entry.deref() : entry;
              if (!node || !node.isConnected) continue;
              const cur = node.nodeValue || '';
              const trimmed = cur.trim();
              if (normalizeKey(trimmed) === norm) {
                applySingleNode(node, cur, trimmed, v);
              }
            }
          }
          autoNodeBindings.delete(norm);
        }
      }
    }
    if (Array.isArray(failedKeys)) {
      const now = Date.now();
      for (let i = 0; i < failedKeys.length; i++) {
        const norm = normalizeKey(failedKeys[i]);
        if (!norm) continue;
        requestedAutoTexts.delete(norm);
        autoNodeBindings.delete(norm);
        if (failedAutoTexts.size >= MAX_AUTO_REQUESTED) {
          const first = failedAutoTexts.keys().next().value;
          if (first !== undefined) failedAutoTexts.delete(first);
        }
        failedAutoTexts.set(norm, now);
      }
    }
    if (autoNodeBindings.size >= nextAutoBindPruneAt) {
      pruneDisconnectedBindings();
    }
  }

  function clearAutoCache() {
    if (translator) {
      translator.autoCache.clear();
    }
    if (rawCache) rawCache = null;
    requestedAutoTexts.clear();
    failedAutoTexts.clear();
    pendingAutoTexts.clear();
    autoNodeBindings.clear();
    nextAutoBindPruneAt = 32;
    if (autoFlushTimer) {
      clearTimeout(autoFlushTimer);
      autoFlushTimer = null;
    }
  }

  function translateNode(node) {
    if (!i18nConfig.enabled || !node || !node.isConnected) return false;
    currentPassId++;
    skipCachePass++;
    walkAndTranslate(node);
    return true;
  }

  window.__AGL_I18N__ = {
    getConfig: () => Object.assign({}, i18nConfig),
    applyConfig,
    applyTranslations,
    translateNode,
    clearAutoCache,
    subscribe(fn) {
      if (typeof fn === 'function') listeners.add(fn);
      return () => listeners.delete(fn);
    }
  };

  function boot() {
    if (i18nConfig.enabled) {
      startObserver();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }

  if (debug) {
    window.__AGL_DUMP_UNTRANSLATED__ = function () {
      return Array.from(untranslatedSet).sort();
    };
  }
})();
