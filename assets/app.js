/* ═══════════════════════════════════════════════════════════
   Anuken — общий скрипт. Подключается на всех страницах.
   ═══════════════════════════════════════════════════════════ */
(function(){
'use strict';
var WA='77074534518';
var TG='https://t.me/Anukenn';
window.ANUKEN={wa:WA,tg:TG};

/* ── 1. Картинки: плавное появление + запасной .jpg, если .webp нет ── */
function markLoaded(img){
  img.classList.add('loaded');
  var box=img.closest('.case-img,.rev-item');
  if(box)box.classList.add('done');
}
function imgFallback(img){
  var pic=img.parentElement;
  if(pic&&pic.tagName==='PICTURE'){
    var s=pic.querySelector('source');
    if(s){s.remove();var f=img.getAttribute('data-fallback')||img.currentSrc||img.src;img.src=f;return}
  }
  img.style.visibility='hidden';
  var box=img.closest('.case-img,.rev-item');
  if(box)box.classList.add('done');
}
window.anukenImg=function(img){
  if(img.complete&&img.naturalWidth>0)markLoaded(img);
  else{
    img.addEventListener('load',function(){markLoaded(img)},{once:true});
    img.addEventListener('error',function(){imgFallback(img)},{once:true});
  }
};
function scanImages(root){
  (root||document).querySelectorAll('img:not([data-scanned])').forEach(function(img){
    img.setAttribute('data-scanned','1');
    if(!img.hasAttribute('decoding'))img.decoding='async';
    window.anukenImg(img);
  });
}
window.anukenScanImages=scanImages;

/* ── 1a. Портфолио: прокрутка сайта внутри карточки ── */
function panMeasure(box){
  var shot=box.querySelector('.shot'), img=shot&&shot.querySelector('img');
  if(!img)return;
  var over=img.offsetHeight-box.offsetHeight;
  if(over<6){box.classList.remove('ready');return}
  shot.style.setProperty('--y',(-Math.round(over))+'px');
  shot.style.setProperty('--t',Math.min(7,Math.max(2.2,over/200)).toFixed(1)+'s');
  box.classList.add('ready');
}
function panLoad(box,then){
  var st=box.getAttribute('data-pan-state');
  if(st==='ok')return then&&then();
  if(st)return;
  box.setAttribute('data-pan-state','load');
  var img=new Image();
  img.alt=''; img.decoding='async';
  img.addEventListener('load',function(){
    var shot=document.createElement('div');
    shot.className='shot'; shot.appendChild(img);
    box.appendChild(shot);
    box.setAttribute('data-pan-state','ok');
    requestAnimationFrame(function(){panMeasure(box); then&&then()});
  });
  img.addEventListener('error',function(){box.setAttribute('data-pan-state','err')});
  img.src=box.getAttribute('data-tall');
}
function panInit(root){
  var boxes=(root||document).querySelectorAll('.case-img.pan[data-tall]:not([data-panned])');
  if(!boxes.length)return;
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var save=navigator.connection&&navigator.connection.saveData;
  var touch=window.matchMedia('(hover: none)').matches;
  var list=[];
  [].forEach.call(boxes,function(box){
    box.setAttribute('data-panned','1');
    list.push(box);
    if(reduce||save)return;
    if(!touch){
      var card=box.closest('.case-card')||box;
      card.addEventListener('mouseenter',function(){panLoad(box)});
      card.addEventListener('focusin',function(){panLoad(box)});
    }
  });
  /* на телефоне листается тот ряд, что оказался в середине экрана */
  if(touch&&!reduce&&!save&&'IntersectionObserver' in window){
    var band=[],timer=null;
    var play=function(box){
      panLoad(box,function(){if(band.indexOf(box)>=0)box.classList.add('play')});
      if(box.getAttribute('data-pan-state')==='ok')box.classList.add('play');
    };
    var sync=function(){
      var go=band.slice(0,2);
      list.forEach(function(b){if(go.indexOf(b)<0)b.classList.remove('play')});
      go.forEach(play);
    };
    var io=new IntersectionObserver(function(ents){
      ents.forEach(function(e){
        var i=band.indexOf(e.target);
        if(e.isIntersecting){if(i<0)band.push(e.target)}
        else{if(i>=0)band.splice(i,1);e.target.classList.remove('play')}
      });
      clearTimeout(timer); timer=setTimeout(sync,420);
    },{rootMargin:'-44% 0px -44% 0px',threshold:0});
    list.forEach(function(b){io.observe(b)});
  }
  var rt=null;
  window.addEventListener('resize',function(){
    clearTimeout(rt);
    rt=setTimeout(function(){list.forEach(function(b){
      if(b.getAttribute('data-pan-state')==='ok')panMeasure(b)})},200);
  });
}
window.anukenPan=panInit;

/* ── 1b. Портфолио: фильтр по направлениям ── */
function catFilter(){
  var bar=document.querySelector('.cat-fl');
  if(!bar||bar.dataset.on)return;
  bar.dataset.on='1';
  var groups=[].slice.call(document.querySelectorAll('.cat-group'));
  var btns=[].slice.call(bar.querySelectorAll('button'));
  function show(cat,scroll){
    groups.forEach(function(g){
      g.hidden = !(cat==='all' || g.getAttribute('data-cat')===cat);
    });
    btns.forEach(function(b){
      b.classList.toggle('on', b.getAttribute('data-cat')===cat);
      b.setAttribute('aria-pressed', b.getAttribute('data-cat')===cat?'true':'false');
    });
    if(window.anukenPan)window.anukenPan();
    if(scroll){
      var t=bar.getBoundingClientRect().top+window.pageYOffset-90;
      window.scrollTo({top:t,behavior:'smooth'});
    }
  }
  btns.forEach(function(b){
    b.addEventListener('click',function(){
      var cat=b.getAttribute('data-cat');
      show(cat,true);
      var h = cat==='all' ? ' ' : '#'+cat;
      history.replaceState(null,'',cat==='all'?location.pathname:h);
    });
  });
  function fromHash(scroll){
    var h=(location.hash||'').replace('#','');
    show(h && btns.some(function(b){return b.getAttribute('data-cat')===h}) ? h : 'all', scroll);
  }
  window.addEventListener('hashchange',function(){fromHash(true)});
  fromHash(false);
}
window.anukenCatFilter=catFilter;

/* ── 2. Фон первого экрана: одна картинка, один запрос ── */
window.anukenHero=function(){
  var box=document.querySelector('.hero-bg img');
  if(!box)return;
  scanImages(document.querySelector('.hero-bg'));
};

/* ── 3. Ссылки WhatsApp с готовым текстом ── */
window.buildWA=function(root){
  (root||document).querySelectorAll('[data-wa]').forEach(function(a){
    a.href='https://wa.me/'+WA+'?text='+encodeURIComponent(a.getAttribute('data-wa'));
    a.setAttribute('rel','noopener');
  });
};

/* ── 4. Появление блоков при прокрутке ── */
var obs=null;
window.initA=function(){
  if(!('IntersectionObserver'in window)){
    document.querySelectorAll('[data-a]').forEach(function(e){e.classList.add('vis')});return;
  }
  if(!obs)obs=new IntersectionObserver(function(en){
    en.forEach(function(e){if(e.isIntersecting){e.target.classList.add('vis');obs.unobserve(e.target)}})
  },{threshold:.06,rootMargin:'0px 0px -30px 0px'});
  document.querySelectorAll('[data-a]:not(.vis)').forEach(function(el){obs.observe(el)});
};

/* ── 5. FAQ ── */
window.togFAQ=function(el){
  var it=el.closest('.faq-item');
  var was=it.classList.contains('open');
  var scope=it.parentElement;
  scope.querySelectorAll('.faq-item').forEach(function(f){
    f.classList.remove('open');
    var a=f.querySelector('.faq-a');if(a)a.style.maxHeight='0';
  });
  if(!was){
    it.classList.add('open');
    var a=it.querySelector('.faq-a');
    a.style.maxHeight=a.scrollHeight+'px';
  }
};

/* ── 6. Шапка, кнопка «вверх», прозрачность у низа страницы ── */
var hdr=null,fabUp=null,ticking=false;
function onScroll(){
  if(ticking)return;ticking=true;
  requestAnimationFrame(function(){
    var y=window.scrollY||document.documentElement.scrollTop;
    if(hdr)hdr.classList.toggle('scrolled',y>40);
    if(fabUp)fabUp.classList.toggle('show',y>420);
    var doc=document.documentElement;
    var bottomGap=doc.scrollHeight-(y+window.innerHeight);
    document.body.classList.toggle('at-bottom',bottomGap<140);
    ticking=false;
  });
}

/* ── 7. Кнопка «Назад» ── */
function initBack(){
  var b=document.getElementById('btnBack');
  if(!b)return;
  var home=b.getAttribute('data-home')||'/';
  // На страницах с вкладками (главная) кнопкой управляет скрипт страницы.
  if(!document.body.hasAttribute('data-tabs'))b.classList.add('show');
  b.addEventListener('click',function(){
    var here=location.href;
    if(window.history.length>1){
      window.history.back();
      // если история пустая или ведёт на другой сайт — уходим на главную
      setTimeout(function(){ if(location.href===here)window.location.href=home },350);
    }else{
      window.location.href=home;
    }
  });
}

window.anukenShowBack=function(show){
  var b=document.getElementById('btnBack');
  if(b)b.classList.toggle('show',!!show);
};

/* ── 8. Лайтбокс для скриншотов отзывов ── */
var lbItems=[],lbIdx=0;
function lbOpen(i){
  var lb=document.getElementById('lb');if(!lb)return;
  lbIdx=i;lbRender();lb.classList.add('open');document.body.style.overflow='hidden';
}
function lbClose(){
  var lb=document.getElementById('lb');if(!lb)return;
  lb.classList.remove('open');document.body.style.overflow='';
}
function lbRender(){
  var img=document.getElementById('lbImg');
  var cnt=document.getElementById('lbCount');
  if(!img)return;
  img.src=lbItems[lbIdx].src;
  img.alt=lbItems[lbIdx].alt||'';
  if(cnt)cnt.textContent=(lbIdx+1)+' / '+lbItems.length;
}
function lbMove(d){
  if(!lbItems.length)return;
  lbIdx=(lbIdx+d+lbItems.length)%lbItems.length;lbRender();
}
window.anukenInitLightbox=function(){
  var nodes=document.querySelectorAll('.rev-item');
  if(!nodes.length)return;
  lbItems=[];
  nodes.forEach(function(n,i){
    var im=n.querySelector('img');
    lbItems.push({src:n.getAttribute('data-full')||(im?im.getAttribute('data-fallback')||im.src:''),alt:im?im.alt:''});
    n.addEventListener('click',function(){lbOpen(i)});
    n.addEventListener('keydown',function(ev){if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();lbOpen(i)}});
  });
  var lb=document.getElementById('lb');
  if(!lb)return;
  lb.addEventListener('click',function(e){if(e.target===lb)lbClose()});
  var c=document.getElementById('lbClose');if(c)c.addEventListener('click',lbClose);
  var p=document.getElementById('lbPrev');if(p)p.addEventListener('click',function(e){e.stopPropagation();lbMove(-1)});
  var n=document.getElementById('lbNext');if(n)n.addEventListener('click',function(e){e.stopPropagation();lbMove(1)});
  document.addEventListener('keydown',function(e){
    if(!lb.classList.contains('open'))return;
    if(e.key==='Escape')lbClose();
    if(e.key==='ArrowLeft')lbMove(-1);
    if(e.key==='ArrowRight')lbMove(1);
  });
};

/* ── 9. Только один голосовой отзыв играет одновременно ── */
function initAudio(){
  var list=document.querySelectorAll('audio');
  list.forEach(function(a){
    a.addEventListener('play',function(){
      list.forEach(function(o){if(o!==a&&!o.paused)o.pause()});
    });
  });
}

/* ── 10. Мобильное меню ── */
function initMenu(){
  var btn=document.getElementById('menuBtn'),m=document.getElementById('mmenu');
  if(!btn||!m)return;
  var open=false;
  function set(v){
    open=v;m.classList.toggle('open',v);
    btn.innerHTML=v?'<i class="fas fa-times"></i>':'<i class="fas fa-bars"></i>';
    btn.setAttribute('aria-expanded',v?'true':'false');
    document.body.style.overflow=v?'hidden':'';
  }
  btn.addEventListener('click',function(){set(!open)});
  var x=document.getElementById('mmClose');
  if(x)x.addEventListener('click',function(){set(false)});
  m.addEventListener('click',function(ev){if(ev.target===m)set(false)});
  m.querySelectorAll('a').forEach(function(a){a.addEventListener('click',function(){set(false)})});
  document.addEventListener('keydown',function(ev){if(ev.key==='Escape'&&open)set(false)});
  window.anukenCloseMenu=function(){set(false)};
}

/* ── выпадающие списки в шапке (ПК) ── */
function initDrops(){
  var drops=document.querySelectorAll('.hdrop');
  if(!drops.length)return;
  var canHover=window.matchMedia&&window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  function closeAll(except){
    drops.forEach(function(d){ if(d!==except)d.classList.remove('open') });
  }
  drops.forEach(function(d){
    var btn=d.querySelector('.hdrop-btn');
    if(!btn)return;
    btn.addEventListener('click',function(ev){
      ev.preventDefault(); ev.stopPropagation();
      var was=d.classList.contains('open');
      closeAll();
      // на мыши наведение уже открыло список — клик его не закрывает
      var open = canHover ? true : !was;
      d.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', open?'true':'false');
    });
    if(canHover){
      d.addEventListener('mouseenter',function(){ closeAll(d); d.classList.add('open') });
      d.addEventListener('mouseleave',function(){ d.classList.remove('open') });
    }
  });
  document.addEventListener('click',function(){ closeAll() });
  document.addEventListener('keydown',function(e){ if(e.key==='Escape')closeAll() });
}

/* ── приветствие голосом ── */
function initGreet(){
  var box=document.getElementById('greet'); if(!box)return;
  var au=document.getElementById('greetAudio');
  var btns=box.querySelectorAll('.greet-lang');
  var play=document.getElementById('greetPlay');
  function setLang(b){
    btns.forEach(function(x){ x.classList.toggle('on',x===b) });
    au.pause(); au.src=b.getAttribute('data-src'); au.load();
    setIcon(false);
  }
  function setIcon(p){
    play.innerHTML = p ? '<i class="fas fa-pause"></i>' : '<i class="fas fa-play"></i>';
    play.setAttribute('aria-label', p?'Пауза':'Слушать приветствие');
  }
  btns.forEach(function(b){ b.addEventListener('click',function(){ setLang(b) }) });
  play.addEventListener('click',function(){
    if(au.paused){ au.play().catch(function(){}) } else { au.pause() }
  });
  au.addEventListener('play',function(){ setIcon(true) });
  au.addEventListener('pause',function(){ setIcon(false) });
  au.addEventListener('ended',function(){ setIcon(false) });
}

/* ── старт ── */
function boot(){
  hdr=document.getElementById('hdr');
  fabUp=document.getElementById('fabUp');
  if(fabUp)fabUp.addEventListener('click',function(){window.scrollTo({top:0,behavior:'smooth'})});
  window.addEventListener('scroll',onScroll,{passive:true});
  window.addEventListener('resize',onScroll,{passive:true});
  onScroll();
  initBack();initMenu();initAudio();initDrops();initGreet();
  window.buildWA();scanImages();panInit();catFilter();window.initA();
  window.anukenInitLightbox();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);
else boot();
})();
