/* ================================================================
   Z-H-H Audio Studio — app.js
   Pure vanilla JavaScript. No frameworks, no build tools.
   By Zeeshan Haider (Zeeshan Hacker)
   ================================================================ */

'use strict';

/* ── State ─────────────────────────────────────────────────── */
let uploadedFile   = null;
let selectedEffect = null;
let audioEl        = null;     // <audio> element for playback
let processedBlob  = null;
let blobUrl        = null;
let isPlaying      = false;

/* ── Effect definitions ─────────────────────────────────────── */
const EFFECTS = [
  { id:'lofi',          name:'Lofi Mode',            desc:'Warm vinyl crackle, lowpass filter, slight tempo reduction. Perfect chill vibes.',       color:'#b000ff', glow:'rgba(176,0,255,0.4)',   grad:'linear-gradient(135deg,rgba(176,0,255,0.15),rgba(255,0,128,0.10))',   tag:'Most Popular', icon:'music'     },
  { id:'bass-boost',    name:'Bass Boost',            desc:'Powerful low-end enhancement for that earth-shaking bass drop experience.',              color:'#ff0080', glow:'rgba(255,0,128,0.4)',   grad:'linear-gradient(135deg,rgba(255,0,128,0.15),rgba(255,102,0,0.10))',   tag:'Trending',    icon:'volume'    },
  { id:'dj',            name:'DJ Mode',               desc:'Add filters, echo and beat effects like a professional DJ.',                            color:'#00ccff', glow:'rgba(0,204,255,0.4)',   grad:'linear-gradient(135deg,rgba(0,204,255,0.15),rgba(0,255,136,0.10))',   tag:'Club Banger', icon:'disc'      },
  { id:'8d',            name:'8D Audio',              desc:'Surround sound effect that rotates audio around your head for immersive experience.',   color:'#00ff88', glow:'rgba(0,255,136,0.4)',   grad:'linear-gradient(135deg,rgba(0,255,136,0.15),rgba(0,204,255,0.10))',   tag:'Immersive',   icon:'headphone' },
  { id:'reverb',        name:'Reverb',                desc:'Add professional-grade reverb for that concert hall or studio sound.',                  color:'#ffee00', glow:'rgba(255,238,0,0.4)',   grad:'linear-gradient(135deg,rgba(255,238,0,0.12),rgba(255,102,0,0.10))',   tag:'Studio',      icon:'waves'     },
  { id:'slowed-reverb', name:'Slowed + Reverb',       desc:'The perfect dreamy aesthetic — slowed tempo with deep reverb trails.',                  color:'#ff6600', glow:'rgba(255,102,0,0.4)',   grad:'linear-gradient(135deg,rgba(255,102,0,0.15),rgba(176,0,255,0.10))',   tag:'Aesthetic',   icon:'wind'      },
  { id:'speed-up',      name:'Speed Up',              desc:'Nightcore style — faster tempo with pitch shift for high energy vibes.',                color:'#ff44aa', glow:'rgba(255,68,170,0.4)',  grad:'linear-gradient(135deg,rgba(255,68,170,0.15),rgba(255,238,0,0.10))',  tag:'Nightcore',   icon:'zap'       },
  { id:'echo',          name:'Echo/Delay',            desc:'Creative delay effect with multiple echo repeats and feedback control.',                color:'#44ddff', glow:'rgba(68,221,255,0.4)',  grad:'linear-gradient(135deg,rgba(68,221,255,0.15),rgba(0,255,136,0.10))',  tag:'Creative',    icon:'refresh'   },
  { id:'chipmunk',      name:'Chipmunk',              desc:'Pitch shift up for that iconic high-pitched chipmunk voice effect.',                   color:'#ff8833', glow:'rgba(255,136,51,0.4)',  grad:'linear-gradient(135deg,rgba(255,136,51,0.15),rgba(255,238,0,0.10))',  tag:'Fun',         icon:'mic'       },
  { id:'vaporwave',     name:'Vaporwave',             desc:'80s aesthetic — pitch shift down, reverb, and that classic vaporwave feel.',           color:'#cc44ff', glow:'rgba(204,68,255,0.4)',  grad:'linear-gradient(135deg,rgba(204,68,255,0.15),rgba(0,204,255,0.10))',  tag:'Retro',       icon:'play'      },
];

