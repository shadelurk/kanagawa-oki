// そりの隊列。トナカイの走り、サンタの姿勢、なびく髪、手綱
import{M,V,clamp,mix}from'./math.js';
let J=null,INV={};
export function setCast(c){J=c.J;for(const k of['girl','deer','bunny','ear'])INV[k]=J[k].joint.map(p=>M.tr(-p[0],-p[1],-p[2]))}
export const SEAT=[0,.545,-.06],FACE=[0,2.17,.0];
export const POINT={lamp:[[-.70,1.30,-1.09],[.70,1.30,-1.09]],throw:[-.62,2.25,.62],back:-1.5};
export const TEAM=[{x:.92,z:4.2,ph:.0},{x:-.92,z:4.4,ph:.43},{x:.90,z:7.2,ph:.71},{x:-.90,z:7.05,ph:.22},{x:0,z:10.1,ph:.55,lead:true}];
const S=Math.sin,TAU=6.2831853,SC=1.12,ID=M.id();
const BP=[-1,0,1,1,3,1,5,0,2,2,0,0];
export const solve=(k,root,R,n)=>{const q=J[k],P=q.parent||(k=='ear'?[-1,0,1,2,3,4]:BP),G=new Array(n),B=new Float32Array(n*16);for(let i=0;i<n;i++){const a=P[i],j=q.joint[i],o=a<0?[0,0,0]:q.joint[a];G[i]=M.mul(a<0?root:G[a],M.mul(M.tr(j[0]-o[0],j[1]-o[1],j[2]-o[2]),R[i]||ID));B.set(M.mul(G[i],INV[k][i]),i*16)}return{B,G}};
function deer(root,ph,look){const p=ph*TAU,s=S,c=Math.cos,pos=x=>Math.max(0,x),R=new Array(19);
  R[0]=M.mul(M.tr(0,.085*s(p+2.2),0),M.rx(.075*s(p+.6)));R[1]=M.mul(M.rx(-.12*s(p+.6)),M.ry(look*.25));R[2]=M.mul(M.rx(-.10+.10*s(p+1.5)),M.ry(look*.35));R[3]=M.mul(M.rx(.10-.09*s(p+1.5)),M.ry(look*.3));
  const fore=(k,q)=>{const f=pos(c(q));R[k]=M.rx(-.12-.78*s(q));R[k+1]=M.rx(.28+1.35*f);R[k+2]=M.rx(.25+.75*f)};fore(4,p);fore(7,p+.75);
  const hind=(k,q)=>{const f=pos(c(q));R[k]=M.rx(-.02-.62*s(q));R[k+1]=M.rx(.62*f-.12+.2*pos(-s(q)));R[k+2]=M.rx(-1.05*f+.12+.35*pos(-s(q)));R[k+3]=M.rx(.75*f+.15)};hind(10,p+3.5);hind(14,p+4.1);R[18]=M.rx(.5+.35*s(p+1));return solve('deer',root,R,19)}
export function team(pos,yaw,pitch,roll,kY,t,beat){
  const at=(z,x,y=0)=>{const n=5,h=z/n;let p=pos.slice(),a=yaw;for(let i=0;i<n;i++){a+=kY*h;p=V.add(p,[Math.sin(a)*Math.cos(pitch)*h,Math.sin(pitch)*h,Math.cos(a)*Math.cos(pitch)*h])}const r=roll*(1-Math.min(1,z/20));return M.mul(M.mul(M.mul(M.mul(M.tr(p[0],p[1],p[2]),M.ry(a)),M.rx(-pitch)),M.rz(r)),M.tr(x,y,0))};
  const out=TEAM.map(d=>({...deer(M.mul(at(d.z,d.x+.08*S(t*1.1+d.ph*17),.08*S(t*1.7+d.ph*9)),M.sc(SC,SC,SC)),(beat*.5+d.ph)%1,clamp(kY*14,-.7,.7)),lead:!!d.lead}));return{S:at(0,0),deer:out}}
