// シェーダー: 物理ベースの金属・宝石・革、環境光、影、映り込み、レンズの後処理
const H = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp samplerCube;
#define PI 3.14159265
#define sat(x) clamp(x,0.,1.)
`;
export const FULL = `#version 300 es
out vec2 uv; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); uv=p*.5+.5; gl_Position=vec4(p,0,1); }`;

// ---------- 環境（撮影スタジオの照明を式で置く） ----------
const ENVF = `
uniform int uMode;
float rl(vec3 d,vec3 c,vec3 u,vec2 h,float s){ vec3 n=normalize(c); float k=dot(d,n); if(k<=.02) return 0.; vec3 p=d*(length(c)/k)-c; vec3 v=cross(n,u); vec2 q=abs(vec2(dot(p,u),dot(p,v)))-h; float e=length(max(q,0.))+min(max(q.x,q.y),0.); return smoothstep(s,-s,e); }
vec3 studio(vec3 d){
  vec3 c=mix(vec3(.018,.017,.017),vec3(.05,.052,.058),smoothstep(-.6,1.,d.y));
  float q=d.y+.45*d.x; c+=vec3(.92,.905,.88)*smoothstep(.35,.95,d.z)*(.07+1.0*smoothstep(-.35,.62,q)+.10*sin(q*11.)*smoothstep(-.4,.2,q));
  c+=vec3(1.0,1.,1.04)*smoothstep(.35,.95,-d.z)*(.10+smoothstep(-.45,.6,d.y-.4*d.x));
  c+=vec3(.42,.41,.40)*smoothstep(.3,.95,abs(d.x))*smoothstep(-.5,.6,d.y+.3*d.z);
  float a=rl(d,vec3(-1.15,1.5,1.35),normalize(vec3(1.35,.0,1.15)),vec2(1.05,.62),.05); c+=vec3(3.7,3.66,3.6)*a*mix(.30,1.2,sat((d.y-.2)*1.5));
  a=rl(d,vec3(2.1,.35,.75),vec3(0,1,0),vec2(1.5,.20),.05); c+=vec3(9.,9.3,9.8)*a;
  a=rl(d,vec3(-2.2,-.7,.25),vec3(0,1,0),vec2(1.1,.13),.05); c+=vec3(5.2,5.0,4.7)*a;
  a=rl(d,vec3(.35,.75,2.3),vec3(1,0,0),vec2(1.7,.62),.30); c+=vec3(1.55,1.53,1.5)*a;
  a=rl(d,vec3(.6,-1.7,1.5),vec3(1,0,0),vec2(1.2,.12),.08); c+=vec3(2.2,2.0,1.8)*a;
  a=rl(d,vec3(-.8,1.2,-2.),vec3(1,0,0),vec2(1.3,.55),.08); c+=vec3(5.4,5.5,5.8)*a;
  a=rl(d,vec3(1.6,-.4,-1.8),vec3(0,1,0),vec2(1.4,.18),.06); c+=vec3(4.5,4.3,4.)*a;
  return c;
}
vec3 sunset(vec3 d){
  float y=d.y; vec3 s=normalize(vec3(-.80,.26,.62)); float k=max(dot(d,s),0.);
  vec3 c=mix(vec3(.62,.23,.10),vec3(.10,.10,.24),smoothstep(-.02,.75,y)); c=mix(c,vec3(.030,.020,.024),smoothstep(.02,-.12,y));
  c+=vec3(1.7,.62,.18)*pow(k,5.)*smoothstep(-.12,.1,y)+vec3(9.,4.2,1.5)*pow(k,60.)+vec3(110.,62.,28.)*smoothstep(.9965,.9985,k);
  float cl=sin(d.x*7.+sin(y*21.)*1.3)*sin(y*26.+d.x*3.); c+=vec3(.9,.32,.16)*smoothstep(.35,1.,cl)*smoothstep(0.,.2,y)*smoothstep(.7,.25,y);
  float a=rl(d,vec3(1.7,1.1,1.0),normalize(vec3(-1.,.0,1.7)),vec2(.8,.45),.25); c+=vec3(.75,.85,1.35)*a;
  a=rl(d,vec3(.5,.5,-2.),vec3(1,0,0),vec2(1.6,.4),.2); c+=vec3(1.6,.8,.5)*a;
  return c;
}
vec3 dark(vec3 d){
  vec3 c=vec3(.010,.012,.017)+vec3(.05,.055,.07)*smoothstep(.3,1.,d.z);
  float a=rl(d,vec3(-1.9,1.0,-.10),vec3(0,.5,.86),vec2(1.6,.10),.04); c+=vec3(15.,14.6,14.)*a;
  a=rl(d,vec3(2.0,-.2,.05),vec3(0,.7,.7),vec2(1.5,.07),.03); c+=vec3(5.,8.,15.)*a;
  a=rl(d,vec3(.2,2.2,.8),vec3(1,0,0),vec2(1.3,.07),.03); c+=vec3(7.,7.,7.4)*a;
  a=rl(d,vec3(.0,.9,2.),vec3(1,0,0),vec2(1.3,.25),.35); c+=vec3(.46,.50,.62)*a*smoothstep(-.3,.7,d.y+.5*d.x);
  a=rl(d,vec3(0.,.4,-2.),vec3(1,0,0),vec2(1.5,.12),.05); c+=vec3(4.,5.,8.)*a;
  return c;
}
vec3 envAt(vec3 d){ return uMode==0?studio(d):uMode==1?sunset(d):dark(d); }`;
export const ENV = H + ENVF + `
in vec2 uv; out vec4 o; uniform mat3 uFace; void main(){ o=vec4(envAt(normalize(uFace*vec3(uv*2.-1.,1.))),1); }`;
export const PREF = H + `
in vec2 uv; out vec4 o; uniform mat3 uFace; uniform samplerCube uSrc; uniform float uR;
float vdc(uint b){ b=(b<<16u)|(b>>16u); b=((b&0x55555555u)<<1u)|((b&0xAAAAAAAAu)>>1u); b=((b&0x33333333u)<<2u)|((b&0xCCCCCCCCu)>>2u); b=((b&0x0F0F0F0Fu)<<4u)|((b&0xF0F0F0F0u)>>4u); b=((b&0x00FF00FFu)<<8u)|((b&0xFF00FF00u)>>8u); return float(b)*2.3283064365386963e-10; }
void main(){ vec3 N=normalize(uFace*vec3(uv*2.-1.,1.)),U=abs(N.z)<.99?vec3(0,0,1):vec3(1,0,0),T=normalize(cross(U,N)),B=cross(N,T); vec3 c=vec3(0); float w=0.; float a=uR*uR; const uint n=96u;
 for(uint i=0u;i<n;i++){ vec2 x=vec2((float(i)+.5)/float(n),vdc(i)); float ph=2.*PI*x.y,ct=sqrt((1.-x.x)/(1.+(a*a-1.)*x.x)),st=sqrt(1.-ct*ct); vec3 h=T*(cos(ph)*st)+B*(sin(ph)*st)+N*ct; vec3 L=2.*dot(N,h)*h-N; float nl=dot(N,L); if(nl>0.){ float d=(ct*a*a-ct)*ct+1.,D=a*a/(PI*d*d),pdf=D*.25+1e-4,sa=4.*PI/(6.*256.*256.),ss=1./(float(n)*pdf); float lod=.5*log2(ss/sa)+.5; c+=min(textureLod(uSrc,L,max(lod,0.)).rgb,vec3(40.))*nl; w+=nl; } }
 o=vec4(c/w,1); }`;

// ---------- 頂点 ----------
export const VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in float k;
uniform mat4 uM,uVP; out vec3 vW,vN,vP,vO; out float vK; invariant gl_Position;
void main(){ vec4 w=uM*vec4(p,1); vW=w.xyz; vN=mat3(uM)*n; vP=p; vO=n; vK=k; gl_Position=uVP*w; }`;
const DITH = `
uniform ivec3 uBl; uniform float uFr,uDis; // uBl x:何枚目 y:全枚数 z:フレーム、uDis: 消えていく度合い
float ign(vec2 p,float f){ p+=5.588238*mod(f,64.); return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
void blurSel(){ if(uDis>0.&&ign(gl_FragCoord.xy,uFr*3.+5.)<uDis) discard; if(uBl.y>1){ ivec2 q=ivec2(gl_FragCoord.xy); int i=((q.x+uBl.z)%3)*3+((q.y+uBl.z/3)%3); i=(i*4+uBl.z*2)%9; if(i*uBl.y/9!=uBl.x) discard; } }`;
export const SHF = H + `void main(){}`;
export const PRE = H + DITH + `
in vec3 vW,vN,vP,vO; in float vK; out vec4 o; uniform vec4 uVz;
void main(){ blurSel(); float d=dot(uVz,vec4(vW,1)); float h=floor(d*2.)/2.; vec3 n=normalize(vN); vec2 e=n.xy/(abs(n.x)+abs(n.y)+abs(n.z)); if(n.z<0.) e=(1.-abs(e.yx))*vec2(e.x<0.?-1.:1.,e.y<0.?-1.:1.); o=vec4(h,d-h,e); }`;
export const PICK = H + `in vec3 vW,vN,vP,vO; in float vK; out vec4 o; uniform float uId; void main(){ o=vec4(uId/255.,0,0,1); }`;

