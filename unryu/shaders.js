'use strict';
/* ================= textures baked once ================= */
const FS_NOISE=G_NOISE+`in vec2 uv;out vec4 o;
float hgt(vec2 u){float a=0.,w=.5,n=0.;int p=6;for(int i=0;i<6;i++){float v=vn(u*float(p),p,i+3);v=1.-abs(v*2.-1.);a+=w*v*v;n+=w;w*=.52;p*=2;}return a/n;}
void main(){float e=1./512.;float h=hgt(uv);o=vec4(h,(hgt(uv+vec2(e,0.))-h)/e,(hgt(uv+vec2(0.,e))-h)/e,fbmT(uv,5,6,40));}`;
/* cauliflower billows for the top of the cloud sea */
const FS_BILL=G_NOISE+`in vec2 uv;out vec4 o;void main(){vec2 w=vec2(fbmT(uv,6,3,70),fbmT(uv,6,3,80))-.5;float s=0.,a=.5,n=0.;int p=5;for(int i=0;i<5;i++){float d=vor(uv*float(p)+w*.7,p,i*3+1).x;float b=1.-min(d*d*1.25,1.);s+=a*b;n+=a;a*=.46;p*=2;}o=vec4(s/n,fbmT(uv,4,6,33),0.,1.);}`;
/* sky panorama: scattering atmosphere + ray-marched cumulus */
const FS_SKY=`in vec2 uv;out vec4 o;uniform vec3 uSun;uniform vec4 uCl;uniform vec3 uTurb;uniform sampler3D uN3;uniform float uSeed;uniform vec2 uTileA,uTileB;
const float Re=6371e3;const vec3 bR=vec3(5.8e-6,13.5e-6,33.1e-6),bO=vec3(.65e-6,1.88e-6,.085e-6);
float shell(vec3 d,float h){float b=Re*d.y;return -b+sqrt(b*b+2.*Re*h+h*h);}
vec3 dens(float h){return vec3(exp(-h/8000.),exp(-h/1300.),max(0.,1.-abs(h-25000.)/15000.));}
vec3 ext(vec3 od){return bR*od.x+vec3(uTurb.x*1.1)*od.y+bO*od.z;}
vec3 toSun(float h0,vec3 d){vec3 od=vec3(0.);float T=shell(d,60000.),pv=0.;for(int i=1;i<=10;i++){float t=T*pow(float(i)/10.,2.);float m=(t+pv)*.5,h=h0+m*d.y+m*m*(1.-d.y*d.y)/(2.*Re);od+=dens(max(h,0.))*(t-pv);pv=t;}return exp(-ext(od));}
vec3 atmos(vec3 d,float tm,out vec3 tr){vec3 od=vec3(0.),R=vec3(0.),Mi=vec3(0.),ms=vec3(0.);float pv=0.,T=min(shell(d,60000.),tm);vec3 sd=normalize(vec3(uSun.x,max(uSun.y,.0),uSun.z));
 for(int i=1;i<=24;i++){float t=T*pow(float(i)/24.,2.2),m=(t+pv)*.5,dt=t-pv,h=max(0.,m*d.y+m*m*(1.-d.y*d.y)/(2.*Re));vec3 dn=dens(h)*dt;od+=dn;vec3 a=exp(-ext(od))*toSun(h,sd);R+=dn.x*a;Mi+=dn.y*a;ms+=(dn.x*bR+dn.y*uTurb.x*.5)*exp(-ext(od)*.42);pv=t;}
 float c=dot(d,sd),g=.78;float pR=3./(16.*PI)*(1.+c*c),pM=3./(8.*PI)*((1.-g*g)*(1.+c*c))/((2.+g*g)*pow(1.+g*g-2.*g*c,1.5));
 tr=exp(-ext(od));vec3 sg=toSun(0.,sd);return 20.*(R*bR*pR+Mi*uTurb.x*pM*uTurb.y+ms*(.004+.085*sg));}
float n3(vec3 p){return textureLod(uN3,p,0.).r;}
float cloud(vec3 p,float h,bool fine){float hn=(h-950.)/(uCl.y);if(hn<0.||hn>1.)return 0.;
 vec2 q=p.xz+uSeed;float big=n3(vec3(q/26000.,.31))*.62+n3(vec3(q/9000.,.73))*.38;float cv=smoothstep(uCl.x,uCl.x+.26,big);if(cv<=0.)return 0.;
 float top=mix(.22,1.,cv);float pr=smoothstep(0.,.06,hn)*(1.-smoothstep(top*.45,top,hn));
 vec3 r=vec3(q.x,h*1.25,q.y);float b=textureLod(uN3,r/3400.,0.).r*.7+textureLod(uN3,r/1250.,0.).g*.3;float d=(b*pr-(.60-.40*cv))*1.7;if(d<=0.)return 0.;
 if(fine){float e=textureLod(uN3,r/520.,0.).g*.6+textureLod(uN3,r/190.,0.).g*.4;d-=(1.-e)*.24*(1.-d);}return clamp(d*3.2,0.,1.);}
void main(){vec2 u=mix(uTileA,uTileB,uv);float az=(u.x-.5)*2.*PI,el=u.y*u.y*PI*.5;vec3 d=vec3(cos(el)*cos(az),sin(el),cos(el)*sin(az));
 vec3 tr;vec3 c=atmos(d,1e9,tr);vec3 amb=vec3(0.);{vec3 q;amb=atmos(normalize(vec3(.3,.8,.2)),1e9,q);}
 /* high thin cloud */
 {float t=shell(d,8200.);vec2 p=(d*t).xz;float r=n3(vec3(p.x/42000.+uSeed*.001,p.y/11000.,.5)),r2=n3(vec3(p.x/9000.,p.y/2600.,.2));float a=smoothstep(.46,.85,r*.72+r2*.34)*uCl.w*smoothstep(.0,.12,d.y);vec3 sc=toSun(8000.,uSun);float ph=.25+.9*pow(sat(dot(d,uSun)),7.);c=mix(c,sc*(1.1+2.2*ph)+amb*.8,a*.62);}
 float t0=shell(d,950.),t1=min(shell(d,950.+uCl.y),t0+30000.);
 if(t0<90000.){const int NS=110;float dt=(t1-t0)/float(NS),jit=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);float T=1.;vec3 S=vec3(0.);float wz=0.,wd=0.;vec3 sc=toSun(1500.,uSun)*20.;float cs=dot(d,uSun);
  float ph=mix(.9/(4.*PI)*(1.-.16)/pow(1.16-.8*cs,1.5)*1.4,(1.-.64)/(4.*PI*pow(1.64-1.6*cs,1.5)),.42)+.055;
  for(int i=0;i<NS;i++){float t=t0+(float(i)+jit)*dt;vec3 p=d*t;float h=p.y+t*t*(1.-d.y*d.y)/(2.*Re);float de=cloud(p,h,true);if(de>.002){
    float od=0.,st=70.,q=0.;for(int j=0;j<6;j++){q+=st;vec3 l=p+uSun*q;od+=cloud(l,h+uSun.y*q,j<2)*st;st*=1.65;}
    float hn=(h-950.)/uCl.y,k=.028;float be=exp(-od*k)*.72+exp(-od*k*.22)*.28;vec3 L=sc*be*ph*(1.-.55*exp(-de*7.))+amb*(.30+.62*hn)*.95;
    float a=1.-exp(-de*k*dt);S+=T*a*L;wz+=T*a*t;wd+=T*a;T*=1.-a;if(T<.01)break;}}
  if(wd>0.){float z=wz/wd,f=exp(-z/38000.);vec3 nt;vec3 air=atmos(vec3(d.x,max(d.y,.004),d.z),1e9,nt);S=mix(air*(1.-T),S,f);c=c*T+S;}}
 o=vec4(min(c*uTurb.z,vec3(60.)),1.);}`;