/* ── SVG icon helper ─────────────────────────────────────────── */
const ICONS = {
  music:    '<svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3"/></svg>',
  volume:   '<svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.536 8.464a5 5 0 010 7.072M12 6v12m-3.536-9.536a5 5 0 000 7.072M6.343 6.343a10 10 0 000 11.314"/></svg>',
  disc:     '<svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" stroke-width="2"/><circle cx="12" cy="12" r="3" stroke-width="2"/></svg>',
  headphone:'<svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 18v-6a9 9 0 0118 0v6"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 19a2 2 0 01-2 2h-1a2 2 0 01-2-2v-3a2 2 0 012-2h3zM3 19a2 2 0 002 2h1a2 2 0 002-2v-3a2 2 0 00-2-2H3z"/></svg>',
  waves:    '<svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0"/></svg>',
  wind:     '<svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.59 4.59A2 2 0 1111 8H2m10.59 11.41A2 2 0 1014 16H2m15.73-8.27A2.5 2.5 0 1119.5 12H2"/></svg>',
  zap:      '<svg fill="currentColor" viewBox="0 0 24 24"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>',
  refresh:  '<svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>',
  mic:      '<svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"/></svg>',
  play:     '<svg fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
  pause:    '<svg fill="currentColor" viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>',
  settings: '<svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/></svg>',
  download: '<svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>',
  alert:    '<svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" stroke-width="2"/><line x1="12" y1="8" x2="12" y2="12" stroke-width="2" stroke-linecap="round"/><line x1="12" y1="16" x2="12.01" y2="16" stroke-width="2" stroke-linecap="round"/></svg>',
  check:    '<svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>',
};

/* ── Particles ───────────────────────────────────────────────── */
(function initParticles() {
  const colors = ['#b000ff','#00ccff','#ff0080','#00ff88','#ff6600','#ffee00','#ff44aa','#44ddff'];
  const container = document.getElementById('particles-container');
  for (let i = 0; i < 30; i++) {
    const div = document.createElement('div');
    div.className = 'particle';
    const size = 3 + Math.random() * 6;
    const color = colors[Math.floor(Math.random() * colors.length)];
    div.style.cssText = [
      `left:${Math.random()*100}%`,
      `width:${size}px`, `height:${size}px`,
      `background-color:${color}`,
      `box-shadow:0 0 ${size*2}px ${color}`,
      `animation-duration:${8+Math.random()*15}s`,
      `animation-delay:${Math.random()*10}s`,
    ].join(';');
    container.appendChild(div);
  }
})();

/* ── Equalizer bars in hero ──────────────────────────────────── */
(function initEqBars() {
  const wrap = document.getElementById('eq-bars');
  for (let i = 0; i < 5; i++) {
    const bar = document.createElement('div');
    bar.className = 'eq-bar';
    bar.style.cssText = [
      `height:${20+Math.random()*80}%`,
      `background:linear-gradient(to top,#7c3aed,#22d3ee)`,
      `animation-duration:${(0.5+Math.random()*0.8).toFixed(2)}s`,
      `animation-delay:${(i*0.1).toFixed(1)}s`,
    ].join(';');
    wrap.appendChild(bar);
  }
})();

/* ── Effect cards ────────────────────────────────────────────── */
(function initEffectCards() {
  const grid = document.getElementById('effects-grid');
  EFFECTS.forEach((eff, i) => {
    const card = document.createElement('div');
    card.className = 'effect-card';
    card.id = `card-${eff.id}`;
    card.style.background = eff.grad;
    card.style.border = `1px solid ${eff.color}44`;
    card.style.animationDelay = `${i*0.1}s`;
    card.innerHTML = `
      <div class="effect-card-hover-glow" style="background:radial-gradient(circle at 50% 50%,${eff.glow.replace('0.4','0.15')},transparent 70%)"></div>
      <div class="effect-tag"><span class="effect-tag-badge" style="background:${eff.color}22;color:${eff.color};border:1px solid ${eff.color}44">${eff.tag}</span></div>
      <div class="effect-icon" style="background:${eff.color}22;border:1px solid ${eff.color}55;color:${eff.color}">${ICONS[eff.icon]}</div>
      <h3>${eff.name}</h3>
      <p>${eff.desc}</p>
      <p class="effect-no-file" id="nf-${eff.id}">Upload audio first</p>
    `;
    card.addEventListener('click', () => onEffectSelect(eff.id));
    grid.appendChild(card);
  });
  updateNoFileHints();
})();