// ---------- 本描画 ----------
export const FS = q => H + `
#define SSR_N ${q.ssr}
#define AO_N ${q.ao}
#define SH_N ${q.sh}
#define ANI_N ${q.ani}
` + DITH + `
in vec3 vW,vN,vP,vO; in float vK; out vec4 o;
uniform mat4 uM,uVP,uPrevVP,uLVP; uniform vec3 uEye,uLd,uLc; uniform vec4 uVz,uLp; uniform mat3 uEr; uniform vec2 uRes; uniform float uCup,uAmb,uCz,uDim; uniform vec3 uCx,uCy; uniform vec4 uPj;
uniform sampler2D uDep,uPrev,uSh,uNoi,uArt; uniform samplerCube uEnv;
uniform vec3 uF0,uDif; uniform float uRough; uniform int uFin; uniform vec4 uFp;
vec3 env(vec3 d,float l){ return textureLod(uEnv,uEr*d,l).rgb; }
float dz(vec2 u){ vec2 t=textureLod(uDep,u,0.).xy; return t.x+t.y; }
float nz(vec2 u,vec2 gx,vec2 gy){ return textureGrad(uNoi,u,gx,gy).r-.5; }
vec2 h2(vec2 p){ return textureLod(uNoi,(floor(p)+.5)/256.,0.).gb; }

// 影: 遮るものとの距離で半影が広がる
float shadow(vec3 P,vec3 N,float rn){
  vec4 q=uLVP*vec4(P+N*.05,1); vec3 s=q.xyz*.5+.5; if(any(greaterThan(abs(q.xy),vec2(.99)))) return 1.;
  float bl=0.,nb=0.,R=uLp.x*2.2; float a0=rn*6.2831853;
  for(int i=0;i<8;i++){ float r=sqrt((float(i)+.5)/8.)*R,a=a0+float(i)*2.3999632; float d=textureLod(uSh,s.xy+vec2(cos(a),sin(a))*r,0.).r; if(d<s.z-uLp.z){ bl+=d; nb+=1.; } }
  if(nb<.5) return 1.;
  float w=clamp((s.z-bl/nb)*uLp.y,uLp.w,R*1.4),v=0.;
  for(int i=0;i<SH_N;i++){ float r=sqrt((float(i)+rn)/float(SH_N))*w,a=a0+float(i)*2.3999632; v+=step(s.z-uLp.z-r*uLp.y*.0,textureLod(uSh,s.xy+vec2(cos(a),sin(a))*r,0.).r); }
  return v/float(SH_N);
}
// 遮蔽: 近くの面にどれだけ囲まれているか
float occ(vec3 P,vec3 N,float vz,float rn){
  float a=0.; vec2 c=gl_FragCoord.xy/uRes; float sx=uPj.x,sy=uPj.y;
  for(int i=0;i<AO_N;i++){ float f=(float(i)+rn)/float(AO_N),r=.12+3.4*f*f,t=rn*6.2831853+float(i)*2.3999632; vec2 d=vec2(cos(t),sin(t)); vec2 u=c+d*r*vec2(sx,sy)*.5/vz; float z=dz(u); if(z<=0.) continue;
    vec2 nd=u*2.-1.+uPj.zw; vec3 Q=uEye+(uVz.xyz+uCx*nd.x/sx+uCy*nd.y/sy)*z; vec3 v=Q-P; float l=dot(v,v); a+=max(dot(v,N)-.012*vz*.02,0.)/(l+.04)*(.35+r*.75)*step(l,r*r*9.+.5); }
  return sat(1.-a*1.9/float(AO_N));
}
// 映り込み: 画面の奥行きをたどって隣の部品を反射させる
vec4 ssr(vec3 P,vec3 N,vec3 R,float rn){
  vec3 S=P+N*.03; float t=.06+.10*rn,pt=0.; float g=pow(26./.12,1./float(max(SSR_N,1)));
  for(int i=0;i<SSR_N;i++){ vec3 q=S+R*t; vec4 h=uVP*vec4(q,1); if(h.w<.1) break; vec2 u=h.xy/h.w*.5+.5; if(any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.)))) break;
    float z=dot(uVz,vec4(q,1)),d=dz(u),df=z-d;
    if(d>0.&&df>.0&&df<max(.35,(t-pt)*1.6)+.2){ float a=pt,b=t; for(int j=0;j<4;j++){ float m=(a+b)*.5; q=S+R*m; h=uVP*vec4(q,1); u=h.xy/h.w*.5+.5; if(dot(uVz,vec4(q,1))>dz(u)) b=m; else a=m; }
      q=S+R*b; h=uVP*vec4(q,1); u=h.xy/h.w*.5+.5; if(abs(dot(uVz,vec4(q,1))-dz(u))>.3) { pt=t; t*=g; continue; }
      vec4 e=uPrevVP*vec4(q,1); vec2 w=e.xy/e.w*.5+.5; vec2 f=smoothstep(vec2(0.),vec2(.06),w)*smoothstep(vec2(1.),vec2(.94),w); return vec4(min(textureLod(uPrev,w,0.).rgb,vec3(12.)),f.x*f.y); }
    pt=t; t*=g; }
  return vec4(0);
}
// ケースの内壁と地板による遮り（反射の行き先が外か内か）
float cup(vec3 P,vec3 R){ if(uCup<.01) return 1.; float r2=dot(P.xy,P.xy); if(r2>250.||P.z<-2.9+uCz||P.z>4.3+uCz) return 1.; float a=dot(R.xy,R.xy)+1e-5,b=dot(P.xy,R.xy),t=(-b+sqrt(max(b*b-a*(r2-256.),0.)))/a,z=P.z+R.z*t; return mix(1.,smoothstep(1.6,4.6,z)*smoothstep(-.02,.10,R.z),uCup); }
vec3 brdf(vec3 f0,float r,float nv){ vec4 c=r*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04); float a=min(c.x*c.x,exp2(-9.28*nv))*c.x+c.y; vec2 ab=vec2(-1.04,1.04)*a+c.zw; return f0*ab.x+ab.y*sat(50.*f0.g); }
mat3 rot(vec3 a,float t){ float c=cos(t),s=sin(t),k=1.-c; return mat3(c+a.x*a.x*k,a.x*a.y*k+a.z*s,a.x*a.z*k-a.y*s, a.x*a.y*k-a.z*s,c+a.y*a.y*k,a.y*a.z*k+a.x*s, a.x*a.z*k+a.y*s,a.y*a.z*k-a.x*s,c+a.z*a.z*k); }
float td(vec2 p){ p=abs(p); float a=length(vec2(p.x+13.8,p.y))-26.,b=length(vec2(p.x,p.y+34.5))-48.,h=max(5.-abs(a-b),0.)/5.; return max(a,b)+h*h*1.25; }
float worley(vec2 p,out float id){ vec2 i=floor(p),f=p-i; float a=9.,b=9.; id=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),q=h2(i+g+512.),r=g+q*.9+.05-f; float d=dot(r,r); if(d<a){ b=a; a=d; id=q.x; } else b=min(b,d); } return sqrt(b)-sqrt(a); }

void main(){
  blurSel();
  vec3 V=normalize(uEye-vW),N0=normalize(vN); if(dot(N0,V)<0.) N0=normalize(N0-V*dot(N0,V)*1.02);
  float vz=dot(uVz,vec4(vW,1)),rn=ign(gl_FragCoord.xy,uFr),rn2=ign(gl_FragCoord.yx+37.,uFr*1.7+11.);
  vec3 no=normalize(vO),F0=uF0,dif=uDif; float rough=uRough; vec3 g=vec3(0); float an=0.; vec3 dn=vec3(0); float aoM=1.;
  float px=vz*2./(uRes.y*uPj.y); // 1画素の大きさ(mm)
  int face=vK>9.5?0:int(vK+.5);
  int fin=uFin; vec2 p=vP.xy,dx=dFdx(p),dy=dFdy(p); float r=max(length(p),1e-3); vec2 er=p/r,et=vec2(-er.y,er.x);
  float rx=dot(dx,er),ry=dot(dy,er),tx=dot(dx,et)/r,ty=dot(dy,et)/r,th=atan(p.y,p.x)/6.2831853;
  bool cap=face==0||face==3;
  if(fin==4||fin==11||fin==12) { if(fin==12){ fin=2; if(face==3){ float c=texture(uArt,vec2(-p.x,p.y)/38.*.5+vec2(.75,.25)).r; F0*=mix(1.,.30,c); rough+=.2*c; } } }
  if(face==1){ rough=max(.055,uRough*.42); F0=mix(F0,vec3(1),.06); fin=fin>=7&&fin<=10?fin:0; if(uFin==3) fin=0; }
  if(face==2&&(fin==1||fin==3||fin==4||fin==5||fin==11||fin==13)){ g=vec3(0,0,1); an=.10; float s=dot(vP.xy,vec2(-no.y,no.x)); dn=vec3(-no.y,no.x,0)*nz(vec2(s*.9,vP.z*.05),vec2(dFdx(s)*.9,0),vec2(dFdy(s)*.9,0))*.10; fin=0; if(uFin==5) {F0*=.9;} }
  if(fin==2){ // 円周方向の筋目
    if(cap||abs(no.z)>.6){ g=vec3(et,0); an=uFp.w; float f=uFp.z*.16; float n=nz(vec2(r*f,th*1.),vec2(rx*f,0),vec2(ry*f,0))+.6*nz(vec2(r*f*3.7,th*2.+.3),vec2(rx*f*3.7,0),vec2(ry*f*3.7,0)); dn=vec3(er,0)*n*.10; rough+=n*.05; }
    else { g=vec3(et,0); an=uFp.w*.8; float f=uFp.z*.11,z=vP.z; float n=nz(vec2(z*f,th*3.),vec2(dFdx(z)*f,0),vec2(dFdy(z)*f,0)); dn=vec3(0,0,1)*n*.14; rough+=n*.06; }
  } else if((fin==3||fin==13)&&cap){ // 放射・渦の筋目
    float k=fin==13?(r<${'3.55'}?-1.:1.)*1.15:0.; vec2 e=normalize(er+et*k*(fin==13?1.:0.)); g=vec3(e,0); an=uFp.w; float m=floor(uFp.z/8.); float u=th*m-k*log(r)*m/6.2831853,gu=tx*m/6.2831853-k*rx/r*m/6.2831853,gv=ty*m/6.2831853-k*ry/r*m/6.2831853;
    float n=nz(vec2(u*.125*8./8.,r*.004),vec2(gu*.125,0),vec2(gv*.125,0))+.7*nz(vec2(u*.5,r*.01+.4),vec2(gu*.5,0),vec2(gv*.5,0)); vec3 pe=vec3(-e.y,e.x,0); dn=pe*n*.11; rough+=n*.05;
    if(fin==13){ float s=smoothstep(px*1.5+.03,0.,abs(r-3.55)); rough=mix(rough,.07,s); an*=1.-s; }
  } else if(fin==1){ vec3 d=normalize(vec3(0,1,0)); g=d; an=uFp.w; float u=vP.x*.9+vP.z*.6,f=1.1; float n=nz(vec2(u*f,vP.y*.012),vec2(dFdx(u)*f,0),vec2(dFdy(u)*f,0)); dn=(vec3(1,0,0))*n*.13; rough+=n*.06; }
  else if((fin==4||fin==11)&&face==0){ // ジュネーブの波
    vec2 d=uFp.xy,q=vec2(d.y,-d.x); float w=uFp.z,u=dot(p,d)/w,f=fract(u)-.5; float a=f*1.5,c=cos(a),s=sin(a); vec2 e=q*c+d*s; g=vec3(e,0); an=uFp.w; float R=w*.95,v=dot(p,q)-R*(1.-cos(a)); vec2 gr=vec2(dFdx(dot(p,q)),dFdy(dot(p,q)));
    float n=nz(vec2(v*1.1,floor(u)*.13+f*.03),vec2(gr.x*1.1,0),vec2(gr.y*1.1,0))+.5*nz(vec2(v*3.1,floor(u)*.31),vec2(gr.x*3.1,0),vec2(gr.y*3.1,0)); vec3 pe=vec3(-e.y,e.x,0); dn=vec3(d,0)*f*.17+pe*n*.10; rough+=n*.05;
    if(fin==11){ vec2 t=p/38.*.5+vec2(.25,.25); float c0=texture(uArt,t).r,e0=.10; vec2 dh=vec2(texture(uArt,t+vec2(e0/76.,0)).r-c0,texture(uArt,t+vec2(0,e0/76.)).r-c0); F0=mix(F0,vec3(.74,.50,.20)*.55,c0); rough+=.16*c0; dn+=vec3(dh,0)*.9; aoM*=1.-.35*c0; }
  } else if(fin==5&&cap){ // ペルラージュ（重なる円の模様）
    float sp=uFp.x,R=uFp.y; vec2 q=p/sp; q.y/=.866; float j0=floor(q.y+.5); vec2 c=vec2(0); float best=-1e9; for(int j=-1;j<=1;j++){ float J=j0+float(j),of=mod(J,2.)*.5,i0=floor(q.x-of+.5); for(int i=-1;i<=1;i++){ float I=i0+float(i); vec2 k=vec2((I+of)*sp,J*.866*sp); if(distance(k,p)<R){ float od=-J*1000.+I; if(od>best){ best=od; c=k; } } } }
    vec2 l=p-c; float lr=max(length(l),1e-3); vec2 e=l/lr; g=vec3(-e.y,e.x,0); an=uFp.w; vec2 G=vec2(dot(dx,e),dot(dy,e)); float n=nz(vec2(lr*1.9,c.x*.13+c.y*.37),vec2(G.x*1.9,0),vec2(G.y*1.9,0)); dn=vec3(e,0)*(n*.13+.05*(lr/R)); rough+=n*.05; aoM*=mix(1.,.78,smoothstep(R*.90,R,lr)); an*=smoothstep(.45,.12,px); rough=mix(.36,rough,smoothstep(.6,.2,px));
  } else if(fin==7){ // 革
    vec2 u=vec2(vP.x,vK-10.); float sw=8.85-1.1*min(1.,u.y/45.),ed=abs(u.x)/sw; vec2 c=vec2(u.x*mix(.38,.60,ed*ed),u.y*mix(.62,.95,ed*ed)); float id,w=worley(c+vec2(3.,1.),id),id2,w2=worley(u*2.6+7.,id2); float gx=abs(abs(vP.x)-(sw-1.45)); float hgt=smoothstep(0.,.42,w)*1.25+smoothstep(0.,.3,w2)*.10-.9*smoothstep(.55,.0,gx);
    vec3 sx=dFdx(vW),sy=dFdy(vW),r1=cross(sy,N0),r2=cross(N0,sx); float det=dot(sx,r1); float hs=.13*smoothstep(.6,.1,px); vec3 gd=sign(det)*(dFdx(hgt)*r1+dFdy(hgt)*r2)*hs; N0=normalize(abs(det)*N0-gd);
    dif*=mix(.30,1.15,smoothstep(0.,.22,w))*(.75+.5*id)*mix(.6,1.,smoothstep(.0,.6,gx)); rough=mix(.60,.27,smoothstep(0.,.25,w)); aoM*=mix(.55,1.,smoothstep(0.,.2,w));
  } else if(fin==8){ // 文字盤の印刷
    if(face==0){ vec4 t=texture(uArt,vec2(p.x,p.y)/42.*.5+vec2(.25,.75)); float n=nz(p*.9,dx*.9,dy*.9)+nz(p*2.3,dx*2.3,dy*2.3); float q=smoothstep(1.15,1.35,td(p))*smoothstep(4.2,4.4,length(p-vec2(0.,-7.6)));
      float K=126.,ph=th*K+.34*sin(r*2.3),pw=px*K/(6.2831853*r); vec3 gu=vec3(et,0)*cos(6.2831853*ph)*.26*smoothstep(.55,.12,pw)+vec3(er,0)*cos(r*2.3)*.05; dn=gu*q+vec3(n,-n,0)*.04; aoM*=mix(1.,.80+.20*sin(6.2831853*ph),q*smoothstep(.55,.12,pw));
      F0=mix(vec3(.16,.156,.147),F0,q); dif=mix(dif*1.55,dif,q); rough=mix(.42,rough,q); dif=mix(dif,vec3(.012,.016,.035),t.r); rough=mix(rough,.25,t.r); F0=mix(F0,vec3(.045),t.r); g=vec3(et,0); an=.10*(1.-q); } else if(face==2) dif*=.8;
  } else if(fin==0&&uRough<.2){ vec2 q=vP.xy*.35+vP.z*.21; float n=nz(q,dFdx(q),dFdy(q)); rough=max(rough+n*.03,.045); }
  dn*=1.; vec3 N=normalize(N0+mat3(uM)*dn);
  float ao=occ(vW,N0,vz,rn2)*aoM; float sh=shadow(vW,N0,rn);
  vec3 L=uLd,Hh=normalize(L+V); float nl=dot(N,L),nv=max(dot(N,V),.02);
  vec3 col=vec3(0); float ap=mix(ao,1.,.25);
  if(fin==9){ // ルビー: 屈折した光が色づいて戻る
    vec3 rf=refract(-V,N,1./1.76),bk=reflect(rf,-N0); vec3 in1=env(normalize(bk+N0*.3),2.5),in2=env(N,5.); float fr=.075+.925*pow(1.-nv,5.);
    vec3 body=(in1*.30+in2*.34)*vec3(.80,.008,.050)+pow(sat(dot(-L,rf)*.5+.5),6.)*vec3(.9,.008,.05)*uLc*.10*mix(.2,1.,sh)+vec3(.012,.0002,.001)*uAmb; body*=mix(.45,1.,ao);
    vec3 R=reflect(-V,N); vec3 e=env(R,.8); vec4 s=ssr(vW,N0,R,rn); e=mix(e*mix(cup(vW,R),1.,.2),s.rgb,s.a); float a2=.0064,nh=max(dot(N,Hh),0.),d=nh*nh*(a2-1.)+1.; col=body*(1.-fr)+e*fr+uLc*sh*min(a2/(PI*d*d),60.)*.05*max(nl,0.);
  } else {
    bool met=dot(dif,vec3(1))<.001; vec3 G=vec3(0); if(an>0.){ G=mat3(uM)*g; G-=N*dot(G,N); float gl=length(G); if(gl<.05) an=0.; else G/=gl; } float lod=clamp(rough,0.,1.)*7.; vec3 spec=vec3(0);
    if(met){ for(int i=0;i<ANI_N;i++){ float q=fract(rn2+float(i)/float(ANI_N)); float ph=an*1.35*(q<.5?-1.:1.)*pow(abs(q*2.-1.),.8)*(q<.5?1.:1.); vec3 n=an>0.?rot(G,ph)*N:N; vec3 R=reflect(-V,n); float bz=dot(R,N0); if(bz<0.) R=normalize(R-N0*bz*1.05); vec3 e=env(R,lod)*uAmb; float c=cup(vW,R); e*=mix(.16,1.,c)*mix(ao,1.,.45); e+=env(N0,6.)*uAmb*vec3(.42,.36,.26)*.35*(1.-c)*ao; vec4 s=vec4(0); 
#if SSR_N>0
      if(rough<.4) s=ssr(vW,N0,R,fract(rn+float(i)*.618)); 
#endif
      spec+=mix(e,s.rgb,s.a*.95); } spec/=float(ANI_N); }
    else { vec3 R=reflect(-V,N); spec=env(R,lod)*uAmb*mix(.15,1.,cup(vW,R))*mix(ao,1.,.2); }
    col=spec*brdf(F0,rough,nv);
    col+=dif*env(N,6.)*uAmb*ao*mix(.35,1.,cup(vW,N));
    if(nl>0.){ float al=max(rough*rough,.012),nh=max(dot(N,Hh),0.),D; if(an>0.){ float at=al,ab=max(an*.62,al); vec3 Bt=cross(N,G); float a=dot(G,Hh)/at,b=dot(Bt,Hh)/ab,d=a*a+b*b+nh*nh; D=1./(PI*at*ab*d*d); } else { float d=nh*nh*(al*al-1.)+1.; D=al*al/(PI*d*d); }
      float vis=.25/mix(nl*nv,1.,.12); vec3 f=F0+(1.-F0)*pow(1.-max(dot(Hh,V),0.),5.); col+=uLc*sh*nl*(min(D*vis,26.)*f+dif/PI*(1.-.04)); }
    if(fin==7) col+=uLc*sh*pow(1.-nv,3.)*.018*vec3(.9,.7,.55);
  }
  if(!(dot(col,vec3(1))<1e6)) col=vec3(0); o=vec4(clamp(col*uDim,0.,60.),1);
}`;

