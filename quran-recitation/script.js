/* ============================
   QURAN RECITATION WITH Z-H-H
   script.js
   ============================ */

"use strict";

/* ===== QURAN DATA ===== */

const PARAS = [
  { n: 1,  arabic: "الم",               startSurah: 1   },
  { n: 2,  arabic: "سَيَقُولُ",           startSurah: 2   },
  { n: 3,  arabic: "تِلْكَ الرُّسُلُ",     startSurah: 3   },
  { n: 4,  arabic: "لَنْ تَنَالُوا",       startSurah: 4   },
  { n: 5,  arabic: "وَالْمُحْصَنَاتُ",     startSurah: 4   },
  { n: 6,  arabic: "لَا يُحِبُّ اللَّهُ", startSurah: 5   },
  { n: 7,  arabic: "وَإِذَا سَمِعُوا",     startSurah: 5   },
  { n: 8,  arabic: "وَلَوْ أَنَّنَا",      startSurah: 6   },
  { n: 9,  arabic: "قَالَ الْمَلَأُ",      startSurah: 7   },
  { n: 10, arabic: "وَاعْلَمُوا",          startSurah: 8   },
  { n: 11, arabic: "يَعْتَذِرُونَ",        startSurah: 9   },
  { n: 12, arabic: "وَمَا مِنْ دَابَّةٍ",   startSurah: 11  },
  { n: 13, arabic: "وَمَا أُبَرِّئُ",       startSurah: 12  },
  { n: 14, arabic: "رُبَمَا",              startSurah: 15  },
  { n: 15, arabic: "سُبْحَانَ الَّذِي",    startSurah: 17  },
  { n: 16, arabic: "قَالَ أَلَمْ",         startSurah: 18  },
  { n: 17, arabic: "اقْتَرَبَ لِلنَّاسِ",  startSurah: 21  },
  { n: 18, arabic: "قَدْ أَفْلَحَ",         startSurah: 23  },
  { n: 19, arabic: "وَقَالَ الَّذِينَ",    startSurah: 25  },
  { n: 20, arabic: "أَمَّنْ خَلَقَ",       startSurah: 27  },
  { n: 21, arabic: "اتْلُ مَا أُوحِيَ",    startSurah: 29  },
  { n: 22, arabic: "وَمَنْ يَقْنُتْ",      startSurah: 33  },
  { n: 23, arabic: "وَمَا لِيَ",           startSurah: 36  },
  { n: 24, arabic: "فَمَنْ أَظْلَمُ",       startSurah: 39  },
  { n: 25, arabic: "إِلَيْهِ يُرَدُّ",      startSurah: 41  },
  { n: 26, arabic: "حم",                  startSurah: 46  },
  { n: 27, arabic: "قَالَ فَمَا خَطْبُكُمْ",startSurah: 51  },
  { n: 28, arabic: "قَدْ سَمِعَ اللَّهُ",  startSurah: 58  },
  { n: 29, arabic: "تَبَارَكَ الَّذِي",    startSurah: 67  },
  { n: 30, arabic: "عَمَّ يَتَسَاءَلُونَ", startSurah: 78  },
];