/* ================= the sea of cloud, marched as a real volume ================= */
const G_SEA=`uniform sampler2D uBl,uTr;uniform vec4 uSea;uniform vec4 uRing[3];uniform vec4 uTrB;
float topH(vec2 q,bool hi){vec2 w=vec2(uSea.w*3.2,uSea.w*1.1);vec2 r=vec2(q.x*.8-q.y*.6,q.x*.6+q.y*.8);float a=textureLod(uBl,(q+w)/6300.,0.).r,b=textureLod(uBl,(r+w*1.5)/1720.,0.).r;float h=(a-.62)*330.+(b-.62)*150.;if(hi)h+=(textureLod(uBl,(q-w*1.2)/470.,0.).r-.62)*52.;h=uSea.x+h*uSea.y;
 vec2 e=abs(q-uTrB.xy);if(max(e.x,e.y)<uTrB.z*.48)h-=textureLod(uTr,q/uTrB.z,0.).r*46.;
 for(int i=0;i<3;i++){vec4 g=uRing[i];if(g.w>0.){float l=length(q-g.xy);h-=g.w*(190.*smoothstep(g.z*1.02,g.z*.62,l)-62.*exp(-pow((l-g.z*1.06)/(16.+g.z*.10),2.)));}}return h;}`;
const FS_SEAC=G_ENV+G_LAND+G_SHADE+G_SEA+`in vec2 uv;layout(location=0)out vec4 o;layout(location=1)out vec4 oD;uniform mat4 uIVP;uniform vec3 uCam;uniform highp sampler2D uDp;uniform vec2 uNF;uniform sampler3D uN3;uniform float uFr,uHaze;uniform vec3 uCt;
const int NS=STEPS;
void main(){vec4 a=uIVP*vec4(uv*2.-1.,1.,1.),b=uIVP*vec4(uv*2.-1.,-1.,1.);vec3 d=normalize(a.xyz/a.w-b.xyz/b.w);vec4 fw=uIVP*vec4(0.,0.,1.,1.),fb=uIVP*vec4(0.,0.,-1.,1.);vec3 f=normalize(fw.xyz/fw.w-fb.xyz/fb.w);
 float z=texelFetch(uDp,ivec2(uv*vec2(textureSize(uDp,0))),0).r;float lz=uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x));float end=z>.99999?1e6:lz/max(dot(d,f),.05);
 float Tm=uSea.x+uSea.y*185.+34.;float far=19000.,tm=min(end,far),t=0.;if(uCam.y>Tm){if(d.y>=-.0004){o=vec4(0.);oD=vec4(far);return;}t=(uCam.y-Tm)/-d.y;}else if(d.y>0.)tm=min(tm,(Tm-uCam.y)/d.y);
 float jit=fract(52.9829189*fract(dot(gl_FragCoord.xy+uFr*5.588238,vec2(.06711056,.00583715))));t+=jit*(6.+t*.026);
 float T=1.;vec3 S=vec3(0.);float wz=0.,wd=0.,cs=dot(d,uSun);float ph=mix(1.55*(1.-.36)/(4.*PI*pow(1.36-1.2*cs,1.5)),1.2*(1.-.09)/(4.*PI*pow(1.09+.6*cs,1.5)),.42)+.052;
 vec3 sc=uSunC*uCt;
 for(int i=0;i<NS;i++){if(t>tm||T<.015)break;vec3 p=uCam+d*t;bool hi=t<5200.;float dy=topH(p.xz,hi)-p.y;if(dy<-40.){t+=max((-dy-36.)*.6,4.+t*.022);continue;}
  float st=5.5+t*.024;float de=dy/34.;if(t<3800.){vec3 q=p+vec3(uSea.w*2.,-uSea.w*.7,0.);float n=textureLod(uN3,q/310.,0.).g*.62+textureLod(uN3,q/97.,0.).g*.38;de+=(n-.52)*2.3*smoothstep(3800.,1500.,t)*smoothstep(150.,40.,dy);}
  de=clamp(de,0.,1.);
  if(de>.012){float od=0.,pv=0.;for(int j=0;j<4;j++){float s=j==0?10.:j==1?30.:j==2?78.:190.;vec3 l=p+uSun*s;od+=clamp((topH(l.xz,false)-l.y)/34.,0.,1.)*(s-pv);pv=s;}od+=de*9.;
   float sh=hillShade(p+vec3(0.,8.,0.));if(t<700.)sh*=mix(.25,1.,dragonShade(p-uCam));
   float be=exp(-od*.034)*.74+exp(-od*.0065)*.26;float up=exp(-max(dy,0.)/62.);
   vec3 la=p+normalize(vec3(-uSun.x*.8+.2,.9,-uSun.z*.8))*46.;float oa=clamp((topH(la.xz,hi)-la.y)/34.+(de-.5)*.5,0.,1.);vec3 L=sc*be*ph*sh*1.18*(1.-.45*exp(-de*6.))+uAmb*uCt*(.16+.76*up)*mix(1.20,.42,oa);L+=bolt(p,vec3(0.,1.,0.))*1.6*(.3+.7*up);
   float al=1.-exp(-de*.052*st);float fg=1.-exp(-pow(t/uHaze,1.25));if(fg>.02)L=mix(L,env(normalize(vec3(d.x,.03,d.z)),3.)*.97,fg);
   S+=T*al*L;wz+=T*al*t;wd+=T*al;T*=1.-al;t+=st;}
  else t+=st*1.5;}
 /* rays that skim to the horizon finish on the mean surface */
 if(T>.02&&d.y<0.){float te=max((uCam.y-uSea.x)/-d.y,t);if(te<end){float fg=1.-exp(-pow(min(te,30000.)/uHaze,1.25));vec3 L=mix(sc*ph*.55+uAmb*uCt*.75,env(normalize(vec3(d.x,.03,d.z)),3.)*.97,fg);S+=T*L;wz+=T*min(te,far);wd+=T;T=0.;}}
 o=vec4(S,1.-T);oD=vec4(wd>0.?wz/wd:far);}`;
