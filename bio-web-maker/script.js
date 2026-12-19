/* ===== ZHH BIO MAKER — Logic ===== */
(function(){
  // Loader
  window.addEventListener('load', () => {
    setTimeout(()=>document.getElementById('loader').classList.add('hide'), 1800);
  });
  document.getElementById('yr').textContent = new Date().getFullYear();

  // ===== State =====
  const state = {
    name:'Zeeshan Haider',
    title:'Pro Gamer • Web Developer',
    bio:'Building epic web experiences. Gamer by night, coder by day. Welcome to my world.',
    hobbies:'Gaming, Coding, Music, Anime',
    talents:'Web Dev, UI Design, Streaming',
    location:'Pakistan',
    avatar:'',
    color:'#00f0ff',
    template:'cyberpunk',
    links:{whatsapp:'',youtube:'',telegram:'',instagram:'',tiktok:'',facebook:'',twitter:'',discord:'',github:'',email:'',website:''}
  };

  // ===== Templates =====
  const TEMPLATES = [
    {id:'cyberpunk', name:'Cyberpunk Neon', tag:'Gaming', gradient:'linear-gradient(135deg,#ff2bd6,#00f0ff)'},
    {id:'matrix', name:'Matrix Code', tag:'Hacker', gradient:'linear-gradient(135deg,#00ff88,#003322)'},
    {id:'galaxy', name:'Galaxy Dream', tag:'Cosmic', gradient:'linear-gradient(135deg,#7c3aed,#1e3a8a)'},
    {id:'fire', name:'Inferno Fire', tag:'Bold', gradient:'linear-gradient(135deg,#ff4500,#ffd700)'},
    {id:'ocean', name:'Deep Ocean', tag:'Calm', gradient:'linear-gradient(135deg,#0ea5e9,#0f172a)'},
    {id:'royal', name:'Royal Gold', tag:'Luxury', gradient:'linear-gradient(135deg,#fbbf24,#1f1208)'},
    {id:'minimal', name:'Pure Minimal', tag:'Clean', gradient:'linear-gradient(135deg,#fff,#e5e7eb)'},
    {id:'glass', name:'Crystal Glass', tag:'Modern', gradient:'linear-gradient(135deg,#a5b4fc,#e0e7ff)'},
    {id:'esports', name:'Esports Pro', tag:'Gaming', gradient:'linear-gradient(135deg,#dc2626,#000)'},
    {id:'anime', name:'Anime Vibe', tag:'Fun', gradient:'linear-gradient(135deg,#f472b6,#8b5cf6)'},
    {id:'retro', name:'Retro Wave', tag:'80s', gradient:'linear-gradient(135deg,#ec4899,#f59e0b)'},
    {id:'dark', name:'Dark Pro', tag:'Pro', gradient:'linear-gradient(135deg,#1f2937,#0a0a0a)'},
  ];

  const SOCIAL_META = {
    whatsapp:{label:'WhatsApp', icon:'💬', color:'#25d366'},
    youtube:{label:'YouTube', icon:'▶️', color:'#ff0000'},
    telegram:{label:'Telegram', icon:'✈️', color:'#0088cc'},
    instagram:{label:'Instagram', icon:'📷', color:'#e1306c'},
    tiktok:{label:'TikTok', icon:'🎵', color:'#000000'},
    facebook:{label:'Facebook', icon:'📘', color:'#1877f2'},
    twitter:{label:'Twitter / X', icon:'🐦', color:'#000000'},
    discord:{label:'Discord', icon:'🎮', color:'#5865f2'},
    github:{label:'GitHub', icon:'💻', color:'#333333'},
    email:{label:'Email', icon:'✉️', color:'#ea4335', prefix:'mailto:'},
    website:{label:'Website', icon:'🌐', color:'#06b6d4'}
  };

  // ===== Render template chips =====
  const picker = document.getElementById('templatePicker');
  TEMPLATES.forEach(t => {
    const el = document.createElement('button');
    el.className = 'tpl-chip' + (t.id===state.template?' active':'');
    el.textContent = t.name;
    el.onclick = () => { state.template = t.id; document.querySelectorAll('.tpl-chip').forEach(c=>c.classList.remove('active')); el.classList.add('active'); render(); };
    picker.appendChild(el);
  });

  // ===== Showcase grid =====
  const grid = document.getElementById('templateGrid');
  TEMPLATES.forEach(t => {
    const card = document.createElement('div');
    card.className = 'tpl-card';
    card.innerHTML = `<div class="thumb" style="background:${t.gradient}">${t.name}</div><div class="info"><b>${t.name}</b><span>${t.tag}</span></div>`;
    card.onclick = () => { state.template = t.id; document.querySelectorAll('.tpl-chip').forEach(c=>{c.classList.toggle('active', c.textContent===t.name)}); render(); document.getElementById('maker').scrollIntoView({behavior:'smooth'}); };
    grid.appendChild(card);
  });

  // ===== Form bindings =====
  const bind = (id,key,sub) => {
    const el = document.getElementById(id);
    el.addEventListener('input', () => { if(sub) state.links[sub]=el.value; else state[key]=el.value; if(key==='color')document.getElementById('colorLabel').textContent=el.value; render(); });
  };
  bind('f-name','name'); bind('f-title','title'); bind('f-bio','bio'); bind('f-hobbies','hobbies'); bind('f-talents','talents'); bind('f-location','location'); bind('f-color','color');
  ['whatsapp','youtube','telegram','instagram','tiktok','facebook','twitter','discord','github','email','website'].forEach(k=>bind('f-'+k,null,k));

  // Avatar upload
  document.getElementById('avatar').addEventListener('change', e => {
    const file = e.target.files[0]; if(!file) return;
    const reader = new FileReader();
    reader.onload = ev => { state.avatar = ev.target.result; document.getElementById('avatarPreview').style.backgroundImage = `url(${state.avatar})`; document.getElementById('avatarPreview').innerHTML=''; render(); };
    reader.readAsDataURL(file);
  });

  // ===== Build bio HTML for given state & template =====
  function buildBio(s, tplId, standalone){
    const tpl = TEMPLATES.find(t=>t.id===tplId) || TEMPLATES[0];
    const links = Object.entries(s.links).filter(([k,v])=>v && v.trim()).map(([k,v])=>{
      const m = SOCIAL_META[k]; const href = (m.prefix?m.prefix:'') + v;
      return `<a class="bio-link" href="${href}" target="_blank" rel="noopener" style="--c:${m.color}"><span class="bli">${m.icon}</span><span>${m.label}</span></a>`;
    }).join('');

    const hobbies = s.hobbies.split(',').map(x=>x.trim()).filter(Boolean).map(x=>`<span class="chip">${x}</span>`).join('');
    const talents = s.talents.split(',').map(x=>x.trim()).filter(Boolean).map(x=>`<span class="chip chip-2">${x}</span>`).join('');

    const avatar = s.avatar ? `<img src="${s.avatar}" alt="${s.name}"/>` : `<div class="ava-fallback">${(s.name||'?').charAt(0).toUpperCase()}</div>`;

    const styleVars = `--accent:${s.color};--tpl-grad:${tpl.gradient};`;

    const inner = `
<div class="bio-root tpl-${tpl.id}" style="${styleVars}">
  <div class="bio-bg"><div class="b-orb b1"></div><div class="b-orb b2"></div><div class="b-grid"></div></div>
  <div class="bio-card">
    <div class="bio-avatar">${avatar}<div class="ava-ring"></div></div>
    <h1 class="bio-name">${escape(s.name)||'Your Name'}</h1>
    <p class="bio-title">${escape(s.title)}</p>
    ${s.location?`<p class="bio-loc">📍 ${escape(s.location)}</p>`:''}
    ${s.bio?`<p class="bio-about">${escape(s.bio)}</p>`:''}
    ${hobbies?`<div class="bio-section"><h3>🎯 Hobbies</h3><div class="chips">${hobbies}</div></div>`:''}
    ${talents?`<div class="bio-section"><h3>⭐ Talents</h3><div class="chips">${talents}</div></div>`:''}
    ${links?`<div class="bio-section"><h3>🔗 Connect</h3><div class="bio-links">${links}</div></div>`:''}
    <div class="bio-footer">Made with <b>Z·H·H</b> Bio Maker by <b>Zeeshan Haider</b></div>
  </div>
</div>`;

    if(!standalone) return inner;

    return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>${escape(s.name)||'My Bio'} — Bio</title><meta name="description" content="${escape(s.title)} — ${escape(s.bio).slice(0,140)}"/><link href="https://fonts.googleapis.com/css2?family=Orbitron:wght@700;900&family=Poppins:wght@300;400;600;700&display=swap" rel="stylesheet"><style>${BIO_CSS}</style></head><body>${inner}<script>document.querySelectorAll('.bio-link').forEach(l=>l.addEventListener('mouseenter',()=>l.style.transform='translateY(-3px)'));<\/script></body></html>`;
  }

  function escape(s){return (s||'').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);}

  // CSS used both inside preview and inside exported HTML
  const BIO_CSS = `
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
body,html{font-family:'Poppins',sans-serif;background:#05060f;color:#fff;min-height:100vh}
.bio-root{min-height:100vh;position:relative;overflow:hidden;display:grid;place-items:center;padding:40px 20px}
.bio-bg{position:absolute;inset:0;z-index:0;background:var(--tpl-grad);opacity:.25}
.b-orb{position:absolute;border-radius:50%;filter:blur(80px);opacity:.6}
.b1{width:400px;height:400px;background:var(--accent);top:-100px;left:-100px;animation:bf 8s ease-in-out infinite}
.b2{width:300px;height:300px;background:var(--accent);bottom:-80px;right:-80px;animation:bf 10s ease-in-out infinite reverse}
.b-grid{position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.04) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.04) 1px,transparent 1px);background-size:50px 50px}
@keyframes bf{50%{transform:translate(40px,-30px) scale(1.1)}}
.bio-card{position:relative;z-index:1;width:100%;max-width:480px;background:rgba(10,12,30,.7);backdrop-filter:blur(20px);border:1px solid rgba(255,255,255,.1);border-radius:24px;padding:36px 28px;text-align:center;box-shadow:0 30px 80px -20px rgba(0,0,0,.8)}
.bio-avatar{position:relative;width:130px;height:130px;margin:0 auto 20px}
.bio-avatar img{width:100%;height:100%;border-radius:50%;object-fit:cover;border:3px solid var(--accent);box-shadow:0 0 40px var(--accent)}
.ava-fallback{width:100%;height:100%;border-radius:50%;background:var(--tpl-grad);display:grid;place-items:center;font-family:'Orbitron';font-size:48px;font-weight:900;color:#fff;border:3px solid var(--accent)}
.ava-ring{position:absolute;inset:-8px;border-radius:50%;border:2px dashed var(--accent);opacity:.5;animation:spin 12s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
.bio-name{font-family:'Orbitron',sans-serif;font-size:28px;font-weight:900;letter-spacing:1px;background:linear-gradient(135deg,#fff,var(--accent));-webkit-background-clip:text;background-clip:text;color:transparent}
.bio-title{margin-top:6px;font-size:14px;letter-spacing:2px;color:var(--accent);text-transform:uppercase;font-weight:600}
.bio-loc{margin-top:8px;font-size:12px;color:rgba(255,255,255,.6)}
.bio-about{margin-top:16px;font-size:14px;line-height:1.6;color:rgba(255,255,255,.8)}
.bio-section{margin-top:24px;text-align:left}
.bio-section h3{font-family:'Orbitron',sans-serif;font-size:13px;letter-spacing:2px;color:var(--accent);margin-bottom:12px;text-transform:uppercase}
.chips{display:flex;flex-wrap:wrap;gap:8px}
.chip{padding:6px 12px;border-radius:999px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);font-size:12px}
.chip-2{border-color:var(--accent);color:var(--accent)}
.bio-links{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.bio-link{display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:12px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);color:#fff;text-decoration:none;font-size:13px;font-weight:500;transition:all .25s;border-left:3px solid var(--c)}
.bio-link:hover{background:var(--c);transform:translateY(-3px);box-shadow:0 10px 30px -10px var(--c)}
.bli{font-size:18px}
.bio-footer{margin-top:28px;padding-top:20px;border-top:1px solid rgba(255,255,255,.08);font-size:11px;color:rgba(255,255,255,.4);letter-spacing:1px}
.bio-footer b{color:var(--accent)}
@media(max-width:480px){.bio-links{grid-template-columns:1fr}.bio-name{font-size:22px}}

/* Template specific tweaks */
.tpl-matrix .bio-card{font-family:'Courier New',monospace}
.tpl-minimal .bio-card{background:#fff;color:#111}
.tpl-minimal .bio-name{background:linear-gradient(135deg,#000,#666);-webkit-background-clip:text;background-clip:text;color:transparent}
.tpl-minimal .bio-about,.tpl-minimal .chip{color:#333;background:#f3f4f6;border-color:#e5e7eb}
.tpl-minimal .bio-link{background:#f9fafb;color:#111}
.tpl-minimal .bio-footer{color:#999;border-color:#eee}
.tpl-glass .bio-card{background:rgba(255,255,255,.15);border-color:rgba(255,255,255,.3)}
.tpl-royal .bio-card{border-color:#fbbf24;box-shadow:0 30px 80px -10px rgba(251,191,36,.4)}
.tpl-esports .bio-card{border-radius:8px;border-color:#dc2626}
.tpl-retro .bio-name{text-shadow:3px 3px 0 #000}
`;

  // ===== Render Preview =====
  const stage = document.getElementById('previewStage');
  function render(){
    const wrap = document.createElement('div');
    wrap.innerHTML = `<style>${BIO_CSS}</style>` + buildBio(state, state.template, false);
    stage.innerHTML = '';
    stage.appendChild(wrap);
  }
  render();

  // ===== Download =====
  document.getElementById('btn-download').addEventListener('click', () => {
    const html = buildBio(state, state.template, true);
    const blob = new Blob([html], {type:'text/html'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = (state.name||'my').replace(/\s+/g,'-').toLowerCase()+'-bio.html'; a.click();
    URL.revokeObjectURL(url);
  });

  // ===== Share =====
  document.getElementById('btn-share').addEventListener('click', async () => {
    try{ await navigator.clipboard.writeText(window.location.href); alert('Link copied! Share your ZHH Bio Maker.'); }
    catch{ alert('Copy this URL: '+window.location.href); }
  });
})();

/* ===== Mobile nav toggle ===== */
(function(){
  const t = document.getElementById('navToggle');
  const m = document.getElementById('navMenu');
  if(!t||!m) return;
  t.addEventListener('click', () => {
    const open = m.classList.toggle('open');
    t.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  m.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
    m.classList.remove('open');
    t.setAttribute('aria-expanded','false');
  }));
})();
