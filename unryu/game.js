'use strict';
const G={mode:'title',auto:true,n:0,t:0,laps:0,passed:0,sd:1,boost:false,shake:0,white:0,roarT:9,view:0},INP={x:0,y:0};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const TR=new Float32Array(TRN*TRN),TRb=new Uint8Array(TRN*TRN*4),grand=rng(5);
/* cloud top on the CPU, coarse, only for the wake */
const seaTop=()=>R.E?R.E.sea[0]+30*R.E.sea[1]:0;
G.start=function(){const g=GATES[4],a=GATES[0],dx=wrap(a.x-g.x),dz=wrap(a.z-g.z),yaw=atan2(dx,dz),L=hypot(dx,dz);D.reset([g.x+dx/L*900,105,g.z+dz/L*900],yaw);G.n=0;PR.fk=add(D.pos,[dx/L*90-dz/L*40,24,dz/L*90+dx/L*40]);PR.fd=[dx/L,0,dz/L];G.cf=D.fwd()};
/* the next heaven is painted while flying through this one */
G.prepare=function(i){G.pg=R.paint(i,1-R.cur);G.ready=false};
G.paintStep=function(k){for(;k>0&&!G.ready;k--)if(G.pg.next().done)G.ready=true};
G.gateInfo=function(i){const g=GATES[i],dx=wrap(g.x-D.pos[0]),dz=wrap(g.z-D.pos[2]);return{dx,dz,d:hypot(dx,dz),ahead:dx*g.n[0]+dz*g.n[2],side:dx*g.n[2]-dz*g.n[0],g}};
G.ring=function(x,z,s){const r=R.rings;r.pop();r.unshift([x,z,8,s])};
G.roar=function(){if(G.roarT<2.4)return;G.roarT=0;G.shake=max(G.shake,.9);const f=D.fwd();if(D.pos[1]<330)G.ring(D.pos[0]+f[0]*60,D.pos[2]+f[2]*60,clamp(1.35-(D.pos[1]-seaTop())/330,.35,1.1));if(R.mixW&&R.mixW[3]>.5)G.strike(1);if(window.SND)SND.roar()};
G.strike=function(near){const f=D.fwd(),a=(grand()-.5)*(near?.9:2.2),d=near?420:500+grand()*1500,c=cos(a),s=sin(a),x=D.pos[0]+(f[0]*c+f[2]*s)*d,z=D.pos[2]+(f[2]*c-f[0]*s)*d;PR.bolt={a:[x+(grand()-.5)*300,1050,z+(grand()-.5)*300],b:[x,max(-60,W.at(x,z)-4),z],s:floor(grand()*900),t:0,p:[x,170,z],d};if(window.SND)SND.thunder(d)};
G.pass=function(){const i=G.n,g=GATES[i];G.passed++;G.paintStep(999);G.trans=0;G.white=calm?.2:.75;G.shake=1.2;G.ring(g.x+wrap(D.pos[0]-g.x)*0+round((D.pos[0]-g.x)/WS)*WS,g.z+round((D.pos[2]-g.z)/WS)*WS,1);G.n=(i+1)%5;if(G.n===0){G.laps++}if(window.SND)SND.gate(G.n);if(window.UI)UI.heaven(G.n)};
G.step=function(dt){G.t+=dt;G.roarT+=dt;
  let sx=INP.x,sy=INP.y,bo=G.boost;const I=G.gateInfo(G.n),f=D.fwd();
  if(G.auto){/* follow the cleared line from the last gate to the next, swaying a little on the way */
    const o=GATES[(G.n+4)%5],lx=wrap(I.g.x-o.x),lz=wrap(I.g.z-o.z),l=hypot(lx,lz),ux=lx/l,uz=lz/l,al=I.dx*ux+I.dz*uz,off=I.dx*uz-I.dz*ux,w=ss(420,900,al)*ss(l,l-700,al);let k=max(al-240,-240),lat=sin(G.t*.42)*62*w;
    if(al<-60||(al<330&&abs(off)>al*.55+70)){k=760;lat=(off>0?1:-1)*330}
    const tx=I.dx-ux*k-uz*lat,tz=I.dz-uz*k+ux*lat,ty=lerp(80,130+66*sin(G.t*.27)+34*sin(G.t*.53),w);
    let e=atan2(tx,tz)-D.yaw;e=atan2(sin(e),cos(e));sx=clamp(-e*2.1,-1,1);sy=clamp((ty-D.pos[1])/80,-1,1)*.75;bo=al>1300&&sin(G.t*.4)>.1}
  else if(I.d<650&&I.ahead>40){let e=atan2(I.dx,I.dz)-D.yaw;e=atan2(sin(e),cos(e));if(abs(e)<.55){const k=.5*(1-min(1,abs(sx)))*ss(650,250,I.d);sx+=clamp(-e*1.6,-1,1)*k;sy+=clamp((82-D.pos[1])/90,-1,1)*k*(1-min(1,abs(sy)))}}
  /* feel for rock ahead and lean away from it */
  {const p=D.pos,rx=-f[2],rz=f[0];let L=0,C=0,Rr=0;for(const q of[35,75,125,185,260]){const d=q*max(.8,D.spd/62),k=1.4-q/260,y=p[1]+f[1]*d-24,ov=(o)=>clamp((W.at(p[0]+f[0]*d+rx*o,p[2]+f[2]*d+rz*o)-y)/50,0,1)*k;C+=ov(0);Rr+=ov(26+q*.30);L+=ov(-26-q*.30)}
   const th=min(1,(C*.9+max(L,Rr)*.35));if(th>.02){const dir=L>Rr+.05?1:Rr>L+.05?-1:(G.av||1);G.av=dir;sx=lerp(sx,dir,min(1,th*1.15));sy=max(sy,th*.55)}}
  if(D.pos[1]>560)sy=min(sy,-(D.pos[1]-560)/90);const fl=max(-46,W.at(D.pos[0],D.pos[2])+16);if(D.pos[1]<fl+18)sy=max(sy,.9*(1-(D.pos[1]-fl)/18));
  D.fly(dt,clamp(sx,-1,1),clamp(sy,-1,1),bo);
  for(let k=0;k<10;k++){const h=W.at(D.pos[0],D.pos[2])+7;if(h<D.pos[1])break;const gx=W.at(D.pos[0]+9,D.pos[2])-W.at(D.pos[0]-9,D.pos[2]),gz=W.at(D.pos[0],D.pos[2]+9)-W.at(D.pos[0],D.pos[2]-9),l=hypot(gx,gz);if(l<14){D.pos[1]=h;break}D.pos[0]-=gx/l*3;D.pos[2]-=gz/l*3}
  /* through the gate? */
  const J=G.gateInfo(G.n);if(G.trans===undefined&&I.ahead>0&&J.ahead<=0&&abs(J.side)<66&&I.d<260&&D.pos[1]<140&&D.pos[1]>-60)G.pass();
  if(G.trans!==undefined){G.trans+=dt/3.0;R.mix=ss(0,1,G.trans);if(G.trans>=1){R.cur=1-R.cur;R.mix=0;G.trans=undefined;G.prepare((G.n+1)%5)}}else if(!G.ready&&((G.fr=(G.fr||0)+1)%2===0||J.d<900))G.paintStep(J.d<600?3:1);
  const now=R.sk[R.cur].key,nx=R.sk[1-R.cur].key,w=[0,0,0,0,0];w[now]+=1-R.mix;if(R.mix>0)w[nx]+=R.mix;R.mixW=w;
  G.white*=exp(-dt*2.2);G.shake=max(0,G.shake-dt*.9);for(const r of R.rings){if(r[3]>0){r[2]+=dt*(230-min(190,r[2]*.40));r[3]*=exp(-dt*.30);if(r[3]<.02)r[3]=0}}
  /* voice, light, lightning */
  const open=G.roarT<1.5?ss(0,.16,G.roarT)*ss(1.5,.95,G.roarT):0;D.jaw=damp(D.jaw,.07+.05*sin(G.t*1.3)+open*.60,18,dt);D.glow=damp(D.glow,w[3]*.75+w[4]*.50+w[2]*.05+open*.9,3,dt);
  if(w[3]>.6){G.lt=(G.lt===undefined?1:G.lt)-dt;if(G.lt<0){G.strike(grand()<.3);G.lt=1.1+grand()*3.2}}
  const b=PR.bolt;if(b){b.t+=dt;const q=b.t,I_=q<.55?exp(-q*4.6)*(.55+.45*sin(q*70)*sin(q*31)):0;PR.fl=[b.p[0],b.p[1],b.p[2],max(0,I_)*min(1,w[3]*1.6)];if(q>.6){PR.bolt=null;PR.fl=[0,0,0,0]}}
  /* cranes keep company by day */
  {const k=1-(w[3]+w[4]);PR.birds=damp(PR.birds===undefined?1:PR.birds,k,.8,dt);const ff=G.cf||f,s=[ff[2],0,-ff[0]],t=add(add(D.pos,ff,96+30*sin(G.t*.21)),s,72+20*sin(G.t*.17));t[1]=max(D.pos[1]+16+10*sin(G.t*.33),W.at(t[0],t[2])+30);const o=PR.fk;PR.fk=mix3(add(o,ff,D.spd*dt),t,1-exp(-dt*.7));PR.fd=norm(mix3(PR.fd,norm(add(ff,sub(PR.fk,add(o,ff,D.spd*dt)),.2)),1-exp(-dt*2)))}
  G.wake(dt)};