function updateNoFileHints() {
  EFFECTS.forEach(eff => {
    const el = document.getElementById(`nf-${eff.id}`);
    if (el) el.style.display = uploadedFile ? 'none' : 'block';
  });
}

function updateCardSelection() {
  EFFECTS.forEach(eff => {
    const card = document.getElementById(`card-${eff.id}`);
    if (!card) return;
    const isSelected = selectedEffect === eff.id;
    if (isSelected) {
      card.style.background = eff.grad.replace('0.15','0.35').replace('0.10','0.25');
      card.style.border = `2px solid ${eff.color}`;
      card.style.boxShadow = `0 0 30px ${eff.glow},0 0 60px ${eff.glow.replace('0.4','0.2')},inset 0 0 20px ${eff.glow.replace('0.4','0.1')}`;
      // Add selected bar
      let bar = card.querySelector('.effect-selected-bar');
      if (!bar) {
        bar = document.createElement('div');
        bar.className = 'effect-selected-bar';
        card.appendChild(bar);
      }
      bar.style.cssText = `background:linear-gradient(90deg,transparent,${eff.color},transparent);box-shadow:0 0 10px ${eff.color}`;
    } else {
      card.style.background = eff.grad;
      card.style.border = `1px solid ${eff.color}44`;
      card.style.boxShadow = '';
      const bar = card.querySelector('.effect-selected-bar');
      if (bar) bar.remove();
    }
  });
}

/* ── File upload logic ───────────────────────────────────────── */
function setupFileInput(inputId) {
  const inp = document.getElementById(inputId);
  inp.addEventListener('change', e => {
    const file = e.target.files[0];
    if (file) handleFile(file);
    inp.value = '';
  });
}
setupFileInput('file-input');
setupFileInput('file-input2');

const uploadZone = document.getElementById('upload-zone');
uploadZone.addEventListener('click', () => document.getElementById('file-input').click());
uploadZone.addEventListener('dragover', e => { e.preventDefault(); uploadZone.classList.add('drag-over'); });
uploadZone.addEventListener('dragleave', () => uploadZone.classList.remove('drag-over'));
uploadZone.addEventListener('drop', e => {
  e.preventDefault();
  uploadZone.classList.remove('drag-over');
  const file = e.dataTransfer.files[0];
  if (file) handleFile(file);
});

const ACCEPTED_EXT = /\.(mp3|wav|ogg|flac|aac|m4a)$/i;
const ACCEPTED_MIME = ['audio/mpeg','audio/wav','audio/ogg','audio/flac','audio/aac','audio/mp4','audio/x-m4a'];

function handleFile(file) {
  if (!ACCEPTED_MIME.includes(file.type) && !ACCEPTED_EXT.test(file.name)) return;
  uploadedFile = file;
  selectedEffect = null;
  resetProcessor();
  showFileLoaded();
  updateNoFileHints();
  updateCardSelection();
  hideWarning();
}

function showFileLoaded() {
  uploadZone.classList.add('hidden');
  const loaded = document.getElementById('file-loaded');
  loaded.classList.remove('hidden');
  document.getElementById('file-name-display').textContent = uploadedFile.name;
  document.getElementById('file-size-display').textContent = formatSize(uploadedFile.size);
  // Waveform bars
  const wb = document.getElementById('waveform-bars');
  wb.innerHTML = '';
  for (let i = 0; i < 80; i++) {
    const bar = document.createElement('div');
    bar.className = 'waveform-bar';
    bar.style.cssText = `height:${10+Math.random()*90}%;background:linear-gradient(to top,#b000ff,#00ccff);opacity:${0.7+Math.random()*0.3}`;
    wb.appendChild(bar);
  }
}