// ---- サンタ ---- 腕は手の行き先から逆算する
const turnTo=(a,b)=>{a=V.norm(a);b=V.norm(b);const c=clamp(V.dot?V.dot(a,b):a[0]*b[0]+a[1]*b[1]+a[2]*b[2],-1,1);if(c>.99999)return M.id();let k=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],s=Math.hypot(...k);if(s<1e-6){k=[0,0,1];s=1}k=k.map(v=>v/s);const g=Math.acos(c),C=Math.cos(g),Z=Math.sin(g),q=1-C,[x,y,z]=k;return[C+x*x*q,y*x*q+z*Z,z*x*q-y*Z,0,x*y*q-z*Z,C+y*y*q,z*y*q+x*Z,0,x*z*q+y*Z,y*z*q-x*Z,C+z*z*q,0,0,0,0,1]};
const rotOf=m=>{const o=m.slice();o[12]=o[13]=o[14]=0;return o};
function arm(G,B,k,hand,pole,twist){const q=J.girl.joint,a=q[k],b=q[k+1],c=q[k+2],h=J.girl.joint[k==6?13:18],pr=k-1,s=M.pt(G[pr],V.sub(a,q[pr])),L1=V.dist(a,b),L2=V.dist(b,c)+.085;let d=V.sub(hand,s),l=V.len(d);const mx=(L1+L2)*.992;if(l>mx){hand=V.mad(s,d,mx/l);d=V.sub(hand,s);l=mx}
  const u=V.mul(d,1/l),x=(L1*L1-L2*L2+l*l)/(2*l),y=Math.sqrt(Math.max(0,L1*L1-x*x));let n=V.mad(pole,u,-(pole[0]*u[0]+pole[1]*u[1]+pole[2]*u[2]));n=V.norm(n);const e=V.add(V.mad(s,u,x),V.mul(n,y)),R2=rotOf(G[pr]);
  const r1=M.mul(turnTo(M.dir(R2,V.sub(b,a)),V.sub(e,s)),R2);G[k]=M.mul(M.tr(...s),r1);const r2=M.mul(turnTo(M.dir(r1,V.sub(c,b)),V.sub(hand,e)),r1);G[k+1]=M.mul(M.tr(...e),r2);const w=M.pt(G[k+1],V.sub(c,b));G[k+2]=M.mul(M.tr(...w),M.mul(r2,twist||ID));for(let i=k;i<k+3;i++)B.set(M.mul(G[i],INV.girl[i]),i*16);return M.pt(G[k+2],V.sub(h,c))}
