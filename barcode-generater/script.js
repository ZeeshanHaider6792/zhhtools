/* =========================================================
   Z-H-H Barcode Studio — App Logic (Vanilla JS)
   ========================================================= */
(function(){
  "use strict";

  var $ = function(id){ return document.getElementById(id); };

  // Footer year
  var yearEl = $("year"); if(yearEl) yearEl.textContent = new Date().getFullYear();

  // Scroll reveal — only activate if IntersectionObserver is supported.
  // CSS keeps content visible by default; we add .js-ready before observing
  // so there's never a flash of hidden content if JS fails.
  if("IntersectionObserver" in window){
    document.documentElement.classList.add("js-ready");
    var revealEls = document.querySelectorAll(".reveal");
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(e){
        if(e.isIntersecting){ e.target.classList.add("visible"); io.unobserve(e.target); }
      });
    }, { threshold: 0, rootMargin: "0px 0px 200px 0px" });
    revealEls.forEach(function(el){ io.observe(el); });
    // Safety net 1: reveal anything already in/near viewport on load
    requestAnimationFrame(function(){
      var vh = window.innerHeight;
      revealEls.forEach(function(el){
        var r = el.getBoundingClientRect();
        if(r.top < vh + 200) el.classList.add("visible");
      });
    });
    // Safety net 2: reveal everything after 1.5s no matter what
    setTimeout(function(){
      revealEls.forEach(function(el){ el.classList.add("visible"); });
    }, 1500);
  }

  // Hero barcode
  try {
    JsBarcode("#heroBarcode", "ZHH-PREMIUM-2026", {
      format: "CODE128",
      lineColor: "#0b0f1a",
      background: "#ffffff",
      width: 2.4,
      height: 110,
      displayValue: true,
      font: "JetBrains Mono",
      fontSize: 16,
      margin: 8
    });
  } catch(err){ console.error("Hero barcode error:", err); }

  // Studio elements
  var typeEl = $("type");
  var valueEl = $("value");
  var fgEl = $("fg");
  var bgEl = $("bg");
  var widthEl = $("width");
  var heightEl = $("height");
  var widthVal = $("widthVal");
  var heightVal = $("heightVal");
  var showTextEl = $("showText");
  var transparentEl = $("transparent");
  var statusEl = $("status");
  var hintEl = $("hint");
  var metaType = $("metaType");
  var metaValue = $("metaValue");

  var svgEl = $("barcode");
  var qrEl = $("qrcode");
  var qrInstance = null;

  var TYPE_HINTS = {
    CODE128: "Accepts letters, numbers & symbols (most flexible).",
    CODE128A: "Uppercase letters, numbers & control characters.",
    CODE128B: "Upper/lowercase letters, numbers & symbols.",
    CODE128C: "Numeric only, even number of digits.",
    CODE39: "Uppercase letters A–Z, digits 0–9, and - . $ / + % SPACE.",
    EAN13: "Exactly 12 or 13 digits (13th is auto checksum).",
    EAN8: "Exactly 7 or 8 digits.",
    EAN5: "Exactly 5 digits — supplemental code.",
    EAN2: "Exactly 2 digits — supplemental code.",
    UPC: "Exactly 11 or 12 digits (UPC-A).",
    ITF14: "Exactly 13 or 14 digits.",
    ITF: "Even number of digits only.",
    MSI: "Numeric only.",
    MSI10: "Numeric only with mod 10 checksum.",
    MSI11: "Numeric only with mod 11 checksum.",
    pharmacode: "Number between 3 and 131070.",
    codabar: "Digits, -, $, :, /, ., +. Start/stop with A,B,C,D.",
    QR: "Any text, URL or data. Note: QR uses solid background (transparency limited)."
  };

  function setStatus(msg, kind){
    statusEl.textContent = msg || "";
    statusEl.className = "status" + (kind ? " " + kind : "");
  }

  function updateHint(){
    var t = typeEl.value;
    hintEl.textContent = "Tip: " + (TYPE_HINTS[t] || "");
  }

  function setSliderLabels(){
    widthVal.textContent = widthEl.value;
    heightVal.textContent = heightEl.value;
  }

  function clearSvg(){
    while(svgEl.firstChild) svgEl.removeChild(svgEl.firstChild);
    svgEl.removeAttribute("width");
    svgEl.removeAttribute("height");
  }

  function clearQr(){
    qrEl.innerHTML = "";
    qrInstance = null;
  }

  function generate(){
    var type = typeEl.value;
    var value = (valueEl.value || "").trim();
    var fg = fgEl.value || "#000000";
    var bg = transparentEl.checked ? "rgba(0,0,0,0)" : (bgEl.value || "#ffffff");
    var width = parseInt(widthEl.value, 10) || 2;
    var height = parseInt(heightEl.value, 10) || 100;
    var showText = !!showTextEl.checked;

    if(!value){
      setStatus("Please enter a value to generate.", "error");
      return;
    }

    metaType.textContent = type;
    metaValue.textContent = value.length > 40 ? value.slice(0,40)+"…" : value;

    if(type === "QR"){
      svgEl.style.display = "none";
      qrEl.style.display = "block";
      try {
        clearQr();
        var size = Math.max(180, height * 2.2);
        qrInstance = new QRCode(qrEl, {
          text: value,
          width: size,
          height: size,
          colorDark: fg,
          colorLight: bgEl.value || "#ffffff",
          correctLevel: QRCode.CorrectLevel.H
        });
        setStatus("✓ QR code generated successfully", "success");
      } catch(err){
        setStatus("✗ QR error: " + (err.message||err), "error");
      }
      return;
    }

    // Linear barcode
    qrEl.style.display = "none";
    svgEl.style.display = "block";
    clearSvg();

    try {
      JsBarcode(svgEl, value, {
        format: type,
        lineColor: fg,
        background: bg,
        width: width,
        height: height,
        displayValue: showText,
        font: "JetBrains Mono",
        fontSize: 16,
        margin: 10
      });
      setStatus("✓ Barcode generated successfully", "success");
    } catch(err){
      setStatus("✗ " + (err.message || "Invalid value for this barcode type."), "error");
    }
  }

  // ---------- Downloads ----------
  function downloadPNG(){
    if(typeEl.value === "QR"){
      var canvas = qrEl.querySelector("canvas");
      var img = qrEl.querySelector("img");
      var dataUrl = null;
      if(canvas) dataUrl = canvas.toDataURL("image/png");
      else if(img && img.src) dataUrl = img.src;
      if(!dataUrl){ setStatus("Generate a QR first.", "error"); return; }
      triggerDownload(dataUrl, "zhh-qrcode.png");
      return;
    }
    if(!svgEl.innerHTML){ setStatus("Generate a barcode first.", "error"); return; }
    var serializer = new XMLSerializer();
    var svgString = serializer.serializeToString(svgEl);
    var svgBlob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
    var url = URL.createObjectURL(svgBlob);
    var img2 = new Image();
    img2.onload = function(){
      var w = parseInt(svgEl.getAttribute("width"),10) || img2.width || 600;
      var h = parseInt(svgEl.getAttribute("height"),10) || img2.height || 200;
      var canvas2 = document.createElement("canvas");
      var scale = 2;
      canvas2.width = w * scale; canvas2.height = h * scale;
      var ctx = canvas2.getContext("2d");
      if(!transparentEl.checked){
        ctx.fillStyle = bgEl.value || "#ffffff";
        ctx.fillRect(0,0,canvas2.width,canvas2.height);
      }
      ctx.drawImage(img2, 0, 0, canvas2.width, canvas2.height);
      URL.revokeObjectURL(url);
      triggerDownload(canvas2.toDataURL("image/png"), "zhh-barcode.png");
    };
    img2.onerror = function(){ setStatus("Could not export PNG.", "error"); };
    img2.src = url;
  }

  function downloadSVG(){
    if(typeEl.value === "QR"){
      // Convert QR canvas to inline SVG (image-based)
      var canvas = qrEl.querySelector("canvas");
      if(!canvas){ setStatus("Generate a QR first.", "error"); return; }
      var dataUrl = canvas.toDataURL("image/png");
      var w = canvas.width, h = canvas.height;
      var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'
              + '<image href="'+dataUrl+'" width="'+w+'" height="'+h+'"/></svg>';
      var blob = new Blob([svg], { type:"image/svg+xml" });
      triggerDownload(URL.createObjectURL(blob), "zhh-qrcode.svg");
      return;
    }
    if(!svgEl.innerHTML){ setStatus("Generate a barcode first.", "error"); return; }
    var serializer = new XMLSerializer();
    var svgString = serializer.serializeToString(svgEl);
    var blob2 = new Blob([svgString], { type: "image/svg+xml" });
    triggerDownload(URL.createObjectURL(blob2), "zhh-barcode.svg");
  }

  function triggerDownload(href, filename){
    var a = document.createElement("a");
    a.href = href; a.download = filename;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setStatus("✓ Downloaded " + filename, "success");
  }

  function copyValue(){
    var v = valueEl.value || "";
    if(!v){ setStatus("Nothing to copy.", "error"); return; }
    if(navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(v).then(function(){
        setStatus("✓ Value copied to clipboard", "success");
      }).catch(function(){ fallbackCopy(v); });
    } else { fallbackCopy(v); }
  }
  function fallbackCopy(text){
    var ta = document.createElement("textarea");
    ta.value = text; document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); setStatus("✓ Copied", "success"); }
    catch(e){ setStatus("Copy failed.", "error"); }
    document.body.removeChild(ta);
  }

  // Wire events
  [typeEl, valueEl, fgEl, bgEl, widthEl, heightEl, showTextEl, transparentEl].forEach(function(el){
    el.addEventListener("input", function(){ setSliderLabels(); generate(); });
    el.addEventListener("change", function(){ setSliderLabels(); generate(); });
  });
  typeEl.addEventListener("change", updateHint);

  $("generateBtn").addEventListener("click", generate);
  $("downloadPng").addEventListener("click", downloadPNG);
  $("downloadSvg").addEventListener("click", downloadSVG);
  $("printBtn").addEventListener("click", function(){ window.print(); });
  $("copyBtn").addEventListener("click", copyValue);

  // Init
  updateHint();
  setSliderLabels();
  generate();
})();