const SURAHS = [
  { n: 1,   ar: "الفاتحة",     ur: "الفاتحہ",       rev: "Makki",  ayahs: 7   },
  { n: 2,   ar: "البقرة",      ur: "البقرہ",         rev: "Madani", ayahs: 286 },
  { n: 3,   ar: "آل عمران",    ur: "آل عمران",       rev: "Madani", ayahs: 200 },
  { n: 4,   ar: "النساء",      ur: "النساء",         rev: "Madani", ayahs: 176 },
  { n: 5,   ar: "المائدة",     ur: "المائدہ",        rev: "Madani", ayahs: 120 },
  { n: 6,   ar: "الأنعام",     ur: "الانعام",        rev: "Makki",  ayahs: 165 },
  { n: 7,   ar: "الأعراف",     ur: "الاعراف",        rev: "Makki",  ayahs: 206 },
  { n: 8,   ar: "الأنفال",     ur: "الانفال",        rev: "Madani", ayahs: 75  },
  { n: 9,   ar: "التوبة",      ur: "التوبہ",         rev: "Madani", ayahs: 129 },
  { n: 10,  ar: "يونس",        ur: "یونس",           rev: "Makki",  ayahs: 109 },
  { n: 11,  ar: "هود",         ur: "ہود",            rev: "Makki",  ayahs: 123 },
  { n: 12,  ar: "يوسف",        ur: "یوسف",           rev: "Makki",  ayahs: 111 },
  { n: 13,  ar: "الرعد",       ur: "الرعد",          rev: "Madani", ayahs: 43  },
  { n: 14,  ar: "إبراهيم",     ur: "ابراہیم",        rev: "Makki",  ayahs: 52  },
  { n: 15,  ar: "الحجر",       ur: "الحجر",          rev: "Makki",  ayahs: 99  },
  { n: 16,  ar: "النحل",       ur: "النحل",          rev: "Makki",  ayahs: 128 },
  { n: 17,  ar: "الإسراء",     ur: "الاسراء",        rev: "Makki",  ayahs: 111 },
  { n: 18,  ar: "الكهف",       ur: "الکہف",          rev: "Makki",  ayahs: 110 },
  { n: 19,  ar: "مريم",        ur: "مریم",           rev: "Makki",  ayahs: 98  },
  { n: 20,  ar: "طه",          ur: "طہٰ",            rev: "Makki",  ayahs: 135 },
  { n: 21,  ar: "الأنبياء",    ur: "الانبیاء",       rev: "Makki",  ayahs: 112 },
  { n: 22,  ar: "الحج",        ur: "الحج",           rev: "Madani", ayahs: 78  },
  { n: 23,  ar: "المؤمنون",    ur: "المومنون",       rev: "Makki",  ayahs: 118 },
  { n: 24,  ar: "النور",       ur: "النور",          rev: "Madani", ayahs: 64  },
  { n: 25,  ar: "الفرقان",     ur: "الفرقان",        rev: "Makki",  ayahs: 77  },
  { n: 26,  ar: "الشعراء",     ur: "الشعراء",        rev: "Makki",  ayahs: 227 },
  { n: 27,  ar: "النمل",       ur: "النمل",          rev: "Makki",  ayahs: 93  },
  { n: 28,  ar: "القصص",       ur: "القصص",          rev: "Makki",  ayahs: 88  },
  { n: 29,  ar: "العنكبوت",    ur: "العنکبوت",       rev: "Makki",  ayahs: 69  },
  { n: 30,  ar: "الروم",       ur: "الروم",          rev: "Makki",  ayahs: 60  },
  { n: 31,  ar: "لقمان",       ur: "لقمان",          rev: "Makki",  ayahs: 34  },
  { n: 32,  ar: "السجدة",      ur: "السجدۃ",         rev: "Makki",  ayahs: 30  },
  { n: 33,  ar: "الأحزاب",     ur: "الاحزاب",        rev: "Madani", ayahs: 73  },
  { n: 34,  ar: "سبأ",         ur: "سبا",            rev: "Makki",  ayahs: 54  },
  { n: 35,  ar: "فاطر",        ur: "فاطر",           rev: "Makki",  ayahs: 45  },
  { n: 36,  ar: "يس",          ur: "یٰسین",          rev: "Makki",  ayahs: 83  },
  { n: 37,  ar: "الصافات",     ur: "الصافات",        rev: "Makki",  ayahs: 182 },
  { n: 38,  ar: "ص",           ur: "صٓ",             rev: "Makki",  ayahs: 88  },
  { n: 39,  ar: "الزمر",       ur: "الزمر",          rev: "Makki",  ayahs: 75  },
  { n: 40,  ar: "غافر",        ur: "غافر",           rev: "Makki",  ayahs: 85  },
  { n: 41,  ar: "فصلت",        ur: "فصلت",           rev: "Makki",  ayahs: 54  },
  { n: 42,  ar: "الشورى",      ur: "الشوری",         rev: "Makki",  ayahs: 53  },
  { n: 43,  ar: "الزخرف",      ur: "الزخرف",         rev: "Makki",  ayahs: 89  },
  { n: 44,  ar: "الدخان",      ur: "الدخان",         rev: "Makki",  ayahs: 59  },
  { n: 45,  ar: "الجاثية",     ur: "الجاثیہ",        rev: "Makki",  ayahs: 37  },
  { n: 46,  ar: "الأحقاف",     ur: "الاحقاف",        rev: "Makki",  ayahs: 35  },
  { n: 47,  ar: "محمد",        ur: "محمد",           rev: "Madani", ayahs: 38  },
  { n: 48,  ar: "الفتح",       ur: "الفتح",          rev: "Madani", ayahs: 29  },
  { n: 49,  ar: "الحجرات",     ur: "الحجرات",        rev: "Madani", ayahs: 18  },
  { n: 50,  ar: "ق",           ur: "قٓ",             rev: "Makki",  ayahs: 45  },
  { n: 51,  ar: "الذاريات",    ur: "الذاریات",       rev: "Makki",  ayahs: 60  },
  { n: 52,  ar: "الطور",       ur: "الطور",          rev: "Makki",  ayahs: 49  },
  { n: 53,  ar: "النجم",       ur: "النجم",          rev: "Makki",  ayahs: 62  },
  { n: 54,  ar: "القمر",       ur: "القمر",          rev: "Makki",  ayahs: 55  },
  { n: 55,  ar: "الرحمن",      ur: "الرحمٰن",        rev: "Madani", ayahs: 78  },
  { n: 56,  ar: "الواقعة",     ur: "الواقعہ",        rev: "Makki",  ayahs: 96  },
  { n: 57,  ar: "الحديد",      ur: "الحدید",         rev: "Madani", ayahs: 29  },
  { n: 58,  ar: "المجادلة",    ur: "المجادلہ",       rev: "Madani", ayahs: 22  },
  { n: 59,  ar: "الحشر",       ur: "الحشر",          rev: "Madani", ayahs: 24  },
  { n: 60,  ar: "الممتحنة",    ur: "الممتحنہ",       rev: "Madani", ayahs: 13  },
  { n: 61,  ar: "الصف",        ur: "الصف",           rev: "Madani", ayahs: 14  },
  { n: 62,  ar: "الجمعة",      ur: "الجمعۃ",         rev: "Madani", ayahs: 11  },
  { n: 63,  ar: "المنافقون",   ur: "المنافقون",      rev: "Madani", ayahs: 11  },
  { n: 64,  ar: "التغابن",     ur: "التغابن",        rev: "Madani", ayahs: 18  },
  { n: 65,  ar: "الطلاق",      ur: "الطلاق",         rev: "Madani", ayahs: 12  },
  { n: 66,  ar: "التحريم",     ur: "التحریم",        rev: "Madani", ayahs: 12  },
  { n: 67,  ar: "الملك",       ur: "الملک",          rev: "Makki",  ayahs: 30  },
  { n: 68,  ar: "القلم",       ur: "القلم",          rev: "Makki",  ayahs: 52  },
  { n: 69,  ar: "الحاقة",      ur: "الحاقۃ",         rev: "Makki",  ayahs: 52  },
  { n: 70,  ar: "المعارج",     ur: "المعارج",        rev: "Makki",  ayahs: 44  },
  { n: 71,  ar: "نوح",         ur: "نوح",            rev: "Makki",  ayahs: 28  },
  { n: 72,  ar: "الجن",        ur: "الجن",           rev: "Makki",  ayahs: 28  },
  { n: 73,  ar: "المزمل",      ur: "المزمل",         rev: "Makki",  ayahs: 20  },
  { n: 74,  ar: "المدثر",      ur: "المدثر",         rev: "Makki",  ayahs: 56  },
  { n: 75,  ar: "القيامة",     ur: "القیامۃ",        rev: "Makki",  ayahs: 40  },
  { n: 76,  ar: "الإنسان",     ur: "الانسان",        rev: "Madani", ayahs: 31  },
  { n: 77,  ar: "المرسلات",    ur: "المرسلات",       rev: "Makki",  ayahs: 50  },
  { n: 78,  ar: "النبأ",       ur: "النبا",          rev: "Makki",  ayahs: 40  },
  { n: 79,  ar: "النازعات",    ur: "النازعات",       rev: "Makki",  ayahs: 46  },
  { n: 80,  ar: "عبس",         ur: "عبس",            rev: "Makki",  ayahs: 42  },
  { n: 81,  ar: "التكوير",     ur: "التکویر",        rev: "Makki",  ayahs: 29  },
  { n: 82,  ar: "الانفطار",    ur: "الانفطار",       rev: "Makki",  ayahs: 19  },
  { n: 83,  ar: "المطففين",    ur: "المطففین",       rev: "Makki",  ayahs: 36  },
  { n: 84,  ar: "الانشقاق",    ur: "الانشقاق",       rev: "Makki",  ayahs: 25  },
  { n: 85,  ar: "البروج",      ur: "البروج",         rev: "Makki",  ayahs: 22  },
  { n: 86,  ar: "الطارق",      ur: "الطارق",         rev: "Makki",  ayahs: 17  },
  { n: 87,  ar: "الأعلى",      ur: "الاعلیٰ",        rev: "Makki",  ayahs: 19  },
  { n: 88,  ar: "الغاشية",     ur: "الغاشیہ",        rev: "Makki",  ayahs: 26  },
  { n: 89,  ar: "الفجر",       ur: "الفجر",          rev: "Makki",  ayahs: 30  },
  { n: 90,  ar: "البلد",       ur: "البلد",          rev: "Makki",  ayahs: 20  },
  { n: 91,  ar: "الشمس",       ur: "الشمس",          rev: "Makki",  ayahs: 15  },
  { n: 92,  ar: "الليل",       ur: "الّیل",          rev: "Makki",  ayahs: 21  },
  { n: 93,  ar: "الضحى",       ur: "الضحٰی",         rev: "Makki",  ayahs: 11  },
  { n: 94,  ar: "الشرح",       ur: "الم نشرح",       rev: "Makki",  ayahs: 8   },
  { n: 95,  ar: "التين",       ur: "التین",          rev: "Makki",  ayahs: 8   },
  { n: 96,  ar: "العلق",       ur: "العلق",          rev: "Makki",  ayahs: 19  },
  { n: 97,  ar: "القدر",       ur: "القدر",          rev: "Makki",  ayahs: 5   },
  { n: 98,  ar: "البينة",      ur: "البینہ",         rev: "Madani", ayahs: 8   },
  { n: 99,  ar: "الزلزلة",     ur: "الزلزلہ",        rev: "Madani", ayahs: 8   },
  { n: 100, ar: "العاديات",    ur: "العادیات",       rev: "Makki",  ayahs: 11  },
  { n: 101, ar: "القارعة",     ur: "القارعۃ",        rev: "Makki",  ayahs: 11  },
  { n: 102, ar: "التكاثر",     ur: "التکاثر",        rev: "Makki",  ayahs: 8   },
  { n: 103, ar: "العصر",       ur: "العصر",          rev: "Makki",  ayahs: 3   },
  { n: 104, ar: "الهمزة",      ur: "الہمزہ",         rev: "Makki",  ayahs: 9   },
  { n: 105, ar: "الفيل",       ur: "الفیل",          rev: "Makki",  ayahs: 5   },
  { n: 106, ar: "قريش",        ur: "قریش",           rev: "Makki",  ayahs: 4   },
  { n: 107, ar: "الماعون",     ur: "الماعون",        rev: "Makki",  ayahs: 7   },
  { n: 108, ar: "الكوثر",      ur: "الکوثر",         rev: "Makki",  ayahs: 3   },
  { n: 109, ar: "الكافرون",    ur: "الکافرون",       rev: "Makki",  ayahs: 6   },
  { n: 110, ar: "النصر",       ur: "النصر",          rev: "Madani", ayahs: 3   },
  { n: 111, ar: "المسد",       ur: "المسد",          rev: "Makki",  ayahs: 5   },
  { n: 112, ar: "الإخلاص",     ur: "الاخلاص",        rev: "Makki",  ayahs: 4   },
  { n: 113, ar: "الفلق",       ur: "الفلق",          rev: "Makki",  ayahs: 5   },
  { n: 114, ar: "الناس",       ur: "الناس",          rev: "Makki",  ayahs: 6   },
];