// a: {look, nod, tilt, lean, wave, toss, joy, dance, reach:[先,強さ], turn, wind, gaze, shut, smile, open, brow, grip:[右,左]}
// 骨: 0腰 1背 2胸 3首 4頭 5肩 6上腕 7前腕 8手(右) 9-12(左) 13-17指(右) 18-22指(左) 23-26すそ前後右左 27ケープ 28-33髪 34前髪 35-37帽子 38,39まぶた 40瞳 41口角 42眉 43あご
const NB=50,CP=[.60,.12,.92,.35];
export function girl(R,t,beat,a){
  const s=S,q=new Array(NB),bt=beat*Math.PI,b=Math.abs(s(bt)),sw=s(bt),up=s(Math.min(1,a.toss*1.5)*Math.PI),w=a.wave,joy=a.joy,dn=a.dance,wd=a.wind,sd=(a.side??.5)*wd,lk=a.look,nod=a.nod||0;
  q[0]=M.mul(M.tr(0,-.018*b*(1+dn),0),M.mul(M.rz(.026*sw*(1+dn*1.6)+a.turn*.09),M.ry(lk*.10+.07*sw*dn)));q[1]=M.mul(M.rx(.04+.12*a.lean-.06*up),M.rz(-.020*sw*(1+dn)));q[2]=M.mul(M.ry(lk*.22-.22*up),M.mul(M.rx(.02+.02*b),M.rz(-.026*sw*(1+dn))));
  q[3]=M.mul(M.ry(lk*.24),M.rx(.02-.05*nod));q[4]=M.mul(M.ry(lk*.42),M.mul(M.rx(-.05*a.lean+.03*b*(1+dn)+nod),M.rz((a.tilt||0)+.035*sw*(1+dn))));
  // 裾とケープ: 風で後ろへ。拍で少しふくらむ
  const f1=t*5.2,fl=.05*b*(1+dn);q[23]=M.rx(.03-.05*wd-fl+.03*s(f1));q[24]=M.rx(.05+.20*wd+fl+.05*s(f1-1));q[25]=M.rz(-.03-fl-.05*wd-.03*s(f1+.6)-.05*a.turn);q[26]=M.rz(.03+fl+.05*wd+.03*s(f1+1.4)-.05*a.turn);q[27]=M.mul(M.rx(.03+.26*wd+.07*wd*s(f1*1.25)),M.rz(.05*s(f1*.8)));
  // 髪: 毛先ほど大きく流れる
  const f0=t*4.6,lay=.06+.30*wd;q[28]=M.mul(M.rx(lay*.55+.05*s(f0)),M.rz(a.turn*.10-lk*.06+.12*sd));q[29]=M.mul(M.rx(lay*.60+.09*s(f0-.9)),M.rz(.07*s(f0*.7)+.10*sd));for(const[k,g]of[[30,-1],[32,1]]){const f=f0+g*.9;q[k]=M.mul(M.rx(lay*.50+.05*s(f-.5)),M.rz(g*(.015+.03*wd)+.035*s(f*.8)+a.turn*.08+.10*sd));q[k+1]=M.mul(M.rx(lay*.55+.10*s(f-1.5)),M.rz(g*.03*wd+.07*s(f*.8-1)+.12*sd))}
  q[34]=M.mul(M.rx(-.02+.04*s(t*5+1)*(.4+wd)),M.rz(.04*s(t*4.4)*(.4+wd)+.05*sd+a.turn*.04));
  q[35]=M.mul(M.rx(.10*wd+.05*s(t*3.6)),M.rz(.05*s(t*3.1+1)+.04*sw));q[36]=M.mul(M.rx(.28*wd+.12*s(t*3.6-.8)),M.rz(.04+.12*s(t*3.1)+.10*sw));q[37]=M.rz(.08*s(t*3.1-.8));
  // 目、眉、口。まばたきは早く閉じて、ゆっくり開く
  const bl=(t+.7*s(t*.37))%3.9,cl=bl<.07?bl/.07:bl<.10?1:bl<.24?1-(bl-.10)/.14:0,shut=clamp(Math.max(a.still?0:cl,a.shut||0)),gz=[clamp((a.gaze?.[0]??lk*.25),-1,1),clamp(a.gaze?.[1]??0,-1,1)],sm=clamp(a.smile??(.25+.6*Math.max(joy,dn,w))),op=clamp(a.open??(.75*Math.max(joy,dn*.6,up*.5)));
  for(const[i,h]of[[38,shut],[39,Math.max(shut,a.wink||0)]])q[i]=M.mul(M.tr(0,-.0173*h,.0052*h),M.sc(1,1-.35*h,1));q[40]=M.tr(.0062*gz[0],.0040*gz[1]-.001*shut,0);q[41]=M.tr(0,.0080*sm,-.0014*sm);q[42]=M.tr(0,.006*(a.brow??(.3*joy))-.003*shut,0);q[43]=M.rx(.15*op);
  // 指: 手綱を握る / 開く
  const ht=a.hat||0,hi=clamp(Math.max(w,up,joy,dn,ht)),gr=a.grip||[1-hi*.86,1];for(const[k,g,m]of[[13,1,gr[0]],[18,-1,gr[1]]]){q[k]=M.rz(g*(.12+.95*m));q[k+1]=M.rz(g*(.14+1.15*m));q[k+2]=M.rz(g*(.10+.80*m));q[k+3]=M.mul(M.rz(g*.35*m),M.ry(g*.25*m));q[k+4]=M.rz(g*.55*m)}
  // 肩: 腕を下ろすぶん、わずかに下げて前へ
  q[5]=M.mul(M.ry(.16),M.rz(.10-.34*hi));q[9]=M.mul(M.ry(-.16),M.rz(-.10));
  const g=solve('girl',M.mul(R,M.tr(...SEAT)),q,NB),at=p=>M.pt(R,p),rn=.03*s(t*3.1);
  const T0=[-.17,1.56+rn-.02*b,.42-a.turn*.04],Tw=[-.60+.10*s(t*7),2.36+.05*b,.26],Tt=[-.66,2.34,mix(-.35,.70,clamp((a.toss-.25)*2.4))],Td=[-.44+.10*sw,2.40+.10*b,.30],Th=[-.26,2.33,.12];let tr=T0;const k=Math.max(w,1e-4)+up+Math.max(joy,dn)+ht;if(hi>0){const m=[0,1,2].map(i=>(Tw[i]*w+Tt[i]*up+Td[i]*Math.max(joy,dn)+Th[i]*ht)/k);tr=V.mix(T0,m,hi*hi*(3-2*hi))}
  if(a.reach?.[1])tr=V.mix(tr,M.pt(M.inv(R),a.reach[0]),a.reach[1]);
  const kid=k=>{for(let i=k;i<k+5;i++){const p=J.girl.parent[i],o=J.girl.joint[p],j=J.girl.joint[i];g.G[i]=M.mul(g.G[p],M.mul(M.tr(j[0]-o[0],j[1]-o[1],j[2]-o[2]),q[i]));g.B.set(M.mul(g.G[i],INV.girl[i]),i*16)}};
  // ケープ: 腕が下りたぶん、斜め前と斜め後ろの布も垂らす。腕が前に出ると前の布は押し出される
  const droop=(k,g_)=>{const Ci=M.inv(rotOf(g.G[2])),d=V.norm(M.dir(Ci,M.dir(rotOf(g.G[k]),V.sub(J.girl.joint[k+1],J.girl.joint[k])))),el=Math.asin(clamp(-d[1],-1,1)),fw=Math.max(0,d[2]),dr=clamp(el-.42,-.6,1);const set=(i,a,f)=>{const h=[g_*Math.sin(a),0,Math.cos(a)],m=turnTo(h,[h[0]*Math.cos(f),-Math.sin(f),h[2]*Math.cos(f)]),o=J.girl.joint[i],p=J.girl.joint[2];g.G[i]=M.mul(g.G[2],M.mul(M.tr(o[0]-p[0],o[1]-p[1],o[2]-p[2]),m));g.B.set(M.mul(g.G[i],INV.girl[i]),i*16)};{const i=g_<0?48:49,o=J.girl.joint[i],p=J.girl.joint[2],r=V.norm(V.sub(J.girl.joint[k+1],J.girl.joint[k])),m=turnTo(r,V.norm([d[0],d[1],d[2]*CP[3]]));g.G[i]=M.mul(g.G[2],M.mul(M.tr(o[0]-p[0],o[1]-p[1],o[2]-p[2]),m));g.B.set(M.mul(g.G[i],INV.girl[i]),i*16)}set(g_<0?44:46,.87,CP[0]*dr-CP[1]*fw+.03*s(f1+g_));set(g_<0?45:47,2.27,CP[2]*dr-.07*wd+.04*s(f1*1.1+g_))};
  const hr=arm(g.G,g.B,6,at(tr),M.dir(R,V.mix([-.42,-.80,-.34],[-.8,-.75,-.30],hi)),a.palm?M.rx(-2.8*a.palm):hi>.3?M.rx(-.5*hi):null),hl=arm(g.G,g.B,10,at([.17,1.54-rn-.02*b,.43+a.turn*.04]),M.dir(R,[.42,-.80,-.34]));kid(13);kid(18);droop(6,-1);droop(10,1);
  return{...g,hand:[hr,hl],free:Math.max(hi,a.reach?.[1]||0),shut}}