// ---------- 風防 ----------
export const GLASS = H + `
in vec3 vW,vN,vP,vO; in float vK; out vec4 o; uniform vec3 uEye,uLd,uLc; uniform mat3 uEr; uniform samplerCube uEnv; uniform float uAmb; uniform vec2 uRes; uniform sampler2D uDep; uniform vec4 uVz; uniform float uGl;
void main(){ vec2 z=texture(uDep,gl_FragCoord.xy/uRes).xy; float d=z.x+z.y; if(d>0.&&dot(uVz,vec4(vW,1))>d+.02) discard;
  vec3 V=normalize(uEye-vW),N=normalize(vN); float s=dot(N,V)<0.?-1.:1.; N*=s; float nv=max(dot(N,V),.01); vec3 R=reflect(-V,N),e=textureLod(uEnv,uEr*R,.4).rgb*uAmb; float f5=pow(1.-nv,5.); vec3 F=mix(vec3(.0085,.0090,.0165),vec3(.95),f5); float a=.004;
  if(vK>.5&&vK<1.5){ F=vec3(.10)+.8*f5; a=.10; vec3 rf=refract(-V,N,.57); e=e*.8+textureLod(uEnv,uEr*rf,1.5).rgb*.35*uAmb; }
  vec3 h=normalize(uLd+V); float nh=max(dot(N,h),0.); o=vec4(e*F+uLc*pow(nh,3500.)*4.*F.x*8.,a)*uGl; }`;