/* ===== AUDIO URL BUILDERS ===== */

function pad3(n) {
  return String(n).padStart(3, "0");
}

/* Primary CDN — Islamic Network */
function primaryUrl(surahNum) {
  return "https://cdn.islamic.network/quran/audio-surah/128/ar.alafasy/" + pad3(surahNum) + ".mp3";
}

/* Fallback CDN — mp3quran.net (Mishary Alafasy = afs) */
function fallbackUrl(surahNum) {
  return "https://server8.mp3quran.net/afs/" + pad3(surahNum) + ".mp3";
}

/* ===== STATE ===== */
let audioEl = null;
let currentSurahNum = null;
let tryingFallback = false;

/* ===== DOM REFS ===== */
const playerSection  = document.getElementById("player-section");
const playerError    = document.getElementById("player-error");
const playerArabic   = document.getElementById("player-arabic");
const playerUrdu     = document.getElementById("player-urdu");
const playBtn        = document.getElementById("play-btn");
const playIcon       = document.getElementById("play-icon");
const pauseIcon      = document.getElementById("pause-icon");
const spinnerEl      = document.getElementById("spinner");
const progressFill   = document.getElementById("progress-fill");
const progressInput  = document.getElementById("progress-input");
const timeCurrentEl  = document.getElementById("time-current");
const timeDurationEl = document.getElementById("time-duration");
const volumeSlider   = document.getElementById("volume-slider");
const searchInput    = document.getElementById("search-input");
const surahList      = document.getElementById("surah-list");
const noResults      = document.getElementById("no-results");

