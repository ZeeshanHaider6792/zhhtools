// ZHH Currency Converter — by Zeeshan Haider
// Uses the free, no-API-key endpoint from Fawaz Ahmed's currency-api (daily updated)
// Primary: https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/{from}.json
// Fallback: https://latest.currency-api.pages.dev/v1/currencies/{from}.json

const CURRENCIES = {
  usd:"US Dollar", eur:"Euro", gbp:"British Pound", pkr:"Pakistani Rupee",
  inr:"Indian Rupee", aed:"UAE Dirham", sar:"Saudi Riyal", jpy:"Japanese Yen",
  cny:"Chinese Yuan", cad:"Canadian Dollar", aud:"Australian Dollar",
  chf:"Swiss Franc", try:"Turkish Lira", rub:"Russian Ruble", brl:"Brazilian Real",
  zar:"South African Rand", sgd:"Singapore Dollar", hkd:"Hong Kong Dollar",
  nzd:"New Zealand Dollar", krw:"South Korean Won", mxn:"Mexican Peso",
  thb:"Thai Baht", myr:"Malaysian Ringgit", idr:"Indonesian Rupiah",
  php:"Philippine Peso", bdt:"Bangladeshi Taka", lkr:"Sri Lankan Rupee",
  npr:"Nepalese Rupee", afn:"Afghan Afghani", iqd:"Iraqi Dinar",
  egp:"Egyptian Pound", qar:"Qatari Riyal", kwd:"Kuwaiti Dinar",
  bhd:"Bahraini Dinar", omr:"Omani Rial", jod:"Jordanian Dinar",
  ngn:"Nigerian Naira", kes:"Kenyan Shilling", ghs:"Ghanaian Cedi",
  pln:"Polish Złoty", sek:"Swedish Krona", nok:"Norwegian Krone",
  dkk:"Danish Krone", czk:"Czech Koruna", huf:"Hungarian Forint",
  ron:"Romanian Leu", uah:"Ukrainian Hryvnia", ils:"Israeli Shekel",
  twd:"Taiwan Dollar", vnd:"Vietnamese Dong", clp:"Chilean Peso",
  cop:"Colombian Peso", ars:"Argentine Peso", pen:"Peruvian Sol",
  isk:"Icelandic Króna"
};

const FLAGS = {
  usd:"🇺🇸",eur:"🇪🇺",gbp:"🇬🇧",pkr:"🇵🇰",inr:"🇮🇳",aed:"🇦🇪",sar:"🇸🇦",jpy:"🇯🇵",
  cny:"🇨🇳",cad:"🇨🇦",aud:"🇦🇺",chf:"🇨🇭",try:"🇹🇷",rub:"🇷🇺",brl:"🇧🇷",zar:"🇿🇦",
  sgd:"🇸🇬",hkd:"🇭🇰",nzd:"🇳🇿",krw:"🇰🇷",mxn:"🇲🇽",thb:"🇹🇭",myr:"🇲🇾",idr:"🇮🇩",
  php:"🇵🇭",bdt:"🇧🇩",lkr:"🇱🇰",npr:"🇳🇵",afn:"🇦🇫",iqd:"🇮🇶",egp:"🇪🇬",qar:"🇶🇦",
  kwd:"🇰🇼",bhd:"🇧🇭",omr:"🇴🇲",jod:"🇯🇴",ngn:"🇳🇬",kes:"🇰🇪",ghs:"🇬🇭",pln:"🇵🇱",
  sek:"🇸🇪",nok:"🇳🇴",dkk:"🇩🇰",czk:"🇨🇿",huf:"🇭🇺",ron:"🇷🇴",uah:"🇺🇦",ils:"🇮🇱",
  twd:"🇹🇼",vnd:"🇻🇳",clp:"🇨🇱",cop:"🇨🇴",ars:"🇦🇷",pen:"🇵🇪",isk:"🇮🇸"
};