function removeFile() {
  uploadedFile = null;
  selectedEffect = null;
  resetProcessor();
  document.getElementById('file-loaded').classList.add('hidden');
  uploadZone.classList.remove('hidden');
  updateNoFileHints();
  updateCardSelection();
  hideWarning();
}

function formatSize(bytes) {
  if (bytes < 1024*1024) return `${(bytes/1024).toFixed(1)} KB`;
  return `${(bytes/(1024*1024)).toFixed(1)} MB`;
}

/* ── Effect selection ────────────────────────────────────────── */
function onEffectSelect(effectId) {
  selectedEffect = effectId;
  updateCardSelection();
  if (!uploadedFile) {
    showWarning();
    hideProcessor();
    return;
  }
  hideWarning();
  showProcessor();
}

/* ── Warning ─────────────────────────────────────────────────── */
function showWarning() { document.getElementById('no-file-warning').style.display = 'block'; }
function hideWarning() { document.getElementById('no-file-warning').style.display = 'none'; }

/* ── Processor ───────────────────────────────────────────────── */
function hideProcessor() {
  document.getElementById('processor-section').classList.add('hidden');
  cleanupAudio();
}

function resetProcessor() {
  hideProcessor();
  selectedEffect = null;
}

function cleanupAudio() {
  if (isPlaying && audioEl) { audioEl.pause(); }
  isPlaying = false;
  if (blobUrl) { URL.revokeObjectURL(blobUrl); blobUrl = null; }
  processedBlob = null;
  if (audioEl) { audioEl.src = ''; audioEl = null; }
}

function showProcessor() {
  const eff = EFFECTS.find(e => e.id === selectedEffect);
  if (!eff) return;
  cleanupAudio();

  const section = document.getElementById('processor-section');
  section.classList.remove('hidden');
  section.innerHTML = renderProcessorIdle(eff);

  section.querySelector('.apply-btn').addEventListener('click', () => runProcessing(eff));
}

function renderProcessorIdle(eff) {
  return `
  <div class="processor-card glass-strong" style="border:1px solid ${eff.color}44;box-shadow:0 0 40px ${eff.color}22">
    <div class="processor-bg-glow" style="background:radial-gradient(circle,${eff.color}15 0%,transparent 70%)"></div>
    <div class="processor-header">
      <div>
        <h3>${eff.name}</h3>
        <p>${uploadedFile ? uploadedFile.name : ''}</p>
      </div>
      <div class="processor-icon" style="background:${eff.grad};border:1px solid ${eff.color}55;color:${eff.color};box-shadow:0 0 20px ${eff.color}44">
        ${ICONS[eff.icon]}
      </div>
    </div>
    <button class="apply-btn" style="background:linear-gradient(135deg,${eff.color},${eff.color}99);box-shadow:0 0 25px ${eff.color}55">
      ${ICONS.settings} Apply ${eff.name}
    </button>
  </div>`;
}