/* ===== HELPERS ===== */

function fmtTime(secs) {
  if (!isFinite(secs) || isNaN(secs) || secs < 0) return "0:00";
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return m + ":" + (s < 10 ? "0" : "") + s;
}

function showSpinner(yes) {
  spinnerEl.style.display = yes ? "flex" : "none";
  playIcon.style.display  = yes ? "none" : "block";
  pauseIcon.style.display = "none";
}

function showPause(playing) {
  spinnerEl.style.display  = "none";
  playIcon.style.display   = playing ? "none" : "block";
  pauseIcon.style.display  = playing ? "block" : "none";
}

function showError(yes) {
  playerError.classList.toggle("visible", yes);
}

/* ===== AUDIO ENGINE ===== */

function buildAudio(url) {
  if (audioEl) {
    audioEl.pause();
    audioEl.src = "";
    audioEl.removeAttribute("src");
    audioEl.load();
  }

  audioEl = new Audio();
  audioEl.volume = parseFloat(volumeSlider.value);
  audioEl.preload = "metadata";
  /* NOTE: NO crossOrigin attribute — avoids CORS failures */
  audioEl.src = url;

  audioEl.addEventListener("waiting",        () => showSpinner(true));
  audioEl.addEventListener("canplay",        () => showPause(false));
  audioEl.addEventListener("playing",        () => showPause(true));
  audioEl.addEventListener("pause",          () => showPause(false));
  audioEl.addEventListener("ended",          () => { showPause(false); resetProgress(); });

  audioEl.addEventListener("timeupdate", () => {
    if (!audioEl.duration) return;
    const pct = (audioEl.currentTime / audioEl.duration) * 100;
    progressFill.style.width = pct + "%";
    progressInput.value = audioEl.currentTime;
    timeCurrentEl.textContent = fmtTime(audioEl.currentTime);
  });

  audioEl.addEventListener("durationchange", () => {
    progressInput.max = audioEl.duration || 0;
    timeDurationEl.textContent = fmtTime(audioEl.duration);
  });

  audioEl.addEventListener("error", () => {
    if (!tryingFallback) {
      tryingFallback = true;
      const fbUrl = fallbackUrl(currentSurahNum);
      buildAudio(fbUrl);
      autoPlay();
    } else {
      showSpinner(false);
      showPause(false);
      showError(true);
    }
  });
}

