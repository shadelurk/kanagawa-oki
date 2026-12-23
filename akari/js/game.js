// 遊び: 夜の街を飛び、オルゴールを届け、街じゅうの窓を点ける
import{M,V,clamp,mix,sstep,damp,wrapPi,rng}from'./math.js';
import*as Ri from'./ride.js';
import{TOP,ROOF}from'./toy.js';
import{motion,STAGE}from'./orgel.js';
// 屋上に降りた箱の倍率、開くまでの間、ツリーの先の高さ
const BS=4.4,OPEN=.40,TIP=STAGE+1.33;
const NP=3600,MAXP=4200,S=Math.sin,C=Math.cos,TAU=6.2831853;
export const BPM=126;
const PAL=[[1,.20,.36],[1,.66,.36],[.34,.84,1],[1,.86,.70]];
const WORDS=['点灯！','開いた！','キマった！','まだまだ！','冴えてる！','最高！','その調子！','止まらない！'];
export class Game{
  constructor(world,emit){this.w=world;this.emit=emit;this.rnd=rng(1225);this.P=new Float32Array(NP*16);this.pi=0;this.out=new Float32Array(MAXP*8);this.t=0;this.beat=0;this.mode='title';this.hm=new Float32Array(104);this.dark=1;this.trail=[];this.tv=new Float32Array(400*4);this.reset();this.cam={eye:[0,40,0],at:[0,40,1],fov:1,up:[0,1,0]};this.portrait=true;this.calm=false;this.dof=[14,0]}
  reset(){const n=this.w.goals.length;this.goal=new Float32Array(n);this.lit=new Float32Array(n);this.pop=new Float32Array(n);this.op=new Float32Array(n);this.fa=this.w.goals.map(h=>h.rot);this.gr=[];this.count=0;this.great=0;this.wave=0;this.party=0;this.finT=-1;this.bang=0;this.time=0;this.orbs=[];this.cs=null;this.la=0;this.lp=null;this.sent=new Set();this.combo=0;this.lastHit=-99;
    this.pos=[-30,62,770];this.yaw=Math.PI+.08;this.pitch=0;this.roll=0;this.speed=34;this.yr=0;this.boost=0;this.pulse=0;this.cy=this.yaw;this.cp=0;this.target=-1;this.shake=0;this.apG=-1;this.lastG=-1;this.tossT=-9;this.look=0;this.wv=0;this.joyT=-9;this.dance=0;this.trail.length=0;this.prog=0}
  start(){this.reset();this.mode='play';this.dark=1;this.darkT=0;this.emit('dark')}
  free(){this.mode='free'}
  get dir(){return[S(this.yaw)*C(this.pitch),S(this.pitch),C(this.yaw)*C(this.pitch)]}
  // ---- 粒 ---- 形: 0丸 1星 2ハート 3きらめき 4雪の結晶 5音符 6輪 7玉ぼけ
  spawn(p,v,life,s0,s1,c,k=0,drag=1,grav=0,rot=0){const o=(this.pi=(this.pi+1)%NP)*16,P=this.P;P[o]=p[0];P[o+1]=p[1];P[o+2]=p[2];P[o+3]=v[0];P[o+4]=v[1];P[o+5]=v[2];P[o+6]=P[o+7]=life;P[o+8]=s0;P[o+9]=s1;P[o+10]=c[0];P[o+11]=c[1];P[o+12]=c[2];P[o+13]=k+this.rnd()*.98;P[o+14]=drag;P[o+15]=grav}
  rv(k){const r=this.rnd;let a,b,c;do{a=r()*2-1;b=r()*2-1;c=r()*2-1}while(a*a+b*b+c*c>1);return[a*k,b*k,c*k]}
  pal(k=1){return V.mul(PAL[this.rnd()*PAL.length|0],k)}
  pick(a){return a[this.rnd()*a.length|0]}
  burst(p,n,sp,size=1){for(let i=0;i<n;i++){const v=this.rv(sp);v[1]=Math.abs(v[1])*1.2+3;const k=this.pick([0,0,4,4,4,3]);this.spawn(p,v,1.0+this.rnd()*1.3,size*(k==0?.28:k==3?1.0:.55)*(.5+this.rnd()),size*.05,this.pal(k==0?1.0:1.5),k,1.6,-9)}}
  flare(p,s,c,life=.9){this.spawn(p,[0,0,0],life,s,s*.25,c,3,1,0);this.spawn(p,[0,0,0],life*.8,s*.6,s*1.1,V.mul(c,.35),0,1,0)}

