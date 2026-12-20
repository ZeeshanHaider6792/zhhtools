/* ZHH HTML Encrypter — by Zeeshan Haider (Z-H-H) */

(function(){
  'use strict';

  const HEADER_LINE = "Don't get too big for your boots my son...This is encrypted by ZHH....";
  const DOWNLOAD_NAME = "html-encrypted-by-zhh.html";

  // ---------- DOM ----------
  const $ = (id) => document.getElementById(id);
  const tabs = document.querySelectorAll('.tab');
  const panelPaste = $('panel-paste');
  const panelUpload = $('panel-upload');
  const htmlInput = $('htmlInput');
  const fileInput = $('fileInput');
  const dropzone = $('dropzone');
  const fileName = $('fileName');
  const passwordWrap = $('passwordWrap');
  const passwordInput = $('password');
  const encryptBtn = $('encryptBtn');
  const clearBtn = $('clearBtn');
  const outputCard = $('outputCard');
  const output = $('output');
  const copyBtn = $('copyBtn');
  const downloadBtn = $('downloadBtn');
  const statusLine = $('statusLine');
  const toast = $('toast');

  let activeTab = 'paste';
  let uploadedHTML = '';

  // ---------- UI helpers ----------
  function showToast(msg, type){
    toast.textContent = msg;
    toast.className = 'toast show ' + (type || '');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => { toast.className = 'toast'; }, 2500);
  }

  tabs.forEach(t => t.addEventListener('click', () => {
    tabs.forEach(x => x.classList.remove('active'));
    t.classList.add('active');
    activeTab = t.dataset.tab;
    if (activeTab === 'paste'){
      panelPaste.classList.remove('hidden');
      panelUpload.classList.add('hidden');
    } else {
      panelUpload.classList.remove('hidden');
      panelPaste.classList.add('hidden');
    }
  }));

  document.querySelectorAll('input[name="mode"]').forEach(r => {
    r.addEventListener('change', (e) => {
      passwordWrap.style.display = e.target.value === 'password' ? 'block' : 'none';
    });
  });

  // ---------- File upload ----------
  dropzone.addEventListener('click', () => fileInput.click());
  ['dragenter','dragover'].forEach(ev => dropzone.addEventListener(ev, (e) => {
    e.preventDefault(); dropzone.classList.add('drag');
  }));
  ['dragleave','drop'].forEach(ev => dropzone.addEventListener(ev, (e) => {
    e.preventDefault(); dropzone.classList.remove('drag');
  }));
  dropzone.addEventListener('drop', (e) => {
    const f = e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) handleFile(f);
  });
  fileInput.addEventListener('change', (e) => {
    const f = e.target.files && e.target.files[0];
    if (f) handleFile(f);
  });

  function handleFile(f){
    if (!/\.(html?|txt)$/i.test(f.name) && f.type && !/html|text/.test(f.type)){
      showToast('Please select a valid HTML file', 'error'); return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      uploadedHTML = String(reader.result || '');
      fileName.textContent = f.name + ' — loaded ✓';
      showToast('File loaded successfully', 'success');
    };
    reader.onerror = () => showToast('Failed to read file', 'error');
    reader.readAsText(f);
  }

  // ---------- Encryption core ----------
  // Convert string -> UTF-8 byte array safely (handles unicode)
  function strToBytes(str){
    return new TextEncoder().encode(str);
  }
  function bytesToB64(bytes){
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  // Multi-layer encode: shift each byte by key, then base64, then hex
  function encryptPayload(html, key){
    const bytes = strToBytes(html);
    const shifted = new Uint8Array(bytes.length);
    for (let i = 0; i < bytes.length; i++){
      shifted[i] = (bytes[i] + (key + (i % 7))) & 0xff;
    }
    const b64 = bytesToB64(shifted);
    // hex-encode the b64 string for an extra opaque layer
    let hex = '';
    for (let i = 0; i < b64.length; i++){
      hex += b64.charCodeAt(i).toString(16).padStart(2, '0');
    }
    return hex;
  }

  // Build a self-decoding HTML document
  function buildEncryptedDocument(html, password){
    const usePassword = !!(password && password.length > 0);
    // Numeric key: strict mode uses fixed key 73; password mode derives from password
    let key = 73;
    if (usePassword){
      key = 0;
      for (let i = 0; i < password.length; i++){
        key = (key * 31 + password.charCodeAt(i)) & 0xff;
      }
      if (key === 0) key = 17;
    }
    const payload = encryptPayload(html, key);

    // Decoder script — runs in the browser to reconstruct & write the page
    const decoder = `
(function(){
  var P="${payload}";
  var USE_PWD=${usePassword ? 'true' : 'false'};
  var FIXED_KEY=${usePassword ? '0' : key};
  function deriveKey(pwd){
    var k=0;
    for (var i=0;i<pwd.length;i++){ k=(k*31+pwd.charCodeAt(i))&0xff; }
    if (k===0) k=17;
    return k;
  }
  function decode(key){
    // hex -> b64 string
    var b64="";
    for (var i=0;i<P.length;i+=2){ b64+=String.fromCharCode(parseInt(P.substr(i,2),16)); }
    // b64 -> bytes
    var bin=atob(b64);
    var bytes=new Uint8Array(bin.length);
    for (var j=0;j<bin.length;j++){ bytes[j]=bin.charCodeAt(j); }
    // unshift
    var out=new Uint8Array(bytes.length);
    for (var k=0;k<bytes.length;k++){ out[k]=(bytes[k]-(key+(k%7))+512)&0xff; }
    try { return new TextDecoder('utf-8',{fatal:false}).decode(out); }
    catch(e){ var s=""; for (var m=0;m<out.length;m++) s+=String.fromCharCode(out[m]); return s; }
  }
  function render(html){
    document.open();
    document.write(html);
    document.close();
  }
  function start(){
    if (USE_PWD){
      var pwd=prompt("This page is password protected. Enter password:");
      if (pwd===null){ document.body.innerHTML="<p style='font-family:sans-serif;padding:40px'>Access cancelled.</p>"; return; }
      var html=decode(deriveKey(pwd));
      if (html.indexOf("<")===-1 && html.indexOf(">")===-1){
        document.body.innerHTML="<p style='font-family:sans-serif;padding:40px;color:#b00'>Wrong password.</p>";
        return;
      }
      render(html);
    } else {
      render(decode(FIXED_KEY));
    }
  }
  if (document.readyState==="loading"){ document.addEventListener("DOMContentLoaded",start); }
  else { start(); }
})();`;

    const doc =
`<!-- ${HEADER_LINE} -->
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<meta name="generator" content="ZHH HTML Encrypter — by Zeeshan Haider (Z-H-H)" />
<title>Encrypted by ZHH</title>
<style>body{margin:0;background:#0b0e17;color:#e7ecff;font-family:system-ui,sans-serif}</style>
</head>
<body>
<noscript><p style="padding:40px;font-family:sans-serif">JavaScript is required to view this page.</p></noscript>
<script>${decoder}<\/script>
</body>
</html>`;
    return doc;
  }

  // ---------- Actions ----------
  encryptBtn.addEventListener('click', () => {
    let src = '';
    if (activeTab === 'paste') src = htmlInput.value;
    else src = uploadedHTML;

    if (!src || !src.trim()){
      showToast('Please paste HTML code or upload a file first', 'error');
      return;
    }

    const mode = document.querySelector('input[name="mode"]:checked').value;
    const pwd = mode === 'password' ? (passwordInput.value || '') : '';
    if (mode === 'password' && !pwd){
      showToast('Please enter a password or switch to Strict mode', 'error');
      return;
    }

    try {
      const encrypted = buildEncryptedDocument(src, pwd);
      output.value = encrypted;
      outputCard.classList.remove('hidden');
      const sizeKB = (new Blob([encrypted]).size / 1024).toFixed(2);
      statusLine.textContent = `✅ Encrypted successfully — ${sizeKB} KB · Mode: ${mode === 'password' ? 'Password protected' : 'Strict'}`;
      outputCard.scrollIntoView({behavior:'smooth', block:'start'});
      showToast('Encrypted successfully!', 'success');
    } catch (err){
      console.error(err);
      showToast('Encryption failed: ' + err.message, 'error');
    }
  });

  clearBtn.addEventListener('click', () => {
    htmlInput.value = '';
    uploadedHTML = '';
    fileInput.value = '';
    fileName.textContent = 'No file selected';
    passwordInput.value = '';
    output.value = '';
    outputCard.classList.add('hidden');
    showToast('Cleared');
  });

  copyBtn.addEventListener('click', async () => {
    if (!output.value) return;
    try {
      await navigator.clipboard.writeText(output.value);
      showToast('Copied to clipboard!', 'success');
    } catch {
      output.select();
      document.execCommand('copy');
      showToast('Copied!', 'success');
    }
  });

  downloadBtn.addEventListener('click', () => {
    if (!output.value){ showToast('Nothing to download', 'error'); return; }
    const blob = new Blob([output.value], {type:'text/html'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = DOWNLOAD_NAME;
    document.body.appendChild(a); a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Downloaded ' + DOWNLOAD_NAME, 'success');
  });
})();
