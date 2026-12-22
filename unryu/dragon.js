'use strict';
/* ================= the dragon =================
   A spine sampled from the path the head has flown, a scaled body swept along it,
   and a head, jaw, limbs sculpted from distance functions. Units are metres. */
const D={N:96,LEN:132};
const smin=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25},smax=(a,b,k)=>-smin(-a,-b,k);
const cone=(p,a,b,r1,r2,fy=1)=>{const bx=b[0]-a[0],by=(b[1]-a[1])*fy,bz=b[2]-a[2],px=p[0]-a[0],py=(p[1]-a[1])*fy,pz=p[2]-a[2],t=clamp((px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz),0,1);return hypot(px-bx*t,py-by*t,pz-bz*t)-lerp(r1,r2,t)};
const ell=(p,c,r)=>{const x=(p[0]-c[0])/r[0],y=(p[1]-c[1])/r[1],z=(p[2]-c[2])/r[2],k=hypot(x,y,z);return(k-1)*min(r[0],r[1],r[2])};
const surfNets=(f,lo,hi,h,skip)=>{const n=[0,1,2].map(i=>ceil((hi[i]-lo[i])/h)+1),F=new Float32Array(n[0]*n[1]*n[2]),id=(i,j,k)=>(k*n[1]+j)*n[0]+i;
  for(let k=0;k<n[2];k++)for(let j=0;j<n[1];j++)for(let i=0;i<n[0];i++){const p=[lo[0]+i*h,lo[1]+j*h,lo[2]+k*h];F[id(i,j,k)]=skip&&skip(p)?1:f(p)}
  const V=[],vi=new Int32Array(F.length).fill(-1),I=[],E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
  for(let k=0;k<n[2]-1;k++)for(let j=0;j<n[1]-1;j++)for(let i=0;i<n[0]-1;i++){let m=0,x=0,y=0,z=0,c=0;const g=[];for(let q=0;q<8;q++){const v=F[id(i+(q&1),j+(q>>1&1),k+(q>>2))];g.push(v);if(v<0)m|=1<<q}if(!m||m===255)continue;for(const[a,b]of E){if((g[a]<0)===(g[b]<0))continue;const t=g[a]/(g[a]-g[b]);x+=lerp(a&1,b&1,t);y+=lerp(a>>1&1,b>>1&1,t);z+=lerp(a>>2,b>>2,t);c++}vi[id(i,j,k)]=V.length;V.push([lo[0]+(i+x/c)*h,lo[1]+(j+y/c)*h,lo[2]+(k+z/c)*h])}
  const qd=(a,b,c,d,s)=>{if(a<0||b<0||c<0||d<0)return;s?I.push(a,b,c,a,c,d):I.push(a,c,b,a,d,c)};
  for(let k=1;k<n[2]-1;k++)for(let j=1;j<n[1]-1;j++)for(let i=1;i<n[0]-1;i++){const a=F[id(i,j,k)]<0;if(a!==(F[id(i+1,j,k)]<0))qd(vi[id(i,j-1,k-1)],vi[id(i,j,k-1)],vi[id(i,j,k)],vi[id(i,j-1,k)],a);if(a!==(F[id(i,j+1,k)]<0))qd(vi[id(i-1,j,k-1)],vi[id(i-1,j,k)],vi[id(i,j,k)],vi[id(i,j,k-1)],a);if(a!==(F[id(i,j,k+1)]<0))qd(vi[id(i-1,j-1,k)],vi[id(i,j-1,k)],vi[id(i,j,k)],vi[id(i-1,j,k)],a)}
  return{V,I}};
/* material ids used by the shader: 0 scales, 1 gold/ivory plate, 2 eye, 3 mouth, 4 tooth/claw, 5 horn */
class Part{constructor(){this.p=[];this.n=[];this.c=[];this.i=[]}
  add(m,f,mat){const b=this.p.length/3,e=.03;for(const p of m.V){const n=norm([f([p[0]+e,p[1],p[2]])-f([p[0]-e,p[1],p[2]]),f([p[0],p[1]+e,p[2]])-f([p[0],p[1]-e,p[2]]),f([p[0],p[1],p[2]+e])-f([p[0],p[1],p[2]-e])]);this.p.push(...p);this.n.push(...n);const c=mat(p,n);this.c.push(c[0],c[1])}for(const k of m.i||m.I)this.i.push(k+b)}
  /* tapered tube through points [x,y,z,r] */
  tube(pts,mat,ns=9,sub=5){const P=[];for(let i=0;i<pts.length-1;i++)for(let s=0;s<sub;s++){const t=s/sub,a=pts[max(0,i-1)],b=pts[i],c=pts[i+1],d=pts[min(pts.length-1,i+2)];P.push([0,1,2,3].map(k=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t*t*t)))}P.push(pts[pts.length-1]);
    const b=this.p.length/3;let u=[0,1,0];P.forEach((p,i)=>{const T=norm(sub3(P[min(i+1,P.length-1)],P[max(i-1,0)]));let x=cross(T,abs(T[1])>.93?[1,0,0]:[0,1,0]);x=norm(x);const y=cross(x,T);for(let j=0;j<ns;j++){const a=j/ns*2*PI,n=add(mul(x,cos(a)),y,sin(a));this.p.push(p[0]+n[0]*p[3],p[1]+n[1]*p[3],p[2]+n[2]*p[3]);this.n.push(...n);this.c.push(mat,i/(P.length-1))}});
    for(let i=0;i<P.length-1;i++)for(let j=0;j<ns;j++){const a=b+i*ns+j,c=b+i*ns+(j+1)%ns;this.i.push(a,a+ns,c,c,a+ns,c+ns)}}
  ball(c,r,mat,sx=1){const b=this.p.length/3,A=14,B=18;for(let i=0;i<=A;i++)for(let j=0;j<=B;j++){const t=i/A*PI,f=j/B*2*PI,n=[sin(t)*cos(f),cos(t),sin(t)*sin(f)];this.p.push(c[0]+n[0]*r*sx,c[1]+n[1]*r,c[2]+n[2]*r);this.n.push(...n);this.c.push(mat,c[0]>0?1:0)}for(let i=0;i<A;i++)for(let j=0;j<B;j++){const a=b+i*(B+1)+j;this.i.push(a,a+1,a+B+1,a+1,a+B+2,a+B+1)}}
  vao(){return Vao([{data:new Float32Array(this.p),size:3},{data:new Float32Array(this.n),size:3},{data:new Float32Array(this.c),size:2}],new Uint32Array(this.i))}}