// ---------- 背景 ----------
export const BG = H + `
in vec2 uv; out vec4 o; uniform mat4 uIVP; uniform vec3 uEye; uniform mat3 uEr; uniform samplerCube uEnv; uniform int uMode; uniform vec3 uFw; uniform float uAsp;
void main(){ vec4 a=uIVP*vec4(uv*2.-1.,1,1); vec3 d=normalize(a.xyz/a.w-uEye); vec2 q=(uv-vec2(.5,.54))*vec2(uAsp,1.)/min(1.,uAsp*1.35); float g=exp(-dot(q,q)*3.2);
  vec3 c; if(uMode==0) c=mix(vec3(.014,.0135,.0135),vec3(.115,.110,.105),g)+textureLod(uEnv,uEr*d,6.).rgb*.012; else if(uMode==1) c=textureLod(uEnv,uEr*d,3.3).rgb*vec3(.30,.26,.28)*mix(.22,1.,g); else c=vec3(.0012,.0015,.0022)+vec3(.006,.008,.013)*g;
  o=vec4(c,1); }`;

// ---------- 時間方向のなめらかさ ----------
export const TAA = H + `
in vec2 uv; out vec4 o; uniform sampler2D uCur,uHis,uDep; uniform mat4 uIVP,uPrevVP; uniform vec3 uEye,uVd; uniform vec2 uRes; uniform float uRst; uniform mat4 uVPnj; uniform vec4 uVz;
vec3 Y(vec3 c){ return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0,-.5)),dot(c,vec3(-.25,.5,-.25))); } vec3 C(vec3 y){ return vec3(y.x+y.y-y.z,y.x+y.z,y.x-y.y-y.z); }
vec3 tm(vec3 c){ return c/(1.+max(c.r,max(c.g,c.b))); } vec3 itm(vec3 c){ return c/max(1.-max(c.r,max(c.g,c.b)),.004); }
vec3 cr(vec2 u){ vec2 s=u*uRes,c=floor(s-.5)+.5,f=s-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2,t0=(c-1.)/uRes,t3=(c+2.)/uRes,t=(c+w2/w)/uRes; vec4 r=vec4(texture(uHis,vec2(t.x,t0.y)).rgb,1)*(w.x*w0.y)+vec4(texture(uHis,vec2(t0.x,t.y)).rgb,1)*(w0.x*w.y)+vec4(texture(uHis,t).rgb,1)*(w.x*w.y)+vec4(texture(uHis,vec2(t3.x,t.y)).rgb,1)*(w3.x*w.y)+vec4(texture(uHis,vec2(t.x,t3.y)).rgb,1)*(w.x*w3.y); return max(r.rgb/r.a,0.); }
void main(){ vec2 e=1./uRes; vec3 c=tm(texture(uCur,uv).rgb),m=vec3(0),s=vec3(0); float zn=1e9; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 q=uv+vec2(x,y)*e; vec3 k=Y(tm(texture(uCur,q).rgb)); m+=k; s+=k*k; vec2 z=textureLod(uDep,q,0.).xy; float d=z.x+z.y; if(d>0.) zn=min(zn,d); }
  m/=9.; s=sqrt(max(s/9.-m*m,0.)); vec4 a=uIVP*vec4(uv*2.-1.,1,1); vec3 d=normalize(a.xyz/a.w-uEye); vec3 P=zn<1e8?uEye+d*(zn/max(dot(d,uVz.xyz),.05)):uEye+d*4000.; vec4 h=uPrevVP*vec4(P,1); vec2 u=h.xy/h.w*.5+.5;
  vec3 hs=Y(tm(cr(u))),bx=s*1.35+.002; vec3 v=hs-m; vec3 t=abs(v/bx); float k=max(t.x,max(t.y,t.z)); hs=k>1.?m+v/k:hs; float w=uRst>.5||any(lessThan(u,vec2(0)))||any(greaterThan(u,vec2(1)))?1.:.075; float mv=length((u-uv)*uRes); w=max(w,min(mv*.006,.10)); vec3 z=itm(C(mix(hs,Y(c),w))); if(!(dot(z,vec3(1))<1e6)) z=texture(uCur,uv).rgb; o=vec4(max(z,0.),1); }`;