function resetProgress() {
  progressFill.style.width = "0%";
  progressInput.value = 0;
  timeCurrentEl.textContent = "0:00";
}

function autoPlay() {
  showSpinner(true);
  showError(false);
  playBtn.disabled = false;
  audioEl.play().catch(() => {
    /* Autoplay blocked by browser — show play button for user to click */
    showSpinner(false);
    showPause(false);
  });
}

function loadAndPlay(surahNum, titleArabic, titleUrdu) {
  currentSurahNum = surahNum;
  tryingFallback  = false;

  playerArabic.textContent = titleArabic;
  playerUrdu.textContent   = titleUrdu;
  playerSection.classList.add("visible");
  showError(false);
  resetProgress();
  showSpinner(true);

  buildAudio(primaryUrl(surahNum));
  autoPlay();

  setTimeout(() => {
    playerSection.scrollIntoView({ behavior: "smooth", block: "center" });
  }, 120);
}

/* ===== PLAY/PAUSE BUTTON ===== */

playBtn.addEventListener("click", () => {
  if (!audioEl) return;
  if (audioEl.paused) {
    audioEl.play().catch(() => {});
  } else {
    audioEl.pause();
  }
});

/* ===== SEEK ===== */

progressInput.addEventListener("input", () => {
  if (!audioEl || !audioEl.duration) return;
  audioEl.currentTime = parseFloat(progressInput.value);
});

