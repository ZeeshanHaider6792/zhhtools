/* ZHH Base64 HTML Decoder — ZHHTools
   Built by Zeeshan Haider (Dev)
   100% client-side vanilla JavaScript. No frameworks, no backend, no external APIs. */

(function () {
  "use strict";

  /* ------------------------------------------------------------------ *
   * Small helpers
   * ------------------------------------------------------------------ */
  var $ = function (sel) { return document.querySelector(sel); };
  var els = {};

  function byId(id) { return document.getElementById(id); }

  /* ------------------------------------------------------------------ *
   * Theme (light / dark / system) with localStorage persistence
   * ------------------------------------------------------------------ */
  var THEME_KEY = "zhh-b64-theme";
  var media = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

  function readTheme() {
    try {
      var v = localStorage.getItem(THEME_KEY);
      return v === "light" || v === "dark" || v === "system" ? v : "system";
    } catch (e) { return "system"; }
  }

  function applyTheme(pref) {
    var resolved = pref;
    if (pref === "system") resolved = media && media.matches ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", resolved);
    var buttons = document.querySelectorAll(".theme-toggle button");
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].setAttribute("aria-pressed", String(buttons[i].dataset.theme === pref));
    }
  }

  function setTheme(pref) {
    try { localStorage.setItem(THEME_KEY, pref); } catch (e) { /* storage blocked — ignore */ }
    applyTheme(pref);
  }

  /* ------------------------------------------------------------------ *
   * Toasts + inline status (screen-reader friendly)
   * ------------------------------------------------------------------ */
  function toast(message, isError) {
    var host = byId("toasts");
    if (!host) return;
    var node = document.createElement("div");
    node.className = "toast" + (isError ? " err" : "");
    node.textContent = message;
    host.appendChild(node);
    window.setTimeout(function () {
      node.style.opacity = "0";
      window.setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 220);
    }, 2600);
    announce(message);
  }

  function announce(message) {
    var live = byId("live-region");
    if (live) live.textContent = message;
  }

  function showAlert(message, kind) {
    var box = byId("status");
    if (!box) return;
    box.textContent = message;
    box.className = "alert show " + (kind || "ok");
  }

  function clearAlert() {
    var box = byId("status");
    if (!box) return;
    box.textContent = "";
    box.className = "alert";
  }

  /* ------------------------------------------------------------------ *
   * UTF-8 safe Base64 encode / decode
   * ------------------------------------------------------------------ */
  var B64_CHARS = /^[A-Za-z0-9+/\-_\s=]*$/;

  function normalizeBase64(input) {
    // Strip whitespace, data-URI prefixes and convert base64url to standard base64.
    var s = String(input).trim();
    var dataUri = s.match(/^data:[^;,]*;base64,(.*)$/is);
    if (dataUri) s = dataUri[1];
    s = s.replace(/\s+/g, "");
    s = s.replace(/-/g, "+").replace(/_/g, "/");
    s = s.replace(/=+$/, "");
    var pad = s.length % 4;
    if (pad === 1) throw new Error("CORRUPT");
    if (pad) s += new Array(5 - pad).join("=");
    return s;
  }

  function base64ToBytes(b64) {
    var bin;
    try {
      bin = atob(b64);
    } catch (e) {
      throw new Error("INVALID");
    }
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  // Base64 -> string, correct for Urdu, Arabic, Hindi, emoji and all Unicode.
  function decodeBase64Utf8(input) {
    var raw = String(input);
    if (!raw.trim()) throw new Error("EMPTY");
    if (!B64_CHARS.test(raw.replace(/^data:[^;,]*;base64,/i, ""))) throw new Error("INVALID");
    var normalized = normalizeBase64(raw);
    if (!normalized) throw new Error("EMPTY");
    var bytes = base64ToBytes(normalized);
    if (typeof TextDecoder === "function") {
      try {
        return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
      } catch (e) {
        // Not valid UTF-8 — fall back to a lossy decode so the user still sees something.
        try {
          return new TextDecoder("utf-8").decode(bytes);
        } catch (e2) {
          throw new Error("UTF8");
        }
      }
    }
    // Legacy fallback
    try {
      return decodeURIComponent(escape(String.fromCharCode.apply(null, bytes)));
    } catch (e) {
      throw new Error("UTF8");
    }
  }

  // string -> Base64, UTF-8 safe.
  function encodeUtf8Base64(text) {
    var bytes;
    if (typeof TextEncoder === "function") {
      bytes = new TextEncoder().encode(String(text));
    } else {
      var esc = unescape(encodeURIComponent(String(text)));
      bytes = new Uint8Array(esc.length);
      for (var k = 0; k < esc.length; k++) bytes[k] = esc.charCodeAt(k);
    }
    var bin = "";
    var CHUNK = 0x8000;
    for (var i = 0; i < bytes.length; i += CHUNK) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK));
    }
    return btoa(bin);
  }

  function errorMessage(code) {
    switch (code) {
      case "EMPTY": return "Nothing to decode yet. Paste some Base64 text into the input panel first.";
      case "INVALID": return "Invalid Base64 input. Please check the encoded text and try again.";
      case "CORRUPT": return "This Base64 looks corrupted or truncated — its length is not valid. Please re-copy the full string.";
      case "UTF8": return "The decoded bytes are not valid UTF-8 text, so the result may be unreadable or incomplete.";
      case "FILE_TYPE": return "Unsupported file. Please import a .txt, .html or .base64 file.";
      case "FILE_READ": return "File reading failed. The file could not be opened — please try again.";
      case "NO_OUTPUT": return "There is no decoded HTML yet. Run \u201cDecode HTML\u201d first.";
      case "NOT_ZHH": return "No ZHH-encrypted payload found. Paste the whole encrypted .html file (the part containing the long P=\"...\" string).";
      case "ZHH_KEY": return "A ZHH payload was found but no key produced readable HTML. The file may be truncated or use a different encrypter version.";
      default: return "Something went wrong, but the tool is still running. Please try again.";
    }
  }

  /* ------------------------------------------------------------------ *
   * Looks-like-Base64 detection (for Auto Detect & Decode)
   * ------------------------------------------------------------------ */
  function looksLikeBase64(text) {
    var s = String(text).replace(/^data:[^;,]*;base64,/i, "").replace(/\s+/g, "");
    if (s.length < 8) return false;
    if (!/^[A-Za-z0-9+/\-_]+={0,2}$/.test(s)) return false;
    return s.replace(/=+$/, "").length % 4 !== 1;
  }

  function looksLikeHtml(text) {
    return /<\s*[a-zA-Z!\/]/.test(String(text));
  }

  /* ------------------------------------------------------------------ *
   * ZHH HTML Encrypter payloads
   * Layout: hex -> latin1 -> Base64 -> bytes -> byte[i] - (key + i % 7)
   * ------------------------------------------------------------------ */
  function extractZhhPayload(source) {
    var src = String(source);
    var hex = null;
    var m = src.match(/\bP\s*=\s*["']([0-9a-fA-F\s]{64,})["']/);
    if (m) {
      hex = m[1].replace(/\s+/g, "");
    } else {
      var bare = src.replace(/\s+/g, "");
      if (/^[0-9a-fA-F]+$/.test(bare) && bare.length >= 64) hex = bare;
    }
    if (!hex || hex.length % 2 !== 0) return null;
    var keyMatch = src.match(/FIXED_KEY\s*=\s*(\d+)/);
    return {
      hex: hex,
      usePwd: /USE_PWD\s*=\s*true/.test(src),
      key: keyMatch ? (Number(keyMatch[1]) & 0xff) : null
    };
  }

  function looksLikeZhh(source) {
    return extractZhhPayload(source) !== null;
  }

  function zhhDeriveKey(pwd) {
    var k = 0;
    for (var i = 0; i < pwd.length; i++) k = (k * 31 + pwd.charCodeAt(i)) & 0xff;
    return k === 0 ? 17 : k;
  }

  function zhhPayloadBytes(hex) {
    var b64 = "";
    for (var i = 0; i < hex.length; i += 2) b64 += String.fromCharCode(parseInt(hex.substr(i, 2), 16));
    return base64ToBytes(normalizeBase64(b64));
  }

  function zhhUnshift(bytes, key) {
    var out = new Uint8Array(bytes.length);
    for (var k = 0; k < bytes.length; k++) out[k] = (bytes[k] - (key + (k % 7)) + 512) & 0xff;
    if (typeof TextDecoder === "function") {
      return new TextDecoder("utf-8", { fatal: false }).decode(out);
    }
    var s = "";
    for (var m = 0; m < out.length; m++) s += String.fromCharCode(out[m]);
    try { return decodeURIComponent(escape(s)); } catch (e) { return s; }
  }

  function zhhScore(text) {
    if (!text) return -1;
    var score = 0;
    if (/<!doctype html/i.test(text)) score += 40;
    if (/<html[\s>]/i.test(text)) score += 25;
    if (/<\/(div|body|head|html|p|span)>/i.test(text)) score += 20;
    if (/<[a-z][a-z0-9-]*(\s[^<>]*)?>/i.test(text)) score += 10;
    var printable = text.replace(/[^\x09\x0a\x0d\x20-\x7e\u00a0-\uffff]/g, "");
    score += Math.round((printable.length / text.length) * 30);
    if (/\ufffd/.test(text)) score -= 15;
    return score;
  }

  // Tries the declared key, then a password, then all 256 keys.
  function decryptZhh(source, askPassword) {
    var info = extractZhhPayload(source);
    if (!info) throw new Error("NOT_ZHH");
    var bytes = zhhPayloadBytes(info.hex);

    var candidates = [];
    if (info.key !== null && !info.usePwd) candidates.push(info.key);

    if (info.usePwd && askPassword) {
      var pwd = window.prompt("This ZHH page is password protected. Enter the password (leave blank to brute-force the key):");
      if (pwd) candidates.push(zhhDeriveKey(pwd));
    }

    for (var c = 0; c < candidates.length; c++) {
      var direct = zhhUnshift(bytes, candidates[c]);
      if (zhhScore(direct) >= 45) return { html: direct, key: candidates[c], bruteForced: false };
    }

    // Brute force: only 256 possible keys, so this is instant.
    var best = null;
    for (var key = 0; key < 256; key++) {
      var text = zhhUnshift(bytes, key);
      var s = zhhScore(text);
      if (!best || s > best.score) best = { html: text, key: key, score: s };
    }
    if (!best || best.score < 40) throw new Error("ZHH_KEY");
    return { html: best.html, key: best.key, bruteForced: true };
  }


  /* ------------------------------------------------------------------ *
   * Syntax highlighting (escaped, token-based — never innerHTML of raw input)
   * ------------------------------------------------------------------ */
  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function highlight(source) {
    var out = "";
    var re = /(<!--[\s\S]*?-->)|(<!\[CDATA\[[\s\S]*?\]\]>)|(<!\s*doctype[^>]*>)|(<\/?[A-Za-z][^>]*>)/gi;
    var last = 0;
    var m;
    while ((m = re.exec(source)) !== null) {
      out += escapeHtml(source.slice(last, m.index));
      var tok = m[0];
      if (m[1] || m[2]) {
        out += '<span class="t-com">' + escapeHtml(tok) + "</span>";
      } else if (m[3]) {
        out += '<span class="t-doc">' + escapeHtml(tok) + "</span>";
      } else {
        out += highlightTag(tok);
      }
      last = m.index + tok.length;
    }
    out += escapeHtml(source.slice(last));
    return out;
  }

  function highlightTag(tag) {
    var inner = tag.slice(1, -1);
    var nameMatch = inner.match(/^\/?\s*[A-Za-z0-9:-]+/);
    if (!nameMatch) return escapeHtml(tag);
    var name = nameMatch[0];
    var rest = inner.slice(name.length);
    var html = '<span class="t-tag">&lt;' + escapeHtml(name) + "</span>";
    var attrRe = /([A-Za-z_:@#\[\]\.\-][^\s=\/>]*)(\s*=\s*)("[^"]*"|'[^']*'|[^\s"'>]+)?/g;
    var last = 0;
    var a;
    while ((a = attrRe.exec(rest)) !== null) {
      html += escapeHtml(rest.slice(last, a.index));
      html += '<span class="t-attr">' + escapeHtml(a[1]) + "</span>";
      html += escapeHtml(a[2] || "");
      if (a[3]) html += '<span class="t-str">' + escapeHtml(a[3]) + "</span>";
      last = a.index + a[0].length;
    }
    html += escapeHtml(rest.slice(last));
    html += '<span class="t-tag">&gt;</span>';
    return html;
  }

  /* ------------------------------------------------------------------ *
   * Basic HTML formatter / minifier
   * (Intentionally simple — not a full production-grade HTML parser.)
   * ------------------------------------------------------------------ */
  var VOID_TAGS = ["area","base","br","col","embed","hr","img","input","link","meta","param","source","track","wbr"];
  var RAW_TAGS = ["script","style","pre","textarea"];

  function formatHtml(src) {
    var text = String(src).replace(/\r\n/g, "\n").trim();
    if (!text) return "";

    // Protect raw-content blocks so we never reflow their contents.
    var stash = [];
    RAW_TAGS.forEach(function (tag) {
      var re = new RegExp("<" + tag + "\\b[^>]*>[\\s\\S]*?<\\/" + tag + "\\s*>", "gi");
      text = text.replace(re, function (block) {
        stash.push(block);
        return "\u0000RAW" + (stash.length - 1) + "\u0000";
      });
    });

    var tokens = text.split(/(<[^>]+>)/g).filter(function (t) { return t && t.trim() !== ""; });
    var indent = 0;
    var lines = [];
    var pad = function (n) { return new Array(Math.max(n, 0) + 1).join("  "); };

    tokens.forEach(function (tokenRaw) {
      var token = tokenRaw.trim();
      if (!token) return;
      if (token.charAt(0) === "<" && token.charAt(token.length - 1) === ">") {
        var isClose = /^<\//.test(token);
        var isSpecial = /^<[!?]/.test(token);
        var nameMatch = token.match(/^<\/?\s*([A-Za-z0-9:-]+)/);
        var name = nameMatch ? nameMatch[1].toLowerCase() : "";
        var selfClose = /\/>$/.test(token) || VOID_TAGS.indexOf(name) !== -1;

        if (isClose) indent = Math.max(indent - 1, 0);
        lines.push(pad(indent) + token);
        if (!isClose && !isSpecial && !selfClose) indent++;
      } else {
        // Text node — collapse whitespace, wrap long runs.
        var textNode = token.replace(/\s+/g, " ").trim();
        if (textNode) lines.push(pad(indent) + textNode);
      }
    });

    var result = lines.join("\n");
    result = result.replace(/\u0000RAW(\d+)\u0000/g, function (_, i) { return stash[Number(i)]; });
    return result;
  }

  function minifyHtml(src) {
    var text = String(src);
    var stash = [];
    RAW_TAGS.slice(0, 3).forEach(function (tag) {
      var re = new RegExp("<" + tag + "\\b[^>]*>[\\s\\S]*?<\\/" + tag + "\\s*>", "gi");
      text = text.replace(re, function (block) {
        stash.push(block);
        return "\u0000RAW" + (stash.length - 1) + "\u0000";
      });
    });
    text = text
      .replace(/<!--(?!\[if)[\s\S]*?-->/g, "")
      .replace(/\n+/g, " ")
      .replace(/>\s+</g, "><")
      .replace(/\s{2,}/g, " ")
      .trim();
    return text.replace(/\u0000RAW(\d+)\u0000/g, function (_, i) { return stash[Number(i)]; });
  }

  /* ------------------------------------------------------------------ *
   * State
   * ------------------------------------------------------------------ */
  var decoded = "";
  var busy = false;

  function setOutput(text) {
    decoded = String(text || "");
    if (decoded) {
      els.output.innerHTML = highlight(decoded);
    } else {
      els.output.innerHTML = '<span class="placeholder">Decoded HTML will appear here.</span>';
    }
    updateCounts();
  }

  function updateCounts() {
    var input = els.input.value;
    els.inCount.textContent =
      input.length.toLocaleString() + " characters \u00b7 " +
      (input ? input.trim().split(/\s+/).length.toLocaleString() : "0") + " tokens";
    var lines = decoded ? decoded.split("\n").length : 0;
    els.outCount.textContent =
      decoded.length.toLocaleString() + " characters \u00b7 " + lines.toLocaleString() + " lines";
  }

  /* ------------------------------------------------------------------ *
   * Core actions
   * ------------------------------------------------------------------ */
  function withLoading(label, fn) {
    if (busy) return;
    busy = true;
    var btn = els.decodeBtn;
    var original = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner" aria-hidden="true"></span>' + (label || "Working\u2026");
    window.setTimeout(function () {
      try {
        fn();
      } catch (err) {
        showAlert(errorMessage(err && err.message), "error");
        toast("Decode failed", true);
      } finally {
        btn.disabled = false;
        btn.innerHTML = original;
        busy = false;
      }
    }, 180);
  }

  function applyZhhResult(res) {
    setOutput(res.html);
    showAlert(
      "Decrypted a ZHH-encrypted page (key " + res.key + (res.bruteForced ? ", recovered automatically" : "") +
      "). " + res.html.length.toLocaleString() + " characters of HTML are ready.", "ok");
    toast("ZHH page decrypted");
  }

  function doDecryptZhh() {
    var raw = els.input.value;
    if (!raw.trim()) { showAlert(errorMessage("EMPTY"), "error"); return; }
    withLoading("Decrypting\u2026", function () {
      applyZhhResult(decryptZhh(raw, true));
    });
  }

  function doDecode() {
    withLoading("Decoding\u2026", function () {
      var raw = els.input.value;
      if (looksLikeZhh(raw) && !looksLikeBase64(raw)) {
        applyZhhResult(decryptZhh(raw, true));
        return;
      }
      var text = decodeBase64Utf8(raw);
      setOutput(text);
      if (!looksLikeHtml(text)) {
        showAlert("Decoded successfully. Note: the result does not look like HTML markup — it may be plain text or another format.", "ok");
      } else {
        showAlert("Decoded successfully. " + text.length.toLocaleString() + " characters of HTML are ready.", "ok");
      }
      toast("Decoded");
    });
  }

  function doAutoDetect() {
    var raw = els.input.value;
    if (!raw.trim()) { showAlert(errorMessage("EMPTY"), "error"); return; }

    withLoading("Detecting\u2026", function () {
      if (looksLikeZhh(raw)) {
        applyZhhResult(decryptZhh(raw, true));
        return;
      }
      if (looksLikeBase64(raw)) {
        var text = decodeBase64Utf8(raw);
        // Nested Base64? Decode one more layer if the result is still Base64-looking.
        var layers = 1;
        while (layers < 4 && looksLikeBase64(text) && !looksLikeHtml(text)) {
          try { text = decodeBase64Utf8(text); layers++; } catch (e) { break; }
        }
        setOutput(text);
        showAlert("Auto-detected Base64 and decoded " + layers + " layer" + (layers > 1 ? "s" : "") + ".", "ok");
        toast("Auto decoded");
        return;
      }
      if (looksLikeHtml(raw)) {
        setOutput(raw.trim());
        showAlert("The input already looks like plain HTML, so it was passed through without decoding.", "ok");
        toast("Input is already HTML");
        return;
      }
      throw new Error("INVALID");
    });
  }


  function doEncode() {
    var source = els.input.value.trim() || decoded;
    if (!source) { showAlert(errorMessage("EMPTY"), "error"); return; }
    try {
      var b64 = encodeUtf8Base64(source);
      els.input.value = b64;
      setOutput(source);
      showAlert("HTML encoded to Base64 (UTF-8 safe). The encoded string is now in the input panel.", "ok");
      toast("Encoded to Base64");
    } catch (e) {
      showAlert(errorMessage(), "error");
    }
  }

  function doFormat() {
    if (!decoded) { showAlert(errorMessage("NO_OUTPUT"), "error"); return; }
    setOutput(formatHtml(decoded));
    showAlert("HTML formatted with basic indentation. This is a lightweight formatter, not a full HTML parser.", "ok");
    toast("Formatted");
  }

  function doMinify() {
    if (!decoded) { showAlert(errorMessage("NO_OUTPUT"), "error"); return; }
    setOutput(minifyHtml(decoded));
    showAlert("HTML minified.", "ok");
    toast("Minified");
  }

  function copyText(text, label) {
    if (!text) { showAlert(errorMessage("NO_OUTPUT"), "error"); return; }
    var done = function () { toast((label || "Copied") + " to clipboard"); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { legacyCopy(text, done); });
    } else {
      legacyCopy(text, done);
    }
  }

  function legacyCopy(text, done) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "readonly");
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    if (ok) { done(); } else { toast("Copy failed — please select and copy manually", true); }
  }

  function download(text, filename, mime) {
    if (!text) { showAlert(errorMessage("NO_OUTPUT"), "error"); return; }
    try {
      var blob = new Blob([text], { type: (mime || "text/plain") + ";charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
      toast("Downloaded " + filename);
    } catch (e) {
      toast("Download failed", true);
    }
  }

  function selectOutput() {
    if (!decoded) { showAlert(errorMessage("NO_OUTPUT"), "error"); return; }
    var range = document.createRange();
    range.selectNodeContents(els.output);
    var sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    announce("Decoded HTML selected");
  }

  /* ------------------------------------------------------------------ *
   * File import
   * ------------------------------------------------------------------ */
  var ALLOWED_EXT = [".txt", ".html", ".htm", ".base64", ".b64"];

  function importFile(file) {
    if (!file) return;
    var name = file.name.toLowerCase();
    var ok = ALLOWED_EXT.some(function (ext) { return name.slice(-ext.length) === ext; });
    if (!ok) { showAlert(errorMessage("FILE_TYPE"), "error"); toast("Unsupported file", true); return; }
    if (file.size > 8 * 1024 * 1024) {
      showAlert("That file is larger than 8 MB. Please import a smaller file.", "error");
      return;
    }
    var reader = new FileReader();
    reader.onerror = function () { showAlert(errorMessage("FILE_READ"), "error"); toast("File read failed", true); };
    reader.onload = function () {
      els.input.value = String(reader.result || "");
      updateCounts();
      showAlert("Imported \u201c" + file.name + "\u201d. Everything stays in your browser.", "ok");
      toast("File imported");
    };
    try { reader.readAsText(file, "utf-8"); } catch (e) { showAlert(errorMessage("FILE_READ"), "error"); }
  }

  /* ------------------------------------------------------------------ *
   * Sandboxed preview (never injected into the main DOM)
   * ------------------------------------------------------------------ */
  function renderPreview() {
    if (!decoded) { showAlert(errorMessage("NO_OUTPUT"), "error"); return; }
    els.previewWrap.hidden = false;
    els.preview.srcdoc = decoded;
    announce("Preview rendered in a sandboxed frame");
  }

  function hidePreview() {
    els.preview.srcdoc = "";
    els.previewWrap.hidden = true;
    announce("Preview hidden");
  }

  /* ------------------------------------------------------------------ *
   * Wiring
   * ------------------------------------------------------------------ */
  function init() {
    els.input = byId("b64-input");
    els.output = byId("html-output");
    els.inCount = byId("in-count");
    els.outCount = byId("out-count");
    els.decodeBtn = byId("btn-decode");
    els.preview = byId("preview-frame");
    els.previewWrap = byId("preview-wrap");

    applyTheme(readTheme());
    if (media && media.addEventListener) {
      media.addEventListener("change", function () { if (readTheme() === "system") applyTheme("system"); });
    }

    var themeButtons = document.querySelectorAll(".theme-toggle button");
    for (var i = 0; i < themeButtons.length; i++) {
      themeButtons[i].addEventListener("click", function () {
        setTheme(this.dataset.theme);
        toast("Theme: " + this.dataset.theme);
      });
    }

    byId("menu-btn").addEventListener("click", function () {
      var nav = byId("primary-nav");
      var open = nav.classList.toggle("open");
      this.setAttribute("aria-expanded", String(open));
    });
    var navLinks = document.querySelectorAll("#primary-nav a");
    for (var n = 0; n < navLinks.length; n++) {
      navLinks[n].addEventListener("click", function () {
        byId("primary-nav").classList.remove("open");
        byId("menu-btn").setAttribute("aria-expanded", "false");
      });
    }

    els.input.addEventListener("input", function () { updateCounts(); clearAlert(); });

    byId("btn-decode").addEventListener("click", doDecode);
    byId("btn-auto").addEventListener("click", doAutoDetect);
    byId("btn-zhh").addEventListener("click", doDecryptZhh);
    byId("btn-clear-all").addEventListener("click", function () {
      els.input.value = "";
      setOutput("");
      hidePreview();
      clearAlert();
      toast("Cleared everything");
      els.input.focus();
    });

    byId("btn-paste").addEventListener("click", function () {
      if (navigator.clipboard && navigator.clipboard.readText) {
        navigator.clipboard.readText().then(function (text) {
          els.input.value = text;
          updateCounts();
          toast("Pasted from clipboard");
        }, function () {
          toast("Clipboard blocked — press Ctrl/Cmd + V instead", true);
          els.input.focus();
        });
      } else {
        toast("Clipboard blocked — press Ctrl/Cmd + V instead", true);
        els.input.focus();
      }
    });

    byId("btn-clear-input").addEventListener("click", function () {
      els.input.value = "";
      updateCounts();
      clearAlert();
      els.input.focus();
      toast("Input cleared");
    });

    byId("btn-sample").addEventListener("click", function () {
      var sample = '<div class="card">\n  <h1>Hello \u062F\u0646\u06CC\u0627 \u0928\u092E\u0938\u094D\u0924\u0947 \ud83d\ude80</h1>\n  <p>Base64 is encoding, not encryption.</p>\n</div>';
      els.input.value = encodeUtf8Base64(sample);
      updateCounts();
      showAlert("Loaded a Unicode sample. Press \u201cDecode HTML\u201d to see it decoded.", "ok");
    });

    byId("btn-import").addEventListener("click", function () { byId("file-input").click(); });
    byId("btn-import-2").addEventListener("click", function () { byId("file-input").click(); });
    byId("file-input").addEventListener("change", function (e) {
      importFile(e.target.files && e.target.files[0]);
      e.target.value = "";
    });

    byId("btn-encode").addEventListener("click", doEncode);
    byId("btn-b64-to-html").addEventListener("click", doDecode);
    byId("btn-format").addEventListener("click", doFormat);
    byId("btn-minify").addEventListener("click", doMinify);

    byId("btn-copy").addEventListener("click", function () { copyText(decoded, "Decoded HTML"); });
    byId("btn-copy-2").addEventListener("click", function () { copyText(decoded, "Decoded HTML"); });
    byId("btn-download").addEventListener("click", function () { download(decoded, "zhh-decoded.html", "text/html"); });
    byId("btn-save-html").addEventListener("click", function () { download(decoded, "zhh-decoded.html", "text/html"); });
    byId("btn-export").addEventListener("click", function () { download(decoded, "zhh-export.txt", "text/plain"); });
    byId("btn-select").addEventListener("click", selectOutput);
    byId("btn-count").addEventListener("click", function () {
      updateCounts();
      showAlert(
        "Input: " + els.input.value.length.toLocaleString() + " characters. " +
        "Decoded output: " + decoded.length.toLocaleString() + " characters, " +
        (decoded ? decoded.split("\n").length : 0).toLocaleString() + " lines.", "ok");
    });

    byId("btn-preview").addEventListener("click", renderPreview);
    byId("btn-refresh").addEventListener("click", function () {
      if (els.previewWrap.hidden) { renderPreview(); return; }
      els.preview.srcdoc = "";
      window.setTimeout(renderPreview, 40);
      toast("Preview refreshed");
    });
    byId("btn-hide-preview").addEventListener("click", hidePreview);

    // Drag & drop onto the input panel
    var dropZone = byId("input-card");
    ["dragenter", "dragover"].forEach(function (evt) {
      dropZone.addEventListener(evt, function (e) { e.preventDefault(); dropZone.style.borderColor = "var(--brand)"; });
    });
    ["dragleave", "drop"].forEach(function (evt) {
      dropZone.addEventListener(evt, function (e) { e.preventDefault(); dropZone.style.borderColor = ""; });
    });
    dropZone.addEventListener("drop", function (e) {
      var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (f) importFile(f);
    });

    // Keyboard shortcut: Ctrl/Cmd + Enter decodes
    document.addEventListener("keydown", function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); doDecode(); }
    });

    // Never let an unexpected error blank the page.
    window.addEventListener("error", function (e) {
      showAlert("Something went wrong, but the tool is still running. Please try again.", "error");
      if (e && e.error) console.error(e.error);
    });

    setOutput("");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
