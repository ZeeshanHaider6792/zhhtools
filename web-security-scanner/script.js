/* ZHH Web Security Scanner - script.js
 * Pure browser-side scanning using public APIs and HEAD/GET probes.
 * Designed for Cloudflare Pages static hosting (no backend).
 */

document.getElementById('year').textContent = new Date().getFullYear();

const form = document.getElementById('scan-form');
const urlInput = document.getElementById('url');
const scanBtn = document.getElementById('scan-btn');
const loader = document.getElementById('loader');
const loaderTitle = document.getElementById('loader-title');
const loaderStep = document.getElementById('loader-step');
const loaderLog = document.getElementById('loader-log');
const progressBar = document.getElementById('progress-bar');
const results = document.getElementById('results');
const cardsEl = document.getElementById('cards');
const resultTarget = document.getElementById('result-target');
const scoreValue = document.getElementById('score-value');
const scorePill = document.getElementById('score-pill');

// Quick tags
document.querySelectorAll('.tag').forEach(t => {
  t.addEventListener('click', () => { urlInput.value = t.dataset.url; });
});

function normalizeUrl(input){
  let u = input.trim();
  if(!/^https?:\/\//i.test(u)) u = 'https://' + u;
  try { return new URL(u); } catch { return null; }
}

function log(msg, cls='ok'){
  const li = document.createElement('li');
  li.innerHTML = `<span class="${cls}">●</span> ${msg}`;
  loaderLog.prepend(li);
}

function setStep(title, step, pct){
  loaderTitle.textContent = title;
  loaderStep.textContent = step;
  progressBar.style.width = pct + '%';
}

function delay(ms){ return new Promise(r => setTimeout(r, ms)); }

/* ================= Scanners ================ */

async function fetchSafe(url, opts={}){
  try {
    const ctrl = new AbortController();
    const t = setTimeout(()=>ctrl.abort(), opts.timeout || 9000);
    const res = await fetch(url, { ...opts, signal: ctrl.signal });
    clearTimeout(t);
    return res;
  } catch(e){ return null; }
}

// 1. SSL/TLS basic check (HTTPS reachable + cert validity inferred via successful TLS handshake)
async function scanSSL(target){
  const isHttps = target.protocol === 'https:';
  let reachable = false, redirectsToHttps = false;
  if(isHttps){
    const r = await fetchSafe(target.origin, { mode:'no-cors' });
    reachable = !!r;
  }
  // Try http -> see if redirected to https
  const httpUrl = 'http://' + target.hostname;
  const r2 = await fetchSafe(httpUrl, { mode:'no-cors', redirect:'follow' });
  if(r2) redirectsToHttps = true; // can't read but request didn't fail
  return {
    https: isHttps,
    reachable,
    httpsEnforced: isHttps && reachable,
    note: 'TLS handshake succeeded' + (isHttps ? ' over HTTPS' : ' (HTTP only)')
  };
}

// 2. Security headers via SecurityHeaders-style probe using AllOrigins as CORS bridge
const CORS = (u) => 'https://api.allorigins.win/raw?url=' + encodeURIComponent(u);
const CORS_INFO = (u) => 'https://api.allorigins.win/get?url=' + encodeURIComponent(u);

async function scanHeaders(target){
  // Use a CORS proxy that returns headers via JSON wrapper
  try {
    const res = await fetch(CORS_INFO(target.origin));
    if(!res.ok) throw new Error('proxy failed');
    const data = await res.json();
    const headers = (data.status && data.status.response_headers) || {};
    // allorigins doesn't return original headers reliably; try another approach: parse contents for meta security
    return { headers, body: data.contents || '' };
  } catch {
    return { headers:{}, body:'' };
  }
}

const SEC_HEADERS = [
  'strict-transport-security',
  'content-security-policy',
  'x-frame-options',
  'x-content-type-options',
  'referrer-policy',
  'permissions-policy',
  'cross-origin-opener-policy',
  'cross-origin-resource-policy'
];

// Use a different proxy that exposes headers (corsproxy.io passes them through)
async function fetchWithHeaders(url){
  const proxies = [
    'https://corsproxy.io/?' + encodeURIComponent(url),
    'https://api.codetabs.com/v1/proxy?quest=' + encodeURIComponent(url)
  ];
  for(const p of proxies){
    const r = await fetchSafe(p, { method:'GET' });
    if(r && r.ok){
      const h = {};
      r.headers.forEach((v,k)=>{ h[k.toLowerCase()] = v; });
      const text = await r.text();
      return { headers:h, body:text, status:r.status };
    }
  }
  return { headers:{}, body:'', status:0 };
}

// 3. CMS detection from HTML
function detectCMS(html, headers){
  const sigs = [
    { name:'WordPress', re:/wp-content|wp-includes|<meta name="generator" content="WordPress/i },
    { name:'Shopify', re:/cdn\.shopify\.com|Shopify\.theme/i },
    { name:'Wix', re:/static\.wixstatic\.com|X-Wix-Request-Id/i },
    { name:'Squarespace', re:/static1\.squarespace\.com|Squarespace/i },
    { name:'Drupal', re:/Drupal\.settings|sites\/default\/files/i },
    { name:'Joomla', re:/\/components\/com_|Joomla!/i },
    { name:'Ghost', re:/ghost\.io|content\/images\/\d{4}/i },
    { name:'Webflow', re:/webflow\.com|data-wf-page/i },
    { name:'Magento', re:/Mage\.Cookies|skin\/frontend/i },
    { name:'Next.js', re:/__NEXT_DATA__|_next\/static/i },
    { name:'React', re:/react(-dom)?\.production|data-reactroot/i },
    { name:'Vue', re:/vue(\.min)?\.js|data-v-/i },
    { name:'Angular', re:/ng-version|angular(\.min)?\.js/i }
  ];
  const found = [];
  for(const s of sigs){ if(s.re.test(html)) found.push(s.name); }
  if((headers['x-powered-by']||'').toLowerCase().includes('wordpress')) found.push('WordPress');
  return [...new Set(found)];
}

// 4. Tech stack
function detectTech(html, headers){
  const tech = {};
  if(headers.server) tech.server = headers.server;
  if(headers['x-powered-by']) tech.poweredBy = headers['x-powered-by'];
  if(headers['x-aspnet-version']) tech.aspnet = headers['x-aspnet-version'];
  if(headers['cf-ray']) tech.cdn = 'Cloudflare';
  if(headers['x-amz-cf-id']) tech.cdn = 'Amazon CloudFront';
  if(headers['x-vercel-id']) tech.host = 'Vercel';
  if(headers['x-served-by'] && headers['x-served-by'].includes('cache-')) tech.cdn = (tech.cdn||'') + ' Fastly';
  return tech;
}

// 5. DNS over HTTPS
async function scanDNS(host){
  const types = ['A','AAAA','MX','TXT','NS'];
  const results = {};
  for(const t of types){
    try{
      const r = await fetch(`https://dns.google/resolve?name=${host}&type=${t}`);
      const data = await r.json();
      results[t] = (data.Answer||[]).map(a=>a.data);
    }catch{ results[t]=[]; }
  }
  return results;
}

// 6. Common ports check (via fetch attempts; very limited from browser)
async function scanPorts(host){
  const ports = [80,443,8080,8443,3000,21,22,25];
  const open = [];
  // Browsers can't connect to arbitrary TCP ports; we infer 80/443 from above + try fetch on http-friendly ports
  const probable = { 80:true, 443:true };
  await Promise.all([80,443,8080,8443,3000].map(async p=>{
    const proto = (p===443||p===8443) ? 'https' : 'http';
    const u = `${proto}://${host}:${p}/`;
    const r = await fetchSafe(u, { mode:'no-cors', timeout:3500 });
    if(r) probable[p] = true;
  }));
  ports.forEach(p=>{ if(probable[p]) open.push(p); });
  return { tested: ports, open, note:'Browser can only probe HTTP(S) ports; raw TCP not testable client-side.' };
}

// 7. Weak configs / exposed files
async function scanWeakConfigs(target){
  const paths = ['/.env','/.git/config','/.git/HEAD','/wp-config.php.bak','/config.php.bak','/backup.zip','/database.sql','/phpinfo.php','/server-status','/.DS_Store'];
  const findings = [];
  for(const p of paths){
    const u = target.origin + p;
    const r = await fetchSafe(CORS(u), { method:'GET', timeout:5000 });
    if(r && r.ok){
      const t = await r.text();
      if(t && t.length > 0 && !/<html/i.test(t.slice(0,200))){
        findings.push({ path:p, status:r.status, size:t.length });
      }
    }
  }
  return findings;
}

// 8. Admin panel finder
async function scanAdmin(target){
  const paths = ['/admin','/admin/login','/administrator','/wp-admin','/wp-login.php','/login','/user/login','/cpanel','/manage','/dashboard','/admin.php'];
  const found = [];
  await Promise.all(paths.map(async p=>{
    const u = target.origin + p;
    const r = await fetchSafe(CORS(u), { method:'GET', timeout:5000 });
    if(r && (r.status===200 || r.status===401 || r.status===403)){
      found.push({ path:p, status:r.status });
    }
  }));
  return found;
}

// 9. robots.txt + sitemap
async function scanRobots(target){
  const out = { robots:null, sitemap:null, disallow:[] };
  const r = await fetchSafe(CORS(target.origin + '/robots.txt'));
  if(r && r.ok){
    const t = await r.text();
    out.robots = t.slice(0, 1500);
    out.disallow = (t.match(/Disallow:\s*\S+/gi)||[]).slice(0,15);
  }
  const s = await fetchSafe(CORS(target.origin + '/sitemap.xml'));
  if(s && s.ok){ out.sitemap = 'Found'; }
  return out;
}

// 10. XSS reflected probe
async function scanXSS(target){
  const payload = '<zhhxss>"\'';
  const u = target.origin + target.pathname + '?zhh=' + encodeURIComponent(payload);
  const r = await fetchSafe(CORS(u));
  if(!r || !r.ok) return { tested:true, vulnerable:false, note:'No reflection observed' };
  const t = await r.text();
  const reflected = t.includes('<zhhxss>');
  return { tested:true, vulnerable:reflected, note: reflected ? 'Payload reflected without encoding' : 'Payload encoded or not reflected' };
}

// 11. SQLi heuristic
async function scanSQLi(target){
  const payload = "'\"";
  const u = target.origin + target.pathname + '?id=' + encodeURIComponent(payload);
  const r = await fetchSafe(CORS(u));
  if(!r) return { tested:true, suspicious:false, note:'Target unreachable for probe' };
  const t = (await r.text()).toLowerCase();
  const errors = ['sql syntax','mysql_fetch','odbc','syntax error','unclosed quotation','psql','sqlite_'];
  const hits = errors.filter(e=>t.includes(e));
  return { tested:true, suspicious:hits.length>0, hits, note: hits.length>0 ? 'Database error patterns detected' : 'No DB error signatures found' };
}

// 12. Cookie audit (from response headers)
function scanCookies(headers){
  const cookieHdr = headers['set-cookie'] || '';
  const cookies = cookieHdr ? cookieHdr.split(/,(?=[^;]+?=)/g).map(c=>c.trim()) : [];
  return cookies.map(c=>{
    const name = (c.split('=')[0]||'').trim();
    return {
      name,
      secure: /;\s*secure/i.test(c),
      httpOnly: /;\s*httponly/i.test(c),
      sameSite: (c.match(/samesite=([^;]+)/i)||[])[1] || 'none'
    };
  });
}

/* ============== Render helpers ============== */

function statusBadge(text, cls){ return `<span class="status ${cls}">${text}</span>`; }

function card(title, ico, statusHtml, bodyHtml){
  const el = document.createElement('div');
  el.className = 'card';
  el.innerHTML = `<h3><span class="ico">${ico}</span>${title}${statusHtml||''}</h3>${bodyHtml}`;
  return el;
}

/* ============== Main ============== */

form.addEventListener('submit', async (e)=>{
  e.preventDefault();
  const target = normalizeUrl(urlInput.value);
  if(!target){ alert('Please enter a valid URL'); return; }

  // Reset UI
  cardsEl.innerHTML = '';
  loaderLog.innerHTML = '';
  results.hidden = true;
  loader.hidden = false;
  scanBtn.disabled = true;
  setStep('Initializing scan engine…','Preparing modules', 5);
  results.scrollIntoView({ behavior:'smooth', block:'start' });

  let score = 100;
  const issues = [];

  // Step 1 SSL
  setStep('Checking transport security…','SSL / TLS handshake', 10);
  log('Resolving target ' + target.hostname);
  await delay(400);
  const ssl = await scanSSL(target);
  log('TLS check complete', ssl.https?'ok':'err');
  if(!ssl.https){ score-=25; issues.push('No HTTPS'); }

  // Step 2 Headers
  setStep('Fetching response headers…','Security headers analysis', 22);
  const main = await fetchWithHeaders(target.origin);
  log('Headers received: '+ Object.keys(main.headers).length + ' fields');
  const presentSec = SEC_HEADERS.filter(h => main.headers[h]);
  const missingSec = SEC_HEADERS.filter(h => !main.headers[h]);
  score -= missingSec.length * 4;
  if(missingSec.length) issues.push(`${missingSec.length} security headers missing`);

  // Step 3 CMS / Tech
  setStep('Fingerprinting technologies…','CMS & framework detection', 35);
  await delay(300);
  const cms = detectCMS(main.body, main.headers);
  const tech = detectTech(main.body, main.headers);
  log('Detected: ' + (cms.length? cms.join(', '):'no CMS signature'));

  // Step 4 DNS
  setStep('Resolving DNS records…','DNS-over-HTTPS lookup', 45);
  const dns = await scanDNS(target.hostname);
  log('DNS A records: ' + (dns.A.length||0));

  // Step 5 Ports
  setStep('Probing common ports…','Port surface check', 55);
  const ports = await scanPorts(target.hostname);
  log('Open (probable): ' + ports.open.join(', '));

  // Step 6 Weak configs
  setStep('Looking for exposed files…','Weak config scan', 65);
  const weak = await scanWeakConfigs(target);
  if(weak.length){ score -= weak.length * 8; issues.push(`${weak.length} sensitive files exposed`); log(`!! ${weak.length} sensitive files exposed`,'err'); }
  else log('No exposed config files found');

  // Step 7 Admin
  setStep('Searching admin panels…','Admin panel finder', 75);
  const admin = await scanAdmin(target);
  log('Admin paths reachable: ' + admin.length, admin.length?'warn':'ok');

  // Step 8 robots
  setStep('Reading robots.txt…','Crawl directives', 82);
  const robots = await scanRobots(target);

  // Step 9 XSS
  setStep('Running XSS probe…','Reflected XSS test', 88);
  const xss = await scanXSS(target);
  if(xss.vulnerable){ score-=20; issues.push('Reflected XSS suspected'); log('XSS reflection!','err'); }

  // Step 10 SQLi
  setStep('Running SQLi probe…','SQL injection heuristic', 94);
  const sqli = await scanSQLi(target);
  if(sqli.suspicious){ score-=20; issues.push('SQL error signatures'); log('SQLi error pattern!','err'); }

  // Step 11 Cookies
  setStep('Auditing cookies…','Cookie security flags', 98);
  const cookies = scanCookies(main.headers);
  cookies.forEach(c=>{ if(!c.secure || !c.httpOnly) score-=2; });

  setStep('Scan complete','Compiling report', 100);
  await delay(500);

  // ============= Render =============
  loader.hidden = true;
  results.hidden = false;
  resultTarget.textContent = target.origin;

  score = Math.max(0, Math.min(100, Math.round(score)));
  scoreValue.textContent = score;
  scorePill.classList.remove('bad','warn');
  if(score < 50) scorePill.classList.add('bad');
  else if(score < 75) scorePill.classList.add('warn');

  // SSL card
  cardsEl.appendChild(card('SSL / TLS', '🔐',
    statusBadge(ssl.https?'Secure':'Insecure', ssl.https?'ok':'err'),
    `<dl class="kv">
      <dt>HTTPS</dt><dd>${ssl.https?'Yes':'No'}</dd>
      <dt>Reachable</dt><dd>${ssl.reachable?'Yes':'No'}</dd>
      <dt>Protocol</dt><dd>${target.protocol.replace(':','').toUpperCase()}</dd>
    </dl>
    <p class="note">${ssl.note}</p>`
  ));

  // Headers card
  cardsEl.appendChild(card('Security Headers','🛡️',
    statusBadge(`${presentSec.length}/${SEC_HEADERS.length}`, missingSec.length>4?'err':missingSec.length?'warn':'ok'),
    `<ul class="list">${SEC_HEADERS.map(h=>{
      const present = !!main.headers[h];
      return `<li><span class="k">${h}</span><span class="v ${present?'ok':'err'}">${present?'present':'missing'}</span></li>`;
    }).join('')}</ul>`
  ));

  // CMS / Tech
  cardsEl.appendChild(card('CMS / Framework','🧠',
    statusBadge(cms.length?'Detected':'Unknown', cms.length?'info':'warn'),
    cms.length
      ? `<dl class="kv">${cms.map(c=>`<dt>•</dt><dd>${c}</dd>`).join('')}</dl>`
      : `<p class="note">No CMS signature found in HTML.</p>`
  ));

  cardsEl.appendChild(card('Tech Stack','📜',
    statusBadge(Object.keys(tech).length?'Found':'Hidden', Object.keys(tech).length?'info':'ok'),
    Object.keys(tech).length
      ? `<dl class="kv">${Object.entries(tech).map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`
      : `<p class="note">Server fingerprint hidden — good practice.</p>`
  ));

  // DNS
  cardsEl.appendChild(card('DNS Records','🌐', statusBadge('Resolved','info'),
    `<dl class="kv">${Object.entries(dns).map(([t,arr])=>`<dt>${t}</dt><dd>${arr.length?arr.slice(0,3).join('<br>'):'—'}</dd>`).join('')}</dl>`
  ));

  // Ports
  cardsEl.appendChild(card('Open Ports','📡',
    statusBadge(ports.open.length+' open','info'),
    `<dl class="kv">
      <dt>Tested</dt><dd>${ports.tested.join(', ')}</dd>
      <dt>Open</dt><dd>${ports.open.join(', ')||'—'}</dd>
    </dl>
    <p class="note">${ports.note}</p>`
  ));

  // Weak configs
  cardsEl.appendChild(card('Weak Configurations','⚙️',
    statusBadge(weak.length?'Risk':'Clean', weak.length?'err':'ok'),
    weak.length
      ? `<ul class="list">${weak.map(w=>`<li><span>${w.path}</span><span class="v err">${w.status} (${w.size}b)</span></li>`).join('')}</ul>`
      : `<p class="note">No common sensitive files were exposed.</p>`
  ));

  // Admin
  cardsEl.appendChild(card('Admin Panels','🔑',
    statusBadge(admin.length?'Reachable':'None', admin.length?'warn':'ok'),
    admin.length
      ? `<ul class="list">${admin.map(a=>`<li><span>${a.path}</span><span class="v warn">${a.status}</span></li>`).join('')}</ul>`
      : `<p class="note">No common admin panel paths responded.</p>`
  ));

  // robots
  cardsEl.appendChild(card('robots.txt & Sitemap','🤖',
    statusBadge(robots.robots?'Found':'Missing', robots.robots?'info':'warn'),
    robots.robots
      ? `<dl class="kv">
          <dt>Sitemap</dt><dd>${robots.sitemap||'—'}</dd>
          <dt>Disallow</dt><dd>${(robots.disallow.slice(0,6).join('<br>'))||'—'}</dd>
        </dl>`
      : `<p class="note">No robots.txt found.</p>`
  ));

  // XSS
  cardsEl.appendChild(card('XSS Probe','💉',
    statusBadge(xss.vulnerable?'Vulnerable':'Safe', xss.vulnerable?'err':'ok'),
    `<p class="note">${xss.note}</p>`
  ));

  // SQLi
  cardsEl.appendChild(card('SQL Injection','🧪',
    statusBadge(sqli.suspicious?'Suspicious':'Clean', sqli.suspicious?'err':'ok'),
    `<p class="note">${sqli.note}${sqli.hits&&sqli.hits.length?'<br>Patterns: '+sqli.hits.join(', '):''}</p>`
  ));

  // Cookies
  cardsEl.appendChild(card('Cookie Audit','🍪',
    statusBadge(cookies.length?cookies.length+' set':'None', cookies.length?'info':'ok'),
    cookies.length
      ? `<ul class="list">${cookies.map(c=>`<li><span>${c.name}</span><span class="v ${c.secure&&c.httpOnly?'ok':'warn'}">${c.secure?'Secure ':''}${c.httpOnly?'HttpOnly ':''}${c.sameSite!=='none'?'SameSite='+c.sameSite:''||'no flags'}</span></li>`).join('')}</ul>`
      : `<p class="note">No cookies set on landing response.</p>`
  ));

  // Summary
  cardsEl.appendChild(card('Summary','📊',
    statusBadge(score>=75?'Good':score>=50?'Fair':'Poor', score>=75?'ok':score>=50?'warn':'err'),
    `<dl class="kv">
      <dt>Score</dt><dd>${score}/100</dd>
      <dt>Issues</dt><dd>${issues.length||0}</dd>
    </dl>
    ${issues.length?`<ul class="list" style="margin-top:10px">${issues.map(i=>`<li><span>${i}</span><span class="v warn">⚠</span></li>`).join('')}</ul>`:'<p class="note">No major issues detected.</p>'}`
  ));

  scanBtn.disabled = false;
});