/* a furrow in the cloud wherever the body passes low */
G.wake=function(dt){const k=exp(-dt*.16),T=TRN,c=TRS/T,top=seaTop()+48;for(let i=0;i<TR.length;i++)TR[i]*=k;for(let n=0;n<D.N;n+=5){const p=D.S[n],d=clamp((top-p[1])/70,0,1)*(1-n/D.N*.6);if(d<=0)continue;const px=p[0]/c,pz=p[2]/c,r=2.6+d*1.6,R_=ceil(r);for(let j=-R_;j<=R_;j++)for(let i=-R_;i<=R_;i++){const X=floor(px)+i,Z=floor(pz)+j,q=hypot(X+.5-px,Z+.5-pz)/r;if(q>=1)continue;const id=((Z%T+T)%T)*T+((X%T+T)%T);TR[id]=max(TR[id],d*(1-q*q))}}
  for(let i=0;i<TR.length;i++)TRb[i*4]=TR[i]*255;gl.bindTexture(gl.TEXTURE_2D,R.tr.t);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,T,T,gl.RGBA,gl.UNSIGNED_BYTE,TRb)};

/* ================= camera: a chase view, and a director for watching ================= */
const CAM={p:[0,200,0],t:[0,0,0],f:1,cut:2,shot:-1,s0:0};
const clear=(p,m)=>W.at(p[0],p[2])+m<p[1];
G.camera=function(dt,asp){const tall=asp<.8,F=tall?1.22:1.0,h=D.hd,f=D.fwd(),at=(x,y,z)=>add(add(add(h.p,h.x,x),h.y,y),h.z,z);G.cf=norm(mix3(G.cf||f,f,1-exp(-dt*2.3)));const c=G.cf,rt=norm(cross(c,[0,1,0]));let p,t,fv=F,k=7;const I=G.gateInfo(G.n),bst=ss(70,125,D.spd);
  if(G.auto){const age=G.t-CAM.s0;let want=null;if(CAM.shot!==9&&I.ahead>110&&I.d<345)want=9;else if(CAM.shot<0||(CAM.shot===9?age>7.6:age>7.5&&!(I.ahead>0&&I.d<620)))want=[1,0,2,4,0,3,5][G.sn=((G.sn===undefined?-1:G.sn)+1)%7];
    if(want!==null){CAM.shot=want;CAM.s0=G.t;CAM.cut=2;G.sd=G.sd===1?-1:1;const g=I.g;if(want===9)CAM.fix=[D.pos[0]+I.dx+g.n[0]*150+g.n[2]*52*G.sd,68+50*(R.mixW?R.mixW[3]:0),D.pos[2]+I.dz+g.n[2]*150-g.n[0]*52*G.sd];if(want===4){const q=add(add(D.pos,c,D.spd*2.9),rt,20*G.sd);q[1]=max(D.pos[1]+5,W.at(q[0],q[2])+12);CAM.fix=q}CAM.new=1}
    const q=(G.t-CAM.s0)/7.5,s=G.sd;
    if(CAM.shot===0){p=add(add(add(h.p,c,-64),rt,lerp(-14,14,q)*s),[0,1,0],19);t=add(h.p,c,52)}
    else if(CAM.shot===1){p=add(add(add(h.p,c,lerp(20,34,q)),rt,lerp(16,24,q)*s),[0,1,0],lerp(1.5,6,q));t=add(h.p,c,-6);fv=F*.92}
    else if(CAM.shot===2){p=add(add(add(h.p,c,lerp(-58,8,q)),rt,(tall?118:96)*s),[0,1,0],lerp(34,14,q));t=add(h.p,c,-34);fv=F*.98}
    else if(CAM.shot===3){p=add(add(h.p,c,-46),[0,1,0],lerp(112,72,q));t=add(h.p,c,4)}
    else if(CAM.shot===4){p=CAM.fix;t=h.p;fv=F*lerp(.62,1.05,ss(.1,.5,q));k=99}
    else if(CAM.shot===5){p=at(-7.5*s,5.2,-9);t=at(1.5*s,2.4,30);fv=F*1.08;k=30}
    else{p=CAM.fix;t=mix3(h.p,add(D.pos,[I.dx*0,14,0]),.3);fv=F*(tall?1.15:1.02);k=99}
  }else{CAM.shot=-1;const B=(tall?76:62)*(1+bst*.12);p=add(add(h.p,c,-B),[0,1,0],(tall?29:21)-f[1]*16);p=add(p,rt,-D.roll*6);t=add(add(h.p,c,46),[0,1,0],tall?-4:2);fv=F*(1+bst*.17);k=9}
  if(CAM.shot!==9&&CAM.shot!==4){for(let i=0;i<8&&!clear(p,9);i++)p=add(mix3(p,add(h.p,[0,9,0]),.16),[0,1,0],3)}else if(!clear(p,8))p[1]=W.at(p[0],p[2])+9;
  /* never let a coil of the body fill the lens */
  if(!G.auto||CAM.shot===0)for(let n=8;n<D.N;n+=2){const d=len(sub(D.S[n],p));if(d<21)p=add(p,[0,1,0],(21-d)*.55)}
  if(CAM.new||CAM.first===undefined){CAM.p=p;CAM.t=t;CAM.f=fv;CAM.new=0;CAM.first=1}
  /* positions ride with the dragon; only the offset is eased */
  const v=mul(f,D.spd*dt);if(k<50){CAM.p=mix3(add(CAM.p,v),p,1-exp(-dt*k))}else CAM.p=p;CAM.t=k<50?mix3(add(CAM.t,v),t,1-exp(-dt*(k+4))):t;CAM.f=lerp(CAM.f,fv,1-exp(-dt*4));
  const s=calm?0:(.35*G.shake*G.shake+.05*bst)*(1),T=G.t,j=[sin(T*31)+sin(T*47)*.6,sin(T*37+1)+sin(T*53)*.6,sin(T*41+2)];CAM.out={p:add(CAM.p,j,s),t:add(CAM.t,j,s*.5),f:CAM.f,u:norm(add([0,1,0],rt,G.auto?D.roll*.10:D.roll*.30))}};
G.render=function(){R.frame({t:G.t,cam:CAM.out,cut:CAM.cut>0,flash:PR.fl,white:G.white,blur:calm?0:.45+.35*ss(70,125,D.spd),fade:G.fade,trC:[D.pos[0],D.pos[2]],solid:{center:D.S[36],draw:(v,m,cb)=>D.draw(v,m,cb)},props:(v,m,e,E)=>PR.draw(v,m,e,E,G.t),parts:(v,c,r,u,e,E)=>PR.sprites(v,c,r,u,e,E,G.t,mul(D.fwd(),CAM.shot===9||CAM.shot===4?0:D.spd))});if(CAM.cut>0)CAM.cut--};
G.tick=function(dt,asp){G.step(dt);G.camera(dt,asp)};
