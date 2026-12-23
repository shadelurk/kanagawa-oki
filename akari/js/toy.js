// 街の部品: れんがの建物、窓の建物、並木、水色のツリー
import{rng}from'./math.js';
// 頂点の種類(色の4番目): 影とにじみの扱いを変える
export const K={plain:0,wall:1,roof:2,snow:3,bulb:4,pane:5,gold:6,crystal:7,star:8,neon:9,trim:10,tree:11,lac:12,velvet:13,stage:14,mini:15,ear:16};
const T=6.2831853,sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l]};
export class Toy{
  constructor(){this.v=[];this.i=[]}
  p(p,n,c,k,u=0,v=0){this.v.push([p[0],p[1],p[2],n[0],n[1],n[2],c[0],c[1],c[2],k,u,v]);return this.v.length-1}
  tri(a,b,c,col,k,uv){const n=norm(cross(sub(b,a),sub(c,a)));this.i.push(this.p(a,n,col,k,...(uv?.[0]||[])),this.p(b,n,col,k,...(uv?.[1]||[])),this.p(c,n,col,k,...(uv?.[2]||[])))}
  quad(a,b,c,d,col,k=0,uv){const n=norm(cross(sub(b,a),sub(c,a))),q=[a,b,c,d].map((p,i)=>this.p(p,n,col,k,...(uv?.[i]||[0,0])));this.i.push(q[0],q[1],q[2],q[0],q[2],q[3])}
  // 四角い箱。壁の座標は幅と高さ(m)
  box(x,y,z,w,h,d,col,k=0,top=null,tk=3){const X=w/2,Z=d/2,a=[x-X,y,z+Z],b=[x+X,y,z+Z],c=[x+X,y,z-Z],e=[x-X,y,z-Z],u=q=>[q[0],q[1]+h,q[2]],f=(p,q,w)=>this.quad(p,q,u(q),u(p),col,k,[[-w/2,y],[w/2,y],[w/2,y+h],[-w/2,y+h]]);f(a,b,w);f(b,c,d);f(c,e,w);f(e,a,d);this.quad(u(a),u(b),u(c),u(e),top||col,top?tk:k)}
  // 回転体。prof: [[半径,高さ],...]
  lathe(prof,n,col,k=0,o=[0,0,0],smooth=true){const m=prof.length,base=this.v.length;let L=0;for(let j=0;j<m;j++){const[r,y]=prof[j];if(j)L+=Math.hypot(r-prof[j-1][0],y-prof[j-1][1]);const q=prof[Math.min(m-1,j+1)],s=prof[Math.max(0,j-1)],nr=q[1]-s[1],ny=-(q[0]-s[0]),l=Math.hypot(nr,ny)||1;for(let i=0;i<=n;i++){const a=i/n*T;this.p([o[0]+Math.cos(a)*r,o[1]+y,o[2]+Math.sin(a)*r],[Math.cos(a)*nr/l,ny/l,Math.sin(a)*nr/l],typeof col=='function'?col(j/(m-1),i/n):col,k,i/n*16,y)}}
    for(let j=0;j<m-1;j++)for(let i=0;i<n;i++){const a=base+j*(n+1)+i,b=a+1,c=a+n+1,d=c+1;this.i.push(a,c,b,b,c,d)}}
  ball(c,r,col,k=0,n=10,m=7){const R=Array.isArray(r)?r:[r,r,r],b=this.v.length;for(let j=0;j<=m;j++){const p=j/m*Math.PI;for(let i=0;i<=n;i++){const a=i/n*T,x=Math.sin(p)*Math.cos(a),y=Math.cos(p),z=Math.sin(p)*Math.sin(a);this.p([c[0]+x*R[0],c[1]+y*R[1],c[2]+z*R[2]],norm([x/R[0],y/R[1],z/R[2]]),typeof col=='function'?col(i/n,j/m):col,k,i/n*16,y)}}
    for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=b+j*(n+1)+i;this.i.push(a,a+1,a+n+1,a+1,a+n+2,a+n+1)}}
  tube(a,b,r,col,k=0,n=6){const d=norm(sub(b,a)),u=norm(cross(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0])),v=cross(d,u),s=this.v.length;for(const p of[a,b])for(let i=0;i<=n;i++){const q=i/n*T,x=[0,1,2].map(j=>u[j]*Math.cos(q)+v[j]*Math.sin(q));this.p([p[0]+x[0]*r,p[1]+x[1]*r,p[2]+x[2]*r],x,col,k)}for(let i=0;i<n;i++)this.i.push(s+i,s+i+1,s+n+1+i,s+i+1,s+n+2+i,s+n+1+i)}
  // 五角の星(前後に厚み)
  star(c,r,col,k=8,th=.3,q=.46){const P=[];for(let i=0;i<10;i++){const a=i/10*T+T/4,l=i%2?r*q:r;P.push([c[0]+Math.cos(a)*l,c[1]+Math.sin(a)*l,c[2]])}for(const s of[1,-1]){const o=[c[0],c[1],c[2]+r*th*s];for(let i=0;i<10;i++){const a=P[i],b=P[(i+1)%10];s>0?this.tri(o,a,b,col,k):this.tri(o,b,a,col,k)}}}
  shard(c,d,l,w,col,k=7){const u=norm(cross(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0])),v=cross(d,u),t=[0,1,2].map(j=>c[j]+d[j]*l),b=[0,1,2].map(j=>c[j]-d[j]*l*.22),P=[0,1,2,3].map(i=>{const a=i/4*T;return[0,1,2].map(j=>c[j]+(u[j]*Math.cos(a)+v[j]*Math.sin(a))*w)});for(let i=0;i<4;i++){this.tri(P[i],P[(i+1)%4],t,col,k);this.tri(P[(i+1)%4],P[i],b,col,k)}}
  pack(){const n=this.v.length,b=new ArrayBuffer(n*24),f=new Float32Array(b),s=new Int8Array(b),u=new Uint8Array(b),h=new Int16Array(b);this.v.forEach((v,i)=>{const o=i*24,q=i*6;f[q]=v[0];f[q+1]=v[1];f[q+2]=v[2];for(let j=0;j<3;j++){s[o+12+j]=Math.round(v[3+j]*127);u[o+16+j]=Math.min(255,Math.round(v[6+j]*255))}u[o+19]=v[9]*10;h[i*12+10]=Math.max(-32767,Math.min(32767,v[10]/64*32767));h[i*12+11]=Math.max(-32767,Math.min(32767,v[11]/64*32767))});
    return{data:b,index:n<65536?new Uint16Array(this.i):new Uint32Array(this.i),count:this.i.length,stride:24}}}
