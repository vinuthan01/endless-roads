/* Endless Roads - Phase 1 (look). Loaded by index.html via dynamic import.
   Keys: R wet road | F2 post-fx on/off | [ ] exposure.  URL ?wet=1 starts wet.
   If anything throws here, the game keeps its old renderer. */
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {SMAAPass} from 'three/addons/postprocessing/SMAAPass.js';

const VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const GRADE=`uniform sampler2D tDiffuse;uniform vec2 uSun;uniform float uAmt,uRays;varying vec2 vUv;
void main(){vec3 c=texture2D(tDiffuse,vUv).rgb;
 if(uRays>.5&&uAmt>.001){vec2 dl=(uSun-vUv)*.9/24.,uv=vUv;float il=1.;vec3 r=vec3(0.);
  for(int i=0;i<24;i++){uv+=dl;vec3 s=texture2D(tDiffuse,clamp(uv,0.,1.)).rgb;float l=dot(s,vec3(.3,.59,.11));r+=s*smoothstep(.7,2.5,l)*il;il*=.95;}
  c+=r/24.*vec3(1.,.74,.48)*uAmt*1.1;}
 float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.12);
 c=mix(c*vec3(.93,.98,1.05),c*vec3(1.06,1.,.9),smoothstep(.08,1.3,l));
 gl_FragColor=vec4(c,1.);}`;
const FINISH=`uniform sampler2D tDiffuse;uniform float uTime,uVig,uGrain,uAsp;uniform vec2 uRes;varying vec2 vUv;
float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec3 c=texture2D(tDiffuse,vUv).rgb;c=mix(c,c*c*(3.-2.*c),.18);
 vec2 q=(vUv-.5)*vec2(uAsp,1.);c*=1.-uVig*smoothstep(.35,1.05,length(q));
 c+=(hs(floor(vUv*uRes)+fract(uTime)*91.)-.5)*uGrain*(1.-.5*dot(c,vec3(.33)));
 gl_FragColor=vec4(c,1.);}`;
const NOISE=`float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}`;

