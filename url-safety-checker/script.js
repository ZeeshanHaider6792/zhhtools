/* ===== ZHH URL SAFETY CHECKER ===== */
document.getElementById("year").textContent = new Date().getFullYear();

const form = document.getElementById("checkForm");
const urlInput = document.getElementById("urlInput");
const resultSection = document.getElementById("resultSection");

const SUSPICIOUS_TLDS = ["zip","mov","xyz","top","tk","ml","ga","cf","gq","work","click","country","stream","download","loan","review","cam","rest"];
const SHORTENERS = ["bit.ly","tinyurl.com","goo.gl","t.co","ow.ly","buff.ly","is.gd","cutt.ly","rebrand.ly","shorturl.at","rb.gy","s.id","t.ly","lnkd.in","tiny.cc","adf.ly"];
const PHISH_KEYWORDS = ["login","signin","verify","verification","secure","account","update","banking","wallet","confirm","password","webscr","unlock","support","gift","prize","bonus","airdrop","claim","crypto","bitcoin","metamask","seed","recovery"];
const POPULAR_BRANDS = ["paypal","facebook","instagram","whatsapp","apple","microsoft","google","amazon","netflix","binance","coinbase","metamask","gmail","outlook","linkedin","twitter","github","tiktok","snapchat","bankofamerica","chase","wellsfargo"];