const sub3=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
D.build=function(){
  /* ---- skull: z forward, y up, neck at the origin ---- */
  const sym=p=>[abs(p[0]),p[1],p[2]];
  const lip=z=>.02+.10*sin(z*1.25)+.10*ss(4.6,6.2,z);
  const skull=p0=>{const p=sym(p0),z=p[2];
    let d=ell(p,[0,1.0,1.15],[1.62,1.42,2.05]);d=smin(d,cone(p,[0,.35,.6],[0,-.1,-2.2],1.65,1.95),.9);
    d=smin(d,cone(p,[.28,.78,2.3],[.24,.62,5.35],1.02,.66,1.08),.55);d=smin(d,ell(p,[0,.72,5.85],[1.02,.66,.80]),.35);
    d=smin(d,cone(p,[0,1.72,2.3],[0,1.18,5.2],.42,.24),.32);                 /* bridge of the nose */
    d=smin(d,ell(p,[.56,1.12,6.05],[.42,.36,.52]),.22);                       /* nostril bulbs */
    d=smin(d,cone(p,[.52,1.92,3.25],[1.62,2.42,1.15],.30,.46),.30);          /* brow */
    d=smin(d,cone(p,[1.62,2.42,1.15],[2.15,3.0,.05],.40,.06),.18);
    d=smin(d,ell(p,[1.36,.62,1.55],[.62,.78,1.25]),.42);                      /* cheek */
    d=smin(d,cone(p,[1.02,.42,2.6],[.86,.34,5.3],.40,.30),.24);               /* lip roll */
    for(const[a,b,r]of[[[1.55,.95,.7],[2.75,1.35,-1.5],.42],[[1.6,.35,.8],[2.85,.25,-1.2],.44],[[1.45,-.25,.8],[2.45,-.85,-.8],.36]])d=smin(d,cone(p,a,b,r,.03),.24);
    d=smax(d,-ell(p,[1.38,1.46,2.72],[.50,.44,.60]),.16);d=smax(d,-ell(p,[.70,1.16,6.55],[.20,.17,.42]),.10);
    if(z>1.2){d=smax(d,lip(z)*ss(1.2,2.2,z)-.9*(1-ss(1.2,2.2,z))-p[1],.10)}return d};
  const jawF=p0=>{const p=sym(p0),z=p[2];let d=cone(p,[.30,-.62,1.0],[.20,-.52,4.95],.78,.50,1.25);d=smin(d,ell(p,[0,-.50,5.1],[.70,.44,.70]),.3);d=smin(d,cone(p,[.86,-.42,1.1],[.62,-.24,4.9],.36,.26),.2);d=smin(d,cone(p,[0,-.95,4.9],[0,-1.75,4.4],.30,.05),.22);d=smin(d,cone(p,[.55,-1.05,3.2],[.75,-1.75,2.2],.24,.04),.18);
    return smax(d,p[1]-(lip(z)-.14-.10*(1-ss(0,.55,p[0]))),.08)};
  const H=new Part(),hs=CFG.fine||.115;
  H.add(surfNets(skull,[-3.1,-2.3,-2.6],[3.1,3.3,6.9],hs,p=>(abs(p[0])>1.75&&p[2]>2.4)||p[1]>2.9&&p[2]>1.5),skull,(p,n)=>{const x=abs(p[0]),z=p[2];if(n[1]<-.55&&z>1.5&&abs(p[1]-lip(z))<.16)return[3,0];if(x<.34&&p[1]>1.0&&n[1]>.35&&z>2.2&&z<5.4)return[1,.5];if(p[1]>1.95&&z<3.5&&x>.5)return[1,.8];if(x>1.75&&z<.9)return[1,.7];if(z>1.8&&p[1]<lip(z)+.40&&x>.4)return[1,.35];return[0,z]});
  const J=new Part();J.add(surfNets(jawF,[-1.5,-2.0,.0],[1.5,.4,6.1],hs),jawF,(p,n)=>{const z=p[2];if(n[1]>.5&&p[1]>lip(z)-.4)return[3,0];if(p[1]<-.9)return[1,.9];return[1,.4]});
  const tooth=(K,x,y,z,l,r,dy,dx=0)=>K.tube([[x,y,z,r],[x+dx*.4,y+dy*l*.5,z-.02,r*.72],[x+dx,y+dy*l,z-.16*l,.012]],4,7,3);
  for(const s of[-1,1]){tooth(H,s*.74,lip(5.75)+.12,5.75,1.25,.17,-1,s*.05);tooth(H,s*.42,lip(6.15)+.1,6.2,.55,.10,-1);tooth(H,s*.90,lip(4.7)+.1,4.75,.75,.13,-1);for(let i=0;i<7;i++)tooth(H,s*(.93+.05*sin(i)),lip(4.2-i*.36)+.08,4.25-i*.36,.36,.085,-1);
    tooth(J,s*.52,lip(5.35)-.30,5.42,1.0,.15,1,s*.10);for(let i=0;i<8;i++)tooth(J,s*(.66+.035*i),lip(4.8-i*.36)-.26,4.85-i*.36,.36,.08,1)}
  J.tube([[0,-.28,1.4,.42],[0,-.18,3.0,.40],[0,-.05,4.4,.30],[0,.12,5.4,.12]],3,8,4);
  for(const s of[-1,1]){H.ball([s*1.16,1.46,2.72],.45,2);
    const x=(a,b,c,r)=>[s*a,b,c,r];
    H.tube([x(.85,2.0,.7,.40),x(1.15,3.3,-.5,.36),x(1.75,4.6,-2.3,.28),x(2.0,6.0,-4.2,.18),x(1.6,7.2,-5.6,.03)],5,10,5);H.tube([x(1.32,3.75,-1.05,.25),x(2.2,4.5,-.9,.20),x(2.9,5.7,-1.3,.03)],5,8,4);H.tube([x(1.9,5.1,-2.95,.21),x(2.9,5.7,-3.5,.15),x(3.5,6.9,-4.3,.03)],5,8,4);
    /* ears */H.tube([x(1.5,1.7,.3,.34),x(2.6,2.1,-.9,.30),x(3.5,2.3,-2.4,.04)],1,8,4)}
  D.head=H.vao();D.jawV=J.vao();D.nv=H.p.length/3+J.p.length/3;
  /* ---- limb: hangs from the origin, reaching back ---- */
  const L=new Part(),kn=[1.5,-3.2,-2.3],an=[1.7,-5.9,-.2];
  const legF=p=>{let d=cone(p,[0,0,0],kn,1.45,.80);d=smin(d,ell(p,[.7,-1.4,-1.0],[1.25,1.7,1.5]),.7);d=smin(d,cone(p,kn,an,.78,.46),.5);d=smin(d,cone(p,kn,[1.3,-3.4,-4.3],.55,.04),.35);d=smin(d,ell(p,[an[0],an[1]-.30,an[2]+.35],[.72,.46,.85]),.4);
    for(const a of[-.62,-.05,.52]){const e=[an[0]+sin(a)*1.7,an[1]-.55,an[2]+.5+cos(a)*1.7];d=smin(d,cone(p,[an[0]+sin(a)*.4,an[1]-.3,an[2]+.6],e,.40,.26),.22)}return smin(d,cone(p,[an[0]-.1,an[1]-.3,an[2]-.2],[an[0]-.5,an[1]-.65,an[2]-1.5],.34,.24),.2)};
  L.add(surfNets(legF,[-2.2,-7.1,-4.9],[3.9,1.7,3.0],.17),legF,(p,n)=>p[1]<-5.4?[1,.3]:[0,p[1]]);
  for(const a of[-.62,-.05,.52]){const b=[an[0]+sin(a)*1.65,an[1]-.52,an[2]+.5+cos(a)*1.65],g=(k,y,r)=>[b[0]+sin(a)*k,b[1]+y,b[2]+cos(a)*k,r];L.tube([g(-.05,.02,.27),g(.55,.05,.22),g(1.15,-.45,.12),g(1.35,-1.05,.015)],4,8,4)}
  L.tube([[an[0]-.48,an[1]-.62,an[2]-1.4,.23],[an[0]-.65,an[1]-.85,an[2]-2.1,.15],[an[0]-.62,an[1]-1.4,an[2]-2.45,.015]],4,8,3);D.leg=L.vao();
  /* ---- swept tubes: body and whiskers share one grid ---- */
  const tube=(nu,na)=>{const v=[],ix=[];for(let i=0;i<=nu;i++)for(let j=0;j<=na;j++)v.push(i/nu,j/na);for(let i=0;i<nu;i++)for(let j=0;j<na;j++){const a=i*(na+1)+j;ix.push(a,a+1,a+na+1,a+1,a+na+2,a+na+1)}return Vao([{data:new Float32Array(v),size:2}],new Uint32Array(ix))};
  D.tube=tube(CFG.seg||300,28);D.wh=tube(48,7);
  /* ---- hair: curved cards rooted along the back ---- */
  const r=rng(7),c=[],ix=[],K=5;const card=(u,a,l,w,k)=>{const b=c.length/7,s=r();for(let i=0;i<=K;i++)for(const x of[-1,1])c.push(u,a,l,w,x,i/K,s+k);for(let i=0;i<K;i++){const o=b+i*2;ix.push(o,o+2,o+1,o+1,o+2,o+3)}};
  const q=CFG.hair||1;for(let i=0;i<1500*q;i++){const u=pow(r(),1.6)*.115;card(u-.004,(r()-.5)*3.7,lerp(8.2,4.2,u/.115)*(.65+.6*r()),.26+.24*r(),0)}
  for(let i=0;i<1150*q;i++){const u=.10+.86*r();card(u,(r()-.5)*.34,(2.9-1.0*abs(u-.4))*(.65+.6*r()),.40+.25*r(),0)}
  for(let i=0;i<340*q;i++)card(.955+.045*r(),(r()-.5)*6.28,(5+6*r()),.40+.3*r(),0);
  for(let i=0;i<150*q;i++)card(-1,r()*6.28,1.6+2.2*r(),.24,2); /* beard, on the jaw */
  for(const s of[0,1,2,3])for(let i=0;i<75*q;i++)card(-2-s,r()*6.28,2.0+2.0*r(),.28,4); /* tufts at the elbows */
  const f=new Float32Array(c),A=new Float32Array(f.length/7*4),B=new Float32Array(f.length/7*3);for(let i=0;i<f.length/7;i++){A.set(f.subarray(i*7,i*7+4),i*4);B.set(f.subarray(i*7+4,i*7+7),i*3)}
  D.hair=Vao([{data:A,size:4},{data:B,size:3}],new Uint32Array(ix));
  D.data=new Float32Array(D.N*4*4);D.tex=Tex(D.N,4,{fmt:'rgba32f',filter:'nearest',data:D.data});D.programs()};

