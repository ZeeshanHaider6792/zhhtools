/* ============================================================
   Z-H-H TikTok Downloader — Main Application Logic
   Developer: Zeeshan Haider
   ============================================================ */

(function () {
  "use strict";

  /* ---- DOM References ---- */
  const urlInput = document.getElementById("urlInput");
  const downloadBtn = document.getElementById("downloadBtn");
  const pasteBtn = document.getElementById("pasteBtn");
  const loadingState = document.getElementById("loadingState");
  const errorState = document.getElementById("errorState");
  const errorMsg = document.getElementById("errorMsg");
  const resultSection = document.getElementById("resultSection");
  const videoThumb = document.getElementById("videoThumb");
  const videoTitle = document.getElementById("videoTitle");
  const videoAuthor = document.getElementById("videoAuthor");
  const videoDuration = document.getElementById("videoDuration");
  const hdBtn = document.getElementById("hdBtn");
  const nowmBtn = document.getElementById("nowmBtn");
  const audioBtn = document.getElementById("audioBtn");
  const resetBtn = document.getElementById("resetBtn");
  const toast = document.getElementById("toast");
  const hamburger = document.getElementById("hamburger");
  const mobileMenu = document.getElementById("mobileMenu");

  /* ---- State ---- */
  let videoData = null;
  let isLoading = false;

  /* ---- API Endpoints (RapidAPI) ---- */
  // Using tikwm.com public API — no key needed, CORS-friendly
  const TIKWM_API = "https://www.tikwm.com/api/";

  /* ---- Utility: Show Toast ---- */
  function showToast(title, message) {
    const strongEl = toast.querySelector("strong");
    const spanEl = toast.querySelector("span");
    if (strongEl) strongEl.textContent = title;
    if (spanEl) spanEl.textContent = message;
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 3500);
  }

  /* ---- Utility: Format Duration ---- */
  function formatDuration(seconds) {
    if (!seconds) return "N/A";
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
  }

  /* ---- Utility: Clean TikTok URL ---- */
  function cleanUrl(url) {
    try {
      url = url.trim();
      // Handle shortened URLs and vm.tiktok.com
      if (!url.startsWith("http")) url = "https://" + url;
      return url;
    } catch (e) {
      return url.trim();
    }
  }

  /* ---- Utility: Validate TikTok URL ---- */
  function isValidTikTokUrl(url) {
    const patterns = [
      /tiktok\.com\/@[\w.]+\/video\/\d+/i,
      /vm\.tiktok\.com\/[\w]+/i,
      /vt\.tiktok\.com\/[\w]+/i,
      /tiktok\.com\/t\/[\w]+/i,
      /m\.tiktok\.com\/v\/\d+/i,
    ];
    return patterns.some((p) => p.test(url));
  }

  /* ---- UI State Helpers ---- */
  function showLoading() {
    loadingState.style.display = "block";
    errorState.style.display = "none";
    resultSection.style.display = "none";
    downloadBtn.disabled = true;
  }

  function showError(msg) {
    loadingState.style.display = "none";
    errorState.style.display = "block";
    resultSection.style.display = "none";
    errorMsg.textContent = msg;
    downloadBtn.disabled = false;
    isLoading = false;
  }

  function showResult() {
    loadingState.style.display = "none";
    errorState.style.display = "none";
    resultSection.style.display = "block";
    downloadBtn.disabled = false;
    isLoading = false;
  }

  function resetUI() {
    loadingState.style.display = "none";
    errorState.style.display = "none";
    resultSection.style.display = "none";
    downloadBtn.disabled = false;
    isLoading = false;
    videoData = null;
    urlInput.value = "";
    urlInput.focus();
  }

  /* ---- Fetch Video Info via tikwm.com ---- */
  async function fetchVideoInfo(url) {
    // tikwm.com is a reliable public TikTok API with CORS support
    const apiUrl = `${TIKWM_API}?url=${encodeURIComponent(url)}&hd=1`;

    const response = await fetch(apiUrl, {
      method: "GET",
      headers: {
        "Accept": "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(`Server error: ${response.status}`);
    }

    const json = await response.json();

    if (json.code !== 0 || !json.data) {
      throw new Error(
        json.msg || "Could not fetch video. Please check the URL and try again."
      );
    }

    return json.data;
  }

  /* ---- Main Download Handler ---- */
  async function handleDownload() {
    if (isLoading) return;

    const url = cleanUrl(urlInput.value);

    if (!url) {
      showError("Please paste a TikTok video link first.");
      errorState.style.display = "block";
      return;
    }

    if (!isValidTikTokUrl(url)) {
      showError(
        "Invalid TikTok URL. Please paste a valid TikTok video link (e.g., https://www.tiktok.com/@user/video/...)"
      );
      errorState.style.display = "block";
      return;
    }

    isLoading = true;
    showLoading();

    try {
      const data = await fetchVideoInfo(url);
      videoData = data;

      // Populate video info
      videoTitle.textContent = data.title || "TikTok Video";
      videoAuthor.innerHTML = `<i class="fas fa-user"></i> @${data.author?.unique_id || data.author?.nickname || "Unknown"}`;
      videoDuration.innerHTML = `<i class="fas fa-clock"></i> ${formatDuration(data.duration)}`;

      // Set thumbnail
      if (data.cover || data.origin_cover) {
        videoThumb.src = data.cover || data.origin_cover;
        videoThumb.onerror = () => {
          videoThumb.src = "https://via.placeholder.com/90x120/1a1a2e/6c63ff?text=TT";
        };
      }

      // Check and toggle availability
      hdBtn.disabled = !data.hdplay && !data.play;
      nowmBtn.disabled = !data.play && !data.wmplay;
      audioBtn.disabled = !data.music;

      showResult();
    } catch (err) {
      console.error("Fetch error:", err);
      showError(
        err.message || "Failed to fetch video. Please check the URL and try again."
      );
    }
  }

  /* ---- Trigger File Download ---- */
  function triggerDownload(downloadUrl, filename) {
    if (!downloadUrl) {
      showToast("Not Available", "This format is not available for this video.");
      return;
    }

    // For direct download, use anchor with download attribute
    const a = document.createElement("a");
    a.href = downloadUrl;
    a.download = filename;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    showToast("Download Started", `Downloading ${filename}...`);
  }

  /* ---- Download Option Handlers ---- */
  function downloadHD() {
    if (!videoData) return;
    const url = videoData.hdplay || videoData.play;
    const filename = `zhh_hd_${videoData.id || Date.now()}.mp4`;
    triggerDownload(url, filename);
  }

  function downloadNoWatermark() {
    if (!videoData) return;
    // play = no watermark, wmplay = with watermark
    const url = videoData.play || videoData.wmplay;
    const filename = `zhh_nowm_${videoData.id || Date.now()}.mp4`;
    triggerDownload(url, filename);
  }

  function downloadAudio() {
    if (!videoData) return;
    const url = videoData.music || videoData.music_info?.play_url;
    const filename = `zhh_audio_${videoData.id || Date.now()}.mp3`;
    triggerDownload(url, filename);
  }

  /* ---- Paste Button ---- */
  async function handlePaste() {
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        const text = await navigator.clipboard.readText();
        urlInput.value = text.trim();
        urlInput.focus();
      } else {
        urlInput.focus();
        document.execCommand("paste");
      }
    } catch (err) {
      urlInput.focus();
    }
  }

  /* ---- Mobile Menu Toggle ---- */
  function toggleMobileMenu() {
    mobileMenu.classList.toggle("open");
  }

  /* ---- Close mobile menu on link click ---- */
  document.querySelectorAll(".mobile-link").forEach((link) => {
    link.addEventListener("click", () => {
      mobileMenu.classList.remove("open");
    });
  });

  /* ---- FAQ Accordion ---- */
  function initFAQ() {
    document.querySelectorAll(".faq-item").forEach((item) => {
      const question = item.querySelector(".faq-question");
      question.addEventListener("click", () => {
        const isOpen = item.classList.contains("open");
        // Close all
        document.querySelectorAll(".faq-item").forEach((i) =>
          i.classList.remove("open")
        );
        // Toggle current
        if (!isOpen) item.classList.add("open");
      });
    });
  }

  /* ---- Scroll Reveal ---- */
  function initScrollReveal() {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("animate-in");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -40px 0px" }
    );

    document
      .querySelectorAll(".step-card, .feature-card, .faq-item")
      .forEach((el) => {
        el.style.opacity = "0";
        observer.observe(el);
      });
  }

  /* ---- Particle Background ---- */
  function initParticles() {
    const container = document.getElementById("particles");
    if (!container) return;
    const count = 30;
    for (let i = 0; i < count; i++) {
      const p = document.createElement("div");
      p.style.cssText = `
        position:absolute;
        width:${Math.random() * 3 + 1}px;
        height:${Math.random() * 3 + 1}px;
        background:rgba(108,99,255,${Math.random() * 0.4 + 0.05});
        border-radius:50%;
        left:${Math.random() * 100}%;
        top:${Math.random() * 100}%;
        animation:particleFloat ${Math.random() * 20 + 15}s linear infinite;
        animation-delay:-${Math.random() * 20}s;
      `;
      container.appendChild(p);
    }

    const style = document.createElement("style");
    style.textContent = `
      @keyframes particleFloat {
        0% { transform: translateY(0) translateX(0); opacity: 0; }
        10% { opacity: 1; }
        90% { opacity: 1; }
        100% { transform: translateY(-100vh) translateX(${Math.random() > 0.5 ? "" : "-"}${Math.floor(Math.random() * 100)}px); opacity: 0; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ---- URL Input — Enter key support ---- */
  urlInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") handleDownload();
  });

  /* ---- Event Listeners ---- */
  downloadBtn.addEventListener("click", handleDownload);
  pasteBtn.addEventListener("click", handlePaste);
  hdBtn.addEventListener("click", downloadHD);
  nowmBtn.addEventListener("click", downloadNoWatermark);
  audioBtn.addEventListener("click", downloadAudio);
  resetBtn.addEventListener("click", resetUI);
  hamburger.addEventListener("click", toggleMobileMenu);

  /* ---- Init ---- */
  initFAQ();
  initScrollReveal();
  initParticles();

  /* ---- Auto-fill from URL hash (share feature) ---- */
  const hashUrl = window.location.hash.replace("#url=", "");
  if (hashUrl && isValidTikTokUrl(decodeURIComponent(hashUrl))) {
    urlInput.value = decodeURIComponent(hashUrl);
  }

  /* ---- Auto-detect clipboard on page focus ---- */
  window.addEventListener("focus", async () => {
    if (urlInput.value) return;
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        const text = await navigator.clipboard.readText();
        if (text && isValidTikTokUrl(text.trim())) {
          urlInput.value = text.trim();
        }
      }
    } catch (e) {
      // Clipboard access denied — silently ignore
    }
  });
})();
