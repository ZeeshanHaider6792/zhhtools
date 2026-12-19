/* ZHH URL Locker — client-side AES-256-GCM encryption
   Author: Zeeshan Haider
   No server, no storage. Everything runs in the user's browser.
*/

(function () {
  'use strict';

  // ---------- Crypto helpers ----------
  const enc = new TextEncoder();
  const dec = new TextDecoder();
  const PBKDF2_ITERS = 250000;

  function bufToB64Url(buf) {
    let bin = '';
    const bytes = new Uint8Array(buf);
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function b64UrlToBuf(b64) {
    b64 = b64.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes.buffer;
  }

  async function deriveKey(password, salt) {
    const baseKey = await crypto.subtle.importKey(
      'raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']
    );
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt, iterations: PBKDF2_ITERS, hash: 'SHA-256' },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  async function encryptUrl(url, password, hint, expirySeconds) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveKey(password, salt);
    const ciphertext = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      enc.encode(url)
    );
    // Payload: { v, s, i, c, h?, e? }  e = expiry timestamp (seconds since epoch)
    const payload = {
      v: 1,
      s: bufToB64Url(salt),
      i: bufToB64Url(iv),
      c: bufToB64Url(ciphertext),
    };
    if (hint && hint.trim()) payload.h = hint.trim().slice(0, 200);
    if (expirySeconds && Number(expirySeconds) > 0) {
      payload.e = Math.floor(Date.now() / 1000) + Number(expirySeconds);
    }
    const json = JSON.stringify(payload);
    return bufToB64Url(enc.encode(json));
  }

  function parsePayload(token) {
    try {
      const json = dec.decode(b64UrlToBuf(token));
      return JSON.parse(json);
    } catch (e) {
      return null;
    }
  }

  async function decryptUrl(token, password) {
    const payload = parsePayload(token);
    if (!payload || payload.v !== 1 || !payload.s || !payload.i || !payload.c) {
      throw new Error('Invalid locked URL format.');
    }
    // Check expiry first
    if (payload.e && Math.floor(Date.now() / 1000) > payload.e) {
      throw new Error('This locked URL has expired and is no longer valid.');
    }
    const salt = new Uint8Array(b64UrlToBuf(payload.s));
    const iv = new Uint8Array(b64UrlToBuf(payload.i));
    const ciphertext = b64UrlToBuf(payload.c);
    const key = await deriveKey(password, salt);
    let plain;
    try {
      plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext);
    } catch (e) {
      throw new Error('Wrong password.');
    }
    return dec.decode(plain);
  }

  function getHintFromToken(token) {
    const p = parsePayload(token);
    return p && p.h ? p.h : null;
  }

  function getExpiryFromToken(token) {
    const p = parsePayload(token);
    return p && p.e ? p.e : null;
  }

  function formatExpiry(seconds) {
    const d = new Date(seconds * 1000);
    const now = Date.now();
    const diff = seconds * 1000 - now;
    if (diff <= 0) return 'Expired';
    const mins = Math.floor(diff / 60000);
    const hours = Math.floor(mins / 60);
    const days = Math.floor(hours / 24);
    let rel;
    if (days >= 1) rel = days + (days === 1 ? ' day' : ' days');
    else if (hours >= 1) rel = hours + (hours === 1 ? ' hour' : ' hours');
    else rel = Math.max(1, mins) + (mins === 1 ? ' minute' : ' minutes');
    return 'Expires in ' + rel + ' (' + d.toLocaleString() + ')';
  }

  // ---------- URL building ----------
  // Builds a shareable link. Uses the current origin so it works on any host
  // (zhh-tools.pages.dev, custom domain, file://, localhost, etc.)
  function buildLockedUrl(token) {
    const origin = (location.origin && location.origin !== 'null')
      ? location.origin
      : 'https://zhh-tools.pages.dev';
    // Use hash so the encrypted payload NEVER hits the server in any case.
    return origin + location.pathname.replace(/\/$/, '') + '/#lock=' + token;
  }

  function parseTokenFromUrl(urlOrHash) {
    try {
      const s = urlOrHash || '';
      const m = s.match(/[#&?]lock=([A-Za-z0-9_-]+)/);
      return m ? m[1] : null;
    } catch { return null; }
  }

  // ---------- UI ----------
  const $ = (id) => document.getElementById(id);
  const tabs = document.querySelectorAll('.tab');
  const lockForm = $('lockForm');
  const unlockForm = $('unlockForm');
  const toast = $('toast');

  function showToast(msg) {
    toast.textContent = msg;
    toast.hidden = false;
    requestAnimationFrame(() => toast.classList.add('show'));
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => { toast.hidden = true; }, 300);
    }, 2200);
  }

  function setMode(mode) {
    tabs.forEach(t => t.classList.toggle('active', t.dataset.mode === mode));
    if (mode === 'lock') {
      lockForm.hidden = false;
      unlockForm.hidden = true;
    } else {
      lockForm.hidden = true;
      unlockForm.hidden = false;
    }
  }
  tabs.forEach(t => t.addEventListener('click', () => setMode(t.dataset.mode)));

  // ---------- Lock flow ----------
  lockForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const url = $('inputUrl').value.trim();
    const pass = $('inputPass').value;
    const hint = $('inputHint').value;
    const expiry = $('inputExpiry').value;

    // Validation
    if (!url) return showToast('Please enter a URL');
    if (pass.length < 4) return showToast('Password must be at least 4 characters');

    let normalized = url;
    if (!/^https?:\/\//i.test(normalized)) normalized = 'https://' + normalized;
    try { new URL(normalized); } catch { return showToast('That URL doesn’t look valid'); }

    try {
      const token = await encryptUrl(normalized, pass, hint, expiry);
      const lockedUrl = buildLockedUrl(token);
      $('lockedUrl').value = lockedUrl;
      $('lockResult').hidden = false;

      // Show expiry meta if set
      const exp = getExpiryFromToken(token);
      const meta = $('expiryMeta');
      if (exp) {
        meta.textContent = formatExpiry(exp);
        meta.hidden = false;
      } else {
        meta.hidden = true;
      }

      $('lockedUrl').focus();
      $('lockedUrl').select();
      // Scroll the result into view
      $('lockResult').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (err) {
      console.error(err);
      showToast('Encryption failed. Try again.');
    }
  });

  $('copyBtn').addEventListener('click', async () => {
    const v = $('lockedUrl').value;
    if (!v) return;
    let ok = false;
    try {
      await navigator.clipboard.writeText(v);
      ok = true;
    } catch {
      try {
        $('lockedUrl').select();
        ok = document.execCommand('copy');
      } catch {}
    }
    const btn = $('copyBtn');
    const txt = $('copyBtnText');
    if (ok) {
      txt.textContent = '✓ Copied to clipboard!';
      btn.classList.add('copied');
      showToast('Locked URL copied — paste anywhere to share');
      setTimeout(() => {
        txt.textContent = 'Copy Locked URL';
        btn.classList.remove('copied');
      }, 2000);
    } else {
      showToast('Could not copy — please copy manually');
    }
  });

  $('testBtn').addEventListener('click', () => {
    const v = $('lockedUrl').value;
    if (v) window.open(v, '_blank', 'noopener');
  });

  $('shareBtn').addEventListener('click', async () => {
    const v = $('lockedUrl').value;
    if (!v) return;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'ZHH Locked URL', text: 'Open with the password:', url: v });
      } catch {}
    } else {
      try { await navigator.clipboard.writeText(v); showToast('Link copied — paste anywhere to share'); }
      catch { showToast('Copy the link manually'); }
    }
  });

  // ---------- Unlock flow ----------
  function tryShowHint(input) {
    const token = parseTokenFromUrl(input);
    const box = $('hintBox');
    const txt = $('hintText');
    if (!token) { box.hidden = true; return; }
    const hint = getHintFromToken(token);
    const exp = getExpiryFromToken(token);
    let parts = [];
    if (hint) parts.push('💡 ' + hint);
    if (exp) {
      const expired = Date.now() / 1000 > exp;
      parts.push(expired ? '⚠️ This link has expired.' : '⏱ ' + formatExpiry(exp));
    }
    if (parts.length) {
      txt.innerHTML = parts.join('<br/>');
      box.hidden = false;
    } else { box.hidden = true; }
  }
  $('lockedInput').addEventListener('input', (e) => {
    $('unlockError').hidden = true;
    tryShowHint(e.target.value);
  });

  unlockForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errBox = $('unlockError');
    errBox.hidden = true;
    const input = $('lockedInput').value.trim();
    const pass = $('unlockPass').value;
    const token = parseTokenFromUrl(input) || input; // allow raw token
    if (!token) {
      errBox.textContent = 'Please paste a locked URL.';
      errBox.hidden = false; return;
    }
    if (!pass) {
      errBox.textContent = 'Please enter the password.';
      errBox.hidden = false; return;
    }
    try {
      const original = await decryptUrl(token, pass);
      // Sanity check: must be http(s)
      if (!/^https?:\/\//i.test(original)) throw new Error('Decrypted content is not a valid URL.');
      showToast('Unlocked! Opening…');
      // Brief delay so the toast renders
      setTimeout(() => { window.location.href = original; }, 500);
    } catch (err) {
      errBox.textContent = err.message || 'Could not unlock this URL.';
      errBox.hidden = false;
    }
  });

  // ---------- Auto-detect locked URL on page load ----------
  (function autoDetect() {
    const token = parseTokenFromUrl(location.hash) || parseTokenFromUrl(location.search);
    if (token) {
      setMode('unlock');
      $('lockedInput').value = location.href;
      tryShowHint(location.href);
      // Scroll to app
      setTimeout(() => {
        document.getElementById('app').scrollIntoView({ behavior: 'smooth', block: 'center' });
        $('unlockPass').focus();
      }, 200);
    }
  })();

  // ---------- Footer year ----------
  $('year').textContent = new Date().getFullYear();
})();