const FS_CTAA=`in vec2 uv;out vec4 o;uniform sampler2D uC,uD,uH;uniform mat4 uIVP,uPVP;uniform vec3 uDc;uniform float uMix;
void main(){ivec2 q=ivec2(gl_FragCoord.xy),m=textureSize(uC,0)-1;vec4 c=texelFetch(uC,q,0),lo=c,hi=c;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec4 s=texelFetch(uC,clamp(q+ivec2(i,j),ivec2(0),m),0);lo=min(lo,s);hi=max(hi,s);}
 float t=texelFetch(uD,q,0).r;vec4 a=uIVP*vec4(uv*2.-1.,1.,1.),b=uIVP*vec4(uv*2.-1.,-1.,1.);vec3 d=normalize(a.xyz/a.w-b.xyz/b.w);vec4 p=uPVP*vec4(d*t+uDc,1.);vec2 u=p.xy/p.w*.5+.5;
 if(uMix<.01||p.w<=0.||any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.)))){o=c;return;}vec4 e=(hi-lo)*.35+.004;vec4 h=clamp(texture(uH,u),lo-e,hi+e);o=mix(c,h,uMix);}`;

/* ================= sky dome: stars, milky way, moon, aurora ================= */
const VS_DOME='uniform mat4 uIVP;out vec3 vD;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;vec4 a=uIVP*vec4(p,1.,1.),b=uIVP*vec4(p,-1.,1.);vD=a.xyz/a.w-b.xyz/b.w;gl_Position=vec4(p,1.,1.);}';
const FS_DOME=G_NOISE+G_ENV+`in vec3 vD;out vec4 o;uniform float uStar,uAur,uMoon,uDisc,uT;uniform sampler2D uNz;
vec3 stars(vec3 d){vec3 c=vec3(0.);for(int k=0;k<2;k++){float s=k==0?95.:210.;vec3 a=abs(d);vec2 q;int f;if(a.x>a.y&&a.x>a.z){q=d.zy/a.x;f=d.x>0.?0:1;}else if(a.y>a.z){q=d.xz/a.y;f=2;}else{q=d.xy/a.z;f=d.z>0.?3:4;}q*=s;ivec2 i=ivec2(floor(q));vec3 h=h3(ivec3(i,f+k*7));vec2 e=fract(q)-.5-(h.xy-.5)*.7;float m=pow(h.z,k==0?26.:14.);float tw=.75+.25*sin(uT*(3.+h.x*5.)+h.y*40.);c+=mix(vec3(1.,.82,.62),vec3(.70,.82,1.),h.x)*m*tw*smoothstep(.16+.12*m,.0,length(e))*(k==0?2.6:.9);}return c;}
void main(){vec3 d=normalize(vD);vec3 c=env(vec3(d.x,max(d.y,0.),d.z),0.);float s=dot(d,uSun);
 if(uDisc>0.)c+=uSunC*(smoothstep(.99990,.99996,s)*55.+pow(sat(s),1500.)*1.5)*uDisc;
 if(uStar>0.){float k=uStar*smoothstep(-.01,.22,d.y);vec3 g=normalize(vec3(.62,.35,-.70)),x=normalize(cross(g,vec3(0.,1.,0.))),y=cross(x,g);float lat=dot(d,g),lon=atan(dot(d,x),dot(d,y));float n=texture(uNz,vec2(lon*.32,lat*.55)).w,n2=texture(uNz,vec2(lon*.9,lat*1.7)+.4).x;float band=exp(-lat*lat*22.);float dust=smoothstep(.30,.62,n2*.7+n*.35+abs(lat)*1.1);
  c+=k*(stars(d)*(1.+band*1.2)*1.5+band*dust*(n*.9+.25)*mix(vec3(.16,.20,.38),vec3(.40,.28,.27),exp(-lat*lat*130.)*n)*.95);}
 if(uAur>0.&&d.y>.03){vec3 A=vec3(0.);float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00583))));for(int i=0;i<20;i++){float h=.75+(float(i)+j)*.052;vec2 p=d.xz/(d.y+.10)*h;float w=texture(uNz,p*.040+vec2(uT*.0016,0.)).w-.5;float v=texture(uNz,vec2(p.x*.075+w*.55,p.y*.018+uT*.0022)).w;float r=pow(sat(1.-abs(v-.5)*8.5),2.6);float ray=.55+.75*texture(uNz,vec2(p.x*.55+w*1.6+uT*.004,p.y*.05)).x;float e=float(i)/20.;A+=r*ray*exp(-e*2.6)*mix(vec3(.08,1.,.42),vec3(.55,.18,.95),smoothstep(.05,.75,e));}c+=A*uAur*.16*smoothstep(.03,.22,d.y);}
 if(uMoon>0.){vec3 x=normalize(cross(uSun,vec3(0.,1.,0.))),y=cross(x,uSun);vec2 q=vec2(dot(d,x),dot(d,y))/.030;float r=length(q);if(s>0.&&r<1.06){float cr=texture(uNz,q*.13+.31).w*.62+texture(uNz,q*.30).x*.45;vec3 m=vec3(1.,.96,.88)*mix(.45,1.15,cr)*sqrt(max(1.-r*r*.55,0.))*7.5;c=mix(c,m,smoothstep(1.03,.98,r)*uMoon);}c+=vec3(.60,.72,1.)*uMoon*(.55*pow(sat(s),420.)+.09*pow(sat(s),30.));}
 o=vec4(c,1.);}`;

