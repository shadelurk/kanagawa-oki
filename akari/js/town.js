// 街の設計: 広場、通り、運河、家並み、木、街灯。乱数の種を固定し、いつも同じ街になる
import{rng,clamp,mix,wrapPi}from'./math.js';
import{HOUSES,TOP}from'./toy.js';
export const W=2048,PLAZA=104,CITY=800;
const T=6.2831853;
export function plan(){
  const r=rng(1225),roads=[],w={roads,houses:[],goals:[],trees:[],lamps:[]};
  // 環状の通りと、少し曲がった大通り
  const ring=(R,wd,k)=>{const p=[];for(let i=0;i<=96;i++){const a=i/96*T,q=R*(1+.045*Math.sin(a*3+k)+.02*Math.sin(a*5+k*2));p.push([Math.cos(a)*q,Math.sin(a)*q])}roads.push({p,w:wd,c:0})};
  ring(150,15,1);ring(265,11,2);ring(395,17,.4);ring(525,11,3);ring(665,14,1.6);ring(790,10,2.6);
  for(let i=0;i<10;i++){const a0=i/10*T+.12,p=[];for(let k=0;k<=34;k++){const u=k/34,R=mix(PLAZA-6,810,u),a=a0+.30*Math.sin(u*2.6+i*1.7)*u;p.push([Math.cos(a)*R,Math.sin(a)*R])}roads.push({p,w:i%5==0?22:i%2?12:16,c:i%5==0?1:0})}
  for(let i=0;i<34;i++){const R0=[272,405,535,672][i%4],R1=R0+[118,116,126,112][i%4],a=(i+.35+r()*.4)/34*T*1.0,p=[];for(let k=0;k<=8;k++){const u=k/8;p.push([Math.cos(a+.05*Math.sin(u*3+i))*mix(R0,R1,u),Math.sin(a+.05*Math.sin(u*3+i))*mix(R0,R1,u)])}roads.push({p,w:8,c:2})}
  // 運河: 街を横切る光る帯
  const canal=[];for(let i=0;i<=80;i++){const x=mix(-1000,1000,i/80);canal.push([x,205+80*Math.sin(x*.0042+.6)+26*Math.sin(x*.011)])}w.canal={p:canal,w:36};
  const segs=[];for(const q of roads)for(let i=0;i+1<q.p.length;i++)segs.push([...q.p[i],...q.p[i+1],q.w/2,q]);for(let i=0;i+1<canal.length;i++)segs.push([...canal[i],...canal[i+1],18,null]);
  const G=64,cell=new Map(),key=(x,z)=>Math.floor((x+1100)/G)*100+Math.floor((z+1100)/G);for(const s of segs){const n=Math.ceil(Math.hypot(s[2]-s[0],s[3]-s[1])/24)+1,seen=new Set();for(let i=0;i<=n;i++){const x=mix(s[0],s[2],i/n),z=mix(s[1],s[3],i/n);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const k=key(x+a*G*.6,z+b*G*.6);if(!seen.has(k)){seen.add(k);if(!cell.has(k))cell.set(k,[]);cell.get(k).push(s)}}}}
  const road=(x,z,skip)=>{let b=99;for(const s of cell.get(key(x,z))||[]){if(s[5]===skip&&skip)continue;const dx=s[2]-s[0],dz=s[3]-s[1],u=clamp(((x-s[0])*dx+(z-s[1])*dz)/(dx*dx+dz*dz)),d=Math.hypot(x-s[0]-dx*u,z-s[1]-dz*u)-s[4];if(d<b)b=d}return b};w.road=road;
  const occ=new Map(),free=(x,z,q)=>{const i=Math.floor(x/20),j=Math.floor(z/20);for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)for(const o of occ.get((i+a)*1000+j+b)||[])if(Math.hypot(o[0]-x,o[1]-z)<o[2]+q)return false;return true},put=(x,z,q)=>{const k=Math.floor(x/20)*1000+Math.floor(z/20);if(!occ.has(k))occ.set(k,[]);occ.get(k).push([x,z,q])};
  // 二十五軒: ひまわりの種の並びで散らし、近くの通りに面して建てる
  const spots=[];for(const q of roads){if(q.w<10)continue;for(let i=1;i<q.p.length-1;i++){const[a,b]=[q.p[i-1],q.p[i+1]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),tx=(b[0]-a[0])/l,tz=(b[1]-a[1])/l;for(const s of[1,-1]){const o=q.w/2+12.5,x=q.p[i][0]-tz*o*s,z=q.p[i][1]+tx*o*s;if(road(x,z)>10.5&&Math.hypot(x,z)>PLAZA+34)spots.push([x,z,Math.atan2(tz*s,-tx*s)])}}}
  const kinds=[0,2,1,3,4];for(let i=0;i<25;i++){const R=Math.sqrt((i+1.6)/26.5)*735,a=i*2.39996+.7,X=Math.cos(a)*R,Z=Math.sin(a)*R;let b=1e9,p=null;for(const s of spots){if(!free(s[0],s[1],70))continue;const d=Math.hypot(s[0]-X,s[1]-Z);if(d<b){b=d;p=s}}if(!p)p=spots[i*7%spots.length];const k=kinds[i%5];put(p[0],p[1],15);w.goals.push({x:p[0],y:0,z:p[1],rot:Math.PI/2-p[2]+Math.PI/2,kind:k,s:1.12,id:i})}
  // 通りに面した向きを、いちばん近い道の側へ直す
  for(const g of w.goals){let b=1e9;for(let k=0;k<16;k++){const a=k/16*T,d=road(g.x+Math.sin(a)*12,g.z+Math.cos(a)*12);if(d<b){b=d;g.rot=a}}}
  const near=(x,z)=>{let b=1e9,j=0;w.goals.forEach((g,i)=>{const d=Math.hypot(g.x-x,g.z-z);if(d<b){b=d;j=i}});return[j,b]};w.near=near;
  // 家並み
  const HW=[[4.7,5.2],[4.1,4.7],[6.2,5.0],[4.7,4.7],[6.3,5.9]];
  for(const q of roads){let left=[2,2];for(let i=0;i+1<q.p.length;i++){const a=q.p[i],b=q.p[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]),tx=(b[0]-a[0])/l,tz=(b[1]-a[1])/l;for(const s of[0,1]){let u=left[s];while(u<l){const R=Math.hypot(a[0]+tx*u,a[1]+tz*u),in_=clamp(1-(R-150)/420),k=r()<in_*.62?(r()<.55?4:1):[0,0,1,2,2,3][r()*6|0],sc=.92+r()*.26,sy=(k==4||k==1?.85+r()*.75*in_+.12:.9+r()*.3),[hw,hd]=HW[k],S=s?1:-1,o=q.w/2+hd*sc+2.6,x=a[0]+tx*u-tz*o*S,z=a[1]+tz*u+tx*o*S;
        if(road(x,z)>hd*sc*.98&&Math.hypot(x,z)>PLAZA+16&&free(x,z,Math.max(hw,hd)*sc*1.02)){put(x,z,Math.max(hw,hd)*sc*1.02);const[g,d]=near(x,z);w.houses.push({x,z,rot:Math.atan2(tz*S,-tx*S)+0,k,s:sc,sy,g,d,seed:r()});u+=hw*sc*2+1.6}else u+=3}left[s]=u-l}}}
  for(const h of w.houses){let b=1e9,rr=h.rot;for(const d of[0,1.5708,3.14159,-1.5708]){const a=h.rot+d,v=road(h.x+Math.sin(a)*8,h.z+Math.cos(a)*8);if(v<b){b=v;rr=a}}h.rot=rr}
  // 木: 大通りの並木、広場、空き地
  const tree=(x,z,s)=>{if(road(x,z)<1.2||!free(x,z,2.4*s))return;put(x,z,2.0*s);const[g]=near(x,z);w.trees.push({x,z,s,g,seed:r(),rot:r()*T})};
  for(let i=0;i<40;i++){const a=i/40*T;tree(Math.cos(a)*(PLAZA+8),Math.sin(a)*(PLAZA+8),1.25)}
  for(const q of roads)if(q.w>13)for(let i=0;i+1<q.p.length;i++){const a=q.p[i],b=q.p[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.floor(l/17);for(let k=0;k<n;k++)for(const s of[1,-1]){const u=(k+.5)/n,o=q.w/2+1.9;tree(mix(a[0],b[0],u)-(b[1]-a[1])/l*o*s,mix(a[1],b[1],u)+(b[0]-a[0])/l*o*s,.72+r()*.2)}}
  for(let i=0;i<2600;i++){const a=r()*T,R=Math.sqrt(r())*980;tree(Math.cos(a)*R,Math.sin(a)*R,(R>800?1.5:.95)+r()*.8)}
  // 街灯
  const lamp=(x,z,c)=>{const[g,d]=near(x,z);w.lamps.push([x,z,g,c])};for(const q of roads){const st=q.w>13?13:17;let u=st/2;for(let i=0;i+1<q.p.length;i++){const a=q.p[i],b=q.p[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]);while(u<l){for(const s of[1,-1]){const o=q.w/2-.6;lamp(mix(a[0],b[0],u/l)-(b[1]-a[1])/l*o*s,mix(a[1],b[1],u/l)+(b[0]-a[0])/l*o*s,q.c==1?2:q.w<10?1:0)}u+=st}u-=l}}
  for(let i=0;i<56;i++){const a=i/56*T;lamp(Math.cos(a)*(PLAZA+1),Math.sin(a)*(PLAZA+1),3)}
  for(let i=0;i+1<canal.length;i+=1){const a=canal[i];if(Math.hypot(...a)<900)for(const s of[1,-1])lamp(a[0],a[1]+19*s,3)}
  // 高さの地図(飛ぶ高さの下限に使う)
  const N=256,c=W/N,H=new Float32Array(N*N),HT=[16,21,14,19,25],add=(x,z,q,h)=>{for(let j=Math.floor((z-q+W/2)/c);j<=(z+q+W/2)/c;j++)for(let i=Math.floor((x-q+W/2)/c);i<=(x+q+W/2)/c;i++)if(i>=0&&j>=0&&i<N&&j<N&&h>H[j*N+i])H[j*N+i]=h};
  for(const h of w.houses)add(h.x,h.z,5,HT[h.k]*h.s*h.sy);for(const t of w.trees)add(t.x,t.z,1,8.5*t.s);const top=TOP.map(v=>v+5.5);for(const g of w.goals)add(g.x,g.z,8,top[g.kind]*g.s);
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=(i+.5)*c-W/2,z=(j+.5)*c-W/2,d=Math.hypot(x,z);if(d<42)H[j*N+i]=Math.max(H[j*N+i],136*Math.max(0,1-d/44)+10)}
  const B=H.slice();for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){const o=j*N+i;H[o]=Math.max(B[o]*.7,(B[o]*2+B[o-1]+B[o+1]+B[o-N]+B[o+N])/6)}
  w.H=(x,z)=>{const u=clamp((x+W/2)/c-.5,0,N-1.01),v=clamp((z+W/2)/c-.5,0,N-1.01),i=u|0,j=v|0,f=u-i,g=v-j,o=j*N+i;return mix(mix(H[o],H[o+1],f),mix(H[o+N],H[o+N+1],f),g)};
  return w}

