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

export function init(er){
 const {renderer,scene,camera,sun,hemi,sky,road,terrain,rt,sunDir}=er,UT={value:0};
 let opts={wet:0};try{Object.assign(opts,JSON.parse(localStorage.getItem('er_fx')||'{}'))}catch(e){}
 if(/[?&]wet=1/.test(location.search))opts.wet=1;

 /* 1. HDRI-style reflections: bake the game's own sunset sky into an environment map */
 const es=new THREE.Scene();es.add(new THREE.Mesh(sky.geometry,sky.material));
 const envTex=new THREE.PMREMGenerator(renderer).fromScene(es,0,.1,4000).texture;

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
 patch(terrain.material,'p1t','1.','0.',1);patch(road.material,'p1r','1.','0.',1);
 patch(er.grass.material,'p1g','1.2','.22');patch(er.farG.material,'p1f','1.2','.12');
 patch(er.pines.material,'p1p','.14','.35');patch(er.bushes.material,'p1b','.2','.25');
 patch(er.stems.material,'p1s','2.','.06');patch(er.heads.material,'p1h','2.','.06');
 for(const m of[terrain.material,er.pines.material,er.bushes.material,er.grass.material,er.farG.material]){m.envMap=envTex;m.envMapIntensity=.3}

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
 const rm=road.material;rm.normalMap=tex(nd);rm.normalScale.set(.7,.7);rm.roughnessMap=tex(rd);rm.envMap=envTex;rm.needsUpdate=true;
 function wet(w){opts.wet=w?1:0;rm.roughness=w?.4:1;rm.clearcoat=w?1:.25;rm.clearcoatRoughness=w?.03:.14;rm.envMapIntensity=w?1.6:.6;rm.color.setScalar(w?.55:1);
  try{localStorage.setItem('er_fx',JSON.stringify(opts))}catch(e){}}
 wet(opts.wet);

 /* 4. lighting tweak (warm key, cool fill) */
 sun.color.set(0xffbe80);sun.intensity=2.9;hemi.intensity=.85;

 /* 5. post-processing: bloom -> sun rays + grade (HDR) -> tone map -> vignette/grain -> SMAA */
 const size=new THREE.Vector2();renderer.getSize(size);let pr=renderer.getPixelRatio(),cw=size.x,ch=size.y;
 const comp=new EffectComposer(renderer);comp.setPixelRatio(pr);comp.setSize(cw,ch);
 const bloom=new UnrealBloomPass(new THREE.Vector2(cw/2,ch/2),.35,.7,1);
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