/* ================= compositing ================= */
const FS_COMP=`in vec2 uv;out vec4 o;uniform sampler2D uC,uCl,uPt;uniform highp sampler2D uDp;uniform vec2 uRes,uNF;uniform float uBlur;uniform mat4 uIVP,uPVP;uniform vec3 uDc;
float lz(ivec2 q){float z=texelFetch(uDp,clamp(q,ivec2(0),textureSize(uDp,0)-1),0).r;return uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x));}
vec4 up(sampler2D s,vec2 u,float z){vec2 hs=vec2(textureSize(s,0)),fs=vec2(textureSize(uDp,0)),g=u*hs-.5,f=fract(g);ivec2 b=ivec2(floor(g));vec4 r=vec4(0.);float n=0.;for(int j=0;j<2;j++)for(int i=0;i<2;i++){ivec2 q=clamp(b+ivec2(i,j),ivec2(0),ivec2(hs)-1);float w=(i==0?1.-f.x:f.x)*(j==0?1.-f.y:f.y)+.015;float d=lz(ivec2((vec2(q)+.5)/hs*fs));w/=.03+abs(d-z)/z;r+=texelFetch(s,q,0)*w;n+=w;}return r/n;}
void main(){float z=lz(ivec2(gl_FragCoord.xy));vec4 c0=texture(uC,uv);vec4 k=up(uCl,uv,z),p=up(uPt,uv,z);vec3 c=c0.rgb*(1.-k.a)+k.rgb;c=c*(1.-p.a)+p.rgb;
 if(uBlur<.01||c0.a<.5){o=vec4(c,1.);return;}
 vec4 a=uIVP*vec4(uv*2.-1.,1.,1.),b=uIVP*vec4(uv*2.-1.,-1.,1.);vec3 d=a.xyz/a.w-b.xyz/b.w;vec4 fw=uIVP*vec4(0.,0.,1.,1.),fb=uIVP*vec4(0.,0.,-1.,1.);vec3 f=normalize(fw.xyz/fw.w-fb.xyz/fb.w);d*=1./dot(d,f);float dz=min(z,9000.);vec4 q=uPVP*vec4(d*dz+uDc,1.);vec2 v=(uv-(q.xy/q.w*.5+.5))*uBlur;float l=length(v*uRes),m=.035*uRes.y;if(l>m)v*=m/l;if(l<.8){o=vec4(c,1.);return;}
 float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00583)))),n=1.;for(int i=0;i<7;i++){vec2 u=uv+v*((float(i)+j)/7.-.5);vec4 s=texture(uC,u);if(s.a<.5)continue;vec4 e=texture(uCl,u),g=texture(uPt,u);vec3 x=s.rgb*(1.-e.a)+e.rgb;c+=x*(1.-g.a)+g.rgb;n+=1.;}o=vec4(c/n,1.);}`;
