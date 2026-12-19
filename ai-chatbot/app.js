/* Z-H-H AI — App Logic
   Developer: Zeeshan Haider
*/
(function () {
  "use strict";

  const API_URL = "https://apisaqib.vercel.app/api/v1/1023?q=";

  const $ = (sel) => document.querySelector(sel);
  const loader = $("#loader");
  const welcome = $("#welcome");
  const messages = $("#messages");
  const composer = $("#composer");
  const input = $("#input");
  const sendBtn = $("#sendBtn");
  const newChatBtn = $("#newChatBtn");
  const clearBtn = $("#clearBtn");
  const devBtn = $("#devBtn");
  const devModal = $("#devModal");
  const closeDev = $("#closeDev");

  document.getElementById("year").textContent = new Date().getFullYear();

  // Hide loader after page ready
  window.addEventListener("load", () => {
    setTimeout(() => loader.classList.add("hide"), 1400);
  });

  // Auto-grow textarea
  input.addEventListener("input", () => {
    input.style.height = "auto";
    input.style.height = Math.min(input.scrollHeight, 180) + "px";
  });

  // Submit on Enter (Shift+Enter = newline)
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      composer.requestSubmit();
    }
  });

  // Suggestion chips
  document.querySelectorAll(".chip").forEach((c) => {
    c.addEventListener("click", () => {
      input.value = c.dataset.q;
      input.focus();
      composer.requestSubmit();
    });
  });

  // Detect RTL
  function isRTL(text) {
    return /[\u0590-\u05FF\u0600-\u06FF\u0700-\u074F\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(text);
  }

  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  }

  // Light markdown: **bold**, *italic*, `code`, line breaks
  function formatMarkdown(text) {
    let t = escapeHtml(text);
    t = t.replace(/```([\s\S]*?)```/g, (_, c) => `<pre style="background:rgba(0,0,0,.35);padding:10px 12px;border-radius:8px;overflow:auto;font-size:13px;border:1px solid rgba(255,255,255,.08);margin:8px 0"><code>${c}</code></pre>`);
    t = t.replace(/`([^`]+)`/g, '<code style="background:rgba(255,255,255,.08);padding:2px 6px;border-radius:5px;font-size:.92em">$1</code>');
    t = t.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    t = t.replace(/(^|\s)\*([^*\n]+)\*/g, "$1<em>$2</em>");
    return t;
  }

  function addMessage(role, text, opts = {}) {
    welcome.style.display = "none";
    messages.classList.add("active");

    const wrap = document.createElement("div");
    wrap.className = `msg ${role}`;
    const avatar = document.createElement("div");
    avatar.className = "avatar";
    avatar.textContent = role === "user" ? "You" : "Z";
    const bubble = document.createElement("div");
    bubble.className = "bubble" + (opts.error ? " error" : "");
    if (isRTL(text)) bubble.setAttribute("dir", "rtl");

    if (opts.typing) {
      bubble.innerHTML = '<div class="typing"><span></span><span></span><span></span></div>';
    } else {
      bubble.innerHTML = formatMarkdown(text);
    }

    wrap.appendChild(avatar);
    wrap.appendChild(bubble);
    messages.appendChild(wrap);
    wrap.scrollIntoView({ behavior: "smooth", block: "end" });
    return { wrap, bubble };
  }

  async function askAI(query) {
    const url = API_URL + encodeURIComponent(query);
    const res = await fetch(url, { method: "GET" });
    if (!res.ok) throw new Error(`Network error (${res.status})`);
    const data = await res.json();
    if (!data || !data.success) throw new Error("AI did not return a response.");
    return data.result || "(empty response)";
  }

  composer.addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;

    addMessage("user", text);
    input.value = "";
    input.style.height = "auto";
    sendBtn.disabled = true;

    const typing = addMessage("ai", "", { typing: true });

    try {
      const reply = await askAI(text);
      typing.bubble.classList.remove("error");
      if (isRTL(reply)) typing.bubble.setAttribute("dir", "rtl");
      // smooth reveal
      typing.bubble.innerHTML = "";
      const html = formatMarkdown(reply);
      // simple stream-like reveal
      const tmp = document.createElement("div");
      tmp.innerHTML = html;
      typing.bubble.appendChild(tmp);
      tmp.style.opacity = 0;
      tmp.style.transition = "opacity .35s ease";
      requestAnimationFrame(() => (tmp.style.opacity = 1));
    } catch (err) {
      typing.bubble.classList.add("error");
      typing.bubble.textContent = "⚠️ " + (err.message || "Something went wrong. Please try again.");
    } finally {
      sendBtn.disabled = false;
      input.focus();
    }
  });

  function resetChat() {
    messages.innerHTML = "";
    messages.classList.remove("active");
    welcome.style.display = "";
    input.value = "";
    input.focus();
  }
  newChatBtn.addEventListener("click", resetChat);
  clearBtn.addEventListener("click", resetChat);

  // Developer modal
  devBtn.addEventListener("click", () => devModal.classList.add("open"));
  closeDev.addEventListener("click", () => devModal.classList.remove("open"));
  devModal.addEventListener("click", (e) => {
    if (e.target === devModal) devModal.classList.remove("open");
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") devModal.classList.remove("open");
  });
})();