  // ---- 配達 ----
  facing(i,q){const h=this.w.goals[i],y=ROOF[h.kind]*h.s+4,a0=Math.atan2(q[0]-h.x,q[2]-h.z);let b=1e9,f=a0;for(let k=-7;k<=7;k++){const a=a0+k*.24;let c=Math.abs(k)*.5;for(const r of[13,16,19,22])for(const o of[-.22,.22])c+=Math.max(0,this.w.H(h.x+S(a+o)*r,h.z+C(a+o)*r)-y);if(c<b){b=c;f=a}}return f}
  drop(){if(this.cs)return;if(this.mode!='play'&&this.mode!='free')return;this.throwOrb()}
  throwOrb(){if(this.orbs.length>=4)return;const from=M.pt(this.sl||M.tr(...this.pos),Ri.POINT.throw);this.tossT=this.t;
    if(this.target>=0){this.lastG=this.target;const h=this.w.goals[this.target],to=[h.x,ROOF[h.kind]*h.s,h.z],d=V.dist(from,to),T=clamp(d/115,.5,1.25),q=V.mad(this.pos,this.dir,this.speed*(T+.5));this.sent.add(this.target);this.fa[this.target]=this.facing(this.target,q);this.orbs.push({a:from,b:to,t:0,T,h:this.target,f:this.fa[this.target],z:this.rnd()<.5?-1:1,v:V.mul(this.dir,this.speed)});this.target=-1}
    else{const k=[S(this.yaw),0,C(this.yaw)],r=clamp(34+this.pos[1]*.7,40,110),x=this.pos[0]+k[0]*r,z=this.pos[2]+k[2]*r;this.orbs.push({a:from,b:[x,Math.min(this.w.H(x,z),40),z],t:0,T:clamp(r/75+.2,.5,1.5),h:-1,f:this.yaw+Math.PI,z:1,v:V.mul(this.dir,this.speed)})}this.emit('throw')}
  // 着地してから、ひと呼吸おいて蓋が開き、窓が点く
  arrive(o){if(o.h<0){this.gr.push({p:o.b,f:o.f,t:0});if(this.gr.length>3)this.gr.shift();this.burst(o.b,14,9,.6);this.emit('land',{s:1});return}if(this.goal[o.h]||this.op[o.h]>0)return;this.op[o.h]=1e-4;this.shake=.35;if(this.mode=='play'&&!this.noCut&&this.count%5==0)this.cs={i:o.h,t:0,s:this.rnd()<.5?-1:1};const h=this.w.goals[o.h],y=ROOF[h.kind]*h.s;for(let i=0;i<30;i++){const a=i/30*TAU;this.spawn([h.x+C(a)*3,y+.3,h.z+S(a)*3],[C(a)*15,2+4*this.rnd(),S(a)*15],.9,.9,.1,[.55,.60,.95],4,2.2,-4)}this.emit('land',{s:0})}
  tip(i){const h=this.w.goals[i],f=this.fa[i];return[h.x-S(f)*.17*BS,ROOF[h.kind]*h.s+TIP*BS,h.z-C(f)*.17*BS]}
  light(i){const h=this.w.goals[i];this.goal[i]=1;this.lit[i]=0;this.count++;this.pulse=1;this.shake=.45;this.joyT=this.t;this.combo=this.t-this.lastHit<11?this.combo+1:1;this.lastHit=this.t;
    const tp=this.tip(i);const near=this.cs?.i==i;this.flare(tp,near?8:17,[.55,1.0,1.2],near?.6:1.1);this.burst(V.add(tp,[0,-5,0]),near?46:84,near?17:24,near?.7:1.8);for(let i=0;i<40;i++){const a=i/40*TAU;this.spawn([h.x+C(a)*9,2,h.z+S(a)*9],[C(a)*40,2+3*this.rnd(),S(a)*40],1.2,.8,.1,V.mul(PAL[i%2?0:2],1.2),4,1.0,-1)}this.spawn([h.x,3,h.z],[0,0,0],.8,10,60,[1,.30,.42],6,1,0);
    const n=this.count,tx=n>=25?'全部、点いた！':this.combo>=2?this.combo+'連続！':n%5==0?n+'軒、点灯！':WORDS[n%WORDS.length];this.emit('light',{i:n,combo:this.combo,text:tx});if(n>=25&&this.mode!='title'){this.mode='gather';this.finT=0}}