/* ===== VOLUME ===== */

volumeSlider.addEventListener("input", () => {
  if (audioEl) audioEl.volume = parseFloat(volumeSlider.value);
});

/* ===== TABS ===== */

const tabBtns    = document.querySelectorAll(".tab-btn");
const paraPanel  = document.getElementById("para-panel");
const surahPanel = document.getElementById("surah-panel");

tabBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    tabBtns.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    const tab = btn.dataset.tab;
    paraPanel.classList.toggle("active",  tab === "para");
    surahPanel.classList.toggle("active", tab === "surah");
  });
});

/* ===== BUILD PARA GRID ===== */

function buildParaGrid() {
  const grid = document.getElementById("para-grid");
  PARAS.forEach(p => {
    const card = document.createElement("button");
    card.className = "para-card";
    card.dataset.para = p.n;
    card.innerHTML =
      '<span class="para-num">' + p.n + '</span>' +
      '<span class="para-arabic">' + p.arabic + '</span>' +
      '<span class="para-label">پارہ ' + p.n + '</span>' +
      '<span class="playing-badge" style="display:none;">' +
        '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>' +
      '</span>';

    card.addEventListener("click", () => {
      /* Deselect all para cards */
      document.querySelectorAll(".para-card").forEach(c => {
        c.classList.remove("selected");
        c.querySelector(".playing-badge").style.display = "none";
      });
      card.classList.add("selected");
      card.querySelector(".playing-badge").style.display = "flex";

      /* Play the first surah of this para */
      const surahNum = p.startSurah;
      const surah = SURAHS.find(s => s.n === surahNum);
      const titleArabic = "پارہ " + p.n + " — " + p.arabic;
      const titleUrdu   = surah ? surah.ur : "";
      loadAndPlay(surahNum, titleArabic, titleUrdu);
    });

    grid.appendChild(card);
  });
}

/* ===== BUILD SURAH LIST ===== */

function buildSurahList() {
  SURAHS.forEach(s => {
    const card = document.createElement("button");
    card.className = "surah-card";
    card.dataset.surah = s.n;
    card.innerHTML =
      '<div class="surah-num-badge">' + s.n + '</div>' +
      '<div class="surah-info">' +
        '<span class="surah-name-arabic">' + s.ar + '</span>' +
        '<div class="surah-meta">' +
          '<span class="surah-name-urdu">' + s.ur + ' — ' + s.ayahs + ' آیات</span>' +
          '<span class="surah-badge ' + (s.rev === "Makki" ? "makki" : "madani") + '">' +
            (s.rev === "Makki" ? "مکی" : "مدنی") +
          '</span>' +
        '</div>' +
      '</div>';

    card.addEventListener("click", () => {
      document.querySelectorAll(".surah-card").forEach(c => c.classList.remove("selected"));
      card.classList.add("selected");
      loadAndPlay(s.n, s.ar, s.ur);
    });

    surahList.appendChild(card);
  });
}

/* ===== SEARCH ===== */

searchInput.addEventListener("input", () => {
  const q = searchInput.value.trim().toLowerCase();
  let anyVisible = false;
  document.querySelectorAll(".surah-card").forEach(card => {
    const n = parseInt(card.dataset.surah, 10);
    const s = SURAHS.find(x => x.n === n);
    if (!s) return;
    const matches =
      s.ar.includes(q) ||
      s.ur.includes(q) ||
      s.n.toString().includes(q);
    card.style.display = matches ? "" : "none";
    if (matches) anyVisible = true;
  });
  noResults.style.display = anyVisible ? "none" : "block";
});

/* ===== INIT ===== */

buildParaGrid();
buildSurahList();