const FS_DOWN=`in vec2 uv;out vec4 o;uniform sampler2D uC;uniform float uFirst;void main(){vec2 e=1./vec2(textureSize(uC,0));vec3 s=vec3(0.);float n=0.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 c=texture(uC,uv+vec2(x,y)*e*1.5).rgb;float w=(x==0?2.:1.)*(y==0?2.:1.);if(uFirst>.5){c=min(c,vec3(40.));w/=1.+max(c.r,max(c.g,c.b))*.35;}s+=c*w;n+=w;}o=vec4(s/n,1.);}`;
const FS_UP=`in vec2 uv;out vec4 o;uniform sampler2D uC;uniform float uK;void main(){vec2 e=1./vec2(textureSize(uC,0));vec3 s=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)s+=texture(uC,uv+vec2(x,y)*e).rgb*(x==0?2.:1.)*(y==0?2.:1.);o=vec4(s/16.*uK,1.);}`;
const FS_RAYS=`in vec2 uv;out vec4 o;uniform sampler2D uC;uniform vec3 uSp;void main(){vec3 s=vec3(0.);vec2 d=(uSp.xy-uv)/28.*.85;vec2 u=uv+d*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00583))));float w=1.;for(int i=0;i<28;i++){vec3 c=texture(uC,u).rgb;s+=max(c-1.6,0.)*w;w*=.94;u+=d;}o=vec4(min(s/28.,vec3(4.))*uSp.z,1.);}`;
const FS_TONE=G_NOISE+`in vec2 uv;out vec4 o;uniform sampler2D uC,uB,uR;uniform vec2 uRes;uniform float uEx,uT,uFade,uWhite,uSat;uniform vec3 uTint;
vec3 film(vec3 v){const mat3 A=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);v=A*v;v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081);return sat(B*v);}
void main(){vec2 u=uv;
 vec3 c=texture(uC,u).rgb;c=mix(c,texture(uB,u).rgb,.055)+texture(uR,u).rgb*.6;c=mix(c,vec3(1.,.94,.84)*1.15/max(uEx,.01),uWhite);vec2 q=uv-.5;c*=1.-dot(q,q)*.62;
 c=film(c*uEx*uTint*1.25);c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,uSat);c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));
 c+=(h3(ivec3(gl_FragCoord.xy,int(uT*24.)&255)).x-.5)*.018;c*=uFade;o=vec4(c,dot(c,vec3(.299,.587,.114)));}`;
