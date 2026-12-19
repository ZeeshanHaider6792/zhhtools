(function () {
  'use strict';

  document.getElementById('year').textContent = new Date().getFullYear();

  const video = document.getElementById('video');
  const canvas = document.getElementById('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const startBtn = document.getElementById('startBtn');
  const stopBtn = document.getElementById('stopBtn');
  const cameraSelect = document.getElementById('cameraSelect');
  const videoOverlay = document.getElementById('videoOverlay');
  const fileInput = document.getElementById('fileInput');
  const dropzone = document.getElementById('dropzone');
  const uploadCanvas = document.getElementById('uploadCanvas');
  const ucx = uploadCanvas.getContext('2d', { willReadFrequently: true });

  const resultBox = document.getElementById('result');
  const resultType = document.getElementById('resultType');
  const resultContent = document.getElementById('resultContent');
  const resultActions = document.getElementById('resultActions');
  const rawText = document.getElementById('rawText');
  const errorBox = document.getElementById('error');
  const copyBtn = document.getElementById('copyBtn');
  const rescanBtn = document.getElementById('rescanBtn');

  let stream = null;
  let scanning = false;
  let rafId = null;
  let currentRaw = '';

  // Tabs
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const target = tab.dataset.tab;
      document.getElementById('panel-camera').classList.toggle('hidden', target !== 'camera');
      document.getElementById('panel-upload').classList.toggle('hidden', target !== 'upload');
      if (target !== 'camera') stopCamera();
    });
  });

  // Cameras
  async function listCameras() {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const cams = devices.filter(d => d.kind === 'videoinput');
      cameraSelect.innerHTML = '';
      if (cams.length === 0) {
        const opt = document.createElement('option');
        opt.textContent = 'No camera found';
        cameraSelect.appendChild(opt);
        return;
      }
      cams.forEach((c, i) => {
        const opt = document.createElement('option');
        opt.value = c.deviceId;
        opt.textContent = c.label || `Camera ${i + 1}`;
        cameraSelect.appendChild(opt);
      });
    } catch (e) { /* ignore */ }
  }
  listCameras();

  startBtn.addEventListener('click', startCamera);
  stopBtn.addEventListener('click', stopCamera);
  cameraSelect.addEventListener('change', () => { if (scanning) { stopCamera(); startCamera(); } });

  async function startCamera() {
    hideError();
    hideResult();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showError('Camera API not supported in this browser.');
      return;
    }
    try {
      const deviceId = cameraSelect.value;
      const constraints = {
        audio: false,
        video: deviceId
          ? { deviceId: { exact: deviceId } }
          : { facingMode: { ideal: 'environment' } }
      };
      stream = await navigator.mediaDevices.getUserMedia(constraints);
      video.srcObject = stream;
      await video.play();
      videoOverlay.classList.add('hidden');
      startBtn.disabled = true;
      stopBtn.disabled = false;
      scanning = true;
      listCameras();
      tick();
    } catch (e) {
      showError('Could not access camera: ' + (e.message || e.name));
    }
  }

  function stopCamera() {
    scanning = false;
    if (rafId) cancelAnimationFrame(rafId);
    if (stream) {
      stream.getTracks().forEach(t => t.stop());
      stream = null;
    }
    video.srcObject = null;
    videoOverlay.classList.remove('hidden');
    startBtn.disabled = false;
    stopBtn.disabled = true;
  }

  function tick() {
    if (!scanning) return;
    if (video.readyState === video.HAVE_ENOUGH_DATA) {
      const w = video.videoWidth, h = video.videoHeight;
      if (w && h) {
        canvas.width = w; canvas.height = h;
        ctx.drawImage(video, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const code = window.jsQR(imageData.data, w, h, { inversionAttempts: 'dontInvert' });
        if (code && code.data) {
          handleResult(code.data);
          stopCamera();
          return;
        }
      }
    }
    rafId = requestAnimationFrame(tick);
  }

  // Upload
  dropzone.addEventListener('click', () => fileInput.click());
  ['dragover','dragenter'].forEach(ev =>
    dropzone.addEventListener(ev, e => { e.preventDefault(); dropzone.classList.add('drag'); }));
  ['dragleave','drop'].forEach(ev =>
    dropzone.addEventListener(ev, e => { e.preventDefault(); dropzone.classList.remove('drag'); }));
  dropzone.addEventListener('drop', e => {
    const f = e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) processFile(f);
  });
  fileInput.addEventListener('change', e => {
    const f = e.target.files && e.target.files[0];
    if (f) processFile(f);
  });

  function processFile(file) {
    hideError();
    hideResult();
    if (!file.type.startsWith('image/')) { showError('Please select an image file.'); return; }
    if (file.size > 10 * 1024 * 1024) { showError('File too large (max 10MB).'); return; }
    const reader = new FileReader();
    reader.onload = ev => {
      const img = new Image();
      img.onload = () => {
        const max = 1200;
        let w = img.width, h = img.height;
        if (w > max || h > max) {
          const r = Math.min(max / w, max / h);
          w = Math.round(w * r); h = Math.round(h * r);
        }
        uploadCanvas.width = w; uploadCanvas.height = h;
        ucx.drawImage(img, 0, 0, w, h);
        const data = ucx.getImageData(0, 0, w, h);
        const code = window.jsQR(data.data, w, h);
        if (code && code.data) handleResult(code.data);
        else showError('No QR code found in this image. Try a clearer photo.');
      };
      img.onerror = () => showError('Could not load that image.');
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  // Result rendering
  function handleResult(text) {
    currentRaw = text;
    rawText.textContent = text;
    const parsed = parseQR(text);
    resultType.textContent = parsed.type;
    resultContent.innerHTML = parsed.html;
    resultActions.innerHTML = '';
    parsed.actions.forEach(a => {
      const btn = document.createElement('a');
      btn.className = 'btn ' + (a.primary ? 'btn-primary' : 'btn-ghost') + ' btn-sm';
      btn.textContent = a.label;
      btn.href = a.href;
      if (a.target) btn.target = a.target;
      btn.rel = 'noopener noreferrer';
      resultActions.appendChild(btn);
    });
    resultBox.classList.remove('hidden');
    resultBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function esc(s){ return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  function row(k, v){ return `<div class="row"><div class="k">${esc(k)}</div><div class="v">${v}</div></div>`; }

  function parseQR(text) {
    const t = text.trim();

    // URL
    if (/^https?:\/\//i.test(t)) {
      try {
        const u = new URL(t);
        return {
          type: '🌐 Website / URL',
          html: row('URL', `<a href="${esc(t)}" target="_blank" rel="noopener">${esc(t)}</a>`) +
                row('Host', esc(u.hostname)),
          actions: [
            { label: 'Open Link', href: t, target: '_blank', primary: true },
          ]
        };
      } catch (e) {}
    }

    // WiFi
    if (/^WIFI:/i.test(t)) {
      const m = {};
      t.replace(/^WIFI:/i, '').split(';').forEach(p => {
        const i = p.indexOf(':'); if (i > 0) m[p.slice(0,i).toUpperCase()] = p.slice(i+1);
      });
      const ssid = m.S || ''; const pass = m.P || ''; const enc = m.T || 'nopass';
      return {
        type: '📶 WiFi Network',
        html: row('Network (SSID)', esc(ssid)) +
              row('Security', esc(enc)) +
              row('Password', pass ? esc(pass) : '<em style="color:var(--muted)">none</em>') +
              row('Hidden', m.H === 'true' ? 'Yes' : 'No'),
        actions: pass ? [{ label: 'Copy Password', href: 'javascript:void(0)', primary: true }] : []
      };
    }

    // vCard
    if (/^BEGIN:VCARD/i.test(t)) {
      const fields = {};
      t.split(/\r?\n/).forEach(line => {
        const i = line.indexOf(':'); if (i < 0) return;
        const key = line.slice(0,i).split(';')[0].toUpperCase();
        fields[key] = (fields[key] ? fields[key] + ', ' : '') + line.slice(i+1);
      });
      const html =
        (fields.FN ? row('Name', esc(fields.FN)) : '') +
        (fields.ORG ? row('Organization', esc(fields.ORG)) : '') +
        (fields.TITLE ? row('Title', esc(fields.TITLE)) : '') +
        (fields.TEL ? row('Phone', `<a href="tel:${esc(fields.TEL)}">${esc(fields.TEL)}</a>`) : '') +
        (fields.EMAIL ? row('Email', `<a href="mailto:${esc(fields.EMAIL)}">${esc(fields.EMAIL)}</a>`) : '') +
        (fields.URL ? row('Website', `<a href="${esc(fields.URL)}" target="_blank">${esc(fields.URL)}</a>`) : '') +
        (fields.ADR ? row('Address', esc(fields.ADR.replace(/;+/g, ' ').trim())) : '') +
        (fields.NOTE ? row('Note', esc(fields.NOTE)) : '');
      const actions = [];
      if (fields.TEL) actions.push({ label: 'Call', href: 'tel:' + fields.TEL, primary: true });
      if (fields.EMAIL) actions.push({ label: 'Email', href: 'mailto:' + fields.EMAIL });
      actions.push({ label: 'Download .vcf', href: 'data:text/vcard;charset=utf-8,' + encodeURIComponent(text) });
      return { type: '👤 Contact / vCard', html: html || row('Raw', esc(text)), actions };
    }

    // MeCard
    if (/^MECARD:/i.test(t)) {
      const m = {};
      t.replace(/^MECARD:/i,'').split(';').forEach(p => {
        const i = p.indexOf(':'); if (i>0) m[p.slice(0,i).toUpperCase()] = p.slice(i+1);
      });
      return {
        type: '👤 Contact (MeCard)',
        html: (m.N ? row('Name', esc(m.N)) : '') +
              (m.TEL ? row('Phone', esc(m.TEL)) : '') +
              (m.EMAIL ? row('Email', esc(m.EMAIL)) : '') +
              (m.URL ? row('URL', esc(m.URL)) : ''),
        actions: m.TEL ? [{ label:'Call', href:'tel:'+m.TEL, primary:true }] : []
      };
    }

    // UPI
    if (/^upi:\/\//i.test(t)) {
      try {
        const u = new URL(t);
        const p = Object.fromEntries(u.searchParams);
        return {
          type: '💳 UPI Payment',
          html: row('Payee', esc(p.pn || '—')) +
                row('UPI ID', esc(p.pa || '—')) +
                (p.am ? row('Amount', esc(p.am + ' ' + (p.cu || 'INR'))) : '') +
                (p.tn ? row('Note', esc(p.tn)) : ''),
          actions: [{ label: 'Open in UPI App', href: t, primary: true }]
        };
      } catch(e) {}
    }

    // PayPal / generic wallet links
    if (/paypal\.me|paypal\.com|venmo|cash\.app/i.test(t)) {
      return {
        type: '💳 Digital Wallet',
        html: row('Link', `<a href="${esc(t)}" target="_blank">${esc(t)}</a>`),
        actions: [{ label: 'Open Wallet', href: t, target: '_blank', primary: true }]
      };
    }

    // Email
    if (/^mailto:/i.test(t)) {
      const u = new URL(t);
      const p = Object.fromEntries(u.searchParams);
      return {
        type: '📧 Email',
        html: row('To', esc(u.pathname)) +
              (p.subject ? row('Subject', esc(p.subject)) : '') +
              (p.body ? row('Body', esc(p.body)) : ''),
        actions: [{ label: 'Compose Email', href: t, primary: true }]
      };
    }

    // SMS
    if (/^sms(to)?:/i.test(t)) {
      return {
        type: '💬 SMS',
        html: row('Number', esc(t.replace(/^sms(to)?:/i, '').split('?')[0])),
        actions: [{ label: 'Send SMS', href: t, primary: true }]
      };
    }

    // Tel
    if (/^tel:/i.test(t)) {
      return {
        type: '📞 Phone',
        html: row('Number', esc(t.replace(/^tel:/i,''))),
        actions: [{ label: 'Call', href: t, primary: true }]
      };
    }

    // GEO
    if (/^geo:/i.test(t)) {
      const coords = t.replace(/^geo:/i,'').split('?')[0];
      return {
        type: '📍 Location',
        html: row('Coordinates', esc(coords)),
        actions: [{ label: 'Open Map', href: `https://www.google.com/maps?q=${encodeURIComponent(coords)}`, target:'_blank', primary: true }]
      };
    }

    // Product / barcode-like (digits only, common GTIN lengths)
    if (/^\d{8,14}$/.test(t)) {
      return {
        type: '📦 Product / Barcode',
        html: row('Code', esc(t)) + row('Length', t.length + ' digits'),
        actions: [{ label: 'Search Online', href: 'https://www.google.com/search?q=' + encodeURIComponent(t), target:'_blank', primary: true }]
      };
    }

    // Plain text fallback
    return {
      type: '📝 Plain Text',
      html: row('Content', esc(t)),
      actions: []
    };
  }

  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(currentRaw);
      copyBtn.textContent = '✓ Copied';
      setTimeout(() => copyBtn.textContent = '📋 Copy', 1500);
    } catch (e) { showError('Copy failed'); }
  });

  resultActions.addEventListener('click', e => {
    const a = e.target.closest('a');
    if (!a) return;
    if (a.textContent.includes('Copy Password')) {
      e.preventDefault();
      const m = currentRaw.replace(/^WIFI:/i,'').split(';').reduce((acc,p)=>{const i=p.indexOf(':');if(i>0)acc[p.slice(0,i).toUpperCase()]=p.slice(i+1);return acc;}, {});
      navigator.clipboard.writeText(m.P || '').then(()=>{ a.textContent = '✓ Password Copied'; });
    }
  });

  rescanBtn.addEventListener('click', () => {
    hideResult();
    fileInput.value = '';
  });

  function showError(msg){ errorBox.textContent = msg; errorBox.classList.remove('hidden'); }
  function hideError(){ errorBox.classList.add('hidden'); }
  function hideResult(){ resultBox.classList.add('hidden'); }

  // Smooth scroll
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const id = a.getAttribute('href');
      if (id.length > 1) {
        const el = document.querySelector(id);
        if (el) { e.preventDefault(); el.scrollIntoView({ behavior:'smooth' }); }
      }
    });
  });
})();