const G_SPINE=`uniform highp sampler2D uSp;uniform mat4 uVP;uniform vec3 uO;/* spine origin minus camera */uniform float uT;const float NS_=${D.N}.;const float LEN=${D.LEN}.;
vec4 sp(int r,float u,out vec3 T){float x=clamp(u,0.,1.)*(NS_-1.);int i=int(min(floor(x),NS_-2.));float t=x-float(i);vec4 a=texelFetch(uSp,ivec2(max(i-1,0),r),0),b=texelFetch(uSp,ivec2(i,r),0),c=texelFetch(uSp,ivec2(i+1,r),0),d=texelFetch(uSp,ivec2(min(i+2,int(NS_)-1),r),0);
 T=normalize(.5*((c.xyz-a.xyz)+2.*(2.*a.xyz-5.*b.xyz+4.*c.xyz-d.xyz)*t+3.*(3.*b.xyz-a.xyz-3.*c.xyz+d.xyz)*t*t));return .5*(2.*b+(c-a)*t+(2.*a-5.*b+4.*c-d)*t*t+(3.*b-a-3.*c+d)*t*t*t);}
float rad(float u){return mix(1.95,3.15,smoothstep(0.,.20,u))*(1.-.10*smoothstep(.30,.46,u)+.08*smoothstep(.46,.60,u))*mix(1.,.10,smoothstep(.58,1.,u))*(1.-.75*smoothstep(.97,1.,u));}
void fr(float u,out vec3 P,out vec3 T,out vec3 X,out vec3 Y){vec4 p=sp(0,u,T);vec3 q;vec3 up=sp(1,u,q).xyz;X=normalize(cross(up,T));Y=cross(T,X);P=p.xyz;}
`;
const FS_BEAST=G_ENV+G_LAND+G_SHADE+`in vec3 vP,vN,vT;in vec4 vC;/* kind, a, b, u */out vec4 o;uniform vec3 uCam;uniform sampler2D uNz;uniform float uT,uGlow,uOnly;uniform vec3 uJade;
/* overlapping scales: returns local xy, distance and row */
vec4 scale(vec2 p,out vec2 id){vec4 r=vec4(9.);id=vec2(0.);for(int k=1;k>=-1;k--){float row=floor(p.y)+float(k);float sh=.5*mod(row,2.);vec2 l=vec2(fract(p.x+sh)-.5,p.y-row);float d=length(vec2(l.x*1.12,(l.y-.02)*.68));if(l.y>-.0&&d<.60){id=vec2(floor(p.x+sh),row);r=vec4(l.x*2.,l.y,d/.60,row);}else if(r.x>8.&&d<.8){r=vec4(l.x*2.,l.y,1.,row);id=vec2(floor(p.x+sh),row);}}return r;}
void main(){if(uOnly>.5){o=vec4(1.);return;}
 vec3 V=normalize(-vP),N=normalize(vN),T=normalize(vT-N*dot(vT,N)),B=cross(N,T);float kd=floor(vC.x+.5);vec3 al=vec3(.5),em=vec3(0.);float ro=.35,me=0.,sss=0.,ao=1.;vec3 abs_=vP+uCam;float dist=length(vP);
 vec3 deep=vec3(.012,.040,.085),mid=vec3(.020,.105,.150),gold=vec3(.86,.55,.18),ivory=vec3(.78,.66,.46);
 if(kd<.5){vec2 id;vec4 s=scale(vC.yz,id);vec2 fw=fwidth(vC.yz);float lod=smoothstep(.55,.12,max(fw.x,fw.y));float rnd=fract(sin(dot(id,vec2(12.98,78.23)))*43758.5);
  float edge=smoothstep(.74,.97,s.z);float rim=smoothstep(.58,.80,s.z)*(1.-smoothstep(.88,1.,s.z));N=normalize(N+(T*(.30-.75*s.y)*-1.+B*s.x*.62)*lod*.62);
  float dors=vC.w;al=mix(deep,mid,sat(.35+.5*rnd-.25*dors));al=mix(al,vec3(.03,.18,.17),smoothstep(.2,-.6,dors)*.6);al=mix(al,gold*.75,rim*lod*(.55+.35*smoothstep(-.9,.4,dors)));al*=mix(1.,.28,edge*lod);me=mix(.35,.85,rim*lod);ro=mix(.30,.24,rnd)+.12*(1.-lod);ao=mix(1.,.55,edge*lod);
  em+=mix(vec3(.10,.75,1.),vec3(1.,.55,.15),.15)*uGlow*(rim*.16+1.1*pow(sat(1.-abs(fract(vC.z*.018-uT*.45)-.5)*6.),2.)*rim)*lod;}
 else if(kd<1.5){float n=texture(uNz,abs_.xz*.0+vC.yz*.21+vP.xy*.0).x;float gy=sat(vC.y);al=mix(ivory,gold,gy);al*=.82+.3*n;me=.45*gy;ro=.42;if(vC.w>.5){float f=fract(vC.z);float w=fwidth(vC.z);float g=smoothstep(.0,.20,f)*smoothstep(1.,.90,f);g=mix(g,.8,smoothstep(.2,.7,w));al=mix(ivory*.95,gold,.25)*mix(.34,1.,g);N=normalize(N+T*(f-.5)*.55*(1.-smoothstep(.2,.6,w)));me=.12;ro=.45;}}
 else if(kd<2.5){vec2 q=vec2(vC.z-2.86,vC.w-1.44)/.45;float r=length(q);float sl=smoothstep(.17,.09,abs(q.x)*(1.+q.y*q.y*2.2));float ring=smoothstep(.60,.74,r);al=mix(vec3(1.,.70,.10),vec3(.90,.20,.02),smoothstep(.12,.62,r));al=mix(al,vec3(.10,.03,.02),ring);al*=1.-sl*.97;em=al*(.35+3.2*uGlow);float lid=smoothstep(.34,.46,q.y-q.x*.28);al=mix(al,vec3(.02,.06,.08),lid);em*=1.-lid;ro=mix(.06,.5,lid);}
 else if(kd<3.5){al=vec3(.30,.030,.030);ro=.25;sss=.4;}
 else if(kd<4.5){al=mix(vec3(.88,.82,.68),vec3(.30,.20,.13),smoothstep(.35,0.,vC.y)*.7);ro=.22;}
 else{float n=texture(uNz,vec2(vC.y*3.,vP.x*.02)).x;al=mix(vec3(.28,.17,.09),vec3(.92,.80,.56),smoothstep(0.,.85,vC.y))*(.8+.35*n);N=normalize(N+T*sin(vC.y*90.)*.12);ro=.34;}
 float sh=hillShade(abs_)*dragonShade(vP+normalize(vN)*.35);float NL=max(dot(N,uSun),0.),NV=max(dot(N,V),.04);vec3 H=normalize(V+uSun);float a=ro*ro,nh=max(dot(N,H),0.),q=nh*nh*(a*a-1.)+1.,Ds=a*a/(PI*q*q);float vh=max(dot(V,H),0.);vec3 f0=mix(vec3(.05),al*1.25+.05,me),F=f0+(1.-f0)*pow(1.-vh,5.);float k=a*.5+.03,G=1./((NL*(1.-k)+k)*(NV*(1.-k)+k)*4.);
 vec3 low=uAmb*.85+uSunC*(.035+.13*max(uSun.y,0.));vec3 irr=mix(low,uAmb*1.05,N.y*.5+.5);
 vec3 R_=reflect(-V,N);vec3 rf=R_.y>0.?env(R_,1.+ro*7.):mix(env(vec3(R_.x,.02,R_.z),4.),low*1.1,sat(-R_.y*3.));vec3 Fv=f0+(max(vec3(1.-ro),f0)-f0)*pow(1.-NV,5.);
 vec3 c=al*(1.-me*.8)*(uSunC*NL*sh/PI+irr*ao)+uSunC*sh*NL*min(Ds*G,30.)*F+rf*Fv*ao*.95+al*sss*uSunC*sh*.05;c+=(al+.04)*bolt(abs_,N)*1.3+em;c+=uSunC*sh*al*pow(1.-NV,3.)*sat(dot(-V,uSun))*.5;
 o=vec4(c,0.);}`.replace('*uGlowE','');