const FS_FXAA=`in vec2 uv;out vec4 o;uniform sampler2D uC;void main(){vec2 e=1./vec2(textureSize(uC,0));float M=texture(uC,uv).a,a=texture(uC,uv+vec2(-1,-1)*e).a,b=texture(uC,uv+vec2(1,-1)*e).a,c=texture(uC,uv+vec2(-1,1)*e).a,d=texture(uC,uv+vec2(1,1)*e).a;
 float lo=min(M,min(min(a,b),min(c,d))),hi=max(M,max(max(a,b),max(c,d)));if(hi-lo<max(.03,hi*.1)){vec3 s=texture(uC,uv).rgb,n=(texture(uC,uv+vec2(0,-1)*e).rgb+texture(uC,uv+vec2(0,1)*e).rgb+texture(uC,uv+vec2(-1,0)*e).rgb+texture(uC,uv+vec2(1,0)*e).rgb)*.25;o=vec4(sat(s+(s-n)*.22),1.);return;}
 vec2 g=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float r=max((a+b+c+d)*.03125,.0078);g=clamp(g/(min(abs(g.x),abs(g.y))+r),-8.,8.)*e;
 vec3 A=.5*(texture(uC,uv+g*(1./3.-.5)).rgb+texture(uC,uv+g*(2./3.-.5)).rgb),B=A*.5+.25*(texture(uC,uv-g*.5).rgb+texture(uC,uv+g*.5).rgb);float l=dot(B,vec3(.299,.587,.114));o=vec4(l<lo||l>hi?A:B,1.);}`;
