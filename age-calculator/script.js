/* ZHH Age Calculator — Logic */
(function(){
  // ---------- Loader ----------
  window.addEventListener('load', function(){
    setTimeout(function(){
      var loader = document.getElementById('loader');
      if(loader) loader.classList.add('hide');
      setTimeout(function(){ if(loader) loader.style.display='none'; }, 700);
    }, 1400);
  });

  // ---------- Stars ----------
  var starsEl = document.getElementById('stars');
  if(starsEl){
    for(var i=0;i<60;i++){
      var s = document.createElement('div');
      s.className='star';
      s.style.left = Math.random()*100 + '%';
      s.style.top = Math.random()*100 + '%';
      s.style.animationDelay = (Math.random()*4)+'s';
      s.style.opacity = (0.3 + Math.random()*0.7).toString();
      starsEl.appendChild(s);
    }
  }

  // ---------- Year ----------
  document.getElementById('year').textContent = new Date().getFullYear();

  // ---------- Special days ----------
  var SPECIAL_DAYS = {
    '01-01':'New Year\'s Day 🎆',
    '02-14':'Valentine\'s Day 💝',
    '03-08':'International Women\'s Day 👩',
    '03-23':'Pakistan Day 🇵🇰',
    '04-22':'Earth Day 🌍',
    '05-01':'International Labour Day 🛠️',
    '06-05':'World Environment Day 🌳',
    '07-04':'US Independence Day 🇺🇸',
    '08-14':'Pakistan Independence Day 🇵🇰',
    '08-15':'India Independence Day 🇮🇳',
    '09-21':'International Day of Peace ☮️',
    '10-24':'United Nations Day 🌐',
    '10-31':'Halloween 🎃',
    '11-11':'Remembrance Day 🌺',
    '12-10':'Human Rights Day ✊',
    '12-25':'Christmas Day 🎄',
    '12-31':'New Year\'s Eve 🥂'
  };

  var ZODIAC = [
    {name:'Capricorn ♑', from:[12,22], to:[1,19]},
    {name:'Aquarius ♒', from:[1,20], to:[2,18]},
    {name:'Pisces ♓', from:[2,19], to:[3,20]},
    {name:'Aries ♈', from:[3,21], to:[4,19]},
    {name:'Taurus ♉', from:[4,20], to:[5,20]},
    {name:'Gemini ♊', from:[5,21], to:[6,20]},
    {name:'Cancer ♋', from:[6,21], to:[7,22]},
    {name:'Leo ♌', from:[7,23], to:[8,22]},
    {name:'Virgo ♍', from:[8,23], to:[9,22]},
    {name:'Libra ♎', from:[9,23], to:[10,22]},
    {name:'Scorpio ♏', from:[10,23], to:[11,21]},
    {name:'Sagittarius ♐', from:[11,22], to:[12,21]}
  ];
  function getZodiac(m, d){
    for(var i=0;i<ZODIAC.length;i++){
      var z=ZODIAC[i];
      if((m===z.from[0] && d>=z.from[1]) || (m===z.to[0] && d<=z.to[1])) return z.name;
    }
    return 'Capricorn ♑';
  }

  var CHINESE = ['Monkey','Rooster','Dog','Pig','Rat','Ox','Tiger','Rabbit','Dragon','Snake','Horse','Goat'];
  function chineseZodiac(year){ return CHINESE[year%12]; }

  function ordinal(n){
    var s=['th','st','nd','rd'], v=n%100;
    return n + (s[(v-20)%10] || s[v] || s[0]);
  }

  function formatNum(n){
    if(!isFinite(n)) return '0';
    if(n >= 1e9) return (n/1e9).toFixed(2)+'B';
    if(n >= 1e6) return (n/1e6).toFixed(2)+'M';
    return Math.floor(n).toLocaleString('en-US');
  }

  // ---------- Calculation ----------
  var calcBtn = document.getElementById('calcBtn');
  var birthInput = document.getElementById('birthdate');
  var timeInput = document.getElementById('birthtime');
  var resultsEl = document.getElementById('results');

  // Defaults
  birthInput.max = new Date().toISOString().split('T')[0];

  var liveTimer = null;
  var birthDate = null;
  var lastSnapshot = null;

  calcBtn.addEventListener('click', function(){
    if(!birthInput.value){
      birthInput.focus();
      birthInput.style.borderColor = '#ff5c8a';
      setTimeout(function(){ birthInput.style.borderColor=''; }, 1500);
      return;
    }
    var dt = birthInput.value + 'T' + (timeInput.value || '00:00') + ':00';
    var d = new Date(dt);
    if(isNaN(d.getTime()) || d > new Date()){
      alert('Please enter a valid past date.');
      return;
    }
    birthDate = d;
    resultsEl.classList.remove('hidden');
    resultsEl.classList.add('show');
    update();
    if(liveTimer) clearInterval(liveTimer);
    liveTimer = setInterval(update, 1000);
    setTimeout(function(){ resultsEl.scrollIntoView({behavior:'smooth', block:'start'}); }, 100);
  });

  function update(){
    if(!birthDate) return;
    var now = new Date();
    var diffMs = now - birthDate;
    var diffSec = Math.floor(diffMs/1000);

    // Y/M/D
    var years = now.getFullYear() - birthDate.getFullYear();
    var months = now.getMonth() - birthDate.getMonth();
    var days = now.getDate() - birthDate.getDate();
    if(days < 0){
      months--;
      var prevMonth = new Date(now.getFullYear(), now.getMonth(), 0);
      days += prevMonth.getDate();
    }
    if(months < 0){ years--; months += 12; }

    document.getElementById('years').textContent = years;
    document.getElementById('months').textContent = months;
    document.getElementById('days').textContent = days;

    // Born on
    var weekdays = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
    var monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];
    var dow = weekdays[birthDate.getDay()];
    var bornStr = 'You were born on a <strong>' + dow + '</strong>, ' +
                  monthNames[birthDate.getMonth()] + ' ' + ordinal(birthDate.getDate()) + ', ' + birthDate.getFullYear();
    document.getElementById('bornOn').innerHTML = bornStr;

    // Stats
    var totalDays = diffMs / (1000*60*60*24);
    var totalHours = diffMs / (1000*60*60);
    var totalMin = diffMs / (1000*60);

    document.getElementById('totalMonths').textContent = formatNum(years*12 + months);
    document.getElementById('totalWeeks').textContent = formatNum(totalDays/7);
    document.getElementById('totalDays').textContent = formatNum(totalDays);
    document.getElementById('totalHours').textContent = formatNum(totalHours);
    document.getElementById('totalMinutes').textContent = formatNum(totalMin);
    document.getElementById('totalSeconds').textContent = formatNum(diffSec);
    // ~70 bpm avg, ~16 breaths/min avg
    document.getElementById('heartbeats').textContent = formatNum(totalMin * 70);
    document.getElementById('breaths').textContent = formatNum(totalMin * 16);
    document.getElementById('sleepHours').textContent = formatNum(totalHours * 0.33);
    document.getElementById('moonCycles').textContent = formatNum(totalDays / 29.53);
    document.getElementById('earthOrbits').textContent = years;

    // Next birthday
    var next = new Date(now.getFullYear(), birthDate.getMonth(), birthDate.getDate());
    if(next < now) next.setFullYear(now.getFullYear()+1);
    var daysToBday = Math.ceil((next - now)/(1000*60*60*24));
    document.getElementById('nextBirthday').textContent = daysToBday + 'd';

    // Insights
    var insights = [];
    var mmdd = String(birthDate.getMonth()+1).padStart(2,'0')+'-'+String(birthDate.getDate()).padStart(2,'0');
    if(SPECIAL_DAYS[mmdd]){
      insights.push('Your birthday falls on <strong>'+SPECIAL_DAYS[mmdd]+'</strong> — how special!');
    }
    insights.push('Your zodiac sign is <strong>'+getZodiac(birthDate.getMonth()+1, birthDate.getDate())+'</strong>.');
    insights.push('In the Chinese zodiac, you are the <strong>Year of the '+chineseZodiac(birthDate.getFullYear())+'</strong>.');
    if(daysToBday === 0){
      insights.push('🎉 <strong>Happy Birthday!</strong> Today is your special day!');
    } else {
      insights.push('Your next birthday is in <strong>'+daysToBday+' day'+(daysToBday===1?'':'s')+'</strong>.');
    }
    // Leap year
    var by = birthDate.getFullYear();
    var leap = (by%4===0 && by%100!==0) || (by%400===0);
    if(leap) insights.push('You were born in a <strong>leap year</strong> ('+by+').');
    // Day of year
    var startOfYear = new Date(birthDate.getFullYear(),0,0);
    var dayOfYear = Math.floor((birthDate - startOfYear)/(1000*60*60*24));
    insights.push('You were born on the <strong>'+ordinal(dayOfYear)+' day</strong> of '+by+'.');
    // Weeks lived
    insights.push('You\'ve experienced approximately <strong>'+formatNum(totalDays/7)+' weeks</strong> of life so far.');

    var ul = document.getElementById('insightList');
    ul.innerHTML = '';
    insights.forEach(function(text){
      var li = document.createElement('li');
      li.innerHTML = '<span>'+text+'</span>';
      ul.appendChild(li);
    });

    // Snapshot for share card (strip HTML tags)
    var stripTags = function(s){ return s.replace(/<[^>]+>/g,''); };
    lastSnapshot = {
      years: years, months: months, days: days,
      bornOn: stripTags(bornStr),
      totalDays: Math.floor(totalDays),
      totalHours: Math.floor(totalHours),
      totalMinutes: Math.floor(totalMin),
      totalSeconds: diffSec,
      heartbeats: Math.floor(totalMin*70),
      breaths: Math.floor(totalMin*16),
      moonCycles: Math.floor(totalDays/29.53),
      nextBirthdayDays: daysToBday,
      zodiac: getZodiac(birthDate.getMonth()+1, birthDate.getDate()),
      chinese: chineseZodiac(birthDate.getFullYear()),
      insights: insights.map(stripTags)
    };
  }

  // Allow Enter key on inputs
  [birthInput, timeInput].forEach(function(el){
    el.addEventListener('keydown', function(e){ if(e.key==='Enter') calcBtn.click(); });
  });

  // ---------- Toast ----------
  function toast(msg){
    var t = document.createElement('div');
    t.className = 'toast'; t.textContent = msg;
    document.body.appendChild(t);
    requestAnimationFrame(function(){ t.classList.add('show'); });
    setTimeout(function(){
      t.classList.remove('show');
      setTimeout(function(){ t.remove(); }, 400);
    }, 2200);
  }

  // ---------- Share Card Generator (Canvas) ----------
  function fmt(n){ return Number(n).toLocaleString('en-US'); }

  function roundRect(ctx, x, y, w, h, r){
    ctx.beginPath();
    ctx.moveTo(x+r, y);
    ctx.arcTo(x+w, y,   x+w, y+h, r);
    ctx.arcTo(x+w, y+h, x,   y+h, r);
    ctx.arcTo(x,   y+h, x,   y,   r);
    ctx.arcTo(x,   y,   x+w, y,   r);
    ctx.closePath();
  }

  function buildShareCanvas(s){
    var W = 1080, H = 1350; // 4:5 social-friendly
    var c = document.createElement('canvas');
    c.width = W; c.height = H;
    var ctx = c.getContext('2d');

    // Background gradient
    var bg = ctx.createLinearGradient(0,0,W,H);
    bg.addColorStop(0,'#0a0d1f');
    bg.addColorStop(0.5,'#11163a');
    bg.addColorStop(1,'#05060d');
    ctx.fillStyle = bg; ctx.fillRect(0,0,W,H);

    // Glow orbs
    function orb(cx,cy,r,col){
      var g = ctx.createRadialGradient(cx,cy,0,cx,cy,r);
      g.addColorStop(0, col);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(0,0,W,H);
    }
    orb(120, 160, 520, 'rgba(124,92,255,0.55)');
    orb(W-100, H-200, 560, 'rgba(34,211,238,0.45)');
    orb(W/2, H/2, 480, 'rgba(255,92,174,0.25)');

    // Subtle grid
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 1;
    for(var x=0;x<W;x+=60){ ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,H); ctx.stroke(); }
    for(var y=0;y<H;y+=60){ ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(W,y); ctx.stroke(); }

    // Header brand
    var pad = 64;
    // Logo box
    var lg = ctx.createLinearGradient(pad,pad,pad+88,pad+88);
    lg.addColorStop(0,'#7c5cff'); lg.addColorStop(0.5,'#22d3ee'); lg.addColorStop(1,'#ff5cae');
    ctx.fillStyle = lg;
    roundRect(ctx, pad, pad, 88, 88, 22); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '900 36px Orbitron, system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('ZHH', pad+44, pad+47);

    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#fff';
    ctx.font = '700 30px Orbitron, system-ui, sans-serif';
    ctx.fillText('ZHH Age Calculator', pad+108, pad+38);
    ctx.fillStyle = '#a8b0d4';
    ctx.font = '500 18px Inter, system-ui, sans-serif';
    ctx.fillText('by Zeeshan Haider', pad+108, pad+68);

    // Divider
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(pad, pad+130); ctx.lineTo(W-pad, pad+130); ctx.stroke();

    // Big age headline
    ctx.textAlign = 'center';
    ctx.fillStyle = '#a8b0d4';
    ctx.font = '600 22px Inter, system-ui, sans-serif';
    ctx.fillText('YOU ARE EXACTLY', W/2, pad+200);

    // Age value with gradient text
    var ageText = s.years + 'y  ' + s.months + 'm  ' + s.days + 'd';
    var ageGrad = ctx.createLinearGradient(0, pad+220, W, pad+340);
    ageGrad.addColorStop(0,'#a78bfa');
    ageGrad.addColorStop(0.5,'#22d3ee');
    ageGrad.addColorStop(1,'#ff7ac0');
    ctx.fillStyle = ageGrad;
    ctx.font = '900 110px Orbitron, system-ui, sans-serif';
    ctx.fillText(ageText, W/2, pad+330);

    // Born on
    ctx.fillStyle = '#cdd6ff';
    ctx.font = '500 22px Inter, system-ui, sans-serif';
    ctx.fillText(s.bornOn, W/2, pad+380);

    // Stats grid 2x3
    var stats = [
      { icon:'⚡', num: fmt(s.totalSeconds), label:'SECONDS' },
      { icon:'⏱', num: fmt(s.totalMinutes), label:'MINUTES' },
      { icon:'❤', num: fmt(s.heartbeats),  label:'HEARTBEATS' },
      { icon:'🫁', num: fmt(s.breaths),     label:'BREATHS' },
      { icon:'☀', num: fmt(s.totalDays),   label:'DAYS LIVED' },
      { icon:'🌙', num: fmt(s.moonCycles),  label:'MOON CYCLES' },
    ];
    var gridTop = pad + 430;
    var gw = (W - pad*2 - 24*2) / 3;
    var gh = 150;
    for(var i=0;i<stats.length;i++){
      var col = i % 3, row = Math.floor(i/3);
      var gx = pad + col*(gw+24);
      var gy = gridTop + row*(gh+20);
      // card
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      roundRect(ctx, gx, gy, gw, gh, 22); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1; ctx.stroke();
      // icon
      ctx.textAlign='left';
      ctx.font = '400 28px "Apple Color Emoji","Segoe UI Emoji",sans-serif';
      ctx.fillStyle = '#fff';
      ctx.fillText(stats[i].icon, gx+22, gy+44);
      // number
      ctx.fillStyle = '#fff';
      ctx.font = '800 30px Orbitron, system-ui, sans-serif';
      var num = stats[i].num;
      // shrink if too long
      var maxW = gw - 44;
      while(ctx.measureText(num).width > maxW && parseInt(ctx.font) > 16){
        var sz = parseInt(ctx.font) - 2;
        ctx.font = '800 ' + sz + 'px Orbitron, system-ui, sans-serif';
      }
      ctx.fillText(num, gx+22, gy+92);
      // label
      ctx.fillStyle = '#a8b0d4';
      ctx.font = '600 13px Inter, system-ui, sans-serif';
      ctx.fillText(stats[i].label, gx+22, gy+122);
    }

    // Insight strip
    var stripY = gridTop + 2*(gh+20) + 18;
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    roundRect(ctx, pad, stripY, W-pad*2, 130, 22); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.stroke();

    ctx.textAlign='left';
    ctx.fillStyle = '#a8b0d4';
    ctx.font = '600 13px Inter, system-ui, sans-serif';
    ctx.fillText('ZODIAC', pad+28, stripY+34);
    ctx.fillText('CHINESE ZODIAC', pad+28 + (W-pad*2)/2, stripY+34);
    ctx.fillStyle = '#fff';
    ctx.font = '700 28px Orbitron, system-ui, sans-serif';
    ctx.fillText(s.zodiac, pad+28, stripY+78);
    ctx.fillText('Year of the ' + s.chinese, pad+28 + (W-pad*2)/2, stripY+78);
    ctx.fillStyle = '#cdd6ff';
    ctx.font = '500 16px Inter, system-ui, sans-serif';
    ctx.fillText('Next birthday in ' + s.nextBirthdayDays + ' day' + (s.nextBirthdayDays===1?'':'s'), pad+28, stripY+110);

    // Footer
    ctx.textAlign = 'center';
    ctx.fillStyle = '#a8b0d4';
    ctx.font = '500 18px Inter, system-ui, sans-serif';
    ctx.fillText('Calculate yours at — ZHH Age Calculator', W/2, H - 70);
    ctx.fillStyle = '#7a83ad';
    ctx.font = '600 13px Inter, system-ui, sans-serif';
    ctx.fillText('© ZHH · Built by Zeeshan Haider', W/2, H - 42);

    return c;
  }

  function generateShareCard(){
    if(!lastSnapshot){
      toast('Please calculate your age first');
      return null;
    }
    return buildShareCanvas(lastSnapshot);
  }

  var shareBtn = document.getElementById('shareBtn');
  var shareNativeBtn = document.getElementById('shareNativeBtn');

  shareBtn.addEventListener('click', function(){
    var canvas = generateShareCard();
    if(!canvas) return;
    canvas.toBlob(function(blob){
      if(!blob){ toast('Could not generate image'); return; }
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      var datePart = (lastSnapshot && birthDate) ? birthDate.toISOString().split('T')[0] : 'card';
      a.href = url;
      a.download = 'zhh-age-' + datePart + '.png';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function(){ URL.revokeObjectURL(url); }, 1000);
      toast('Share card downloaded ✨');
    }, 'image/png');
  });

  // Show native share button when supported
  if(navigator.canShare){
    shareNativeBtn.hidden = false;
    shareNativeBtn.addEventListener('click', function(){
      var canvas = generateShareCard();
      if(!canvas) return;
      canvas.toBlob(function(blob){
        if(!blob) return;
        var file = new File([blob], 'zhh-age-card.png', { type:'image/png' });
        var data = { files:[file], title:'My ZHH Age Card', text:'Check out my age in stunning detail — ZHH Age Calculator' };
        if(navigator.canShare(data)){
          navigator.share(data).catch(function(){});
        } else {
          shareBtn.click();
        }
      }, 'image/png');
    });
  }
})();