/* ── Audio processing ────────────────────────────────────────── */
async function runProcessing(eff) {
  const section = document.getElementById('processor-section');
  section.innerHTML = renderProcessorProcessing(eff, 0);
  let prog = 0;

  const interval = setInterval(() => {
    prog = Math.min(prog + Math.random() * 8, 85);
    const bar = section.querySelector('.progress-bar-fill');
    const pct = section.querySelector('.progress-pct');
    if (bar) bar.style.width = prog + '%';
    if (pct) pct.textContent = Math.round(prog) + '% — please wait';
  }, 300);

  try {
    const arrayBuffer = await uploadedFile.arrayBuffer();
    const decodeCtx = new AudioContext();
    let originalBuffer;
    try {
      originalBuffer = await decodeCtx.decodeAudioData(arrayBuffer);
    } catch {
      throw new Error('Could not decode audio. Make sure the file is a valid audio format.');
    }
    await decodeCtx.close();

    const { sampleRate, length: numSamples } = originalBuffer;

    let playbackRate = 1.0;
    if      (eff.id === 'slowed-reverb') playbackRate = 0.80;
    else if (eff.id === 'speed-up')      playbackRate = 1.25;
    else if (eff.id === 'chipmunk')      playbackRate = 1.55;
    else if (eff.id === 'vaporwave')     playbackRate = 0.82;
    else if (eff.id === 'lofi')          playbackRate = 0.96;

    const outLength = Math.ceil(numSamples / playbackRate) + Math.ceil(sampleRate * 3);
    const offCtx = new OfflineAudioContext(2, outLength, sampleRate);

    const source = offCtx.createBufferSource();
    source.buffer = originalBuffer;
    source.playbackRate.value = playbackRate;

    const master = offCtx.createGain();
    master.gain.value = 1.0;
    master.connect(offCtx.destination);

    buildChain(offCtx, source, master, eff.id, numSamples, sampleRate);

    source.start(0);
    const rendered = await offCtx.startRendering();

    clearInterval(interval);
    processedBlob = bufferToWav(rendered);
    blobUrl = URL.createObjectURL(processedBlob);

    audioEl = new Audio();
    audioEl.src = blobUrl;
    audioEl.volume = 1;
    audioEl.addEventListener('ended', () => {
      isPlaying = false;
      updatePlayBtn(eff);
    });
    audioEl.addEventListener('loadedmetadata', () => updateTimeDisplay());
    audioEl.addEventListener('timeupdate', () => updateTimeDisplay());

    section.innerHTML = renderProcessorDone(eff);
    renderDoneWaveform(section, eff);
    bindDoneControls(section, eff);

  } catch (err) {
    clearInterval(interval);
    section.innerHTML = renderProcessorError(eff, err.message || 'Unknown error');
    section.querySelector('.retry-btn').addEventListener('click', () => showProcessor());
  }
}

/* ── Build effects chain ─────────────────────────────────────── */
function makeImpulse(offCtx, dur, decay) {
  const rate = offCtx.sampleRate;
  const len = Math.floor(rate * dur);
  const buf = offCtx.createBuffer(2, len, rate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random()*2-1) * Math.pow(1-i/len, decay);
  }
  return buf;
}