// ---------- レンズのぼけ ----------
export const DOFP = H + `
in vec2 uv; out vec4 o; uniform sampler2D uCol,uDep; uniform vec2 uRes; uniform vec3 uLens;
void main(){ vec2 e=.5/uRes; vec3 c=vec3(0); float w=0.,cm=0.; for(int i=0;i<4;i++){ vec2 q=uv+vec2(i&1,i>>1)*2.*e-e; vec3 s=texture(uCol,q).rgb; vec2 z=textureLod(uDep,q,0.).xy; float d=z.x+z.y; if(d<=0.) d=uLens.x*3.; float k=clamp(uLens.y*(d-uLens.x)/d,-uLens.z,uLens.z); float g=1./(1.+max(s.r,max(s.g,s.b))*.25); c+=s*g; w+=g; if(abs(k)>abs(cm)||i==0) cm=k; } o=vec4(c/w,cm*.5); }`;
export const DOF = q => H + `
in vec2 uv; out vec4 o; uniform sampler2D uSrc; uniform vec2 uRes; uniform float uMax;
void main(){ vec2 px=1./uRes; vec4 c0=textureLod(uSrc,uv,0.); float cs=abs(c0.a); vec3 c=c0.rgb; float n=1.,r=${q.dof.toFixed(2)},al=cs,rn=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.28; float nr=0.;
  for(int i=0;i<160;i++){ if(r>uMax) break; float a=float(i)*2.3999632+rn; vec4 s=textureLod(uSrc,uv+vec2(cos(a),sin(a))*px*r,0.); float ss=abs(s.a); if(s.a>c0.a) ss=clamp(ss,0.,cs*2.); float m=smoothstep(r-.7,r+.7,ss); c+=mix(c/n,s.rgb,m); if(s.a<c0.a-.4) nr+=m; n+=1.; r+=${q.dof.toFixed(2)}/r*1.15; }
  o=vec4(c/n,max(cs,min(nr/n*14.,4.))); }`;