  pilot(){let g=this.apG;const gs=this.w.goals;if(this.mode=='title'||g<0||this.goal[g]||this.sent.has(g)){let b=1e9;g=-1;const f=this.dir;gs.forEach((h,i)=>{if(this.goal[i]||this.sent.has(i))return;const d=[h.x-this.pos[0],h.z-this.pos[2]],l=Math.hypot(...d),c=(d[0]*f[0]+d[1]*f[2])/l,k=l*(1.6-c*.85);if(k<b){b=k;g=i}});this.apG=g}
    let to;if(this.mode=='title'||this.mode=='finale'||this.mode=='done')g=-1;else if(g<0&&this.lastG>=0)g=this.lastG;
    if(g<0){const R=this.mode=='title'?330:118,a=Math.atan2(this.pos[0],this.pos[2])+(this.mode=='title'?.22:.55);to=[S(a)*R,this.mode=='title'?36+5*S(this.t*.11):56,C(a)*R]}else{const h=gs[g],ax=h.x-this.pos[0],az=h.z-this.pos[2],l=Math.hypot(ax,az)+1;to=[h.x-az/l*24,34,h.z+ax/l*24]}
    const d=V.sub(to,this.pos),l=Math.hypot(d[0],d[2]),e=wrapPi(Math.atan2(d[0],d[2])-this.yaw);const ix=clamp(-e*1.8+.07*S(this.t*.9),-1,1),iy=clamp((Math.atan2(to[1]-this.pos[1],Math.max(l*.7,45))-this.pitch*.55)*2.4,-1,1);if(this.target==g&&g>=0&&V.dist(this.pos,to)<150)this.throwOrb();return{ix,iy,b:l>300&&Math.abs(e)<.3&&this.mode!='title'}}

