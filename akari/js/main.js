// 起動、操作、画面表示、音の進行
import{makeGL}from'./gl.js';
import{createRenderer}from'./draw.js';
import{plan}from'./town.js';
import{Game}from'./game.js';
import{Sound,BAR,SPB}from'./groove.js';
import{clamp}from'./math.js';
import{TOP}from'./toy.js';
import{fetchCast}from'./cast.js';
import{Words,loadFont}from'./words.js';
const opt=new URLSearchParams(location.search),fix=opt.has('full'),castReq=fetchCast(),$=i=>document.getElementById(i),body=document.body,touch=matchMedia('(pointer:coarse)').matches,calm=matchMedia('(prefers-reduced-motion:reduce)').matches,tick=()=>new Promise(r=>setTimeout(r,0));
const bar=(p,m)=>{$('bar').style.width=(p*100).toFixed(1)+'%';if(m)$('msg').textContent=m},fmt=s=>`${Math.floor(s/60)}分${String(Math.floor(s%60)).padStart(2,'0')}秒`;
const store={get(){try{return+localStorage.getItem('lights25.night.best')||0}catch{return 0}},set(v){try{localStorage.setItem('lights25.night.best',v)}catch{}}};
for(const el of document.querySelectorAll('.logo')){el.setAttribute('role','heading');el.setAttribute('aria-level','1');el.setAttribute('aria-label','25の灯');el.innerHTML='<span class="n" aria-hidden="true">25</span><span aria-hidden="true">の</span><span class="g" aria-hidden="true">灯</span>'}
$('gar').innerHTML=Array.from({length:25},(_,i)=>`<i id="b${i}"></i>`).join('');

