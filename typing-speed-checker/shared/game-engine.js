/* Polyfill CanvasRenderingContext2D.roundRect for older Android WebViews */
if (typeof CanvasRenderingContext2D !== "undefined" && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    if (typeof r === "number") r = [r, r, r, r];
    else if (!Array.isArray(r)) r = [0, 0, 0, 0];
    const [tl = 0, tr = tl, br = tl, bl = tr] = r;
    this.moveTo(x + tl, y);
    this.lineTo(x + w - tr, y);
    this.quadraticCurveTo(x + w, y, x + w, y + tr);
    this.lineTo(x + w, y + h - br);
    this.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
    this.lineTo(x + bl, y + h);
    this.quadraticCurveTo(x, y + h, x, y + h - bl);
    this.lineTo(x, y + tl);
    this.quadraticCurveTo(x, y, x + tl, y);
    this.closePath();
    return this;
  };
}

/* ==========================================================================
   ZHH Tools — Shared Survival Typing Game Engine
   Handles: 60fps Canvas, visualViewport Mobile Keyboard, Dual Input,
   2-Strike Damage/Defeat Physics Hooks, Camera Shake, Combo Fire, Pro Results
   ========================================================================== */

(function (global) {
  function mountSurvivalGame(config) {
    // config: { slug, title, unit, soundType, intactLabel, damagedLabel,
    //           damageCallout, defeatTitle, defeatSub, createScene(ctx, state) }
    ZHH_DATA.initTheme();
    ZHH_DATA.markGamePlayed(config.slug);

    // Build unified game shell DOM
    document.body.classList.add("game-body");
    document.body.innerHTML = `
      <div class="page-transition-cover active" id="pageCover"></div>
      <div class="game-shell" id="gameShell">
        <div class="game-canvas-wrap" id="canvasWrap">
          <canvas id="gameCanvas"></canvas>
          <div class="combo-aura" id="comboAura"></div>
          <div class="damage-vignette" id="damageVignette"></div>

          <div class="game-hud">
            <div class="hud-group">
              <div class="hud-pill status-intact" id="hudStatus">
                <span id="hudHearts">♥♥</span>
                <span id="hudStatusText">${config.intactLabel || "INTACT"}</span>
              </div>
              <div class="hud-pill">
                <span class="lbl">${config.unitLabel || "DIST"}</span>
                <span id="hudDistance">0${config.unit || "m"}</span>
              </div>
              <div class="hud-pill">
                <span class="lbl">WPM</span>
                <span id="hudWpm">0</span>
              </div>
              <div class="hud-pill" id="hudComboPill">
                <span class="lbl">COMBO</span>
                <span id="hudCombo">0</span>
              </div>
            </div>

            <div class="hud-group">
              <button class="hud-icon-btn" id="btnNextRandom" title="Switch to Another Random Game" aria-label="Next Random Game">
                <svg viewBox="0 0 24 24"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>
              </button>
              <button class="hud-icon-btn" data-sound-toggle aria-label="Toggle Sound"></button>
              <button class="hud-icon-btn" id="btnQuickRestart" title="Restart Game" aria-label="Restart Game">
                <svg viewBox="0 0 24 24"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
              </button>
              <a class="hud-icon-btn" href="../../index.html" id="btnHome" title="Home" aria-label="Home">
                <svg viewBox="0 0 24 24"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/></svg>
              </a>
            </div>
          </div>

          <div class="arena-callout" id="arenaCallout"></div>

          <div class="tap-start-banner" id="tapStartBanner">
            Tap here or start typing to survive
          </div>
        </div>

        <div class="game-typing-dock" id="typingDock">
          <div class="game-word-stage">
            <div class="active-word-pill" id="activeWordPill"></div>
            <div class="next-word-preview" id="nextWordPreview"></div>
          </div>
          <div class="dock-hint" id="dockHint">${config.title} — Type every letter cleanly. 1st miss = Physics Damage, 2nd miss = Defeat</div>
        </div>

        <input
          id="mobileInput"
          class="hidden-type-input"
          type="text"
          inputmode="text"
          autocomplete="off"
          autocorrect="off"
          autocapitalize="off"
          spellcheck="false"
          aria-label="Type letters to play"
        />
      </div>

      <!-- Pro Claymorphism Result Modal -->
      <div class="result-overlay" id="resultOverlay">
        <div class="clay-card result-card">
          <div class="rank-header">
            <div class="rank-badge" id="resRankBadge">● Rookie</div>
            <div class="record-pill" id="resRecordPill" style="display:none;">★ NEW RECORD</div>
          </div>
          <h2 class="result-title" id="resTitle">${config.defeatTitle || "Run Ended"}</h2>
          <p class="result-sub" id="resSub">${config.defeatSub || "Review your survival telemetry below."}</p>

          <div class="stats-grid four-col">
            <div class="stat-tile">
              <div class="stat-val accent" id="resWpm">0</div>
              <div class="stat-lbl">Net WPM</div>
            </div>
            <div class="stat-tile">
              <div class="stat-val success" id="resAcc">100%</div>
              <div class="stat-lbl">Accuracy</div>
            </div>
            <div class="stat-tile">
              <div class="stat-val" id="resDist">0</div>
              <div class="stat-lbl">${config.unitLabel || "Score"}</div>
            </div>
            <div class="stat-tile">
              <div class="stat-val" id="resCombo">0</div>
              <div class="stat-lbl">Max Combo</div>
            </div>
          </div>

          <div class="stats-grid" style="margin-bottom:14px;">
            <div class="stat-tile">
              <div class="stat-val" id="resRaw" style="font-size:1.2rem;">0</div>
              <div class="stat-lbl">Raw WPM</div>
            </div>
            <div class="stat-tile">
              <div class="stat-val" id="resBest" style="font-size:1.2rem;">—</div>
              <div class="stat-lbl">Personal Best</div>
            </div>
          </div>

          <div class="weak-keys-box" id="weakKeysBox">
            <div class="weak-keys-title">
              <span>Weak Keys Analyzer</span>
              <span id="weakKeysHint" style="font-weight:600;opacity:0.75;">Top missed letters</span>
            </div>
            <div class="weak-keys-list" id="weakKeysList"></div>
          </div>

          <div class="result-actions">
            <button class="clay-btn-primary" id="btnPlayAgain">Play Again</button>
            <button class="clay-pill" id="btnResultRandom">Next Random Game</button>
            <a class="clay-pill" href="../../index.html" id="btnResultHome">Main Menu</a>
          </div>
        </div>
      </div>
    `;

    ZHH_SOUND.bindToggles();

    // Smooth entry fade
    const pageCover = document.getElementById("pageCover");
    requestAnimationFrame(() => {
      setTimeout(() => pageCover.classList.remove("active"), 40);
    });

    function navigateWithFade(url) {
      ZHH_SOUND.clayPop();
      pageCover.classList.add("active");
      setTimeout(() => { window.location.href = url; }, 280);
    }

    const shell = document.getElementById("gameShell");
    const canvasWrap = document.getElementById("canvasWrap");
    const canvas = document.getElementById("gameCanvas");
    const ctx = canvas.getContext("2d");
    const mobileInput = document.getElementById("mobileInput");
    const typingDock = document.getElementById("typingDock");
    const activeWordPill = document.getElementById("activeWordPill");
    const nextWordPreview = document.getElementById("nextWordPreview");
    const tapStartBanner = document.getElementById("tapStartBanner");
    const damageVignette = document.getElementById("damageVignette");
    const comboAura = document.getElementById("comboAura");
    const arenaCallout = document.getElementById("arenaCallout");
    const hudStatus = document.getElementById("hudStatus");
    const hudHearts = document.getElementById("hudHearts");
    const hudStatusText = document.getElementById("hudStatusText");
    const hudDistance = document.getElementById("hudDistance");
    const hudWpm = document.getElementById("hudWpm");
    const hudCombo = document.getElementById("hudCombo");
    const hudComboPill = document.getElementById("hudComboPill");
    const resultOverlay = document.getElementById("resultOverlay");

    // Game runtime state shared with individual scene
    const state = {
      width: 800,
      height: 500,
      dpr: Math.min(window.devicePixelRatio || 1, 2),
      time: 0,
      status: "ready", // ready | playing | damaged | defeated
      mistakes: 0,
      distance: 0,
      wordsCleared: 0,
      correctChars: 0,
      totalKeystrokes: 0,
      combo: 0,
      maxCombo: 0,
      comboFire: false,
      startTime: null,
      endTime: null,
      lastDamageTime: 0,
      shakeMag: 0,
      shakeX: 0,
      shakeY: 0,
      missMap: {},
      nextWordFn: ZHH_DATA.createGameWordStream(),
      currentWord: "",
      nextWord: "",
      charIdx: 0,
      defeatElapsed: 0
    };

    const scene = config.createScene(ctx, state);

    function resize() {
      // Smart Mobile visualViewport handler: keep entire game + dock above mobile keyboard
      const vv = window.visualViewport;
      if (vv) {
        shell.style.height = vv.height + "px";
        shell.style.top = vv.offsetTop + "px";
      } else {
        shell.style.height = window.innerHeight + "px";
        shell.style.top = "0px";
      }

      const rect = canvasWrap.getBoundingClientRect();
      state.width = Math.max(240, rect.width);
      state.height = Math.max(160, rect.height);
      state.dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(state.width * state.dpr);
      canvas.height = Math.floor(state.height * state.dpr);
      ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
      if (scene.onResize) scene.onResize(state.width, state.height);
    }

    window.addEventListener("resize", resize);
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", resize);
      window.visualViewport.addEventListener("scroll", resize);
    }

    let calloutTimer = null;
    function showCallout(text, kind = "danger", ms = 2000) {
      arenaCallout.textContent = text;
      arenaCallout.className = "arena-callout show " + kind;
      clearTimeout(calloutTimer);
      calloutTimer = setTimeout(() => {
        arenaCallout.classList.remove("show");
      }, ms);
    }

    function renderWordBar() {
      const w = state.currentWord;
      const idx = state.charIdx;
      const done = w.slice(0, idx);
      const cur = w[idx] || "";
      const rem = w.slice(idx + 1);
      activeWordPill.innerHTML =
        `<span class="ch-done">${done}</span><span class="ch-cur">${cur}</span><span class="ch-rem">${rem}</span>`;
      nextWordPreview.textContent = "NEXT: " + state.nextWord;
    }

    function computeMetrics() {
      const now = state.endTime || performance.now();
      const mins = state.startTime ? Math.max((now - state.startTime) / 60000, 1 / 60) : 1 / 60;
      const netWpm = state.correctChars > 0 ? Math.round((state.correctChars / 5) / mins) : 0;
      const rawWpm = state.totalKeystrokes > 0 ? Math.round((state.totalKeystrokes / 5) / mins) : 0;
      const acc = state.totalKeystrokes > 0
        ? Math.round((state.correctChars / state.totalKeystrokes) * 100)
        : 100;
      return { netWpm, rawWpm, acc };
    }

    function updateHud() {
      hudDistance.textContent = Math.floor(state.distance) + (config.unit || "m");
      const m = computeMetrics();
      hudWpm.textContent = m.netWpm;
      hudCombo.textContent = state.combo + (state.comboFire ? " 🔥" : "");
      hudComboPill.classList.toggle("combo-hot", state.comboFire);
      comboAura.classList.toggle("active", state.comboFire && state.status !== "defeated");
    }

    function resetGame() {
      state.status = "ready";
      state.mistakes = 0;
      state.distance = 0;
      state.wordsCleared = 0;
      state.correctChars = 0;
      state.totalKeystrokes = 0;
      state.combo = 0;
      state.maxCombo = 0;
      state.comboFire = false;
      state.startTime = null;
      state.endTime = null;
      state.lastDamageTime = 0;
      state.shakeMag = 0;
      state.missMap = {};
      state.defeatElapsed = 0;
      state.nextWordFn = ZHH_DATA.createGameWordStream();
      state.currentWord = state.nextWordFn();
      state.nextWord = state.nextWordFn();
      state.charIdx = 0;

      hudStatus.className = "hud-pill status-intact";
      hudHearts.textContent = "♥♥";
      hudStatusText.textContent = config.intactLabel || "INTACT";
      damageVignette.className = "damage-vignette";
      comboAura.classList.remove("active");
      arenaCallout.classList.remove("show");
      resultOverlay.classList.remove("visible");
      tapStartBanner.classList.remove("hidden");

      if (scene.reset) scene.reset();
      renderWordBar();
      updateHud();
    }

    function triggerShake(amount) {
      state.shakeMag = Math.max(state.shakeMag, amount);
    }

    function showResults() {
      const m = computeMetrics();
      const rank = ZHH_DATA.getRank(m.netWpm);
      const scoreVal = Math.floor(state.distance);
      const pbRes = ZHH_DATA.savePB("game_" + config.slug, {
        score: scoreVal,
        wpm: m.netWpm,
        acc: m.acc
      });

      const badge = document.getElementById("resRankBadge");
      badge.className = "rank-badge " + rank.cls;
      badge.textContent = `${rank.icon} ${rank.name}`;

      document.getElementById("resRecordPill").style.display = pbRes.isNew && scoreVal > 0 ? "inline-flex" : "none";
      document.getElementById("resWpm").textContent = m.netWpm;
      document.getElementById("resAcc").textContent = m.acc + "%";
      document.getElementById("resDist").textContent = scoreVal + (config.unit || "m");
      document.getElementById("resCombo").textContent = state.maxCombo;
      document.getElementById("resRaw").textContent = m.rawWpm;
      document.getElementById("resBest").textContent = pbRes.best
        ? `${pbRes.best.score}${config.unit || "m"} (${pbRes.best.wpm} WPM)`
        : "—";

      const weak = ZHH_DATA.getTopWeakKeys(state.missMap, 3);
      const weakList = document.getElementById("weakKeysList");
      if (weak.length === 0) {
        weakList.innerHTML = `<span style="color:var(--success);font-weight:700;font-size:0.88rem;">Zero weak keys recorded!</span>`;
      } else {
        weakList.innerHTML = weak
          .map((k) => `<div class="weak-key-cap">${k.label} <span>${k.count} miss${k.count > 1 ? "es" : ""}</span></div>`)
          .join("");
      }

      mobileInput.blur();
      resultOverlay.classList.add("visible");
    }

    function handleChar(rawChar) {
      if (state.status === "defeated") return;
      if (!rawChar || rawChar.length !== 1) return;
      const ch = rawChar.toLowerCase();
      if (!/^[a-z]$/.test(ch)) return;

      if (state.status === "ready") {
        state.status = "playing";
        state.startTime = performance.now();
        tapStartBanner.classList.add("hidden");
      }

      const expected = state.currentWord[state.charIdx];
      state.totalKeystrokes++;

      if (ch === expected) {
        // Correct letter!
        state.correctChars++;
        state.combo++;
        if (state.combo > state.maxCombo) state.maxCombo = state.combo;

        const stepGain = state.status === "damaged" ? 2.2 : 3.4;
        state.distance += stepGain;

        const prevFire = state.comboFire;
        state.comboFire = state.combo >= 15;
        if (!prevFire && state.comboFire) {
          ZHH_SOUND.comboMilestone();
          showCallout("COMBO FIRE x" + state.combo + "!", "fire", 1700);
        }

        ZHH_SOUND.action(config.soundType || "climb", state.combo);

        state.charIdx++;
        let wordDone = false;
        if (state.charIdx >= state.currentWord.length) {
          wordDone = true;
          state.wordsCleared++;
          state.distance += state.status === "damaged" ? 4 : 7;
          state.currentWord = state.nextWord;
          state.nextWord = state.nextWordFn();
          state.charIdx = 0;
          ZHH_SOUND.wordClear();
        }

        if (scene.onCorrect) scene.onCorrect({ ch, wordDone, combo: state.combo, damaged: state.status === "damaged" });
        renderWordBar();
        updateHud();
      } else {
        // Mistake!
        const now = performance.now();
        // 320ms grace window right after 1st mistake so accidental double-tap doesn't skip the 1-hand damaged phase
        if (state.mistakes === 1 && now - state.lastDamageTime < 320) {
          return;
        }

        state.missMap[expected] = (state.missMap[expected] || 0) + 1;
        state.combo = 0;
        state.comboFire = false;
        state.mistakes++;

        activeWordPill.classList.remove("hit-error");
        void activeWordPill.offsetWidth;
        activeWordPill.classList.add("hit-error");

        if (state.mistakes === 1) {
          // 1ST MISTAKE: PHYSICS DAMAGE STATE!
          state.status = "damaged";
          state.lastDamageTime = now;
          ZHH_SOUND.damageHit();
          triggerShake(16);

          hudStatus.className = "hud-pill status-damaged";
          hudHearts.textContent = "♥♡";
          hudStatusText.textContent = config.damagedLabel || "CRITICAL";

          damageVignette.className = "damage-vignette flash";
          setTimeout(() => {
            if (state.status === "damaged") {
              damageVignette.className = "damage-vignette critical-loop";
            }
          }, 360);

          showCallout(config.damageCallout || "CRITICAL DAMAGE — HANG ON!", "danger", 2600);
          if (scene.onDamage) scene.onDamage();
          updateHud();
        } else {
          // 2ND MISTAKE: DRAMATIC DEFEAT ANIMATION!
          state.status = "defeated";
          state.endTime = now;
          state.defeatElapsed = 0;
          ZHH_SOUND.defeatFall();
          triggerShake(26);

          hudStatus.className = "hud-pill status-damaged";
          hudHearts.textContent = "♡♡";
          hudStatusText.textContent = "LOST";

          damageVignette.className = "damage-vignette flash";
          showCallout(config.defeatCallout || "LOST CONTROL!", "danger", 1500);
          if (scene.onDefeat) scene.onDefeat();
          updateHud();

          setTimeout(() => {
            if (state.status === "defeated") {
              showResults();
            }
          }, 1350);
        }
      }
    }

    // Desktop physical keyboard support
    let lastMobileInputAt = 0;
    window.addEventListener("keydown", (e) => {
      if (resultOverlay.classList.contains("visible")) {
        if (e.key === "Enter") {
          ZHH_SOUND.clayPop();
          resetGame();
        }
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "Escape") return;
      if (document.activeElement === mobileInput && e.key === "Unidentified") return;
      if (e.key.length === 1 && /^[a-zA-Z]$/.test(e.key)) {
        e.preventDefault();
        lastMobileInputAt = performance.now();
        handleChar(e.key);
      }
    });

    // Mobile virtual keyboard support (Android/iOS clean handling)
    mobileInput.addEventListener("input", () => {
      const val = mobileInput.value;
      mobileInput.value = "";
      if (!val) return;
      if (performance.now() - lastMobileInputAt < 25) return;
      for (const ch of val) {
        if (/[a-zA-Z]/.test(ch)) {
          handleChar(ch);
        }
      }
    });

    function focusTyping() {
      if (resultOverlay.classList.contains("visible")) return;
      mobileInput.focus({ preventScroll: true });
      if (state.status === "ready") {
        tapStartBanner.classList.add("hidden");
      }
    }

    typingDock.addEventListener("click", focusTyping);
    canvasWrap.addEventListener("click", (e) => {
      if (e.target.closest(".hud-group")) return;
      focusTyping();
    });
    tapStartBanner.addEventListener("click", (e) => {
      e.stopPropagation();
      ZHH_SOUND.clayPop();
      focusTyping();
    });

    // Buttons
    document.getElementById("btnQuickRestart").addEventListener("click", () => {
      ZHH_SOUND.clayPop();
      resetGame();
      focusTyping();
    });

    document.getElementById("btnPlayAgain").addEventListener("click", () => {
      ZHH_SOUND.clayPop();
      resetGame();
      focusTyping();
    });

    function goNextRandom() {
      const next = ZHH_DATA.pickNextRandomGame(config.slug);
      navigateWithFade(`../${next.slug}/index.html`);
    }

    document.getElementById("btnNextRandom").addEventListener("click", goNextRandom);
    document.getElementById("btnResultRandom").addEventListener("click", goNextRandom);
    document.getElementById("btnHome").addEventListener("click", (e) => {
      e.preventDefault();
      navigateWithFade("../../index.html");
    });
    document.getElementById("btnResultHome").addEventListener("click", (e) => {
      e.preventDefault();
      navigateWithFade("../../index.html");
    });

    // 60fps Delta-Time Main Loop
    let lastTs = performance.now();
    let hudTick = 0;
    function frame(ts) {
      const dt = Math.min((ts - lastTs) / 1000, 0.05);
      lastTs = ts;
      state.time += dt;
      if (state.status === "defeated") {
        state.defeatElapsed += dt;
      }

      // Decay camera shake
      if (state.shakeMag > 0.1) {
        state.shakeX = (Math.random() * 2 - 1) * state.shakeMag;
        state.shakeY = (Math.random() * 2 - 1) * state.shakeMag;
        state.shakeMag *= Math.pow(0.0015, dt);
      } else {
        state.shakeMag = 0;
        state.shakeX = 0;
        state.shakeY = 0;
      }

      scene.update(dt);

      ctx.save();
      ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
      ctx.translate(state.shakeX, state.shakeY);
      scene.render(ctx, state.width, state.height);
      ctx.restore();

      hudTick += dt;
      if (hudTick > 0.25 && (state.status === "playing" || state.status === "damaged")) {
        hudTick = 0;
        updateHud();
      }

      requestAnimationFrame(frame);
    }

    resize();
    resetGame();
    requestAnimationFrame(frame);
  }

  global.ZHH_GAME_ENGINE = { mountSurvivalGame };
})(window);