function initLook(er){
 const {renderer,scene,camera,sun,hemi,sky,road,terrain,rt,sunDir}=er,UT={value:0};
 let opts={wet:0};try{Object.assign(opts,JSON.parse(localStorage.getItem('er_fx')||'{}'))}catch(e){}
 if(/[?&]wet=1/.test(location.search))opts.wet=1;
 const POST=/[?&]fx=1/.test(location.search); /* glow/bloom effects only with ?fx=1 */

 /* 1. HDRI-style reflections: bake the game's own sunset sky into an environment map */
 let envTex=null;if(POST){const es=new THREE.Scene(),sd=sky.material.uniforms.sd.value,keep=sd.clone();es.add(new THREE.Mesh(sky.geometry,sky.material));sd.set(0,-1,0);envTex=new THREE.PMREMGenerator(renderer).fromScene(es,0,.1,4000).texture;sd.copy(keep)}

 /* 2. wind (instanced foliage) + moving cloud shadows (ground + road), via shader patch */
 function patch(m,key,wk,wa,shadow){
  m.onBeforeCompile=s=>{s.uniforms.uTime=UT;
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uTime;varying vec3 vWP;')
    .replace('#include <begin_vertex>',`#include <begin_vertex>
#ifdef USE_INSTANCING
if(${wa}>0.){vec3 ip=vec3(instanceMatrix[3]);float ph=uTime*1.6+ip.x*.21+ip.z*.17,wh=clamp(position.y*${wk},0.,1.);wh*=wh;
transformed.x+=(sin(ph)+.5*sin(ph*2.3+1.))*${wa}*wh;transformed.z+=.6*cos(ph*.8)*${wa}*wh;}
#endif
vWP=(modelMatrix*vec4(transformed,1.)).xyz;`);
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uTime;varying vec3 vWP;'+NOISE)
    .replace('#include <color_fragment>','#include <color_fragment>\n'+(shadow?'float cs=vn(vWP.xz*.0035+uTime*vec2(.012,.007))*.65+vn(vWP.xz*.011)*.35;diffuseColor.rgb*=1.-.32*smoothstep(.5,.78,cs);':''))};
  m.customProgramCacheKey=()=>key;m.needsUpdate=true}
 if(POST){patch(terrain.material,'p1t','1.','0.',1);patch(road.material,'p1r','1.','0.',1)}
 patch(er.grass.material,'p1g','1.2','.22');patch(er.farG.material,'p1f','1.2','.12');
 patch(er.pines.material,'p1p','.14','.35');patch(er.bushes.material,'p1b','.2','.25');
 patch(er.stems.material,'p1s','2.','.06');patch(er.heads.material,'p1h','2.','.06');
 if(POST)for(const m of[terrain.material,er.pines.material,er.bushes.material,er.grass.material,er.farG.material]){m.envMap=envTex;m.envMapIntensity=.3}

 /* 3. PBR asphalt: cracks + oil stains in colour, roughness map (tyre lanes polished), normal map */
 const N=512,rnd=(()=>{let a=1234567;return()=>{a=(a*1664525+1013904223)>>>0;return a/4294967296}})(),c01=x=>Math.min(1,Math.max(0,x));
 const cr=[];for(let k=0;k<16;k++){let x=30+rnd()*450;if(x>228&&x<284)x+=60;let y=rnd()*N,a=(rnd()<.5?1.57:-1.57)+(rnd()-.5)*1.2;const p=[[x,y]];
  for(let i=0,n=18+rnd()*40|0;i<n;i++){a+=(rnd()-.5)*.9;x+=Math.cos(a)*(5+rnd()*8);y+=Math.sin(a)*(5+rnd()*8);p.push([x,y])}cr.push(p)}
 const stroke=(q,st,w)=>{q.strokeStyle=st;q.lineWidth=w;q.lineCap='round';for(const p of cr){q.beginPath();p.forEach((t,i)=>i?q.lineTo(t[0],t[1]):q.moveTo(t[0],t[1]));q.stroke()}};
 const cq=rt.image.getContext('2d');stroke(cq,'rgba(6,6,8,.85)',1.4);
 for(let i=0;i<24;i++){const x=40+rnd()*430,y=rnd()*N,r=10+rnd()*30,g=cq.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(0,0,0,.22)');g.addColorStop(1,'rgba(0,0,0,0)');cq.fillStyle=g;cq.fillRect(x-r,y-r,r*2,r*2)}
 rt.needsUpdate=true;
 const mc=document.createElement('canvas');mc.width=mc.height=N;const mq=mc.getContext('2d');mq.fillStyle='#fff';mq.fillRect(0,0,N,N);stroke(mq,'#000',2);
 const cm=mq.getImageData(0,0,N,N).data,h=new Float32Array(N*N),G=64,gv=Float32Array.from({length:G*G},rnd),LN=[[70,96],[110,136],[400,426],[440,466]];
 const vnz=(x,y)=>{const fx=x/N*G,fy=y/N*G,i=fx|0,j=fy|0,u=fx-i,v=fy-j,a=gv[j*G+i],b=gv[j*G+(i+1)%G],c=gv[((j+1)%G)*G+i],d=gv[((j+1)%G)*G+(i+1)%G];return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v};
 const rd=new Uint8ClampedArray(N*N*4),nd=new Uint8ClampedArray(N*N*4);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,ck=1-cm[i*4]/255,ln=LN.some(l=>x>l[0]&&x<l[1])?1:0,gr=rnd()*.7+vnz(x,y)*.6;
  h[i]=gr*(ln?.45:1)-ck*2.2;const r=c01(.8+(gr-.65)*.3-ln*.25+ck*.2)*255;rd[i*4]=rd[i*4+1]=rd[i*4+2]=r;rd[i*4+3]=255}
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const nx=(h[y*N+(x+N-1)%N]-h[y*N+(x+1)%N])*1.6,ny=(h[((y+1)%N)*N+x]-h[((y+N-1)%N)*N+x])*1.6,l=Math.hypot(nx,ny,1),i=(y*N+x)*4;
  nd[i]=(nx/l*.5+.5)*255;nd[i+1]=(ny/l*.5+.5)*255;nd[i+2]=(1/l*.5+.5)*255;nd[i+3]=255}
 const tex=d=>{const c=document.createElement('canvas');c.width=c.height=N;c.getContext('2d').putImageData(new ImageData(d,N,N),0,0);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=renderer.capabilities.getMaxAnisotropy();return t};
 const rm=road.material;rm.normalMap=tex(nd);rm.normalScale.set(.5,.5);rm.roughnessMap=tex(rd);if(POST)rm.envMap=envTex;rm.needsUpdate=true;
 function wet(w){opts.wet=w?1:0;rm.roughness=w?.4:1;rm.clearcoat=w?1:.5;rm.clearcoatRoughness=w?.03:.2;rm.envMapIntensity=POST?(w?1.6:.6):(w?.9:.4);rm.color.setScalar(w?.55:1);
  try{localStorage.setItem('er_fx',JSON.stringify(opts))}catch(e){}}
 wet(opts.wet);

 /* 4. lighting tweak (warm key, cool fill) */
 if(POST){sun.color.set(0xffbe80);sun.intensity=2.6;hemi.intensity=.85}

 /* 5. post-processing: bloom -> sun rays + grade (HDR) -> tone map -> vignette/grain -> SMAA */
 if(!POST){addEventListener('keydown',e=>{if(e.key==='r'||e.key==='R')wet(!opts.wet)});window.__fx={wet,tier:0,ms:0};return null}
 const size=new THREE.Vector2();renderer.getSize(size);let pr=renderer.getPixelRatio(),cw=size.x,ch=size.y;
 const comp=new EffectComposer(renderer);comp.setPixelRatio(pr);comp.setSize(cw,ch);
 const bloom=new UnrealBloomPass(new THREE.Vector2(cw/2,ch/2),.2,.5,1.6);
 const mkPass=(u,f)=>new ShaderPass(new THREE.ShaderMaterial({uniforms:Object.assign({tDiffuse:{value:null}},u),vertexShader:VS,fragmentShader:f}));
 const grade=mkPass({uSun:{value:new THREE.Vector2(.5,.5)},uAmt:{value:0},uRays:{value:1}},GRADE);
 const finish=mkPass({uTime:UT,uVig:{value:.35},uGrain:{value:.035},uAsp:{value:1},uRes:{value:new THREE.Vector2(cw,ch)}},FINISH);
 comp.addPass(new RenderPass(scene,camera));comp.addPass(bloom);comp.addPass(grade);comp.addPass(new OutputPass());comp.addPass(finish);comp.addPass(new SMAAPass(1,1));

 /* auto quality: if frames stay slow, drop rays -> bloom -> all post-fx */
 let tier=3,ema=16,slow=0,last=performance.now(),on=true;const _v=new THREE.Vector3(),_d=new THREE.Vector3();
 window.__fx={get tier(){return tier},get ms(){return ema},wet};
 addEventListener('keydown',e=>{const k=e.key;
  if(k==='r'||k==='R')wet(!opts.wet);
  else if(k==='F2'){on=!on;e.preventDefault()}
  else if(k==='['||k===']'){renderer.toneMappingExposure=THREE.MathUtils.clamp(renderer.toneMappingExposure+(k===']'?.05:-.05),.4,2);console.info('exposure',renderer.toneMappingExposure.toFixed(2))}});
 return function render(){
  const now=performance.now(),dt=now-last;last=now;UT.value=now/1000;if(dt<250)ema+=(dt-ema)*.05;
  if(er.lowQ||!on||tier===0){renderer.render(scene,camera);return}
  if(ema>27){if(++slow>150){slow=0;ema=16;tier--;console.info('fx tier ->',tier)}}else slow=0;
  renderer.getSize(size);const p=renderer.getPixelRatio();
  if(p!==pr||size.x!==cw||size.y!==ch){pr=p;cw=size.x;ch=size.y;comp.setPixelRatio(pr);comp.setSize(cw,ch)}
  bloom.enabled=tier>=2;grade.uniforms.uRays.value=tier>=3?1:0;
  _v.copy(camera.position).addScaledVector(sunDir,1000).project(camera);camera.getWorldDirection(_d);
  grade.uniforms.uSun.value.set(_v.x*.5+.5,_v.y*.5+.5);grade.uniforms.uAmt.value=THREE.MathUtils.smoothstep(_d.dot(sunDir),.15,.7);
  finish.uniforms.uAsp.value=cw/ch;finish.uniforms.uRes.value.set(cw*pr,ch*pr);
  comp.render()}}