D.programs=function(){const common=`out vec3 vP,vN,vT;out vec4 vC;`;
  D.pBody=Prog(G_SPINE+`layout(location=0)in vec2 aU;${common}uniform float uTh;void main(){float u=aU.x*aU.x*.25+aU.x*.75,a=aU.y*2.*PI;vec3 P,T,X,Y;fr(u,P,T,X,Y);float r=rad(u),c=cos(a),s=sin(a);/* a=0 along the back */vec3 n=Y*c+X*s;float keel=.12*pow(max(c,0.),6.);float sq=1.-.10*smoothstep(.4,1.,-c);float dr=(rad(u+.004)-rad(u-.004))/(.008*LEN);vP=P+n*(r*sq+keel*r)+uO;vN=normalize(n+T*dr);vT=T;
   float L=u*LEN;bool belly=-c>.62;vC=belly?vec4(1.,.3,L/1.30,1.):vec4(0.,(aU.y)*26.,L/1.05,c);gl_Position=uVP*vec4(vP,1.);}`,
   FS_BEAST);
  D.pRig=Prog(G_SPINE+`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec2 aC;${common}uniform mat4 uM;uniform float uMir;void main(){vec3 p=aP,n=aN;p.x*=uMir;n.x*=uMir;vec4 w=uM*vec4(p,1.);vP=w.xyz;vN=mat3(uM)*n;vT=mat3(uM)*vec3(0.,0.,aC.x>1.5&&aC.x<2.5?1.:-1.);if(aC.x>3.5&&aC.x<5.5)vT=mat3(uM)*vec3(0.,1.,.3);
   float ang=atan(p.x,p.y-.3);vC=vec4(aC.x,aC.x<.5?ang*3.6:aC.y,aC.x<.5?-p.z*1.55+p.y*.45:p.z,aC.x<.5?clamp(p.y*.6,-1.,1.):(aC.x>1.5&&aC.x<2.5?p.y:0.));gl_Position=uVP*w;}`,FS_BEAST);
  D.pWh=Prog(G_SPINE+`layout(location=0)in vec2 aU;${common}uniform float uRow;void main(){vec3 T;vec4 p=sp(int(uRow),aU.x,T);vec3 X=normalize(cross(vec3(.1,1.,.2),T)),Y=cross(T,X);float a=aU.y*2.*PI;vec3 n=X*cos(a)+Y*sin(a);vP=p.xyz+n*mix(.16,.02,aU.x)+uO;vN=n;vT=T;vC=vec4(5.,1.-aU.x*.6,0.,0.);gl_Position=uVP*vec4(vP,1.);}`,FS_BEAST);
  D.pHair=Prog(G_SPINE+`layout(location=0)in vec4 aA;layout(location=1)in vec3 aB;out vec3 vP,vN,vT;out vec3 vC;uniform mat4 uM,uJ,uLg[4];uniform float uSpd;void main(){float u=aA.x,a=aA.y,l=aA.z,w=aA.w,x=aB.x,k=aB.y,kd=floor(aB.z*.5+.001)*2.,s=fract(aB.z);vec3 P,T,X,Y,n,b;float r;
   if(kd<1.){fr(max(u,0.),P,T,X,Y);r=rad(max(u,0.));n=Y*cos(a)+X*sin(a);b=P+n*r*.93+uO;if(u<0.)b-=T*u*LEN;}
   else{mat4 m=kd<3.?uJ:uLg[int(-u-2.+.5)];vec3 c=kd<3.?vec3(sin(a)*.55,-.95+.1*cos(a),2.2+2.6*s):vec3(1.35+.3*sin(a),-3.3+.3*cos(a),-2.6);b=(m*vec4(c,1.)).xyz;T=mat3(m)*vec3(0.,0.,kd<3.?1.:-1.);if(kd>3.)T=mat3(m)*vec3(0.,0.,-1.)*-1.;Y=mat3(m)*vec3(0.,1.,0.);X=cross(Y,T);n=kd<3.?normalize(-Y+X*sin(a)*.4):normalize(Y*cos(a)*.5+X*sin(a)*.5-T);}
   /* T points toward the tail for the spine, toward the nose for the rigid parts */
   vec3 back=kd<1.?T:-T;float fl=sin(uT*(5.+uSpd*3.)-l*.7-u*46.+s*6.28+k*3.4),f2=sin(uT*(3.3+uSpd*2.)+s*17.+u*30.+k*2.);vec3 d=normalize(n*(.95-.35*uSpd)+back*(.55+.55*uSpd));vec3 p=b+d*l*k*(1.-.18*k)+back*l*k*k*(.42+.25*uSpd)-vec3(0.,1.,0.)*l*k*k*.10;vec3 side=normalize(cross(d,n)+X*.001);p+=(side*fl*.13+n*f2*.10)*l*k*k*1.2;
   vec3 vd=normalize(p);vec3 tg=normalize(d*(1.-k*.4)+back*k*.9);vec3 wd=normalize(mix(cross(tg,vd),side,.35));p+=wd*x*w*(1.-k*k*.92);vP=p;vN=normalize(n+wd*x*.35);vT=tg;vC=vec3(k,x,s+kd);gl_Position=uVP*vec4(p,1.);}`,
   G_ENV+G_LAND+G_SHADE+`in vec3 vP,vN,vT;in vec3 vC;out vec4 o;uniform vec3 uCam;uniform sampler2D uNz;uniform float uOnly,uGlow,uT;void main(){float s=fract(vC.z);float st=texture(uNz,vec2(vC.y*.16+s*7.,vC.x*.10+s*3.)).x;float cut=st*1.15+(1.-abs(vC.y))*.35-vC.x*vC.x*.75-.18;if(cut<.0)discard;if(uOnly>.5){o=vec4(1.);return;}
    vec3 V=normalize(-vP),T=normalize(vT),N=normalize(vN);float tl=dot(T,uSun),tv=dot(T,V);float sl=sqrt(max(1.-tl*tl,0.)),sv=sqrt(max(1.-tv*tv,0.));float sp=pow(max(sl*sv-tl*tv,0.),42.)*.55+pow(max(sl*sv-tl*tv,0.),9.)*.22;vec3 al=mix(vec3(.17,.010,.010),mix(vec3(.80,.10,.018),vec3(.98,.27,.04),fract(s*13.)),sat(pow(vC.x,1.2)*.9+st*.35-.12));al=mix(al,vec3(1.,.62,.18),smoothstep(.78,1.,vC.x)*.6);
    float sh=hillShade(vP+uCam)*mix(.25,1.,dragonShade(vP+N*.6));float bk=pow(sat(dot(-V,uSun)),3.);vec3 c=al*(uSunC*sh*(.34*sl+bk*.75*(.35+.65*vC.x))/PI*1.6+mix(uAmb*.85+uSunC*.05,uAmb*1.1,N.y*.5+.5)*(.45+.65*vC.x))+uSunC*sh*sp*mix(vec3(1.),al,.5)*.16+al*bolt(vP+uCam,N)*1.6+al*uGlow*.35*vC.x;o=vec4(c,0.);}`)};