function buildChain(offCtx, source, master, id, numSamples, sampleRate) {
  switch (id) {
    case 'lofi': {
      const lpf = offCtx.createBiquadFilter(); lpf.type='lowpass'; lpf.frequency.value=3000; lpf.Q.value=0.7;
      const bass = offCtx.createBiquadFilter(); bass.type='lowshelf'; bass.frequency.value=120; bass.gain.value=3;
      const mid  = offCtx.createBiquadFilter(); mid.type='peaking'; mid.frequency.value=1000; mid.gain.value=-4; mid.Q.value=1.2;
      source.connect(lpf); lpf.connect(bass); bass.connect(mid); mid.connect(master); break;
    }
    case 'bass-boost': {
      const bass = offCtx.createBiquadFilter(); bass.type='lowshelf'; bass.frequency.value=100; bass.gain.value=14;
      const sub  = offCtx.createBiquadFilter(); sub.type='peaking';   sub.frequency.value=50;  sub.gain.value=8;  sub.Q.value=0.8;
      const hi   = offCtx.createBiquadFilter(); hi.type='highshelf';  hi.frequency.value=8000; hi.gain.value=-2;
      master.gain.value = 0.85;
      source.connect(bass); bass.connect(sub); sub.connect(hi); hi.connect(master); break;
    }
    case 'dj': {
      const bass = offCtx.createBiquadFilter(); bass.type='lowshelf';  bass.frequency.value=90;   bass.gain.value=7;
      const pres = offCtx.createBiquadFilter(); pres.type='highshelf'; pres.frequency.value=5000; pres.gain.value=4;
      const dly  = offCtx.createDelay(0.5);     dly.delayTime.value=0.12;
      const fbG  = offCtx.createGain();          fbG.gain.value=0.25;
      const wet  = offCtx.createGain();          wet.gain.value=0.3;
      const dry  = offCtx.createGain();          dry.gain.value=0.85;
      source.connect(bass); bass.connect(pres);
      pres.connect(dry); pres.connect(dly); dly.connect(fbG); fbG.connect(dly); dly.connect(wet);
      dry.connect(master); wet.connect(master); break;
    }
    case '8d': {
      const conv = offCtx.createConvolver(); conv.buffer = makeImpulse(offCtx,1.5,3);
      const pan  = offCtx.createStereoPanner();
      const cycles = Math.floor((numSamples/sampleRate)/4);
      for (let c=0; c<=cycles+1; c++) {
        pan.pan.setValueAtTime(0, c*4);
        pan.pan.linearRampToValueAtTime(1, c*4+1);
        pan.pan.linearRampToValueAtTime(0, c*4+2);
        pan.pan.linearRampToValueAtTime(-1, c*4+3);
        pan.pan.linearRampToValueAtTime(0, c*4+4);
      }
      const dry = offCtx.createGain(); dry.gain.value=0.6;
      const wet = offCtx.createGain(); wet.gain.value=0.45;
      source.connect(pan); pan.connect(dry); pan.connect(conv); conv.connect(wet);
      dry.connect(master); wet.connect(master); break;
    }
    case 'reverb': {
      const conv = offCtx.createConvolver(); conv.buffer = makeImpulse(offCtx,3,2.5);
      const dry  = offCtx.createGain(); dry.gain.value=0.45;
      const wet  = offCtx.createGain(); wet.gain.value=0.6;
      source.connect(dry); source.connect(conv); conv.connect(wet);
      dry.connect(master); wet.connect(master); break;
    }
    case 'slowed-reverb': {
      const conv = offCtx.createConvolver(); conv.buffer = makeImpulse(offCtx,3.5,2.0);
      const lpf  = offCtx.createBiquadFilter(); lpf.type='lowpass'; lpf.frequency.value=8000;
      const dry  = offCtx.createGain(); dry.gain.value=0.35;
      const wet  = offCtx.createGain(); wet.gain.value=0.7;
      source.connect(lpf); lpf.connect(dry); lpf.connect(conv); conv.connect(wet);
      dry.connect(master); wet.connect(master); break;
    }
    case 'speed-up': {
      const hpf = offCtx.createBiquadFilter(); hpf.type='highpass'; hpf.frequency.value=60;
      const tre = offCtx.createBiquadFilter(); tre.type='highshelf'; tre.frequency.value=6000; tre.gain.value=3;
      source.connect(hpf); hpf.connect(tre); tre.connect(master); break;
    }
    case 'echo': {
      const dly = offCtx.createDelay(2.0); dly.delayTime.value=0.38;
      const fb  = offCtx.createGain(); fb.gain.value=0.48;
      const wet = offCtx.createGain(); wet.gain.value=0.5;
      const dry = offCtx.createGain(); dry.gain.value=0.75;
      source.connect(dry); source.connect(dly); dly.connect(fb); fb.connect(dly); dly.connect(wet);
      dry.connect(master); wet.connect(master); break;
    }
    case 'chipmunk': {
      const hpf = offCtx.createBiquadFilter(); hpf.type='highpass'; hpf.frequency.value=100;
      source.connect(hpf); hpf.connect(master); break;
    }
    case 'vaporwave': {
      const conv = offCtx.createConvolver(); conv.buffer = makeImpulse(offCtx,2.5,2.8);
      const lpf  = offCtx.createBiquadFilter(); lpf.type='lowpass';  lpf.frequency.value=9000;
      const bass = offCtx.createBiquadFilter(); bass.type='lowshelf'; bass.frequency.value=150; bass.gain.value=4;
      const dry  = offCtx.createGain(); dry.gain.value=0.5;
      const wet  = offCtx.createGain(); wet.gain.value=0.55;
      source.connect(lpf); lpf.connect(bass); bass.connect(dry); bass.connect(conv); conv.connect(wet);
      dry.connect(master); wet.connect(master); break;
    }
    default: source.connect(master);
  }
}

