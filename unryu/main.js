'use strict';
{
const $=i=>document.getElementById(i),root=document.documentElement,mobile=matchMedia('(pointer:coarse)').matches;
let scale=CFG.scale||(mobile?min(devicePixelRatio||1,1.2):min(devicePixelRatio||1,1.1)),paused=false,running=false;
const size=()=>{R.size(innerWidth,innerHeight,scale);CAM.cut=2};
const wait=()=>new Promise(r=>CFG.hold?r():setTimeout(r,0)),bar=(p,t)=>{$('bar').style.width=round(p*100)+'%';if(t)$('step').textContent=t};
const mode=m=>{G.mode=m;root.dataset.mode=m},label=()=>{$('auto').textContent=G.auto?'操縦する':'おまかせ';root.classList.toggle('auto',G.auto)};
const begin=a=>{SND.start();G.auto=a;CAM.shot=-1;CAM.cut=2;if(!a)CAM.first=undefined;mode('fly');label();heaven(R.sk[R.cur].key);if(!a)hint()};
$('fly').onclick=()=>begin(false);$('watch').onclick=()=>begin(true);
$('auto').onclick=()=>{G.auto=!G.auto;CAM.shot=-1;CAM.cut=2;if(!G.auto){CAM.first=undefined;hint()}label()};
$('snd').onclick=()=>{SND.set(!SND.on);$('snd').textContent=SND.on?'音 入':'音 切';$('snd').setAttribute('aria-pressed',SND.on)};
$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'再開':'停止';if(SND.ctx)paused?SND.ctx.suspend():SND.ctx.resume()};
let hints=0;const hint=()=>{if(hints++>1)return;const h=$('hint');h.textContent=mobile?'なぞって向きを変える\n鳥居をくぐると天が変わる':'矢印キーで飛行　スペースで加速　Fで咆哮\n鳥居をくぐると天が変わる';h.classList.add('on');setTimeout(()=>h.classList.remove('on'),7000)};
$('road').innerHTML=SKY.map((s,i)=>`<i id="k-${i}">${s.name}</i>`).join('');
const heaven=i=>{const e=$('heaven');$('hk').textContent=SKY[i].name;$('hr').textContent=SKY[i].kana;e.classList.remove('on');void e.offsetWidth;e.classList.add('on');for(let k=0;k<5;k++)$('k-'+k).classList.toggle('on',k===i)};
window.UI={heaven};
addEventListener('click',e=>{if(e.detail>0&&e.target.tagName==='BUTTON')e.target.blur()});
/* touch stick, buttons, keys */
{let id=null,ox=0,oy=0;const st=$('stick'),kn=$('knob');cv.addEventListener('pointerdown',e=>{if(G.mode!=='fly'||G.auto||id!==null)return;id=e.pointerId;ox=e.clientX;oy=e.clientY;st.style.transform=`translate(${ox}px,${oy}px)`;st.classList.add('on');try{cv.setPointerCapture(id)}catch(_){}});
 cv.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;let x=(e.clientX-ox)/62,y=(e.clientY-oy)/62;const l=hypot(x,y);if(l>1.2){ox+=(x-x/l*1.2)*62;oy+=(y-y/l*1.2)*62;st.style.transform=`translate(${ox}px,${oy}px)`}x=clamp(x,-1,1);y=clamp(y,-1,1);const c=v=>abs(v)<.08?0:sign(v)*pow((abs(v)-.08)/.92,1.35);INP.x=c(x);INP.y=-c(y);kn.style.transform=`translate(${x*36}px,${y*36}px)`});
 const up=e=>{if(e.pointerId!==id)return;id=null;INP.x=INP.y=0;st.classList.remove('on');kn.style.transform=''};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
 const b=$('boost');const on=v=>e=>{G.boost=v;b.classList.toggle('on',v);if(v)try{b.setPointerCapture(e.pointerId)}catch(_){}};b.addEventListener('pointerdown',on(true));for(const k of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(k,on(false));b.addEventListener('contextmenu',e=>e.preventDefault());$('roar').addEventListener('pointerdown',()=>G.roar());$('roar').addEventListener('click',e=>{if(e.detail===0)G.roar()});
 const K={},map={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d',Space:'b',ShiftLeft:'b'},kx=()=>{INP.x=(K.r?1:0)-(K.l?1:0);INP.y=(K.u?1:0)-(K.d?1:0);G.boost=!!K.b};
 addEventListener('keydown',e=>{if(G.mode!=='fly')return;const k=map[e.code];if(k&&!(e.code==='Space'&&document.activeElement?.tagName==='BUTTON')){K[k]=1;kx();e.preventDefault()}else if(e.code==='KeyF')G.roar()});addEventListener('keyup',e=>{const k=map[e.code];if(k&&K[k]){K[k]=0;kx()}});addEventListener('blur',()=>{for(const k in K)K[k]=0;kx()})}
/* a small gate mark that points the way */
const mark=()=>{const m=$('mark');if(G.mode!=='fly'||!R.pVP){m.style.opacity=0;return}const I=G.gateInfo(G.n),p=sub([D.pos[0]+I.dx,96,D.pos[2]+I.dz],CAM.out.p),V=R.pVP,w=V[3]*p[0]+V[7]*p[1]+V[11]*p[2]+V[15],q=M4.pt(V,p);let x=q[0]/w,y=q[1]/w;const off=w<0||abs(x)>.86||abs(y)>.80;if(w<0){x=-x;y=-y;const l=max(abs(x),abs(y),1e-3);x/=l;y/=l}x=clamp(x,-.80,.80);y=clamp(y,-.30,.66);m.style.opacity=G.auto?0:I.d<230?0:1;m.style.transform=`translate(${(x*.5+.5)*innerWidth}px,${(.5-y*.5)*innerHeight}px)`;m.classList.toggle('off',off);$('dist').textContent=I.d>=1000?(I.d/1000).toFixed(1)+' km':round(I.d/10)*10+' m'};
let last=0,ema=16,fr=0,down=0;
const loop=t=>{requestAnimationFrame(loop);const real=(t-last)/1000;last=t;if(!running||paused||CFG.hold||real<=0)return;const dt=min(real,1/22);G.tick(dt,R.w/R.h);G.render();SND.tick();mark();
  if(real<.5){ema=ema*.93+min(real,.12)*70;if(++fr>50){fr=0;if(ema>22&&scale>.5&&down<7){down++;scale=max(.5,scale*(ema>34?.74:.86));if(down===2){PR.tMax=PR.tMax*.6|0;PR.tAt=[1e9,0,0];CFG.parts=.6}size();ema=18}}}};
document.addEventListener('visibilitychange',()=>{last=performance.now();if(SND.ctx)document.hidden?SND.ctx.suspend():paused||SND.ctx.resume()});addEventListener('resize',()=>{if(running)size()});
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();running=false;$('step').textContent='描画が中断されました。再読み込みしてください';root.dataset.load='1'});
const boot=async()=>{if(!GLOK){$('step').textContent='このブラウザは必要な3D機能（WebGL2）に対応していません';return}
  if(mobile&&!window.CFG)Object.assign(CFG,{sky:1536,steps:46,cdiv:4,grid:96,trees:1700,hair:.62,seg:220,parts:.7,fine:.13});
  try{let n=0;bar(.03,'山を築いています');await wait();for(const _ of R.init()){bar(.05+.07*++n,['山を築いています','雲を紡いでいます','雲を紡いでいます','光を調えています'][min(3,n)]);await wait()}
    bar(.36,'龍を彫っています');await wait();D.build();bar(.50,'鳥居を建てています');await wait();PR.build();bar(.56,'暁の空を描いています');await wait();size();
    n=0;for(const v of R.paint(0,0)){if(++n%(mobile?2:5)===0){bar(.56+.43*v);await wait()}}R.cur=0;R.mix=0;G.start();G.prepare(1);for(let i=0;i<150;i++)D.fly(1/60,sin(i*.03)*.2,0,false);G.start();CAM.first=undefined;G.camera(1/60,innerWidth/innerHeight);running=true;delete root.dataset.load;last=performance.now();requestAnimationFrame(loop)}
  catch(e){console.error(e);$('step').textContent='起動できませんでした。別のブラウザでお試しください'}};
window.APP={begin,size,mark,get scale(){return scale},set scale(v){scale=v;size()}};boot();
}
