/* ==========================================================================
   ZHH Tools — Zero-Lag Procedural Web Audio Sound Engine
   100% offline synthesized effects (no MP3 files needed)
   ========================================================================== */

(function (global) {
  const MUTE_KEY = "zhh_typing_muted";
  let ctx = null;
  let muted = localStorage.getItem(MUTE_KEY) === "1";

  function ensureCtx() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function makeNoiseBuffer(c, duration) {
    const length = Math.max(1, Math.floor(c.sampleRate * duration));
    const buffer = c.createBuffer(1, length, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  const Sound = {
    isMuted() {
      return muted;
    },

    setMuted(val) {
      muted = !!val;
      localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
      this.syncButtons();
      if (!muted) this.clayPop();
    },

    toggleMute() {
      this.setMuted(!muted);
      return muted;
    },

    syncButtons() {
      document.querySelectorAll("[data-sound-toggle]").forEach((btn) => {
        btn.classList.toggle("muted", muted);
        btn.setAttribute("aria-label", muted ? "Unmute sound" : "Mute sound");
        btn.title = muted ? "Sound Off (Click to Unmute)" : "Sound On (Click to Mute)";
        btn.innerHTML = muted
          ? `<svg viewBox="0 0 24 24"><path d="M11 5L6 9H2v6h4l5 4V5z"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`
          : `<svg viewBox="0 0 24 24"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`;
      });
    },

    bindToggles() {
      document.querySelectorAll("[data-sound-toggle]").forEach((btn) => {
        if (btn._zhhBound) return;
        btn._zhhBound = true;
        btn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          this.toggleMute();
        });
      });
      this.syncButtons();
    },

    /* Soft tactile claymorphism UI click */
    clayPop(pitchMul = 1) {
      const c = ensureCtx();
      if (!c) return;
      const now = c.currentTime;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(340 * pitchMul, now);
      osc.frequency.exponentialRampToValueAtTime(620 * pitchMul, now + 0.065);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(gain).connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    },

    /* Crisp mechanical keyboard thock — pitch climbs subtly with combo */
    keyThock(combo = 0) {
      const c = ensureCtx();
      if (!c) return;
      const now = c.currentTime;
      const boost = Math.min(combo, 35) * 7;

      // Low body thock
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(195 + boost * 0.5, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.045);
      g.gain.setValueAtTime(0.13, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.connect(g).connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.055);

      // Subtle tactile click transient
      const noise = c.createBufferSource();
      noise.buffer = makeNoiseBuffer(c, 0.025);
      const bp = c.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(2200 + boost * 15, now);
      bp.Q.value = 1.6;
      const ng = c.createGain();
      ng.gain.setValueAtTime(0.05, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.022);
      noise.connect(bp).connect(ng).connect(c.destination);
      noise.start(now);
    },

    /* Game-specific action feedback layered lightly with typing */
    action(type, combo = 0) {
      const c = ensureCtx();
      if (!c) return;
      const now = c.currentTime;
      this.keyThock(combo);

      if (type === "climb") {
        // Gritty rock grab crunch
        const n = c.createBufferSource();
        n.buffer = makeNoiseBuffer(c, 0.06);
        const f = c.createBiquadFilter();
        f.type = "bandpass";
        f.frequency.setValueAtTime(900 + Math.random() * 400, now);
        const g = c.createGain();
        g.gain.setValueAtTime(0.07, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
        n.connect(f).connect(g).connect(c.destination);
        n.start(now);
      } else if (type === "slash") {
        // Metallic katana slice
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(1400 + Math.random() * 300, now);
        osc.frequency.exponentialRampToValueAtTime(320, now + 0.09);
        const hp = c.createBiquadFilter();
        hp.type = "highpass";
        hp.frequency.value = 900;
        g.gain.setValueAtTime(0.07, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
        osc.connect(hp).connect(g).connect(c.destination);
        osc.start(now);
        osc.stop(now + 0.1);
      } else if (type === "turbo") {
        // Synth engine pulse
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(110 + Math.min(combo, 30) * 4, now);
        osc.frequency.exponentialRampToValueAtTime(190 + Math.min(combo, 30) * 5, now + 0.07);
        const lp = c.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = 650;
        g.gain.setValueAtTime(0.065, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.connect(lp).connect(g).connect(c.destination);
        osc.start(now);
        osc.stop(now + 0.085);
      } else if (type === "swim") {
        // Bubble bloop
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(760, now + 0.07);
        g.gain.setValueAtTime(0.065, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
        osc.connect(g).connect(c.destination);
        osc.start(now);
        osc.stop(now + 0.08);
      } else if (type === "thruster") {
        // Plasma thruster burst
        const n = c.createBufferSource();
        n.buffer = makeNoiseBuffer(c, 0.08);
        const lp = c.createBiquadFilter();
        lp.type = "bandpass";
        lp.frequency.setValueAtTime(650, now);
        const g = c.createGain();
        g.gain.setValueAtTime(0.08, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
        n.connect(lp).connect(g).connect(c.destination);
        n.start(now);
      } else if (type === "wire") {
        // Subtle taut cable twang
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(260 + Math.min(combo, 20) * 6, now);
        osc.frequency.exponentialRampToValueAtTime(220, now + 0.08);
        g.gain.setValueAtTime(0.055, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
        osc.connect(g).connect(c.destination);
        osc.start(now);
        osc.stop(now + 0.09);
      }
    },

    /* Classic typing small miss buzz */
    errorTick() {
      const c = ensureCtx();
      if (!c) return;
      const now = c.currentTime;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.09);
      const lp = c.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 500;
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(lp).connect(g).connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.11);
    },

    /* 1st Mistake — Dramatic Damage / Crack / Limb Slip */
    damageHit() {
      const c = ensureCtx();
      if (!c) return;
      const now = c.currentTime;

      // Impact crunch noise
      const n = c.createBufferSource();
      n.buffer = makeNoiseBuffer(c, 0.24);
      const bp = c.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(750, now);
      bp.frequency.exponentialRampToValueAtTime(180, now + 0.22);
      const ng = c.createGain();
      ng.gain.setValueAtTime(0.24, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      n.connect(bp).connect(ng).connect(c.destination);
      n.start(now);

      // Low visceral thud + danger pitch drop
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(230, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.28);
      g.gain.setValueAtTime(0.2, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.connect(g).connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.32);

      // Warning pulse beep
      const beep = c.createOscillator();
      const bg = c.createGain();
      beep.type = "square";
      beep.frequency.setValueAtTime(640, now + 0.08);
      beep.frequency.setValueAtTime(480, now + 0.18);
      bg.gain.setValueAtTime(0.055, now + 0.08);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      beep.connect(bg).connect(c.destination);
      beep.start(now + 0.08);
      beep.stop(now + 0.29);
    },

    /* 2nd Mistake — Dramatic Fall / Crash / Defeat */
    defeatFall() {
      const c = ensureCtx();
      if (!c) return;
      const now = c.currentTime;

      // Long descending whoosh
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.85);
      g.gain.setValueAtTime(0.22, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
      osc.connect(g).connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.92);

      // Wind/debris rush
      const n = c.createBufferSource();
      n.buffer = makeNoiseBuffer(c, 0.8);
      const lp = c.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(1600, now);
      lp.frequency.exponentialRampToValueAtTime(140, now + 0.78);
      const ng = c.createGain();
      ng.gain.setValueAtTime(0.18, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
      n.connect(lp).connect(ng).connect(c.destination);
      n.start(now);

      // Heavy bottom impact thump
      const boom = c.createOscillator();
      const bg = c.createGain();
      boom.type = "sine";
      boom.frequency.setValueAtTime(110, now + 0.55);
      boom.frequency.exponentialRampToValueAtTime(30, now + 0.95);
      bg.gain.setValueAtTime(0.001, now + 0.54);
      bg.gain.linearRampToValueAtTime(0.28, now + 0.57);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 0.98);
      boom.connect(bg).connect(c.destination);
      boom.start(now + 0.54);
      boom.stop(now + 1.0);
    },

    /* Word completed chime */
    wordClear() {
      const c = ensureCtx();
      if (!c) return;
      const now = c.currentTime;
      [523.25, 659.25].forEach((freq, i) => {
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + i * 0.055);
        g.gain.setValueAtTime(0.07, now + i * 0.055);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.14);
        osc.connect(g).connect(c.destination);
        osc.start(now + i * 0.055);
        osc.stop(now + i * 0.055 + 0.15);
      });
    },

    /* Combo fire milestone chord */
    comboMilestone() {
      const c = ensureCtx();
      if (!c) return;
      const now = c.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now + i * 0.045);
        g.gain.setValueAtTime(0.08, now + i * 0.045);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.24);
        osc.connect(g).connect(c.destination);
        osc.start(now + i * 0.045);
        osc.stop(now + i * 0.045 + 0.26);
      });
    },

    /* Classic test complete fanfare */
    finishFanfare() {
      const c = ensureCtx();
      if (!c) return;
      const now = c.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, i) => {
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(f, now + i * 0.08);
        g.gain.setValueAtTime(0.11, now + i * 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.35);
        osc.connect(g).connect(c.destination);
        osc.start(now + i * 0.08);
        osc.stop(now + i * 0.08 + 0.38);
      });
    },

    /* Roulette tick for random game selection */
    rouletteTick(step = 0) {
      const c = ensureCtx();
      if (!c) return;
      const now = c.currentTime;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(420 + step * 35, now);
      g.gain.setValueAtTime(0.075, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      osc.connect(g).connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.05);
    }
  };

  global.ZHH_SOUND = Sound;
})(window);
