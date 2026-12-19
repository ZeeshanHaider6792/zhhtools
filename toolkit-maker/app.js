/* ZHH Toolkit Maker — main app logic */
(function () {
  'use strict';

  const DEFAULTS = {
    brand: 'ZHH TOOLKIT',
    dev: 'Zeeshan Haider',
    desc: 'A premium collection of free online tools — fast, beautiful and easy to use. Built with ❤ by Z-H-H.',
    wa: '',
    tools: [
      { name: 'Quran Recitation', icon: 'https://cdn-icons-png.flaticon.com/512/3079/3079165.png', link: 'https://zhhtools.pages.dev/quran-recitation/' },
      { name: 'Sim Database',     icon: 'https://cdn-icons-png.flaticon.com/512/2725/2725241.png', link: 'https://zhhtools.pages.dev/sim-db/' },
      { name: 'Audio Studio',     icon: 'https://cdn-icons-png.flaticon.com/512/727/727245.png',   link: 'https://zhhtools.pages.dev/audio-studio/' },
    ],
  };

  // ---------- 3D LOADER ----------
  const bar = document.getElementById('progressBar');
  const txt = document.getElementById('progressText');
  let p = 0;
  const tick = setInterval(() => {
    p += Math.random() * 8 + 4;
    if (p >= 100) { p = 100; clearInterval(tick); finishLoader(); }
    bar.style.width = p + '%';
    txt.textContent = `Initializing... ${Math.floor(p)}%`;
  }, 180);

  function finishLoader() {
    setTimeout(() => {
      document.getElementById('loader').classList.add('fade-out');
      setTimeout(() => {
        document.getElementById('loader').classList.add('hidden');
        const session = sessionStorage.getItem('zhh_session');
        if (session) showAdmin(session); else showAuth();
      }, 600);
    }, 400);
  }

  // ---------- AUTH ----------
  const $ = (id) => document.getElementById(id);
  const toast = (msg, isErr) => {
    const t = $('toast');
    t.textContent = msg;
    t.className = 'toast' + (isErr ? ' error' : '');
    setTimeout(() => t.classList.add('hidden'), 2800);
  };

  document.querySelectorAll('.tab-btn').forEach(b => {
    b.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      const tab = b.dataset.tab;
      $('loginForm').classList.toggle('hidden', tab !== 'login');
      $('signupForm').classList.toggle('hidden', tab !== 'signup');
    });
  });

  $('signupForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const email = $('signupEmail').value.trim().toLowerCase();
    const pw = $('signupPassword').value;
    const cpw = $('signupConfirm').value;
    const msg = $('signupMsg');
    if (!email.endsWith('@gmail.com')) { msg.textContent = 'Please use a valid Gmail address.'; msg.className='auth-msg error'; return; }
    if (pw.length < 6) { msg.textContent = 'Password must be at least 6 characters.'; msg.className='auth-msg error'; return; }
    if (pw !== cpw) { msg.textContent = 'Passwords do not match.'; msg.className='auth-msg error'; return; }
    const users = JSON.parse(localStorage.getItem('zhh_users') || '{}');
    if (users[email]) { msg.textContent = 'Account already exists. Please login.'; msg.className='auth-msg error'; return; }
    users[email] = { password: btoa(pw), createdAt: Date.now() };
    localStorage.setItem('zhh_users', JSON.stringify(users));
    msg.textContent = 'Account created! Please login.'; msg.className='auth-msg success';
    document.querySelector('.tab-btn[data-tab="login"]').click();
    $('loginEmail').value = email;
  });

  $('loginForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const email = $('loginEmail').value.trim().toLowerCase();
    const pw = $('loginPassword').value;
    const msg = $('loginMsg');
    const users = JSON.parse(localStorage.getItem('zhh_users') || '{}');
    if (!users[email]) { msg.textContent = 'No account found. Please sign up.'; msg.className='auth-msg error'; return; }
    if (users[email].password !== btoa(pw)) { msg.textContent = 'Incorrect password.'; msg.className='auth-msg error'; return; }
    sessionStorage.setItem('zhh_session', email);
    msg.textContent = 'Login successful!'; msg.className='auth-msg success';
    setTimeout(() => showAdmin(email), 400);
  });

  $('logoutBtn').addEventListener('click', () => {
    sessionStorage.removeItem('zhh_session');
    $('adminPanel').classList.add('hidden');
    showAuth();
  });

  function showAuth() {
    $('authScreen').classList.remove('hidden');
    $('adminPanel').classList.add('hidden');
  }
  function showAdmin(email) {
    $('authScreen').classList.add('hidden');
    $('adminPanel').classList.remove('hidden');
    $('userTag').textContent = email;
    $('year').textContent = new Date().getFullYear();
    loadConfig(email);
  }

  // ---------- ADMIN PANEL ----------
  let TOOLS = [];

  function configKey(email){ return 'zhh_cfg_' + email; }

  function loadConfig(email) {
    const saved = JSON.parse(localStorage.getItem(configKey(email)) || 'null');
    const cfg = saved || { brand:'', dev:'', wa:'', desc:'', tools: JSON.parse(JSON.stringify(DEFAULTS.tools)) };
    $('brandName').value = cfg.brand || '';
    $('devName').value = cfg.dev || '';
    $('waLink').value = cfg.wa || '';
    $('description').value = cfg.desc || '';
    TOOLS = cfg.tools && cfg.tools.length ? cfg.tools : JSON.parse(JSON.stringify(DEFAULTS.tools));
    renderTools();
  }

  function persist() {
    const email = sessionStorage.getItem('zhh_session');
    if (!email) return;
    const cfg = {
      brand: $('brandName').value.trim(),
      dev:   $('devName').value.trim(),
      wa:    $('waLink').value.trim(),
      desc:  $('description').value.trim(),
      tools: TOOLS,
    };
    localStorage.setItem(configKey(email), JSON.stringify(cfg));
  }

  function renderTools() {
    const list = $('toolsList');
    list.innerHTML = '';
    if (TOOLS.length === 0) {
      list.innerHTML = '<p style="text-align:center;color:var(--text-dim);padding:20px;">No tools yet. Click "Add Tool" to start.</p>';
      return;
    }
    TOOLS.forEach((t, i) => {
      const row = document.createElement('div');
      row.className = 'tool-card-edit';
      row.innerHTML = `
        <div class="tce-head">
          <div class="tool-icon-prev">${t.icon ? `<img src="${escapeHtml(t.icon)}" alt="" onerror="this.replaceWith(Object.assign(document.createElement('i'),{className:'fas fa-toolbox'}))" />` : '<i class="fas fa-toolbox"></i>'}</div>
          <div class="tce-title">
            <span class="tce-num">#${i + 1}</span>
            <strong>${escapeHtml(t.name) || 'Untitled Tool'}</strong>
          </div>
          <button class="del-btn" data-del="${i}" title="Delete tool"><i class="fas fa-trash"></i></button>
        </div>
        <div class="tce-fields">
          <label class="tce-field">
            <span><i class="fas fa-tag"></i> Tool Name</span>
            <input type="text" placeholder="e.g. Audio Studio" value="${escapeAttr(t.name)}" data-i="${i}" data-k="name" />
          </label>
          <label class="tce-field">
            <span><i class="fas fa-image"></i> Icon URL</span>
            <input type="url" placeholder="https://..." value="${escapeAttr(t.icon)}" data-i="${i}" data-k="icon" />
          </label>
          <label class="tce-field tce-full">
            <span><i class="fas fa-link"></i> Tool Link</span>
            <input type="url" placeholder="https://your-tool.com" value="${escapeAttr(t.link)}" data-i="${i}" data-k="link" />
          </label>
        </div>
      `;
      list.appendChild(row);
    });
    list.querySelectorAll('input').forEach(inp => {
      inp.addEventListener('input', (e) => {
        const i = +e.target.dataset.i, k = e.target.dataset.k;
        TOOLS[i][k] = e.target.value;
        const card = e.target.closest('.tool-card-edit');
        if (card) {
          if (k === 'name') {
            const titleEl = card.querySelector('.tce-title strong');
            if (titleEl) titleEl.textContent = e.target.value || 'Untitled Tool';
          }
          if (k === 'icon') {
            const box = card.querySelector('.tool-icon-prev');
            if (box) {
              box.innerHTML = e.target.value
                ? `<img src="${escapeAttr(e.target.value)}" alt="" onerror="this.replaceWith(Object.assign(document.createElement('i'),{className:'fas fa-toolbox'}))" />`
                : '<i class="fas fa-toolbox"></i>';
            }
          }
        }
        persist();
      });
    });
    list.querySelectorAll('.del-btn').forEach(b => {
      b.addEventListener('click', () => {
        TOOLS.splice(+b.dataset.del, 1);
        renderTools(); persist();
        toast('Tool removed');
      });
    });
  }

  $('addToolBtn').addEventListener('click', () => {
    TOOLS.push({ name:'New Tool', icon:'https://cdn-icons-png.flaticon.com/512/2920/2920277.png', link:'https://example.com' });
    renderTools(); persist();
    toast('Tool added');
  });

  ['brandName','devName','waLink','description'].forEach(id =>
    $(id).addEventListener('input', persist)
  );

  $('resetBtn').addEventListener('click', () => {
    if (!confirm('Reset all fields to defaults? Your current settings will be lost.')) return;
    $('brandName').value = ''; $('devName').value = ''; $('waLink').value = ''; $('description').value = '';
    TOOLS = JSON.parse(JSON.stringify(DEFAULTS.tools));
    renderTools(); persist();
    toast('Reset to defaults');
  });

  // ---------- GENERATE TOOLKIT SITE ----------
  function buildSite() {
    const brand = ($('brandName').value.trim() || DEFAULTS.brand).toUpperCase();
    const dev   = $('devName').value.trim() || DEFAULTS.dev;
    const wa    = $('waLink').value.trim();
    const desc  = $('description').value.trim() || DEFAULTS.desc;
    const tools = TOOLS.filter(t => t.name && t.link);

    const waBtn = wa ? `
      <a href="${escapeAttr(wa)}" target="_blank" rel="noopener" class="wa-btn">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.198-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413"/></svg>
        Join WhatsApp Channel
      </a>` : '';

    const cardsHtml = tools.map(t => `
      <a href="${escapeAttr(t.link)}" class="tool-card" target="_blank" rel="noopener">
        <div class="tool-icon">${t.icon ? `<img src="${escapeAttr(t.icon)}" alt="${escapeAttr(t.name)}" onerror="this.style.display='none'"/>` : ''}</div>
        <div class="tool-name">${escapeHtml(t.name)}</div>
        <div class="tool-arrow">→</div>
      </a>
    `).join('\n');

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0"/>
<title>${escapeHtml(brand)}</title>
<meta name="description" content="${escapeAttr(desc)}" />
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Orbitron:wght@700;900&family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="style.css">
</head>
<body>
<div class="bg-orbs"><div class="orb o1"></div><div class="orb o2"></div><div class="orb o3"></div></div>

<header class="hero">
  <div class="hero-logo"></div>
  <h1 class="brand-title">${escapeHtml(brand)}</h1>
  <p class="brand-desc">${escapeHtml(desc)}</p>
  ${waBtn}
</header>

<main class="container">
  <section class="tools-grid">
    ${cardsHtml || '<p style="text-align:center;color:#a5add8;">No tools yet.</p>'}
  </section>
</main>

<footer class="footer">
  <p>© <span id="yr"></span> <strong>${escapeHtml(brand)}</strong></p>
  <p>Developed by <strong>${escapeHtml(dev)}</strong></p>
</footer>

<script src="script.js"></script>
</body>
</html>`;

    const css = `* { box-sizing:border-box; margin:0; padding:0; }
:root{
  --bg-1:#06070d; --bg-2:#0b1024;
  --primary:#7c3aed; --primary-2:#06b6d4; --accent:#f59e0b;
  --text:#e8ecff; --text-dim:#a5add8;
  --border:rgba(255,255,255,.12); --glass:rgba(255,255,255,.06);
}
html,body{min-height:100%;}
body{
  font-family:'Inter',sans-serif;color:var(--text);
  background:radial-gradient(ellipse at top left,#1a0b3a 0%,#06070d 50%),radial-gradient(ellipse at bottom right,#0b3a4a 0%,transparent 60%);
  background-attachment:fixed;overflow-x:hidden;min-height:100vh;
}
.bg-orbs{position:fixed;inset:0;pointer-events:none;z-index:0;overflow:hidden;}
.orb{position:absolute;border-radius:50%;filter:blur(80px);opacity:.5;animation:float 8s ease-in-out infinite;}
.orb.o1{width:400px;height:400px;background:#7c3aed;top:-100px;left:-100px;}
.orb.o2{width:350px;height:350px;background:#06b6d4;bottom:-100px;right:-100px;animation-delay:-4s;}
.orb.o3{width:300px;height:300px;background:#f59e0b;top:50%;left:50%;animation-delay:-2s;}
@keyframes float{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(30px,-30px) scale(1.1)}}

.hero{
  position:relative;z-index:1;text-align:center;padding:80px 20px 40px;
}
.hero-logo{
  width:90px;height:90px;margin:0 auto 24px;border-radius:50%;
  background:radial-gradient(circle at 30% 30%,#a78bfa,#7c3aed 40%,#06b6d4 100%);
  box-shadow:0 15px 50px rgba(124,58,237,.7),inset -10px -10px 25px rgba(0,0,0,.3),inset 10px 10px 25px rgba(255,255,255,.2);
  animation:bob 3s ease-in-out infinite;
}
@keyframes bob{0%,100%{transform:translateY(0) rotate(0)}50%{transform:translateY(-10px) rotate(5deg)}}
.brand-title{
  font-family:'Orbitron';font-weight:900;font-size:clamp(32px,6vw,56px);letter-spacing:.15em;
  background:linear-gradient(135deg,#fff 0%,#a78bfa 50%,#06b6d4 100%);
  -webkit-background-clip:text;background-clip:text;color:transparent;
  text-shadow:0 0 40px rgba(124,58,237,.4);margin-bottom:14px;
}
.brand-desc{max-width:600px;margin:0 auto 28px;color:var(--text-dim);font-size:16px;line-height:1.6;padding:0 20px;}
.wa-btn{
  display:inline-flex;align-items:center;gap:10px;
  padding:14px 28px;background:linear-gradient(135deg,#25d366,#128c7e);
  color:#fff;text-decoration:none;font-weight:600;border-radius:14px;
  box-shadow:0 10px 30px rgba(37,211,102,.4);transition:all .25s;
}
.wa-btn:hover{transform:translateY(-3px);box-shadow:0 14px 40px rgba(37,211,102,.6);}

.container{position:relative;z-index:1;max-width:1100px;margin:0 auto;padding:40px 20px 60px;}
.tools-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:20px;}
.tool-card{
  position:relative;display:flex;align-items:center;gap:16px;
  padding:22px;border-radius:18px;text-decoration:none;color:var(--text);
  background:var(--glass);backdrop-filter:blur(20px) saturate(180%);
  border:1px solid var(--border);
  box-shadow:0 8px 30px rgba(0,0,0,.3);
  transition:all .35s cubic-bezier(.2,.9,.3,1.2);
  overflow:hidden;
}
.tool-card::before{
  content:"";position:absolute;inset:0;border-radius:18px;
  background:linear-gradient(135deg,rgba(124,58,237,.15),rgba(6,182,212,.15));
  opacity:0;transition:opacity .3s;
}
.tool-card:hover{
  transform:translateY(-6px) scale(1.02);
  border-color:rgba(124,58,237,.5);
  box-shadow:0 20px 50px rgba(124,58,237,.35);
}
.tool-card:hover::before{opacity:1;}
.tool-icon{
  width:54px;height:54px;flex-shrink:0;display:flex;align-items:center;justify-content:center;
  background:linear-gradient(135deg,rgba(124,58,237,.3),rgba(6,182,212,.3));
  border-radius:14px;position:relative;z-index:1;
  box-shadow:inset 0 0 20px rgba(255,255,255,.1);
}
.tool-icon img{width:36px;height:36px;object-fit:contain;filter:drop-shadow(0 4px 8px rgba(0,0,0,.3));}
.tool-name{flex:1;font-weight:600;font-size:16px;position:relative;z-index:1;}
.tool-arrow{font-size:22px;color:var(--text-dim);position:relative;z-index:1;transition:transform .3s;}
.tool-card:hover .tool-arrow{transform:translateX(6px);color:#a78bfa;}

.footer{
  position:relative;z-index:1;text-align:center;padding:30px 20px;
  border-top:1px solid var(--border);color:var(--text-dim);font-size:14px;
}
.footer p{margin:4px 0;}
.footer strong{color:var(--text);}
`;

    const js = `document.getElementById('yr').textContent = new Date().getFullYear();
// Subtle parallax on cards
document.querySelectorAll('.tool-card').forEach(card => {
  card.addEventListener('mousemove', (e) => {
    const r = card.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - .5;
    const y = (e.clientY - r.top) / r.height - .5;
    card.style.transform = 'translateY(-6px) scale(1.02) rotateX(' + (-y*6) + 'deg) rotateY(' + (x*6) + 'deg)';
  });
  card.addEventListener('mouseleave', () => { card.style.transform = ''; });
});
`;

    return { html, css, js };
  }

  $('previewBtn').addEventListener('click', () => {
    const { html, css, js } = buildSite();
    const blob = new Blob([
      html.replace('<link rel="stylesheet" href="style.css">', `<style>${css}</style>`)
          .replace('<script src="script.js"></script>', `<script>${js}</script>`)
    ], { type:'text/html' });
    const url = URL.createObjectURL(blob);
    $('previewFrame').src = url;
    $('previewModal').classList.remove('hidden');
  });
  $('closePreview').addEventListener('click', () => {
    $('previewModal').classList.add('hidden');
    $('previewFrame').src = 'about:blank';
  });

  $('downloadBtn').addEventListener('click', async () => {
    if (typeof JSZip === 'undefined') { toast('ZIP library not loaded', true); return; }
    const { html, css, js } = buildSite();
    const zip = new JSZip();
    zip.file('index.html', html);
    zip.file('style.css', css);
    zip.file('script.js', js);
    zip.file('README.md', `# ${($('brandName').value.trim()||DEFAULTS.brand)}\n\nGenerated with **ZHH Toolkit Maker** by Z-H-H.\n\n## Deploy on Cloudflare Pages\n1. Unzip this folder.\n2. Drag and drop the folder into Cloudflare Pages → Direct Upload.\n3. Done. Pure HTML/CSS/JS — no build step needed.\n\nDeveloped by Zeeshan Haider.\n`);
    const blob = await zip.generateAsync({ type:'blob' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = (($('brandName').value.trim()||'zhh-toolkit').toLowerCase().replace(/\s+/g,'-')) + '.zip';
    document.body.appendChild(a); a.click(); a.remove();
    toast('Downloaded! Upload to Cloudflare Pages.');
  });

  // ---------- helpers ----------
  function escapeHtml(s){ return String(s||'').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  function escapeAttr(s){ return escapeHtml(s); }
})();
