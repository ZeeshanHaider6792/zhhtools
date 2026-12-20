/**
 * ZHH JavaScript Deobfuscator
 * Brand: ZHH Tools · Developer: Zeeshan Haider
 * Fully client-side. Code is treated strictly as text and never executed.
 */

(function () {
  "use strict";

  // ---------- DOM references ----------
  const inputCode = document.getElementById("inputCode");
  const outputCode = document.getElementById("outputCode");
  const inputCount = document.getElementById("inputCount");
  const outputCount = document.getElementById("outputCount");
  const statusText = document.getElementById("statusText");
  const deobfuscateBtn = document.getElementById("deobfuscateBtn");
  const clearBtn = document.getElementById("clearBtn");
  const copyBtn = document.getElementById("copyBtn");
  const downloadBtn = document.getElementById("downloadBtn");
  const fileInput = document.getElementById("fileInput");
  const dropZone = document.getElementById("dropZone");
  const dropOverlay = document.getElementById("dropOverlay");
  const themeToggle = document.getElementById("themeToggle");

  // ---------- Theme ----------
  function getPreferredTheme() {
    const stored = localStorage.getItem("zhh-theme");
    if (stored === "light" || stored === "dark") return stored;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  function setTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("zhh-theme", theme);
  }

  setTheme(getPreferredTheme());

  themeToggle.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme") || "light";
    setTheme(current === "dark" ? "light" : "dark");
  });

  // ---------- Helpers ----------
  function formatCount(n) {
    return n.toLocaleString() + " char" + (n === 1 ? "" : "s");
  }

  function updateCounts() {
    inputCount.textContent = formatCount(inputCode.value.length);
    outputCount.textContent = formatCount(outputCode.value.length);
  }

  function setStatus(msg, type) {
    statusText.textContent = msg;
    statusText.className = "status" + (type ? " " + type : "");
  }

  function enableOutputActions(enabled) {
    copyBtn.disabled = !enabled;
    downloadBtn.disabled = !enabled;
  }

  // ---------- File handling ----------
  function loadFile(file) {
    if (!file) return;
    const name = (file.name || "").toLowerCase();
    const isJs =
      name.endsWith(".js") ||
      file.type === "text/javascript" ||
      file.type === "application/javascript" ||
      file.type === "application/x-javascript" ||
      file.type === "text/plain";

    if (!isJs && file.type && !file.type.startsWith("text/")) {
      setStatus("Please select a .js or text file.", "error");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      inputCode.value = e.target.result || "";
      updateCounts();
      setStatus("File loaded. Ready to deobfuscate.", "success");
      enableOutputActions(false);
      outputCode.value = "";
      updateCounts();
    };
    reader.onerror = () => setStatus("Failed to read file.", "error");
    reader.readAsText(file);
  }

  fileInput.addEventListener("change", () => {
    if (fileInput.files && fileInput.files[0]) {
      loadFile(fileInput.files[0]);
      fileInput.value = "";
    }
  });

  // Drag & drop
  ["dragenter", "dragover"].forEach((evt) => {
    dropZone.addEventListener(evt, (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropZone.classList.add("drag-over");
      dropOverlay.hidden = false;
    });
  });

  ["dragleave", "drop"].forEach((evt) => {
    dropZone.addEventListener(evt, (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropZone.classList.remove("drag-over");
      dropOverlay.hidden = true;
    });
  });

  dropZone.addEventListener("drop", (e) => {
    const files = e.dataTransfer && e.dataTransfer.files;
    if (files && files.length) loadFile(files[0]);
  });

  // ---------- Input events ----------
  inputCode.addEventListener("input", () => {
    updateCounts();
    enableOutputActions(false);
  });

  // ---------- Clear ----------
  clearBtn.addEventListener("click", () => {
    inputCode.value = "";
    outputCode.value = "";
    updateCounts();
    setStatus("Ready");
    enableOutputActions(false);
    inputCode.focus();
  });

  // ---------- Copy ----------
  copyBtn.addEventListener("click", async () => {
    const text = outputCode.value;
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setStatus("Copied to clipboard.", "success");
    } catch {
      // Fallback
      outputCode.select();
      document.execCommand("copy");
      setStatus("Copied to clipboard.", "success");
    }
  });

  // ---------- Download ----------
  downloadBtn.addEventListener("click", () => {
    const text = outputCode.value;
    if (!text) return;
    const blob = new Blob([text], { type: "text/javascript;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "deobfuscated.js";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setStatus("Download started.", "success");
  });

  // ============================================================
  //  DEOBFUSCATION ENGINE (text-only, never evaluates user code)
  // ============================================================

  /** Escape a string so it is safe inside a single-quoted JS literal. */
  function toSingleQuotedLiteral(str) {
    return (
      "'" +
      str
        .replace(/\\/g, "\\\\")
        .replace(/'/g, "\\'")
        .replace(/\n/g, "\\n")
        .replace(/\r/g, "\\r")
        .replace(/\t/g, "\\t")
        .replace(/\u2028/g, "\\u2028")
        .replace(/\u2029/g, "\\u2029") +
      "'"
    );
  }

  /**
   * Safe pure-JS decode of the classic chain:
   *   decodeURIComponent(escape(atob('BASE64')))
   * and close variants. Never runs arbitrary user code.
   */
  function safeAtobEscapeDecode(b64) {
    try {
      const binary = atob(b64);
      // escape() + decodeURIComponent() is the legacy Latin1→UTF-8 path
      return decodeURIComponent(escape(binary));
    } catch {
      return null;
    }
  }

  function safeAtobOnly(b64) {
    try {
      const s = atob(b64);
      // Accept only if mostly printable
      if (/^[\x09\x0A\x0D\x20-\x7E]*$/.test(s)) return s;
      return null;
    } catch {
      return null;
    }
  }

  /**
   * Core string-decoding pass. Handles the patterns used in the sample:
   *   decodeURIComponent(escape(atob('...')))
   *   atob('...')
   *   \xXX  \uXXXX  \u{...}
   * Runs repeatedly until no more replacements occur.
   */
  function decodeStrings(code) {
    let result = code;
    let prev;
    let rounds = 0;

    do {
      prev = result;
      rounds++;

      // --- 1. Full chain: decodeURIComponent(escape(atob('BASE64'))) ---
      result = result.replace(
        /decodeURIComponent\s*\(\s*escape\s*\(\s*atob\s*\(\s*(['"])([A-Za-z0-9+/]+=*)\1\s*\)\s*\)\s*\)/g,
        (match, q, b64) => {
          const decoded = safeAtobEscapeDecode(b64);
          if (decoded === null) return match;
          return toSingleQuotedLiteral(decoded);
        }
      );

      // --- 2. escape(atob('...')) alone ---
      result = result.replace(
        /escape\s*\(\s*atob\s*\(\s*(['"])([A-Za-z0-9+/]+=*)\1\s*\)\s*\)/g,
        (match, q, b64) => {
          try {
            const decoded = escape(atob(b64));
            return toSingleQuotedLiteral(decoded);
          } catch {
            return match;
          }
        }
      );

      // --- 3. plain atob('...') when result is printable ---
      result = result.replace(
        /atob\s*\(\s*(['"])([A-Za-z0-9+/]+=*)\1\s*\)/g,
        (match, q, b64) => {
          const decoded = safeAtobOnly(b64);
          if (decoded === null) return match;
          return toSingleQuotedLiteral(decoded);
        }
      );

      // --- 4. Unicode escapes \uXXXX and \u{XXXX} (outside of already-decoded strings is fine) ---
      result = result.replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => {
        try {
          return String.fromCharCode(parseInt(hex, 16));
        } catch {
          return _;
        }
      });
      result = result.replace(/\\u\{([0-9a-fA-F]+)\}/g, (_, hex) => {
        try {
          return String.fromCodePoint(parseInt(hex, 16));
        } catch {
          return _;
        }
      });

      // --- 5. Hex escapes \xXX ---
      result = result.replace(/\\x([0-9a-fA-F]{2})/g, (_, hex) => {
        try {
          return String.fromCharCode(parseInt(hex, 16));
        } catch {
          return _;
        }
      });
    } while (result !== prev && rounds < 8);

    return result;
  }

  /**
   * Rename only highly-obfuscated identifiers (_0x… style) that appear ≥2 times.
   * Does not touch short names or reserved words.
   */
  function renameIdentifiers(code) {
    const pattern = /\b(_0x[a-f0-9]{4,}|__0x[a-f0-9]+|_0x[a-f0-9]+|[a-zA-Z_$]\w*_0x[a-f0-9]+)\b/g;
    const counts = Object.create(null);
    let m;
    const re = new RegExp(pattern.source, "g");
    while ((m = re.exec(code)) !== null) {
      counts[m[1]] = (counts[m[1]] || 0) + 1;
    }

    const mapping = Object.create(null);
    let counter = 0;
    Object.keys(counts)
      .filter((k) => counts[k] >= 2 && k.length >= 5)
      .sort((a, b) => counts[b] - counts[a])
      .forEach((name) => {
        mapping[name] = "_v" + counter++;
      });

    if (Object.keys(mapping).length === 0) return code;
    return code.replace(pattern, (match) => mapping[match] || match);
  }

  /**
   * Unwrap simple IIFE wrappers when the whole script is essentially one.
   */
  function unwrapCommonWrappers(code) {
    let src = code.trim();
    const iifePatterns = [
      /^!\s*function\s*\(([^)]*)\)\s*\{([\s\S]*)\}\s*\(([^)]*)\)\s*;?\s*$/,
      /^\(\s*function\s*\(([^)]*)\)\s*\{([\s\S]*)\}\s*\)\s*\(([^)]*)\)\s*;?\s*$/,
      /^void\s+function\s*\(([^)]*)\)\s*\{([\s\S]*)\}\s*\(([^)]*)\)\s*;?\s*$/,
      /^[+\-]\s*function\s*\(([^)]*)\)\s*\{([\s\S]*)\}\s*\(([^)]*)\)\s*;?\s*$/,
      // bare (function(){...})(); already covered; also function(){...}();
      /^function\s*\(([^)]*)\)\s*\{([\s\S]*)\}\s*\(([^)]*)\)\s*;?\s*$/,
    ];

    for (const re of iifePatterns) {
      const match = src.match(re);
      if (match) {
        const params = match[1].trim();
        const body = match[2];
        const args = match[3].trim();
        if (!params && !args) return body.trim();
        return (
          "/* Unwrapped IIFE — original args: (" + args + ") */\n" +
          (params ? "/* params: " + params + " */\n" : "") +
          body.trim()
        );
      }
    }
    return code;
  }

  /**
   * Safer beautifier that does NOT use fragile global placeholders.
   * Uses a character-level walk to protect string/regex regions.
   */
  function beautify(code) {
    // First normalise line endings
    let src = code.replace(/\r\n/g, "\n").replace(/\r/g, "\n");

    // Character walk: mark ranges that are inside strings or regexes
    const protectedRanges = []; // [start, end)
    let i = 0;
    const len = src.length;

    while (i < len) {
      const ch = src[i];

      // Line comment
      if (ch === "/" && src[i + 1] === "/") {
        const end = src.indexOf("\n", i);
        i = end === -1 ? len : end;
        continue;
      }
      // Block comment
      if (ch === "/" && src[i + 1] === "*") {
        const end = src.indexOf("*/", i + 2);
        i = end === -1 ? len : end + 2;
        continue;
      }
      // String
      if (ch === "'" || ch === '"' || ch === "`") {
        const quote = ch;
        const start = i;
        i++;
        while (i < len) {
          if (src[i] === "\\") {
            i += 2;
            continue;
          }
          if (src[i] === quote) {
            i++;
            break;
          }
          // template literal ${...} – skip nested (simple)
          if (quote === "`" && src[i] === "$" && src[i + 1] === "{") {
            i += 2;
            let depth = 1;
            while (i < len && depth > 0) {
              if (src[i] === "{") depth++;
              else if (src[i] === "}") depth--;
              else if (src[i] === "\\" ) i++;
              i++;
            }
            continue;
          }
          i++;
        }
        protectedRanges.push([start, i]);
        continue;
      }
      // Regex literal (heuristic: after = ( [ , : ! & | ? { } ; or start / whitespace)
      if (ch === "/") {
        const before = src.slice(Math.max(0, i - 1), i);
        if (/[=([{,;:!&|?\n\r\t ]|^$/.test(before) || i === 0) {
          const start = i;
          i++;
          while (i < len) {
            if (src[i] === "\\") {
              i += 2;
              continue;
            }
            if (src[i] === "/") {
              i++;
              while (i < len && /[gimsuy]/.test(src[i])) i++;
              break;
            }
            if (src[i] === "\n") break; // invalid
            i++;
          }
          protectedRanges.push([start, i]);
          continue;
        }
      }
      i++;
    }

    function isProtected(idx) {
      for (const [s, e] of protectedRanges) {
        if (idx >= s && idx < e) return true;
      }
      return false;
    }

    // Build new source with newlines inserted only outside protected regions
    let out = "";
    for (let j = 0; j < src.length; j++) {
      const ch = src[j];
      if (!isProtected(j)) {
        if (ch === ";") {
          out += ";\n";
          continue;
        }
        if (ch === "{") {
          out += "{\n";
          continue;
        }
        if (ch === "}") {
          out += "\n}\n";
          continue;
        }
      }
      out += ch;
    }

    // Collapse excess blank lines
    out = out.replace(/\n{3,}/g, "\n\n");

    // Indent
    const lines = out.split("\n");
    let indent = 0;
    const indentStr = "  ";
    const result = [];

    for (let line of lines) {
      const trimmed = line.trim();
      if (!trimmed) {
        result.push("");
        continue;
      }
      if (trimmed.startsWith("}") || trimmed.startsWith("]") || trimmed.startsWith(")")) {
        indent = Math.max(0, indent - 1);
      }
      result.push(indentStr.repeat(indent) + trimmed);
      const opens = (trimmed.match(/\{/g) || []).length;
      const closes = (trimmed.match(/\}/g) || []).length;
      indent += opens - closes;
      if (indent < 0) indent = 0;
    }

    return result.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
  }

  function lightCleanup(code) {
    let r = code;
    r = r.replace(/^\s*;\s*$/gm, "");
    r = r.replace(/\bdebugger\s*;/g, "/* debugger removed */;");
    // Remove leftover empty decode statements that became just a string;
    // e.g. 'use strict'; is fine and kept.
    return r;
  }

  /**
   * Main pipeline – pure text transformations only.
   */
  function deobfuscate(source) {
    if (!source || !source.trim()) {
      throw new Error("No input code provided.");
    }

    let code = source;

    // 1. Unwrap simple whole-file IIFEs
    code = unwrapCommonWrappers(code);

    // 2. Decode string encodings (atob/escape/decodeURIComponent chains, \x, \u)
    code = decodeStrings(code);

    // 3. Rename _0x-style identifiers when safe
    code = renameIdentifiers(code);

    // 4. Light cleanup
    code = lightCleanup(code);

    // 5. Beautify
    code = beautify(code);

    return code;
  }

  // ---------- Main action ----------
  deobfuscateBtn.addEventListener("click", () => {
    const source = inputCode.value;

    if (!source.trim()) {
      setStatus("Paste or import JavaScript first.", "error");
      return;
    }

    deobfuscateBtn.disabled = true;
    setStatus("Processing…", "processing");

    // Use setTimeout so the UI can update the status before heavy work
    setTimeout(() => {
      try {
        const result = deobfuscate(source);
        outputCode.value = result;
        updateCounts();
        enableOutputActions(true);
        setStatus("Done. Review the output carefully.", "success");
      } catch (err) {
        outputCode.value = "";
        updateCounts();
        enableOutputActions(false);
        setStatus("Error: " + (err.message || "Processing failed"), "error");
      } finally {
        deobfuscateBtn.disabled = false;
      }
    }, 30);
  });

  // Initial counts
  updateCounts();
  setStatus("Ready");
})();