/* ── WAV encoder ─────────────────────────────────────────────── */
function bufferToWav(buf) {
  const numCh  = buf.numberOfChannels;
  const sr     = buf.sampleRate;
  const len    = buf.length;
  const blkAlign = (numCh * 16) / 8;
  const byteRate = sr * blkAlign;
  const dataSize = len * blkAlign;
  const ab = new ArrayBuffer(44 + dataSize);
  const dv = new DataView(ab);
  const str = (off, s) => { for (let i=0;i<s.length;i++) dv.setUint8(off+i, s.charCodeAt(i)); };
  str(0,'RIFF'); dv.setUint32(4,36+dataSize,true); str(8,'WAVE'); str(12,'fmt ');
  dv.setUint32(16,16,true); dv.setUint16(20,1,true); dv.setUint16(22,numCh,true);
  dv.setUint32(24,sr,true); dv.setUint32(28,byteRate,true); dv.setUint16(32,blkAlign,true);
  dv.setUint16(34,16,true); str(36,'data'); dv.setUint32(40,dataSize,true);
  let off = 44;
  for (let i=0;i<len;i++) {
    for (let ch=0;ch<numCh;ch++) {
      const s = Math.max(-1,Math.min(1,buf.getChannelData(ch)[i]));
      dv.setInt16(off, s<0 ? s*0x8000 : s*0x7fff, true); off+=2;
    }
  }
  return new Blob([ab], {type:'audio/wav'});
}

/* ── Processor HTML templates ────────────────────────────────── */
function renderProcessorProcessing(eff) {
  return `
  <div class="processor-card glass-strong" style="border:1px solid ${eff.color}44;box-shadow:0 0 40px ${eff.color}22">
    <div class="processor-bg-glow" style="background:radial-gradient(circle,${eff.color}15 0%,transparent 70%)"></div>
    <div class="processor-header">
      <div><h3>${eff.name}</h3><p>${uploadedFile.name}</p></div>
      <div class="processor-icon" style="background:${eff.grad};border:1px solid ${eff.color}55;color:${eff.color}">${ICONS[eff.icon]}</div>
    </div>
    <div class="progress-wrap">
      <div class="progress-label">${ICONS.settings}<span>Processing your audio...</span></div>
      <div class="progress-bar-bg"><div class="progress-bar-fill" style="width:0%;background:linear-gradient(90deg,${eff.color},#00ccff)"></div></div>
      <div class="progress-pct">0% — please wait</div>
    </div>
  </div>`;
}

function renderProcessorError(eff, msg) {
  return `
  <div class="processor-card glass-strong" style="border:1px solid ${eff.color}44;box-shadow:0 0 40px ${eff.color}22">
    <div class="processor-header">
      <div><h3>${eff.name}</h3><p>${uploadedFile.name}</p></div>
      <div class="processor-icon" style="background:${eff.grad};border:1px solid ${eff.color}55;color:${eff.color}">${ICONS[eff.icon]}</div>
    </div>
    <div class="error-box">${ICONS.alert}<div><div class="error-box-title">Processing Failed</div><div class="error-box-msg">${msg}</div></div></div>
    <button class="retry-btn">${ICONS.refresh} Try Again</button>
  </div>`;
}

function renderProcessorDone(eff) {
  return `
  <div class="processor-card glass-strong" style="border:1px solid ${eff.color}44;box-shadow:0 0 40px ${eff.color}22">
    <div class="processor-bg-glow" style="background:radial-gradient(circle,${eff.color}15 0%,transparent 70%)"></div>
    <div class="processor-header">
      <div><h3>${eff.name}</h3><p>${uploadedFile.name}</p></div>
      <div class="processor-icon" style="background:${eff.grad};border:1px solid ${eff.color}55;color:${eff.color}">${ICONS[eff.icon]}</div>
    </div>
    <div class="done-wrap">
      <div class="done-label">${ICONS.check}<span>Processing complete!</span></div>
      <div class="done-waveform" id="done-waveform"></div>
      <div class="time-row"><span id="cur-time">0:00</span><span id="dur-time">0:00</span></div>
      <input type="range" class="seek-bar" id="seek-bar" min="0" max="100" value="0" />
      <div class="controls-row">
        <button class="play-btn" id="play-btn" style="background:linear-gradient(135deg,${eff.color},${eff.color}88);box-shadow:0 0 20px ${eff.color}55">
          ${ICONS.play}
        </button>
        <div class="volume-row">
          ${ICONS.volume}
          <input type="range" id="vol-bar" min="0" max="1" step="0.01" value="1" />
        </div>
        <button class="dl-btn" id="dl-btn">${ICONS.download} Download WAV</button>
      </div>
      <button class="reset-btn" id="reset-btn">${ICONS.refresh} Choose a Different Effect</button>
    </div>
  </div>`;
}