async function boot(){
  const cv=$('c'),gl=makeGL(cv);if(!gl){$('msg').textContent='この端末のブラウザーでは3D描画(WebGL2)を利用できません。';return}
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();$('lost').hidden=false});
  bar(.05,'街の地図を描いています');await tick();const world=plan();bar(.2);const fontP=loadFont('メリークリスマス！全部、点灯開いた夜キマったまだ冴えてる最高その調子止らな連続軒消灯0123456789ホ起きろ街ぜんぶツー');
  const R=await createRenderer(gl,world,async(p,m)=>{if(p)bar(p,m);await tick()},castReq),J=R.cast.J;await fontP;
  const words=new Words($('w')),game=new Game(world,ev);game.nose=[0,1,2].map(i=>J.deer.nose[i]-J.deer.joint[3][i]);
  let snd=null,ac=null,muted=false,barN=0,nextBar=0,t0=0,song=false,full=false,bBase=0,now=0,skinN=0;
  function ev(n,a){if(snd&&n!='hoof'&&n!='done'&&ac.state=='running'){const b=game.beat*2;snd.play(n,ac.currentTime+.01+(n=='light'&&song?(Math.ceil(b)-b)*SPB/2:0),a)}const S=['cream','gold','cyan'];
    if(n=='light'){hud(a.i);words.clear();const k=skinN++%3,po=game.portrait;words.say(a.text,{t:now,skin:a.combo>1?'gold':S[k],x:po?.5:.5,y:po?.27:.24,size:a.text.length>6?.12:.155})}
    if(n=='dark'){words.say('消灯',{t:now+.35,skin:'cream',x:.40,y:.25,size:.20,life:1.5});words.say('全部',{t:now+.80,skin:'cyan',x:.62,y:.335,size:.17,life:1.05})}
    if(n=='gather')body.dataset.s='fin';
    if(n=='great'){full=true;barN=0;words.say('点灯！',{t:now,skin:'cyan',y:.19,size:.21,life:2.6})}
    if(n=='wave'){words.clear();const po=game.portrait;words.say('メリー',{t:now+.10,skin:'cream',x:po?.36:.175,y:po?.135:.36,size:.185,life:11});words.say('クリスマス',{t:now+.42,skin:'gold',x:po?.53:.20,y:po?.235:.53,size:.165,life:10.6})}
    if(n=='done')finish()}
  if(!touch){$('how').textContent='矢印キーかドラッグで飛ぶ。スペースかクリックでオルゴールを投げる。音が出ます。';$('hint1').textContent='矢印キーかドラッグで、そりが曲がる'}game.calm=calm;R.q.msaa=4;R.q.far=touch?.85:1;
  let scale=touch?.86:.95,maxPx=touch?1.35e6:2.6e6,cw=0,ch=0;const size=()=>{const w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio||1,touch?2.3:1.7);let k=d*scale;k=Math.min(k,Math.sqrt(maxPx/(w*h))*Math.min(1,scale/.86));if(fix)k=devicePixelRatio||1;cw=Math.max(200,Math.round(w*k));ch=Math.max(200,Math.round(h*k));if(cv.width!=cw||cv.height!=ch){cv.width=cw;cv.height=ch}game.portrait=h>w};addEventListener('resize',size);size();
  const hud=n=>{for(let i=0;i<25;i++)$('b'+i).classList.toggle('on',i<n);$('cnt').textContent=n};

  // ---- 操作 ----
  const inp={ix:0,iy:0,b:false,auto:false},keys=new Set();let st=null,bt=null;const stick=$('stick'),knob=$('knob'),playing=()=>game.mode=='play'||game.mode=='free';
  addEventListener('pointerdown',e=>{if(!playing()||e.target.closest('button'))return;if(!st){st={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now(),mv:0,dx:0,dy:0};stick.style.transform=`translate(${e.clientX}px,${e.clientY}px)`}else game.drop()});
  addEventListener('pointermove',e=>{if(!st||e.pointerId!=st.id)return;let dx=e.clientX-st.x,dy=e.clientY-st.y;const l=Math.hypot(dx,dy);st.mv=Math.max(st.mv,l);if(st.mv<9)return;stick.classList.add('on');const R0=74;if(l>R0){dx*=R0/l;dy*=R0/l}st.dx=dx/R0;st.dy=dy/R0;knob.style.transform=`translate(${dx}px,${dy}px)`;$('hint1').classList.add('ok')});
  const up=e=>{if(!st||e.pointerId!=st.id)return;if(st.mv<9&&performance.now()-st.t<420&&e.type=='pointerup')game.drop();st=null;stick.classList.remove('on')};addEventListener('pointerup',up);addEventListener('pointercancel',up);
  for(const n of['touchmove','gesturestart','contextmenu','dblclick'])addEventListener(n,e=>{if(!e.target.closest?.('#card'))e.preventDefault()},{passive:false});
  const bb=$('boost');bb.addEventListener('pointerdown',e=>{e.preventDefault();bt=e.pointerId;try{bb.setPointerCapture(bt)}catch{}bb.classList.add('on')});for(const n of['pointerup','pointercancel','lostpointercapture'])bb.addEventListener(n,()=>{bt=null;bb.classList.remove('on')});$('drop').addEventListener('click',()=>game.drop());
  addEventListener('keydown',e=>{if(e.repeat)return;keys.add(e.code);if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)&&playing())e.preventDefault();if(e.code=='Space'&&playing()&&e.target.tagName!='BUTTON')game.drop();if(e.code=='KeyM')mute();if(e.code=='KeyF')$('fps').hidden=!$('fps').hidden});addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());
  const read=()=>{const k=(...a)=>a.some(x=>keys.has(x))?1:0;let x=k('ArrowRight','KeyD')-k('ArrowLeft','KeyA'),y=k('ArrowUp','KeyW')-k('ArrowDown','KeyS');if(st){x+=st.dx;y-=st.dy}const s=v=>Math.sign(v)*Math.min(1,Math.abs(v))**1.25;inp.ix=s(clamp(x,-1,1));inp.iy=s(clamp(y,-1,1));inp.b=bt!=null||!!k('ShiftLeft','ShiftRight');if(k('ArrowLeft','ArrowRight','KeyA','KeyD'))$('hint1').classList.add('ok')};

  // ---- 音 ----
  const prep=()=>{try{ac=new(window.AudioContext||window.webkitAudioContext)();snd=new Sound(ac)}catch{ac=snd=null}},sound=()=>{if(!ac)prep();ac?.resume?.()};
  const mute=()=>{muted=!muted;if(snd)snd.master.gain.setTargetAtTime(muted?0:.86,ac.currentTime,.05);$('mute').setAttribute('aria-pressed',muted);$('mute').textContent=muted?'音を出す':'音を消す'};$('mute').onclick=mute;
  const beatAt=ms=>{if(song&&ac?.state=='running'&&ac.currentTime>=t0){const b=bBase+(ac.currentTime-t0)/SPB;if(b>game.beat-.5)return Math.max(game.beat,b)}return game.beat+ms/1000/SPB};
  const music=()=>{if(!snd||!song||ac.state!='running')return;const t=ac.currentTime;if(nextBar<t-.5){nextBar=t+.1;t0=nextBar;bBase=Math.ceil(game.beat)}while(nextBar<t+.40){snd.bar(barN++,nextBar,game.count,full);nextBar+=BAR}};

  // ---- 場面 ----
  const go=saved=>{sound();words.clear();game.start();full=false;if(saved){saved.goal.forEach((g,i)=>{if(g){game.goal[i]=1;game.lit[i]=9;game.count++}});game.time=saved.time||0;game.dark=0}hud(game.count);body.dataset.s='play';if(!song||!ac){song=true;barN=-4;nextBar=ac?ac.currentTime+.12:0;t0=nextBar;bBase=Math.ceil(game.beat)}$('hint1').classList.remove('ok')};
  const finish=()=>{const t=game.time,b=store.get(),best=!b||t<b;if(best)store.set(t.toFixed(2));$('time').textContent=fmt(t);$('best').textContent=!b?'初めての記録':best?'自己ベスト更新':`自己ベスト ${fmt(b)}`;body.dataset.s='end'};
  $('go').onclick=()=>go();$('again').onclick=()=>go();$('free').onclick=()=>{words.clear();game.free();body.dataset.s='free'};
  const hot=window.claude?.hot;hot?.snapshot?.(()=>({m:game.mode,goal:[...game.goal],time:game.time}));

  // ---- 目印 ----
  const mk=$('mark'),ar=$('arrow'),sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l]};
  const marks=v=>{const w=innerWidth,h=innerHeight;let a=0,m=0;if(playing()&&!game.cs){const f=1/Math.tan(v.fov/2),z=norm(sub(v.at,v.eye)),x=norm(cross(z,[0,1,0])),y=cross(x,z),pr=p=>{const d=sub(p,v.eye);d[1]-=(d[0]*d[0]+d[2]*d[2])/6800;return[dot(d,x)*f/(w/h),dot(d,y)*f,dot(d,z)]};
      if(game.target>=0){const q=world.goals[game.target],p=pr([q.x,TOP[q.kind]*q.s-4,q.z]);if(p[2]>1){m=1;const X=clamp((p[0]/p[2]*.5+.5)*w,72,w-72),Y=clamp((.5-p[1]/p[2]*.5)*h,130,h-150);mk.style.transform=`translate(${X}px,${Y}px)`}}
      if(!m){let b=1e9,t=-1;world.goals.forEach((q,i)=>{if(game.goal[i]||game.sent.has(i))return;const d=Math.hypot(q.x-game.pos[0],q.z-game.pos[2]);if(d<b){b=d;t=i}});if(t>=0){const q=world.goals[t],p=pr([q.x,26,q.z]),X=p[0]/Math.max(Math.abs(p[2]),1),Y=p[1]/Math.max(Math.abs(p[2]),1);
          if(p[2]<0||Math.abs(X)>.92||Math.abs(Y)>.85){a=1;let dx=X*w,dy=-Y*h;if(p[2]<0){dy=Math.abs(dy)*.3;dx=dx||1}const g=Math.atan2(dy,dx),rx=w/2-38,ry=h*.28,s=1/Math.max(Math.abs(Math.cos(g))/rx,Math.abs(Math.sin(g))/ry);ar.style.transform=`translate(${w/2+Math.cos(g)*s}px,${h*.45+Math.sin(g)*s}px)`;$('arr').style.transform=`rotate(${g}rad)`;$('dist').textContent=Math.round(b/10)*10+' m'}}}}
    mk.classList.toggle('on',!!m);$('drop').classList.toggle('hot',!!m);ar.classList.toggle('on',!!a)};

  // ---- 進行 ---- 実測の描画時間で解像度を加減する
  let last=performance.now(),acc=0,cnt=0,good=0,fade=0,skip=8,cut=0,flat=0,cap=0;const scale0=scale;
  const loop=n=>{requestAnimationFrame(loop);if(window.__hold)return;const ms=Math.min(n-last,400);last=n;if(document.hidden)return;frame(ms)};
  const frame=(ms,dry)=>{now+=ms/1000;read();game.beat=beatAt(ms);game.step(ms/1000,inp);const v=game.view();fade=Math.min(1,fade+ms/700);v.fade=fade;v.snow=touch?700:1100;if(!dry)R.render(v,cw,ch);marks(v);music();const d=Math.min(devicePixelRatio||1,2);if(!dry)words.draw(now,Math.round(innerWidth*d),Math.round(innerHeight*d),game.beat);if(game.mode=='play')$('clk').textContent=`${Math.floor(game.time/60)}:${String(Math.floor(game.time%60)).padStart(2,'0')}`;
    if(fix||window.__hold)return;if(skip>0){skip--;return}acc+=ms;if(++cnt>=45){const a=acc/cnt;acc=cnt=0;$('fps').textContent=`${(1000/a).toFixed(1)} fps ${cw}x${ch}`;
      if(cut&&a>.93*cut&&a>30&&a<36){if(++flat>1&&!cap){cap=1;scale=scale0;R.q.msaa=4;size();skip=10;cut=0;return}}cut=0;const hi=cap?37:21.5,lo=cap?35:17.6;
      if(a>hi&&scale>.45){cut=a;scale=Math.max(.45,scale*(a>34&&!cap?.78:.9));good=0;if(scale<.62)R.q.msaa=2;if(scale<.55)R.q.far=.6;size();skip=6}else if(a<lo&&scale<1&&!cap){if(++good>5){good=0;scale=Math.min(1,scale*1.06);size();skip=6}}else good=0}};
  document.addEventListener('visibilitychange',()=>{last=performance.now();document.hidden?ac?.suspend?.():ac&&ac.resume?.()});
  bar(.985,'曲を練習しています');await tick();prep();bar(1);body.dataset.s='title';const seen=new Map(),log=[];let clock=0;const emit=game.emit;game.emit=(n,a)=>{if(n!='hoof')log.push({t:+clock.toFixed(3),n,i:a?.i,combo:a?.combo});emit(n,a)};
  const film=(ms,dry)=>{window.__hold=1;clock+=ms/1000;frame(ms,dry);for(const a of document.getAnimations()){if(!seen.has(a)){seen.set(a,0);a.pause()}const t=seen.get(a)+ms;seen.set(a,t);if(t>=a.effect.getComputedTiming().endTime)a.finish();else a.currentTime=t}return clock};
  window.__app={game,R,world,go,frame,film,log,inp,words,get size(){return[cw,ch,scale]}};
  const d=hot?.data;if(d?.goal&&d.m=='play')go(d);
  // 末尾に ?auto を付けたURLでは、題名を飛ばして自動操縦で最初から最後まで遊ぶ(録画用)
  if(opt.has('auto')&&game.mode!='play'){inp.auto=true;addEventListener('pointerdown',sound);addEventListener('keydown',sound);go();$('hint1').classList.add('ok')}
  requestAnimationFrame(t=>{last=t;loop(t)})}
boot().catch(e=>{console.error(e);$('msg').textContent='起動できませんでした: '+(e.message||e).toString().slice(0,200)});