/* ===== garage, music, gameplay ===== */
/* Endless Roads - Phases 2-4 (garage, audio, gameplay). All original, procedural, no assets.
   Keys: T rain | G garage | everything else as before. Fails safe: game works without this file. */
const $=id=>document.getElementById(id),clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),ls=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v}catch(e){return d}},sv=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const CARS=[['sport','Sprint GT',0],['hatch','City Hatch',0],['sedan','Road Sedan',0],['suv','Trail SUV',2],['muscle','Thunder V8',4],['pickup','Rough Pickup',6],['super','Apex One',10]];
const BONUS=1; /* seconds taken off your time for every near miss */
const doneLevels=()=>{try{return Object.keys(JSON.parse(ls('er_times','{}'))||{}).length}catch(e){return 0}};
const css=document.createElement('style');css.textContent=`#nm{position:fixed;top:128px;left:50%;transform:translateX(-50%);font:800 20px var(--f1);color:#FACC15;text-shadow:0 2px 10px #000;opacity:0;transition:opacity .25s;pointer-events:none;white-space:nowrap;z-index:6}
#sc{position:fixed;top:116px;left:50%;transform:translateX(-50%);font:600 11px var(--f1);letter-spacing:.1em;opacity:.85;text-shadow:0 2px 8px #000b;pointer-events:none}
body:not(.play) #sc,body:not(.play) #nm{display:none}
.fxc{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:4}
#gar .cards{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;max-width:560px}
#gar .cd{width:150px;padding:14px 8px;border-radius:16px;border:1px solid var(--line);background:var(--glass);font:700 13px var(--f2)}
#gar .cd.on{border-color:var(--amber);box-shadow:0 0 14px rgba(250,204,21,.5)}#gar .cd.lk{opacity:.45}`;document.head.appendChild(css);