export const MIXF = H + `in vec2 uv; out vec4 o; uniform sampler2D uCol,uBlr; void main(){ vec2 e=1./vec2(textureSize(uBlr,0)); vec4 b=(texture(uBlr,uv+e*vec2(-1,-1))+texture(uBlr,uv+e*vec2(1,-1))+texture(uBlr,uv+e*vec2(-1,1))+texture(uBlr,uv+e*vec2(1,1)))*.25; o=vec4(mix(texture(uCol,uv).rgb,b.rgb,smoothstep(.35,1.3,b.a)),1); }`;

// ---------- 光のにじみ ----------
export const DOWN = H + `in vec2 uv; out vec4 o; uniform sampler2D uSrc; uniform vec2 uPx; uniform float uFirst;
vec3 s(vec2 d){ vec3 c=texture(uSrc,uv+d*uPx).rgb; return uFirst>.5?c/(1.+max(c.r,max(c.g,c.b))*.12):c; }
void main(){ vec3 a=(s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)))*.125,b=(s(vec2(-2,-2))+s(vec2(2,-2))+s(vec2(-2,2))+s(vec2(2,2)))*.03125,c=(s(vec2(0,-2))+s(vec2(-2,0))+s(vec2(2,0))+s(vec2(0,2)))*.0625; o=vec4(a+b+c+s(vec2(0))*.125,1); if(uFirst>.5){ float l=max(o.r,max(o.g,o.b)); o.rgb*=smoothstep(.5,3.,l); } }`;
export const UP = H + `in vec2 uv; out vec4 o; uniform sampler2D uSrc; uniform vec2 uPx; uniform float uK;
void main(){ vec3 c=texture(uSrc,uv).rgb*4.; for(int i=0;i<4;i++){ vec2 d=vec2(i==0?-1:i==1?1:0,i==2?-1:i==3?1:0); c+=texture(uSrc,uv+d*uPx).rgb*2.; } for(int i=0;i<4;i++) c+=texture(uSrc,uv+(vec2(i&1,i>>1)*2.-1.)*uPx).rgb; o=vec4(c/16.*uK,1); }`;