  step(dt,inp){dt=Math.min(dt,.05);this.t+=dt;const auto=['title','gather','finale','done'].includes(this.mode)||inp.auto;if(auto)inp=this.pilot();const mv=this.cs?.10:1;if(this.cs){this.cs.t+=dt;inp={ix:0,iy:0,b:false,auto:inp.auto};if(this.cs.t>2.15)this.cs=null}if(this.mode=='play'){this.time+=dt*mv;if(this.dark>0){this.darkT+=dt;this.dark=Math.max(0,1-this.darkT/1.7)}}
    const bo=inp.b&&this.mode!='finale';if(bo&&!this.wasB&&this.mode!='title')this.emit('boost');this.wasB=bo;this.boost=damp(this.boost,bo?1:0,bo?2.8:1.8,dt);this.pulse=damp(this.pulse,0,1,dt);this.speed=damp(this.speed,(this.mode=='title'?22:this.mode=='done'||this.mode=='finale'?20:32)+32*this.boost+12*this.pulse*(1-this.boost),2.2,dt);
    let ix=inp.ix;const R0=Math.hypot(this.pos[0],this.pos[2])/850;if(R0>1){const e=wrapPi(Math.atan2(-this.pos[0],-this.pos[2])-this.yaw);ix=mix(ix,clamp(-e*1.4,-1,1),clamp((R0-1)*8))}
    this.yr=damp(this.yr,-ix*(1.08-.2*this.boost),3.8,dt);this.yaw+=this.yr*dt*mv;let pt=inp.iy*.60,need=-1.2;for(const d of[8,18,32,50,75,105]){const x=this.pos[0]+S(this.yaw)*d,z=this.pos[2]+C(this.yaw)*d,g=Math.max(5,this.w.H(x,z)+4);need=Math.max(need,Math.atan2(g-this.pos[1],d))}
    if(this.pos[1]>230)pt=Math.min(pt,-(this.pos[1]-230)*.006);if(need>pt)pt=need;this.pitch=damp(this.pitch,clamp(pt,-.7,1.1),need>this.pitch?6.5:3.3,dt);this.roll=damp(this.roll,clamp(-this.yr*.60,-.62,.62),4,dt);
    const d=this.dir;this.pos=V.mad(this.pos,d,this.speed*dt*mv);const g1=Math.max(4.2,this.w.H(this.pos[0],this.pos[2])+2.4);if(this.pos[1]<g1)this.pos[1]=damp(this.pos[1],g1,14,dt);
    const tm=this.tm=Ri.team(this.pos,this.yaw,this.pitch,this.roll,this.yr/Math.max(this.speed,8)*.8,this.t,this.beat),Sm=this.sl=M.mul(tm.S,M.mul(M.tr(0,.05*S(this.beat*Math.PI),0),M.rx(.02*S(this.t*2.1)+.05*this.boost)));
    // しぐさ
    {const at=q=>{const v=M.pt(M.inv(Sm),q);return Math.atan2(v[0],v[2])};let lk=this.yr*.5,wv=0;if(this.target>=0){const h=this.w.goals[this.target];lk=clamp(at([h.x,20,h.z]),-1,1)}if(this.hail||this.mode=='title'){const a=at(this.cam.eye),q=this.shotK;if(q==1&&this.mode=='title')lk=.10*S(this.t*.5);else if(Math.abs(a)<1.9){lk=clamp(a,-1.3,1.3);wv=this.hail||q==3?1:0}this.hat=damp(this.hat||0,q==0?1:0,3,dt)}
      if(this.mode=='done'||this.mode=='finale'&&this.finT>9){const a=at(this.cam.eye);lk=clamp(a,-1.2,1.2)*.8}this.look=damp(this.look,lk,4.5,dt);this.wv=damp(this.wv,wv,4,dt);this.dance=damp(this.dance,this.mode=='done'||this.mode=='finale'&&this.finT>4||this.jive?1:0,3,dt);const k=(this.t-this.tossT)/.95,j=(this.t-this.joyT)/1.5;this.rd=Ri.girl(Sm,this.t,this.beat,{look:this.look,lean:this.boost,wave:this.wv*(1-this.dance),toss:k<1?k:0,joy:j<1?S(Math.min(1,j*1.05)*Math.PI)**.6:0,dance:this.dance,turn:clamp(this.yr,-1,1),wind:clamp(.55+this.boost*.45-(this.mode=='done'?.35:0)),hat:this.mode=='title'?this.hat||0:0,nod:this.mode=='title'&&this.shotK==1?-.10:0,gaze:this.mode=='title'&&this.shotK==1?[0,.25]:undefined,...this.pose})}
    // 目標
    this.target=-1;let best=165;if(this.mode=='play'||this.mode=='free'||inp.auto||auto&&this.mode=='play')this.w.goals.forEach((h,i)=>{if(this.goal[i]||this.sent.has(i))return;const v=V.sub([h.x,14,h.z],this.pos),l=V.len(v),c=(v[0]*d[0]+v[2]*d[2])/(Math.hypot(v[0],v[2])+1);if(l<best&&c>-.1){best=l;this.target=i}});
    for(const o of this.orbs){o.t+=dt/o.T;const k=clamp(o.t),q=V.mix(o.a,o.b,k*k*.35+k*.65);q[1]+=S(k*Math.PI)*(o.h<0?6:12);o.p=V.add(q,V.mul(o.v,(1-k)*k*o.T*.5));for(let i=0;i<4;i++)this.spawn(V.add(V.mix(o.p,o.q||o.p,this.rnd()),this.rv(.25)),this.rv(1.6),.6+.5*this.rnd(),.30,.04,this.pal(1.2),this.pick([0,4,4]),1,-2);o.q=o.p;if(o.t>=1){this.arrive(o);o.dead=1}}this.orbs=this.orbs.filter(o=>!o.dead);
    for(let i=0;i<25;i++){if(this.goal[i]){this.lit[i]+=dt;this.pop[i]=this.lit[i]}else if(this.op[i]>0){this.op[i]+=dt;if(this.op[i]>=OPEN)this.light(i)}}for(const q of this.gr)q.t+=dt;this.gr=this.gr.filter(q=>q.t<3.4);
    this.prog=damp(this.prog,this.mode=='title'?.55:this.count/25,.8,dt);
    // 尾
    const em=r=>{const n=r*dt;return Math.floor(n)+(this.rnd()<n%1?1:0)};for(let i=em(34+60*this.boost+30*this.pulse);i>0;i--){const b=this.rnd()*this.speed*dt,p=V.mad(M.pt(Sm,[(this.rnd()-.5)*1.7,.2+this.rnd()*.8,Ri.POINT.back+this.rnd()*.6]),d,-b),k=this.pick([0,4,4]);this.spawn(p,V.add(V.mul(d,this.speed*.12),this.rv(1.3)),.7+.8*this.rnd(),k?.16:.07,.01,V.mul(this.pick([PAL[1],PAL[3],PAL[0]]),k?1.3:.9),k,1.2,-1)}
    const rt=M.dir(Sm,[1,0,0]),tp=M.pt(Sm,[0,.12,-1.2]),T=this.trail;if(!T.length||V.dist(tp,T[0].p)>.8){T.unshift({p:tp,r:rt});if(T.length>92)T.pop()}
    if(Math.floor(this.beat)!=this.hoof){this.hoof=Math.floor(this.beat);this.emit('hoof')}
    // 結末
    if(this.mode=='gather'){this.finT+=dt;if(this.finT>1.8){this.mode='finale';this.finT=0;this.emit('gather')}}else if((this.mode=='finale'||this.finT>0)&&this.count>=25){this.finT+=dt;this.finale(dt)}
    const P=this.P;for(let i=0;i<NP;i++){const o=i*16;if(P[o+6]<=0)continue;P[o+6]-=dt;const k=Math.exp(-P[o+14]*dt);P[o+3]*=k;P[o+4]=P[o+4]*k+P[o+15]*dt;P[o+5]*=k;P[o]+=P[o+3]*dt;P[o+1]+=P[o+4]*dt;P[o+2]+=P[o+5]*dt}
    this.shake=damp(this.shake,0,4,dt);this.camera(dt)}

