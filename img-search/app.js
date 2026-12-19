/* ZHH Image & Wallpaper Search Engine
 * Powered by Pixabay free API
 * Built by Zeeshan Haider (Z-H-H)
 */
(function(){
  'use strict';

  // ===== PIXABAY API KEY =====
  // Get your FREE key in 30 seconds: https://pixabay.com/api/docs/
  // Just sign up (free) and paste the key below — no credit card required.
  const API_KEY = '55561228-50f2a751b3378415ac16bf23a';
  const IMG_URL = 'https://pixabay.com/api/';
  const VID_URL = 'https://pixabay.com/api/videos/';

  const grid = document.getElementById('grid');
  const status = document.getElementById('status');
  const form = document.getElementById('searchForm');
  const input = document.getElementById('searchInput');
  const orientationSel = document.getElementById('orientation');
  const sectionTitle = document.getElementById('sectionTitle');
  const loadMoreBtn = document.getElementById('loadMore');
  const tabs = document.getElementById('typeTabs');
  const navLinks = document.querySelectorAll('.nav-link');
  const chips = document.getElementById('chips');
  const modal = document.getElementById('modal');
  const modalMedia = document.getElementById('modalMedia');
  const modalTitle = document.getElementById('modalTitle');
  const modalMeta = document.getElementById('modalMeta');
  const downloads = document.getElementById('downloads');

  document.getElementById('yr').textContent = new Date().getFullYear();

  let state = {
    query: 'trending',
    type: 'image',     // 'image' | 'video'
    orientation: 'all',
    page: 1,
    perPage: 24,
    items: [],
    totalHits: 0,
  };

  function setActiveNav(cat){
    navLinks.forEach(l=>l.classList.toggle('active', l.dataset.cat===cat));
  }

  function buildUrl(){
    const base = state.type==='video' ? VID_URL : IMG_URL;
    const params = new URLSearchParams({
      key: API_KEY,
      q: state.query,
      page: state.page,
      per_page: state.perPage,
      safesearch: 'true',
    });
    if(state.type==='image'){
      params.set('image_type','photo');
      if(state.orientation!=='all') params.set('orientation', state.orientation);
      params.set('order','popular');
    }
    return base+'?'+params.toString();
  }

  function showSkeletons(count){
    grid.innerHTML='';
    for(let i=0;i<count;i++){
      const d=document.createElement('div');
      d.className='skeleton';
      grid.appendChild(d);
    }
  }

  async function fetchAndRender(append=false){
    if(!API_KEY){
      grid.innerHTML='';
      status.innerHTML = `
        <div style="max-width:600px;margin:30px auto;padding:30px;background:var(--surface);border:1px solid var(--border);border-radius:16px;text-align:left">
          <h3 style="margin:0 0 12px;font-family:'Space Grotesk'">🔑 Add your free Pixabay API key</h3>
          <p style="margin:0 0 14px;color:var(--muted)">This site fetches images & live wallpapers from Pixabay. To activate it:</p>
          <ol style="color:var(--muted);line-height:1.8;padding-left:20px;margin:0 0 14px">
            <li>Visit <a style="color:#06b6d4" href="https://pixabay.com/api/docs/" target="_blank" rel="noopener">pixabay.com/api/docs/</a> and sign up (free, instant).</li>
            <li>Copy your API key from the docs page.</li>
            <li>Open <code style="background:var(--surface-2);padding:2px 6px;border-radius:4px">app.js</code> and replace <code style="background:var(--surface-2);padding:2px 6px;border-radius:4px">55561228-50f2a751b3378415ac16bf23a</code>.</li>
            <li>Save and reload — done!</li>
          </ol>
          <p style="margin:0;color:var(--muted);font-size:.85rem">No credit card. 5,000 requests/hour free.</p>
        </div>`;
      loadMoreBtn.hidden=true;
      return;
    }
    if(!append){
      state.page=1;
      showSkeletons(12);
      status.textContent='Searching premium visuals…';
    } else {
      status.textContent='Loading more…';
      loadMoreBtn.disabled=true;
    }
    try{
      const res = await fetch(buildUrl());
      if(!res.ok){
        const txt = await res.text();
        throw new Error(txt || ('API error '+res.status));
      }
      const data = await res.json();
      state.totalHits = data.totalHits || 0;
      const hits = data.hits || [];
      if(!append){
        state.items = hits;
      } else {
        state.items = state.items.concat(hits);
      }
      render();
      status.textContent = state.items.length
        ? `Showing ${state.items.length} of ${state.totalHits.toLocaleString()} results for "${state.query}"`
        : `No results found for "${state.query}". Try another keyword.`;
      loadMoreBtn.hidden = state.items.length >= state.totalHits;
      loadMoreBtn.disabled=false;
    } catch(err){
      console.error(err);
      status.textContent = '⚠ Failed to load. Check your connection and try again.';
      grid.innerHTML='';
    }
  }

  function variantClass(i){
    // pseudo masonry
    const m = i%7;
    if(m===2||m===5) return 'tall';
    if(m===3) return 'wide';
    return '';
  }

  function render(){
    grid.innerHTML='';
    state.items.forEach((item,i)=>{
      const card = document.createElement('div');
      card.className = 'card '+variantClass(i);
      card.dataset.idx = i;

      if(state.type==='video'){
        const v = document.createElement('video');
        v.src = item.videos.tiny.url;
        v.muted=true; v.loop=true; v.playsInline=true; v.preload='metadata';
        v.poster = `https://i.vimeocdn.com/video/${item.picture_id}_295x166.jpg`;
        card.appendChild(v);
        card.addEventListener('mouseenter',()=>v.play().catch(()=>{}));
        card.addEventListener('mouseleave',()=>{v.pause();v.currentTime=0;});
        const t=document.createElement('span');t.className='tag-live';t.textContent='LIVE';
        card.appendChild(t);
      } else {
        const img = document.createElement('img');
        img.src = item.webformatURL;
        img.alt = item.tags || 'wallpaper';
        img.loading='lazy';
        card.appendChild(img);
      }

      const ov = document.createElement('div');
      ov.className='card-overlay';
      ov.innerHTML = `<div class="card-meta">
        <span>by ${item.user||'unknown'}</span>
        <span>${state.type==='video' ? '▶ Live' : '↓ HD'}</span>
      </div>`;
      card.appendChild(ov);

      card.addEventListener('click',()=>openModal(i));
      grid.appendChild(card);
    });
  }

  function openModal(idx){
    const item = state.items[idx];
    if(!item) return;
    modal.hidden=false;
    document.body.style.overflow='hidden';
    modalMedia.innerHTML='';
    downloads.innerHTML='';

    if(state.type==='video'){
      const v=document.createElement('video');
      v.src=item.videos.medium.url;
      v.controls=true; v.autoplay=true; v.loop=true;
      modalMedia.appendChild(v);
      modalTitle.textContent = (item.tags||'Live Wallpaper');
      modalMeta.textContent = `By ${item.user} · ${item.duration}s · ${item.views.toLocaleString()} views`;

      const variants = [
        {label:'Tiny',data:item.videos.tiny},
        {label:'Small',data:item.videos.small},
        {label:'Medium',data:item.videos.medium},
        {label:'Large (HD)',data:item.videos.large},
      ];
      variants.forEach((v,i)=>{
        if(!v.data || !v.data.url) return;
        const a=document.createElement('a');
        a.className='dl-btn'+(i===variants.length-1?' primary':'');
        a.href=v.data.url; a.target='_blank'; a.rel='noopener';
        a.setAttribute('download','');
        a.innerHTML=`<span>⬇ Download ${v.label}</span><span class="res">${v.data.width}×${v.data.height}</span>`;
        downloads.appendChild(a);
      });
    } else {
      const img=document.createElement('img');
      img.src=item.largeImageURL || item.webformatURL;
      img.alt=item.tags;
      modalMedia.appendChild(img);
      modalTitle.textContent = item.tags;
      modalMeta.textContent = `By ${item.user} · ${item.imageWidth}×${item.imageHeight} · ${item.views.toLocaleString()} views`;

      const variants = [
        {label:'Mobile (Preview)', url:item.previewURL, w:item.previewWidth, h:item.previewHeight},
        {label:'Tablet HD', url:item.webformatURL, w:item.webformatWidth, h:item.webformatHeight},
        {label:'Desktop Full HD', url:item.largeImageURL, w:1920, h:Math.round(1920*item.imageHeight/item.imageWidth)},
        {label:'Original 4K+', url:item.largeImageURL, w:item.imageWidth, h:item.imageHeight, primary:true},
      ];
      variants.forEach(v=>{
        if(!v.url) return;
        const a=document.createElement('a');
        a.className='dl-btn'+(v.primary?' primary':'');
        a.href=v.url; a.target='_blank'; a.rel='noopener';
        a.setAttribute('download','');
        a.innerHTML=`<span>⬇ Download ${v.label}</span><span class="res">${v.w}×${v.h}</span>`;
        downloads.appendChild(a);
      });
    }
  }

  function closeModal(){
    modal.hidden=true;
    modalMedia.innerHTML='';
    document.body.style.overflow='';
  }
  modal.addEventListener('click',e=>{ if(e.target.dataset.close!==undefined) closeModal(); });
  document.addEventListener('keydown',e=>{ if(e.key==='Escape') closeModal(); });

  // Form
  form.addEventListener('submit',e=>{
    e.preventDefault();
    const q = input.value.trim();
    if(!q) return;
    state.query=q;
    state.orientation=orientationSel.value;
    sectionTitle.textContent = `Results for "${q}"`;
    setActiveNav('all');
    fetchAndRender();
  });

  // Chips
  chips.addEventListener('click',e=>{
    const b=e.target.closest('.chip'); if(!b) return;
    state.query=b.dataset.q;
    input.value=b.dataset.q==='trending'?'':b.dataset.q;
    sectionTitle.textContent = b.dataset.q==='trending' ? '🔥 Trending Wallpapers' : `Results for "${b.dataset.q}"`;
    fetchAndRender();
  });

  // Tabs (image/video)
  tabs.addEventListener('click',e=>{
    const t=e.target.closest('.tab'); if(!t) return;
    [...tabs.children].forEach(x=>x.classList.remove('active'));
    t.classList.add('active');
    state.type=t.dataset.type;
    fetchAndRender();
  });

  // Nav categories
  navLinks.forEach(l=>{
    l.addEventListener('click',e=>{
      const cat=l.dataset.cat;
      if(!cat) return;
      e.preventDefault();
      setActiveNav(cat);
      if(cat==='trending'){state.query='trending';state.type='image';sectionTitle.textContent='🔥 Trending Wallpapers';}
      else if(cat==='wallpapers'){state.query='wallpaper 4k';state.type='image';sectionTitle.textContent='Premium Wallpapers';}
      else if(cat==='live'){state.query='nature';state.type='video';sectionTitle.textContent='🎬 Live Video Wallpapers';}
      else if(cat==='all'){state.query='popular';state.type='image';sectionTitle.textContent='Popular Picks';}
      // sync tabs UI
      [...tabs.children].forEach(x=>x.classList.toggle('active', x.dataset.type===state.type));
      fetchAndRender();
    });
  });

  // Load more
  loadMoreBtn.addEventListener('click',()=>{
    state.page++;
    fetchAndRender(true);
  });

  // Initial load
  fetchAndRender();
})();
