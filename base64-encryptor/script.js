(function () {
  "use strict";

  const inputText = document.getElementById("inputText");
  const outputText = document.getElementById("outputText");
  const charCount = document.getElementById("charCount");
  const encryptBtn = document.getElementById("encryptBtn");
  const clearBtn = document.getElementById("clearBtn");
  const copyBtn = document.getElementById("copyBtn");
  const message = document.getElementById("message");

  function updateCharCount() {
    const count = inputText.value.length;
    charCount.textContent = count + (count === 1 ? " character" : " characters");
  }

  function showMessage(text, type) {
    message.textContent = text;
    message.className = "message" + (type ? " " + type : "");
  }

  function clearMessage() {
    message.textContent = "";
    message.className = "message";
  }

  function encryptToBase64() {
    const text = inputText.value;

    if (!text) {
      showMessage("Please enter some text to encrypt.", "error");
      outputText.value = "";
      copyBtn.disabled = true;
      return;
    }

    try {
      // Standard Base64 encoding (UTF-8 safe)
      const encoded = btoa(
        encodeURIComponent(text).replace(/%([0-9A-F]{2})/g, function (_, p1) {
          return String.fromCharCode("0x" + p1);
        })
      );
      outputText.value = encoded;
      copyBtn.disabled = false;
      showMessage("Text encrypted successfully.", "success");
    } catch (err) {
      outputText.value = "";
      copyBtn.disabled = true;
      showMessage("Encryption failed. Please try again.", "error");
    }
  }

  function clearAll() {
    inputText.value = "";
    outputText.value = "";
    copyBtn.disabled = true;
    updateCharCount();
    clearMessage();
    inputText.focus();
  }

  async function copyResult() {
    const result = outputText.value;
    if (!result) {
      showMessage("Nothing to copy.", "error");
      return;
    }

    try {
      await navigator.clipboard.writeText(result);
      showMessage("Result copied to clipboard.", "success");
    } catch (err) {
      // Fallback for older browsers
      outputText.select();
      try {
        document.execCommand("copy");
        showMessage("Result copied to clipboard.", "success");
      } catch (e) {
        showMessage("Copy failed. Please select and copy manually.", "error");
      }
    }
  }

  // Event listeners
  inputText.addEventListener("input", function () {
    updateCharCount();
    clearMessage();
  });

  encryptBtn.addEventListener("click", encryptToBase64);

  clearBtn.addEventListener("click", clearAll);

  copyBtn.addEventListener("click", copyResult);

  // Initial state
  updateCharCount();
  copyBtn.disabled = true;
})();