  finale(dt){const t=this.finT;
    if(t<3.6)this.w.goals.forEach((h,i)=>{const s=(i%7)*.16,y0=TOP[h.kind]*h.s+3;for(let q=(30*dt|0)+(this.rnd()<30*dt%1?1:0);q>0;q--){const u=(t-s)/2.2;if(u<0||u>1)continue;const e=u*u*(3-2*u),p=V.mix([h.x,y0,h.z],[0,20+(i%6)*14,0],e);p[1]+=S(e*Math.PI)*(50+(i%5)*16);p[0]+=S(e*14+i)*8*S(e*Math.PI);this.spawn(p,this.rv(2),1.4,1.3,.1,V.mul(PAL[i%3],1.3),this.pick([0,4,4]),.6,-1)}});
    if(t>2.6)this.great=Math.min(1,(t-2.6)/3.4);if(t>2.6&&!this.bang){this.bang=1;this.emit('great')}
    if(t>6){if(this.bang==1){this.bang=2;this.white=.80;this.flare([0,124,0],150,[.8,1.2,1.4],1.6);this.burst([0,118,0],170,64,4);this.emit('wave');this.beatF=Math.floor(this.beat)}this.party=Math.min(1,(t-6)/2)}
    this.wave=this.bang==2?((this.t*220)%1100)+1:0;this.white=damp(this.white||0,0,3,dt);
    if(this.bang==2&&Math.floor(this.beat)>=this.beatF+1){this.beatF=Math.floor(this.beat);const e=this.cam.eye;for(let i=0;i<3;i++){const h=this.pick(this.w.goals),y=TOP[h.kind]*h.s+1;this.flare([h.x,y,h.z],20+14*this.rnd(),V.mul(this.beatF%2?PAL[2]:PAL[0],1.3),.7);this.burst([h.x,y,h.z],16,22,1.6)}if(this.beatF%2==0)this.emit('pon',{v:.5+.3*this.rnd()})}
    if(t>16&&this.mode=='finale'){this.mode='done';this.emit('done')}}

