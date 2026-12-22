'use strict';
/* ================= the land: an 8 km tile that repeats, mostly drowned in cloud ================= */
const WS=8192,HN=1024,CELL=WS/HN;
const W={h:null};
const wrap=v=>v-WS*floor(v/WS+.5);          /* shortest signed offset on the repeating world */
const GATES=[[0,2650],[2520,819],[1558,-2144],[-1558,-2144],[-2520,819]].map(([x,z])=>({x,z}));
W.build=function(){
  const r=rng(4021),N=HN,h=new Float32Array(N*N);
  const lat=new Float32Array(65536);for(let i=0;i<65536;i++)lat[i]=r();
  const vn=(x,y,p)=>{const i=floor(x),j=floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g),a=(i%p+p)%p,b=(a+1)%p,c=((j%p+p)%p)*257,d=(((j+1)%p+p)%p)*257,q=p*31;return lerp(lerp(lat[(a+c+q)&65535],lat[(b+c+q)&65535],u),lerp(lat[(a+d+q)&65535],lat[(b+d+q)&65535],u),v)};
  const fbm=(x,y,p,o)=>{let s=0,w=.5,n=0;for(let i=0;i<o;i++){s+=w*vn(x*p,y*p,p);n+=w;w*=.5;p*=2}return s/n};
  const rid=(x,y,p,o)=>{let s=0,w=.55,k=1;for(let i=0;i<o;i++){let n=1-abs(vn(x*p,y*p,p)*2-1);n*=n;s+=n*w*k;k=clamp(n*1.7,0,1);w*=.5;p*=2}return s};
  W.fbm=fbm;
  /* great massifs */
  const mass=[[-700,350,1450,1180],[3300,3000,1250,900],[-3500,-900,1150,820],[2900,-1500,900,620]];
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const u=i/N,v=j/N,x=(u-.5)*WS,z=(v-.5)*WS;let e=0,H=0;for(const[mx,mz,R,A]of mass){const d=hypot(wrap(x-mx),wrap(z-mz))/R;if(d<1){const k=(1-d*d);e=max(e,k*k);H=max(H,A*k*k)}}
    let y=-330+fbm(u,v,8,5)*190;if(e>0){const wu=u+(fbm(u,v,16,3)-.5)*.022,wv=v+(fbm(v,u,16,3)-.5)*.022,q=rid(wu,wv,14,7);y+=(H+330)*(.30+.95*q)*ss(0,.30,e)*(.35+.65*e)}h[j*N+i]=y}
  /* stone pillars, in families */
  const P=W.pillars=[];const line=(x,z)=>{let m=1e9;GATES.forEach((g,i)=>{const n=GATES[(i+1)%5],dx=wrap(n.x-g.x),dz=wrap(n.z-g.z),px=wrap(x-g.x),pz=wrap(z-g.z),t=clamp((px*dx+pz*dz)/(dx*dx+dz*dz),0,1);m=min(m,hypot(px-dx*t,pz-dz*t))});return m};
  const gd=(x,z)=>min(...GATES.map(g=>hypot(wrap(x-g.x),wrap(z-g.z))));
  const put=(x,z,R,T)=>{x=wrap(x);z=wrap(z);if(gd(x,z)<250+R||line(x,z)<R+72)return;for(const p of P)if(hypot(wrap(p.x-x),wrap(p.z-z))<(p.R+R)*.82)return;P.push({x,z,R,T,e:.55+r()*.45,a:r()*PI,s:r()*100})};
  for(const[i,g]of GATES.entries()){const n=GATES[(i+1)%5],dx=wrap(n.x-g.x),dz=wrap(n.z-g.z),L=hypot(dx,dz),ux=dx/L,uz=dz/L;
    for(let k=0;k<30;k++){const t=(.10+.80*r())*L,s=(r()<.5?-1:1)*(130+pow(r(),1.4)*640);put(g.x+ux*t-uz*s,g.z+uz*t+ux*s,46+pow(r(),1.5)*96,80+pow(r(),1.3)*400)}
    for(const s of[-1,1])for(let k=0;k<3;k++)put(g.x+(r()-.5)*260-uz*s*(330+k*130),g.z+(r()-.5)*260+ux*s*(330+k*130),50+r()*50,110+r()*210)}
  for(let k=0;k<420;k++){const x=(r()-.5)*WS,z=(r()-.5)*WS;if(fbm(x/WS+.5,z/WS+.5,7,3)>.50)put(x,z,44+pow(r(),1.7)*96,30+pow(r(),1.5)*380)}
  for(const p of P){const R=p.R*1.5,n=Math.ceil(R/CELL)+1,ci=round((p.x/WS+.5)*N),cj=round((p.z/WS+.5)*N),ca=cos(p.a),sa=sin(p.a);
    for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){const I=((ci+i)%N+N)%N,J=((cj+j)%N+N)%N,x=wrap((I/N-.5)*WS-p.x),z=wrap((J/N-.5)*WS-p.z),a=(x*ca+z*sa),b=(z*ca-x*sa)/p.e,u=I/N,v=J/N;
      const wob=(fbm(u,v,90,2)-.5)*.62+(fbm(v,u,210,2)-.5)*.50+(vn(u*500,v*500,500)-.5)*.14;const d=hypot(a,b)/p.R+wob;if(d>1.4)continue;
      /* a broken column: tall core, then shoulders that have sheared away */
      const k=J*N+I,b0=h[k],n1=fbm(u+.31,v,150,2),n2=fbm(u,v+.57,120,2),tp=(fbm(u,v,230,3)-.5)*40;const lv=(t,e,w)=>lerp(b0,t,1-ss(e-w,e+w,d));
      const y=max(lv(p.T*(1-.10*d*d)+tp,.56,.10),lv(p.T*(.46+.55*n1)+tp,.80,.09),lv(p.T*(.10+.62*n2)+tp*.7-20,1.04,.09));if(y>h[k])h[k]=y}}
  /* the gates stand straight out of the cloud */
  for(const g of GATES){const n=26,ci=round((g.x/WS+.5)*N),cj=round((g.z/WS+.5)*N);for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){const k=((cj+j+N)%N)*N+(ci+i+N)%N,d=hypot(i,j)/n;h[k]=lerp(min(h[k],-150),h[k],ss(.55,1,d))}}
  W.h=h;const d=new Float32Array(N*N*4);for(let i=0;i<N*N;i++){const hi=floor(h[i]/16)*16;d[i*4]=hi;d[i*4+1]=h[i]-hi;d[i*4+3]=1}
  /* cavity: how much a point sits below its surroundings */
  const at=(i,j)=>h[((j+N)%N)*N+((i+N)%N)];for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=(at(i-3,j)+at(i+3,j)+at(i,j-3)+at(i,j+3)+at(i-2,j-2)+at(i+2,j+2)+at(i-2,j+2)+at(i+2,j-2))/8;d[(j*N+i)*4+2]=clamp((h[j*N+i]-a)/60,-1,1)}
  const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,N,N,0,gl.RGBA,gl.FLOAT,d);
  /* coarser levels lean toward the highest sample, so distant peaks keep what stands on them */
  {let a=h,n=N,cv_=new Float32Array(N*N);for(let i=0;i<N*N;i++)cv_[i]=d[i*4+2];for(let k=1;n>1;k++){const m=n>>1,b=new Float32Array(m*m),q=new Float32Array(m*m),e=new Float32Array(m*m*4);for(let j=0;j<m;j++)for(let i=0;i<m;i++){const o=j*2*n+i*2,s=[a[o],a[o+1],a[o+n],a[o+n+1]],v=lerp((s[0]+s[1]+s[2]+s[3])/4,max(...s),k<5?.85:.3),t=j*m+i,g=floor(v/16)*16;b[t]=v;q[t]=(cv_[o]+cv_[o+1]+cv_[o+n]+cv_[o+n+1])/4;e[t*4]=g;e[t*4+1]=v-g;e[t*4+2]=q[t];e[t*4+3]=1}gl.texImage2D(gl.TEXTURE_2D,k,gl.RGBA16F,m,m,0,gl.RGBA,gl.FLOAT,e);a=b;cv_=q;n=m}}
  for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.REPEAT],[gl.TEXTURE_WRAP_T,gl.REPEAT]])gl.texParameteri(gl.TEXTURE_2D,a,b);W.tex={t,w:N,h:N};
  /* nested grids, each ring twice as coarse */
  const G=CFG.grid||128,vs=[],idx=[],ring=[];for(let j=0;j<=G;j++)for(let i=0;i<=G;i++)vs.push(i-G/2,j-G/2);const q=(a,i,j)=>{const k=j*(G+1)+i;a.push(k,k+G+1,k+1,k+1,k+G+1,k+G+2)};
  for(let j=0;j<G;j++)for(let i=0;i<G;i++){q(idx,i,j);const lo=G/4+1,hi=G*3/4-1;if(!(i>=lo&&i<hi&&j>=lo&&j<hi))q(ring,i,j)}
  W.G=G;W.full=Vao([{data:new Float32Array(vs),size:2}],new Uint32Array(idx));W.ring=Vao([{data:new Float32Array(vs),size:2}],new Uint32Array(ring))};
