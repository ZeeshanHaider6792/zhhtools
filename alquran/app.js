/* ============================================================
   ZHH TECH — QURAN WEB PLATFORM
   app.js — state, API, rendering, audio, bookmarks, search
   No frameworks. No build step. Pure ES6+.
   ============================================================ */
(() => {
  'use strict';

  /* ---------------- Constants ---------------- */
  const API_BASE = 'https://api.alquran.cloud/v1';
  const RECITERS = [
    { id: 'ar.alafasy',        name: 'Mishary Rashid Alafasy' },
    { id: 'ar.abdurrahmaansudais', name: 'Abdul Rahman Al-Sudais' },
    { id: 'ar.mahermuaiqly',   name: 'Maher Al-Muaiqly' },
    { id: 'ar.husary',         name: 'Mahmoud Khalil Al-Husary' },
  ];
  const LS_KEYS = {
    bookmarks: 'zhh_quran_bookmarks',
    lastRead: 'zhh_quran_last_read',
    settings: 'zhh_quran_settings',
  };

  /* ---------------- State ---------------- */
  const state = {
    view: 'surah',           // 'surah' | 'juz'
    surahs: [],
    juzList: Array.from({ length: 30 }, (_, i) => i + 1),
    currentSurah: null,
    currentJuz: null,
    ayahs: [],                // normalized ayah objects for current reading
    playingIndex: -1,
    isPlaying: false,
    repeatOne: false,
    settings: {
      theme: 'dark',
      script: 'quran-uthmani',
      translation: 'en.sahih',
      reciter: 'ar.alafasy',
      arabicSize: 2,          // rem
      translationSize: 1.05,  // rem
      showTranslation: true,
    },
    bookmarks: [],            // {surah, ayah, surahName, text}
  };

  /* ---------------- DOM refs ---------------- */
  const el = (id) => document.getElementById(id);
  const refs = {
    surahList: el('surahList'),
    juzList: el('juzList'),
    tabSurah: el('tabSurah'),
    tabJuz: el('tabJuz'),
    searchInput: el('searchInput'),
    mainContent: el('mainContent'),
    welcomeScreen: el('welcomeScreen'),
    audioBar: el('audioBar'),
    audioEl: el('audioEl'),
    playPauseBtn: el('playPauseBtn'),
    playIcon: el('playIcon'),
    pauseIcon: el('pauseIcon'),
    prevAyahBtn: el('prevAyahBtn'),
    nextAyahBtn: el('nextAyahBtn'),
    repeatBtn: el('repeatBtn'),
    scrubber: el('scrubber'),
    curTime: el('curTime'),
    durTime: el('durTime'),
    reciterSelect: el('reciterSelect'),
    speedSelect: el('speedSelect'),
    audioNowTitle: el('audioNowTitle'),
    audioNowMeta: el('audioNowMeta'),
    settingsBtn: el('settingsBtn'),
    settingsModal: el('settingsModal'),
    closeSettings: el('closeSettings'),
    bookmarksBtn: el('bookmarksBtn'),
    bookmarksModal: el('bookmarksModal'),
    closeBookmarks: el('closeBookmarks'),
    bookmarksList: el('bookmarksList'),
    scriptSelect: el('scriptSelect'),
    translationSelect: el('translationSelect'),
    showTranslationToggle: el('showTranslationToggle'),
    arabicMinus: el('arabicMinus'),
    arabicPlus: el('arabicPlus'),
    transMinus: el('transMinus'),
    transPlus: el('transPlus'),
    sidebarToggle: el('sidebarToggle'),
    sidebar: el('sidebar'),
  };

  /* ---------------- Utilities ---------------- */
  function toArabicNumeral(n) {
    const map = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
    return String(n).split('').map(d => map[+d] ?? d).join('');
  }

  function formatTime(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }

  function debounce(fn, wait) {
    let t;
    return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), wait); };
  }

  async function safeFetchJSON(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Request failed: ${res.status}`);
    const json = await res.json();
    if (json.code && json.code !== 200) throw new Error(json.status || 'API error');
    return json.data;
  }

  function persist(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage unavailable */ }
  }
  function load(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }

  /* ---------------- Settings ---------------- */
  function applySettings() {
    document.body.setAttribute('data-theme', state.settings.theme);
    document.documentElement.style.setProperty('--arabic-size', state.settings.arabicSize + 'rem');
    document.documentElement.style.setProperty('--translation-size', state.settings.translationSize + 'rem');
    document.querySelectorAll('.swatch').forEach(s => s.classList.toggle('active', s.dataset.theme === state.settings.theme));
    refs.scriptSelect.value = state.settings.script;
    refs.translationSelect.value = state.settings.translation;
    refs.showTranslationToggle.checked = state.settings.showTranslation;
    document.querySelectorAll('.ayah-translation').forEach(t => {
      t.style.display = state.settings.showTranslation ? '' : 'none';
    });
  }

  function saveSettings() { persist(LS_KEYS.settings, state.settings); }

  /* ---------------- Sidebar: Surah / Juz lists ---------------- */
  async function loadSurahList() {
    try {
      const data = await safeFetchJSON(`${API_BASE}/surah`);
      state.surahs = data;
      renderSurahList(state.surahs);
    } catch (e) {
      refs.surahList.innerHTML = `<div class="empty-state">Couldn't load the Surah list. Check your connection and try again.</div>`;
    }
  }

  function renderSurahList(list) {
    refs.surahList.innerHTML = list.map(s => `
      <div class="surah-card" data-num="${s.number}" role="listitem" tabindex="0">
        <div class="surah-num">${s.number}</div>
        <div class="surah-meta">
          <div class="en">${s.englishName}</div>
          <div class="info">${s.englishNameTranslation} · ${s.numberOfAyahs} verses · ${s.revelationType}</div>
        </div>
        <div class="surah-ar">${s.name}</div>
      </div>
    `).join('') || `<div class="empty-state">No matches found.</div>`;

    refs.surahList.querySelectorAll('.surah-card').forEach(card => {
      card.addEventListener('click', () => openSurah(+card.dataset.num));
      card.addEventListener('keydown', (e) => { if (e.key === 'Enter') openSurah(+card.dataset.num); });
    });
  }

  function renderJuzList() {
    refs.juzList.innerHTML = state.juzList.map(j => `
      <div class="juz-card" data-num="${j}" role="listitem" tabindex="0">
        <div class="surah-num">${j}</div>
        <div class="surah-meta">
          <div class="en">Juz ${j}</div>
          <div class="info">Part ${j} of 30</div>
        </div>
      </div>
    `).join('');
    refs.juzList.querySelectorAll('.juz-card').forEach(card => {
      card.addEventListener('click', () => openJuz(+card.dataset.num));
      card.addEventListener('keydown', (e) => { if (e.key === 'Enter') openJuz(+card.dataset.num); });
    });
  }

  function highlightActiveCard() {
    refs.surahList.querySelectorAll('.surah-card').forEach(c => {
      c.classList.toggle('active', state.view === 'surah' && +c.dataset.num === state.currentSurah);
    });
    refs.juzList.querySelectorAll('.juz-card').forEach(c => {
      c.classList.toggle('active', state.view === 'juz' && +c.dataset.num === state.currentJuz);
    });
  }

  /* ---------------- Tabs ---------------- */
  refs.tabSurah.addEventListener('click', () => switchTab('surah'));
  refs.tabJuz.addEventListener('click', () => switchTab('juz'));
  function switchTab(tab) {
    refs.tabSurah.classList.toggle('active', tab === 'surah');
    refs.tabJuz.classList.toggle('active', tab === 'juz');
    refs.tabSurah.setAttribute('aria-selected', tab === 'surah');
    refs.tabJuz.setAttribute('aria-selected', tab === 'juz');
    refs.surahList.classList.toggle('hidden', tab !== 'surah');
    refs.juzList.classList.toggle('hidden', tab !== 'juz');
  }

  /* ---------------- Search ---------------- */
  refs.searchInput.addEventListener('input', debounce((e) => {
    const q = e.target.value.trim().toLowerCase();
    if (!q) { renderSurahList(state.surahs); return; }
    const filtered = state.surahs.filter(s =>
      s.englishName.toLowerCase().includes(q) ||
      s.englishNameTranslation.toLowerCase().includes(q) ||
      s.name.includes(q) ||
      String(s.number) === q
    );
    switchTab('surah');
    renderSurahList(filtered);
  }, 220));

  /* ---------------- Rendering: reader ---------------- */
  function renderLoadingSkeleton() {
    refs.mainContent.innerHTML = `
      <div class="skeleton">
        ${Array.from({ length: 6 }).map(() => '<div class="skel-line"></div>').join('')}
      </div>`;
  }

  function renderReaderHeader(titleObj) {
    return `
      <div class="reader-header">
        <div class="reader-title">
          <span class="ar-title">${titleObj.arTitle}</span>
          <div>
            <div class="en-title">${titleObj.enTitle}</div>
            <div class="meta">${titleObj.meta}</div>
          </div>
        </div>
        <div class="reader-tools">
          <select id="scriptSelectInline" aria-label="Arabic script">
            <option value="quran-uthmani" ${state.settings.script === 'quran-uthmani' ? 'selected' : ''}>Madani</option>
            <option value="quran-simple" ${state.settings.script === 'quran-simple' ? 'selected' : ''}>Indopak</option>
          </select>
          <select id="translationSelectInline" aria-label="Translation"></select>
        </div>
      </div>`;
  }

  function renderAyahs(container) {
    if (!state.ayahs.length) {
      container.innerHTML += `<div class="empty-state">No verses found.</div>`;
      return;
    }
    const listHTML = `<div class="ayah-list" id="ayahList">${state.ayahs.map((a, i) => ayahCardHTML(a, i)).join('')}</div>`;
    container.innerHTML += listHTML;
    attachAyahEvents();
  }

  function ayahCardHTML(a, i) {
    const isBookmarked = state.bookmarks.some(b => b.surah === a.surahNumber && b.ayah === a.numberInSurah);
    return `
      <div class="ayah-card" id="ayah-${i}" data-index="${i}">
        <div class="ayah-top">
          <div class="ayah-badge">
            <span class="num">${toArabicNumeral(a.numberInSurah)}</span>
            <span>${a.surahName} · Ayah ${a.numberInSurah}</span>
          </div>
          <div class="ayah-actions">
            <button class="play-ayah" data-index="${i}" aria-label="Play this verse" title="Play">
              <svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
            </button>
            <button class="bookmark-ayah ${isBookmarked ? 'saved' : ''}" data-index="${i}" aria-label="Bookmark this verse" title="Bookmark">
              <svg viewBox="0 0 24 24" fill="${isBookmarked ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2"><path d="M6 3h12v18l-6-4-6 4V3z"/></svg>
            </button>
          </div>
        </div>
        <div class="ayah-arabic">${a.arabicText}</div>
        <div class="ayah-translation" style="display:${state.settings.showTranslation ? '' : 'none'}">${a.translationText}</div>
      </div>`;
  }

  function attachAyahEvents() {
    document.querySelectorAll('.play-ayah').forEach(btn => {
      btn.addEventListener('click', () => playAyah(+btn.dataset.index));
    });
    document.querySelectorAll('.bookmark-ayah').forEach(btn => {
      btn.addEventListener('click', () => toggleBookmark(+btn.dataset.index, btn));
    });
  }

  /* ---------------- Open Surah / Juz ---------------- */
  async function openSurah(number) {
    state.view = 'surah';
    state.currentSurah = number;
    state.currentJuz = null;
    highlightActiveCard();
    refs.welcomeScreen?.remove();
    renderLoadingSkeleton();

    try {
      const editions = `${state.settings.script},${state.settings.translation},${state.settings.reciter}`;
      const data = await safeFetchJSON(`${API_BASE}/surah/${number}/editions/${editions}`);
      const [arabicEd, transEd, audioEd] = data;

      state.ayahs = arabicEd.ayahs.map((ayah, idx) => ({
        surahNumber: number,
        surahName: arabicEd.englishName,
        numberInSurah: ayah.numberInSurah,
        arabicText: ayah.text,
        translationText: transEd.ayahs[idx]?.text ?? '',
        audioUrl: audioEd.ayahs[idx]?.audio ?? '',
      }));

      const header = renderReaderHeader({
        arTitle: arabicEd.name,
        enTitle: `${arabicEd.englishName} — ${arabicEd.englishNameTranslation}`,
        meta: `${arabicEd.revelationType} · ${arabicEd.numberOfAyahs} verses`,
      });
      refs.mainContent.innerHTML = header;
      populateInlineSelectors();
      renderAyahs(refs.mainContent);

      persist(LS_KEYS.lastRead, { type: 'surah', number });
    } catch (e) {
      refs.mainContent.innerHTML = `<div class="empty-state">Couldn't load this Surah right now. Please check your connection and try again.</div>`;
    }
  }

  async function openJuz(number) {
    state.view = 'juz';
    state.currentJuz = number;
    state.currentSurah = null;
    highlightActiveCard();
    refs.welcomeScreen?.remove();
    renderLoadingSkeleton();

    try {
      const editions = `${state.settings.script},${state.settings.translation},${state.settings.reciter}`;
      const data = await safeFetchJSON(`${API_BASE}/juz/${number}/editions/${editions}`);
      const [arabicEd, transEd, audioEd] = data;

      state.ayahs = arabicEd.ayahs.map((ayah, idx) => ({
        surahNumber: ayah.surah.number,
        surahName: ayah.surah.englishName,
        numberInSurah: ayah.numberInSurah,
        arabicText: ayah.text,
        translationText: transEd.ayahs[idx]?.text ?? '',
        audioUrl: audioEd.ayahs[idx]?.audio ?? '',
      }));

      const header = renderReaderHeader({
        arTitle: 'جزء',
        enTitle: `Juz ${number}`,
        meta: `${state.ayahs.length} verses · multiple Surahs`,
      });
      refs.mainContent.innerHTML = header;
      populateInlineSelectors();
      renderAyahs(refs.mainContent);

      persist(LS_KEYS.lastRead, { type: 'juz', number });
    } catch (e) {
      refs.mainContent.innerHTML = `<div class="empty-state">Couldn't load this Juz right now. Please check your connection and try again.</div>`;
    }
  }

  function populateInlineSelectors() {
    const transSel = el('translationSelectInline');
    if (transSel) {
      transSel.innerHTML = refs.translationSelect.innerHTML;
      transSel.value = state.settings.translation;
      transSel.addEventListener('change', (e) => {
        state.settings.translation = e.target.value;
        refs.translationSelect.value = e.target.value;
        saveSettings();
        reopenCurrent();
      });
    }
    const scriptSel = el('scriptSelectInline');
    if (scriptSel) {
      scriptSel.addEventListener('change', (e) => {
        state.settings.script = e.target.value;
        refs.scriptSelect.value = e.target.value;
        saveSettings();
        reopenCurrent();
      });
    }
  }

  function reopenCurrent() {
    if (state.view === 'surah' && state.currentSurah) openSurah(state.currentSurah);
    else if (state.view === 'juz' && state.currentJuz) openJuz(state.currentJuz);
  }

  /* ---------------- Bookmarks ---------------- */
  function toggleBookmark(index, btn) {
    const a = state.ayahs[index];
    const existingIdx = state.bookmarks.findIndex(b => b.surah === a.surahNumber && b.ayah === a.numberInSurah);
    if (existingIdx >= 0) {
      state.bookmarks.splice(existingIdx, 1);
      btn.classList.remove('saved');
      btn.querySelector('svg').setAttribute('fill', 'none');
    } else {
      state.bookmarks.push({
        surah: a.surahNumber, ayah: a.numberInSurah,
        surahName: a.surahName, text: a.translationText.slice(0, 90),
      });
      btn.classList.add('saved');
      btn.querySelector('svg').setAttribute('fill', 'currentColor');
    }
    persist(LS_KEYS.bookmarks, state.bookmarks);
    renderBookmarksList();
  }

  function renderBookmarksList() {
    refs.bookmarksList.innerHTML = state.bookmarks.length
      ? state.bookmarks.map((b, i) => `
        <div class="surah-card" data-i="${i}">
          <div class="surah-num">${b.ayah}</div>
          <div class="surah-meta">
            <div class="en">${b.surahName} — Ayah ${b.ayah}</div>
            <div class="info">${b.text}${b.text.length >= 90 ? '…' : ''}</div>
          </div>
        </div>`).join('')
      : `<div class="empty-state">No bookmarks yet. Tap the bookmark icon on any verse to save it here.</div>`;

    refs.bookmarksList.querySelectorAll('.surah-card').forEach(card => {
      card.addEventListener('click', () => {
        const b = state.bookmarks[+card.dataset.i];
        refs.bookmarksModal.classList.add('hidden');
        openSurah(b.surah).then(() => {
          const target = state.ayahs.findIndex(a => a.numberInSurah === b.ayah);
          if (target >= 0) el(`ayah-${target}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
      });
    });
  }

  refs.bookmarksBtn.addEventListener('click', () => {
    renderBookmarksList();
    refs.bookmarksModal.classList.remove('hidden');
  });
  refs.closeBookmarks.addEventListener('click', () => refs.bookmarksModal.classList.add('hidden'));

  /* ---------------- Audio player ---------------- */
  function playAyah(index) {
    const a = state.ayahs[index];
    if (!a || !a.audioUrl) return;
    state.playingIndex = index;
    refs.audioEl.src = a.audioUrl;
    refs.audioEl.playbackRate = +refs.speedSelect.value;
    refs.audioEl.play().catch(() => {});
    refs.audioBar.classList.add('show');
    refs.audioNowTitle.textContent = `${a.surahName} — Ayah ${a.numberInSurah}`;
    refs.audioNowMeta.textContent = RECITERS.find(r => r.id === state.settings.reciter)?.name ?? '';
    markPlayingCard(index);
  }

  function markPlayingCard(index) {
    document.querySelectorAll('.ayah-card').forEach(c => c.classList.remove('playing'));
    const card = el(`ayah-${index}`);
    if (card) {
      card.classList.add('playing');
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  refs.audioEl.addEventListener('play', () => {
    state.isPlaying = true;
    refs.playIcon.classList.add('hidden');
    refs.pauseIcon.classList.remove('hidden');
  });
  refs.audioEl.addEventListener('pause', () => {
    state.isPlaying = false;
    refs.playIcon.classList.remove('hidden');
    refs.pauseIcon.classList.add('hidden');
  });
  refs.audioEl.addEventListener('timeupdate', () => {
    if (!refs.audioEl.duration) return;
    refs.scrubber.value = (refs.audioEl.currentTime / refs.audioEl.duration) * 100;
    refs.curTime.textContent = formatTime(refs.audioEl.currentTime);
    refs.durTime.textContent = formatTime(refs.audioEl.duration);
  });
  refs.audioEl.addEventListener('ended', () => {
    if (state.repeatOne) { refs.audioEl.currentTime = 0; refs.audioEl.play(); return; }
    if (state.playingIndex < state.ayahs.length - 1) playAyah(state.playingIndex + 1);
  });

  refs.playPauseBtn.addEventListener('click', () => {
    if (!refs.audioEl.src) {
      if (state.ayahs.length) playAyah(0);
      return;
    }
    refs.audioEl.paused ? refs.audioEl.play() : refs.audioEl.pause();
  });
  refs.prevAyahBtn.addEventListener('click', () => { if (state.playingIndex > 0) playAyah(state.playingIndex - 1); });
  refs.nextAyahBtn.addEventListener('click', () => { if (state.playingIndex < state.ayahs.length - 1) playAyah(state.playingIndex + 1); });
  refs.repeatBtn.addEventListener('click', () => {
    state.repeatOne = !state.repeatOne;
    refs.repeatBtn.style.color = state.repeatOne ? 'var(--accent)' : '';
  });
  refs.scrubber.addEventListener('input', () => {
    if (refs.audioEl.duration) refs.audioEl.currentTime = (refs.scrubber.value / 100) * refs.audioEl.duration;
  });
  refs.speedSelect.addEventListener('change', () => { refs.audioEl.playbackRate = +refs.speedSelect.value; });
  refs.reciterSelect.addEventListener('change', () => {
    state.settings.reciter = refs.reciterSelect.value;
    saveSettings();
    reopenCurrent();
  });

  /* ---------------- Settings modal ---------------- */
  refs.settingsBtn.addEventListener('click', () => refs.settingsModal.classList.remove('hidden'));
  refs.closeSettings.addEventListener('click', () => refs.settingsModal.classList.add('hidden'));
  document.querySelectorAll('.swatch').forEach(sw => {
    sw.addEventListener('click', () => {
      state.settings.theme = sw.dataset.theme;
      applySettings();
      saveSettings();
    });
  });
  refs.scriptSelect.addEventListener('change', (e) => { state.settings.script = e.target.value; saveSettings(); reopenCurrent(); });
  refs.translationSelect.addEventListener('change', (e) => { state.settings.translation = e.target.value; saveSettings(); reopenCurrent(); });
  refs.showTranslationToggle.addEventListener('change', (e) => {
    state.settings.showTranslation = e.target.checked;
    applySettings();
    saveSettings();
  });
  refs.arabicPlus.addEventListener('click', () => { state.settings.arabicSize = Math.min(3.2, state.settings.arabicSize + 0.15); applySettings(); saveSettings(); });
  refs.arabicMinus.addEventListener('click', () => { state.settings.arabicSize = Math.max(1.2, state.settings.arabicSize - 0.15); applySettings(); saveSettings(); });
  refs.transPlus.addEventListener('click', () => { state.settings.translationSize = Math.min(1.6, state.settings.translationSize + 0.08); applySettings(); saveSettings(); });
  refs.transMinus.addEventListener('click', () => { state.settings.translationSize = Math.max(0.75, state.settings.translationSize - 0.08); applySettings(); saveSettings(); });

  /* ---------------- Sidebar toggle (mobile) ---------------- */
  if (window.innerWidth <= 960) {
    refs.sidebarToggle.style.display = 'flex';
  }
  refs.sidebarToggle.addEventListener('click', () => refs.sidebar.classList.toggle('collapsed'));

  /* ---------------- Init ---------------- */
  function populateReciterSelect() {
    refs.reciterSelect.innerHTML = RECITERS.map(r => `<option value="${r.id}">${r.name}</option>`).join('');
    refs.reciterSelect.value = state.settings.reciter;
  }

  function init() {
    el('year').textContent = new Date().getFullYear();

    state.settings = { ...state.settings, ...load(LS_KEYS.settings, {}) };
    state.bookmarks = load(LS_KEYS.bookmarks, []);

    applySettings();
    populateReciterSelect();
    renderJuzList();
    loadSurahList().then(() => {
      const last = load(LS_KEYS.lastRead, null);
      if (last?.type === 'surah') openSurah(last.number);
      else if (last?.type === 'juz') openJuz(last.number);
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