function initExtras(er){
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
 const gm=new THREE.MeshBasicMaterial({color:0x66e0ff,transparent:true,opacity:.25,depthWrite:false}),gg=er.car.clone(true);gg.traverse(m=>{if(m.isMesh){m.material=gm;m.castShadow=false}});gg.rotation.set(0,0,0);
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
    if(p!==undefined&&p>0&&rel<=0&&Math.abs(tl.d-o.d)<3.4&&tl.v>14){combo=Math.min(combo+1,9);comboT=3;const pts=Math.round(50*combo*clamp(tl.v/30,.5,3));score+=pts;er.bonus&&er.bonus(BONUS);nm.textContent='NEAR MISS x'+combo+'  +'+pts+'  -'+BONUS+'s';nm.style.opacity=1;nmT=1.2}}
   comboT-=dt;if(comboT<=0)combo=0;nmT-=dt;if(nmT<=0)nm.style.opacity=0;sc.textContent='SCORE '+score}
  /* ghost record / playback */
  if(pl&&(lastS!=='play'||tl.s<3&&el>1)){if(lastS!=='play'||tl.s<3){rec=[];el=0;acc=0;score=0;combo=0;lvl=tl.level;gst=loadG(lvl)}}
  if(pl){el+=dt;acc+=dt;if(acc>=.1){acc-=.1;rec.push(Math.round(tl.s*10),Math.round(tl.d*100))}
   if(gst&&gst.p.length>3){const f=el/.1,i=Math.floor(f)*2;if(i+3<gst.p.length){const t=f-Math.floor(f),s=(gst.p[i]+(gst.p[i+2]-gst.p[i])*t)/10,d=(gst.p[i+1]+(gst.p[i+3]-gst.p[i+1])*t)/100,a=er.pos(s,d),b=er.pos(s+1,d);gw.position.set(a[0],a[1],a[2]);gw.rotation.y=Math.atan2(-(b[0]-a[0]),-(b[2]-a[2]));gw.visible=Math.abs(s-tl.s)>8}else gw.visible=false}else gw.visible=false}else gw.visible=false;
  if(tl.state==='won'&&lastS==='play'&&rec.length>20){const old=loadG(lvl);if(!old||el<old.t)sv('er_ghost_'+lvl,JSON.stringify({t:+el.toFixed(2),p:rec}))}
  lastS=tl.state}
 frame()}

/* ===== one entry point: look + garage/audio/gameplay ===== */
export function init(er){let r=null;try{r=initLook(er)}catch(e){console.warn('Look effects off:',e)}try{initExtras(er)}catch(e){console.warn('Extras off:',e)}return r}