  camera(dt){const c=this.cam,d=this.dir,po=this.portrait;let eye,at,fov,up=[0,1,0],dof=0;
    if(this.mode=='title'){({eye,at,fov,dof}=this.cine());dof=dof||0}
    else if((this.mode=='finale'||this.mode=='done')&&this.finT>0){const t=this.finT,A=this.rel();if(t<9.5){this.cut='f0';const a=.9+t*.075,k=sstep(2,9,t),r=mix(po?250:200,po?330:270,k);eye=[S(a)*r,mix(34,86,k),C(a)*r];at=[0,mix(po?66:56,po?74:52,k),0];fov=po?1.0:.86}
      else{this.cut='f1';const u=Math.min(1,(t-9.5)/12),e=u*u*(3-2*u),ox=-Math.sign(this.pos[0]*C(this.yaw)-this.pos[2]*S(this.yaw))||1;eye=A(mix(2.7,2.0,e),mix(1.15,.62,e)*-ox,mix(2.05,2.16,e));at=A(0,0,po?2.10:2.10);fov=po?.66:.54;dof=1}}
    else{const b=(po?8.2:8.0)+2.6*this.boost,h=(po?4.3:3.6);this.cy+=wrapPi(this.yaw-this.cy)*(1-Math.exp(-3.4*dt));this.cp=damp(this.cp,this.pitch,3,dt);const f=[S(this.cy)*C(this.cp*.7),S(this.cp*.7),C(this.cy)*C(this.cp*.7)],sd=[-C(this.cy),0,S(this.cy)];const o=this.sd=damp(this.sd??.9,clamp(-this.yr*2.2+.9*Math.sign(this.sd??1),-1.8,1.8),.8,dt);
      eye=V.add(V.mad(V.mad(this.pos,f,-b),sd,o),[0,h,0]);at=V.add(V.mad(this.pos,V.norm(V.mix(f,d,.5)),13),[0,po?2.5:1.9,0]);eye[1]=Math.max(eye[1],this.w.H(eye[0],eye[2])+1.5,3);fov=(po?1.06:.86)+.20*this.boost+.06*this.pulse;const r=this.roll*.25;up=[C(this.cy)*S(r),C(r),-S(this.cy)*S(r)];
      // 投げた箱の行方へ、少しだけ顔を向ける
      {let p=null;for(const q of this.orbs)if(q.h>=0&&q.p)p=q.p;if(!p)for(let i=0;i<25;i++){const t=this.goal[i]?this.lit[i]+OPEN:this.op[i];if(t>0&&t<1.7){const h=this.w.goals[i];p=[h.x,ROOF[h.kind]*h.s+5,h.z]}}if(p)this.lp=p;this.la=damp(this.la||0,p?1:0,p?5:2.4,dt);
        if(this.lp&&this.la>.01){const v=V.sub(this.lp,eye),w=V.sub(at,eye),a=wrapPi(Math.atan2(v[0],v[2])-Math.atan2(w[0],w[2])),e=Math.atan2(v[1],Math.hypot(v[0],v[2]))-Math.atan2(w[1],Math.hypot(w[0],w[2]));if(Math.abs(a)<2.2){const k=this.la,m=po?.34:.42,y=clamp(a*.62,-m,m)*k,z=clamp(e*.5,-.16,.12)*k,l=Math.hypot(w[0],w[2]),g=Math.atan2(w[0],w[2])+y;at=[eye[0]+S(g)*l,eye[1]+w[1]+Math.tan(z)*l,eye[2]+C(g)*l]}}}
      if(this.cs){const q=this.cs,h=this.w.goals[q.i],f=this.fa[q.i],u=clamp(q.t/2.15),e=1-(1-u)**2.2,p=[h.x,ROOF[h.kind]*h.s,h.z],L=(x,y,z)=>[p[0]+(C(f)*x+S(f)*z)*BS,p[1]+y*BS,p[2]+(-S(f)*x+C(f)*z)*BS];this.cut='box'+q.i;eye=L(q.s*mix(1.5,.55,e),mix(2.5,1.75,e),mix(po?4.5:3.9,po?3.7:3.2,e));at=L(0,mix(1.0,po?1.30:1.22,e),0);fov=po?.86:.74;up=[0,1,0];dof=2}else this.cut='fly'}
    if(this.shake>.01&&!this.calm){const s=this.shake*.14;eye=V.add(eye,[S(this.t*47)*s,S(this.t*53)*s,S(this.t*41)*s])}
    const cut=this.cut!==this.lastCut;this.lastCut=this.cut;if(this.mode!=this.pm){this.pm=this.mode;this.bl=(this.mode=='play'||this.mode=='free')&&!cut?1:0;this.b0={eye:c.eye.slice(),at:c.at.slice(),fov:c.fov};if(this.mode=='play'||this.mode=='gather')this.bl=0}
    if(this.bl>0){this.bl=Math.max(0,this.bl-dt/1.5);const k=this.bl*this.bl*(3-2*this.bl);eye=V.mix(eye,this.b0.eye,k);at=V.mix(at,this.b0.at,k);fov=mix(fov,this.b0.fov,k)}
    this.cv=dt>0&&!cut?V.mul(V.sub(eye,c.eye),1/dt):[0,0,0];if(V.len(this.cv)>300)this.cv=[0,0,0];c.eye=eye;c.at=at;c.fov=fov;c.up=up;const fd=V.dist(eye,M.pt(this.sl,Ri.FACE));this.dof=dof==2?[V.dist(eye,at),.9,.0085,.10]:dof?[this.fd||fd,dof,.014,.05]:[9.5,.95,.0042,.60]}
  // そりから見た位置(前, 右, 上)。傾いても人物が画面から逃げない
  rel(){const m=this.sl||M.mul(M.tr(...this.pos),M.ry(this.yaw));return(f,r,h)=>M.pt(m,[-r,h,f])}
  // 題名の場面: 寄り、横顔、街の俯瞰、先頭からの煽り
  cine(){const L=7.62,n=Math.floor(this.t/L),u=this.t/L-n,k=this.shotK=[0,2,1,3][n%4],po=this.portrait,A=this.rel();this.cut='t'+n;const e=u*u*(3-2*u);let eye,at,fov,dof=0;
    if(k==0){eye=A(mix(2.5,1.95,e),mix(po?.95:1.5,po?.62:1.1,e),mix(2.02,2.12,e));at=A(po?.0:.25,po?.02:-.62,po?2.02:2.08);fov=po?.62:.50;dof=1}
    else if(k==1){eye=A(mix(.95,.70,u),mix(-1.75,-1.45,u),mix(2.14,2.12,u));at=A(mix(.20,.14,u),0,po?2.05:2.12);fov=po?.60:.48;dof=1}
    else if(k==2){eye=A(mix(-27,-15,u),mix(15,10,u),mix(20,14,u));at=A(24,0,-3);fov=po?1.0:.8;dof=0}
    else{eye=A(mix(6.6,5.6,e),mix(-3.9,-3.3,e),mix(.7,1.1,e));at=A(po?1.5:2.6,0,po?1.85:1.6);fov=po?.86:.66;dof=.8}
    eye[1]=Math.max(eye[1],this.w.H(eye[0],eye[2])+1.2);return{eye,at,fov,dof}}