const W=[1,1,1],SN=[.97,.97,1],RED=[.62,.06,.14],GOLD=[.95,.66,.30];
// ---- れんがの建物 ----
function gable(t,w,d,h,rh,o=.55){const X=w/2,Z=d/2;t.box(0,0,0,w,h,d,W,K.wall);for(const s of[1,-1])t.tri([-X*s,h,Z*s],[X*s,h,Z*s],[0,h+rh,Z*s],W,K.wall,[[-X,h],[X,h],[0,h+rh]]);
  const e=X+o,y=h-o*rh/X,D=Z+o,th=.42;for(const s of[1,-1]){const L=Math.hypot(e,h+rh-y),A=[e*s,y,D*s],B=[e*s,y,-D*s],C=[0,h+rh,-D*s],E=[0,h+rh,D*s],up=p=>[p[0],p[1]+th,p[2]];t.quad(up(A),up(B),up(C),up(E),SN,K.snow,[[-D,0],[D,0],[D,L],[-D,L]]);t.quad(A,B,up(B),up(A),W,K.trim,[[-D,0],[D,0],[D,.55],[-D,.55]]);
    t.quad([0,h+rh,D*s],[-e*s,y,D*s],[-e*s,y+th,D*s],[0,h+rh+th,D*s],SN,K.snow);t.quad([e*s,y,D*s],[0,h+rh,D*s],[0,h+rh+th,D*s],[e*s,y+th,D*s],SN,K.snow)}}