// 地面の地図: 通り(赤)、運河(緑)、街灯のにじみ(青)、広場(不透明度の代わりに別の面)
export function paint(w,size=2048){
  const cv=document.createElement('canvas');cv.width=cv.height=size;const g=cv.getContext('2d'),s=size/W,X=x=>(x+W/2)*s;
  g.fillStyle='#000';g.fillRect(0,0,size,size);g.globalCompositeOperation='lighter';g.lineJoin=g.lineCap='round';
  const line=(p,wd,col)=>{g.strokeStyle=col;g.lineWidth=wd*s;g.beginPath();p.forEach((q,i)=>i?g.lineTo(X(q[0]),X(q[1])):g.moveTo(X(q[0]),X(q[1])));g.stroke()};
  const c2=document.createElement('canvas');c2.width=c2.height=size;const h=c2.getContext('2d');h.lineJoin=h.lineCap='round';h.fillStyle='#000';h.fillRect(0,0,size,size);h.strokeStyle='#f00';const l2=(p,wd,col)=>{h.strokeStyle=col;h.lineWidth=wd*s;h.beginPath();p.forEach((q,i)=>i?h.lineTo(X(q[0]),X(q[1])):h.moveTo(X(q[0]),X(q[1])));h.stroke()};
  l2(w.canal.p,w.canal.w,'#0f0');for(const q of w.roads)l2(q.p,q.w,'#f00');h.fillStyle='#0f0';h.beginPath();h.arc(X(0),X(0),(PLAZA-14)*s,0,7);h.fill();h.fillStyle='#000';h.beginPath();h.arc(X(0),X(0),42*s,0,7);h.fill();
  g.drawImage(c2,0,0);
  const sp=document.createElement('canvas');sp.width=sp.height=64;const q=sp.getContext('2d'),gr=q.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(0,0,255,.62)');gr.addColorStop(.35,'rgba(0,0,255,.26)');gr.addColorStop(1,'rgba(0,0,255,0)');q.fillStyle=gr;q.fillRect(0,0,64,64);for(const[x,z]of w.lamps){const r=17*s;g.drawImage(sp,X(x)-r,X(z)-r,r*2,r*2)}
  for(const o of w.goals){const r=36*s;g.drawImage(sp,X(o.x)-r,X(o.z)-r,r*2,r*2)}
  return cv}