  view(){const c=this.cam,o=this.out,e=c.eye;let n=0;const put=(x,y,z,s,r,g,b,k)=>{if(n>=MAXP)return;const i=n++*8;o[i]=x;o[i+1]=y;o[i+2]=z;o[i+3]=s;o[i+4]=r;o[i+5]=g;o[i+6]=b;o[i+7]=k};
    const fr=this.beat-Math.floor(this.beat),bt=Math.exp(-fr*4.5);
    if(this.mode=='play'||this.mode=='free'||this.mode=='gather')this.w.goals.forEach((h,i)=>{if(this.goal[i]||this.sent.has(i))return;const y=TOP[h.kind]*h.s+3.2,d=Math.hypot(h.x-e[0],y-e[1],h.z-e[2]),s=Math.max(2.6,d*.016)*(1+.18*bt);put(h.x,y,h.z,s*2.2,.34,.18,.07,0);put(h.x,y,h.z,s*2.3,1.25,.86,.52,3);put(h.x,y,h.z,s*(1.1+1.2*fr),.8*(1-fr),.45*(1-fr),.22*(1-fr),6)});
    const P=this.P;for(let i=0;i<NP;i++){const k=i*16,l=P[k+6];if(l<=0)continue;const u=1-l/P[k+7],nd=Math.hypot(P[k]-e[0],P[k+1]-e[1],P[k+2]-e[2]),f=Math.min(1,(1-u)*2.4)*clamp((nd-2.2)/5);if(f>0){const sh=Math.floor(P[k+13]);put(P[k],P[k+1],P[k+2],mix(P[k+8],P[k+9],u),P[k+10]*f,P[k+11]*f,P[k+12]*f,sh+(P[k+13]-sh+u*.3)%1)}}
    const Sm=this.sl;for(const q of Ri.POINT.lamp){const p=M.pt(Sm,q);put(...p,.95,.46,.24,.09,0)}const boxes=[],rot=M.mul,box=(p,f,s,o,sq=0,dd=0)=>{const d=dd||V.dist(p,e);if(d>900)return;boxes.push({m:rot(M.tr(...p),rot(M.ry(f),M.sc(s*(1+sq*.6),s*(1-sq),s*(1+sq*.6)))),s,o,beat:this.beat,lo:d>85})};
    const grow=t=>{const u=clamp(t/.34)-1;return .37+.63*(1+u*u*(2.9*u+1.9))},sqz=t=>.26*Math.exp(-t*8)*Math.cos(t*22);
    this.w.goals.forEach((h,i)=>{const T=this.mode=='title',t=T?9:this.goal[i]?this.lit[i]+OPEN:this.op[i];if(!(t>0))return;const p=[h.x,ROOF[h.kind]*h.s,h.z],o=motion(t-OPEN+.10,this.beat+i*.5),k=o.bob*.03;box(p,this.fa[i],BS*grow(t),t<OPEN-.10?null:o,sqz(t)-(t>1?k:0));if(o.glow>0){const q=this.tip(i),d=V.dist(q,e),s=Math.max(this.cs||this.close?1.5:3.8,d*.011)*o.glow*(1+.22*bt);if(d<1000){put(...q,s*1.7,.05,.20,.28,0);put(...q,s,.55,.95,1.15,3)}}});
    for(const q of this.gr){const k=sstep(3.4,2.9,q.t);box(q.p,q.f,2.6*grow(q.t)*k+.01,q.t<.3?null:motion(q.t-.3,this.beat),sqz(q.t))}
    for(const q of this.orbs)if(q.p){const k=clamp(q.t),r1=(1-k)*9.2,r2=(1-k)*4.1*q.z,s=mix(.52,1.65,k);boxes.push({m:rot(M.tr(...q.p),rot(M.ry(q.f+r2*.6),rot(M.tr(0,.55*s,0),rot(M.rx(r1),rot(M.rz(r2),rot(M.tr(0,-.55*s,0),M.sc(s,s,s))))))),s,o:null});put(q.p[0],q.p[1]+.5*s,q.p[2],2.6*s,.36,.12,.16,0)}
    {const l=this.tm.deer[4],p=M.pt(l.G[3],this.nose||[.08,-.2,.42]);put(...p,.42+.08*bt,.95,.12,.10,0)}
    {const k=this.great;put(0,62,0,110,.010+.018*k,.055+.07*k,.12+.10*k,0);put(0,123,0,14+34*k*(1+.15*bt),.5+.5*k,.95+.3*k,1.2+.2*k,3)}
    // 家ごとの広がり
    const H=this.hm;for(let i=0;i<25;i++){const h=this.w.goals[i],k=i*4;H[k]=h.x;H[k+1]=h.z;let r=0,w=0;if(this.mode=='title')r=900;else{if(this.goal[i]){r=420*(1-Math.exp(-this.lit[i]*.75));w=Math.exp(-this.lit[i]*1.1)*1.0}if(this.dark>0&&this.mode=='play'){const q=this.dark*this.dark*170;if(q>r){r=q;w=.5*(1-this.dark)}}}H[k+2]=r;H[k+3]=w}H[100]=0;H[101]=0;H[102]=1e5;H[103]=0;
    const T=this.trail,tv=this.tv;let m=0;const hd={p:M.pt(Sm,[0,.12,-1.2]),r:M.dir(Sm,[1,0,0])};const A=[hd,...T];for(let i=0;i<A.length;i++){const a=1-i/(A.length-1||1),q=A[i],w=mix(1.5,.62,a),s=.12*S(i*.35-this.t*7)*(1-a);for(const g of[-1,1]){tv[m*4]=q.p[0]+q.r[0]*w*g;tv[m*4+1]=q.p[1]+q.r[1]*w*g+s;tv[m*4+2]=q.p[2]+q.r[2]*w*g;tv[m*4+3]=a;m++}}
    return{boxes,eye:e,at:c.at,upv:c.up,fov:c.fov,time:this.t,beat:bt,step:Math.floor(this.beat)%240,prog:this.prog,great:this.great,wave:this.wave,party:this.party,homes:H,heroC:this.pos,sleighM:Sm,girlB:this.rd.B,eyeP:this.rd.eye,deer:this.tm.deer,lkA:this.lkA,lkB:this.lkB,amb:this.amb,lines:Ri.lines(Sm,this.tm.deer,this.rd),parts:o,pn:n,trail:tv,tn:A.length>2?m:0,pop:this.pop,vel:this.cv,boost:this.calm?0:Math.max(0,this.boost-.25)*1.3,dof:this.dof,white:this.white||0}}
}