// ---------- 現像 ----------
export const FIN = H + `
in vec2 uv; out vec4 o; uniform sampler2D uCol,uBlm; uniform vec2 uRes; uniform sampler2D uAE; uniform float uExp,uFr,uFade,uAsp;
vec3 aces(vec3 v){ v=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*v; vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081; return sat(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b)); }
void main(){ vec2 q=uv-.5,e=1./uRes; float r2=dot(q*vec2(uAsp,1.),q*vec2(uAsp,1.)); vec2 ca=q*r2*.0035; vec3 c=vec3(texture(uCol,uv+ca).r,texture(uCol,uv).g,texture(uCol,uv-ca).b);
  vec3 bl=(texture(uCol,uv+vec2(e.x,0)).rgb+texture(uCol,uv-vec2(e.x,0)).rgb+texture(uCol,uv+vec2(0,e.y)).rgb+texture(uCol,uv-vec2(0,e.y)).rgb)*.25; vec3 sp=c+(c-bl)*.38; c=clamp(sp,min(c,bl)*.75,max(c,bl)*1.3);
  c+=texture(uBlm,uv).rgb*.085; c*=uExp*texelFetch(uAE,ivec2(0),0).r*mix(1.,.62,smoothstep(.12,.85,r2)); c=aces(c); c=mix(12.92*c,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));
  float n=fract(sin(dot(gl_FragCoord.xy+mod(uFr,61.)*7.3,vec2(12.9898,78.233)))*43758.5453); c+=(n-.5)*.016; o=vec4(c*uFade,1); }`;
