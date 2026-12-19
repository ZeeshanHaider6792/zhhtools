/* ============ ZHH CV Maker - Vanilla JS App ============ */
(() => {
'use strict';

const $ = (s, p=document) => p.querySelector(s);
const $$ = (s, p=document) => [...p.querySelectorAll(s)];
const uid = () => Math.random().toString(36).slice(2, 9);

/* ---------- TEMPLATES ---------- */
const TEMPLATES = [
  { id:'executive',     name:'Executive CEO',         tag:'Executive', desc:'Classic, authoritative, board-ready.' },
  { id:'corporate',     name:'Premium Corporate',     tag:'Corporate', desc:'Two-column sidebar with strong identity.' },
  { id:'ats',           name:'Modern ATS',            tag:'ATS',       desc:'Clean, parser-friendly, single column.' },
  { id:'google',        name:'Google Style',          tag:'Tech',      desc:'Minimal, centered, accent links.' },
  { id:'microsoft',     name:'Microsoft Style',       tag:'Pro',       desc:'Sidebar + accent rail, professional.' },
  { id:'engineer',      name:'Software Engineer',     tag:'Dev',       desc:'Mono-accented, technical layout.' },
  { id:'creative',      name:'Creative Designer',     tag:'Creative',  desc:'Gradient header, expressive typography.' },
  { id:'luxury',        name:'Luxury Professional',   tag:'Luxury',    desc:'Elegant serif with refined spacing.' },
  { id:'international', name:'International Resume',  tag:'Global',    desc:'Two-column global standard layout.' },
  { id:'elite',         name:'Elite Professional',    tag:'Elite',     desc:'Dark header, accent rail, premium feel.' },
  { id:'portrait',      name:'Portrait Pro',          tag:'Photo',     desc:'Full-height portrait sidebar — make your photo the hero.' },
  { id:'magazine',      name:'Magazine Cover',        tag:'Photo',     desc:'Editorial cover with large hero photo & overlay name.' },
  { id:'monogram',      name:'Monogram Ring',         tag:'Photo',     desc:'Centered circular portrait with elegant accent rings.' },
  { id:'mosaic',        name:'Modern Mosaic',         tag:'Photo',     desc:'Gradient photo card with bold typography & badges.' },
  { id:'polaroid',      name:'Polaroid Signature',    tag:'Photo',     desc:'Polaroid-style portrait card, hand-signed feel.' },
];

/* ---------- FORM SCHEMA ---------- */
const SECTIONS = [
  { id:'personal',      title:'Personal Info',        icon:'👤', kind:'single', fields:[
      { k:'fullName', l:'Full Name', t:'text', ph:'Zeeshan Haider' },
      { k:'title',    l:'Professional Title', t:'text', ph:'Senior Product Designer' },
      { k:'email',    l:'Email', t:'email', ph:'you@example.com' },
      { k:'phone',    l:'Phone', t:'text', ph:'+92 300 0000000' },
      { k:'address',  l:'Address', t:'text', ph:'Street, Area' },
      { k:'city',     l:'City', t:'text', ph:'Lahore' },
      { k:'country',  l:'Country', t:'text', ph:'Pakistan' },
      { k:'website',  l:'Website', t:'url', ph:'https://...' },
      { k:'linkedin', l:'LinkedIn', t:'url', ph:'linkedin.com/in/...' },
      { k:'github',   l:'GitHub', t:'url', ph:'github.com/...' },
  ]},
  { id:'photo',         title:'Profile Photo',         icon:'🖼️', kind:'photo' },
  { id:'summary',       title:'Professional Summary',  icon:'📝', kind:'textarea', placeholder:'2-4 lines about who you are and what value you bring.' },
  { id:'objective',     title:'Career Objective',      icon:'🎯', kind:'textarea', placeholder:'Your career goals and aspirations.' },
  { id:'experience',    title:'Work Experience',       icon:'💼', kind:'repeat', fields:[
      { k:'role',     l:'Role', t:'text' },
      { k:'company',  l:'Company', t:'text' },
      { k:'location', l:'Location', t:'text' },
      { k:'start',    l:'Start', t:'text', ph:'Jan 2022' },
      { k:'end',      l:'End', t:'text', ph:'Present' },
      { k:'desc',     l:'Description', t:'textarea', full:true },
  ]},
  { id:'education',     title:'Education',             icon:'🎓', kind:'repeat', fields:[
      { k:'degree',   l:'Degree', t:'text' },
      { k:'school',   l:'School/University', t:'text' },
      { k:'location', l:'Location', t:'text' },
      { k:'start',    l:'Start', t:'text' },
      { k:'end',      l:'End', t:'text' },
      { k:'desc',     l:'Details', t:'textarea', full:true },
  ]},
  { id:'skills',        title:'Skills',                icon:'⚡', kind:'tags', placeholder:'Add a skill and press Enter' },
  { id:'certifications',title:'Certifications',        icon:'📜', kind:'repeat', fields:[
      { k:'name',l:'Name',t:'text' },{ k:'issuer',l:'Issuer',t:'text' },{ k:'date',l:'Date',t:'text' }
  ]},
  { id:'projects',      title:'Projects',              icon:'🚀', kind:'repeat', fields:[
      { k:'name',l:'Project',t:'text' },{ k:'link',l:'Link',t:'url' },{ k:'desc',l:'Description',t:'textarea',full:true }
  ]},
  { id:'languages',     title:'Languages',             icon:'🌐', kind:'repeat', fields:[
      { k:'name',l:'Language',t:'text' },{ k:'level',l:'Level',t:'text',ph:'Native, Fluent, B2...' }
  ]},
  { id:'achievements',  title:'Achievements',          icon:'🏅', kind:'tags' },
  { id:'awards',        title:'Awards',                icon:'🥇', kind:'repeat', fields:[
      { k:'name',l:'Award',t:'text' },{ k:'issuer',l:'Issuer',t:'text' },{ k:'date',l:'Date',t:'text' }
  ]},
  { id:'volunteer',     title:'Volunteer',             icon:'🤝', kind:'repeat', fields:[
      { k:'role',l:'Role',t:'text' },{ k:'org',l:'Organization',t:'text' },{ k:'date',l:'Period',t:'text' },{ k:'desc',l:'Description',t:'textarea',full:true }
  ]},
  { id:'references',    title:'References',            icon:'👥', kind:'repeat', fields:[
      { k:'name',l:'Name',t:'text' },{ k:'title',l:'Title',t:'text' },{ k:'contact',l:'Contact',t:'text' }
  ]},
  { id:'hobbies',       title:'Hobbies',               icon:'🎨', kind:'tags' },
  { id:'publications',  title:'Publications',          icon:'📚', kind:'repeat', fields:[
      { k:'title',l:'Title',t:'text' },{ k:'publisher',l:'Publisher',t:'text' },{ k:'date',l:'Date',t:'text' }
  ]},
  { id:'internships',   title:'Internships',           icon:'💡', kind:'repeat', fields:[
      { k:'role',l:'Role',t:'text' },{ k:'company',l:'Company',t:'text' },{ k:'date',l:'Period',t:'text' },{ k:'desc',l:'Description',t:'textarea',full:true }
  ]},
  { id:'courses',       title:'Courses',               icon:'📖', kind:'repeat', fields:[
      { k:'name',l:'Course',t:'text' },{ k:'provider',l:'Provider',t:'text' },{ k:'date',l:'Date',t:'text' }
  ]},
  { id:'social',        title:'Social Profiles',       icon:'🔗', kind:'repeat', fields:[
      { k:'network',l:'Network',t:'text' },{ k:'url',l:'URL',t:'url' }
  ]},
  { id:'custom',        title:'Custom Sections',       icon:'➕', kind:'custom' },
];

/* ---------- STATE ---------- */
const STORAGE_KEY = 'zhh-cv-maker-v1';
const DEFAULTS = {
  template: 'executive',
  accent: '#6366f1',
  font: 'Inter',
  photoShape: 'circle',
  photoZoom: 1,
  photo: '',
  data: {
    personal:{ fullName:'', title:'', email:'', phone:'', address:'', city:'', country:'', website:'', linkedin:'', github:'' },
    summary:'', objective:'',
    experience:[], education:[], skills:[], certifications:[], projects:[], languages:[],
    achievements:[], awards:[], volunteer:[], references:[], hobbies:[], publications:[],
    internships:[], courses:[], social:[], custom:[]
  }
};
let state = load();

function load(){
  try{
    const raw = localStorage.getItem(STORAGE_KEY);
    if(!raw) return structuredClone(DEFAULTS);
    return { ...structuredClone(DEFAULTS), ...JSON.parse(raw) };
  }catch{ return structuredClone(DEFAULTS); }
}
function save(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }

/* ---------- TOAST ---------- */
function toast(msg){
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(()=>t.classList.remove('show'), 2200);
}

/* ---------- NAVIGATION ---------- */
function go(page){
  $$('.page').forEach(p => p.hidden = p.id !== 'page-'+page);
  $$('[data-nav]').forEach(a => a.classList.toggle('active', a.dataset.nav === page));
  $('#drawer').classList.remove('open');
  window.scrollTo({ top: 0, behavior:'smooth' });
  if(page === 'preview' || page === 'templates' || page === 'builder') renderCV();
}
document.addEventListener('click', e => {
  const a = e.target.closest('[data-nav]');
  if(a){ e.preventDefault(); go(a.dataset.nav); }
});
window.addEventListener('hashchange', () => {
  const h = location.hash.replace('#','') || 'home';
  go(h);
});

/* ---------- THEME ---------- */
$('#themeToggle').addEventListener('click', () => {
  const cur = document.body.dataset.theme;
  document.body.dataset.theme = cur === 'dark' ? 'light' : 'dark';
  localStorage.setItem('zhh-theme', document.body.dataset.theme);
});
document.body.dataset.theme = localStorage.getItem('zhh-theme') || 'dark';

$('#menuToggle').addEventListener('click', () => $('#drawer').classList.toggle('open'));
$('#drawer').addEventListener('click', e => { if(e.target.id==='drawer') e.currentTarget.classList.remove('open'); });

/* ---------- TEMPLATE GRID ---------- */
function renderTemplateGrid(){
  const grid = $('#templateGrid');
  grid.innerHTML = TEMPLATES.map((t,i) => `
    <div class="tpl-card" data-tpl="${t.id}">
      ${i<3?'<span class="tpl-badge">Top Pick</span>':''}
      <div class="tpl-thumb">
        <div class="tpl-thumb-inner" id="thumb-${t.id}"></div>
      </div>
      <div class="tpl-meta">
        <h4>${t.name}</h4>
        <p>${t.desc}</p>
        <div class="tpl-actions">
          <button class="btn-primary sm" data-use="${t.id}">Use Template</button>
          <button class="btn-ghost sm" data-preview="${t.id}">Preview</button>
        </div>
      </div>
    </div>`).join('');
  TEMPLATES.forEach(t => {
    const host = $('#thumb-'+t.id);
    host.innerHTML = renderTemplateHTML(t.id, sampleData());
    host.style.setProperty('--cv-accent', state.accent);
  });
}
function sampleData(){
  return {
    personal:{ fullName:'Zeeshan Haider', title:'Senior Product Designer', email:'zeeshan@zhh.dev', phone:'+92 300 0000000', city:'Lahore', country:'Pakistan', website:'zhh.dev', linkedin:'linkedin.com/in/zhh', github:'github.com/zhh' },
    summary:'Premium designer with 8+ years building world-class digital products for global brands.',
    experience:[{role:'Senior Designer',company:'Acme Inc',location:'Remote',start:'2022',end:'Present',desc:'Led design system & flagship apps used by 2M+ users.'},
                {role:'Product Designer',company:'Globex',location:'Dubai',start:'2019',end:'2022',desc:'Shipped 12 products. Improved conversion by 40%.'}],
    education:[{degree:'B.Sc Computer Science',school:'University of Lahore',start:'2014',end:'2018'}],
    skills:['Figma','UI Design','Design Systems','Prototyping','UX Research','HTML/CSS','React'],
    languages:[{name:'English',level:'Fluent'},{name:'Urdu',level:'Native'}],
    photo:''
  };
}
document.addEventListener('click', e => {
  const u = e.target.closest('[data-use]');
  if(u){ state.template = u.dataset.use; $('#templatePicker').value = state.template; $('#previewTemplatePicker').value = state.template; save(); go('builder'); toast('Template applied'); return; }
  const p = e.target.closest('[data-preview]');
  if(p){ state.template = p.dataset.preview; $('#templatePicker').value = state.template; $('#previewTemplatePicker').value = state.template; save(); go('preview'); }
});

/* ---------- BUILDER ---------- */
function renderSideNav(){
  const nav = $('#sectionNav');
  nav.innerHTML = SECTIONS.map((s,i)=>`
    <button data-jump="sec-${s.id}" ${i===0?'class="active"':''}>
      <span>${s.icon} ${s.title}</span>
      <span class="dot ${sectionHasData(s)?'on':''}"></span>
    </button>`).join('');
  nav.addEventListener('click', e => {
    const b = e.target.closest('[data-jump]');
    if(!b) return;
    $$('#sectionNav button').forEach(x=>x.classList.remove('active'));
    b.classList.add('active');
    const el = document.getElementById(b.dataset.jump);
    if(el) el.scrollIntoView({behavior:'smooth', block:'start'});
  }, { once:true });
}

function sectionHasData(s){
  if(s.kind === 'photo') return !!state.photo;
  if(s.id === 'personal') return Object.values(state.data.personal).some(v=>v);
  if(s.kind === 'textarea') return !!state.data[s.id];
  if(s.kind === 'tags') return (state.data[s.id]||[]).length>0;
  if(s.kind === 'repeat') return (state.data[s.id]||[]).length>0;
  if(s.kind === 'custom') return (state.data.custom||[]).length>0;
  return false;
}

function renderForm(){
  const host = $('#formArea');
  host.innerHTML = SECTIONS.map(s => renderSectionForm(s)).join('');
  bindForm();
}

function renderSectionForm(s){
  if(s.kind === 'single'){
    return `<div class="form-section glass" id="sec-${s.id}">
      <h2>${s.icon} ${s.title}</h2>
      <p class="desc">Tell us about yourself.</p>
      <div class="field-grid">
        ${s.fields.map(f=>`<div class="field"><label>${f.l}</label><input data-bind="personal.${f.k}" type="${f.t}" placeholder="${f.ph||''}" value="${esc(state.data.personal[f.k]||'')}"/></div>`).join('')}
      </div></div>`;
  }
  if(s.kind === 'photo'){
    return `<div class="form-section glass" id="sec-${s.id}">
      <h2>${s.icon} ${s.title}</h2>
      <p class="desc">Upload a professional headshot. HD quality preserved in export.</p>
      <div class="photo-up">
        <div class="ph">${state.photo?`<img src="${state.photo}"/>`:'No Photo'}</div>
        <div class="pa">
          <input type="file" id="photoFile" accept="image/*"/>
          <label>Zoom: <input type="range" id="photoZoom" min="0.8" max="2" step="0.05" value="${state.photoZoom}"/></label>
          <button class="btn-ghost sm danger" id="photoClear">Remove Photo</button>
        </div>
      </div></div>`;
  }
  if(s.kind === 'textarea'){
    return `<div class="form-section glass" id="sec-${s.id}">
      <h2>${s.icon} ${s.title}</h2>
      <div class="field"><textarea data-bind="${s.id}" placeholder="${s.placeholder||''}">${esc(state.data[s.id]||'')}</textarea></div>
    </div>`;
  }
  if(s.kind === 'tags'){
    const tags = state.data[s.id]||[];
    return `<div class="form-section glass" id="sec-${s.id}">
      <h2>${s.icon} ${s.title}</h2>
      <div class="tag-input" data-tags="${s.id}">
        ${tags.map((t,i)=>`<span class="tag">${esc(t)}<b data-rmtag="${s.id}:${i}">✕</b></span>`).join('')}
        <input type="text" placeholder="${s.placeholder||'Add and press Enter'}"/>
      </div></div>`;
  }
  if(s.kind === 'repeat'){
    const items = state.data[s.id]||[];
    return `<div class="form-section glass" id="sec-${s.id}">
      <h2>${s.icon} ${s.title}</h2>
      <div class="repeater">
        ${items.map((it,i)=>`<div class="repeat-item">
          <button class="rm" data-rm="${s.id}:${i}" title="Remove">✕</button>
          <div class="field-grid">
            ${s.fields.map(f=>`<div class="field ${f.full?'full':''}">
              <label>${f.l}</label>
              ${f.t==='textarea'
                ? `<textarea data-bind="${s.id}.${i}.${f.k}">${esc(it[f.k]||'')}</textarea>`
                : `<input type="${f.t}" data-bind="${s.id}.${i}.${f.k}" placeholder="${f.ph||''}" value="${esc(it[f.k]||'')}"/>`}
            </div>`).join('')}
          </div></div>`).join('')}
        <button class="add-btn" data-add="${s.id}">+ Add ${s.title.slice(0,-1)||s.title}</button>
      </div></div>`;
  }
  if(s.kind === 'custom'){
    const items = state.data.custom||[];
    return `<div class="form-section glass" id="sec-${s.id}">
      <h2>${s.icon} ${s.title}</h2>
      <p class="desc">Create unlimited custom sections with your own titles and content.</p>
      <div class="repeater">
        ${items.map((it,i)=>`<div class="repeat-item">
          <button class="rm" data-rm="custom:${i}">✕</button>
          <div class="field-grid">
            <div class="field full"><label>Title</label><input data-bind="custom.${i}.title" value="${esc(it.title||'')}"/></div>
            <div class="field full"><label>Content</label><textarea data-bind="custom.${i}.content">${esc(it.content||'')}</textarea></div>
          </div></div>`).join('')}
        <button class="add-btn" data-add="custom">+ Add Custom Section</button>
      </div></div>`;
  }
  return '';
}

function bindForm(){
  // Inputs (delegated)
  $('#formArea').addEventListener('input', onFieldInput);
  $('#formArea').addEventListener('click', onFormClick);
  $('#formArea').addEventListener('keydown', onTagKey);
  // Photo
  const pf = $('#photoFile'); if(pf) pf.addEventListener('change', onPhoto);
  const pz = $('#photoZoom'); if(pz) pz.addEventListener('input', e => { state.photoZoom = +e.target.value; save(); renderCV(); });
  const pc = $('#photoClear'); if(pc) pc.addEventListener('click', () => { state.photo=''; save(); renderForm(); renderCV(); updateMeters(); });
}

function onFieldInput(e){
  const el = e.target.closest('[data-bind]');
  if(!el) return;
  setByPath(el.dataset.bind, el.value);
  save();
  renderCV();
  updateMeters();
  updateDots();
}

function onFormClick(e){
  const add = e.target.closest('[data-add]');
  if(add){
    const id = add.dataset.add;
    if(id === 'custom'){ state.data.custom.push({ title:'', content:'' }); }
    else {
      const section = SECTIONS.find(s=>s.id===id);
      const blank = {}; section.fields.forEach(f => blank[f.k] = '');
      state.data[id].push(blank);
    }
    save(); renderForm(); renderCV(); updateMeters(); updateDots();
    return;
  }
  const rm = e.target.closest('[data-rm]');
  if(rm){
    const [k,i] = rm.dataset.rm.split(':');
    state.data[k].splice(+i,1);
    save(); renderForm(); renderCV(); updateMeters(); updateDots();
    return;
  }
  const rmt = e.target.closest('[data-rmtag]');
  if(rmt){
    const [k,i] = rmt.dataset.rmtag.split(':');
    state.data[k].splice(+i,1);
    save(); renderForm(); renderCV(); updateMeters(); updateDots();
  }
}

function onTagKey(e){
  const wrap = e.target.closest('[data-tags]');
  if(!wrap) return;
  if(e.key === 'Enter' && e.target.tagName === 'INPUT'){
    e.preventDefault();
    const v = e.target.value.trim();
    if(!v) return;
    const k = wrap.dataset.tags;
    state.data[k].push(v);
    e.target.value = '';
    save(); renderForm(); renderCV(); updateMeters(); updateDots();
    // refocus same tag input
    setTimeout(()=>{
      const ni = document.querySelector(`[data-tags="${k}"] input`);
      if(ni) ni.focus();
    },0);
  }
}

function setByPath(path, value){
  const parts = path.split('.');
  let cur = state.data;
  for(let i=0; i<parts.length-1; i++){
    const p = parts[i];
    if(!isNaN(+p)) cur = cur[+p]; else cur = cur[p];
  }
  cur[parts.at(-1)] = value;
}

function onPhoto(e){
  const file = e.target.files?.[0]; if(!file) return;
  const r = new FileReader();
  r.onload = ev => {
    const img = new Image();
    img.onload = () => {
      // Re-encode at high quality, max 800px to keep PDF crisp & file small
      const max = 800;
      const ratio = Math.min(1, max/Math.max(img.width,img.height));
      const c = document.createElement('canvas');
      c.width = img.width*ratio; c.height = img.height*ratio;
      c.getContext('2d').drawImage(img,0,0,c.width,c.height);
      state.photo = c.toDataURL('image/jpeg', 0.95);
      save(); renderForm(); renderCV(); updateMeters(); updateDots();
      toast('Photo uploaded');
    };
    img.src = ev.target.result;
  };
  r.readAsDataURL(file);
}

function updateDots(){
  $$('#sectionNav button').forEach(b=>{
    const id = b.dataset.jump.replace('sec-','');
    const s = SECTIONS.find(x=>x.id===id);
    const d = b.querySelector('.dot');
    d.classList.toggle('on', sectionHasData(s));
  });
}

/* ---------- METERS ---------- */
function updateMeters(){
  let filled=0, total=0;
  SECTIONS.forEach(s=>{
    if(s.id==='custom') return;
    total++;
    if(sectionHasData(s)) filled++;
  });
  const pct = Math.round((filled/total)*100);
  $('#completionPct').textContent = pct+'%';
  $('#completionBar').style.width = pct+'%';

  // ATS score: weights
  let score = 0;
  const p = state.data.personal;
  if(p.fullName) score+=10;
  if(p.title) score+=8;
  if(p.email) score+=8;
  if(p.phone) score+=6;
  if(p.linkedin) score+=4;
  if(state.data.summary) score+=12;
  if(state.data.experience.length) score+=18;
  if(state.data.education.length) score+=10;
  if(state.data.skills.length>=5) score+=14;
  else if(state.data.skills.length>0) score+=7;
  if(state.data.projects.length) score+=5;
  if(state.data.certifications.length) score+=5;
  score = Math.min(100, score);
  $('#atsScore').textContent = score;
  $('#atsBar').style.width = score+'%';
}

/* ---------- CV RENDER ---------- */
function renderCV(){
  const cv = $('#cv');
  cv.style.setProperty('--cv-accent', state.accent);
  cv.style.fontFamily = `'${state.font}',sans-serif`;
  cv.className = 'cv-paper ' + ($('#pageSize')?.value || 'a4');
  cv.innerHTML = renderTemplateHTML(state.template, state.data);
}

function nonEmpty(arr){ return Array.isArray(arr) && arr.length>0; }
function hasText(v){ return typeof v==='string' && v.trim().length>0; }
function esc(s){ return String(s??'').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

function photoTag(d){
  const src = d.photo || state.photo;
  if(!src) return '';
  const shape = state.photoShape || 'circle';
  const z = state.photoZoom || 1;
  return `<div class="photo-wrap"><img class="cv-photo ${shape}" src="${src}" style="transform:scale(${z});"/></div>`;
}

function contactBits(p){
  return [
    p.email && esc(p.email),
    p.phone && esc(p.phone),
    p.city && [p.city,p.country].filter(Boolean).map(esc).join(', '),
    p.website && esc(p.website),
    p.linkedin && esc(p.linkedin),
    p.github && esc(p.github)
  ].filter(Boolean).map(x=>`<span>${x}</span>`).join('');
}

function sec(title, inner){
  if(!inner || !inner.trim()) return '';
  return `<div class="cv-sec"><div class="cv-sec-title">${title}</div>${inner}</div>`;
}

function expBlock(items){
  if(!nonEmpty(items)) return '';
  return items.map(it => `<div class="cv-item">
    <div class="row"><h4>${esc(it.role||it.degree||it.name||it.title||'')}</h4><span class="date">${esc([it.start,it.end].filter(Boolean).join(' — ') || it.date || '')}</span></div>
    <div class="sub">${esc([it.company||it.school||it.issuer||it.publisher||it.org||it.provider||'', it.location||''].filter(Boolean).join(' • '))}</div>
    ${it.desc?`<p>${esc(it.desc)}</p>`:''}
    ${it.link?`<p><a>${esc(it.link)}</a></p>`:''}
  </div>`).join('');
}
function listBlock(arr){
  if(!nonEmpty(arr)) return '';
  return `<ul>${arr.map(a=>`<li>• ${esc(a)}</li>`).join('')}</ul>`;
}
function skillsBlock(arr){
  if(!nonEmpty(arr)) return '';
  return `<div class="cv-skills">${arr.map(s=>`<span class="cv-skill">${esc(s)}</span>`).join('')}</div>`;
}
function langBlock(items){
  if(!nonEmpty(items)) return '';
  return items.map(l=>`<div class="cv-item"><div class="row"><h4>${esc(l.name)}</h4><span class="sub">${esc(l.level||'')}</span></div></div>`).join('');
}
function socialBlock(items){
  if(!nonEmpty(items)) return '';
  return items.map(s=>`<div class="cv-item"><div class="row"><h4>${esc(s.network)}</h4><span class="sub">${esc(s.url||'')}</span></div></div>`).join('');
}
function customBlocks(items){
  if(!nonEmpty(items)) return '';
  return items.filter(c=>c.title||c.content).map(c=>sec(esc(c.title||'Section'), `<p style="font-size:12px;line-height:1.5">${esc(c.content||'').replace(/\n/g,'<br>')}</p>`)).join('');
}

function commonSections(d){
  return [
    sec('Summary', hasText(d.summary)?`<p style="font-size:12px;line-height:1.55">${esc(d.summary)}</p>`:''),
    sec('Objective', hasText(d.objective)?`<p style="font-size:12px;line-height:1.55">${esc(d.objective)}</p>`:''),
    sec('Experience', expBlock(d.experience)),
    sec('Education', expBlock(d.education)),
    sec('Skills', skillsBlock(d.skills)),
    sec('Projects', expBlock(d.projects)),
    sec('Certifications', expBlock(d.certifications)),
    sec('Languages', langBlock(d.languages)),
    sec('Awards', expBlock(d.awards)),
    sec('Achievements', listBlock(d.achievements)),
    sec('Volunteer', expBlock(d.volunteer)),
    sec('Publications', expBlock(d.publications)),
    sec('Internships', expBlock(d.internships)),
    sec('Courses', expBlock(d.courses)),
    sec('Social', socialBlock(d.social)),
    sec('Hobbies', listBlock(d.hobbies)),
    sec('References', expBlock(d.references)),
    customBlocks(d.custom)
  ].join('');
}

function head(d, opts={}){
  const p = d.personal||{};
  return `<h1>${esc(p.fullName||'Your Name')}</h1>
  ${p.title?`<div class="title">${esc(p.title)}</div>`:''}
  ${opts.noContact?'':`<div class="contact">${contactBits(p)}</div>`}`;
}

function renderTemplateHTML(tpl, d){
  d = d || state.data;
  switch(tpl){
    case 'executive':
      return `<div class="t-executive"><div class="head">${photoTag(d)}${head(d)}</div>${commonSections(d)}</div>`;
    case 'corporate': {
      const p = d.personal||{};
      const sideHTML = `${photoTag(d)}<h1>${esc(p.fullName||'Your Name')}</h1>${p.title?`<div class="title">${esc(p.title)}</div>`:''}
        ${sec('Contact', contactBits(p)?`<p style="font-size:11.5px;line-height:1.6">${contactBits(p).replace(/<\/span><span>/g,'<br>').replace(/<\/?span>/g,'')}</p>`:'')}
        ${sec('Skills', skillsBlock(d.skills))}
        ${sec('Languages', langBlock(d.languages))}`;
      return `<div class="t-corporate"><div class="side">${sideHTML}</div>
        <div class="main">${sec('Summary', hasText(d.summary)?`<p style="font-size:12px;line-height:1.55">${esc(d.summary)}</p>`:'')}
        ${sec('Experience', expBlock(d.experience))}
        ${sec('Education', expBlock(d.education))}
        ${sec('Projects', expBlock(d.projects))}
        ${sec('Certifications', expBlock(d.certifications))}
        ${sec('Awards', expBlock(d.awards))}
        ${customBlocks(d.custom)}
        </div></div>`;
    }
    case 'ats':
      return `<div class="t-ats"><div class="head">${photoTag(d)}<div>${head(d)}</div></div>${commonSections(d)}</div>`;
    case 'google':
      return `<div class="t-google"><div class="head">${photoTag(d)}${head(d)}</div>${commonSections(d)}</div>`;
    case 'microsoft': {
      return `<div class="t-microsoft">
        <div class="main">${head(d)}
          ${sec('Summary', hasText(d.summary)?`<p style="font-size:12px;line-height:1.55;margin-top:14px">${esc(d.summary)}</p>`:'')}
          ${sec('Experience', expBlock(d.experience))}
          ${sec('Education', expBlock(d.education))}
          ${sec('Projects', expBlock(d.projects))}
          ${customBlocks(d.custom)}
        </div>
        <div class="side">${photoTag(d)}
          ${sec('Skills', skillsBlock(d.skills))}
          ${sec('Languages', langBlock(d.languages))}
          ${sec('Certifications', expBlock(d.certifications))}
          ${sec('Awards', expBlock(d.awards))}
          ${sec('Hobbies', listBlock(d.hobbies))}
        </div></div>`;
    }
    case 'engineer':
      return `<div class="t-engineer"><div class="head">${photoTag(d)}<div>${head(d)}</div></div>${commonSections(d)}</div>`;
    case 'creative':
      return `<div class="t-creative"><div class="head">${photoTag(d)}<div>${head(d)}</div></div><div class="body">${commonSections(d)}</div></div>`;
    case 'luxury':
      return `<div class="t-luxury"><div class="head">${photoTag(d)}<h1>${esc(d.personal?.fullName||'Your Name')}</h1><div class="divider"></div>${d.personal?.title?`<div class="title">${esc(d.personal.title)}</div>`:''}<div class="contact">${contactBits(d.personal||{})}</div></div>${commonSections(d)}</div>`;
    case 'international':
      return `<div class="t-international">
        <div class="left"><div class="head">${photoTag(d)}<div>${head(d,{noContact:true})}</div></div>
          ${sec('Contact', `<p style="font-size:11.5px;line-height:1.7">${contactBits(d.personal||{}).replace(/<\/span><span>/g,'<br>').replace(/<\/?span>/g,'')}</p>`)}
          ${sec('Summary', hasText(d.summary)?`<p style="font-size:12px;line-height:1.55">${esc(d.summary)}</p>`:'')}
          ${sec('Skills', skillsBlock(d.skills))}
          ${sec('Languages', langBlock(d.languages))}
          ${sec('Hobbies', listBlock(d.hobbies))}
        </div>
        <div class="right">
          ${sec('Experience', expBlock(d.experience))}
          ${sec('Education', expBlock(d.education))}
          ${sec('Projects', expBlock(d.projects))}
          ${sec('Certifications', expBlock(d.certifications))}
          ${sec('Awards', expBlock(d.awards))}
          ${customBlocks(d.custom)}
        </div></div>`;
    case 'elite':
      return `<div class="t-elite"><div class="head">${photoTag(d)}<div>${head(d)}</div></div><div class="body">${commonSections(d)}</div></div>`;
    case 'portrait': {
      const p = d.personal||{};
      const src = d.photo || state.photo;
      const portraitBg = src
        ? `<div class="portrait-bg" style="background-image:url('${src}')"></div>`
        : `<div class="portrait-bg placeholder">Upload your photo</div>`;
      return `<div class="t-portrait">
        <div class="side">${portraitBg}<div class="side-overlay">
          <h1>${esc(p.fullName||'Your Name')}</h1>
          ${p.title?`<div class="title">${esc(p.title)}</div>`:''}
          <div class="contact">${contactBits(p)}</div>
        </div></div>
        <div class="main">
          ${sec('Summary', hasText(d.summary)?`<p style="font-size:12px;line-height:1.55">${esc(d.summary)}</p>`:'')}
          ${sec('Experience', expBlock(d.experience))}
          ${sec('Education', expBlock(d.education))}
          ${sec('Skills', skillsBlock(d.skills))}
          ${sec('Projects', expBlock(d.projects))}
          ${sec('Certifications', expBlock(d.certifications))}
          ${sec('Languages', langBlock(d.languages))}
          ${sec('Awards', expBlock(d.awards))}
          ${customBlocks(d.custom)}
        </div></div>`;
    }
    case 'magazine': {
      const p = d.personal||{};
      const src = d.photo || state.photo;
      const hero = src
        ? `<div class="mag-hero" style="background-image:url('${src}')"></div>`
        : `<div class="mag-hero placeholder">Upload your photo</div>`;
      return `<div class="t-magazine">
        ${hero}
        <div class="mag-mast">
          <div class="mag-eyebrow">PORTFOLIO · ${new Date().getFullYear()}</div>
          <h1>${esc(p.fullName||'Your Name')}</h1>
          ${p.title?`<div class="title">${esc(p.title)}</div>`:''}
          <div class="contact">${contactBits(p)}</div>
        </div>
        <div class="mag-body">${commonSections(d)}</div></div>`;
    }
    case 'monogram': {
      const p = d.personal||{};
      const src = d.photo || state.photo;
      const portrait = src
        ? `<div class="mono-ring"><div class="mono-ring-2"><img src="${src}"/></div></div>`
        : `<div class="mono-ring"><div class="mono-ring-2 placeholder">Add photo</div></div>`;
      return `<div class="t-monogram">
        <div class="head">${portrait}
          <h1>${esc(p.fullName||'Your Name')}</h1>
          ${p.title?`<div class="title">${esc(p.title)}</div>`:''}
          <div class="divider"></div>
          <div class="contact">${contactBits(p)}</div>
        </div>${commonSections(d)}</div>`;
    }
    case 'mosaic': {
      const p = d.personal||{};
      const src = d.photo || state.photo;
      const card = src
        ? `<div class="mosaic-photo" style="background-image:url('${src}')"></div>`
        : `<div class="mosaic-photo placeholder">Add photo</div>`;
      return `<div class="t-mosaic">
        <div class="head">
          ${card}
          <div class="head-text">
            <div class="badge">Available for hire</div>
            <h1>${esc(p.fullName||'Your Name')}</h1>
            ${p.title?`<div class="title">${esc(p.title)}</div>`:''}
            <div class="contact">${contactBits(p)}</div>
          </div>
        </div>
        <div class="body">${commonSections(d)}</div></div>`;
    }
    case 'polaroid': {
      const p = d.personal||{};
      const src = d.photo || state.photo;
      const pol = src
        ? `<div class="polaroid"><img src="${src}"/><div class="cap">${esc(p.fullName||'Your Name')}</div></div>`
        : `<div class="polaroid placeholder"><div class="ph">Add photo</div><div class="cap">${esc(p.fullName||'Your Name')}</div></div>`;
      return `<div class="t-polaroid">
        <div class="head">${pol}<div class="head-text">
          <h1>${esc(p.fullName||'Your Name')}</h1>
          ${p.title?`<div class="title">${esc(p.title)}</div>`:''}
          <div class="contact">${contactBits(p)}</div>
        </div></div>${commonSections(d)}</div>`;
    }
  }
  return '<div style="padding:40px">Template not found.</div>';
}

/* ---------- TOOLBAR (builder + preview) ---------- */
function fillTemplatePickers(){
  const opts = TEMPLATES.map(t=>`<option value="${t.id}">${t.name}</option>`).join('');
  $('#templatePicker').innerHTML = opts;
  $('#previewTemplatePicker').innerHTML = opts;
  $('#templatePicker').value = state.template;
  $('#previewTemplatePicker').value = state.template;
}

$('#templatePicker').addEventListener('change', e=>{ state.template = e.target.value; $('#previewTemplatePicker').value = state.template; save(); renderCV(); });
$('#previewTemplatePicker').addEventListener('change', e=>{ state.template = e.target.value; $('#templatePicker').value = state.template; save(); renderCV(); });
$('#accentColor').addEventListener('input', e=>{ state.accent = e.target.value; save(); renderCV(); renderTemplateGrid(); });
$('#fontPicker').addEventListener('change', e=>{ state.font = e.target.value; save(); renderCV(); });
$('#photoShape').addEventListener('change', e=>{ state.photoShape = e.target.value; save(); renderCV(); });
$('#accentColor').value = state.accent;
$('#fontPicker').value = state.font;
$('#photoShape').value = state.photoShape;

$('#goPreview').addEventListener('click', ()=>go('preview'));

$('#pageSize').addEventListener('change', renderCV);
$('#zoomRange').addEventListener('input', e=>{
  const z = +e.target.value/100;
  $('#cvStage').style.transform = `scale(${z})`;
});
// init zoom
$('#cvStage').style.transform = 'scale(0.8)';

/* ---------- EXPORT ---------- */
async function exportPNG(jpeg=false){
  toast('Rendering image...');
  const cv = $('#cv');
  const prevTransform = $('#cvStage').style.transform;
  $('#cvStage').style.transform = 'scale(1)';
  const canvas = await html2canvas(cv, { scale: 3, backgroundColor:'#ffffff', useCORS:true, logging:false });
  $('#cvStage').style.transform = prevTransform;
  const link = document.createElement('a');
  link.download = `ZHH-CV-${Date.now()}.${jpeg?'jpg':'png'}`;
  link.href = canvas.toDataURL(jpeg?'image/jpeg':'image/png', 0.98);
  link.click();
  toast('Image downloaded');
}

async function exportPDF(){
  toast('Generating HD PDF...');
  const cv = $('#cv');
  const prevTransform = $('#cvStage').style.transform;
  $('#cvStage').style.transform = 'scale(1)';
  const size = $('#pageSize').value;
  const pageMap = { a4:[210,297], letter:[216,279], legal:[216,356] };
  const [pw, ph] = pageMap[size];

  const canvas = await html2canvas(cv, { scale: 3, backgroundColor:'#ffffff', useCORS:true, logging:false });
  $('#cvStage').style.transform = prevTransform;

  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF({ unit:'mm', format:size, orientation:'portrait' });

  const imgW = pw;
  const imgH = canvas.height * imgW / canvas.width;
  let heightLeft = imgH;
  let position = 0;
  const data = canvas.toDataURL('image/jpeg', 0.95);

  pdf.addImage(data, 'JPEG', 0, position, imgW, imgH, undefined, 'FAST');
  heightLeft -= ph;
  while(heightLeft > 0){
    position = heightLeft - imgH;
    pdf.addPage();
    pdf.addImage(data, 'JPEG', 0, position, imgW, imgH, undefined, 'FAST');
    heightLeft -= ph;
  }
  pdf.save(`ZHH-CV-${(state.data.personal.fullName||'Resume').replace(/\s+/g,'_')}.pdf`);
  toast('PDF downloaded');
}

function printCV(){
  go('preview'); renderCV();
  setTimeout(()=>window.print(), 250);
}

function exportJSON(){
  const blob = new Blob([JSON.stringify(state, null, 2)], { type:'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `ZHH-CV-Data-${Date.now()}.json`;
  a.click();
  toast('Data exported');
}

$('#pdfBtn').addEventListener('click', exportPDF);
$('#pngBtn').addEventListener('click', ()=>exportPNG(false));
$('#jpgBtn').addEventListener('click', ()=>exportPNG(true));
$('#printBtn').addEventListener('click', ()=>window.print());

document.addEventListener('click', e=>{
  const dl = e.target.closest('[data-dl]');
  if(!dl) return;
  go('preview'); renderCV();
  setTimeout(()=>{
    const k = dl.dataset.dl;
    if(k==='pdf') exportPDF();
    else if(k==='png') exportPNG(false);
    else if(k==='jpg') exportPNG(true);
    else if(k==='print') window.print();
    else if(k==='json') exportJSON();
  }, 200);
});

/* ---------- DATA IO ---------- */
$('#exportData').addEventListener('click', exportJSON);
$('#importData').addEventListener('change', e=>{
  const f = e.target.files?.[0]; if(!f) return;
  const r = new FileReader();
  r.onload = ev => {
    try{
      const obj = JSON.parse(ev.target.result);
      state = { ...structuredClone(DEFAULTS), ...obj };
      save(); init(); toast('Data imported');
    }catch{ toast('Invalid file'); }
  };
  r.readAsText(f);
});
$('#clearData').addEventListener('click', ()=>{
  if(confirm('Clear ALL resume data? This cannot be undone.')){
    state = structuredClone(DEFAULTS);
    save(); init(); toast('Cleared');
  }
});

/* ---------- INIT ---------- */
function init(){
  fillTemplatePickers();
  $('#accentColor').value = state.accent;
  $('#fontPicker').value = state.font;
  $('#photoShape').value = state.photoShape;
  renderTemplateGrid();
  renderSideNav();
  renderForm();
  renderCV();
  updateMeters();
  $('#year').textContent = new Date().getFullYear();
  const h = location.hash.replace('#','') || 'home';
  go(h);
}
init();

/* ---------- PWA ---------- */
if('serviceWorker' in navigator && location.protocol === 'https:'){
  window.addEventListener('load', ()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
}

})();
