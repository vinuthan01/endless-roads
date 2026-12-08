/* Endless Roads - Phases 2-4 (garage, audio, gameplay). All original, procedural, no assets.
   Keys: T rain | G garage | everything else as before. Fails safe: game works without this file. */
import * as THREE from 'three';
const $=id=>document.getElementById(id),clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),ls=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v}catch(e){return d}},sv=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const CARS=[['sport','Sprint GT',0],['hatch','City Hatch',0],['sedan','Road Sedan',0],['suv','Trail SUV',2],['muscle','Thunder V8',4],['pickup','Rough Pickup',6],['super','Apex One',10]];
const doneLevels=()=>{try{return Object.keys(JSON.parse(ls('er_times','{}'))||{}).length}catch(e){return 0}};
const css=document.createElement('style');css.textContent=`#nm{position:fixed;top:128px;left:50%;transform:translateX(-50%);font:800 20px var(--f1);color:#FACC15;text-shadow:0 2px 10px #000;opacity:0;transition:opacity .25s;pointer-events:none;white-space:nowrap;z-index:6}
#sc{position:fixed;top:116px;left:50%;transform:translateX(-50%);font:600 11px var(--f1);letter-spacing:.1em;opacity:.85;text-shadow:0 2px 8px #000b;pointer-events:none}
body:not(.play) #sc,body:not(.play) #nm{display:none}
.fxc{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:4}
#gar .cards{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;max-width:560px}
#gar .cd{width:150px;padding:14px 8px;border-radius:16px;border:1px solid var(--line);background:var(--glass);font:700 13px var(--f2)}
#gar .cd.on{border-color:var(--amber);box-shadow:0 0 14px rgba(250,204,21,.5)}#gar .cd.lk{opacity:.45}`;document.head.appendChild(css);