/* bilinear ground height for the flight code */
W.at=function(x,z){const N=HN,u=(x/WS+.5)*N,v=(z/WS+.5)*N,i=floor(u),j=floor(v),f=u-i,g=v-j,m=k=>((k%N)+N)%N,h=W.h;return lerp(lerp(h[m(j)*N+m(i)],h[m(j)*N+m(i+1)],f),lerp(h[m(j+1)*N+m(i)],h[m(j+1)*N+m(i+1)],f),g)};
const G_LAND=`uniform sampler2D uHt;const float WS=8192.;
float landH(vec2 q,float l){vec2 a=textureLod(uHt,q/WS+.5+.5/1024.,l).rg;return a.x+a.y;}`;
const VS_LAND=G_LAND+`layout(location=0)in vec2 aG;uniform mat4 uVP;uniform vec3 uCam;uniform vec4 uLv;/* origin xz, cell, level */uniform float uGn;out vec3 vP;
void main(){vec2 o=uLv.xy;float c=uLv.z;vec2 g=aG;vec2 rel=(o+g*c-uCam.xz)/(uGn*.5*c);float m=smoothstep(.72,.94,max(abs(rel.x),abs(rel.y)));g-=fract((g+uGn)*.5)*2.*m;vec2 q=o+g*c;float l=max(0.,log2(c/8.)+m);float y=landH(q,l);
 if(uLv.w>.5){float in_=max(abs(aG.x),abs(aG.y))/(uGn*.25);y-=c*1.6*smoothstep(1.02,.93,in_);}
 vP=vec3(q.x,y,q.y);gl_Position=uVP*vec4(vP-uCam,1.);}`;