const chimney=(t,x,z,y,h=2.4)=>{t.box(x,y,z,1.0,h,1.3,[.8,.55,.75],0,SN,3);t.box(x,y+h,z,1.3,.35,1.6,SN,3,SN,3)};
const flat=(t,w,d,h,y=0)=>{t.box(0,y,0,w,h,d,W,K.wall,SN,3);const q=.5,r=.9;for(const s of[1,-1]){t.box(0,y+h,s*(d/2-q/2+.12),w+.25,r,q,[.9,.85,1],K.trim,SN,3);t.box(s*(w/2-q/2+.12),y+h,0,q,r,d-.5,[.9,.85,1],K.trim,SN,3)}};
const HOUSE=[
  t=>{gable(t,8,9,10.5,4.4);chimney(t,2.3,-2,11.9)},
  t=>{gable(t,7,8,14.8,4.8);chimney(t,-2,-2,16.6,2.6)},
  t=>{gable(t,11,8.5,8.8,3.8);chimney(t,3.4,-1.6,10.2,2.6);chimney(t,-3.6,1.4,10.0,2.4)},
  t=>{flat(t,8.8,8.8,15.5);t.box(1.8,15.5,-1.6,3.2,2.6,3.0,W,K.wall,SN,3);chimney(t,-2.6,2.0,15.5,2.4)},
  t=>{flat(t,12,11,20.5);t.box(-2,20.5,1,4.4,3.0,4.0,W,K.wall,SN,3);chimney(t,3.6,-2.6,20.5,3);chimney(t,3.6,2.4,20.5,2.4)}];
export const HOUSES=HOUSE.length;
export function house(k){const t=new Toy();HOUSE[k](t);return t}

// ---- 灯りを待つ二十五棟 ---- 大きな窓が並び、屋上の台にオルゴールが降りる
const FL=[4,3,4,3,5],FH=4.35;export const TOP=FL.map(f=>f*FH+7.5),ROOF=FL.map(f=>f*FH+.90);
function window_(t,P,id){ // P(横, 高さ, 出)
  const q=(x0,x1,y0,y1,z0,z1,c,k)=>{const a=P(x0,y0,z1),b=P(x1,y0,z1),d=P(x1,y1,z1),e=P(x0,y1,z1);t.quad(a,b,d,e,c,k);t.quad(e,d,P(x1,y1,z0),P(x0,y1,z0),k==3?SN:c,k);t.quad(P(x0,y0,z0),a,e,P(x0,y1,z0),c,k);t.quad(b,P(x1,y0,z0),P(x1,y1,z0),d,c,k)};
  t.quad(P(-1.02,0,.06),P(1.02,0,.06),P(1.02,3.1,.06),P(-1.02,3.1,.06),[.5,id/250,0],K.pane,[[-1.02,0],[1.02,0],[1.02,3.1],[-1.02,3.1]]);
  const f=[1.25,1.15,1.35];q(-1.32,-1.02,-.1,3.2,0,.26,f,0);q(1.02,1.32,-.1,3.2,0,.26,f,0);q(-1.02,1.02,1.52,1.72,0,.16,f,0);q(-1.62,1.62,3.12,3.50,0,.44,f,0);q(-1.70,1.70,3.50,3.78,0,.50,SN,3);q(-1.52,1.52,-.42,-.12,0,.50,f,0);q(-1.02,1.02,-.12,.06,0,.42,SN,3)}
