/* ZHH Toolkit Maker — App Logic */
const DEFAULT_BRAND  = "ZHH TOOLKIT";
const DEFAULT_OWNER  = "Zeeshan Haider";
const DEFAULT_TAGLINE= "Your all-in-one premium toolkit";

const DEFAULT_TOOLS = [
  { name:"Quran",       url:"https://quran.com",                    icon:"📘", desc:"Read the Holy Quran online" },
  { name:"Sim Database",url:"https://sim-database.pages.dev",       icon:"📱", desc:"Lookup SIM owner details" },
  { name:"Audio Studio",url:"https://audio-studio.pages.dev",       icon:"🎧", desc:"Record & edit audio in browser" },
];

/* ---------- Utils ---------- */
const $ = (id) => document.getElementById(id);
async function sha256(s){
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,"0")).join("");
}
const LS = {
  get:(k,d)=>{ try{ return JSON.parse(localStorage.getItem(k)) ?? d }catch{ return d } },
  set:(k,v)=> localStorage.setItem(k, JSON.stringify(v)),
};

/* ---------- Loader ---------- */
window.addEventListener("load", ()=>{
  setTimeout(()=>{
    $("loader").classList.add("hidden");
    boot();
  }, 1400);
});

/* ---------- Boot ---------- */
function boot(){
  const session = LS.get("zhh_session", null);
  if (session && LS.get("zhh_users",{})[session]) showAdmin(session);
  else showAuth();
}

/* ---------- Auth ---------- */
let authMode = "login";
function showAuth(){ $("auth").classList.remove("hidden"); $("admin").classList.add("hidden"); }
function showAdmin(email){
  $("auth").classList.add("hidden");
  $("admin").classList.remove("hidden");
  loadConfig(email);
  renderTools();
  refreshPreview();
}

document.querySelectorAll(".tab").forEach(t=>{
  t.onclick = ()=>{
    document.querySelectorAll(".tab").forEach(x=>x.classList.remove("active"));
    t.classList.add("active");
    authMode = t.dataset.tab;
    $("authTitle").textContent = authMode==="login" ? "Welcome back" : "Create your account";
    $("authBtn").textContent   = authMode==="login" ? "Login" : "Sign Up";
    $("authMsg").textContent   = "";
  };
});

$("authForm").onsubmit = async (e)=>{
  e.preventDefault();
  const email = $("email").value.trim().toLowerCase();
  const pwd   = $("password").value;
  const msg   = $("authMsg");
  if (!email.endsWith("@gmail.com")) { msg.textContent="Please use a Gmail address."; return; }
  const users = LS.get("zhh_users", {});
  const hash  = await sha256(pwd);
  if (authMode==="signup"){
    if (users[email]) { msg.textContent="Account already exists. Please login."; return; }
    users[email] = { hash, createdAt: Date.now() };
    LS.set("zhh_users", users);
    LS.set("zhh_session", email);
    showAdmin(email);
  } else {
    if (!users[email] || users[email].hash !== hash){ msg.textContent="Invalid email or password."; return; }
    LS.set("zhh_session", email);
    showAdmin(email);
  }
};

$("logoutBtn").onclick = ()=>{ localStorage.removeItem("zhh_session"); location.reload(); };

/* ---------- Config (per user) ---------- */
let CURRENT = null;
function cfgKey(e){ return "zhh_cfg_" + e; }
function loadConfig(email){
  CURRENT = email;
  const cfg = LS.get(cfgKey(email), null) || {
    brand: DEFAULT_BRAND, owner: DEFAULT_OWNER, tagline: DEFAULT_TAGLINE,
    tools: [...DEFAULT_TOOLS],
  };
  $("brandName").value = cfg.brand || "";
  $("ownerName").value = cfg.owner || "";
  $("tagline").value   = cfg.tagline || "";
  saveConfig();
}
function saveConfig(){
  if (!CURRENT) return;
  const prev = LS.get(cfgKey(CURRENT), {});
  const cfg = {
    brand:   ($("brandName").value.trim() || DEFAULT_BRAND),
    owner:   ($("ownerName").value.trim() || DEFAULT_OWNER),
    tagline: ($("tagline").value.trim()   || DEFAULT_TAGLINE),
    tools:   prev.tools || [...DEFAULT_TOOLS],
  };
  LS.set(cfgKey(CURRENT), cfg);
  return cfg;
}
["brandName","ownerName","tagline"].forEach(id=>{
  $(id).addEventListener("input", ()=>{ saveConfig(); refreshPreview(); });
});