const G_SHADE=`uniform sampler2D uShH;uniform highp sampler2D uDs;uniform mat4 uDsM;uniform vec3 uFl,uFlC;
float hillShade(vec3 p){float s=textureLod(uShH,p.xz/WS+.5+.5/1024.,0.).r;return smoothstep(-14.,14.,p.y-s);}
float dragonShade(vec3 p){vec3 q=(uDsM*vec4(p,1.)).xyz*.5+.5;if(any(lessThan(q.xy,vec2(.01)))||any(greaterThan(q.xy,vec2(.99)))||q.z>1.)return 1.;float k=0.;for(int i=0;i<4;i++){vec2 o=vec2(i&1,i>>1)-.5;k+=step(q.z-.0025,textureLod(uDs,q.xy+o*.0016,0.).r);}return k*.25;}
vec3 bolt(vec3 p,vec3 n){vec3 d=uFl-p;float l=length(d);return uFlC*(.25+.75*max(dot(n,d/l),0.))/(1.+l*l/90000.);}`;
const FS_LAND=G_ENV+G_LAND+G_SHADE+`in vec3 vP;out vec4 o;uniform vec3 uCam;uniform sampler2D uNz;uniform float uHaze,uSnow,uBnc;
void main(){vec3 V=uCam-vP;float dist=length(V);V/=dist;float e=8.,l=clamp(log2(dist/900.),0.,4.);e*=exp2(l);
 float hx=landH(vP.xz+vec2(e,0.),l)-landH(vP.xz-vec2(e,0.),l),hz=landH(vP.xz+vec2(0.,e),l)-landH(vP.xz-vec2(0.,e),l);vec3 N=normalize(vec3(-hx,2.*e,-hz));
 float steep=1.-N.y;vec3 w=pow(abs(N),vec3(4.));w/=w.x+w.y+w.z;
 /* rock: beds, cracks and streaks projected on the faces */
 vec4 ax=texture(uNz,vP.zy*vec2(.0105,.0125)),az=texture(uNz,vP.xy*vec2(.0105,.0125)+.37),ay=texture(uNz,vP.xz*.011);vec4 r1=ax*w.x+az*w.z+ay*w.y;
 vec4 bx=texture(uNz,vP.zy*.051),bz=texture(uNz,vP.xy*.051+.2),by=texture(uNz,vP.xz*.047);float nearK=smoothstep(1500.,200.,dist);
 vec3 dn=vec3(0.,ax.z*.0125,ax.y*.0105)*w.x+vec3(az.y*.0105,az.z*.0125,0.)*w.z+vec3(ay.y,0.,ay.z)*.011*w.y;vec3 d2=vec3(0.,bx.z,bx.y)*.051*w.x+vec3(bz.y,bz.z,0.)*.051*w.z+vec3(by.y,0.,by.z)*.047*w.y;
 vec3 n=normalize(N-dn*5.2*smoothstep(4500.,500.,dist)-d2*1.5*nearK);
 float yy=vP.y+(r1.w-.5)*46.;float bed=texture(uNz,vec2(yy*.0105,.31)).w*.6+texture(uNz,vec2(yy*.043,.77)).w*.4;bed=smoothstep(.34,.66,bed);float streak=smoothstep(.40,.80,texture(uNz,vec2(vP.x+vP.z,vP.y*.16)*.014).x);
 vec3 rock=mix(vec3(.17,.155,.145),vec3(.50,.45,.385),r1.x*.45+bed*.55);n=normalize(n+vec3(0.,(bed-.5)*.55*steep*smoothstep(3000.,400.,dist),0.));rock*=mix(1.,.66,streak*smoothstep(.35,.7,steep));rock=mix(rock,vec3(.24,.15,.095),smoothstep(.55,.8,r1.w)*.5);
 float fl=N.y+(r1.x-.42)*.30;float gm=smoothstep(.60,.80,fl);float fo=texture(uNz,vP.xz*.021).x*.6+texture(uNz,vP.xz*.083).x*.5;
 vec3 green=mix(vec3(.018,.040,.020),vec3(.075,.105,.036),fo);float aut=smoothstep(.55,.72,texture(uNz,vP.xz*.0042+.3).w);green=mix(green,mix(vec3(.23,.045,.018),vec3(.34,.16,.025),fo),aut*.55);
 vec3 al=mix(rock,green,gm*smoothstep(900.,650.,vP.y+r1.x*160.));float ledge=smoothstep(.62,.8,r1.x+n.y*.32)*smoothstep(.35,.75,steep);al=mix(al,green*1.1,ledge*.55);
 float sn=smoothstep(uSnow,uSnow+190.,vP.y+(r1.x-.4)*230.)*smoothstep(.42,.72,n.y+.12);al=mix(al,vec3(.86,.90,.96),sn);
 float cav=textureLod(uHt,vP.xz/WS+.5+.5/1024.,l*.5).b;float ao=clamp(.72+cav*.75,.25,1.15)*mix(.70,1.12,r1.x);
 float nl=max(dot(n,uSun),0.);float sh=nl>0.?hillShade(vP+N*6.)*dragonShade(vP+N*2.-uCam):0.;
 float upl=exp(-max(vP.y,0.)/420.);vec3 bnc=(uAmb*.75+uSunC*(.030+.16*max(uSun.y,0.)))*(.62-.38*n.y)*(.45+.55*upl)*ao*uBnc;vec3 c=al*(uSunC*nl*sh/PI*1.25+uAmb*ao*(.62+.38*n.y)+bnc);
 c+=al*uSunC*pow(sat(1.-dot(n,V)),4.)*sat(dot(-V,uSun))*.10*sh+al*bolt(vP,n);
 float f=1.-exp(-pow(dist/uHaze,1.25));c=mix(c,env(normalize(vec3(-V.x,max(-V.y,.0)*.4+.035,-V.z)),3.)*.96,f);o=vec4(c,1.);}`;
/* for each spot, the height below which hills keep the sun away */
const FS_HSH=G_LAND+`in vec2 uv;out vec4 o;uniform vec3 uSun;void main(){vec2 q=(uv-.5)*WS;vec2 d=normalize(uSun.xz+1e-5);float tn=uSun.y/max(length(uSun.xz),.05),m=-9999.;float t=10.;for(int i=0;i<150;i++){float h=landH(q+d*t,clamp(log2(t/260.),0.,3.));m=max(m,h-t*tn);t+=8.+t*.020;if(t>5000.)break;}o=vec4(max(m,-900.),0.,0.,1.);}`;
W.draw=function(VP,cam,set){const p=W.prog.use();set(p);p.m('uVP',VP).f('uCam',cam).f('uGn',W.G);const n=CFG.levels||6;for(let k=0;k<n;k++){const c=7*(128/W.G)*2**k,s=c*2;p.f('uLv',floor(cam[0]/s+.5)*s,floor(cam[2]/s+.5)*s,c,k);(k?W.ring:W.full).draw()}};