/* ================= motion ================= */
D.reset=function(p,yaw){Object.assign(D,{pos:p.slice(),yaw,pitch:0,roll:0,spd:58,jaw:0,t:0,path:[],acc:0,glow:0});const f=[sin(yaw),0,cos(yaw)];for(let i=0;i<=200;i++)D.path.push({p:add(p,f,-i*1.0),u:[0,1,0]});D.wk=[0,1].map(()=>Array.from({length:14},(_,i)=>add(p,f,-i)));D.solve(0,true)};
D.fwd=()=>[sin(D.yaw)*cos(D.pitch),sin(D.pitch),cos(D.yaw)*cos(D.pitch)];
D.fly=function(dt,sx,sy,boost){D.t+=dt;const want=(boost?128:62)-D.pitch*26;D.spd=damp(D.spd,want,boost?1.5:1.0,dt);D.vy=damp(D.vy||0,-sx*(.92-.18*(boost?1:0)),2.6,dt);D.yaw+=D.vy*dt;D.pitch=damp(D.pitch,clamp(sy,-1,1)*.78,2.2,dt);D.roll=damp(D.roll,sx*.95,2.8,dt);
  const f=D.fwd();D.pos=add(D.pos,f,D.spd*dt);/* the head itself weaves a little */
  D.acc+=D.spd*dt;if(D.acc>=1){const r=cross([0,1,0],f),u=norm(add(cross(f,norm(r)),norm(r),-D.roll*.0-sin(D.roll)*.8));D.path.unshift({p:D.pos.slice(),u});D.acc=0;while(D.path.length>520)D.path.pop()}D.solve(dt)};
