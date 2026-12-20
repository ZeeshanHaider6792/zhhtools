/* Z-H-H QR Studio — by Zeeshan Haider */
(function(){
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => document.querySelectorAll(s);

  let currentType = 'url';
  const canvas = $('#qr-canvas');

  // Tabs
  $$('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      $$('.tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentType = tab.dataset.type;
      $$('.panel').forEach(p => p.classList.remove('active'));
      const panel = document.querySelector('.panel[data-panel="'+currentType+'"]');
      if(panel) panel.classList.add('active');
      render();
    });
  });

  // Build payload string per type
  function escapeWifi(s){ return (s||'').replace(/([\\;,":])/g,'\\$1'); }

  function buildPayload(){
    switch(currentType){
      case 'url': {
        let v = $('#url-input').value.trim();
        if(v && !/^https?:\/\//i.test(v) && !/^[a-z]+:/i.test(v)) v = 'https://' + v;
        return v;
      }
      case 'text': return $('#text-input').value;
      case 'wifi': {
        const ssid = escapeWifi($('#wifi-ssid').value);
        const pass = escapeWifi($('#wifi-pass').value);
        const enc = $('#wifi-enc').value;
        const hidden = $('#wifi-hidden').checked ? 'true' : 'false';
        if(!ssid) return '';
        if(enc === 'nopass') return `WIFI:T:nopass;S:${ssid};H:${hidden};;`;
        return `WIFI:T:${enc};S:${ssid};P:${pass};H:${hidden};;`;
      }
      case 'vcard': {
        const n = $('#v-name').value.trim();
        if(!n) return '';
        const parts = ['BEGIN:VCARD','VERSION:3.0',`FN:${n}`];
        if($('#v-org').value) parts.push(`ORG:${$('#v-org').value}`);
        if($('#v-title').value) parts.push(`TITLE:${$('#v-title').value}`);
        if($('#v-phone').value) parts.push(`TEL:${$('#v-phone').value}`);
        if($('#v-email').value) parts.push(`EMAIL:${$('#v-email').value}`);
        if($('#v-web').value) parts.push(`URL:${$('#v-web').value}`);
        if($('#v-note').value) parts.push(`NOTE:${$('#v-note').value}`);
        parts.push('END:VCARD');
        return parts.join('\n');
      }
      case 'wallet': {
        const t = $('#w-type').value;
        const id = $('#w-id').value.trim();
        const amt = $('#w-amount').value.trim();
        const note = $('#w-note').value.trim();
        if(!id) return '';
        if(t === 'upi'){
          const params = new URLSearchParams({pa:id, pn:'Payment'});
          if(amt) params.set('am', amt);
          if(note) params.set('tn', note);
          return 'upi://pay?' + params.toString();
        }
        if(t === 'paypal'){
          let url = 'https://paypal.me/' + id.replace(/^@/,'');
          if(amt) url += '/' + amt;
          return url;
        }
        return id;
      }
      case 'product': {
        const name = $('#p-name').value.trim();
        const url = $('#p-url').value.trim();
        if(url) return url;
        if(!name) return '';
        const lines = [`Product: ${name}`];
        if($('#p-sku').value) lines.push(`SKU: ${$('#p-sku').value}`);
        if($('#p-price').value) lines.push(`Price: ${$('#p-price').value}`);
        if($('#p-desc').value) lines.push(`\n${$('#p-desc').value}`);
        return lines.join('\n');
      }
    }
    return '';
  }

  function render(){
    const data = buildPayload();
    const fg = $('#fg').value;
    const bg = $('#bg').value;
    const size = parseInt($('#size').value, 10);
    const ecl = $('#ecl').value;
    $('#size-val').textContent = size;

    if(!data){
      const ctx = canvas.getContext('2d');
      canvas.width = size; canvas.height = size;
      ctx.fillStyle = bg; ctx.fillRect(0,0,size,size);
      ctx.fillStyle = '#bbb'; ctx.font = '16px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Fill the form to generate', size/2, size/2);
      return;
    }
    QRCode.toCanvas(canvas, data, {
      width: size, margin: 2, errorCorrectionLevel: ecl,
      color:{ dark: fg, light: bg }
    }, function(err){ if(err) console.error(err); });
  }

  // bind all inputs
  document.addEventListener('input', (e) => {
    if(e.target.closest('.form-card') || ['fg','bg','size','ecl'].includes(e.target.id)) render();
  });
  document.addEventListener('change', (e) => {
    if(e.target.closest('.form-card')) render();
  });

  // Downloads
  $('#dl-png').addEventListener('click', () => {
    if(!buildPayload()) return alert('Please fill the form first.');
    const link = document.createElement('a');
    link.download = 'zhh-qr-code.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  });

  $('#dl-svg').addEventListener('click', () => {
    const data = buildPayload();
    if(!data) return alert('Please fill the form first.');
    const fg = $('#fg').value, bg = $('#bg').value, ecl = $('#ecl').value;
    QRCode.toString(data, { type:'svg', errorCorrectionLevel: ecl, margin:2, color:{dark:fg,light:bg}}, (err, str) => {
      if(err) return alert('Failed to generate SVG');
      const blob = new Blob([str], {type:'image/svg+xml'});
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = 'zhh-qr-code.svg';
      link.href = url; link.click();
      setTimeout(()=>URL.revokeObjectURL(url), 1000);
    });
  });

  $('#copy-btn').addEventListener('click', async () => {
    if(!buildPayload()) return alert('Please fill the form first.');
    try{
      const blob = await new Promise(r => canvas.toBlob(r,'image/png'));
      await navigator.clipboard.write([new ClipboardItem({'image/png': blob})]);
      const btn = $('#copy-btn'); const t = btn.textContent;
      btn.textContent = '✅ Copied!';
      setTimeout(()=>btn.textContent = t, 1500);
    } catch(e){
      alert('Copy not supported in this browser. Use Download instead.');
    }
  });

  // Smooth scroll for anchors
  $$('a[href^="#"]').forEach(a => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if(id.length > 1){
        const el = document.querySelector(id);
        if(el){ e.preventDefault(); el.scrollIntoView({behavior:'smooth', block:'start'}); }
      }
    });
  });

  $('#year').textContent = new Date().getFullYear();
  render();
})();