function renderDoneWaveform(section, eff) {
  const wf = section.querySelector('#done-waveform');
  for (let i=0; i<60; i++) {
    const b = document.createElement('div');
    b.className = 'done-wave-bar';
    b.style.cssText = `height:${15+Math.random()*85}%;background:linear-gradient(to top,${eff.color},#00ccff);opacity:${0.6+Math.random()*0.4}`;
    wf.appendChild(b);
  }
}

function bindDoneControls(section, eff) {
  const playBtn = section.querySelector('#play-btn');
  const seekBar = section.querySelector('#seek-bar');
  const volBar  = section.querySelector('#vol-bar');
  const dlBtn   = section.querySelector('#dl-btn');
  const rstBtn  = section.querySelector('#reset-btn');

  playBtn.addEventListener('click', () => togglePlay(eff));
  seekBar.addEventListener('input', () => {
    if (audioEl) audioEl.currentTime = Number(seekBar.value);
  });
  volBar.addEventListener('input', () => {
    if (audioEl) audioEl.volume = Number(volBar.value);
  });
  dlBtn.addEventListener('click', downloadFile);
  rstBtn.addEventListener('click', () => {
    cleanupAudio();
    selectedEffect = null;
    updateCardSelection();
    hideProcessor();
  });
}

function togglePlay(eff) {
  if (!audioEl) return;
  if (isPlaying) {
    audioEl.pause();
    isPlaying = false;
  } else {
    audioEl.play().then(() => { isPlaying = true; }).catch(() => {});
  }
  updatePlayBtn(eff);
}

function updatePlayBtn(eff) {
  const btn = document.getElementById('play-btn');
  if (!btn) return;
  btn.innerHTML = isPlaying ? ICONS.pause : ICONS.play;
}

function updateTimeDisplay() {
  if (!audioEl) return;
  const cur = document.getElementById('cur-time');
  const dur = document.getElementById('dur-time');
  const seek = document.getElementById('seek-bar');
  const d = audioEl.duration || 0;
  const c = audioEl.currentTime || 0;
  if (cur) cur.textContent = fmtTime(c);
  if (dur) dur.textContent = fmtTime(d);
  if (seek) { seek.max = d; seek.value = c; }
}

function fmtTime(s) {
  if (!isFinite(s)) return '0:00';
  const m = Math.floor(s/60);
  const sec = Math.floor(s%60);
  return `${m}:${sec.toString().padStart(2,'0')}`;
}

function downloadFile() {
  if (!processedBlob) return;
  const url = URL.createObjectURL(processedBlob);
  const baseName = uploadedFile.name.replace(/\.[^/.]+$/,'');
  const a = document.createElement('a');
  a.href = url; a.download = `${baseName}_${selectedEffect}_ZHH.wav`;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ── WhatsApp popup ──────────────────────────────────────────── */
function dismissWA() {
  document.getElementById('wa-backdrop').style.display = 'none';
  document.getElementById('wa-popup').style.display = 'none';
  sessionStorage.setItem('zhh-wa-dismissed','1');
}
function joinWA() {
  window.open('https://whatsapp.com/channel/0029Vb85ej2JZg49fu0y452n','_blank');
  dismissWA();
}
window.dismissWA = dismissWA;
window.joinWA = joinWA;
window.removeFile = removeFile;

setTimeout(() => {
  if (!sessionStorage.getItem('zhh-wa-dismissed')) {
    document.getElementById('wa-backdrop').style.display = 'block';
    document.getElementById('wa-popup').style.display = 'block';
  }
}, 2500);