D.solve=function(dt,init){const N=D.N,o=D.data,P=[],U=[];const f=D.fwd(),pts=[{p:D.pos,u:D.path[0].u},...D.path];let i=0,acc=0,seg=len(sub(pts[1].p,pts[0].p));const step=D.LEN/(N-1),A=lerp(1,.62,ss(70,125,D.spd));
  for(let n=0;n<N;n++){const s=n*step;while(acc+seg<s&&i<pts.length-2){acc+=seg;i++;seg=len(sub(pts[i+1].p,pts[i].p))}const t=seg>1e-6?clamp((s-acc)/seg,0,1.5):0;P.push(mix3(pts[i].p,pts[i+1].p,t));U.push(norm(mix3(pts[i].u,pts[i+1].u,min(t,1))))}
  /* swimming wave, small at the head, wide toward the tail */
  const Q=P.map((p,n)=>{const u=n/(N-1),T=norm(sub(P[max(n-1,0)],P[min(n+1,N-1)])),X=norm(cross(U[n],T)),Y=cross(T,X),s=n*step,a=A*(1.1+9.2*ss(.02,.42,u)-2.5*ss(.7,1,u));return add(add(p,X,sin(s*.098-D.t*2.35)*a),Y,sin(s*.071-D.t*1.9+1.2)*a*.62)});
  D.org=Q[0];for(let n=0;n<N;n++){const q=sub(Q[n],D.org);o.set([q[0],q[1],q[2],0],n*4);const T=norm(sub(Q[max(n-1,0)],Q[min(n+1,N-1)]));const X=norm(cross(U[n],T)),Y=cross(T,X);o.set([Y[0],Y[1],Y[2],0],(N+n)*4)}
  D.S=Q;D.U=U;
  const T0=norm(add(norm(sub(Q[0],Q[3])),f,.9)),up=[o[N*4],o[N*4+1],o[N*4+2]],X=norm(cross(up,T0)),Y=cross(T0,X),nod=.05*sin(D.t*1.7);D.hd={x:X,y:norm(add(Y,T0,nod)),z:norm(add(T0,Y,-nod)),p:add(Q[0],T0,.6)};
  /* whiskers trail behind their roots */
  for(let w=0;w<2;w++){const s=w?-1:1,k=D.wk[w],h=D.hd,root=add(add(add(h.p,h.x,s*.95),h.y,.75),h.z,5.6),SL=1.25;k[0]=root;const out=add(add(mul(h.x,s*.9),h.y,.15),h.z,-.55);
    for(let i=1;i<14;i++){const w1=sin(D.t*3.1-i*.55+w*2)*.5,w2=cos(D.t*2.3-i*.42+w)*.4;const tgt=add(add(add(k[i-1],norm(add(out,h.z,-i*.16)),SL),h.x,w1*.35),h.y,w2*.35);k[i]=init?tgt:mix3(add(k[i],f,D.spd*dt*.93),tgt,1-exp(-dt*7));k[i]=add(k[i-1],norm(sub(k[i],k[i-1])),SL)}
    for(let n=0;n<N;n++){const x=n/(N-1)*12.999,i=floor(x),t=x-i,a=k[max(i-1,0)],b=k[i],c=k[i+1],d=k[min(i+2,13)],q=[0,1,2].map(j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t)-D.org[j]);o.set([...q,0],((2+w)*N+n)*4)}}
  if(!init||D.tex)gl.bindTexture(gl.TEXTURE_2D,D.tex.t),gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,N,4,gl.RGBA,gl.FLOAT,o)};