export const DUSTV = `#version 300 es
layout(location=0) in vec4 a; uniform mat4 uVP; uniform vec4 uVz; uniform vec3 uLens; uniform float uT,uPx; out float vA;
void main(){ vec3 p=a.xyz+vec3(sin(uT*.05+a.w*40.),cos(uT*.037+a.w*71.),sin(uT*.043+a.w*23.))*9.; p.y=mod(p.y-uT*.35*(.5+a.w)+90.,180.)-90.; gl_Position=uVP*vec4(p,1); float d=dot(uVz,vec4(p,1)); float s=abs(uLens.y*(d-uLens.x)/max(d,1.))*.9+uPx*(.5+a.w); s=min(s,uPx*26.); gl_PointSize=max(s,1.5); vA=min(1.,uPx*uPx*7./(s*s+1.))*smoothstep(8.,30.,d); }`;
export const DUSTF = H + `in float vA; out vec4 o; uniform vec3 uTint; void main(){ float r=length(gl_PointCoord*2.-1.); o=vec4(uTint*vA*smoothstep(1.,.75,r)*(.6+.4*r),0); }`;

export const AE = H + `in vec2 uv; out vec4 o; uniform sampler2D uCol,uAE; uniform float uRate; void main(){ float a=0.,w=0.; for(int y=0;y<14;y++)for(int x=0;x<14;x++){ vec2 q=(vec2(x,y)+.5)/14.; float l=dot(min(textureLod(uCol,q,0.).rgb,vec3(6.)),vec3(.25,.6,.15)),k=smoothstep(.015,.10,l)*(1.2-length(q-.5)); a+=log2(l+.02)*k; w+=k; } float m=w>.5?exp2(a/w):.30,t=clamp(pow(.29/m,.72),.50,1.5); float p=texelFetch(uAE,ivec2(0),0).r; if(!(p>0.)||uRate>=1.) p=t; o=vec4(mix(p,t,uRate)); }`;
