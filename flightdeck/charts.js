/* =================================================================
   FLIGHT PROFILE — chart & diagram generators
   Clean, draftsman-style engineering visuals. All paths use the
   .draw class so they animate on when their slide becomes active.
   ================================================================= */
(function(){
  const C = {
    accent:'#E0995A', accent2:'#7AA0B8', fg:'#EDE7D9', fgSoft:'#C9C3B6',
    mute:'#7B756A', rule:'rgba(237,231,217,0.12)', gridc:'rgba(237,231,217,0.06)',
  };
  const num = (n)=> (Math.round(n*100)/100);

  /* ---------- generic line chart ----------
     cfg: { w,h, padL,padR,padT,padB, xLabel,yLabel,
            x:{min,max}, y:{min,max}, yTicks:[{v,label}], xTicks:[{v,label}],
            series:[{pts:[[x,y]..], color, width, dash, fill, len, i}],
            markers:[{x,y,label,color}], hlines:[{y,label,color}] } */
  function lineChart(cfg){
    const w=cfg.w, h=cfg.h;
    const pL=cfg.padL??48, pR=cfg.padR??16, pT=cfg.padT??16, pB=cfg.padB??40;
    const x0=pL, x1=w-pR, y0=h-pB, y1=pT;
    const xm=cfg.x.min, xM=cfg.x.max, ym=cfg.y.min, yM=cfg.y.max;
    const sx=(v)=> x0 + (v-xm)/(xM-xm)*(x1-x0);
    const sy=(v)=> y0 - (v-ym)/(yM-ym)*(y0-y1);
    let g='';
    // frame
    g+=`<rect x="${x0}" y="${y1}" width="${x1-x0}" height="${y0-y1}" fill="none" stroke="${C.rule}"/>`;
    // y grid + ticks
    (cfg.yTicks||[]).forEach(t=>{
      const yy=sy(t.v);
      g+=`<line x1="${x0}" y1="${num(yy)}" x2="${x1}" y2="${num(yy)}" stroke="${C.gridc}"/>`;
      g+=`<text x="${x0-7}" y="${num(yy+3)}" text-anchor="end" font-family="JetBrains Mono" font-size="9" fill="${C.mute}">${t.label}</text>`;
    });
    // x grid + ticks
    (cfg.xTicks||[]).forEach(t=>{
      const xx=sx(t.v);
      g+=`<line x1="${num(xx)}" y1="${y1}" x2="${num(xx)}" y2="${y0}" stroke="${C.gridc}"/>`;
      g+=`<text x="${num(xx)}" y="${y0+15}" text-anchor="middle" font-family="JetBrains Mono" font-size="9" fill="${C.mute}">${t.label}</text>`;
    });
    // hlines
    (cfg.hlines||[]).forEach(hl=>{
      const yy=sy(hl.y), col=hl.color||C.accent2;
      g+=`<line x1="${x0}" y1="${num(yy)}" x2="${x1}" y2="${num(yy)}" stroke="${col}" stroke-width="1" stroke-dasharray="4 4" opacity="0.6"/>`;
      if(hl.label) g+=`<text x="${x1-4}" y="${num(yy-5)}" text-anchor="end" font-family="JetBrains Mono" font-size="9" fill="${col}">${hl.label}</text>`;
    });
    // series
    (cfg.series||[]).forEach((s)=>{
      const pts=s.pts.map(p=>[sx(p[0]),sy(p[1])]);
      let d='M '+pts.map(p=>`${num(p[0])} ${num(p[1])}`).join(' L ');
      if(s.fill){
        let a=`M ${num(pts[0][0])} ${y0} `+pts.map(p=>`L ${num(p[0])} ${num(p[1])}`).join(' ')+` L ${num(pts[pts.length-1][0])} ${y0} Z`;
        g+=`<path d="${a}" fill="${s.fill}"/>`;
      }
      g+=`<path d="${d}" class="draw" style="--len:${s.len||1000};--i:${s.i||0}" fill="none" stroke="${s.color||C.accent}" stroke-width="${s.width||2}" ${s.dash?`stroke-dasharray="${s.dash}"`:''} stroke-linejoin="round"/>`;
    });
    // markers
    (cfg.markers||[]).forEach((m,k)=>{
      const mx=sx(m.x), my=sy(m.y), col=m.color||C.accent;
      g+=`<g data-r style="--i:${(m.i??7)}"><line x1="${num(mx)}" y1="${num(my)}" x2="${num(mx)}" y2="${y0}" stroke="${col}" stroke-width="1" stroke-dasharray="2 3" opacity="0.55"/>`;
      g+=`<circle cx="${num(mx)}" cy="${num(my)}" r="4" fill="${col}"/>`;
      if(m.label) g+=`<text x="${num(mx+(m.anchor==='end'?-9:9))}" y="${num(my+3)}" text-anchor="${m.anchor||'start'}" font-family="JetBrains Mono" font-size="10" fill="${C.fg}">${m.label}</text>`;
      g+=`</g>`;
    });
    // axis labels
    if(cfg.xLabel) g+=`<text x="${(x0+x1)/2}" y="${h-4}" text-anchor="middle" font-family="JetBrains Mono" font-size="9" fill="${C.mute}" letter-spacing="0.08em">${cfg.xLabel}</text>`;
    if(cfg.yLabel) g+=`<text x="12" y="${(y0+y1)/2}" transform="rotate(-90 12 ${(y0+y1)/2})" text-anchor="middle" font-family="JetBrains Mono" font-size="9" fill="${C.mute}" letter-spacing="0.08em">${cfg.yLabel}</text>`;
    return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" class="chart">${g}</svg>`;
  }

  /* ============ BLUESPEAR — altitude vs time (apogee at Kármán) ============ */
  function trajectoryChart(w=560,h=320){
    const pts=[]; const N=64;
    for(let i=0;i<=N;i++){ const t=i/N;
      let alt;
      if(t<=0.6) alt = Math.sin(t/0.6*Math.PI/2);          // boost+coast to apogee
      else alt = 1 - Math.pow((t-0.6)/0.4,2)*0.95;          // descent
      pts.push([t*180, Math.max(0,alt)*108]);
    }
    return lineChart({ w,h, x:{min:0,max:180}, y:{min:0,max:115},
      xLabel:'TIME FROM IGNITION · T+ (s)', yLabel:'ALTITUDE (km)',
      yTicks:[{v:0,label:'0'},{v:25,label:'25'},{v:50,label:'50'},{v:75,label:'75'},{v:100,label:'100'}],
      xTicks:[{v:0,label:'0'},{v:45,label:'45'},{v:90,label:'90'},{v:135,label:'135'},{v:180,label:'180'}],
      hlines:[{y:100,label:'KÁRMÁN LINE · 100 km',color:C.accent2}],
      series:[{pts, color:C.accent, width:2.4, fill:'rgba(224,153,90,0.08)', len:1100, i:0}],
      markers:[{x:108,y:108,label:'APOGEE',i:6}] });
  }

  /* ============ CUBESAT — link budget waterfall ============ */
  function linkBudgetChart(w=560,h=320){
    // steps: EIRP, -free space loss, -atmos, +Rx antenna, -system, => Eb/N0 margin
    const steps=[
      ['EIRP',  +52,  C.accent2],
      ['FSPL',  -169, C.mute],
      ['ATMOS', -3,   C.mute],
      ['RX G',  +33,  C.accent2],
      ['LOSSES',-6,   C.mute],
      ['MARGIN',null, C.accent], // computed
    ];
    let running=0; const bars=[];
    steps.forEach((s,k)=>{
      if(s[1]===null){ bars.push({label:s[0], from:0, to:running, col:C.accent, total:true}); }
      else { bars.push({label:s[0], from:running, to:running+s[1], col:s[2]}); running+=s[1]; }
    });
    const w0=w,h0=h, pL=44,pR=16,pT=18,pB=42, x0=pL,x1=w0-pR,y0=h0-pB,y1=pT;
    const ymin=-8, ymax=60; // dB-ish display window (shifted)
    // remap running values into window by offset so they read nicely
    const off=8; // so margin ~ +8.5 shows
    const sy=(v)=> y0 - (v+off - ymin)/(ymax-ymin)*(y0-y1);
    const bw=(x1-x0)/bars.length*0.56;
    let g=`<rect x="${x0}" y="${y1}" width="${x1-x0}" height="${y0-y1}" fill="none" stroke="${C.rule}"/>`;
    [0,15,30,45].forEach(v=>{const yy=sy(v-off);g+=`<line x1="${x0}" y1="${num(yy)}" x2="${x1}" y2="${num(yy)}" stroke="${C.gridc}"/><text x="${x0-7}" y="${num(yy+3)}" text-anchor="end" font-family="JetBrains Mono" font-size="9" fill="${C.mute}">${v}</text>`;});
    // zero line
    const zy=sy(0-off); g+=`<line x1="${x0}" y1="${num(zy)}" x2="${x1}" y2="${num(zy)}" stroke="${C.rule}" stroke-dasharray="3 3"/>`;
    bars.forEach((b,k)=>{
      const cx=x0+(k+0.5)/bars.length*(x1-x0);
      const yA=sy(b.from), yB=sy(b.to);
      const top=Math.min(yA,yB), hgt=Math.abs(yA-yB);
      g+=`<g data-r style="--i:${k}"><rect x="${num(cx-bw/2)}" y="${num(top)}" width="${num(bw)}" height="${num(Math.max(2,hgt))}" fill="${b.col}" opacity="${b.total?0.95:0.7}"/>`;
      g+=`<text x="${num(cx)}" y="${y0+15}" text-anchor="middle" font-family="JetBrains Mono" font-size="8.5" fill="${C.mute}">${b.label}</text></g>`;
    });
    g+=`<text x="${num(x0+(5.5)/bars.length*(x1-x0))}" y="${num(sy(running-off)-8)}" text-anchor="middle" font-family="JetBrains Mono" font-size="11" fill="${C.accent}">+${num(running).toFixed(1)} dB</text>`;
    g+=`<text x="${(x0+x1)/2}" y="${h0-4}" text-anchor="middle" font-family="JetBrains Mono" font-size="9" fill="${C.mute}" letter-spacing="0.08em">DOWNLINK LINK BUDGET · UHF</text>`;
    g+=`<text x="12" y="${(y0+y1)/2}" transform="rotate(-90 12 ${(y0+y1)/2})" text-anchor="middle" font-family="JetBrains Mono" font-size="9" fill="${C.mute}" letter-spacing="0.08em">GAIN / LOSS (dB)</text>`;
    return `<svg viewBox="0 0 ${w0} ${h0}" width="${w0}" height="${h0}" class="chart">${g}</svg>`;
  }

  /* ============ L1 ROCKET — altitude + velocity vs time (OpenRocket) ============ */
  function flightSimChart(w=560,h=320){
    const altPts=[],velPts=[]; const N=60; const burn=2.2, apT=9.2, T=18;
    for(let i=0;i<=N;i++){ const t=i/N*T;
      let v;
      if(t<burn) v = (t/burn)*78;
      else v = Math.max(-26, 78 - (t-burn)*15);
      velPts.push([t, v]);
    }
    // integrate altitude roughly
    let alt=0,prev=0; for(let i=0;i<velPts.length;i++){ const t=velPts[i][0]; const v=velPts[i][1];
      if(i>0){ const dt=t-velPts[i-1][0]; alt+=Math.max(0,(v+velPts[i-1][1])/2)*dt; }
      altPts.push([t, alt]); }
    const maxAlt=Math.max(...altPts.map(p=>p[1]));
    const altN=altPts.map(p=>[p[0], p[1]/maxAlt*320]); // scale to ~320 m
    return lineChart({ w,h, x:{min:0,max:T}, y:{min:-40,max:340},
      xLabel:'TIME · T+ (s)', yLabel:'ALT (m) · VEL (m/s)',
      yTicks:[{v:0,label:'0'},{v:100,label:'100'},{v:200,label:'200'},{v:300,label:'300'}],
      xTicks:[{v:0,label:'0'},{v:6,label:'6'},{v:12,label:'12'},{v:18,label:'18'}],
      series:[
        {pts:altN, color:C.accent, width:2.2, fill:'rgba(224,153,90,0.07)', len:900, i:0},
        {pts:velPts, color:C.accent2, width:1.8, dash:'5 4', len:900, i:1},
      ],
      markers:[{x:apT,y:320,label:'APOGEE',i:6}],
      hlines:[{y:0,label:'',color:C.rule}] });
  }

  /* ============ 6-DOF SIM — quaternion components settling ============ */
  function quaternionChart(w=560,h=320){
    const series=[]; const N=80; const T=20;
    const targets=[[0.7,2.1,0.0,0.85],[0.0,1.6,0.6,-0.55],[-0.4,2.4,0.25,0.35],[0.2,1.9,0.9,-0.2]];
    const cols=[C.accent,C.accent2,'#C9C3B6','#9b8f7a'];
    const labels=['q0','q1','q2','q3'];
    targets.forEach((p,si)=>{
      const [phase,freq,damp,amp]=p; const pts=[];
      for(let i=0;i<=N;i++){ const t=i/N*T;
        const val = (si===0?0.6:0) + amp*Math.exp(-t*0.22*(1+damp))*Math.cos(freq*0.5*t+phase);
        pts.push([t, val]);
      }
      series.push({pts, color:cols[si], width:1.8, len:760, i:si, label:labels[si]});
    });
    return lineChart({ w,h, x:{min:0,max:T}, y:{min:-1.05,max:1.15},
      xLabel:'TIME · t (s)  —  QUATERNION ATTITUDE RESPONSE', yLabel:'COMPONENT',
      yTicks:[{v:-1,label:'-1'},{v:0,label:'0'},{v:1,label:'1'}],
      xTicks:[{v:0,label:'0'},{v:5,label:'5'},{v:10,label:'10'},{v:15,label:'15'},{v:20,label:'20'}],
      series });
  }

  /* ============ COMPOSITES — RF attenuation vs frequency ============ */
  function rfChart(w=560,h=320){
    const mk=(base,slope,curve)=>{ const pts=[]; const N=40;
      for(let i=0;i<=N;i++){ const f=1+i/N*11; // 1..12 GHz
        const a = base + slope*(f-1) + curve*Math.sin((f-1)/11*Math.PI);
        pts.push([f, a]); } return pts; };
    return lineChart({ w,h, x:{min:1,max:12}, y:{min:0,max:42},
      xLabel:'FREQUENCY (GHz)', yLabel:'ATTENUATION (dB)',
      yTicks:[{v:0,label:'0'},{v:10,label:'10'},{v:20,label:'20'},{v:30,label:'30'},{v:40,label:'40'}],
      xTicks:[{v:1,label:'1'},{v:4,label:'4'},{v:8,label:'8'},{v:12,label:'12'}],
      series:[
        {pts:mk(6,1.4,4), color:C.accent, width:2, len:760, i:0},      // graphene-reinforced
        {pts:mk(3,0.9,2.5), color:C.accent2, width:1.8, dash:'5 4', len:760, i:1}, // carbon baseline
        {pts:mk(1,0.35,1), color:C.mute, width:1.5, dash:'2 3', len:760, i:2},     // neat polymer
      ] });
  }

  /* ============ BLUESPEAR — avionics data-bus block diagram ============ */
  function avionicsDiagram(w=520,h=300){
    const box=(x,y,bw,bh,lab,col,i,sub)=>`<g data-r style="--i:${i}">
      <rect x="${x}" y="${y}" width="${bw}" height="${bh}" fill="none" stroke="${col}" stroke-width="1.4" class="draw" style="--len:${(bw+bh)*2};--i:${i}"/>
      <text x="${x+bw/2}" y="${y+bh/2+(sub?-3:4)}" text-anchor="middle" font-family="JetBrains Mono" font-size="10" fill="${C.fg}">${lab}</text>
      ${sub?`<text x="${x+bw/2}" y="${y+bh/2+11}" text-anchor="middle" font-family="JetBrains Mono" font-size="8" fill="${C.mute}">${sub}</text>`:''}
    </g>`;
    const line=(x1,y1,x2,y2,col,i)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col||C.rule}" stroke-width="1.3" class="draw" style="--len:${Math.hypot(x2-x1,y2-y1)+4};--i:${i}"/>`;
    const leaves=['IMU','BARO','GPS','PWR','TLM'];
    let g='';
    g+=box(190,18,140,42,'FLIGHT COMPUTER',C.accent,0,'primary control');
    g+=box(360,22,140,34,'BACKUP',C.mute,1,'independent');
    g+=line(330,40,360,40,C.rule,2);
    g+=line(260,60,260,108,C.accent,2);
    g+=line(40,108,500,108,C.accent,3);
    g+=`<text x="498" y="102" text-anchor="end" font-family="JetBrains Mono" font-size="8" fill="${C.accent}">DATA BUS</text>`;
    leaves.forEach((lab,k)=>{ const x=70+k*95;
      g+=line(x,108,x,150,C.rule,4+k);
      g+=box(x-34,150,68,34,lab,C.fgSoft,4+k);
    });
    g+=line(260,184,260,210,C.rule,9);
    g+=box(150,210,220,36,'FULL-DATA LOGGER',C.accent2,9,'50 Hz · all channels');
    return `<svg viewBox="0 0 520 300" width="${w}" height="${h}" class="chart">${g}</svg>`;
  }

  /* ============ EAL-CORE01 — network architecture diagram ============ */
  function networkDiagram(w=520,h=300){
    const box=(x,y,bw,bh,lab,col,i,sub)=>`<g data-r style="--i:${i}">
      <rect x="${x}" y="${y}" width="${bw}" height="${bh}" fill="none" stroke="${col}" stroke-width="1.4" class="draw" style="--len:${(bw+bh)*2};--i:${i}"/>
      <text x="${x+bw/2}" y="${y+bh/2+(sub?-3:4)}" text-anchor="middle" font-family="JetBrains Mono" font-size="10" fill="${C.fg}">${lab}</text>
      ${sub?`<text x="${x+bw/2}" y="${y+bh/2+11}" text-anchor="middle" font-family="JetBrains Mono" font-size="8" fill="${C.mute}">${sub}</text>`:''}
    </g>`;
    const line=(x1,y1,x2,y2,col,i,dash)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col||C.rule}" stroke-width="1.3" ${dash?`stroke-dasharray="${dash}"`:''} class="draw" style="--len:${Math.hypot(x2-x1,y2-y1)+4};--i:${i}"/>`;
    let g='';
    g+=box(40,30,120,40,'DEVICES',C.fgSoft,0,'laptop · phone');
    g+=box(210,30,120,40,'TAILNET',C.accent,1,'WireGuard mesh');
    g+=box(380,30,110,40,'FIREWALL',C.accent2,2,'deny-by-default');
    g+=line(160,50,210,50,C.accent,2,'4 3');
    g+=line(330,50,380,50,C.rule,3);
    g+=line(435,70,435,110,C.rule,4);
    g+=box(360,110,150,40,'DOCKER',C.accent,4,'bound to localhost');
    g+=line(435,150,435,180,C.rule,5);
    g+=box(300,180,210,40,'NEXTCLOUD',C.accent2,6,'MariaDB · Redis · cron');
    g+=line(300,200,200,200,C.rule,7);
    g+=box(60,180,140,40,'STORAGE',C.fgSoft,7,'live / backup split');
    g+=`<text x="40" y="262" font-family="JetBrains Mono" font-size="9" fill="${C.mute}">↳ off-Tailnet devices time out — not reachable, by design</text>`;
    return `<svg viewBox="0 0 520 300" width="${w}" height="${h}" class="chart">${g}</svg>`;
  }

  window.CHARTS = {
    trajectoryChart, linkBudgetChart, flightSimChart, quaternionChart,
    rfChart, avionicsDiagram, networkDiagram,
  };
})();