D.draw=function(VP,cam,cb){const O=sub(D.org,cam),only=cb?0:1,h=D.hd,S=1.0,rel=(p)=>sub(p,cam);const set=q=>{q.use();if(cb)cb(q);q.m('uVP',VP).t('uSp',D.tex).f('uO',O).f('uT',D.t).f('uCam',cam).t('uNz',R.nz).t('uHt',W.tex).f('uOnly',only).f('uGlow',D.glow*(R.E?R.E.lum:1));return q};
  const HM=M4.basis(h.x,h.y,h.z,rel(h.p)),j=D.jaw,cy=cos(j),sy=sin(j);const jy=add(mul(h.y,cy),h.z,sy),jz=add(mul(h.z,cy),h.y,-sy),piv=add(add(h.p,h.y,-.1),h.z,1.0),JM=M4.basis(h.x,jy,jz,rel(add(add(piv,jy,.1),jz,-1.0)));
  /* limbs */
  const N=D.N,Lg=[];for(const[k,u]of[[0,.205],[1,.205],[2,.575],[3,.575]]){const n=round(u*(N-1)),s=k%2?-1:1,T=norm(sub(D.S[n-1],D.S[n+1])),Y0=[D.data[(N+n)*4],D.data[(N+n)*4+1],D.data[(N+n)*4+2]],X=norm(cross(Y0,T)),Y=cross(T,X);const sw=.30*sin(D.t*2.1+k*1.9)+(k<2?.10:-.12)+.55*ss(70,125,D.spd),c=cos(sw),q=sin(sw);const y=add(mul(Y,c),T,q),z=add(mul(T,c),Y,-q),g=1.0;Lg.push(M4.basis(mul(X,s),y,z,rel(add(add(D.S[n],X,s*1.75),Y,-1.35))))}
  let q=set(D.pBody);D.tube.draw();q=set(D.pRig);q.f('uMir',1).m('uM',HM);D.head.draw();q.m('uM',JM);D.jawV.draw();for(const m of Lg){q.m('uM',m);D.leg.draw()}
  q=set(D.pWh);q.f('uRow',2);D.wh.draw();q.f('uRow',3);D.wh.draw();
  q=set(D.pHair);q.m('uM',HM).m('uJ',JM).f('uSpd',ss(50,125,D.spd));gl.uniformMatrix4fv(q.loc('uLg'),false,new Float32Array(Lg.flatMap(m=>[...m])));D.hair.draw();D.HM=HM};