function normalizeUrl(raw){
  let v = raw.trim();
  if(!/^https?:\/\//i.test(v)) v = "http://" + v;
  return v;
}

function parseUrl(raw){
  try { return new URL(normalizeUrl(raw)); } catch { return null; }
}

function isIp(host){
  return /^(\d{1,3}\.){3}\d{1,3}$/.test(host) || /^\[[0-9a-f:]+\]$/i.test(host);
}

function levenshtein(a,b){
  const m=[];for(let i=0;i<=b.length;i++)m[i]=[i];
  for(let j=0;j<=a.length;j++)m[0][j]=j;
  for(let i=1;i<=b.length;i++)for(let j=1;j<=a.length;j++)
    m[i][j] = b.charAt(i-1)===a.charAt(j-1) ? m[i-1][j-1] : Math.min(m[i-1][j-1]+1,m[i][j-1]+1,m[i-1][j]+1);
  return m[b.length][a.length];
}

function analyze(u){
  const checks = [];
  let risk = 0;

  const host = u.hostname.toLowerCase();
  const path = (u.pathname + u.search).toLowerCase();
  const fullLower = (host + path).toLowerCase();
  const tld = host.split(".").pop();
  const domainCore = host.replace(/^www\./,"").split(".").slice(-2,-1)[0] || host;

  // HTTPS
  if(u.protocol === "https:"){
    checks.push({status:"pass",title:"HTTPS Encryption",desc:"Connection is encrypted with SSL/TLS."});
  } else {
    checks.push({status:"fail",title:"No HTTPS",desc:"Site uses insecure HTTP — data can be intercepted."});
    risk += 18;
  }

  // IP host
  if(isIp(host)){
    checks.push({status:"fail",title:"IP-based URL",desc:"Uses a raw IP address instead of a domain — common in scams."});
    risk += 25;
  } else {
    checks.push({status:"pass",title:"Domain-based URL",desc:"Uses a proper domain name."});
  }

  // Credentials in URL
  if(u.username || u.password){
    checks.push({status:"fail",title:"Credentials in URL",desc:"URL contains user:password — strong phishing indicator."});
    risk += 30;
  }

  // @ symbol or ascii @
  if(u.href.includes("@") && !u.href.startsWith("mailto:")){
    checks.push({status:"warn",title:"'@' Symbol in URL",desc:"The '@' character can hide the real destination."});
    risk += 15;
  }

  // Suspicious TLD
  if(SUSPICIOUS_TLDS.includes(tld)){
    checks.push({status:"warn",title:"Risky TLD (.${tld})".replace("${tld}",tld),desc:"This top-level domain is frequently abused for scams."});
    risk += 18;
  } else {
    checks.push({status:"pass",title:"Common TLD",desc:`Uses a standard .${tld} top-level domain.`});
  }

  // URL Shortener
  const isShortener = SHORTENERS.some(s => host === s || host.endsWith("."+s));
  if(isShortener){
    checks.push({status:"warn",title:"URL Shortener",desc:"Real destination is hidden behind a short link."});
    risk += 12;
  }

  // Long URL / many subdomains
  const subCount = host.split(".").length - 2;
  if(subCount >= 3){
    checks.push({status:"warn",title:"Many Subdomains",desc:`URL has ${subCount} subdomains — often used to mimic real sites.`});
    risk += 12;
  }
  if(u.href.length > 100){
    checks.push({status:"warn",title:"Unusually Long URL",desc:"Long URLs are often used to obfuscate malicious destinations."});
    risk += 6;
  }

  // Phishing keywords
  const matchedPhish = PHISH_KEYWORDS.filter(k => fullLower.includes(k));
  if(matchedPhish.length){
    checks.push({status:"warn",title:"Sensitive Keywords",desc:`Contains: ${matchedPhish.slice(0,4).join(", ")} — common in fake login / scam pages.`});
    risk += Math.min(matchedPhish.length * 6, 22);
  }

  // Brand impersonation
  let brandImpersonation = null;
  for(const brand of POPULAR_BRANDS){
    if(domainCore === brand) break;
    if(fullLower.includes(brand) && !host.endsWith(brand+".com") && !host.endsWith(brand+".net")){
      const dist = levenshtein(domainCore, brand);
      if(dist > 0 && dist <= 3){ brandImpersonation = brand; break; }
      if(host.includes(brand) && !host.endsWith("."+brand+".com")){ brandImpersonation = brand; break; }
    }
  }
  if(brandImpersonation){
    checks.push({status:"fail",title:"Possible Brand Impersonation",desc:`Domain looks like it's mimicking "${brandImpersonation}".`});
    risk += 32;
  }

  // Punycode
  if(host.includes("xn--")){
    checks.push({status:"warn",title:"Punycode Domain",desc:"Uses internationalized characters — can spoof real domains."});
    risk += 18;
  }

  // Hyphens
  const hyphens = (host.match(/-/g)||[]).length;
  if(hyphens >= 3){
    checks.push({status:"warn",title:"Excessive Hyphens",desc:`Domain contains ${hyphens} hyphens — common in disposable scam domains.`});
    risk += 8;
  }

  // Login page guess
  if(/login|signin|account|verify/.test(path) && (matchedPhish.length || brandImpersonation || SUSPICIOUS_TLDS.includes(tld))){
    checks.push({status:"fail",title:"Possible Fake Login Page",desc:"URL pattern matches known fake login page indicators."});
    risk += 20;
  }

  // Numbers in domain
  if(/\d/.test(domainCore) && !/^\d+$/.test(domainCore)){
    const numCount = (domainCore.match(/\d/g)||[]).length;
    if(numCount >= 3){
      checks.push({status:"warn",title:"Numbers in Domain",desc:"Domain contains many digits — common in throwaway scam sites."});
      risk += 6;
    }
  }

  // Cap risk
  risk = Math.min(risk, 100);

  let verdict, vClass, vLabel, fillClass, summary;
  if(risk < 25){
    verdict = "safe"; vClass = "verdict-safe"; vLabel = "✓ LIKELY SAFE";
    fillClass = ""; summary = "No major red flags detected. Always stay cautious.";
  } else if(risk < 55){
    verdict = "warn"; vClass = "verdict-warn"; vLabel = "⚠ SUSPICIOUS";
    fillClass = "warn"; summary = "Several warning signs detected — proceed with caution.";
  } else {
    verdict = "danger"; vClass = "verdict-danger"; vLabel = "✕ DANGEROUS";
    fillClass = "danger"; summary = "Multiple high-risk indicators detected. Do NOT enter personal info.";
  }

  return { checks, risk, verdict, vClass, vLabel, fillClass, summary, host, tld, subCount };
}

function iconFor(status){
  return status==="pass"?{c:"ci-pass",t:"✓"}:status==="fail"?{c:"ci-fail",t:"✕"}:status==="warn"?{c:"ci-warn",t:"!"}:{c:"ci-info",t:"i"};
}

function render(u, raw){
  const a = analyze(u);
  resultSection.hidden = false;

  // Verdict
  const vb = document.getElementById("verdictBadge");
  vb.className = "verdict-badge " + a.vClass;
  vb.textContent = a.vLabel;
  document.getElementById("resultUrl").textContent = u.href;

  // Score
  const fill = document.getElementById("scoreFill");
  fill.className = "score-fill " + a.fillClass;
  setTimeout(()=>{ fill.style.width = a.risk + "%"; }, 50);
  document.getElementById("scoreText").innerHTML =
    `<strong>${a.risk}</strong> / 100 risk score — ${a.summary}`;

  // Checks
  const grid = document.getElementById("checkGrid");
  grid.innerHTML = "";
  a.checks.forEach(c => {
    const ic = iconFor(c.status);
    const el = document.createElement("div");
    el.className = "check-item";
    el.innerHTML = `<div class="ci-icon ${ic.c}">${ic.t}</div><div><h5>${c.title}</h5><p>${c.desc}</p></div>`;
    grid.appendChild(el);
  });

  // KV breakdown
  const kv = document.getElementById("kvGrid");
  const portText = u.port || (u.protocol==="https:"?"443":"80");
  kv.innerHTML = "";
  const items = [
    ["Protocol", u.protocol.replace(":","")],
    ["Hostname", u.hostname],
    ["Top-Level Domain", "."+a.tld],
    ["Subdomains", a.subCount],
    ["Port", portText],
    ["Path", u.pathname || "/"],
    ["Query", u.search || "—"],
    ["URL Length", u.href.length + " chars"],
  ];
  items.forEach(([k,v])=>{
    const el = document.createElement("div");
    el.className = "kv-item";
    el.innerHTML = `<div class="k">${k}</div><div class="v">${v}</div>`;
    kv.appendChild(el);
  });

  // External links
  const ext = document.getElementById("externalGrid");
  const enc = encodeURIComponent(u.href);
  const encHost = encodeURIComponent(u.hostname);
  const vtUrlHash = btoa(u.href).replace(/=+$/,"").replace(/\+/g,"-").replace(/\//g,"_");
  const services = [
    {name:"VirusTotal", sub:"70+ antivirus engines", initials:"VT", href:`https://www.virustotal.com/gui/search/${enc}`},
    {name:"Google Safe Browsing", sub:"Transparency report", initials:"GS", href:`https://transparencyreport.google.com/safe-browsing/search?url=${enc}`},
    {name:"URLVoid", sub:"Reputation scanner", initials:"UV", href:`https://www.urlvoid.com/scan/${encHost}/`},
    {name:"URLScan.io", sub:"Live URL sandbox", initials:"US", href:`https://urlscan.io/search/#${enc}`},
    {name:"PhishTank", sub:"Phishing database", initials:"PT", href:`https://www.phishtank.com/`},
    {name:"Sucuri SiteCheck", sub:"Malware & blacklist", initials:"SC", href:`https://sitecheck.sucuri.net/results/${encHost}`},
    {name:"Norton SafeWeb", sub:"Site safety rating", initials:"NS", href:`https://safeweb.norton.com/report?url=${enc}`},
    {name:"WHOIS Lookup", sub:"Domain registration info", initials:"WI", href:`https://www.whois.com/whois/${encHost}`},
  ];
  ext.innerHTML = "";
  services.forEach(s=>{
    const a = document.createElement("a");
    a.className = "ext-link";
    a.href = s.href; a.target = "_blank"; a.rel = "noopener";
    a.innerHTML = `<div class="ext-logo">${s.initials}</div><div><div class="ext-name">${s.name}</div><div class="ext-sub">${s.sub}</div></div>`;
    ext.appendChild(a);
  });

  // Smooth scroll
  resultSection.scrollIntoView({behavior:"smooth", block:"start"});
}

form.addEventListener("submit", (e)=>{
  e.preventDefault();
  const raw = urlInput.value.trim();
  if(!raw) return;
  const u = parseUrl(raw);
  if(!u){
    alert("Please enter a valid URL (e.g. https://example.com)");
    return;
  }
  document.body.classList.add("checking");
  // simulate quick analysis
  setTimeout(()=>{
    document.body.classList.remove("checking");
    render(u, raw);
  }, 500);
});

// Smooth nav
document.querySelectorAll('a[href^="#"]').forEach(a=>{
  a.addEventListener("click",(e)=>{
    const id = a.getAttribute("href");
    if(id.length>1 && document.querySelector(id)){
      e.preventDefault();
      document.querySelector(id).scrollIntoView({behavior:"smooth"});
    }
  });
});
