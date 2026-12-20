/* ==========================================================================
   ZHH WhatsApp Chat Link Generator — script.js
   Vanilla JavaScript only. No dependencies.
   Sections: utilities, theme, navigation, generator, history, UI extras.
   ========================================================================== */
(function () {
  "use strict";

  /* ------------------------------ Utilities ------------------------------ */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const STORE = { theme: "zhh-theme", history: "zhh-history" };

  const icons = {
    ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 13 4 4L19 7"/></svg>',
    err: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16.5v.01"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5v.01"/></svg>',
  };

  const read = (key, fallback) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  };
  const write = (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (_) {
      /* storage unavailable — app still works in-memory */
    }
  };

  /* -------------------------------- Toasts ------------------------------- */
  const toastRoot = $("#toasts");
  function toast(message, kind = "ok") {
    const el = document.createElement("div");
    el.className = "toast toast--" + kind;
    el.setAttribute("role", "status");
    el.innerHTML = (icons[kind] || icons.info) + "<span></span>";
    $("span", el).textContent = message;
    toastRoot.appendChild(el);
    setTimeout(() => {
      el.classList.add("is-out");
      el.addEventListener("animationend", () => el.remove(), { once: true });
    }, 2600);
  }

  /* ----------------------------- Ripple effect --------------------------- */
  document.addEventListener("pointerdown", (e) => {
    const btn = e.target.closest(".btn");
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const span = document.createElement("span");
    span.className = "ripple";
    span.style.cssText =
      "width:" + size + "px;height:" + size + "px;left:" +
      (e.clientX - rect.left - size / 2) + "px;top:" + (e.clientY - rect.top - size / 2) + "px";
    btn.appendChild(span);
    span.addEventListener("animationend", () => span.remove(), { once: true });
  });

  /* --------------------------------- Theme ------------------------------- */
  const html = document.documentElement;
  function applyTheme(theme) {
    html.setAttribute("data-theme", theme);
    write(STORE.theme, theme);
    $$(".theme-toggle").forEach((b) =>
      b.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode")
    );
  }
  applyTheme(read(STORE.theme, window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  $$(".theme-toggle").forEach((btn) =>
    btn.addEventListener("click", () => {
      const next = html.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next);
      toast(next === "dark" ? "Dark mode on" : "Light mode on", "info");
    })
  );

  /* ------------------------------ Navigation ----------------------------- */
  const nav = $("#nav");
  const drawer = $("#navDrawer");
  const burger = $("#navBurger");
  burger.addEventListener("click", () => {
    const open = drawer.classList.toggle("is-open");
    burger.setAttribute("aria-expanded", String(open));
  });
  $$("#navDrawer a").forEach((a) =>
    a.addEventListener("click", () => {
      drawer.classList.remove("is-open");
      burger.setAttribute("aria-expanded", "false");
    })
  );

  const toTop = $("#toTop");
  const onScroll = () => {
    nav.classList.toggle("is-stuck", window.scrollY > 8);
    toTop.classList.toggle("is-shown", window.scrollY > 420);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  toTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

  /* --------------------------- Reveal animations ------------------------- */
  const io = "IntersectionObserver" in window
    ? new IntersectionObserver(
        (entries) =>
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-in");
              io.unobserve(entry.target);
            }
          }),
        { threshold: 0.12 }
      )
    : null;
  $$(".reveal").forEach((el) => (io ? io.observe(el) : el.classList.add("is-in")));

  /* ---------------------------- FAQ accordion ---------------------------- */
  $$(".acc").forEach((acc) => {
    const btn = $(".acc__btn", acc);
    const panel = $(".acc__panel", acc);
    btn.addEventListener("click", () => {
      const open = acc.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", String(open));
      panel.style.maxHeight = open ? panel.scrollHeight + "px" : "0px";
    });
  });

  /* ------------------------------ Generator ------------------------------ */
  const form = $("#genForm");
  const codeSel = $("#countryCode");
  const phoneInput = $("#phone");
  const messageInput = $("#message");
  const counter = $("#counter");
  const previewOut = $("#previewLink");
  const skeleton = $("#skeleton");
  const output = $("#output");
  const linkInput = $("#generatedLink");
  const phoneControl = $("#phoneControl");
  const phoneError = $("#phoneError");

  /** Strip everything that is not a digit. */
  const sanitizePhone = (value) => value.replace(/\D+/g, "").replace(/^0+/, "");

  /** Build the final wa.me link from current field values. */
  function buildLink() {
    const digits = codeSel.value.replace(/\D+/g, "") + sanitizePhone(phoneInput.value);
    const base = "https://wa.me/" + digits;
    const msg = messageInput.value.trim();
    return msg ? base + "?text=" + encodeURIComponent(msg) : base;
  }

  function setError(message) {
    phoneError.textContent = message;
    phoneError.classList.toggle("is-shown", Boolean(message));
    phoneControl.classList.toggle("is-invalid", Boolean(message));
    phoneInput.setAttribute("aria-invalid", message ? "true" : "false");
  }

  function updatePreview() {
    const digits = sanitizePhone(phoneInput.value);
    counter.textContent = messageInput.value.length + " / 1000";
    previewOut.textContent = digits
      ? buildLink()
      : "https://wa.me/" + codeSel.value.replace(/\D+/g, "") + "…";
  }

  // Live sanitising + preview while typing.
  phoneInput.addEventListener("input", () => {
    const clean = sanitizePhone(phoneInput.value);
    if (clean !== phoneInput.value) phoneInput.value = clean;
    if (clean) setError("");
    updatePreview();
  });
  messageInput.addEventListener("input", updatePreview);
  codeSel.addEventListener("change", updatePreview);
  updatePreview();

  function validate() {
    if (!codeSel.value) {
      setError("Please select a country code.");
      return false;
    }
    const digits = sanitizePhone(phoneInput.value);
    if (!digits) {
      setError("Phone number is required.");
      phoneInput.focus();
      return false;
    }
    if (digits.length < 6 || digits.length > 14) {
      setError("Enter a valid phone number (6–14 digits).");
      phoneInput.focus();
      return false;
    }
    setError("");
    return true;
  }

  function showOutput(url) {
    linkInput.value = url;
    output.classList.add("is-shown");
    output.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!validate()) {
      toast("Please fix the highlighted field", "err");
      return;
    }
    const url = buildLink();
    const submitBtn = $("#generateBtn");
    submitBtn.disabled = true;
    output.classList.remove("is-shown");
    skeleton.classList.add("is-shown");

    // Short simulated processing window so the skeleton reads intentionally.
    setTimeout(() => {
      skeleton.classList.remove("is-shown");
      submitBtn.disabled = false;
      showOutput(url);
      addToHistory(url);
      toast("WhatsApp link generated", "ok");
    }, 550);
  });

  /* --------------------------- Output actions ---------------------------- */
  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const tmp = document.createElement("textarea");
        tmp.value = text;
        tmp.setAttribute("readonly", "");
        tmp.style.cssText = "position:fixed;opacity:0";
        document.body.appendChild(tmp);
        tmp.select();
        document.execCommand("copy");
        tmp.remove();
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  $("#copyBtn").addEventListener("click", async (e) => {
    const ok = await copyText(linkInput.value);
    e.currentTarget.classList.add("copied");
    setTimeout(() => e.currentTarget.classList.remove("copied"), 500);
    toast(ok ? "Link copied to clipboard" : "Copy failed — select and copy manually", ok ? "ok" : "err");
  });

  $("#openBtn").addEventListener("click", () => {
    window.open(linkInput.value, "_blank", "noopener");
  });

  $("#shareBtn").addEventListener("click", async () => {
    const url = linkInput.value;
    if (navigator.share) {
      try {
        await navigator.share({ title: "WhatsApp Chat Link", text: "Chat with me on WhatsApp", url });
        return;
      } catch (_) {
        return; // user dismissed the share sheet
      }
    }
    const ok = await copyText(url);
    toast(ok ? "Sharing not supported — link copied instead" : "Sharing unavailable", ok ? "info" : "err");
  });

  $("#againBtn").addEventListener("click", () => {
    output.classList.remove("is-shown");
    phoneInput.value = "";
    messageInput.value = "";
    setError("");
    updatePreview();
    phoneInput.focus();
    $("#generator").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  /* ------------------------------- History ------------------------------- */
  const listEl = $("#historyList");
  const emptyEl = $("#historyEmpty");
  const searchInput = $("#historySearch");
  let history = read(STORE.history, []);

  function addToHistory(url) {
    history = history.filter((item) => item.url !== url);
    history.unshift({
      url: url,
      number: "+" + codeSel.value.replace(/\D+/g, "") + " " + sanitizePhone(phoneInput.value),
      fav: false,
      at: Date.now(),
    });
    history = history.slice(0, 30);
    write(STORE.history, history);
    renderHistory();
  }

  function historyRow(item) {
    const row = document.createElement("article");
    row.className = "hist";
    row.innerHTML =
      '<div class="hist__body"><div class="hist__num"></div><div class="hist__url"></div></div>' +
      '<div class="hist__tools">' +
      '<button class="icon-btn" data-act="fav" aria-label="Toggle favorite"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 4 2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.6-4.8 2.6.9-5.4L4.2 9.7l5.4-.8Z"/></svg></button>' +
      '<button class="icon-btn" data-act="copy" aria-label="Copy link"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="3"/><path d="M15 5H7a2 2 0 0 0-2 2v8"/></svg></button>' +
      '<button class="icon-btn" data-act="open" aria-label="Open link"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 5h5v5M19 5l-8 8M18 14v4a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/></svg></button>' +
      '<button class="icon-btn" data-act="del" aria-label="Delete entry"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 7h14M9 7V5h6v2M7 7l1 12h8l1-12"/></svg></button>' +
      "</div>";
    $(".hist__num", row).textContent = item.number;
    $(".hist__url", row).textContent = item.url;
    const favBtn = $('[data-act="fav"]', row);
    if (item.fav) favBtn.classList.add("is-fav");

    row.addEventListener("click", async (e) => {
      const act = e.target.closest("[data-act]");
      if (!act) return;
      const type = act.dataset.act;
      if (type === "fav") {
        item.fav = !item.fav;
        write(STORE.history, history);
        renderHistory();
        toast(item.fav ? "Added to favorites" : "Removed from favorites", "info");
      } else if (type === "copy") {
        const ok = await copyText(item.url);
        toast(ok ? "Link copied" : "Copy failed", ok ? "ok" : "err");
      } else if (type === "open") {
        window.open(item.url, "_blank", "noopener");
      } else if (type === "del") {
        history = history.filter((h) => h.url !== item.url);
        write(STORE.history, history);
        renderHistory();
        toast("Entry removed", "info");
      }
    });
    return row;
  }

  function renderHistory() {
    const term = searchInput.value.trim().toLowerCase();
    const rows = history
      .filter((item) => !term || item.url.toLowerCase().includes(term) || item.number.toLowerCase().includes(term))
      .sort((a, b) => Number(b.fav) - Number(a.fav) || b.at - a.at);

    listEl.innerHTML = "";
    if (!rows.length) {
      emptyEl.style.display = "block";
      $("#emptyText").textContent = history.length
        ? "No saved link matches your search."
        : "Your generated links will appear here, stored privately in this browser.";
      return;
    }
    emptyEl.style.display = "none";
    const frag = document.createDocumentFragment();
    rows.forEach((item) => frag.appendChild(historyRow(item)));
    listEl.appendChild(frag);
  }

  searchInput.addEventListener("input", renderHistory);
  $("#clearHistory").addEventListener("click", () => {
    if (!history.length) {
      toast("History is already empty", "info");
      return;
    }
    history = [];
    write(STORE.history, history);
    renderHistory();
    toast("History cleared", "ok");
  });
  renderHistory();

  /* -------------------------- Keyboard shortcuts ------------------------- */
  document.addEventListener("keydown", (e) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      form.requestSubmit();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      phoneInput.focus();
    } else if (!typing && e.key === "/") {
      e.preventDefault();
      searchInput.focus();
    } else if (e.key === "Escape") {
      drawer.classList.remove("is-open");
      burger.setAttribute("aria-expanded", "false");
    }
  });

  /* --------------------------- Floating action --------------------------- */
  $("#fabGenerate").addEventListener("click", () => {
    $("#generator").scrollIntoView({ behavior: "smooth", block: "start" });
    phoneInput.focus({ preventScroll: true });
  });

  /* -------------------------- ZIP Download ------------------------------ */
  async function downloadAsZip() {
    if (typeof JSZip === "undefined") {
      toast("Downloader library not loaded yet", "err");
      return;
    }
    const btn = $("#downloadZip");
    const originalHtml = btn.innerHTML;
    btn.disabled = true;
    btn.textContent = "Preparing ZIP...";
    
    try {
      const zip = new JSZip();
      
      // Fetch current files to ensure we have latest content
      const [htmlRes, cssRes, jsRes] = await Promise.all([
        fetch("index.html"),
        fetch("style.css"),
        fetch("script.js")
      ]);
      
      const htmlText = await htmlRes.text();
      const cssText = await cssRes.text();
      const jsText = await jsRes.text();
      
      // Remove the JSZip script tag from the downloaded HTML to keep it clean if desired,
      // or just keep it for functionality. We'll keep it.
      
      zip.file("index.html", htmlText);
      zip.file("style.css", cssText);
      zip.file("script.js", jsText);
      
      const content = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(content);
      const a = document.createElement("a");
      a.href = url;
      a.download = "zhh-whatsapp-generator.zip";
      a.click();
      URL.revokeObjectURL(url);
      
      toast("Source code ZIP downloaded", "ok");
    } catch (err) {
      console.error(err);
      toast("Failed to generate ZIP", "err");
    } finally {
      btn.disabled = false;
      btn.innerHTML = originalHtml;
    }
  }

  $("#downloadZip").addEventListener("click", downloadAsZip);

  $("#year").textContent = new Date().getFullYear();
})();
