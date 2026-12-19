/**
 * ZHH JavaScript Obfuscator
 * Brand: ZHH Tools · Developer: Zeeshan Haider
 * Fully client-side · No server upload
 */

(function () {
  'use strict';

  // ========== DOM References ==========
  const inputCode = document.getElementById('inputCode');
  const outputCode = document.getElementById('outputCode');
  const inputCount = document.getElementById('inputCount');
  const outputCount = document.getElementById('outputCount');
  const statusText = document.getElementById('statusText');
  const obfuscateBtn = document.getElementById('obfuscateBtn');
  const clearBtn = document.getElementById('clearBtn');
  const copyBtn = document.getElementById('copyBtn');
  const downloadBtn = document.getElementById('downloadBtn');
  const fileInput = document.getElementById('fileInput');
  const themeToggle = document.getElementById('themeToggle');
  const inputDropZone = document.getElementById('inputDropZone');
  const dropOverlay = document.getElementById('dropOverlay');

  const opts = {
    rename: document.getElementById('optRename'),
    strings: document.getElementById('optStrings'),
    minify: document.getElementById('optMinify'),
    console: document.getElementById('optConsole'),
    controlFlow: document.getElementById('optControlFlow'),
    selfDefending: document.getElementById('optSelfDefending')
  };

  // ========== Theme ==========
  function initTheme() {
    const saved = localStorage.getItem('zhh-theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const theme = saved || (prefersDark ? 'dark' : 'light');
    document.documentElement.setAttribute('data-theme', theme);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'dark';
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('zhh-theme', next);
  }

  // ========== Helpers ==========
  function formatCount(n) {
    if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k chars';
    return n + ' char' + (n === 1 ? '' : 's');
  }

  function updateCounts() {
    inputCount.textContent = formatCount(inputCode.value.length);
    outputCount.textContent = formatCount(outputCode.value.length);
  }

  function setStatus(msg, type = '') {
    statusText.textContent = msg;
    statusText.className = 'status-text' + (type ? ' ' + type : '');
  }

  function enableOutputActions(enabled) {
    copyBtn.disabled = !enabled;
    downloadBtn.disabled = !enabled;
  }

  // ========== Reserved Words & Safe Identifiers ==========
  const RESERVED = new Set([
    'abstract','arguments','await','boolean','break','byte','case','catch','char','class','const','continue',
    'debugger','default','delete','do','double','else','enum','eval','export','extends','false','final',
    'finally','float','for','function','goto','if','implements','import','in','instanceof','int','interface',
    'let','long','native','new','null','package','private','protected','public','return','short','static',
    'super','switch','synchronized','this','throw','throws','transient','true','try','typeof','var','void',
    'volatile','while','with','yield','undefined','NaN','Infinity','async','of','from','as','get','set'
  ]);

  const GLOBALS = new Set([
    'window','document','console','Math','JSON','Object','Array','String','Number','Boolean','Date','RegExp',
    'Error','Promise','Map','Set','WeakMap','WeakSet','Symbol','Proxy','Reflect','ArrayBuffer','DataView',
    'Int8Array','Uint8Array','Uint8ClampedArray','Int16Array','Uint16Array','Int32Array','Uint32Array',
    'Float32Array','Float64Array','BigInt','BigInt64Array','BigUint64Array','parseInt','parseFloat','isNaN',
    'isFinite','encodeURI','decodeURI','encodeURIComponent','decodeURIComponent','escape','unescape',
    'setTimeout','setInterval','clearTimeout','clearInterval','requestAnimationFrame','cancelAnimationFrame',
    'fetch','XMLHttpRequest','localStorage','sessionStorage','location','history','navigator','screen',
    'alert','confirm','prompt','btoa','atob','Blob','File','FileReader','FormData','URL','URLSearchParams',
    'Event','CustomEvent','Element','Node','Text','DocumentFragment','MutationObserver','IntersectionObserver',
    'ResizeObserver','Performance','performance','crypto','indexedDB','Worker','SharedWorker','ServiceWorker',
    'WebSocket','EventSource','Notification','Audio','Image','Option','HTMLElement','SVGElement','globalThis',
    'self','global','module','exports','require','process','Buffer','__dirname','__filename','define','exports'
  ]);

  // ========== Identifier Generator ==========
  function createNameGenerator() {
    const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const digits = '0123456789';
    let counter = 0;
    const used = new Set();

    return function next() {
      let name;
      do {
        let n = counter++;
        name = '';
        // first char letter
        name += chars[n % chars.length];
        n = Math.floor(n / chars.length);
        while (n > 0) {
          name += (chars + digits)[n % (chars.length + digits.length)];
          n = Math.floor(n / (chars.length + digits.length));
        }
        // make it look more obfuscated
        if (counter > 20) {
          name = '_' + name + (Math.random().toString(36).slice(2, 4));
        }
      } while (used.has(name) || RESERVED.has(name) || GLOBALS.has(name));
      used.add(name);
      return name;
    };
  }

  // ========== String Encoding ==========
  function encodeString(str) {
    // Prefer a mix of techniques for variety
    const method = Math.floor(Math.random() * 3);
    if (method === 0) {
      // Hex escape
      return "'" + str.split('').map(c => {
        const code = c.charCodeAt(0);
        if (code < 128 && /[a-zA-Z0-9]/.test(c)) return c;
        return '\\x' + code.toString(16).padStart(2, '0');
      }).join('') + "'";
    } else if (method === 1) {
      // Unicode escape for non-ascii / special
      return "'" + str.split('').map(c => {
        const code = c.charCodeAt(0);
        if (code > 127 || /['"\\]/.test(c)) {
          return '\\u' + code.toString(16).padStart(4, '0');
        }
        return c === "'" ? "\\'" : c === '\\' ? '\\\\' : c;
      }).join('') + "'";
    } else {
      // Base64 + atob (safe for most environments)
      try {
        const b64 = btoa(unescape(encodeURIComponent(str)));
        return "decodeURIComponent(escape(atob('" + b64 + "')))";
      } catch {
        return JSON.stringify(str);
      }
    }
  }

  // ========== Core Obfuscator ==========
  function obfuscate(code, options) {
    if (!code || !code.trim()) {
      throw new Error('No JavaScript code provided.');
    }

    let result = code;

    // 1. Remove console.* statements (safe-ish regex)
    if (options.console) {
      result = result.replace(
        /console\s*\.\s*(log|warn|error|info|debug|trace|dir|table|time|timeEnd|group|groupEnd|assert|count|clear)\s*\([^;]*?\)\s*;?/g,
        ''
      );
    }

    // 2. Strip comments
    if (options.minify) {
      // Block comments
      result = result.replace(/\/\*[\s\S]*?\*\//g, '');
      // Line comments (careful with URLs and regex)
      result = result.replace(/(^|[^:])\/\/.*$/gm, '$1');
    }

    // 3. String encoding — replace string literals
    if (options.strings) {
      // Match single, double, and template (simple) strings
      result = result.replace(
        /(['"`])(?:(?!\1)[^\\]|\\.)*\1/g,
        (match) => {
          // Skip if it looks like a regex flag context or empty
          if (match.length <= 2) return match;
          const quote = match[0];
          if (quote === '`') {
            // Leave template literals alone for safety (they can contain ${})
            return match;
          }
          let raw;
          try {
            // Evaluate the string content safely
            raw = Function('"use strict"; return (' + match + ')')();
          } catch {
            return match;
          }
          if (typeof raw !== 'string' || raw.length === 0) return match;
          // Don't encode very short or pure identifier-like strings sometimes
          if (raw.length < 2) return match;
          return encodeString(raw);
        }
      );
    }

    // 4. Identifier renaming (conservative)
    if (options.rename) {
      const gen = createNameGenerator();
      const map = new Map();

      // Collect declared identifiers (var/let/const/function/class + params roughly)
      const declRegex = /\b(?:var|let|const|function|class)\s+([A-Za-z_$][\w$]*)/g;
      let m;
      const candidates = new Set();
      while ((m = declRegex.exec(result)) !== null) {
        const name = m[1];
        if (!RESERVED.has(name) && !GLOBALS.has(name) && name.length > 1) {
          candidates.add(name);
        }
      }

      // Also catch function parameters in simple cases: function foo(a, b)
      const paramRegex = /function\s+[A-Za-z_$][\w$]*\s*\(([^)]*)\)/g;
      while ((m = paramRegex.exec(result)) !== null) {
        m[1].split(',').forEach(p => {
          const name = p.trim().split(/[=:]/)[0].trim();
          if (name && /^[A-Za-z_$][\w$]*$/.test(name) && !RESERVED.has(name) && !GLOBALS.has(name)) {
            candidates.add(name);
          }
        });
      }

      // Arrow function params (simple)
      const arrowRegex = /(?:const|let|var)\s+[A-Za-z_$][\w$]*\s*=\s*(?:\(([^)]*)\)|([A-Za-z_$][\w$]*))\s*=>/g;
      while ((m = arrowRegex.exec(result)) !== null) {
        const params = m[1] || m[2] || '';
        params.split(',').forEach(p => {
          const name = p.trim().split(/[=:]/)[0].trim();
          if (name && /^[A-Za-z_$][\w$]*$/.test(name) && !RESERVED.has(name) && !GLOBALS.has(name)) {
            candidates.add(name);
          }
        });
      }

      candidates.forEach(name => {
        if (!map.has(name)) map.set(name, gen());
      });

      // Replace identifiers (word boundary)
      if (map.size > 0) {
        // Sort longer names first to avoid partial replacements
        const sorted = [...map.entries()].sort((a, b) => b[0].length - a[0].length);
        for (const [orig, neu] of sorted) {
          const re = new RegExp('\\b' + orig.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'g');
          result = result.replace(re, neu);
        }
      }
    }

    // 5. Control-flow (simple opaque predicates)
    if (options.controlFlow) {
      // Wrap top-level statements carefully is hard; instead inject a few opaque checks
      // and scramble some if statements into equivalent forms.
      result = result.replace(
        /\bif\s*\(\s*([^)]+)\s*\)\s*\{/g,
        (match, cond) => {
          // Only simple conditions
          if (cond.length > 40 || /[{}]/.test(cond)) return match;
          const opaque = '((function(){return true;})()&&(' + cond + '))';
          return 'if(' + opaque + '){';
        }
      );
    }

    // 6. Minify / compact
    if (options.minify) {
      // Collapse whitespace
      result = result
        .replace(/\r\n/g, '\n')
        .replace(/[ \t]+/g, ' ')
        .replace(/\n\s*\n/g, '\n')
        .replace(/\s*([{};,=+\-*/%&|^!<>?:])\s*/g, '$1')
        .replace(/\s*\n\s*/g, '\n')
        .replace(/^\s+|\s+$/g, '')
        .replace(/\n+/g, '');
      // Keep a tiny bit of readability for very long lines is optional; fully compact is fine
    }

    // 7. Self-defending wrapper
    if (options.selfDefending) {
      const lock = `
(function(_0x){var _0x1=function(){var a=!![];return function(b,c){var d=a?function(){if(c){var e=c.apply(b,arguments);c=null;return e;}}:function(){};a=![];return d;};}();
var _0x2=_0x1(this,function(){var a=_0x2.toString();return a.search('(((.+)+)+)+$')===-1;});
_0x2();${result}
})(typeof window!=='undefined'?window:globalThis);
`.replace(/\n/g, options.minify ? '' : '\n');
      result = lock;
    }

    // Final trim
    result = result.trim();

    if (!result) {
      throw new Error('Obfuscation produced empty output. Check your options or input.');
    }

    // Basic syntax sanity: try to parse
    try {
      new Function(result);
    } catch (e) {
      // If self-defending or heavy transforms break parse, still return but warn
      // We still return the code so user can inspect
      console.warn('Obfuscated output may have syntax issues:', e.message);
    }

    return result;
  }

  // ========== Main Actions ==========
  function runObfuscate() {
    const code = inputCode.value;
    if (!code.trim()) {
      setStatus('Please enter or import JavaScript code.', 'error');
      return;
    }

    setStatus('Obfuscating…', 'working');
    obfuscateBtn.disabled = true;

    // Allow UI to update
    setTimeout(() => {
      try {
        const options = {
          rename: opts.rename.checked,
          strings: opts.strings.checked,
          minify: opts.minify.checked,
          console: opts.console.checked,
          controlFlow: opts.controlFlow.checked,
          selfDefending: opts.selfDefending.checked
        };

        const output = obfuscate(code, options);
        outputCode.value = output;
        updateCounts();
        enableOutputActions(true);
        setStatus('Obfuscation complete.', 'success');
      } catch (err) {
        outputCode.value = '';
        updateCounts();
        enableOutputActions(false);
        setStatus('Error: ' + (err.message || 'Invalid JavaScript'), 'error');
      } finally {
        obfuscateBtn.disabled = false;
      }
    }, 30);
  }

  function clearAll() {
    inputCode.value = '';
    outputCode.value = '';
    updateCounts();
    enableOutputActions(false);
    setStatus('Ready');
    inputCode.focus();
  }

  function copyOutput() {
    if (!outputCode.value) return;
    navigator.clipboard.writeText(outputCode.value).then(() => {
      setStatus('Copied to clipboard.', 'success');
      const original = copyBtn.innerHTML;
      copyBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg> Copied';
      setTimeout(() => { copyBtn.innerHTML = original; }, 1500);
    }).catch(() => {
      // Fallback
      outputCode.select();
      document.execCommand('copy');
      setStatus('Copied to clipboard.', 'success');
    });
  }

  function downloadOutput() {
    if (!outputCode.value) return;
    const blob = new Blob([outputCode.value], { type: 'application/javascript' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'obfuscated.js';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setStatus('Downloaded obfuscated.js', 'success');
  }

  function handleFile(file) {
    if (!file) return;
    if (!file.name.endsWith('.js') && file.type !== 'text/javascript' && file.type !== 'application/javascript' && file.type !== '') {
      setStatus('Please select a .js file.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      inputCode.value = e.target.result;
      updateCounts();
      setStatus('File loaded: ' + file.name, 'success');
    };
    reader.onerror = () => setStatus('Failed to read file.', 'error');
    reader.readAsText(file);
  }

  // ========== Drag & Drop ==========
  function setupDragDrop() {
    let dragCounter = 0;

    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(evt => {
      inputDropZone.addEventListener(evt, (e) => {
        e.preventDefault();
        e.stopPropagation();
      });
    });

    inputDropZone.addEventListener('dragenter', () => {
      dragCounter++;
      dropOverlay.classList.add('active');
    });

    inputDropZone.addEventListener('dragleave', () => {
      dragCounter--;
      if (dragCounter <= 0) {
        dragCounter = 0;
        dropOverlay.classList.remove('active');
      }
    });

    inputDropZone.addEventListener('drop', (e) => {
      dragCounter = 0;
      dropOverlay.classList.remove('active');
      const files = e.dataTransfer.files;
      if (files.length) handleFile(files[0]);
    });
  }

  // ========== Event Bindings ==========
  function init() {
    initTheme();
    updateCounts();
    setupDragDrop();

    themeToggle.addEventListener('click', toggleTheme);
    obfuscateBtn.addEventListener('click', runObfuscate);
    clearBtn.addEventListener('click', clearAll);
    copyBtn.addEventListener('click', copyOutput);
    downloadBtn.addEventListener('click', downloadOutput);
    fileInput.addEventListener('change', (e) => handleFile(e.target.files[0]));

    inputCode.addEventListener('input', updateCounts);
    inputCode.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        runObfuscate();
      }
    });

    // Keyboard shortcut hint in status
    setStatus('Ready · Ctrl+Enter to obfuscate');
  }

  // Start
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
