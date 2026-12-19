/* ===== Z-H-H Barcode Scanner — uses html5-qrcode ===== */
(function () {
  "use strict";
  document.documentElement.classList.remove("no-js");

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  // ---- Reveal animations ----
  const revealEls = $$(".reveal");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("in"));
  }
  setTimeout(() => revealEls.forEach((el) => el.classList.add("in")), 1500);

  const y = $("#year");
  if (y) y.textContent = new Date().getFullYear();

  // ---- Toast ----
  const toast = $("#toast");
  let toastTimer;
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 1800);
  }

  // ---- Stats counter ----
  const counters = $$("[data-count]");
  const counterIO = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const el = e.target;
        const target = parseInt(el.getAttribute("data-count"), 10) || 0;
        const dur = 1100;
        const start = performance.now();
        function tick(now) {
          const p = Math.min(1, (now - start) / dur);
          el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
          if (p < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
        counterIO.unobserve(el);
      });
    },
    { threshold: 0.4 }
  );
  counters.forEach((c) => counterIO.observe(c));

  // ---- Tabs ----
  const tabs = $$(".tab");
  const panels = $$(".panel");
  tabs.forEach((t) =>
    t.addEventListener("click", () => {
      tabs.forEach((x) => {
        x.classList.toggle("active", x === t);
        x.setAttribute("aria-selected", x === t ? "true" : "false");
      });
      const target = t.dataset.tab;
      panels.forEach((p) =>
        p.classList.toggle("hidden", p.dataset.panel !== target)
      );
      if (target !== "camera") stopCamera();
    })
  );

  // ---- History ----
  const HKEY = "zhh_scanner_history_v1";
  const historyList = $("#history");
  function loadHistory() {
    try { return JSON.parse(localStorage.getItem(HKEY) || "[]"); }
    catch { return []; }
  }
  function saveHistory(items) {
    try { localStorage.setItem(HKEY, JSON.stringify(items.slice(0, 50))); } catch {}
  }
  function addHistory(entry) {
    const items = loadHistory();
    if (items[0] && items[0].value === entry.value) return;
    items.unshift(entry);
    saveHistory(items);
    renderHistory();
  }
  function renderHistory() {
    if (!historyList) return;
    const items = loadHistory();
    historyList.innerHTML = "";
    if (!items.length) {
      const li = document.createElement("li");
      li.className = "empty";
      li.textContent = "No scans yet — your decoded codes will appear here.";
      historyList.appendChild(li);
      return;
    }
    items.forEach((it) => {
      const li = document.createElement("li");
      const t = document.createElement("span");
      t.className = "h-type"; t.textContent = it.type || "TEXT";
      const v = document.createElement("span");
      v.className = "h-val"; v.title = it.value; v.textContent = it.value;
      const time = document.createElement("span");
      time.className = "h-time"; time.textContent = new Date(it.ts).toLocaleString();
      li.appendChild(t); li.appendChild(v); li.appendChild(time);
      historyList.appendChild(li);
    });
  }
  renderHistory();

  $("#clearHistoryBtn")?.addEventListener("click", () => {
    saveHistory([]); renderHistory(); showToast("History cleared");
  });
  $("#exportHistoryBtn")?.addEventListener("click", () => {
    const data = JSON.stringify(loadHistory(), null, 2);
    const blob = new Blob([data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "zhh-scan-history.json"; a.click();
    URL.revokeObjectURL(url);
  });

  // ---- Result rendering ----
  const resultEl = $("#result");
  function detectKind(text) {
    if (!text) return { type: "TEXT", actions: [] };
    const t = text.trim();
    if (/^https?:\/\//i.test(t))
      return { type: "URL", actions: [{ label: "Open link", href: t, target: "_blank" }] };
    if (/^WIFI:/i.test(t)) return { type: "WI-FI", actions: [] };
    if (/^mailto:/i.test(t)) return { type: "EMAIL", actions: [{ label: "Send email", href: t }] };
    if (/^tel:/i.test(t)) return { type: "PHONE", actions: [{ label: "Call number", href: t }] };
    if (/^smsto:/i.test(t)) return { type: "SMS", actions: [] };
    if (/^BEGIN:VCARD/i.test(t)) return { type: "CONTACT", actions: [] };
    if (/^geo:/i.test(t))
      return { type: "LOCATION", actions: [{ label: "Open map", href: t, target: "_blank" }] };
    if (/^[0-9]{8,14}$/.test(t)) return { type: "PRODUCT", actions: [] };
    return { type: "TEXT", actions: [] };
  }
  function renderResult(text, format) {
    const kind = detectKind(text);
    resultEl.innerHTML = "";
    const meta = document.createElement("div"); meta.className = "meta";
    const c1 = document.createElement("span"); c1.className = "chip"; c1.textContent = (format || "DECODED").toString();
    meta.appendChild(c1);
    const c2 = document.createElement("span"); c2.className = "chip alt"; c2.textContent = kind.type;
    meta.appendChild(c2);
    resultEl.appendChild(meta);

    const val = document.createElement("div");
    val.className = "value"; val.textContent = text;
    resultEl.appendChild(val);

    const actions = document.createElement("div"); actions.className = "actions";
    const copyBtn = document.createElement("button");
    copyBtn.className = "btn btn-primary"; copyBtn.textContent = "📋 Copy";
    copyBtn.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(text); showToast("Copied to clipboard"); }
      catch { showToast("Copy failed"); }
    });
    actions.appendChild(copyBtn);

    kind.actions.forEach((a) => {
      const link = document.createElement("a");
      link.className = "btn btn-ghost"; link.textContent = a.label; link.href = a.href;
      if (a.target) { link.target = a.target; link.rel = "noopener"; }
      actions.appendChild(link);
    });

    if (navigator.share) {
      const shareBtn = document.createElement("button");
      shareBtn.className = "btn btn-ghost"; shareBtn.textContent = "↗ Share";
      shareBtn.addEventListener("click", () => {
        navigator.share({ title: "Z-H-H Scanner", text }).catch(() => {});
      });
      actions.appendChild(shareBtn);
    }
    resultEl.appendChild(actions);

    addHistory({ value: text, type: kind.type, format: format || "", ts: Date.now() });
  }

  // ---- html5-qrcode setup ----
  // We host a hidden #reader div for the camera; we keep our nice styled <video> for the laser overlay.
  // html5-qrcode requires its own container, so we hide ours and use it via a wrapper div.
  function ensureReaderDiv() {
    let div = document.getElementById("reader");
    if (!div) {
      div = document.createElement("div");
      div.id = "reader";
      div.style.cssText = "position:absolute;inset:0;width:100%;height:100%;";
      const viewport = document.querySelector(".viewport");
      // hide our placeholder <video>; html5-qrcode injects its own
      const v = document.getElementById("video");
      if (v) v.style.display = "none";
      viewport && viewport.insertBefore(div, viewport.firstChild);
      // Tame the html5-qrcode UI inside our viewport
      const style = document.createElement("style");
      style.textContent = `
        #reader { background:#000; }
        #reader video { width:100% !important; height:100% !important; object-fit:cover !important; display:block !important; }
        #reader__dashboard, #reader__header_message, #reader__status_span, #reader__dashboard_section { display:none !important; }
        #reader__scan_region { background:transparent !important; padding:0 !important; }
        #reader__scan_region img { display:none !important; }
      `;
      document.head.appendChild(style);
    }
    return div;
  }

  let h5qr = null;
  let h5qrRunning = false;
  let lastResult = "";
  let lastResultAt = 0;
  let cameras = [];

  function ensureH5() {
    if (h5qr) return h5qr;
    if (typeof window.Html5Qrcode !== "function") return null;
    ensureReaderDiv();
    h5qr = new window.Html5Qrcode("reader", { verbose: false });
    return h5qr;
  }

  // ---- Camera ----
  const video = $("#video");
  const cameraSelect = $("#cameraSelect");
  const startBtn = $("#startBtn");
  const stopBtn = $("#stopBtn");
  const torchBtn = $("#torchBtn");
  const camHint = $("#cam-hint");

  async function listCameras() {
    if (!window.Html5Qrcode || !window.Html5Qrcode.getCameras) return [];
    try {
      cameras = await window.Html5Qrcode.getCameras();
    } catch (e) {
      cameras = [];
    }
    cameraSelect.innerHTML = "";
    cameras.forEach((d, i) => {
      const opt = document.createElement("option");
      opt.value = d.id;
      opt.textContent = d.label || `Camera ${i + 1}`;
      cameraSelect.appendChild(opt);
    });
    const back = cameras.find((d) => /back|rear|environment/i.test(d.label || ""));
    if (back) cameraSelect.value = back.id;
    return cameras;
  }

  function onScanSuccess(decodedText, decodedResult) {
    const now = Date.now();
    if (decodedText && (decodedText !== lastResult || now - lastResultAt > 1500)) {
      lastResult = decodedText;
      lastResultAt = now;
      const fmt =
        (decodedResult &&
          decodedResult.result &&
          decodedResult.result.format &&
          (decodedResult.result.format.formatName || String(decodedResult.result.format))) ||
        "BARCODE";
      renderResult(decodedText, String(fmt));
      flashSuccess();
    }
  }
  function onScanFailure(_err) { /* ignore continuous misses */ }

  async function startCamera() {
    const inst = ensureH5();
    if (!inst) { showToast("Scanner library failed to load"); return; }
    try {
      camHint.textContent = "Starting camera…";
      startBtn.disabled = true;
      if (!cameras.length) await listCameras();
      const camId = cameraSelect.value || (cameras[0] && cameras[0].id) || { facingMode: "environment" };
      const config = {
        fps: 15,
        qrbox: (w, h) => {
          const min = Math.min(w, h);
          const size = Math.floor(min * 0.7);
          return { width: size, height: size };
        },
        aspectRatio: 1.333,
        disableFlip: false,
      };
      await inst.start(camId, config, onScanSuccess, onScanFailure);
      h5qrRunning = true;
      stopBtn.disabled = false;
      torchBtn.disabled = !canTorch();
      camHint.textContent = "Point at a barcode or QR code";
    } catch (err) {
      console.warn("Camera start failed:", err);
      camHint.textContent = "Camera blocked. Allow access in browser settings.";
      showToast("Could not start camera");
      startBtn.disabled = false;
    }
  }

  async function stopCamera() {
    if (!h5qr || !h5qrRunning) return;
    try { await h5qr.stop(); } catch {}
    try { await h5qr.clear(); } catch {}
    h5qrRunning = false;
    startBtn.disabled = false;
    stopBtn.disabled = true;
    torchBtn.disabled = true;
    if (camHint) camHint.textContent = "Camera stopped";
  }

  function getActiveTrack() {
    const v = document.querySelector("#reader video");
    if (!v || !v.srcObject || !v.srcObject.getVideoTracks) return null;
    return v.srcObject.getVideoTracks()[0] || null;
  }
  function canTorch() {
    const track = getActiveTrack();
    if (!track || !track.getCapabilities) return false;
    const caps = track.getCapabilities();
    return !!caps.torch;
  }
  let torchOn = false;
  async function toggleTorch() {
    const track = getActiveTrack();
    if (!track) return;
    try {
      torchOn = !torchOn;
      await track.applyConstraints({ advanced: [{ torch: torchOn }] });
      torchBtn.textContent = torchOn ? "🔦 Torch on" : "🔦 Torch";
    } catch {
      showToast("Torch unsupported");
    }
  }
  function flashSuccess() {
    const card = $(".scan-card"); if (!card) return;
    card.animate(
      [
        { boxShadow: "0 0 0 0 rgba(0,230,168,.0), var(--shadow-lg)" },
        { boxShadow: "0 0 0 8px rgba(0,230,168,.35), var(--shadow-lg)" },
        { boxShadow: "0 0 0 0 rgba(0,230,168,.0), var(--shadow-lg)" },
      ],
      { duration: 600, easing: "ease-out" }
    );
  }

  startBtn?.addEventListener("click", async () => {
    await ensureCameras();
    startCamera();
  });
  stopBtn?.addEventListener("click", stopCamera);
  torchBtn?.addEventListener("click", toggleTorch);
  cameraSelect?.addEventListener("change", async () => {
    if (h5qrRunning) { await stopCamera(); startCamera(); }
  });
  let camerasLoaded = false;
  async function ensureCameras() {
    if (camerasLoaded) return;
    camerasLoaded = true;
    try { await listCameras(); } catch {}
  }
  cameraSelect?.addEventListener("focus", ensureCameras, { once: true });

  // ---- Image decoding ----
  const fileInput = $("#fileInput");
  const dropzone = $("#dropzone");
  const preview = $("#preview");
  const decodeImageBtn = $("#decodeImageBtn");
  const clearImageBtn = $("#clearImageBtn");
  let pendingFile = null;

  function setFile(file) {
    pendingFile = file || null;
    if (!file) {
      preview.classList.remove("show");
      preview.src = "";
      decodeImageBtn.disabled = true;
      clearImageBtn.disabled = true;
      return;
    }
    const url = URL.createObjectURL(file);
    preview.src = url;
    preview.classList.add("show");
    decodeImageBtn.disabled = false;
    clearImageBtn.disabled = false;
  }

  fileInput?.addEventListener("change", (e) => {
    const f = e.target.files && e.target.files[0];
    if (f) setFile(f);
  });
  ["dragenter", "dragover"].forEach((evt) =>
    dropzone?.addEventListener(evt, (e) => { e.preventDefault(); dropzone.classList.add("dragover"); })
  );
  ["dragleave", "drop"].forEach((evt) =>
    dropzone?.addEventListener(evt, (e) => { e.preventDefault(); dropzone.classList.remove("dragover"); })
  );
  dropzone?.addEventListener("drop", (e) => {
    const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) setFile(f);
  });
  clearImageBtn?.addEventListener("click", () => setFile(null));

  decodeImageBtn?.addEventListener("click", async () => {
    if (!pendingFile) return;
    // For file scanning we use a separate Html5Qrcode instance with a hidden container
    if (typeof window.Html5Qrcode !== "function") {
      showToast("Scanner library failed to load"); return;
    }
    let fileScanner;
    try {
      decodeImageBtn.disabled = true;
      decodeImageBtn.textContent = "Decoding…";

      let host = document.getElementById("file-reader");
      if (!host) {
        host = document.createElement("div");
        host.id = "file-reader";
        host.style.cssText = "position:absolute;left:-9999px;top:-9999px;width:1px;height:1px;overflow:hidden;";
        document.body.appendChild(host);
      }
      fileScanner = new window.Html5Qrcode("file-reader", { verbose: false });
      const decodedText = await fileScanner.scanFile(pendingFile, /*showImage*/ false);
      renderResult(decodedText, "DECODED");
      flashSuccess();
    } catch (err) {
      console.warn("Image decode failed:", err);
      resultEl.innerHTML = '<div class="result-empty">No barcode found in this image. Try a clearer photo.</div>';
      showToast("No barcode detected");
    } finally {
      try { fileScanner && fileScanner.clear(); } catch {}
      decodeImageBtn.disabled = false;
      decodeImageBtn.textContent = "Decode image";
    }
  });

  window.addEventListener("pagehide", stopCamera);
})();