/* ---------- Tools ---------- */
function getCfg(){ return LS.get(cfgKey(CURRENT), null) || saveConfig(); }
function setTools(tools){
  const cfg = getCfg(); cfg.tools = tools; LS.set(cfgKey(CURRENT), cfg);
}
function renderTools(){
  const list = $("toolList"); list.innerHTML = "";
  const tools = getCfg().tools || [];
  if (!tools.length){ list.innerHTML = '<div class="muted" style="padding:6px">No tools yet.</div>'; return; }
  tools.forEach((t,i)=>{
    const row = document.createElement("div");
    row.className = "tool-row";
    row.innerHTML = `<div class="ic">${t.icon||"🔧"}</div>
      <div class="nm">${t.name||"Untitled"}</div>
      <button data-i="${i}">Remove</button>`;
    row.querySelector("button").onclick = ()=>{
      const arr = getCfg().tools.slice(); arr.splice(i,1);
      setTools(arr); renderTools(); refreshPreview();
    };
    list.appendChild(row);
  });
}

$("addToolBtn").onclick = ()=>{
  const name = $("toolName").value.trim();
  const url  = $("toolUrl").value.trim();
  if (!name || !url){ alert("Please fill tool name and URL."); return; }
  const icon = $("toolIcon").value.trim() || "🔧";
  const desc = $("toolDesc").value.trim() || "Open tool";
  const arr  = getCfg().tools.slice();
  arr.push({ name, url, icon, desc });
  setTools(arr);
  ["toolName","toolUrl","toolIcon","toolDesc"].forEach(id=>$(id).value="");
  renderTools(); refreshPreview();
};

/* ---------- Preview ---------- */
function refreshPreview(){
  const cfg = getCfg();
  const html = buildSiteHTML(cfg);
  const css  = buildSiteCSS();
  const js   = buildSiteJS();
  const full = html.replace('<link rel="stylesheet" href="styles.css" />', `<style>${css}</style>`)
                   .replace('<script src="script.js"></script>', `<script>${js}<\/script>`);
  const blob = new Blob([full], {type:"text/html"});
  const url  = URL.createObjectURL(blob);
  const f = $("previewFrame");
  if (f._lastUrl) URL.revokeObjectURL(f._lastUrl);
  f._lastUrl = url; f.src = url;
  $("previewUrl").textContent = (cfg.brand||DEFAULT_BRAND).toLowerCase().replace(/\s+/g,"-")+".pages.dev";
}

$("previewBtn").onclick = ()=>{
  const cfg = getCfg();
  const html = buildSiteHTML(cfg);
  const full = html.replace('<link rel="stylesheet" href="styles.css" />', `<style>${buildSiteCSS()}</style>`)
                   .replace('<script src="script.js"></script>', `<script>${buildSiteJS()}<\/script>`);
  const w = window.open("", "_blank");
  w.document.write(full); w.document.close();
};

/* ---------- Download ZIP ---------- */
$("downloadBtn").onclick = async ()=>{
  const cfg  = getCfg();
  const zip  = new JSZip();
  zip.file("index.html", buildSiteHTML(cfg));
  zip.file("styles.css", buildSiteCSS());
  zip.file("script.js",  buildSiteJS());
  zip.file("README.md",
`# ${cfg.brand}
Created with ZHH Toolkit Maker.

## Deploy on Cloudflare Pages
1. Unzip the folder.
2. Go to Cloudflare Pages → Create project → Direct Upload.
3. Drop the unzipped folder in.
4. Done!
`);
  const blob = await zip.generateAsync({type:"blob"});
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = (cfg.brand||DEFAULT_BRAND).toLowerCase().replace(/\s+/g,"-") + "-site.zip";
  a.click();
};

/* ====== Generated Site Templates ====== */
function esc(s=""){ return String(s).replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }

function buildSiteHTML(cfg){
  const brand   = esc(cfg.brand   || DEFAULT_BRAND);
  const owner   = esc(cfg.owner   || DEFAULT_OWNER);
  const tagline = esc(cfg.tagline || DEFAULT_TAGLINE);
  const tools   = (cfg.tools || []);
  const cards = tools.map(t=>`
    <a class="tool-card" href="${esc(t.url)}" target="_blank" rel="noopener">
      <div class="tc-icon">${esc(t.icon||"🔧")}</div>
      <div class="tc-name">${esc(t.name||"Tool")}</div>
      <div class="tc-desc">${esc(t.desc||"")}</div>
      <div class="tc-cta">Open →</div>
    </a>`).join("\n");

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1.0" />
<title>${brand} — ${tagline}</title>
<meta name="description" content="${tagline} by ${owner}." />
<link rel="stylesheet" href="styles.css" />
</head>
<body>
<header class="site-header">
  <div class="logo">⚡ ${brand}</div>
  <nav><a href="#tools">Tools</a><a href="#about">About</a></nav>
</header>

<section class="hero">
  <h1>${brand}</h1>
  <p class="tag">${tagline}</p>
  <p class="by">by <strong>${owner}</strong></p>
  <a href="#tools" class="cta">Explore Tools</a>
</section>

<section id="tools" class="tools">
  <h2>Our Tools</h2>
  <div class="grid">
    ${cards || '<p class="empty">No tools yet.</p>'}
  </div>
</section>

<section id="about" class="about">
  <h2>About</h2>
  <p>${brand} is built and maintained by ${owner}. A growing collection of premium tools — fast, simple, free.</p>
</section>

<footer class="site-footer">
  © <span id="yr"></span> ${brand} · Built by ${owner}
</footer>
<script src="script.js"></script>
</body>
</html>`;
}

function buildSiteCSS(){
  return `/* Generated by ZHH Toolkit Maker */
:root{--blue-900:#0b2545;--blue-800:#13315c;--blue-700:#1d4e89;--yellow:#facc15;--yellow-d:#eab308;--white:#fff;--muted:#cbd5e1;--border:rgba(255,255,255,.12)}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:'Segoe UI',system-ui,sans-serif;background:linear-gradient(135deg,var(--blue-900),var(--blue-800));color:#fff;min-height:100vh;line-height:1.5}
a{color:inherit;text-decoration:none}

.site-header{display:flex;justify-content:space-between;align-items:center;padding:18px 28px;background:rgba(11,37,69,.85);backdrop-filter:blur(10px);position:sticky;top:0;z-index:50;border-bottom:1px solid var(--border)}
.logo{font-weight:800;color:var(--yellow);letter-spacing:1px}
.site-header nav a{margin-left:18px;font-weight:600;color:#fff;opacity:.85}
.site-header nav a:hover{color:var(--yellow);opacity:1}

.hero{text-align:center;padding:80px 20px 60px;background:radial-gradient(ellipse at top,rgba(250,204,21,.15),transparent 60%)}
.hero h1{font-size:54px;font-weight:900;color:var(--yellow);letter-spacing:2px;text-shadow:0 4px 20px rgba(250,204,21,.35)}
.hero .tag{font-size:18px;color:var(--muted);margin-top:10px}
.hero .by{margin-top:6px;color:#fff}
.hero .cta{display:inline-block;margin-top:24px;padding:13px 28px;border-radius:10px;background:var(--yellow);color:var(--blue-900);font-weight:800;box-shadow:0 8px 24px rgba(250,204,21,.35);transition:transform .15s}
.hero .cta:hover{transform:translateY(-2px)}

.tools,.about{max-width:1100px;margin:0 auto;padding:60px 22px}
.tools h2,.about h2{color:var(--yellow);font-size:28px;margin-bottom:24px;text-align:center}
.about p{text-align:center;color:var(--muted);max-width:700px;margin:0 auto}

.grid{display:grid;grid-template-columns:repeat(2,1fr);gap:18px}
@media(min-width:900px){.grid{grid-template-columns:repeat(3,1fr)}}

.tool-card{
  background:rgba(255,255,255,.06);
  border:1px solid var(--border);
  border-radius:16px;
  padding:22px 18px;
  display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;
  transition:transform .2s,border-color .2s,box-shadow .2s,background .2s;
  position:relative;overflow:hidden;
}
.tool-card::before{
  content:"";position:absolute;inset:0;
  background:linear-gradient(135deg,rgba(250,204,21,.0),rgba(250,204,21,.0));
  transition:background .25s;
}
.tool-card:hover{transform:translateY(-4px);border-color:var(--yellow);box-shadow:0 12px 30px rgba(250,204,21,.18);background:rgba(255,255,255,.09)}
.tool-card:hover::before{background:linear-gradient(135deg,rgba(250,204,21,.08),transparent 70%)}
.tc-icon{font-size:38px;width:64px;height:64px;border-radius:50%;background:linear-gradient(135deg,var(--yellow),var(--yellow-d));display:flex;align-items:center;justify-content:center;color:var(--blue-900);box-shadow:0 6px 18px rgba(250,204,21,.35);position:relative;z-index:1}
.tc-name{font-weight:800;font-size:17px;margin-top:6px;position:relative;z-index:1}
.tc-desc{font-size:13px;color:var(--muted);position:relative;z-index:1}
.tc-cta{margin-top:8px;font-size:13px;font-weight:700;color:var(--yellow);position:relative;z-index:1}

.empty{grid-column:1/-1;text-align:center;color:var(--muted)}

.site-footer{text-align:center;padding:26px;color:var(--muted);font-size:13px;border-top:1px solid var(--border);margin-top:30px}

@media(max-width:600px){
  .hero{padding:60px 16px 40px}
  .hero h1{font-size:38px}
  .tools,.about{padding:40px 16px}
  .site-header{padding:14px 16px}
  .site-header nav a{margin-left:12px;font-size:14px}
}
`;
}

function buildSiteJS(){
  return `document.getElementById("yr").textContent = new Date().getFullYear();`;
}
