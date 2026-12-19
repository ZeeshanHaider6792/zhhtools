(function () {
  "use strict";

  const inputEl = document.getElementById("base64-input");
  const outputEl = document.getElementById("output-box");
  const decryptBtn = document.getElementById("decrypt-btn");
  const clearBtn = document.getElementById("clear-btn");
  const copyBtn = document.getElementById("copy-btn");
  const errorEl = document.getElementById("error-message");
  const inputCountEl = document.getElementById("input-count");
  const outputCountEl = document.getElementById("output-count");

  function updateCharCount(el, countEl) {
    const len = el.value.length;
    countEl.textContent = len + (len === 1 ? " character" : " characters");
  }

  function showError(message) {
    errorEl.textContent = message;
    errorEl.hidden = false;
  }

  function hideError() {
    errorEl.hidden = true;
    errorEl.textContent = "";
  }

  function isValidBase64(str) {
    if (!str || typeof str !== "string") return false;
    // Remove whitespace for validation
    const cleaned = str.replace(/\s/g, "");
    if (cleaned.length === 0) return false;
    // Base64 length must be multiple of 4 (after padding)
    if (cleaned.length % 4 !== 0) return false;
    // Only valid Base64 characters
    const base64Regex = /^[A-Za-z0-9+/]*={0,2}$/;
    return base64Regex.test(cleaned);
  }

  function decodeBase64(str) {
    const cleaned = str.replace(/\s/g, "");
    try {
      // atob works with standard Base64
      const binary = atob(cleaned);
      // Convert binary string to UTF-8 text properly
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      return new TextDecoder("utf-8").decode(bytes);
    } catch (e) {
      throw new Error("Invalid Base64 string");
    }
  }

  function handleDecrypt() {
    hideError();
    const raw = inputEl.value;

    if (!raw.trim()) {
      showError("Please enter a Base64 string to decrypt.");
      outputEl.value = "";
      updateCharCount(outputEl, outputCountEl);
      copyBtn.disabled = true;
      return;
    }

    if (!isValidBase64(raw)) {
      showError("Invalid Base64 input. Please check the string and try again.");
      outputEl.value = "";
      updateCharCount(outputEl, outputCountEl);
      copyBtn.disabled = true;
      return;
    }

    try {
      const decoded = decodeBase64(raw);
      outputEl.value = decoded;
      updateCharCount(outputEl, outputCountEl);
      copyBtn.disabled = decoded.length === 0;
    } catch (err) {
      showError("Failed to decrypt. The input is not valid Base64.");
      outputEl.value = "";
      updateCharCount(outputEl, outputCountEl);
      copyBtn.disabled = true;
    }
  }

  function handleClear() {
    inputEl.value = "";
    outputEl.value = "";
    hideError();
    updateCharCount(inputEl, inputCountEl);
    updateCharCount(outputEl, outputCountEl);
    copyBtn.disabled = true;
    inputEl.focus();
  }

  async function handleCopy() {
    const text = outputEl.value;
    if (!text) return;

    try {
      await navigator.clipboard.writeText(text);
      const original = copyBtn.textContent;
      copyBtn.textContent = "Copied!";
      copyBtn.disabled = true;
      setTimeout(() => {
        copyBtn.textContent = original;
        copyBtn.disabled = false;
      }, 1500);
    } catch (err) {
      // Fallback for older browsers
      outputEl.select();
      document.execCommand("copy");
      const original = copyBtn.textContent;
      copyBtn.textContent = "Copied!";
      setTimeout(() => {
        copyBtn.textContent = original;
      }, 1500);
    }
  }

  // Event listeners
  decryptBtn.addEventListener("click", handleDecrypt);
  clearBtn.addEventListener("click", handleClear);
  copyBtn.addEventListener("click", handleCopy);

  inputEl.addEventListener("input", () => {
    updateCharCount(inputEl, inputCountEl);
    hideError();
  });

  // Allow Ctrl/Cmd + Enter to decrypt
  inputEl.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      handleDecrypt();
    }
  });

  // Initial state
  updateCharCount(inputEl, inputCountEl);
  updateCharCount(outputEl, outputCountEl);
  copyBtn.disabled = true;
})();