export function landmark(k){const t=new Toy(),n=FL[k],w=12.4,d=12.4,h=n*FH;t.box(0,0,0,w,h,d,W,0,SN,3);let id=k*17+1,xi=0;
  for(let f=0;f<n;f++){const y=f*FH+.85;for(let s=0;s<4;s++){const a=s*Math.PI/2,c=Math.round(Math.cos(a)),S=Math.round(Math.sin(a)),R=w/2;xi=0;for(const x of[-3.9,0,3.9])window_(t,(u,v,o)=>[c*(x+u)+S*(R+o),y+v,-S*(x+u)+c*(R+o)],(id=(id*37+11)%120,id*2+(xi+++f)%2))}
    t.box(0,(f+1)*FH-.36,0,w+.36,.30,d+.36,[1.2,1.1,1.3],0,SN,3)}
  for(const s of[1,-1]){t.box(0,h,s*(d/2+.05),w+.9,.9,.6,W,K.trim,SN,3);t.box(s*(w/2+.05),h,0,.6,.9,d-.3,W,K.trim,SN,3)}t.lathe([[4.7,h],[4.7,h+.62],[4.35,h+.72]],40,[1.0,.80,.62],K.trim);t.lathe([[4.35,h+.72],[4.2,h+.85],[0,h+.95]],40,[.9,.9,1.2],3);return t}

// ---- 並木 ----
export function fir(n=9,lo=0){const t=new Toy();if(lo){for(const[r,y,h]of[[2.4,.8,4.4],[1.9,3.4,3.8],[1.2,5.8,3.4]])t.lathe([[r,y],[r*.45,y+h*.5],[.05,y+h]],n,W,K.tree);return t}t.lathe([[.32,0],[.2,2]],6,[.4,.3,.4],0);t.lathe([[1.7,1.3],[1.0,4.4],[.1,8.6]],8,W,K.tree);const r=rng(11);for(let j=0;j<13;j++){const u=j/12,y=1.3+u*7.2,R=2.75*(1-u)**.85+.2,m=Math.round(11*(1-u)+4);for(let i=0;i<m;i++){const a=(i+(j%2)*.5+r()*.4)/m*T,e=-.42+.55*u+(r()-.5)*.25,d=norm([Math.cos(a),e,Math.sin(a)]),b=[d[0]*R*.35,y,d[2]*R*.35],s=t.v.length;t.shard(b,d,R*.72*(.8+.4*r()),.16+R*.10,W,K.tree);for(let k=s;k<t.v.length;k++){const v=t.v[k];v[10]=a/T*16+(v[0]*-Math.sin(a)+v[2]*Math.cos(a))*1.2;v[11]=v[1]+Math.hypot(v[0],v[2])*.5}}}t.shard([0,9.0,0],[0,1,0],.45,.16,[.9,1,1],K.star);return t}

// ---- 広場のツリー ---- 細い枝と光の粒
export function crystalTree(){const t=new Toy(),r=rng(25);const H=118;for(let j=0;j<46;j++){const u=j/45,y=7+u*(H-9),R=34*(1-u)**.90+1.0,n=Math.max(5,Math.round(38*(1-u)+5));for(let i=0;i<n;i++){const a=(i+(j%2)*.5+r()*.5)/n*T,e=-.36+.60*u+(r()-.5)*.42,d=norm([Math.cos(a),e,Math.sin(a)]),q=R*.34,l=R*.70*(.72+.5*r())+1.4,b=[d[0]*q,y+r()*2.4,d[2]*q];t.shard(b,d,l,.34+l*.042,[.35+.25*r(),.80+.15*r(),1],K.crystal);if(r()<.62){const f=.45+.55*r(),s=.42+.42*r();t.shard([0,1,2].map(k=>b[k]+d[k]*l*f),[0,1,0],s,s*.8,[.72,1,1],K.star)}}}
  t.lathe([[2.6,0],[1.8,14],[.9,H-12],[.2,H]],8,[.6,.9,1],K.crystal);return t}
export function mound(){const t=new Toy();t.lathe([[43,-.5],[42,1.2],[39,1.5],[38.4,3.0],[30,3.4],[29.4,5.0],[10,6.6],[0,7.4]],44,SN,3);return t}
export function bulbs(L){const t=new Toy();L.forEach(([p,r])=>t.ball(p,r,[1,.70,.38],K.bulb,7,5));return t}