const fromSel = document.getElementById('from');
const toSel = document.getElementById('to');
const amountEl = document.getElementById('amount');
const swapBtn = document.getElementById('swap');
const convertBtn = document.getElementById('convertBtn');
const resultEl = document.getElementById('result');
const rateInfo = document.getElementById('rateInfo');
const updatedInfo = document.getElementById('updatedInfo');
const loader = document.getElementById('loader');
document.getElementById('yr').textContent = new Date().getFullYear();

// Populate selects
function populate(){
  const entries = Object.entries(CURRENCIES).sort((a,b)=>a[1].localeCompare(b[1]));
  for(const [code,name] of entries){
    const flag = FLAGS[code] || '';
    const o1 = new Option(`${flag} ${code.toUpperCase()} — ${name}`, code);
    const o2 = new Option(`${flag} ${code.toUpperCase()} — ${name}`, code);
    fromSel.add(o1); toSel.add(o2);
  }
  fromSel.value = 'usd';
  toSel.value = 'pkr';
}
populate();

async function fetchRate(from){
  const urls = [
    `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/${from}.json`,
    `https://latest.currency-api.pages.dev/v1/currencies/${from}.json`
  ];
  let lastErr;
  for(const u of urls){
    try{
      const res = await fetch(u);
      if(!res.ok) throw new Error('HTTP '+res.status);
      return await res.json();
    }catch(e){ lastErr = e; }
  }
  throw lastErr || new Error('Network error');
}

function showLoader(show){
  loader.classList.toggle('show', show);
  loader.setAttribute('aria-hidden', show ? 'false' : 'true');
}

function fmt(num, code){
  try{
    return new Intl.NumberFormat(undefined,{style:'currency',currency:code.toUpperCase(),maximumFractionDigits:4}).format(num);
  }catch{
    return `${num.toLocaleString(undefined,{maximumFractionDigits:4})} ${code.toUpperCase()}`;
  }
}

async function convert(){
  const amount = parseFloat(amountEl.value);
  const from = fromSel.value;
  const to = toSel.value;
  if(!isFinite(amount) || amount < 0){
    resultEl.innerHTML = `<div class="result-from" style="color:#ff8888">Please enter a valid amount.</div>`;
    return;
  }
  showLoader(true);
  const t0 = Date.now();
  try{
    const data = await fetchRate(from);
    const rates = data[from];
    if(!rates || rates[to] == null) throw new Error('Rate unavailable');
    const rate = rates[to];
    const converted = amount * rate;
    // Ensure loader shows for at least 700ms for premium feel
    const elapsed = Date.now() - t0;
    if(elapsed < 700) await new Promise(r=>setTimeout(r, 700-elapsed));

    resultEl.innerHTML = `
      <div class="result-from">${FLAGS[from]||''} ${fmt(amount,from)} =</div>
      <div class="result-to">${FLAGS[to]||''} ${fmt(converted,to)}</div>
    `;
    rateInfo.textContent = `1 ${from.toUpperCase()} = ${rate.toLocaleString(undefined,{maximumFractionDigits:6})} ${to.toUpperCase()}`;
    updatedInfo.textContent = `Updated: ${data.date || new Date().toISOString().slice(0,10)}`;
  }catch(err){
    resultEl.innerHTML = `<div class="result-from" style="color:#ff8888">Could not fetch rate. Check your internet and try again.</div>`;
    rateInfo.textContent = '—';
    updatedInfo.textContent = '—';
    console.error(err);
  }finally{
    showLoader(false);
  }
}

convertBtn.addEventListener('click', convert);
amountEl.addEventListener('keydown', e=>{ if(e.key==='Enter') convert(); });
swapBtn.addEventListener('click', ()=>{
  const a = fromSel.value;
  fromSel.value = toSel.value;
  toSel.value = a;
  convert();
});

// Button glow follow cursor
convertBtn.addEventListener('mousemove', e=>{
  const r = convertBtn.getBoundingClientRect();
  convertBtn.style.setProperty('--x', (e.clientX - r.left)+'px');
});

// Auto convert on load
window.addEventListener('load', convert);
