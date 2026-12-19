(function(){
  "use strict";

  // List of public Piped API backends. Tried in order.
  const PIPED_BACKENDS = [
    "https://pipedapi.kavin.rocks",
    "https://api.piped.private.coffee",
    "https://pipedapi.adminforge.de",
    "https://pipedapi.leptons.xyz",
    "https://pipedapi.r4fo.com",
    "https://pipedapi.drgns.space",
    "https://pipedapi.ducks.party",
    "https://pipedapi.reallyaweso.me",
  ];

  // Public Invidious instances as a fallback (different API shape)
  const INVIDIOUS_BACKENDS = [
    "https://invidious.nerdvpn.de",
    "https://inv.nadeko.net",
    "https://yewtu.be",
    "https://invidious.privacyredirect.com",
  ];

  const $ = (id) => document.getElementById(id);
  const btn = $("fetchButton");
  const input = $("videoUrlInput");
  const status = $("status");
  const result = $("result");

  $("year").textContent = new Date().getFullYear();

  function setStatus(msg, type){
    status.textContent = msg || "";
    status.className = "status" + (type ? " " + type : "");
  }
  function setLoading(on){
    btn.classList.toggle("loading", on);
    btn.disabled = on;
  }

  function extractVideoId(url){
    if(!url) return null;
    url = url.trim();
    // direct 11-char id
    if(/^[a-zA-Z0-9_-]{11}$/.test(url)) return url;
    const patterns = [
      /youtube\.com\/watch\?v=([a-zA-Z0-9_-]{11})/,
      /youtu\.be\/([a-zA-Z0-9_-]{11})/,
      /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
      /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
      /youtube\.com\/v\/([a-zA-Z0-9_-]{11})/,
    ];
    for(const p of patterns){
      const m = url.match(p);
      if(m) return m[1];
    }
    return null;
  }

  async function fetchWithTimeout(url, ms){
    const ctrl = new AbortController();
    const t = setTimeout(()=>ctrl.abort(), ms||9000);
    try{
      const res = await fetch(url, { signal: ctrl.signal, headers: { "Accept":"application/json" }});
      return res;
    } finally { clearTimeout(t); }
  }

  async function tryPiped(videoId){
    for(const base of PIPED_BACKENDS){
      try{
        setStatus("Trying "+new URL(base).hostname+"…","info");
        const res = await fetchWithTimeout(base+"/streams/"+videoId, 9000);
        if(!res.ok) continue;
        const data = await res.json();
        if(!data || data.error) continue;
        return { source:"piped", base, data };
      }catch(e){ /* try next */ }
    }
    return null;
  }

  async function tryInvidious(videoId){
    for(const base of INVIDIOUS_BACKENDS){
      try{
        setStatus("Trying "+new URL(base).hostname+"…","info");
        const res = await fetchWithTimeout(base+"/api/v1/videos/"+videoId, 9000);
        if(!res.ok) continue;
        const data = await res.json();
        if(!data || data.error) continue;
        return { source:"invidious", base, data };
      }catch(e){ /* try next */ }
    }
    return null;
  }

  function formatDuration(sec){
    if(!sec && sec!==0) return "";
    sec = Math.round(sec);
    const h = Math.floor(sec/3600);
    const m = Math.floor((sec%3600)/60);
    const s = sec%60;
    return h>0 ? `${h}:${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}` : `${m}:${String(s).padStart(2,"0")}`;
  }

  function bestThumbnail(videoId){
    // YouTube's CDN — always available
    return `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`;
  }

  function renderPiped(videoId, data){
    $("thumbImg").src = bestThumbnail(videoId);
    $("thumbImg").onerror = function(){ this.src = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`; };
    $("videoTitle").textContent = data.title || "Untitled";
    $("videoAuthor").textContent = data.uploader ? "👤 "+data.uploader : "";
    $("videoDuration").textContent = data.duration ? "⏱ "+formatDuration(data.duration) : "";
    $("videoDescription").value = (data.description||"").replace(/<br\s*\/?>/gi,"\n").replace(/<[^>]+>/g,"");

    const list = $("downloadList");
    list.innerHTML = "";
    const combined = [];
    // videoStreams with videoOnly=false are muxed
    (data.videoStreams||[]).forEach(v=>{
      if(v.videoOnly===false && v.url){
        combined.push({q:v.quality||v.resolution||"video", t:"MP4 (video+audio)", url:v.url});
      }
    });
    (data.videoStreams||[]).forEach(v=>{
      if(v.videoOnly===true && v.url){
        combined.push({q:(v.quality||v.resolution||"video")+" (video only)", t:"MP4 no audio — merge with audio below", url:v.url});
      }
    });
    (data.audioStreams||[]).forEach(a=>{
      if(a.url){
        combined.push({q:(a.quality||a.bitrate||"audio")+" audio", t:a.format||"M4A/audio", url:a.url});
      }
    });
    if(combined.length===0){
      list.innerHTML = `<div class="dl-item"><span class="q">No direct streams available</span><span class="t">Try thumbnail/description only</span></div>`;
    } else {
      combined.slice(0,12).forEach(item=>{
        const div = document.createElement("div");
        div.className = "dl-item";
        div.innerHTML = `<div><div class="q">${item.q}</div><div class="t">${item.t}</div></div>`;
        const a = document.createElement("a");
        a.href = item.url; a.target="_blank"; a.rel="noopener"; a.textContent="Download";
        a.setAttribute("download","");
        div.appendChild(a);
        list.appendChild(div);
      });
    }
  }

  function renderInvidious(videoId, data){
    $("thumbImg").src = bestThumbnail(videoId);
    $("thumbImg").onerror = function(){ this.src = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`; };
    $("videoTitle").textContent = data.title || "Untitled";
    $("videoAuthor").textContent = data.author ? "👤 "+data.author : "";
    $("videoDuration").textContent = data.lengthSeconds ? "⏱ "+formatDuration(data.lengthSeconds) : "";
    $("videoDescription").value = data.description || "";

    const list = $("downloadList");
    list.innerHTML = "";
    const items = [];
    (data.formatStreams||[]).forEach(f=>{
      if(f.url) items.push({q:f.qualityLabel||f.quality||"video", t:(f.container||"mp4")+" (video+audio)", url:f.url});
    });
    (data.adaptiveFormats||[]).forEach(f=>{
      if(f.url) items.push({q:(f.qualityLabel||f.quality||f.type||"media"), t:f.container||"adaptive", url:f.url});
    });
    if(items.length===0){
      list.innerHTML = `<div class="dl-item"><span class="q">No direct streams available</span><span class="t">Thumbnail & description still work</span></div>`;
    } else {
      items.slice(0,12).forEach(item=>{
        const div = document.createElement("div");
        div.className="dl-item";
        div.innerHTML = `<div><div class="q">${item.q}</div><div class="t">${item.t}</div></div>`;
        const a = document.createElement("a");
        a.href = item.url; a.target="_blank"; a.rel="noopener"; a.textContent="Download";
        a.setAttribute("download","");
        div.appendChild(a);
        list.appendChild(div);
      });
    }
  }

  // Thumbnail-only fallback if all APIs are down
  function renderThumbnailOnly(videoId){
    $("thumbImg").src = bestThumbnail(videoId);
    $("thumbImg").onerror = function(){ this.src = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`; };
    $("videoTitle").textContent = "Video "+videoId;
    $("videoAuthor").textContent = "";
    $("videoDuration").textContent = "";
    $("videoDescription").value = "Description could not be loaded — all API backends are currently unreachable. The thumbnail download still works.";
    $("downloadList").innerHTML = `<div class="dl-item"><span class="q">Video download unavailable</span><span class="t">API backends offline — try again later</span></div>`;
  }

  async function handleFetch(){
    const url = input.value;
    const vid = extractVideoId(url);
    if(!vid){
      setStatus("❌ Please paste a valid YouTube URL.","error");
      return;
    }
    setLoading(true);
    result.classList.add("hidden");
    setStatus("⏳ Fetching video info…","info");

    try{
      let res = await tryPiped(vid);
      if(!res){
        setStatus("Piped unavailable, trying Invidious…","info");
        res = await tryInvidious(vid);
      }

      if(res && res.source==="piped"){
        renderPiped(vid, res.data);
        setStatus("✅ Loaded via "+new URL(res.base).hostname,"success");
      } else if(res && res.source==="invidious"){
        renderInvidious(vid, res.data);
        setStatus("✅ Loaded via "+new URL(res.base).hostname,"success");
      } else {
        renderThumbnailOnly(vid);
        setStatus("⚠ All API backends are offline. Only thumbnail is available right now.","error");
      }
      result.classList.remove("hidden");
    } catch(err){
      console.error(err);
      renderThumbnailOnly(vid);
      result.classList.remove("hidden");
      setStatus("⚠ Unexpected error — showing thumbnail only.","error");
    } finally {
      setLoading(false);
    }
  }

  btn.addEventListener("click", handleFetch);
  input.addEventListener("keydown", e=>{ if(e.key==="Enter") handleFetch(); });

  // Copy description
  $("copyDescBtn").addEventListener("click", async ()=>{
    const txt = $("videoDescription").value;
    try{
      await navigator.clipboard.writeText(txt);
      setStatus("✅ Description copied!","success");
    }catch{
      $("videoDescription").select();
      document.execCommand("copy");
      setStatus("✅ Description copied!","success");
    }
  });

  // Download thumbnail
  $("downloadThumbBtn").addEventListener("click", async ()=>{
    const src = $("thumbImg").src;
    if(!src) return;
    try{
      const r = await fetch(src);
      const blob = await r.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = "thumbnail.jpg";
      document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(url);
      setStatus("✅ Thumbnail downloaded!","success");
    }catch{
      window.open(src,"_blank");
    }
  });
})();