export function init(er){
 const {scene,renderer}=er,VOLS=[0,.25,.5,.85];let mac=null,mus=null,sfx=null,mvol=+ls('er_music','2'),nb=null;
 /* ================= PHASE 3: music (original, procedural) + engine layers ================= */
 const mf=m=>440*2**((m-69)/12),CH=[[57,60,64],[53,57,60],[48,52,55],[55,59,62]],BS=[45,41,36,43],ARP=[0,1,2,1,2,1,0,2];
 function audio(){if(mac)return;try{mac=new(window.AudioContext||window.webkitAudioContext)();const cm=mac.createDynamicsCompressor();cm.connect(mac.destination);
  mus=mac.createGain();mus.gain.value=VOLS[mvol];mus.connect(cm);sfx=mac.createGain();sfx.gain.value=1;sfx.connect(cm);
  const dl=mac.createDelay(1);dl.delayTime.value=.45;const fb=mac.createGain();fb.gain.value=.35;const dg=mac.createGain();dg.gain.value=.4;dl.connect(fb);fb.connect(dl);dl.connect(dg);dg.connect(mus);mus.dl=dl;
  nb=mac.createBuffer(1,mac.sampleRate*2,mac.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  startMusic();startLayers()}catch(e){mac=null}}
 const note=(f,t,dur,g,type,dest,send)=>{const o=mac.createOscillator(),a=mac.createGain();o.type=type;o.frequency.value=f;a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+.02);a.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(a);a.connect(dest||mus);if(send)a.connect(mus.dl);o.start(t);o.stop(t+dur+.05)};
 const noise=(t,dur,f,g,type)=>{const s=mac.createBufferSource();s.buffer=nb;const fl=mac.createBiquadFilter();fl.type=type;fl.frequency.value=f;const a=mac.createGain();a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(fl);fl.connect(a);a.connect(mus);s.start(t,Math.random());s.stop(t+dur+.05)};
 function startMusic(){const bpm=102,sp=60/bpm/4;let step=0,next=mac.currentTime+.1;
  setInterval(()=>{if(!mac)return;while(next<mac.currentTime+.35){const bar=(step>>4)%4,st=step&15,c=CH[bar],t=next;
    if(st===0)for(const m of c)note(mf(m),t,sp*15,.05,'triangle');
    if(st===0||st===8||st===10){const o=mac.createOscillator(),a=mac.createGain();o.frequency.setValueAtTime(130,t);o.frequency.exponentialRampToValueAtTime(42,t+.14);a.gain.setValueAtTime(.45,t);a.gain.exponentialRampToValueAtTime(.001,t+.18);o.connect(a);a.connect(mus);o.start(t);o.stop(t+.2)}
    if(st%2===0)noise(t,.04,7000,st%4===2?.07:.035,'highpass');
    if(st===4||st===12)noise(t,.12,1800,.06,'bandpass');
    if(st===0||st===6||st===8||st===12)note(mf(BS[bar]),t,sp*3.5,.22,'triangle');
    if(st%2===0||st===15){const k=ARP[(st>>1)%8],oct=(step>>6)%2?24:12;note(mf(c[k%3]+oct),t,.5,.07,'triangle',null,1)}
    next+=sp;step++}},100)}
 const lay={};let prevUp=false;
 function startLayers(){const mk=(type,f,q)=>{const s=mac.createBufferSource();s.buffer=nb;s.loop=true;const fl=mac.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=mac.createGain();g.gain.value=0;s.connect(fl);fl.connect(g);g.connect(sfx);s.start();return{fl,g}};
  lay.scr=mk('bandpass',1700,9);lay.wnd=mk('bandpass',700,.5);
  const o=mac.createOscillator(),g=mac.createGain();o.type='sine';g.gain.value=0;o.connect(g);g.connect(sfx);o.start();lay.tb={o,g}}
 setInterval(()=>{if(!mac)return;const tl=er.tel,T=mac.currentTime,sv0=VOLS[+(($('o5')||{}).value||2)]??.4,paused=$('pz')&&$('pz').style.display==='flex',pl=tl.state==='play';
  mus.gain.setTargetAtTime(paused?VOLS[mvol]*.25:VOLS[mvol]*(document.body.classList.contains('play')?(tl.dead?.3:.7):1),T,.3);
  sfx.gain.setTargetAtTime(sv0*(paused?0:1),T,.1);if(!lay.scr)return;
  const sk=pl&&tl.v>18?clamp(Math.abs(tl.steer)*tl.v/38-.55,0,1)+(tl.dn&&tl.v>30?.5:0):0;lay.scr.g.gain.setTargetAtTime(clamp(sk,0,1)*.07,T,.05);lay.scr.fl.frequency.setTargetAtTime(1400+tl.v*10,T,.1);
  lay.wnd.g.gain.setTargetAtTime(pl?Math.pow(clamp(tl.v/tl.vmax,0,1.2),2)*.05:0,T,.15);lay.wnd.fl.frequency.setTargetAtTime(300+tl.v*12,T,.1);
  lay.tb.o.frequency.setTargetAtTime(1500+tl.v*40,T,.1);lay.tb.g.gain.setTargetAtTime(pl&&tl.up&&tl.v>8?clamp(tl.v/tl.vmax,0,1)*.012:0,T,.1);
  if(prevUp&&!tl.up&&tl.v>20&&pl){const s=mac.createBufferSource();s.buffer=nb;const f=mac.createBiquadFilter();f.type='highpass';f.frequency.value=2500;const a=mac.createGain();a.gain.setValueAtTime(.08*sv0,T);a.gain.exponentialRampToValueAtTime(.001,T+.35);s.connect(f);f.connect(a);a.connect(sfx);s.start(T,Math.random());s.stop(T+.4)}
  prevUp=tl.up},50);
 for(const ev of['pointerdown','keydown'])addEventListener(ev,function f(){audio();if(mac&&mac.state==='suspended')mac.resume()});
 /* music settings row (separate from effects volume) */
 const grp=document.createElement('div');grp.className='grp';grp.innerHTML='<span class="lab">MUSIC</span><div class="seg" id="mseg"><button data-v="0">Off</button><button data-v="1">Low</button><button data-v="2">Medium</button><button data-v="3">High</button></div>';
 const sets=$('sets');sets.insertBefore(grp,sets.querySelector('.keys'));
 const msync=()=>grp.querySelectorAll('button').forEach(b=>b.classList.toggle('on',+b.dataset.v===mvol));
 grp.querySelectorAll('button').forEach(b=>b.onclick=()=>{mvol=+b.dataset.v;sv('er_music',mvol);msync();audio()});msync();

 /* ================= PHASE 2: garage + unlockable cars (applies after reload) ================= */
 const gar=document.createElement('div');gar.id='gar';gar.className='ov';document.body.appendChild(gar);
 function drawGar(){const cur=er.CT,n=doneLevels();gar.innerHTML='<h2>GARAGE</h2><div class="lab">'+n+' LEVELS FINISHED · PICK A CAR</div><div class="cards"></div><button id="gx" class="fsb">✕ CLOSE</button>';
  const box=gar.querySelector('.cards');for(const[k,nm,need]of CARS){const b=document.createElement('button'),lk=n<need;b.className='cd'+(k===cur?' on':'')+(lk?' lk':'');b.innerHTML=nm+'<br><small>'+(lk?'🔒 finish '+need+' levels':k===cur?'✔ selected':'tap to use')+'</small>';
   b.onclick=()=>{if(lk||k===cur)return;sv('er_car',k);location.reload()};box.appendChild(b)}$('gx').onclick=()=>{gar.style.display='none'}}
 const gb=document.createElement('button');gb.className='fsb';gb.textContent='🚗 Garage';gb.onclick=()=>{drawGar();gar.style.display='flex'};$('btnrow').appendChild(gb);
 const db=document.createElement('button');db.className='fsb';db.textContent='📅 Daily Challenge';const dt0=new Date();db.onclick=()=>{$('lv').value=20+((dt0.getFullYear()*372+dt0.getMonth()*31+dt0.getDate())%60);$('go').click()};$('btnrow').appendChild(db);

 /* ================= PHASE 4: speed lines, rain, near-miss combo, ghost ================= */
 const mkC=()=>{const c=document.createElement('canvas');c.className='fxc';document.body.appendChild(c);return c},sl=mkC(),rn=mkC(),sq=sl.getContext('2d'),rq=rn.getContext('2d');
 let rain=false;const drops=Array.from({length:160},()=>({x:Math.random(),y:Math.random(),l:.02+Math.random()*.03,s:.8+Math.random()*.6}));
 addEventListener('keydown',e=>{if(e.key==='t'||e.key==='T'){rain=!rain;window.__fx&&window.__fx.wet&&window.__fx.wet(rain)}
  if(e.key==='g'||e.key==='G'){if(!document.body.classList.contains('play')){drawGar();gar.style.display=gar.style.display==='flex'?'none':'flex'}}});
 const nm=document.createElement('div'),sc=document.createElement('div');nm.id='nm';sc.id='sc';document.body.append(nm,sc);
 let score=0,combo=0,comboT=0,nmT=0;const prev=new WeakMap();
 /* ghost: your best run per level, saved as er_ghost_<level> */
 const gm=new THREE.MeshBasicMaterial({color:0x66e0ff,transparent:true,opacity:.35,depthWrite:false}),gg=er.car.clone(true);gg.traverse(m=>{if(m.isMesh){m.material=gm;m.castShadow=false}});gg.rotation.set(0,0,0);
 const gw=new THREE.Group();gw.add(gg);gw.visible=false;scene.add(gw);
 let rec=[],gst=null,el=0,lastS='menu',acc=0,lvl=0,last=performance.now();
 const loadG=l=>{try{return JSON.parse(ls('er_ghost_'+l,'null'))}catch(e){return null}};
 function frame(){requestAnimationFrame(frame);const now=performance.now(),dt=Math.min((now-last)/1000,.1);last=now;const tl=er.tel,W=innerWidth,Hh=innerHeight,low=er.lowQ;
  if(sl.width!==W||sl.height!==Hh){sl.width=rn.width=W;sl.height=rn.height=Hh}
  /* speed lines */
  sq.clearRect(0,0,W,Hh);const k=clamp(tl.v/tl.vmax-.55,0,1);if(!low&&k>0&&tl.state==='play'){sq.strokeStyle='rgba(255,255,255,'+(.05+k*.2)+')';sq.lineWidth=1.5;const cx=W/2,cy=Hh*.5;
   for(let i=0;i<34;i++){const a=Math.random()*6.283,r0=.42+Math.random()*.2,r1=r0+.1+k*.2*Math.random(),m=Math.max(W,Hh);sq.beginPath();sq.moveTo(cx+Math.cos(a)*r0*m,cy+Math.sin(a)*r0*m);sq.lineTo(cx+Math.cos(a)*r1*m,cy+Math.sin(a)*r1*m);sq.stroke()}}
  /* rain */
  rq.clearRect(0,0,W,Hh);if(rain&&!low){rq.strokeStyle='rgba(200,215,235,.4)';rq.lineWidth=1;rq.beginPath();for(const d of drops){d.y+=dt*d.s*1.6;d.x-=dt*.1*d.s;if(d.y>1){d.y=-.05;d.x=Math.random()*1.2}if(d.x<0)d.x+=1;const x=d.x*W,y=d.y*Hh;rq.moveTo(x,y);rq.lineTo(x-d.l*W*.08,y+d.l*Hh*1.6)}rq.stroke()}
  /* near miss: a car you pass within ~3.4 m sideways */
  const pl=tl.state==='play';if(pl){for(const o of tl.traffic){const rel=o.s-tl.s,p=prev.get(o);prev.set(o,rel);
    if(p!==undefined&&p>0&&rel<=0&&Math.abs(tl.d-o.d)<3.4&&tl.v>14){combo=Math.min(combo+1,9);comboT=3;const pts=Math.round(50*combo*clamp(tl.v/30,.5,3));score+=pts;nm.textContent='NEAR MISS x'+combo+'  +'+pts;nm.style.opacity=1;nmT=1.2}}
   comboT-=dt;if(comboT<=0)combo=0;nmT-=dt;if(nmT<=0)nm.style.opacity=0;sc.textContent='SCORE '+score}
  /* ghost record / playback */
  if(pl&&(lastS!=='play'||tl.s<3&&el>1)){if(lastS!=='play'||tl.s<3){rec=[];el=0;acc=0;score=0;combo=0;lvl=tl.level;gst=loadG(lvl)}}
  if(pl){el+=dt;acc+=dt;if(acc>=.1){acc-=.1;rec.push(Math.round(tl.s*10),Math.round(tl.d*100))}
   if(gst&&gst.p.length>3){const f=el/.1,i=Math.floor(f)*2;if(i+3<gst.p.length){const t=f-Math.floor(f),s=(gst.p[i]+(gst.p[i+2]-gst.p[i])*t)/10,d=(gst.p[i+1]+(gst.p[i+3]-gst.p[i+1])*t)/100,a=er.pos(s,d),b=er.pos(s+1,d);gw.position.set(a[0],a[1],a[2]);gw.rotation.y=Math.atan2(-(b[0]-a[0]),-(b[2]-a[2]));gw.visible=true}else gw.visible=false}else gw.visible=false}else gw.visible=false;
  if(tl.state==='won'&&lastS==='play'&&rec.length>20){const old=loadG(lvl);if(!old||el<old.t)sv('er_ghost_'+lvl,JSON.stringify({t:+el.toFixed(2),p:rec}))}
  lastS=tl.state}
 frame()}
