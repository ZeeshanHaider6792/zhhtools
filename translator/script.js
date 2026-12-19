/* ==========================================================================
   ZHH Tools — script.js
   Vanilla JS. No dependencies, no build step.
   Sections: Languages · Loader · Theme · Nav · Translator · Voice · Speech
             History/Favorites · Popular · Settings · PWA · Toasts · Misc
   ========================================================================== */
(() => {
  "use strict";

  /* ============================================================
     1. LANGUAGE DATA (100+ languages, MyMemory/ISO-639 codes)
     ============================================================ */
  const LANGUAGES = [
    { code:"auto", name:"Detect language", native:"", flag:"🌐" },
    { code:"en", name:"English", native:"English", flag:"🇬🇧" },
    { code:"es", name:"Spanish", native:"Español", flag:"🇪🇸" },
    { code:"fr", name:"French", native:"Français", flag:"🇫🇷" },
    { code:"de", name:"German", native:"Deutsch", flag:"🇩🇪" },
    { code:"it", name:"Italian", native:"Italiano", flag:"🇮🇹" },
    { code:"pt", name:"Portuguese", native:"Português", flag:"🇵🇹" },
    { code:"ru", name:"Russian", native:"Русский", flag:"🇷🇺" },
    { code:"zh-CN", name:"Chinese (Simplified)", native:"中文", flag:"🇨🇳" },
    { code:"zh-TW", name:"Chinese (Traditional)", native:"繁體中文", flag:"🇹🇼" },
    { code:"ja", name:"Japanese", native:"日本語", flag:"🇯🇵" },
    { code:"ko", name:"Korean", native:"한국어", flag:"🇰🇷" },
    { code:"ar", name:"Arabic", native:"العربية", flag:"🇸🇦" },
    { code:"hi", name:"Hindi", native:"हिन्दी", flag:"🇮🇳" },
    { code:"bn", name:"Bengali", native:"বাংলা", flag:"🇧🇩" },
    { code:"ur", name:"Urdu", native:"اردو", flag:"🇵🇰" },
    { code:"tr", name:"Turkish", native:"Türkçe", flag:"🇹🇷" },
    { code:"nl", name:"Dutch", native:"Nederlands", flag:"🇳🇱" },
    { code:"pl", name:"Polish", native:"Polski", flag:"🇵🇱" },
    { code:"sv", name:"Swedish", native:"Svenska", flag:"🇸🇪" },
    { code:"no", name:"Norwegian", native:"Norsk", flag:"🇳🇴" },
    { code:"da", name:"Danish", native:"Dansk", flag:"🇩🇰" },
    { code:"fi", name:"Finnish", native:"Suomi", flag:"🇫🇮" },
    { code:"el", name:"Greek", native:"Ελληνικά", flag:"🇬🇷" },
    { code:"he", name:"Hebrew", native:"עברית", flag:"🇮🇱" },
    { code:"id", name:"Indonesian", native:"Bahasa Indonesia", flag:"🇮🇩" },
    { code:"ms", name:"Malay", native:"Bahasa Melayu", flag:"🇲🇾" },
    { code:"th", name:"Thai", native:"ไทย", flag:"🇹🇭" },
    { code:"vi", name:"Vietnamese", native:"Tiếng Việt", flag:"🇻🇳" },
    { code:"uk", name:"Ukrainian", native:"Українська", flag:"🇺🇦" },
    { code:"cs", name:"Czech", native:"Čeština", flag:"🇨🇿" },
    { code:"sk", name:"Slovak", native:"Slovenčina", flag:"🇸🇰" },
    { code:"ro", name:"Romanian", native:"Română", flag:"🇷🇴" },
    { code:"hu", name:"Hungarian", native:"Magyar", flag:"🇭🇺" },
    { code:"bg", name:"Bulgarian", native:"Български", flag:"🇧🇬" },
    { code:"hr", name:"Croatian", native:"Hrvatski", flag:"🇭🇷" },
    { code:"sr", name:"Serbian", native:"Српски", flag:"🇷🇸" },
    { code:"sl", name:"Slovenian", native:"Slovenščina", flag:"🇸🇮" },
    { code:"et", name:"Estonian", native:"Eesti", flag:"🇪🇪" },
    { code:"lv", name:"Latvian", native:"Latviešu", flag:"🇱🇻" },
    { code:"lt", name:"Lithuanian", native:"Lietuvių", flag:"🇱🇹" },
    { code:"fa", name:"Persian", native:"فارسی", flag:"🇮🇷" },
    { code:"sw", name:"Swahili", native:"Kiswahili", flag:"🇰🇪" },
    { code:"am", name:"Amharic", native:"አማርኛ", flag:"🇪🇹" },
    { code:"zu", name:"Zulu", native:"isiZulu", flag:"🇿🇦" },
    { code:"xh", name:"Xhosa", native:"isiXhosa", flag:"🇿🇦" },
    { code:"af", name:"Afrikaans", native:"Afrikaans", flag:"🇿🇦" },
    { code:"so", name:"Somali", native:"Soomaali", flag:"🇸🇴" },
    { code:"ha", name:"Hausa", native:"Hausa", flag:"🇳🇬" },
    { code:"yo", name:"Yoruba", native:"Yorùbá", flag:"🇳🇬" },
    { code:"ig", name:"Igbo", native:"Igbo", flag:"🇳🇬" },
    { code:"ta", name:"Tamil", native:"தமிழ்", flag:"🇮🇳" },
    { code:"te", name:"Telugu", native:"తెలుగు", flag:"🇮🇳" },
    { code:"ml", name:"Malayalam", native:"മലയാളം", flag:"🇮🇳" },
    { code:"kn", name:"Kannada", native:"ಕನ್ನಡ", flag:"🇮🇳" },
    { code:"mr", name:"Marathi", native:"मराठी", flag:"🇮🇳" },
    { code:"gu", name:"Gujarati", native:"ગુજરાતી", flag:"🇮🇳" },
    { code:"pa", name:"Punjabi", native:"ਪੰਜਾਬੀ", flag:"🇮🇳" },
    { code:"or", name:"Odia", native:"ଓଡ଼ିଆ", flag:"🇮🇳" },
    { code:"as", name:"Assamese", native:"অসমীয়া", flag:"🇮🇳" },
    { code:"ne", name:"Nepali", native:"नेपाली", flag:"🇳🇵" },
    { code:"si", name:"Sinhala", native:"සිංහල", flag:"🇱🇰" },
    { code:"my", name:"Burmese", native:"မြန်မာ", flag:"🇲🇲" },
    { code:"km", name:"Khmer", native:"ខ្មែរ", flag:"🇰🇭" },
    { code:"lo", name:"Lao", native:"ລາວ", flag:"🇱🇦" },
    { code:"ka", name:"Georgian", native:"ქართული", flag:"🇬🇪" },
    { code:"hy", name:"Armenian", native:"Հայերեն", flag:"🇦🇲" },
    { code:"az", name:"Azerbaijani", native:"Azərbaycan", flag:"🇦🇿" },
    { code:"kk", name:"Kazakh", native:"Қазақ", flag:"🇰🇿" },
    { code:"uz", name:"Uzbek", native:"Oʻzbek", flag:"🇺🇿" },
    { code:"mn", name:"Mongolian", native:"Монгол", flag:"🇲🇳" },
    { code:"tg", name:"Tajik", native:"Тоҷикӣ", flag:"🇹🇯" },
    { code:"ky", name:"Kyrgyz", native:"Кыргызча", flag:"🇰🇬" },
    { code:"ps", name:"Pashto", native:"پښتو", flag:"🇦🇫" },
    { code:"ku", name:"Kurdish", native:"Kurdî", flag:"🇮🇶" },
    { code:"sd", name:"Sindhi", native:"سنڌي", flag:"🇵🇰" },
    { code:"tl", name:"Filipino", native:"Filipino", flag:"🇵🇭" },
    { code:"ceb", name:"Cebuano", native:"Cebuano", flag:"🇵🇭" },
    { code:"jw", name:"Javanese", native:"Basa Jawa", flag:"🇮🇩" },
    { code:"su", name:"Sundanese", native:"Basa Sunda", flag:"🇮🇩" },
    { code:"mi", name:"Maori", native:"Māori", flag:"🇳🇿" },
    { code:"sm", name:"Samoan", native:"Gagana Samoa", flag:"🇼🇸" },
    { code:"haw", name:"Hawaiian", native:"ʻŌlelo Hawaiʻi", flag:"🇺🇸" },
    { code:"is", name:"Icelandic", native:"Íslenska", flag:"🇮🇸" },
    { code:"ga", name:"Irish", native:"Gaeilge", flag:"🇮🇪" },
    { code:"cy", name:"Welsh", native:"Cymraeg", flag:"🏴" },
    { code:"gd", name:"Scots Gaelic", native:"Gàidhlig", flag:"🏴" },
    { code:"mt", name:"Maltese", native:"Malti", flag:"🇲🇹" },
    { code:"eu", name:"Basque", native:"Euskara", flag:"🇪🇸" },
    { code:"ca", name:"Catalan", native:"Català", flag:"🇪🇸" },
    { code:"gl", name:"Galician", native:"Galego", flag:"🇪🇸" },
    { code:"la", name:"Latin", native:"Latina", flag:"🏛️" },
    { code:"eo", name:"Esperanto", native:"Esperanto", flag:"🌍" },
    { code:"yi", name:"Yiddish", native:"ייִדיש", flag:"🕎" },
    { code:"co", name:"Corsican", native:"Corsu", flag:"🇫🇷" },
    { code:"fy", name:"Frisian", native:"Frysk", flag:"🇳🇱" },
    { code:"lb", name:"Luxembourgish", native:"Lëtzebuergesch", flag:"🇱🇺" },
    { code:"mk", name:"Macedonian", native:"Македонски", flag:"🇲🇰" },
    { code:"bs", name:"Bosnian", native:"Bosanski", flag:"🇧🇦" },
    { code:"sq", name:"Albanian", native:"Shqip", flag:"🇦🇱" },
    { code:"be", name:"Belarusian", native:"Беларуская", flag:"🇧🇾" },
    { code:"st", name:"Sesotho", native:"Sesotho", flag:"🇱🇸" },
    { code:"sn", name:"Shona", native:"chiShona", flag:"🇿🇼" },
    { code:"ny", name:"Chichewa", native:"Chichewa", flag:"🇲🇼" },
    { code:"mg", name:"Malagasy", native:"Malagasy", flag:"🇲🇬" },
    { code:"rw", name:"Kinyarwanda", native:"Kinyarwanda", flag:"🇷🇼" },
    { code:"ht", name:"Haitian Creole", native:"Kreyòl Ayisyen", flag:"🇭🇹" },
    { code:"hmn", name:"Hmong", native:"Hmoob", flag:"🌏" },
    { code:"pt-BR", name:"Portuguese (Brazil)", native:"Português (BR)", flag:"🇧🇷" },
    { code:"fr-CA", name:"French (Canada)", native:"Français (CA)", flag:"🇨🇦" },
    { code:"es-419", name:"Spanish (Latin America)", native:"Español (LatAm)", flag:"🌎" },
  ];

  const langByCode = code => LANGUAGES.find(l => l.code === code);

  const POPULAR_PHRASES = [
    { text:"Hello, how are you?", target:"es" },
    { text:"Thank you very much", target:"fr" },
    { text:"What is your name?", target:"de" },
    { text:"I love you", target:"it" },
    { text:"Good morning", target:"ja" },
    { text:"See you tomorrow", target:"ar" },
    { text:"Where is the nearest hotel?", target:"zh-CN" },
    { text:"How much does this cost?", target:"hi" },
    { text:"Nice to meet you", target:"ru" },
    { text:"Have a safe trip", target:"pt" },
    { text:"Congratulations!", target:"ko" },
    { text:"I need help", target:"tr" },
  ];

  /* ============================================================
     2. STATE
     ============================================================ */
  const state = {
    source: "auto",
    target: "es",
    isTranslating: false,
    recognizing: false,
    voices: [],
    utterance: null,
    lastTranslation: null, // {sourceText, translatedText, source, target}
  };

  const STORAGE_KEYS = { history:"zhh_history", favorites:"zhh_favorites", theme:"zhh_theme", voice:"zhh_voice_settings" };

  /* ============================================================
     3. UTILITIES
     ============================================================ */
  const $ = sel => document.querySelector(sel);
  const $all = sel => Array.from(document.querySelectorAll(sel));

  function loadJSON(key, fallback){
    try{ const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
    catch(e){ return fallback; }
  }
  function saveJSON(key, value){
    try{ localStorage.setItem(key, JSON.stringify(value)); } catch(e){ /* storage unavailable */ }
  }

  function escapeHTML(str){
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  function showToast(message, type="default"){
    const stack = $("#toastStack");
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.textContent = message;
    stack.appendChild(toast);
    setTimeout(() => {
      toast.classList.add("leaving");
      setTimeout(() => toast.remove(), 320);
    }, 2600);
  }

  /* ============================================================
     4. LOADING SCREEN
     ============================================================ */
  function runLoader(){
    const loader = $("#loader");
    const fill = $("#loaderBarFill");
    const percentEl = $("#loaderPercent");
    let progress = 0;
    const tick = () => {
      progress += Math.random() * 18 + 6;
      if (progress >= 100){
        progress = 100;
        fill.style.width = "100%";
        percentEl.textContent = "100";
        setTimeout(() => {
          loader.classList.add("fade-out");
          setTimeout(() => loader.remove(), 750);
        }, 260);
        return;
      }
      fill.style.width = progress + "%";
      percentEl.textContent = Math.floor(progress);
      setTimeout(tick, 160 + Math.random() * 140);
    };
    tick();
  }

  /* ============================================================
     5. THEME
     ============================================================ */
  function applyTheme(mode){
    const html = document.documentElement;
    let effective = mode;
    if (mode === "auto"){
      effective = window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
    }
    html.setAttribute("data-theme", effective);
    $all("#themeSegmented button").forEach(b => b.classList.toggle("active", b.dataset.themeChoice === mode));
    saveJSON(STORAGE_KEYS.theme, mode);
  }

  function initTheme(){
    const saved = loadJSON(STORAGE_KEYS.theme, "dark");
    applyTheme(saved);

    $("#themeToggle").addEventListener("click", () => {
      const current = loadJSON(STORAGE_KEYS.theme, "dark");
      const order = ["dark","light"];
      const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next);
    });

    $all("#themeSegmented button").forEach(btn => {
      btn.addEventListener("click", () => applyTheme(btn.dataset.themeChoice));
    });

    window.matchMedia("(prefers-color-scheme: light)").addEventListener("change", () => {
      if (loadJSON(STORAGE_KEYS.theme, "dark") === "auto") applyTheme("auto");
    });
  }

  /* ============================================================
     6. NAVBAR / SCROLL EFFECTS
     ============================================================ */
  function initNav(){
    const burger = $("#navBurger");
    const mobile = $("#navMobile");
    burger.addEventListener("click", () => {
      const open = mobile.classList.toggle("open");
      burger.setAttribute("aria-expanded", String(open));
    });
    $all(".nav-mobile a").forEach(a => a.addEventListener("click", () => {
      mobile.classList.remove("open");
      burger.setAttribute("aria-expanded", "false");
    }));

    const fab = $("#scrollTopFab");
    window.addEventListener("scroll", () => {
      fab.hidden = window.scrollY < 420;
    }, { passive:true });
    fab.addEventListener("click", () => window.scrollTo({ top:0, behavior:"smooth" }));
    $("#footerBackToTop").addEventListener("click", () => window.scrollTo({ top:0, behavior:"smooth" }));
  }

  function initFullscreen(){
    $("#fullscreenBtn").addEventListener("click", () => {
      if (!document.fullscreenElement){
        document.documentElement.requestFullscreen().catch(() => showToast("Fullscreen isn't available on this device"));
      } else {
        document.exitFullscreen();
      }
    });
  }

  /* ============================================================
     7. HERO PARALLAX
     ============================================================ */
  function initParallax(){
    const visual = $(".hero-visual");
    if (!visual) return;
    document.addEventListener("mousemove", e => {
      const x = (e.clientX / window.innerWidth - 0.5) * 20;
      const y = (e.clientY / window.innerHeight - 0.5) * 20;
      visual.style.transform = `translate(${x}px, ${y}px)`;
    });
  }

  /* ============================================================
     8. LANGUAGE PICKERS
     ============================================================ */
  function buildLangList(container, searchInput, onSelect, excludeAuto){
    function render(filter=""){
      const f = filter.trim().toLowerCase();
      container.innerHTML = "";
      LANGUAGES
        .filter(l => !(excludeAuto && l.code === "auto"))
        .filter(l => !f || l.name.toLowerCase().includes(f) || l.native.toLowerCase().includes(f))
        .forEach(l => {
          const btn = document.createElement("button");
          btn.className = "lang-option";
          btn.type = "button";
          btn.setAttribute("role","option");
          btn.dataset.code = l.code;
          btn.innerHTML = `<span class="flag">${l.flag}</span><span>${escapeHTML(l.name)}</span><span class="native">${escapeHTML(l.native)}</span>`;
          btn.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
            onSelect(l);
          });
          container.appendChild(btn);
        });
      if (!container.children.length){
        container.innerHTML = `<p class="empty-state">No language matches "${escapeHTML(filter)}"</p>`;
      }
    }
    render();
    searchInput.addEventListener("input", () => render(searchInput.value));
    return { render };
  }

  const isMobileSheet = () => window.matchMedia("(max-width: 720px)").matches;

  function syncSheetOverlay(){
    const overlay = $("#langSheetOverlay");
    const anyOpen = !$("#sourceLangDropdown").hidden || !$("#targetLangDropdown").hidden;
    const showOverlay = anyOpen && isMobileSheet();
    overlay.hidden = !showOverlay;
    document.body.style.overflow = showOverlay ? "hidden" : "";
  }

  function toggleDropdown(dropdown, btn, open){
    dropdown.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
    if (!open){
      // Blur any focused search field inside so mobile keyboards close immediately
      // instead of lingering over a now-hidden sheet.
      const active = document.activeElement;
      if (active && dropdown.contains(active)) active.blur();
    }
    syncSheetOverlay();
  }

  function closeAllDropdowns(){
    toggleDropdown($("#sourceLangDropdown"), $("#sourceLangBtn"), false);
    toggleDropdown($("#targetLangDropdown"), $("#targetLangBtn"), false);
  }

  function markActiveOption(container, code){
    Array.from(container.querySelectorAll(".lang-option")).forEach(opt => {
      opt.classList.toggle("active", opt.dataset.code === code);
    });
  }

  function initLangPickers(){
    const sourceBtn = $("#sourceLangBtn");
    const targetBtn = $("#targetLangBtn");
    const sourceDropdown = $("#sourceLangDropdown");
    const targetDropdown = $("#targetLangDropdown");
    const sourceList = $("#sourceLangList");
    const targetList = $("#targetLangList");
    const sourceSearch = $(".source-lang-search");
    const targetSearch = $(".target-lang-search");

    const sourceListApi = buildLangList(sourceList, sourceSearch, l => {
      setSourceLang(l.code);
      toggleDropdown(sourceDropdown, sourceBtn, false);
    }, false);

    const targetListApi = buildLangList(targetList, targetSearch, l => {
      setTargetLang(l.code);
      toggleDropdown(targetDropdown, targetBtn, false);
    }, true);

    sourceBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = sourceDropdown.hidden;
      closeAllDropdowns();
      if (willOpen){
        sourceSearch.value = "";
        sourceListApi.render();
        markActiveOption(sourceList, state.source);
        toggleDropdown(sourceDropdown, sourceBtn, true);
        sourceSearch.focus();
      }
    });
    targetBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = targetDropdown.hidden;
      closeAllDropdowns();
      if (willOpen){
        targetSearch.value = "";
        targetListApi.render();
        markActiveOption(targetList, state.target);
        toggleDropdown(targetDropdown, targetBtn, true);
        targetSearch.focus();
      }
    });

    // Keep the checkmark in sync while the user is filtering the list
    sourceSearch.addEventListener("input", () => markActiveOption(sourceList, state.source));
    targetSearch.addEventListener("input", () => markActiveOption(targetList, state.target));

    document.addEventListener("click", e => {
      if (!e.target.closest("#sourceLangPicker") && !e.target.closest("#targetLangPicker")){
        closeAllDropdowns();
      }
    });
    document.addEventListener("keydown", e => {
      if (e.key === "Escape") closeAllDropdowns();
    });

    $("#langSheetOverlay").addEventListener("click", closeAllDropdowns);
    $all("[data-close-lang]").forEach(btn => btn.addEventListener("click", closeAllDropdowns));
    window.addEventListener("resize", syncSheetOverlay);
  }

  function setSourceLang(code){
    state.source = code;
    const l = langByCode(code);
    $("#sourceFlag").textContent = l.flag;
    $("#sourceLangLabel").textContent = l.name;
  }
  function setTargetLang(code){
    state.target = code;
    const l = langByCode(code);
    $("#targetFlag").textContent = l.flag;
    $("#targetLangLabel").textContent = l.name;
  }

  function initSwap(){
    $("#swapBtn").addEventListener("click", () => {
      if (state.source === "auto"){
        showToast("Pick a specific source language before swapping");
        return;
      }
      const s = state.source, t = state.target;
      setSourceLang(t);
      setTargetLang(s);
      const inputEl = $("#inputText");
      const outputText = $("#outputText").textContent;
      if (outputText && outputText.trim()){
        inputEl.value = outputText;
        updateCounters();
      }
    });
  }

  /* ============================================================
     9. COUNTERS
     ============================================================ */
  function updateCounters(){
    const input = $("#inputText");
    const text = input.value;
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    $("#inputCounter").textContent = `${text.length} / 5000 · ${words} words`;
  }

  /* ============================================================
     10. TRANSLATION (MyMemory API)
     ============================================================ */
  async function translateText(text, sourceCode, targetCode){
    const src = sourceCode === "auto" ? "autodetect" : sourceCode;
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${encodeURIComponent(src)}|${encodeURIComponent(targetCode)}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Network response was not ok");
    const data = await res.json();
    if (!data || !data.responseData) throw new Error("Malformed response");
    if (data.responseStatus && Number(data.responseStatus) >= 400){
      throw new Error(data.responseDetails || "Translation service error");
    }
    return {
      text: data.responseData.translatedText,
      detectedSource: (data.responseData.match !== undefined && data.matches && data.matches[0] && data.matches[0].source) || null,
    };
  }

  function setOutputSkeleton(on){
    const out = $("#outputText");
    if (on){
      out.innerHTML = `<div class="skeleton-line" style="width:92%"></div><div class="skeleton-line" style="width:76%"></div><div class="skeleton-line" style="width:60%"></div>`;
    }
  }

  async function handleTranslate(){
    const input = $("#inputText");
    const text = input.value.trim();
    const output = $("#outputText");

    if (!text){
      showToast("Type or speak something to translate");
      input.focus();
      return;
    }
    if (!navigator.onLine){
      showToast("You're offline — reconnect to translate", "error");
      return;
    }
    if (state.isTranslating) return;

    state.isTranslating = true;
    const btn = $("#translateBtn");
    btn.disabled = true;
    setOutputSkeleton(true);

    try {
      const result = await translateText(text, state.source, state.target);
      output.textContent = result.text;
      output.dataset.rawText = result.text;
      $("#outputCounter").textContent = `${result.text.length} characters`;

      state.lastTranslation = {
        sourceText: text,
        translatedText: result.text,
        source: state.source,
        target: state.target,
      };

      addToHistory(state.lastTranslation);
      renderRecent();
    } catch (err){
      output.innerHTML = "";
      output.dataset.rawText = "";
      showToast("Translation failed — please try again", "error");
    } finally {
      state.isTranslating = false;
      btn.disabled = false;
    }
  }

  function initTranslateActions(){
    $("#translateBtn").addEventListener("click", handleTranslate);
    $("#inputText").addEventListener("input", updateCounters);

    $("#clearBtn").addEventListener("click", () => {
      $("#inputText").value = "";
      $("#outputText").innerHTML = "";
      $("#outputText").dataset.rawText = "";
      $("#outputCounter").textContent = "\u00a0";
      updateCounters();
      $("#inputText").focus();
    });

    $("#pasteBtn").addEventListener("click", async () => {
      try {
        const text = await navigator.clipboard.readText();
        $("#inputText").value = text;
        updateCounters();
        showToast("Pasted from clipboard", "success");
      } catch (e){
        showToast("Couldn't read clipboard — paste manually with Ctrl+V", "error");
      }
    });

    $("#copyBtn").addEventListener("click", async () => {
      const text = $("#outputText").dataset.rawText || "";
      if (!text){ showToast("Nothing to copy yet"); return; }
      try {
        await navigator.clipboard.writeText(text);
        showToast("Copied to clipboard", "success");
      } catch(e){ showToast("Couldn't copy automatically", "error"); }
    });

    $("#shareBtn").addEventListener("click", async () => {
      const text = $("#outputText").dataset.rawText || "";
      if (!text){ showToast("Nothing to share yet"); return; }
      if (navigator.share){
        try { await navigator.share({ text, title:"ZHH Tools translation" }); }
        catch(e){ /* user cancelled */ }
      } else {
        try { await navigator.clipboard.writeText(text); showToast("Sharing isn't supported — copied instead", "success"); }
        catch(e){ showToast("Sharing isn't supported on this device", "error"); }
      }
    });

    $("#favBtn").addEventListener("click", () => {
      if (!state.lastTranslation){ showToast("Translate something first"); return; }
      addToFavorites(state.lastTranslation);
      showToast("Saved to favorites", "success");
    });
  }

  /* ============================================================
     11. VOICE INPUT (SpeechRecognition)
     ============================================================ */
  function initVoiceInput(){
    const micBtn = $("#micBtn");
    const micWave = $("#micWave");
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition){
      micBtn.addEventListener("click", () => showToast("Voice input isn't supported in this browser"));
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;

    function langForRecognition(){
      const code = state.source === "auto" ? "en" : state.source;
      return code.includes("-") ? code : code + "-" + code.toUpperCase();
    }

    micBtn.addEventListener("click", () => {
      if (state.recognizing){
        recognition.stop();
        return;
      }
      try {
        recognition.lang = langForRecognition();
        recognition.start();
      } catch(e){ /* already started */ }
    });

    recognition.addEventListener("start", () => {
      state.recognizing = true;
      micBtn.classList.add("recording");
      micWave.hidden = false;
    });

    recognition.addEventListener("end", () => {
      state.recognizing = false;
      micBtn.classList.remove("recording");
      micWave.hidden = true;
    });

    recognition.addEventListener("error", () => {
      showToast("Couldn't hear you — check microphone permissions", "error");
    });

    recognition.addEventListener("result", e => {
      let transcript = "";
      for (let i = 0; i < e.results.length; i++){
        transcript += e.results[i][0].transcript;
      }
      $("#inputText").value = transcript;
      updateCounters();
    });
  }

  /* ============================================================
     12. TEXT TO SPEECH
     ============================================================ */
  function populateVoices(){
    state.voices = window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
    const select = $("#voiceSelect");
    if (!state.voices.length){
      select.innerHTML = `<option>Default voice</option>`;
      return;
    }
    select.innerHTML = state.voices.map((v, i) => `<option value="${i}">${escapeHTML(v.name)} (${v.lang})</option>`).join("");
    const saved = loadJSON(STORAGE_KEYS.voice, {});
    if (saved.voiceIndex !== undefined && state.voices[saved.voiceIndex]) select.value = saved.voiceIndex;
  }

  function initSpeech(){
    if (!("speechSynthesis" in window)){
      $("#speakBtn").addEventListener("click", () => showToast("Text-to-speech isn't supported in this browser"));
      return;
    }
    populateVoices();
    window.speechSynthesis.onvoiceschanged = populateVoices;

    const rateRange = $("#rateRange");
    const pitchRange = $("#pitchRange");
    const saved = loadJSON(STORAGE_KEYS.voice, { rate:1, pitch:1 });
    rateRange.value = saved.rate ?? 1;
    pitchRange.value = saved.pitch ?? 1;
    $("#rateVal").textContent = Number(rateRange.value).toFixed(1) + "×";
    $("#pitchVal").textContent = Number(pitchRange.value).toFixed(1);

    function persistVoiceSettings(){
      saveJSON(STORAGE_KEYS.voice, {
        rate: Number(rateRange.value),
        pitch: Number(pitchRange.value),
        voiceIndex: Number($("#voiceSelect").value || 0),
      });
    }
    rateRange.addEventListener("input", () => { $("#rateVal").textContent = Number(rateRange.value).toFixed(1) + "×"; persistVoiceSettings(); });
    pitchRange.addEventListener("input", () => { $("#pitchVal").textContent = Number(pitchRange.value).toFixed(1); persistVoiceSettings(); });
    $("#voiceSelect").addEventListener("change", persistVoiceSettings);

    $("#speakBtn").addEventListener("click", () => {
      const text = $("#outputText").dataset.rawText || "";
      if (!text){ showToast("Translate something first"); return; }
      window.speechSynthesis.cancel();

      const utter = new SpeechSynthesisUtterance(text);
      const voiceIdx = Number($("#voiceSelect").value || -1);
      if (state.voices[voiceIdx]) utter.voice = state.voices[voiceIdx];
      utter.rate = Number(rateRange.value);
      utter.pitch = Number(pitchRange.value);
      utter.lang = state.target;

      utter.onstart = () => { $("#voiceMiniControls").hidden = false; };
      utter.onend = () => { $("#voiceMiniControls").hidden = true; };
      utter.onerror = () => { $("#voiceMiniControls").hidden = true; };

      state.utterance = utter;
      window.speechSynthesis.speak(utter);
    });

    let paused = false;
    $("#ttsPause").addEventListener("click", () => {
      if (!window.speechSynthesis.speaking) return;
      if (paused){ window.speechSynthesis.resume(); paused = false; }
      else { window.speechSynthesis.pause(); paused = true; }
    });
    $("#ttsStop").addEventListener("click", () => {
      window.speechSynthesis.cancel();
      $("#voiceMiniControls").hidden = true;
      paused = false;
    });
  }

  /* ============================================================
     13. HISTORY / FAVORITES / RECENT
     ============================================================ */
  function addToHistory(item){
    const history = loadJSON(STORAGE_KEYS.history, []);
    history.unshift({ ...item, ts: Date.now() });
    saveJSON(STORAGE_KEYS.history, history.slice(0, 50));
    renderHistory();
  }

  function addToFavorites(item){
    const favs = loadJSON(STORAGE_KEYS.favorites, []);
    favs.unshift({ ...item, ts: Date.now() });
    saveJSON(STORAGE_KEYS.favorites, favs.slice(0, 50));
    renderFavorites();
  }

  function removeFavorite(ts){
    const favs = loadJSON(STORAGE_KEYS.favorites, []).filter(f => f.ts !== ts);
    saveJSON(STORAGE_KEYS.favorites, favs);
    renderFavorites();
  }

  function langLabel(code){
    const l = langByCode(code);
    return l ? `${l.flag} ${l.name}` : code;
  }

  function renderRecent(){
    const history = loadJSON(STORAGE_KEYS.history, []).slice(0, 5);
    const el = $("#tabRecent");
    if (!history.length){
      el.innerHTML = `<p class="empty-state">Your recent translations will show up here.</p>`;
      return;
    }
    el.innerHTML = history.map(item => `
      <div class="recent-item">
        <div class="history-item-text">
          <p class="from">${langLabel(item.source)} → ${langLabel(item.target)}</p>
          <p>${escapeHTML(item.sourceText)}</p>
          <p style="color:var(--cyan)">${escapeHTML(item.translatedText)}</p>
        </div>
      </div>
    `).join("");
  }

  function renderFavorites(){
    const favs = loadJSON(STORAGE_KEYS.favorites, []);
    const el = $("#tabFavorites");
    if (!favs.length){
      el.innerHTML = `<p class="empty-state">Tap the heart on a translation to save it here.</p>`;
      return;
    }
    el.innerHTML = favs.map(item => `
      <div class="fav-item">
        <div class="history-item-text">
          <p class="from">${langLabel(item.source)} → ${langLabel(item.target)}</p>
          <p>${escapeHTML(item.sourceText)}</p>
          <p style="color:var(--cyan)">${escapeHTML(item.translatedText)}</p>
        </div>
        <div class="history-item-actions">
          <button class="icon-btn sm" aria-label="Remove favorite" data-remove-fav="${item.ts}">
            <svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="m12 10.6 4.9-4.9L18.3 7l-4.9 4.9 4.9 4.9-1.4 1.4-4.9-4.9-4.9 4.9-1.4-1.4 4.9-4.9-4.9-4.9L7.1 5.7z"/></svg>
          </button>
        </div>
      </div>
    `).join("");
    $all("[data-remove-fav]").forEach(btn => btn.addEventListener("click", () => removeFavorite(Number(btn.dataset.removeFav))));
  }

  function renderHistory(){
    const history = loadJSON(STORAGE_KEYS.history, []);
    const el = $("#historyList");
    if (!history.length){
      el.innerHTML = `<p class="empty-state">No history yet — translate something to get started.</p>`;
      return;
    }
    el.innerHTML = history.map(item => `
      <div class="history-item">
        <div class="history-item-text">
          <p class="from">${langLabel(item.source)} → ${langLabel(item.target)} · ${new Date(item.ts).toLocaleString()}</p>
          <p>${escapeHTML(item.sourceText)}</p>
          <p style="color:var(--cyan)">${escapeHTML(item.translatedText)}</p>
        </div>
      </div>
    `).join("");
  }

  function initTabs(){
    $all(".tab-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        $all(".tab-btn").forEach(b => { b.classList.remove("active"); b.setAttribute("aria-selected","false"); });
        btn.classList.add("active"); btn.setAttribute("aria-selected","true");
        $all(".tab-panel").forEach(p => p.classList.remove("active"));
        $("#tab" + btn.dataset.tab.charAt(0).toUpperCase() + btn.dataset.tab.slice(1)).classList.add("active");
      });
    });
    $("#clearHistoryBtn").addEventListener("click", () => {
      saveJSON(STORAGE_KEYS.history, []);
      renderHistory();
      renderRecent();
      showToast("History cleared", "success");
    });
  }

  /* ============================================================
     14. POPULAR PHRASES
     ============================================================ */
  function initPopular(){
    const row = $("#popularChips");
    row.innerHTML = POPULAR_PHRASES.map((p, i) => `<button class="phrase-chip" data-idx="${i}" type="button">${escapeHTML(p.text)}</button>`).join("");
    $all(".phrase-chip").forEach(chip => {
      chip.addEventListener("click", () => {
        const phrase = POPULAR_PHRASES[Number(chip.dataset.idx)];
        setSourceLang("en");
        setTargetLang(phrase.target);
        $("#inputText").value = phrase.text;
        updateCounters();
        $("#translator").scrollIntoView({ behavior:"smooth", block:"start" });
        setTimeout(handleTranslate, 500);
      });
    });
  }

  /* ============================================================
     15. SETTINGS PANEL
     ============================================================ */
  function initSettingsPanel(){
    const panel = $("#settingsPanel");
    const overlay = $("#settingsOverlay");
    function open(){ panel.classList.add("open"); panel.setAttribute("aria-hidden","false"); overlay.hidden = false; }
    function close(){ panel.classList.remove("open"); panel.setAttribute("aria-hidden","true"); overlay.hidden = true; }
    $("#settingsBtn").addEventListener("click", open);
    $("#settingsClose").addEventListener("click", close);
    overlay.addEventListener("click", close);
    document.addEventListener("keydown", e => { if (e.key === "Escape") close(); });
  }

  /* ============================================================
     16. INFO MODAL (privacy / terms / contact)
     ============================================================ */
  const INFO_CONTENT = {
    privacy: {
      title: "Privacy Policy",
      body: `
        <p>ZHH Tools does not require an account and does not collect personal information to function. Text you translate is sent directly to the translation service to generate a result and is not stored on ZHH Tools' servers.</p>
        <p>Your translation history and favorites are saved locally in your browser's storage on your own device. Clearing your browser data or tapping "Clear all" removes them permanently.</p>
        <p>Voice input, when used, is processed by your browser's built-in speech recognition. ZHH Tools does not record or retain audio.</p>
      `
    },
    terms: {
      title: "Terms of Use",
      body: `
        <p>ZHH Tools is provided free of charge, as-is, for personal and professional use. Translations are generated automatically and may not always be perfectly accurate — please verify anything critical.</p>
        <p>You agree not to use ZHH Tools for unlawful purposes or to attempt to disrupt the service.</p>
        <p>Features and availability may change over time as ZHH Tools continues to improve.</p>
      `
    },
    contact: {
      title: "Contact",
      body: `
        <p>ZHH Tools is built and maintained by Zeeshan Haider.</p>
        <p>For feedback, feature requests, or support, join the official WhatsApp channel linked in the Developer section and footer of this site.</p>
      `
    }
  };

  function initInfoModal(){
    const overlay = $("#infoOverlay");
    const modal = $("#infoModal");
    function open(key){
      const content = INFO_CONTENT[key];
      $("#infoTitle").textContent = content.title;
      $("#infoBody").innerHTML = content.body;
      overlay.hidden = false; modal.hidden = false;
    }
    function close(){ overlay.hidden = true; modal.hidden = true; }
    $("#privacyLink").addEventListener("click", e => { e.preventDefault(); open("privacy"); });
    $("#termsLink").addEventListener("click", e => { e.preventDefault(); open("terms"); });
    $("#contactLink").addEventListener("click", e => { e.preventDefault(); open("contact"); });
    $("#infoClose").addEventListener("click", close);
    overlay.addEventListener("click", close);
    document.addEventListener("keydown", e => { if (e.key === "Escape" && !modal.hidden) close(); });
  }

  /* ============================================================
     17. PWA INSTALL
     ============================================================ */
  function initInstall(){
    let deferredPrompt = null;
    const installBtn = $("#installBtn");
    const overlay = $("#installOverlay");
    const modal = $("#installModal");

    window.addEventListener("beforeinstallprompt", e => {
      e.preventDefault();
      deferredPrompt = e;
      installBtn.hidden = false;
    });

    function openModal(){ overlay.hidden = false; modal.hidden = false; }
    function closeModal(){ overlay.hidden = true; modal.hidden = true; }

    installBtn.addEventListener("click", openModal);
    $("#installDismiss").addEventListener("click", closeModal);
    overlay.addEventListener("click", closeModal);

    $("#installConfirm").addEventListener("click", async () => {
      closeModal();
      if (deferredPrompt){
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === "accepted") showToast("ZHH Tools installed", "success");
        deferredPrompt = null;
        installBtn.hidden = true;
      } else {
        showToast("Use your browser's \"Add to Home Screen\" option to install");
      }
    });

    window.addEventListener("appinstalled", () => {
      installBtn.hidden = true;
      showToast("ZHH Tools installed — check your home screen", "success");
    });

    if ("serviceWorker" in navigator){
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("sw.js").catch(() => { /* offline-first fallback not critical */ });
      });
    }
  }

  /* ============================================================
     18. OFFLINE / ONLINE DETECTION
     ============================================================ */
  function initNetworkStatus(){
    const banner = $("#offlineBanner");
    let lastShown = false;

    function setBanner(show){
      if (show === lastShown) return;
      lastShown = show;
      banner.hidden = !show;
    }

    // navigator.onLine can be unreliable (false positives) inside sandboxed
    // previews, embedded webviews, and some browser extensions. Before
    // showing the "offline" banner we confirm with a real network request
    // rather than trusting the flag on its own.
    async function reallyOffline(){
      if (navigator.onLine === false) return true;
      try {
        await fetch(location.href, { method: "HEAD", cache: "no-store", mode: "same-origin" });
        return false;
      } catch (e){
        return true;
      }
    }

    async function update(){
      const offline = await reallyOffline();
      setBanner(offline);
    }

    window.addEventListener("online", () => { setBanner(false); showToast("Back online", "success"); });
    window.addEventListener("offline", update);

    // Quiet on first load: only surface the banner once we've actually
    // confirmed there's no connection, never as an initial flash.
    setBanner(false);
    if (navigator.onLine === false) update();
  }

  /* ============================================================
     19. KEYBOARD SHORTCUTS
     ============================================================ */
  function initShortcuts(){
    document.addEventListener("keydown", e => {
      const tag = document.activeElement.tagName;
      if (e.ctrlKey && e.key === "Enter"){ e.preventDefault(); handleTranslate(); }
      if (e.ctrlKey && e.shiftKey && (e.key === "S" || e.key === "s")){ e.preventDefault(); $("#swapBtn").click(); }
      if (e.ctrlKey && e.key === "Backspace"){ e.preventDefault(); $("#clearBtn").click(); }
      if (e.key === "/" && tag !== "TEXTAREA" && tag !== "INPUT"){ e.preventDefault(); $("#inputText").focus(); }
    });
  }

  /* ============================================================
     20. INIT
     ============================================================ */
  function init(){
    $("#year").textContent = new Date().getFullYear();
    runLoader();
    initTheme();
    initNav();
    initFullscreen();
    initParallax();
    initLangPickers();
    setSourceLang("auto");
    setTargetLang("es");
    initSwap();
    updateCounters();
    initTranslateActions();
    initVoiceInput();
    initSpeech();
    initTabs();
    renderRecent();
    renderFavorites();
    renderHistory();
    initPopular();
    initSettingsPanel();
    initInfoModal();
    initInstall();
    initNetworkStatus();
    initShortcuts();
  }

  if (document.readyState === "loading"){
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