// 手綱と引き綱: 四角い断面の細い帯を毎フレーム組む
const NV=2600,buf=new ArrayBuffer(NV*24),F=new Float32Array(buf),I8=new Int8Array(buf),U8=new Uint8Array(buf),IX=new Uint16Array(NV*6);let nv=0,ni=0;
const line=(a,b,sag,r,c,n=8)=>{let pr=null;const d=V.norm(V.sub(b,a)),x=V.norm(V.cross(d,[0,1,0])),y=V.cross(x,d);for(let i=0;i<=n;i++){const u=i/n,p=V.mix(a,b,u);p[1]-=sag*4*u*(1-u);const s=nv;for(let k=0;k<4;k++){const e=k*Math.PI/2,nx=[0,1,2].map(j=>x[j]*Math.cos(e)+y[j]*Math.sin(e)),q=nv*6,o=nv*24;F[q]=p[0]+nx[0]*r;F[q+1]=p[1]+nx[1]*r;F[q+2]=p[2]+nx[2]*r;for(let j=0;j<3;j++){I8[o+12+j]=nx[j]*127;U8[o+16+j]=c[j]*255}U8[o+19]=0;nv++}if(pr!=null)for(let k=0;k<4;k++){const k1=(k+1)%4;IX.set([pr+k,s+k,pr+k1,pr+k1,s+k,s+k1],ni);ni+=6}pr=s}};
export function lines(Sm,deer,rd){nv=ni=0;const red=[.55,.07,.13],lt=[.34,.16,.16],gir=(d,s)=>M.pt(d.G[1],[.272*s,-.05,.02]),hip=(d,s)=>M.pt(d.G[0],[.292*s,-.03,-.14]),neck=(d,s)=>M.pt(d.G[2],[.205*s,.02,.10]);
  for(const d of deer)for(const s of[1,-1])line(gir(d,s),hip(d,s),0,.017,red,2);
  for(const s of[1,-1]){const i=s>0?0:1;line(M.pt(Sm,[.40*s,.52,1.13]),hip(deer[i],-s),.05,.017,red,6);line(M.pt(Sm,[.52*s,.36,1.58]),hip(deer[i],s),.05,.017,red,6);line(gir(deer[i],1),hip(deer[i+2],1),.04,.015,red,4);line(gir(deer[i],-1),hip(deer[i+2],-1),.04,.015,red,4);line(gir(deer[i+2],-s),hip(deer[4],s),.05,.015,red,4)}
  for(const s of[1,-1]){const i=s>0?0:1,h=rd.free>.25?rd.hand[1]:rd.hand[s>0?1:0],a=neck(deer[i],-s*.6),b=neck(deer[i+2],-s*.6),c=neck(deer[4],s);line(h,a,.16,.012,lt,8);line(a,b,.12,.012,lt,4);line(b,c,.12,.012,lt,4)}
  return{v:new Uint8Array(buf,0,nv*24),i:IX.subarray(0,ni),n:ni}}
