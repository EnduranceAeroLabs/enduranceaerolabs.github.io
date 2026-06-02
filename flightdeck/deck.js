/* =================================================================
   FLIGHT DECK × BLUEPRINT — engine
   Thin, data-attribute driven. Authors write literal <section class="slide">
   blocks; this wires nav, scaling, transitions and syncs the HUD +
   title block + rail from each slide's data-* attributes.

   Per-slide attributes (all optional):
     data-section   "§03 · BLUESPEAR"   → rail label, title block, dim label
     data-phase     "MAX-Q"             → HUD phase + title block phase
     data-alt       "42"                → ALT readout + bottom bar (0-100)
     data-sheet     "AVIONICS"          → top dimension-line label (else section)
     data-chart     "avionicsDiagram"   → on a [data-chart-slot], inject CHARTS[name]()
   ================================================================= */
(function(){
  const VIEW={w:1280,h:720};
  const $=(s,r=document)=>r.querySelector(s);
  const $$=(s,r=document)=>[...r.querySelectorAll(s)];

  const stage=$('#stage'), wrap=$('#stageWrap'), deck=$('#deck');
  const rail=$('#rail'), scan=$('#scan'), ticksWrap=$('#hudTicks');
  const hPhase=$('#hPhase'), hAlt=$('#hAlt'), hMet=$('#hMet');
  const hFill=$('#hFill'), dimLabel=$('#dimLabel');
  const tbSheet=$('#tbSheet'), tbSection=$('#tbSection'), tbPhase=$('#tbPhase');
  const cCounter=$('#cCounter'), cBarFill=$('#cBarFill');
  const btnPrev=$('#navPrev'), btnNext=$('#navNext');

  const slides=$$('.slide', deck);
  const N=slides.length;
  let idx=0, busy=false;

  /* ---- inject any charts declared via data-chart ---- */
  slides.forEach(s=>{
    $$('[data-chart-slot]', s).forEach(slot=>{
      const name=slot.getAttribute('data-chart');
      const fn=window.CHARTS && window.CHARTS[name];
      if(fn){
        const w=parseInt(slot.getAttribute('data-w'))||560;
        const h=parseInt(slot.getAttribute('data-h'))||300;
        slot.innerHTML=fn(w,h);
      }
    });
  });

  /* ---- derive a short label from a section string ---- */
  const shortLabel=(sec)=> (sec||'').replace(/^§?\s*\d*\s*·?\s*/,'').trim() || (sec||'').trim();
  const altOf=(s,i)=>{
    const a=s.getAttribute('data-alt');
    if(a!=null && a!=='') return Math.max(0,Math.min(100,parseFloat(a)));
    return Math.round(i/(Math.max(1,N-1))*100);   // fallback: linear climb
  };

  /* ---- build phase ticks (one per slide) ---- */
  slides.forEach(()=>{ const t=document.createElement('span'); t.className='hud-tick'; ticksWrap.appendChild(t); });
  const tickEls=[...ticksWrap.children];

  /* ---- build rail ---- */
  slides.forEach((s,i)=>{
    const b=document.createElement('button');
    b.className='rail-tick'; b.dataset.i=i;
    b.innerHTML=`<span class="rt-dot"></span><span class="rt-lab">${shortLabel(s.getAttribute('data-section')||('SHEET '+(i+1)))}</span>`;
    b.addEventListener('click',e=>{ e.stopPropagation(); go(i); });
    rail.appendChild(b);
  });
  const railEls=[...rail.children];

  /* ---- HUD count-up for ALT ---- */
  function countTo(el,target){
    const start=parseFloat(el.dataset.v||'0'), t0=performance.now();
    const step=now=>{ const k=Math.min(1,(now-t0)/650); const e=k*k*(3-2*k);
      const v=start+(target-start)*e; el.dataset.v=v; el.textContent=String(Math.round(v)).padStart(3,'0')+'%';
      if(k<1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }

  /* ---- live mission clock (T+ HH:MM:SS) ---- */
  let t0=performance.now();
  function tickClock(){
    const s=Math.floor((performance.now()-t0)/1000);
    const hh=String(Math.floor(s/3600)).padStart(2,'0');
    const mm=String(Math.floor(s/60)%60).padStart(2,'0');
    const ss=String(s%60).padStart(2,'0');
    hMet.textContent=`T+ ${hh}:${mm}:${ss}`;
  }
  setInterval(tickClock,1000); tickClock();

  /* ---- sync chrome to slide i ---- */
  function syncChrome(i){
    const s=slides[i];
    const sec=s.getAttribute('data-section')||('SHEET '+String(i+1).padStart(2,'0'));
    const phase=s.getAttribute('data-phase')||'—';
    const sheet=s.getAttribute('data-sheet')||shortLabel(sec);
    const alt=altOf(s,i);
    hPhase.textContent=phase;
    countTo(hAlt,alt);
    hFill.style.width=alt+'%';
    dimLabel.textContent='ENDURANCE AERO LABS · '+sheet.toUpperCase();
    tbSheet.textContent=String(i+1).padStart(2,'0')+' / '+String(N).padStart(2,'0');
    tbSection.textContent=shortLabel(sec);
    tbPhase.textContent=phase;
    cCounter.innerHTML=`<span class="acc">${String(i+1).padStart(2,'0')}</span> / ${String(N).padStart(2,'0')}`;
    cBarFill.style.width=(N<2?100:i/(N-1)*100)+'%';
    btnPrev.disabled=i===0; btnNext.disabled=i===N-1;
    tickEls.forEach((t,k)=>t.classList.toggle('on',k<=i));
    railEls.forEach((r,k)=>r.classList.toggle('on',k===i));
  }

  function runScan(){ scan.classList.remove('run'); void scan.offsetWidth; scan.classList.add('run'); }

  function applyActive(n,move){
    deck.dataset.move=move;
    slides.forEach((s,i)=>{
      s.classList.remove('is-out');
      if(i===n){ s.classList.remove('is-active'); void s.offsetWidth; s.classList.add('is-active'); }
      else if(i===idx && i!==n){ s.classList.remove('is-active'); s.classList.add('is-out'); }
      else s.classList.remove('is-active');
    });
    idx=n;
    syncChrome(n);
    localStorage.setItem('fdb-idx', String(idx));
  }

  function go(n,animate=true){
    n=Math.max(0,Math.min(N-1,n));
    if(n===idx && slides[idx].classList.contains('is-active')) return;
    if(busy) return;
    const move=n>=idx?'fwd':'back';
    busy=true;
    if(animate) runScan();
    applyActive(n,move);
    setTimeout(()=>{busy=false;}, animate?520:0);
  }

  /* ---- nav wiring ---- */
  btnPrev.addEventListener('click',e=>{e.stopPropagation();go(idx-1);});
  btnNext.addEventListener('click',e=>{e.stopPropagation();go(idx+1);});
  $('#cRestart').addEventListener('click',e=>{e.stopPropagation();go(0);});
  $('#cBar').addEventListener('click',e=>{ e.stopPropagation();
    const r=e.currentTarget.getBoundingClientRect(); go(Math.round((e.clientX-r.left)/r.width*(N-1))); });
  wrap.addEventListener('click',e=>{
    if(e.target.closest('a,button,.rail,.stage-foot,.channels')) return;
    go(idx+1);
  });
  window.addEventListener('keydown',e=>{
    if(['ArrowRight',' ','PageDown'].includes(e.key)){ e.preventDefault(); go(idx+1); }
    else if(['ArrowLeft','PageUp'].includes(e.key)){ e.preventDefault(); go(idx-1); }
    else if(e.key==='Home'){ go(0); } else if(e.key==='End'){ go(N-1); }
    else if(e.key==='f'||e.key==='F'){ toggleFull(); }
    else if(e.key==='Escape' && document.fullscreenElement){ document.exitFullscreen(); }
  });

  /* ---- fullscreen ---- */
  function toggleFull(){
    if(document.fullscreenElement) document.exitFullscreen();
    else (wrap.requestFullscreen?wrap.requestFullscreen():document.documentElement.requestFullscreen()).catch(()=>{});
  }
  $('#btnFull').addEventListener('click',e=>{e.stopPropagation();toggleFull();});
  document.addEventListener('fullscreenchange',()=>setTimeout(fit,80));

  /* ---- scaling ---- */
  function fit(){
    const s=Math.min(wrap.clientWidth/VIEW.w, wrap.clientHeight/VIEW.h);
    stage.style.transform=`scale(${s})`;
  }
  window.addEventListener('resize',fit);

  /* ---- boot ---- */
  fit();
  // restore last position (handy during iteration)
  const saved=parseInt(localStorage.getItem('fdb-idx'));
  applyActive(Number.isFinite(saved)&&saved>=0&&saved<N?saved:0,'fwd');
})();
