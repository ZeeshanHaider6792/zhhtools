/* ==========================================================================
   ZHH Tools — Shared Content, Personal Best Storage, Ranks & Game Queue
   ========================================================================== */

(function (global) {
  const THEME_KEY = "zhh_typing_theme";
  const PB_KEY = "zhh_typing_pb_v1";
  const QUEUE_KEY = "zhh_typing_game_queue";
  const LAST_GAME_KEY = "zhh_typing_last_game";

  const GAMES = [
    {
      slug: "cliff-climber",
      name: "Cliff Survival Climber",
      short: "Cliff Climber",
      tag: "Mountain Physics",
      accent: "#38bdf8",
      desc: "Scale a freezing vertical cliff face. One slip injures your arm into single-hand physics."
    },
    {
      slug: "skyline-tightrope",
      name: "Skyline Tightrope Walker",
      short: "Skyline Tightrope",
      tag: "High-Altitude Balance",
      accent: "#fb923c",
      desc: "Cross a swaying steel wire high above twilight skyscrapers. Fight sudden gusts on one foot."
    },
    {
      slug: "highway-drift",
      name: "Midnight Highway Drift",
      short: "Highway Drift",
      tag: "Neon Rain Chase",
      accent: "#e879f9",
      desc: "Tear through wet neon asphalt at full boost. Blow a tire and control wild fishtail drift."
    },
    {
      slug: "samurai-deflect",
      name: "Samurai Blade Deflect",
      short: "Samurai Deflect",
      tag: "Moonlit Katana",
      accent: "#f43f5e",
      desc: "Slice incoming arrows and shurikens in crisp slow motion beneath a crimson moon."
    },
    {
      slug: "deep-sea-escape",
      name: "Deep Sea Escape",
      short: "Deep Sea Escape",
      tag: "Abyssal Survival",
      accent: "#2dd4bf",
      desc: "Swim from a sunken wreck toward sunlight while a giant shadow stalks from the deep."
    },
    {
      slug: "orbital-asteroid",
      name: "Orbital Asteroid Run",
      short: "Orbital Asteroid",
      tag: "Zero-G Thrusters",
      accent: "#818cf8",
      desc: "Dodge tumbling space rocks with twin plasma thrusters. Lose an engine and fight the spin."
    }
  ];

  /* Rich natural English sentences for Classic Speed Test */
  const CLASSIC_SENTENCES = [
    "Every great craft begins with steady rhythm and calm focus rather than rushing through the first few lines.",
    "Morning light spilled across the glass desk while quiet rain tapped softly against the tall corner window.",
    "Fast typing is built from clean muscle memory, accurate finger placement, and trusting your natural pace.",
    "Small digital tools solve real everyday problems when their interfaces stay clear, nimble, and respectful of time.",
    "Clouds drifted past the mountain ridge as cold wind carried the sharp scent of pine through the valley.",
    "Good design removes friction until the screen fades away and only your thoughts remain flowing into text.",
    "Across busy city avenues, glowing signs reflected on damp asphalt while midnight trains hummed underground.",
    "Precision always beats panic because fixing a single broken word costs more momentum than typing smoothly.",
    "Engineers and artists share the same habit of iterating quietly until every tiny detail feels effortless.",
    "Waves rolled over smooth coastal stones under a pale silver sky, erasing old footprints with each tide.",
    "Learning a skill takes patience on ordinary days when progress feels invisible until suddenly everything clicks.",
    "The horizon shifted from deep cobalt to warm amber as satellites traced faint arcs across the upper atmosphere.",
    "Clear communication saves hours of guesswork and turns complicated ideas into simple steps anyone can follow.",
    "When your hands relax above the home row, speed rises naturally without forcing tension into your wrists.",
    "Bright ideas rarely arrive fully polished; they grow sharper through testing, feedback, and honest refinement.",
    "Lanterns swayed gently along the narrow stone lane while distant music echoed between warm brick walls.",
    "Modern browsers can animate worlds, synthesize crisp audio, and run real physics right inside a single tab.",
    "Keep your eyes half a word ahead of your fingers so your brain schedules each keystroke before it lands.",
    "Stars emerged above the quiet desert canyon as the air cooled and shadows stretched across red sandstone.",
    "Consistency transforms brief daily practice into remarkable fluency faster than occasional marathon sessions.",
    "A well-balanced keyboard responds with a soft rhythmic pulse that makes writing long paragraphs genuinely fun.",
    "Curiosity opens doors that routine walks right past, rewarding anyone willing to ask how things really work.",
    "Deep beneath the ocean surface, beams of sunlight dance like liquid curtains over silent coral reefs.",
    "Every mistake carries useful data when you notice which keys trip you up and slow down just enough to master them."
  ];

  /* Crisp, punchy English words for Game Mode survival typing (escalating length) */
  const GAME_WORDS_EASY = [
    "grip", "hold", "climb", "edge", "wind", "peak", "rock", "rope", "step", "leap",
    "rush", "dash", "glow", "neon", "rain", "fast", "spin", "burn", "volt", "lane",
    "blade", "moon", "slash", "spark", "steel", "guard", "swift", "focus", "calm", "strike",
    "dive", "swim", "tide", "deep", "reef", "wave", "air", "rise", "blue", "fins",
    "star", "void", "orbit", "burn", "hull", "core", "nova", "warp", "beam", "flux"
  ];

  const GAME_WORDS_MED = [
    "balance", "gravity", "horizon", "summit", "granite", "shelter", "anchor", "glacier",
    "skyline", "wireway", "breeze", "steady", "altitude", "voltage", "asphalt", "overdrive",
    "drift", "phantom", "velocity", "crimson", "katana", "deflect", "blossom", "shadow",
    "current", "surface", "pressure", "oxygen", "lantern", "trench", "thruster", "asteroid",
    "nebula", "cosmos", "eclipse", "reactor", "momentum", "reflex", "survive", "clarity",
    "precision", "impulse", "vanguard", "zenith", "catalyst", "kinetic", "turbulent", "beacon"
  ];

  const GAME_WORDS_HARD = [
    "avalanche", "suspension", "equilibrium", "adrenaline", "slipstream", "afterburner",
    "thunderbolt", "counterstrike", "shuriken", "submerged", "bioluminescent", "decompression",
    "trajectory", "atmospheric", "hyperdrive", "gravitational", "resilience", "unstoppable",
    "acceleration", "equilibrium", "chronometer", "lightning", "wilderness", "stratosphere"
  ];

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function applyTheme(theme) {
    const t = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", t);
    localStorage.setItem(THEME_KEY, t);
    return t;
  }

  function initTheme() {
    const params = new URLSearchParams(window.location.search);
    const qTheme = params.get("theme");
    const saved = localStorage.getItem(THEME_KEY);
    const theme = qTheme === "dark" || qTheme === "light" ? qTheme : (saved || "dark");
    return applyTheme(theme);
  }

  function getPBStore() {
    try {
      return JSON.parse(localStorage.getItem(PB_KEY) || "{}");
    } catch {
      return {};
    }
  }

  function savePB(key, metricObj) {
    const store = getPBStore();
    const prev = store[key] || null;
    let isNew = false;
    if (!prev || (metricObj.score != null ? metricObj.score > (prev.score || 0) : metricObj.wpm > (prev.wpm || 0))) {
      store[key] = { ...metricObj, updatedAt: Date.now() };
      localStorage.setItem(PB_KEY, JSON.stringify(store));
      isNew = true;
    }
    return { isNew, best: store[key] };
  }

  function getPB(key) {
    const store = getPBStore();
    return store[key] || null;
  }

  function getRank(wpm) {
    if (wpm >= 90) return { name: "Godspeed", cls: "rank-godspeed", icon: "⚡" };
    if (wpm >= 70) return { name: "Phantom", cls: "rank-phantom", icon: "✦" };
    if (wpm >= 50) return { name: "Velocity", cls: "rank-velocity", icon: "▲" };
    if (wpm >= 30) return { name: "Swift", cls: "rank-swift", icon: "◆" };
    return { name: "Rookie", cls: "rank-rookie", icon: "●" };
  }

  /* Smart non-repeating random game picker so user gets a DIFFERENT game every time */
  function pickNextRandomGame(excludeSlug = null) {
    let queue = [];
    try {
      queue = JSON.parse(localStorage.getItem(QUEUE_KEY) || "[]");
    } catch {
      queue = [];
    }
    const validSlugs = GAMES.map((g) => g.slug);
    queue = queue.filter((s) => validSlugs.includes(s));

    const last = excludeSlug || localStorage.getItem(LAST_GAME_KEY);

    if (queue.length === 0) {
      queue = shuffle(validSlugs);
      // Ensure first item in fresh cycle is not the same as the last played game
      if (last && queue[0] === last && queue.length > 1) {
        const swapIdx = 1 + Math.floor(Math.random() * (queue.length - 1));
        [queue[0], queue[swapIdx]] = [queue[swapIdx], queue[0]];
      }
    } else if (last && queue[0] === last && queue.length > 1) {
      const first = queue.shift();
      queue.push(first);
    }

    const pickedSlug = queue.shift();
    localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
    localStorage.setItem(LAST_GAME_KEY, pickedSlug);
    return GAMES.find((g) => g.slug === pickedSlug) || GAMES[0];
  }

  function markGamePlayed(slug) {
    localStorage.setItem(LAST_GAME_KEY, slug);
    try {
      let queue = JSON.parse(localStorage.getItem(QUEUE_KEY) || "[]");
      queue = queue.filter((s) => s !== slug);
      localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
    } catch {}
  }

  function generateClassicText(targetWords = 180) {
    const pool = shuffle(CLASSIC_SENTENCES);
    const out = [];
    let count = 0;
    let idx = 0;
    while (count < targetWords) {
      const s = pool[idx % pool.length];
      out.push(s);
      count += s.split(" ").length;
      idx++;
    }
    return out.join(" ");
  }

  function createGameWordStream() {
    let easy = shuffle(GAME_WORDS_EASY);
    let med = shuffle(GAME_WORDS_MED);
    let hard = shuffle(GAME_WORDS_HARD);
    let wordsServed = 0;

    return function nextWord() {
      wordsServed++;
      let pool;
      if (wordsServed <= 4) {
        if (!easy.length) easy = shuffle(GAME_WORDS_EASY);
        pool = easy;
      } else if (wordsServed <= 12) {
        if (Math.random() < 0.35) {
          if (!easy.length) easy = shuffle(GAME_WORDS_EASY);
          pool = easy;
        } else {
          if (!med.length) med = shuffle(GAME_WORDS_MED);
          pool = med;
        }
      } else {
        const r = Math.random();
        if (r < 0.55) {
          if (!med.length) med = shuffle(GAME_WORDS_MED);
          pool = med;
        } else {
          if (!hard.length) hard = shuffle(GAME_WORDS_HARD);
          pool = hard;
        }
      }
      return pool.pop();
    };
  }

  function getTopWeakKeys(missMap, limit = 3) {
    return Object.entries(missMap || {})
      .filter(([, count]) => count > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([char, count]) => ({
        label: char === " " ? "SPACE" : char.toUpperCase(),
        count
      }));
  }

  function showToast(msg) {
    let el = document.querySelector(".zhh-toast");
    if (!el) {
      el = document.createElement("div");
      el.className = "zhh-toast";
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove("show"), 2200);
  }

  global.ZHH_DATA = {
    GAMES,
    applyTheme,
    initTheme,
    getPB,
    savePB,
    getRank,
    pickNextRandomGame,
    markGamePlayed,
    generateClassicText,
    createGameWordStream,
    getTopWeakKeys,
    showToast
  };
})(window);
