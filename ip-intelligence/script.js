// ZHH IP Intelligence — by Zeeshan Haider
(function(){
  const $ = (id) => document.getElementById(id);

  // Loader
  window.addEventListener('load', () => {
    setTimeout(() => $('loader').classList.add('hide'), 2200);
  });

  // Year
  $('year').textContent = new Date().getFullYear();

  // WhatsApp popup — appears at 3 seconds
  setTimeout(() => $('waPopup').classList.add('show'), 3000);
  $('waClose').addEventListener('click', () => $('waPopup').classList.remove('show'));

  // IP validation
  const isValidIP = (ip) => {
    const v4 = /^(25[0-5]|2[0-4]\d|[01]?\d?\d)(\.(25[0-5]|2[0-4]\d|[01]?\d?\d)){3}$/;
    const v6 = /^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|::([0-9a-fA-F]{1,4}:){0,6}[0-9a-fA-F]{1,4})$/;
    return v4.test(ip) || v6.test(ip);
  };

  const countryName = (code, fallback) => {
    if (!code) return fallback || '';
    try { return new Intl.DisplayNames(['en'], { type: 'region' }).of(String(code).toUpperCase()) || fallback || code; }
    catch { return fallback || code; }
  };

  const flagEmoji = (code) => {
    if (!code || String(code).length !== 2) return '';
    return String(code).toUpperCase().replace(/./g, c => String.fromCodePoint(127397 + c.charCodeAt(0)));
  };

  // Normalize reliable, browser-safe APIs into one shape.
  // Important: ipapi.co, ip-api.com HTTPS, ipwho.is, and ipwhois.app often return 403
  // from browser origins on Cloudflare Pages. api.ipapi.is and ipinfo.io support CORS.
  function normalizeIpapiIs(d){
    const loc = d.location || {};
    const asn = d.asn || {};
    const company = d.company || {};
    const dc = d.datacenter || {};
    const code = loc.country_code || asn.country;
    const org = company.name || asn.org || dc.datacenter || '';
    return {
      ip: d.ip,
      type: d.ip && d.ip.includes(':') ? 'IPv6' : 'IPv4',
      country: loc.country || countryName(code, ''),
      country_code: code ? String(code).toUpperCase() : '',
      region: loc.state || '',
      city: loc.city || '',
      postal: loc.zip || '',
      continent: loc.continent || '',
      latitude: loc.latitude,
      longitude: loc.longitude,
      timezone: { id: loc.timezone },
      currency: { code: loc.currency_code, symbol: loc.currency_code },
      flag: { emoji: flagEmoji(code) },
      connection: {
        isp: asn.org || company.name || dc.datacenter || '—',
        org: org,
        asn: asn.asn || '',
        route: asn.route || company.network || dc.network || '',
        domain: company.domain || asn.domain || dc.domain || ''
      },
      reverse: asn.descr || '',
      _mobile: !!d.is_mobile,
      _proxy: !!d.is_proxy,
      _vpn: !!d.is_vpn,
      _hosting: !!d.is_datacenter || asn.type === 'hosting' || company.type === 'hosting',
      _tor: !!d.is_tor,
      _abuser: !!d.is_abuser,
      _crawler: !!d.is_crawler,
      _satellite: !!d.is_satellite,
      _api: 'ipapi.is'
    };
  }

  function normalizeIpinfo(d){
    const locParts = (d.loc || '').split(',');
    const asMatch = (d.org || '').match(/^AS(\d+)\s*(.*)$/i);
    const asn = asMatch ? asMatch[1] : '';
    const org = asMatch ? asMatch[2] : d.org;
    return {
      ip: d.ip,
      type: d.ip && d.ip.includes(':') ? 'IPv6' : 'IPv4',
      country: countryName(d.country, d.country),
      country_code: d.country || '',
      region: d.region || '',
      city: d.city || '',
      postal: d.postal || '',
      continent: '',
      latitude: locParts[0] ? Number(locParts[0]) : undefined,
      longitude: locParts[1] ? Number(locParts[1]) : undefined,
      timezone: { id: d.timezone },
      currency: {},
      flag: { emoji: flagEmoji(d.country) },
      connection: { isp: org || d.org || '—', org: org || d.org || '—', asn },
      reverse: d.hostname || '',
      _mobile: false,
      _proxy: false,
      _vpn: false,
      _hosting: /cloud|hosting|server|data|amazon|aws|google|microsoft|azure|digitalocean|ovh|hetzner|linode|vultr|oracle|cloudflare/i.test(d.org || ''),
      _tor: false,
      _abuser: false,
      _api: 'ipinfo.io'
    };
  }

  async function tryFetch(url, timeoutMs=10000){
    const ctrl = new AbortController();
    const t = setTimeout(()=>ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        signal: ctrl.signal,
        cache: 'no-store',
        headers: { 'Accept': 'application/json,text/plain,*/*' }
      });
      if(!res.ok) throw new Error('HTTP ' + res.status + ' from ' + new URL(url).hostname);
      return await res.json();
    } finally { clearTimeout(t); }
  }

  async function lookupIP(ip){
    const target = ip ? encodeURIComponent(ip) : '';
    const apis = [
      { url: `https://api.ipapi.is/${target ? '?q=' + target : ''}`, ok: d => d && d.ip && !d.error, norm: normalizeIpapiIs },
      { url: target ? `https://ipinfo.io/${target}/json` : `https://ipinfo.io/json`, ok: d => d && d.ip && !d.error, norm: normalizeIpinfo }
    ];
    let lastErr;
    for(const api of apis){
      try {
        const data = await tryFetch(api.url);
        if(api.ok(data)) return api.norm(data);
        lastErr = new Error(data.message || data.reason || data.error || 'Lookup failed');
      } catch(e){ lastErr = e; }
    }
    throw lastErr || new Error('All lookup services failed');
  }

  function computeThreat(d){
    let s = 0;
    const orgLower = ((d.connection && d.connection.org) || '').toLowerCase();
    const ispLower = ((d.connection && d.connection.isp) || '').toLowerCase();
    const hosts = ['amazon','aws','google cloud','digitalocean','ovh','hetzner','linode','azure','microsoft','vultr','oracle','cloudflare','contabo','choopa','m247','leaseweb','datacamp','hosting','datacenter','data center'];
    const vpnHints = ['vpn','nordvpn','expressvpn','protonvpn','mullvad','private internet access','surfshark','cyberghost'];
    const proxyHints = ['proxy','tunnel','tor'];
    let isHosting = hosts.some(h => orgLower.includes(h) || ispLower.includes(h)) || !!d._hosting;
    let isVpn = vpnHints.some(h => orgLower.includes(h) || ispLower.includes(h)) || !!d._vpn;
    let isProxy = proxyHints.some(h => orgLower.includes(h) || ispLower.includes(h)) || !!d._proxy;
    let isTor = !!d._tor;
    if(isHosting) s += 25;
    if(isVpn) s += 40;
    if(isProxy) s += 35;
    if(isTor) s += 45;
    if(d._abuser) s += 20;
    return { score: Math.min(100, s), isHosting, isVpn, isProxy, isTor, isMobile: !!d._mobile };
  }

  function setFlag(el, active, label){
    el.classList.remove('active','safe');
    el.textContent = label + ': ' + (active ? 'Yes' : 'No');
    el.classList.add(active ? 'active' : 'safe');
  }

  function render(d){
    const conn = d.connection || {};
    $('ipValue').textContent = d.ip || '—';
    $('ipMeta').textContent = `${d.type || 'IPv4'} • ${d.country || ''}${d.country_code ? ' ('+d.country_code+')' : ''}`;
    $('kCountry').textContent = d.country ? `${d.country} ${d.flag && d.flag.emoji ? d.flag.emoji : ''}` : '—';
    $('kRegion').textContent = d.region || '—';
    $('kCity').textContent = d.city || '—';
    $('kZip').textContent = d.postal || '—';
    $('kTz').textContent = (d.timezone && d.timezone.id) || '—';
    try {
      const tz = d.timezone && d.timezone.id;
      $('kTime').textContent = tz ? new Date().toLocaleString('en-US',{timeZone:tz}) : '—';
    } catch { $('kTime').textContent = '—'; }
    $('kCurrency').textContent = (d.currency && d.currency.code) ? (d.currency.code + (d.currency.symbol ? ' • '+d.currency.symbol : '')) : '—';
    $('kContinent').textContent = d.continent || '—';

    $('kIsp').textContent = conn.isp || '—';
    $('kOrg').textContent = conn.org || '—';
    $('kAs').textContent = conn.asn ? `AS${conn.asn}` : '—';
    $('kReverse').textContent = d.reverse || conn.route || conn.domain || '—';

    const t = computeThreat(d);
    $('kMobile').textContent = t.isMobile ? 'Likely' : 'No';
    $('threatFill').style.width = t.score + '%';
    $('threatScore').textContent = t.score + '/100';
    setFlag($('fVpn'), t.isVpn, 'VPN');
    setFlag($('fProxy'), t.isProxy, 'Proxy');
    setFlag($('fHosting'), t.isHosting, 'Hosting');
    setFlag($('fTor'), t.isTor, 'Tor');
    setFlag($('fMobile2'), t.isMobile, 'Mobile');

    if(d.latitude && d.longitude){
      $('kCoords').textContent = `Lat ${(+d.latitude).toFixed(4)}, Lon ${(+d.longitude).toFixed(4)}`;
      const q = `${d.latitude},${d.longitude}`;
      $('mapFrame').src = `https://www.google.com/maps?q=${q}&z=10&output=embed`;
      $('openMapsLink').href = `https://www.google.com/maps?q=${q}`;
    } else {
      $('kCoords').textContent = '—';
      $('mapFrame').src = '';
      $('openMapsLink').href = '#';
    }

    $('results').classList.remove('hidden');
    setTimeout(()=> $('results').scrollIntoView({behavior:'smooth',block:'start'}), 100);
  }

  async function handleLookup(ip){
    $('errorMsg').textContent = '';
    const btn = $('lookupBtn');
    btn.disabled = true; btn.textContent = 'Looking up...';
    try {
      const d = await lookupIP(ip);
      render(d);
    } catch(e){
      console.error(e);
      $('errorMsg').textContent = '⚠ Lookup service is temporarily unavailable. Please try again in a moment.';
    } finally {
      btn.disabled = false; btn.textContent = 'Lookup';
    }
  }

  $('lookupBtn').addEventListener('click', () => {
    const ip = $('ipInput').value.trim();
    if(ip && !isValidIP(ip)){ $('errorMsg').textContent = '⚠ Invalid IP address format'; return; }
    handleLookup(ip);
  });
  $('ipInput').addEventListener('keydown', (e) => { if(e.key === 'Enter') $('lookupBtn').click(); });
  $('myIpBtn').addEventListener('click', () => { $('ipInput').value=''; handleLookup(''); });
})();
