// 絵の具箱: 夜の街を舞台にした、テレビアニメ調の逆光。色は表示そのままの値で扱い、1を超えた分がにじむ
export const UNITS={uMap:0,uIds:1,uCloud:2,uSpr:3,uTexC:4,uTexN:5,uTexM:6,uSrc:7,uBloom:8,uFar:9,uWin:10};
const HEAD=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
layout(std140)uniform Frame{mat4 VP;mat4 iVP;vec4 cam;vec4 res;vec4 par;vec4 hero;vec4 key;vec4 right;vec4 lkA;vec4 lkB;};
layout(std140)uniform Homes{vec4 hm[26];};
#define TIME cam.w
#define BEAT res.z
#define STEP res.w
#define PROG par.x
#define GREAT par.y
#define WAVE par.z
#define PARTY par.w
const float BK=1./6800.;
const vec3 RED=vec3(1.,.17,.34),CYAN=vec3(.34,.84,1.),AMB=vec3(1.,.66,.36);
vec3 bend(vec3 p){vec2 d=p.xz-cam.xz;p.y-=dot(d,d)*BK;return p;}
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
// 赤と青が拍で入れ替わる。g: まとまりの番号
float flip(float g){return step(.5,fract(floor(STEP*.5)*.5+floor(g*2.)*.5));}
vec3 duo(float h,float g){float f=flip(g);float r=mix(.72,.24,f);return h<r*.86?RED:h<.86?CYAN:AMB;}
// 夜空の色。e: 仰角
vec3 skyc(float e){vec3 a=vec3(.30,.10,.30),b=vec3(.155,.095,.33),c=vec3(.070,.072,.30),d=vec3(.030,.040,.200),f=vec3(.012,.018,.115);
  vec3 r=mix(a,b,smoothstep(-.26,-.08,e));r=mix(r,c,smoothstep(-.10,.10,e));r=mix(r,d,smoothstep(.08,.40,e));return mix(r,f,smoothstep(.38,.95,e));}
vec3 haze(vec3 c,vec3 p,float far){vec3 v=p-cam.xyz;float d=length(v),k=1.-exp(-max(0.,d-70.)*far);vec3 s=mix(vec3(.105,.080,.300),vec3(.23,.085,.29),smoothstep(18.,-6.,p.y)*.55);return mix(c,s,k*.80);}
float edgeKey(float d,vec3 n){return 1./d*(1.+.030*dot(n,vec3(.71,1.31,.43)));}
const vec3 MOONL=vec3(-.50,.74,-.45);
// 建物の陰影: 屋根は青、壁は二つの暗さ
vec3 night(vec3 c,vec3 n){float d=dot(n,MOONL),t=smoothstep(.30,.40,d),u=smoothstep(-.10,.0,d);return c*mix(mix(vec3(.075,.050,.200),vec3(.120,.095,.330),u),vec3(.220,.290,.740),t);}
`;
const LIT=`float litR(vec4 h,vec2 p){return smoothstep(0.,16.,h.z-distance(p,h.xy));}
float front(vec4 h,vec2 p){float d=h.z-distance(p,h.xy);return exp(-abs(d-6.)/9.)*h.w;}
float wavef(vec2 p){float d=WAVE-length(p);return WAVE>0.?exp(-abs(d)/30.):0.;}
`;
export const SH={};
// ---- 街 ----
SH.toy=[HEAD+LIT+`layout(location=0)in vec3 aPos;in vec3 aNrm;in vec4 aCol;layout(location=7)in vec2 aUV;
#ifdef INST
in vec4 iA,iB;
#else
uniform mat4 uM;uniform vec4 uI;uniform vec4 uQ; // uQ: 1/倍率, 耳の曲がり
#endif
out vec3 wp,vn,vc;out vec2 uv;out vec2 org;flat out float kind;flat out vec4 inst;flat out vec2 lt;out float hy;
void main(){vec3 p=aPos,n=aNrm;uv=aUV*64.;kind=floor(aCol.a*25.5+.5);vc=aCol.rgb;
#ifdef INST
  float c=cos(iA.z),s=sin(iA.z);vec3 q=p*vec3(iA.w,iA.w*iB.x,iA.w);q=vec3(q.x*c+q.z*s,q.y,-q.x*s+q.z*c);n=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);p=q+vec3(iA.x,0.,iA.y);inst=vec4(iB.y,iB.z,iB.x,iA.w);org=iA.xy;uv.y*=iB.x;
#else
  if(kind>15.5&&kind<16.5){float y0=.16,y1=.80,k=uQ.y/(y1-y0),t=clamp(p.y-y0,0.,y1-y0),a=k*t;vec2 e=abs(k)<1e-3?vec2(0.,t):vec2(1.-cos(a),sin(a))/k;float r=min(p.y-y0,0.)+max(p.y-y1,0.);float c=cos(a),s=sin(a);p.xy=vec2(0.,y0)+e+r*vec2(s,c)+p.x*vec2(c,-s);n.xy=vec2(n.x*c+n.y*s,-n.x*s+n.y*c);}
  p=(uM*vec4(p,1.)).xyz;n=mat3(uM)*n;inst=uI;org=uM[3].xz;
#endif
  hy=p.y;int g=int(inst.y);lt=g<25?vec2(litR(hm[g],org),front(hm[g],org)):vec2(1.,0.);lt.y+=wavef(org);
  wp=bend(p);vn=n;gl_Position=VP*vec4(wp,1.);}`,
HEAD+LIT+`in vec3 wp,vn,vc;in vec2 uv;in vec2 org;flat in float kind;flat in vec4 inst;flat in vec2 lt;in float hy;out vec4 o;uniform sampler2D uWin;uniform float uFade;uniform vec4 uP;
#ifdef INST
const vec4 uQ=vec4(1.,0.,0.,0.);
#else
uniform vec4 uQ;
#endif
// 主役と同じ塗り: 藤色の陰、左の青と右の赤金の逆光
vec3 hlit(vec3 a,vec3 n,vec3 v){vec3 kl=normalize(key.xyz);float t=smoothstep(.02,.08,dot(n,kl));vec3 c=a*mix(vec3(.34,.22,.46),vec3(.70,.50,.74),t);float p=smoothstep(.18,.24,dot(n,normalize(-right.xyz*.8+vec3(0,.3,0)-v*.5))),q=smoothstep(.18,.24,dot(n,normalize(right.xyz*.8+vec3(0,.3,0)-v*.5)));vec3 b=mix(a,vec3(1.),.20);c=mix(c,b*lkA.rgb,p*.75);return mix(c,b*lkB.rgb,q*.75);}
// 箱の中のツリーの光
float plit(vec3 n){if(uP.w<=0.)return 0.;vec3 l=bend(uP.xyz)-wp;float d=length(l);n*=1.;float k=dot(n,l/d);d*=uQ.x;return uP.w*(smoothstep(-.05,.20,k)*.62+smoothstep(.45,.55,k)*.38)/(1.+d*d*2.2)*(.86+.30*BEAT);}
// 角金具の形。q: 角からの距離(m)
float smn(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float cor(vec2 q){if(q.y>q.x)q=q.yx;float h=clamp(q.x/.262,0.,1.);float a=(length(vec2(q.x-.262*h,q.y))-mix(.105,.048,h*h))*.9,b=length(q)-.168;float d=smn(a,b,.05);float n=length(q-vec2(.172,.172))-.074;d=max(d,-n);d=smn(d,length(q-vec2(.128,.128))-.030,.012);
  d=max(d,-(length(q-vec2(.232,.088))-.030));return min(d,length(q-vec2(.268,.052))-.026);}
float el(vec2 p,vec2 r){return (length(p/r)-1.)*min(r.x,r.y);}
// 窓辺のサンタ。銀色の長い髪、三角帽
float cap(vec2 p,vec2 a,vec2 b,float r0,float r1){vec2 d=b-a;float h=clamp(dot(p-a,d)/dot(d,d),0.,1.);return length(p-a-d*h)-mix(r0,r1,h);}
// 窓の絵(人とオルゴール)。p: 窓の中の位置(m)
vec3 inwin(vec2 p,vec3 c,vec3 w,float id){float k=mod(id*5.+floor(id/3.),6.);vec2 q=vec2(clamp((p.x+1.02)/2.04,.01,.99),clamp(p.y/3.10,.005,.995));vec4 t=texture(uWin,vec2((k*340.+q.x*340.)/4096.,(1536.+(1.-q.y)*512.)/2048.));return mix(c,mix(t.rgb,t.rgb*w*1.5+w*.10,.22)*1.12,t.a);}
float tri(vec2 p,float w,float h){return max(abs(p.x)/w+p.y/h-1.,-p.y);}
void main(){vec3 n=normalize(vn),v=cam.xyz-wp;float d=length(v);v/=d;if(dot(n,v)<0.)n=-n;float s=inst.x,lit=lt.x,fr=lt.y;vec3 c=vc,e=vec3(0);vec2 fw=max(fwidth(uv),vec2(1e-3));
  float hk=inst.y,gr=fract(s*5.17);vec3 gl=mix(RED,mix(vec3(.55,.46,1.),CYAN,.35),flip(gr));
  if(kind>11.5){
    if(kind<12.5){vec2 hs=vc.rg*2.,q=hs-abs(uv),q1=q;if(vc.b>.3)q1.y=hs.y-uv.y;float sd=cor(q1),aa=fwidth(sd)*.8+1e-4;
      vec3 a=vec3(.62,.050,.180)*mix(.72,1.20,smoothstep(-1.,1.,uv.y/hs.y*.75+uv.x/hs.x*.35));c=hlit(a,n,v);float gs=smoothstep(.10,.0,abs(uv.x/hs.x+uv.y/hs.y*.6-.62))*.10+smoothstep(.03,.0,abs(uv.x/hs.x+uv.y/hs.y*.6-.86))*.08;c+=gs*vec3(1.,.55,.70)*.6;
      c=mix(c,c*1.30+vec3(.14,.03,.08),smoothstep(.016,.009,min(q.x,q.y))*.8);c*=1.-.50*smoothstep(.030,.0,sd);
      vec2 g=vec2(cor(q1+vec2(.004,0.))-sd,cor(q1+vec2(0.,.004))-sd)/.004;g*=vec2(-sign(uv.x),vc.b>.3?-1.:-sign(uv.y));float bv=dot(g,vec2(-.45,.89))*smoothstep(-.026,-.010,sd);float gl2=.5+.5*sin((uv.x*.8+uv.y)*9.+dot(v,right.xyz)*5.);
      vec3 gc=mix(vec3(.74,.42,.27),vec3(.93,.62,.37),smoothstep(.40,.60,gl2));gc=mix(gc,vec3(1.18,.96,.70),smoothstep(.25,.45,bv));gc=mix(gc,vec3(.36,.15,.17),smoothstep(-.20,-.42,bv));float rv=length(q1-vec2(.064))-.015;gc=mix(gc,vec3(.34,.14,.16),smoothstep(.009,.0,abs(rv)));gc*=mix(vec3(1.),hlit(vec3(1.),n,v)*1.25,.50);
      c=mix(c,vec3(.13,.035,.10),smoothstep(.014,.004,abs(sd))*.85);c=mix(c,gc,smoothstep(aa,-aa,sd+.004));}
    else if(kind<13.5){c=hlit(vc,n,v);c+=plit(n)*vec3(.16,.62,.95)*.62;}
    else if(kind<14.5){float on=mix(.30,1.,uP.w);if(n.y>.6){c=mix(vec3(.36,.50,.78),vec3(.68,.86,.96),on);float r=length(wp.xz-uQ.zw)*uQ.x;c=mix(c,vec3(.30,.56,.82)*mix(.6,1.,on),smoothstep(.17,.14,r)*.75);e=vec3(.05,.12,.15)*on*(.5+.6*BEAT);}
      else{float t=smoothstep(-.1,.1,dot(n,normalize(key.xyz)));c=mix(vec3(.30,.46,.74),vec3(.58,.80,.95),t)*mix(.55,1.,on);if(uv.y>-.050){vec2 q=vec2((fract(uv.x*1.5)-.5)*.247,uv.y+.027);float r=length(q);c=mix(c,vec3(.20,.24,.52),.55);e+=vec3(.85,1.,1.)*(smoothstep(.013,.008,r)*1.3+smoothstep(.034,.0,r)*.5)*on*(.55+.6*step(.5,fract((floor(uv.x*1.5)+STEP)*.5+.01)));}}
      c+=plit(n)*vec3(.03,.07,.08);}
    else if(kind<15.5){float u=vc.r,f=pow(1.-max(dot(n,v),0.),1.5);float sp=step(.90,h2(floor(gl_FragCoord.xy*0.)+floor(vec2(u*41.,vc.g*97.))+floor(TIME*4.)*.31));vec3 hot=mix(vec3(.03,.40,.84),vec3(.42,.95,1.),clamp(f*.55+.45*max(n.y,0.)+.35*(vc.g-.6)*2.,0.,1.));c=mix(vec3(.03,.10,.30),hot*.60,uP.w);e=hot*uP.w*(.46+.34*f+.30*BEAT)+sp*uP.w*vec3(.5,.8,.8);if(vc.g<.5){c*=.62;e=vec3(.02,.42,.72)*uP.w*(.55+.25*BEAT);}}
    else{float x=abs(uv.x),a=fwidth(uv.x)*.8+.01,in_=smoothstep(.76+a,.76-a,x)*smoothstep(.035,.055,uv.y)*smoothstep(.955,.935,uv.y)*step(.5,vc.b);c=hlit(vec3(.96,.89,.98),n,v);vec3 k=hlit(mix(vec3(.62,.33,.66),vec3(.46,.22,.58),smoothstep(.2,.9,uv.y)),n,v);k*=mix(.80,1.,smoothstep(.76,.50,x));c=mix(c,k,in_);float ln=smoothstep(a+.02,a*.4,abs(x-.76))*step(.5,vc.b)*step(.035,uv.y)*step(uv.y,.955);c=mix(c,vec3(.20,.08,.24),ln*.75);c+=plit(n)*vec3(.12,.50,.75)*.55;}}
  else if(hk>26.5&&kind>5.5&&kind<6.5){vec3 r=reflect(-v,n);float g=dot(r,normalize(vec3(.2,1.,.1)))+.16*sin(dot(wp-uP.xyz,right.xyz)*uQ.x*7.+hy*uQ.x*9.);vec3 k=mix(vec3(.70,.39,.26),vec3(.92,.61,.37),smoothstep(-.22,-.10,g));k=mix(k,vec3(1.20,.98,.72),smoothstep(.42,.52,g));k=mix(k,vec3(.40,.18,.18),smoothstep(-.62,-.74,g));c=k*mix(.62,1.,smoothstep(.50,.62,vc.g))*mix(vec3(1.),hlit(vec3(1.),n,v)*1.25,.45);c+=plit(n)*vec3(.10,.30,.34);}
  else if(hk>26.5&&kind<4.&&kind!=1.){c=hlit(vc,n,v);if(uP.w>0.){float r=pow(1.-max(dot(n,v),0.),2.);c+=vc*uP.w*vec3(.07,.12,.15);c+=plit(n)*(vc*.5+.10)*vec3(.30,.85,1.)+uP.w*smoothstep(.35,.55,r)*vec3(.20,.70,.95)*.55;}}
  else if(kind<.5&&hk<25.5&&abs(n.y)<.5){ // 窓の建物の壁
    float t=smoothstep(.10,.18,dot(n,MOONL));c=mix(vec3(.034,.034,.150),vec3(.062,.070,.262),t);if(uv.x!=0.||uv.y!=0.){vec2 bc=vec2(uv.x/.62+.5*mod(floor(uv.y/.27),2.),uv.y/.27);float near=smoothstep(60.,14.,d);c*=1.+(h2(floor(bc))-.5)*.42*near;vec2 bf=fract(bc);c*=1.-.34*near*max(step(bf.x,.045),step(bf.y,.10));
      vec2 wi=vec2(floor((uv.x+5.85)/3.9),floor(uv.y/4.35)),wp2=vec2(uv.x-(wi.x-1.)*3.9,uv.y-wi.y*4.35-2.40);float q=length(max(abs(wp2)-vec2(1.10,1.62),0.));vec3 w=mix(RED,vec3(.20,.56,1.),flip(mod(wi.x+wi.y,2.)*.5));float rv=hero.w>0.?smoothstep(-.05,.05,hero.w-(5.-wi.y))*.9:1.;e+=w*exp(-q*1.5)*.30*lit*rv*(.75+.45*BEAT);}
    else c=c*1.55+vec3(.012,.010,.040);c+=gl*exp(-hy*.22)*lit*.30;}
  else if(kind<.5)c=night(vc,n);
  else if(kind<1.5){ // れんがの壁と、縦長の窓
    c=night(vec3(.60),n);float br=h2(vec2(floor(uv.x/.9+.5*mod(floor(uv.y/.36),2.)),floor(uv.y/.36)));c*=1.+(br-.5)*.34*smoothstep(110.,25.,d);
    vec2 cs=vec2(1.72,2.90),q=uv/cs+vec2(.5,.02),id=floor(q),f=fract(q)-.5,a=fw/cs;float h=h2(id+floor(s*911.)+floor(n.xz*1.4+.5)*7.),on=step(1.-mix(.10,.80,lit),h);
    float k=clamp((max(a.x,a.y)-.20)/.35,0.,1.);vec2 b=smoothstep(vec2(.225,.30)+a,vec2(.225,.30)-a,abs(f));float m=mix(b.x*b.y,.27,k);
    vec3 wc=duo(fract(h*17.3+s*3.),gr+fract(id.y*.0));if(lit<.5)wc=mix(vec3(.42,.60,1.),AMB,step(.6,fract(h*31.)));
    float tw=.86+.42*BEAT*lit*step(.35,fract(h*5.7+STEP*.25));vec2 cb=smoothstep(a*.8+.022,vec2(.0),abs(f*vec2(1.,1.)));float bar=(1.-k)*cb.y*step(d,170.);
    vec3 off=mix(vec3(.030,.035,.150),vec3(.11,.14,.42),smoothstep(.05,.12,fract(f.x*1.4+f.y*.6)));c=mix(c,off,m*(1.-on)*.9);
    vec3 in_=mix(wc*.62,mix(wc,vec3(1.),.42),smoothstep(.42,-.10,length(f*vec2(1.6,1.)-vec2(0,-.06))));e+=in_*m*on*mix(.72,1.12,lit)*tw*(1.-.72*bar);
    float sn=smoothstep(.36+a.y,.36-a.y,abs(f.y+.42)*1.+.30)*step(abs(f.x),.30)*(1.-k)*step(d,190.);c=mix(c,vec3(.17,.23,.62),sn*.8*(1.-m));
    e+=wc*on*(1.-m)*(1.-k)*exp(-max(0.,length(max(abs(f*cs)-vec2(.225,.30)*cs,0.)))*3.6)*.22*mix(.4,1.,lit);
    c+=gl*exp(-hy*.20)*(.05+.46*lit*(.8+.35*BEAT));}
  else if(kind<3.5){ // 屋根と雪: 青い面
    c=night(kind<2.5?vec3(.75,.80,1.):vec3(1.),n);if(kind>2.5&&(uv.y!=0.||uv.x!=0.)&&n.y<.97&&hk<25.5){float y=uv.y-(1.0+.45*sin(uv.x*1.35+s*40.)+.18*sin(uv.x*3.3));float q=smoothstep(-fw.y,fw.y,y);c=mix(night(vec3(.55,.45,.72),n),c,max(q,clamp(fw.y*.5,0.,1.)*.6));}
    c+=gl*lit*(.035+.05*max(0.,1.-n.y))*(.7+.6*BEAT);}
  else if(kind<4.5){float b=.55+.45*step(.5,fract(h1(floor(dot(vc,vec3(9.,5.,3.))*7.)+floor(uv.x*3.))+STEP*.5));c=vc*mix(.25,.9,lit);e=vc*lit*(.80+.80*BEAT*b);}
  else if(kind<5.5){ // 大きな窓。奥に開いたオルゴールと人の影
    vec2 p=uv;float wd=floor(vc.r*10.+.5),id=floor(vc.g*250.+.5);float f=flip(fract(id*.5));vec3 w=mix(vec3(1.,.12,.28),vec3(.12,.50,1.),f);
    vec3 in_=mix(w*.62,mix(w,vec3(1.,.92,.92),.46),smoothstep(1.5,.0,length(p-vec2(.25,2.0))));in_=mix(in_,w*.80,.30*smoothstep(.2,1.,sin(p.x*2.3+id)*sin(p.y*1.7+id*2.)));
    if(hero.w<=0.)in_=inwin(vec2(p.x,p.y-.05*BEAT*step(2.5,mod(id*5.+floor(id/3.),6.))),in_,w,id);
    float on=hero.w>0.?smoothstep(-.03,.03,hero.w-(5.-floor((hy/1.12-.6)/4.35)))*lit:lit;float cur=smoothstep(.72,.80,abs(p.x)/(1.02))*.55;in_*=1.-cur;float bar=max(smoothstep(.055,.035,abs(p.y-1.62)),0.);in_*=1.-.92*bar;
    vec3 dk=mix(vec3(.035,.040,.165),vec3(.10,.13,.40),smoothstep(.0,.06,fract((p.x+p.y)*.31)-.72));c=mix(dk,in_*.55,on);e=in_*on*(.42+.36*BEAT)*(hero.w>0.?.95:1.);}
  else if(kind<6.5){vec3 r=reflect(-v,n);float b=smoothstep(.02,.10,r.y)-.55*smoothstep(.34,.40,r.y)+.9*smoothstep(.72,.78,r.y);c=mix(vec3(.30,.14,.20),vec3(.92,.60,.34),clamp(b,0.,1.));c+=max(0.,b-1.)*vec3(1.,.95,.8);}
  else if(kind<7.5){ // 水色に燃える木
    bool big=hk>25.5;float f=pow(1.-max(dot(n,v),0.),1.5),H=big?118.:1.,y=big?clamp(wp.y/118.,0.,1.):clamp(vc.r,0.,1.);float up=big?max(.34,smoothstep(0.,.12,GREAT*1.15-y)):lit;float a=.5+.5*sin(TIME*1.3+hy*.35);float sp=step(.955,h2(floor(wp.xz*(big?1.1:3.))+floor(wp.y*(big?.9:3.))+floor(TIME*2.5)));
    vec3 ice=mix(vec3(.02,.09,.34),vec3(.08,.34,.78),f+.35*max(n.y,0.));vec3 hot=mix(vec3(.05,.38,.86),vec3(.40,.94,1.),clamp(f*.9+.30*max(n.y,0.)+.12*a,0.,1.));c=mix(ice,hot*.62,up);e=hot*up*(.34+.36*f+.24*BEAT)+sp*vec3(.75,1.,1.)*(.15+1.1*up);}
  else if(kind<8.5){float g=hk>26.5?uP.w:hk>25.5?GREAT:lit;c=vc*.4;e=mix(vc,vec3(.8,1.,1.),.5)*mix(.22,1.5+.6*BEAT,g);}
  else if(kind<9.5){c=vc*.4;e=vc*(.55+.7*step(.5,fract(length(wp.xz-org)*.045+wp.y*.035-STEP*.25)));}
  else if(kind<10.5){float a=fw.x/1.15,x=uv.x/1.15,i=floor(x),f=(fract(x)-.5),r=length(vec2(f*1.15,(uv.y-.27)*1.0)),m=smoothstep(.17+fw.x,.17-fw.x,r);float k=clamp((a-.35)/.5,0.,1.);m=mix(m,.10,k);vec3 bc=duo(fract(h1(i+7.)*.98),gr);float ch=.55+.8*step(.5,fract((i+STEP)*.5+.01));c=night(vec3(1.05,1.05,1.1),n);e=bc*m*mix(.05,1.0*mix(ch,.85,k),lit);}
  else { // 並木: 濃紺に、水色の粒
    vec3 g=vec3(.34,.62,.80);float a=uv.x,y=uv.y;float sn=smoothstep(-.12,.12,n.y-.30+.22*sin(a*3.1+y*2.+s*20.));c=night(mix(g,vec3(1.),sn*.8),n);
    vec2 cs=vec2(.62,.46),q=vec2(a+y*.55,y)/cs,id=floor(q),f=(fract(q)-.5)*cs;float h=h2(id+s*77.);f-=(vec2(h1(h*51.),h1(h*83.))-.5)*cs*.55;vec2 fa=fw/cs;float k=clamp((max(fa.x,fa.y)-.25)/.4,0.,1.),m=smoothstep(.085+fw.y,.085-fw.y,length(f))*step(.40,h);m=mix(m,.07,k);vec3 bc=mix(CYAN,vec3(.85,1.,1.),h);if(fract(s*3.7)>.80)bc=AMB;float ch=.55+.7*step(.5,fract(h*3.+STEP*.25));e=bc*m*mix(.03,1.05*ch,lit)*step(.8,y);if(fract(s*3.7)<.8)e+=vec3(.0,.09,.20)*lit*(.6+.4*BEAT);}
  e+=fr*(kind<3.5?c*1.6+gl*.34:gl*.4);
  c=haze(c,wp,.00092);e*=mix(1.,.55,smoothstep(200.,1100.,d));o=vec4(c+e,edgeKey(d,n));if(uFade<1.)o.rgb*=uFade;}`];
// ---- 地面 ---- 雪は青、通りは藤色と深紅に光る
SH.ground=[HEAD+`layout(location=0)in vec2 aPos;out vec3 wp;out vec2 gp;void main(){float r=aPos.x;vec2 p=cam.xz+vec2(cos(aPos.y),sin(aPos.y))*r;gp=p;wp=bend(vec3(p.x,0.,p.y));gl_Position=VP*vec4(wp,1.);}`,
HEAD+LIT+`in vec3 wp;in vec2 gp;out vec4 o;uniform sampler2D uMap,uIds;
float bl(vec2 p){return sin(p.x*.031+1.7*sin(p.y*.017))+sin(p.y*.043+1.3*sin(p.x*.023));}
void main(){vec2 u=gp/2048.+.5;vec3 m=texture(uMap,u).rgb;float R=length(gp),d=distance(cam.xyz,wp);if(R>1010.)m=vec3(0);int g=int(texture(uIds,u).r*255.+.5);vec4 h=hm[g];float lit=litR(h,gp),fr=front(h,gp)+wavef(gp);
  float b=bl(gp);vec3 sn=mix(vec3(.050,.060,.235),vec3(.075,.095,.330),smoothstep(-.05,.05,b));
  float ro=smoothstep(.40,.60,m.r);float hue=.5+.5*sin(gp.x*.0083+gp.y*.0061+2.);float q=smoothstep(.45,.62,hue);float fl=flip(q*.5);vec3 gw=mix(vec3(.40,.40,.95),RED*vec3(.95,1.,1.1),mix(q,1.-q,fl*.0));gw=mix(gw,mix(vec3(.45,.60,1.),RED,q),.35);
  vec3 rc=mix(vec3(.045,.045,.170),vec3(.200,.160,.480),lit);vec3 c=mix(sn,rc,ro);float gl=m.b;c+=gw*gl*mix(.05,.62,lit)*(.78+.34*BEAT*lit);c+=gw*ro*lit*.16;
  // 轍と人通りのすじ
  float st=smoothstep(.55,.9,sin(gp.x*.9+3.*sin(gp.y*.05))*sin(gp.y*.8+3.*sin(gp.x*.04)));c+=ro*st*lit*gw*.10*smoothstep(260.,60.,d);
  float wa=smoothstep(.40,.60,m.g)*(1.-ro);if(wa>0.){float pz=1.-smoothstep(82.,92.,R);float w1=sin(gp.x*.16+sin(gp.y*.11+TIME*.7)*1.6+TIME*.5)*sin(gp.y*.21-TIME*.35+sin(gp.x*.09)*1.3);vec3 wt=mix(vec3(.020,.030,.170),vec3(.040,.080,.330),smoothstep(-.1,.1,w1));wt+=vec3(.40,.75,1.)*smoothstep(.82,.88,w1)*.30;
    vec2 qd=normalize(cam.xz+1e-3);float al=dot(gp,qd),ac=abs(dot(gp,vec2(-qd.y,qd.x)));float refl=smoothstep(34.,0.,ac+w1*4.)*smoothstep(0.,30.,al)*pz;wt+=vec3(.10,.62,.95)*refl*(.30+.8*GREAT);wt+=gw*m.b*lit*.7;c=mix(c,wt,wa);}
  c+=fr*mix(RED,vec3(.6,.7,1.),.35)*.55;float sp=step(.9972,h2(floor(gp*1.6)+floor(TIME*2.)*.37))*smoothstep(90.,20.,d)*(1.-ro);c+=sp*vec3(.35,.45,.9);
  o=vec4(haze(c,wp,.00092),edgeKey(d,vec3(0,1,0)));}`];
// ---- 空 ----
SH.sky=[`#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,.99999,1.);}`,
HEAD+`out vec4 o;uniform sampler2D uCloud;uniform vec4 uMoon;
float wrap(float a){return mod(a+3.14159,6.28318)-3.14159;}
void main(){vec2 q=gl_FragCoord.xy/res.xy*2.-1.;vec4 a=iVP*vec4(q,1.,1.),b=iVP*vec4(q,-1.,1.);vec3 d=normalize(a.xyz/a.w-b.xyz/b.w);float e=d.y,az=atan(d.x,d.z);vec3 c=skyc(e);
  c+=vec3(.24,.03,.10)*exp(-abs(e+.12)*12.)*(.55+.45*sin(az*2.+1.));
  {float y=(e+.20)/.85;vec2 u=vec2(az/6.28318+TIME*.0004,y);if(y>0.&&y<1.){vec2 t=texture(uCloud,u).rg;float k=smoothstep(.44,.72,t.r)*smoothstep(1.,.55,y);c=mix(c,mix(vec3(.055,.050,.225),vec3(.20,.13,.38),smoothstep(.42,.66,t.g))+vec3(.16,.02,.08)*smoothstep(.2,-.12,e),k*.60);}}
  {float n=52.;vec2 p=vec2(az/6.28318*n*2.4,asin(clamp(e,-1.,1.))/1.5708*n*.62),i=floor(p),f=fract(p)-.5;float h=h2(i);if(h>.55){f=f-vec2(h1(h*91.)-.5,h1(h*57.)-.5)*.6;f.x*=max(sqrt(1.-e*e),.2);float s=.035+.05*h1(h*7.);c+=vec3(.70,.80,1.)*smoothstep(s,s*.2,length(f))*(.35+.35*sin(TIME*(1.+2.*h)+h*60.))*smoothstep(.0,.30,e);}}
  // 遠い街の灯の帯
  {float n=300.;for(int k=0;k<2;k++){vec2 p=vec2(az/6.28318*n*(k==0?1.:1.7),(e+.215)*n*(k==0?.34:.55)),i=floor(p),f=fract(p)-.5;float h=h2(i+float(k)*17.);float in_=smoothstep(-.215,-.19,e)*step(e,-.108-.045*h1(floor(p.x/7.)));c+=step(.70,h)*smoothstep(.34,.10,length(f*vec2(1.,.8)))*duo(fract(h*13.),fract(floor(p.x/9.)*.37))*in_*.55;}}
  if(PARTY>0.){float s=0.;vec3 bc=vec3(0);for(int i=0;i<6;i++){float a=float(i)*1.047+sin(TIME*.5+float(i))*.5,t=.25*sin(TIME*.8+float(i)*2.);float x=wrap(az-a)-t*(e+.2);float w=smoothstep(.045+.06*(e+.2),.0,abs(x))*smoothstep(.9,-.1,e);bc+=w*mix(RED,CYAN,flip(float(i)*.5));}c+=bc*PARTY*(.10+.20*BEAT);}
  o=vec4(c,1e-5);}`];
// 雲の形を一度だけ焼く
SH.cloud=[SH.sky[0],`#version 300 es
precision highp float;out vec4 o;uniform vec4 uR;
float h(vec3 p){p=fract(p*vec3(.1031,.103,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float den(vec2 u){float a=u.x*6.28318;vec3 p=vec3(cos(a)*3.1,u.y*7.5,sin(a)*3.1);float s=0.,w=.5;float base=n3(p*.8+7.);for(int i=0;i<5;i++){float k=n3(p);s+=w*(i>1?1.-abs(k*2.-1.):k);p=p*2.03+3.1;w*=.5;}return s*.62+base*.42-.10-.26*smoothstep(.25,.9,u.y);}
void main(){vec2 u=gl_FragCoord.xy/uR.xy;float d=den(u),e=den(u+vec2(-.007,.030));o=vec4(clamp(d,0.,1.),clamp(.5+(d-e)*3.4,0.,1.),0,1);}`];
// ---- 主役 ---- 顔は陰、左右の後ろから青と赤の逆光
const SKIN=`layout(location=0)in vec3 aPos;in vec3 aNrm;in vec4 aCol;in uvec4 aBone;in vec4 aWgt;layout(location=7)in vec2 aUV;
#ifndef NB
#define NB 24
#endif
uniform mat4 B[NB];
mat4 skin(){return B[aBone.x]*aWgt.x+B[aBone.y]*aWgt.y+B[aBone.z]*aWgt.z+B[aBone.w]*aWgt.w;}
`;
SH.star=[HEAD+SKIN+`out vec3 wp,vn;out vec4 vt;out vec2 uv;void main(){mat4 m=skin();wp=bend((m*vec4(aPos,1.)).xyz);vn=mat3(m)*aNrm;vt=vec4(mat3(m)*aCol.xyz,aCol.w);uv=aUV;gl_Position=VP*vec4(wp,1.);}`,
HEAD+`in vec3 wp,vn;in vec4 vt;in vec2 uv;out vec4 o;uniform sampler2D uTexC,uTexN,uTexM;uniform vec4 uK,uL; // uK: 種類 1鹿 2そり, 灯り, 凹凸  uL: 周りの色
void main(){vec3 v=cam.xyz-wp;float d=length(v);v/=d;vec3 N=normalize(vn),q=texture(uTexN,uv).xyz,T=normalize(vt.xyz-N*dot(N,vt.xyz)+1e-5);vec2 b=(q.xy*2.-1.)*uK.z;vec3 n=normalize(T*b.x+cross(N,T)*(vt.w<0.?-1.:1.)*b.y+N*sqrt(max(1.-dot(b,b),.04)));if(dot(N,v)<0.)n=-n;
  vec3 c=texture(uTexC,uv).rgb,m=texture(uTexM,uv).rgb;float ao=q.z,mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),sat=(mx-mn)/(mx+.01),lum=dot(c,vec3(.3,.6,.1));vec3 c0=c;
  c=clamp(mix(vec3(lum),c,1.08),0.,1.2);{float rd=smoothstep(.35,.60,sat)*step(c0.g*1.8,c0.r);c=mix(c,vec3(c.r*.86,c.g*.70,c.b*.80+c.r*.10),rd);}
  vec3 kl=normalize(key.xyz),ns=normalize(mix(N,n,.8));float t=smoothstep(-.22,.42,dot(ns,kl))*mix(.45,1.,smoothstep(.10,.62,ao));
  vec3 col=c*(uK.x<1.5?mix(vec3(.40,.28,.50),vec3(.92,.80,.88),t):mix(vec3(.55,.34,.52),vec3(1.20,.86,.98),t))*uL.rgb;
  col+=vec3(.95,.14,.30)*(c*.55+.03)*smoothstep(.15,-.85,n.y)*.34;
  // 金具: はっきりした帯
  float gold=smoothstep(.46,.60,c0.g/(c0.r+.01))*smoothstep(.36,.54,c0.r)*smoothstep(.60,.40,c0.b/(c0.r+.01))*step(1.5,uK.x);if(uK.x>1.5)gold=max(gold,smoothstep(.5,.9,m.b));
  vec3 r=reflect(-v,n);float gb=smoothstep(-.12,-.02,r.y)*.50+smoothstep(.24,.30,r.y)*.42-smoothstep(.44,.50,r.y)*.40+smoothstep(.70,.76,r.y)*.75;vec3 gc=mix(vec3(.30,.13,.20),vec3(.93,.60,.34),clamp(gb,0.,1.))+max(0.,gb-1.)*vec3(1.,.90,.70);col=mix(col,gc*mix(vec3(1.),uL.rgb,.5),gold*.9);
  // 逆光。左は青、右は赤と金
  vec3 A=normalize(-right.xyz*.86+vec3(0,.30,0)-v*.50),Bv=normalize(right.xyz*.88+vec3(0,.34,0)-v*.42);float occ=smoothstep(.15,.45,ao),la=smoothstep(.40,.47,dot(ns,A))*occ,lb=smoothstep(.34,.41,dot(ns,Bv))*occ;vec3 pale=mix(c,vec3(1.),.20);
  col=mix(col,pale*lkA.rgb,la*lkA.a);col=mix(col,pale*lkB.rgb,lb*lkB.a);
  if(uK.x>1.5){float l=smoothstep(.86,.90,dot(n,normalize(kl+v)));col+=l*.10*(1.-gold);}
  float em=max(m.r-.10,0.)*uK.y;col=mix(col,vec3(1.,.72,.38),min(1.,em*1.6));col+=em*vec3(1.,.60,.24)*(1.+.5*BEAT);
  o=vec4(col,1./d);}`];
// ---- 塗り絵 ---- 影まで描き込んだ一枚の絵を貼り、夜の光だけを重ねる
// uK.x: 0体 1頭 2箱 3踊り子 4耳 5ツリー  札 fl: x肌 y瞳 z髪 w毛皮  uP: ツリーの灯り(位置, 強さ)  uQ.x: 1/倍率
SH.paint=[HEAD+SKIN+`out vec3 wp,vn,sn;out vec4 fl;out vec2 uv;out float hy;uniform vec4 uFc;void main(){mat4 m=skin();sn=mat3(m)*normalize((aPos-uFc.xyz)*vec3(1.,.72,1.));hy=aPos.y;wp=bend((m*vec4(aPos,1.)).xyz);vn=mat3(m)*aNrm;fl=aCol;uv=aUV;gl_Position=VP*vec4(wp,1.);}`,
HEAD+`in vec3 wp,vn,sn;in vec4 fl;in vec2 uv;in float hy;out vec4 o;uniform sampler2D uTexC;uniform vec4 uK,uL,uP,uQ;
void main(){vec3 v=cam.xyz-wp;float d=length(v);v/=d;vec3 N=normalize(vn);if(!gl_FrontFacing)N=-N;vec3 c=texture(uTexC,uv).rgb;
  float skin=smoothstep(.35,.65,fl.x),hair=smoothstep(.35,.65,fl.z)*(1.-skin),fur=smoothstep(.35,.65,fl.w),mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),sat=(mx-mn)/(mx+.01),lum=dot(c,vec3(.3,.6,.1));
  float gold=smoothstep(.50,.60,c.g/(c.r+.01))*smoothstep(.40,.62,c.r)*smoothstep(.62,.46,c.b/(c.r+.01))*(1.-skin)*(1.-hair)*step(uK.x,4.5);
  c=mix(vec3(lum),c,1.12);vec3 ns=normalize(mix(N,normalize(sn),max(skin*.94,hair*.80)+1e-4)),kl=normalize(key.xyz);
  float t=uK.x<.5?smoothstep(-.50,.50,dot(ns,kl)):smoothstep(-.16,.26,dot(ns,kl));t=mix(t,1.,skin*.80);
  vec3 col=c*(1.+skin*vec3(.04,.02,-.05)+hair*vec3(.0,.02,.02))*mix(uK.x<1.5?vec3(.66,.56,.78):uK.x<2.5?vec3(.40,.24,.52):vec3(.56,.44,.68),uK.x<1.5?vec3(.95,.90,.96):uK.x<2.5?vec3(1.,.74,.86):vec3(.88,.80,.92),t)*mix(uL.rgb,vec3(1.),skin*.6);
  col+=vec3(.95,.14,.30)*(c*.6+.02)*smoothstep(.10,-.85,N.y)*.24*(1.-skin);
  if(gold>.0){vec3 r=reflect(-v,N);float g=dot(r,normalize(vec3(.2,1.,.1)));col+=gold*(vec3(.34,.24,.12)*smoothstep(.40,.52,g)-c*.22*smoothstep(-.50,-.66,g));}
  // ツリーの灯り
  if(uP.w>0.){vec3 l=bend(uP.xyz)-wp;float q=length(l),k=dot(N,l/q);q*=uQ.x;float p=uP.w*(smoothstep(-.10,.20,k)*.6+smoothstep(.42,.56,k)*.4)/(1.+q*q*1.9)*(.86+.30*BEAT);if(uK.x>4.5)p=0.;col+=(c*.8+.08)*p*(uK.x>3.5?vec3(.18,.62,.88):vec3(.25,.80,1.05))*(uK.x<2.5?.55:.85);}
  if(uK.x>4.5){float r=pow(1.-max(dot(N,v),0.),1.6),g=uP.w;vec3 h=mix(vec3(.01,.16,.62),vec3(.30,.86,1.),smoothstep(.10,.80,lum+.16*N.y));col=mix(col*.8,h*(.52+.50*lum)+r*vec3(.06,.26,.40),g)*mix(1.,.86+.28*BEAT,g);}
  // 逆光は縁だけに。左は青、右は赤と金
  vec3 nr=normalize(mix(N,normalize(sn),hair*.82+1e-4));float hk=max(skin,hair),ed=1.-max(dot(nr,v),0.),rim=smoothstep(uK.x>1.5&&uK.x<2.5?.0:mix(.30,.46,hk),uK.x>1.5&&uK.x<2.5?.02:mix(.42,.60,hk),ed);vec3 A=normalize(-right.xyz*.86+vec3(0,.30,0)-v*.50),Bv=normalize(right.xyz*.88+vec3(0,.34,0)-v*.42);
  float sf=uK.x<.5?.30:.10*fur,la=smoothstep(.38,.46+sf,dot(nr,A))*rim,lb=smoothstep(.32,.40+sf,dot(nr,Bv))*rim;bool bx=uK.x>1.5&&uK.x<2.5;vec3 pale=mix(c,vec3(1.),bx?.04:.18);if(uK.x<4.5){vec3 a=bx?mix(vec3(.8),lkA.rgb,.45):lkA.rgb;float q=bx?.6:(uK.x>3.5?.7:uK.x<.5?.34:.55)*(1.-.62*fur)*(1.-.55*skin)*(1.-.45*hair);col=mix(col,pale*a,la*lkA.a*q);col=mix(col,pale*lkB.rgb,lb*lkB.a*q);}
  col+=c*smoothstep(.35,.65,fl.y)*(uK.x<1.5?vec3(.22,.05,.08):vec3(.20,.05,.08));
  o=vec4(col,1./d);}`];
SH.ink=[HEAD+SKIN+`out vec2 uv;out float ds;uniform float uW;void main(){mat4 m=skin();vec3 p=bend((m*vec4(aPos,1.)).xyz),n=normalize(mat3(m)*aNrm);float d=distance(cam.xyz,p);ds=d;p+=n*uW*(.35+d*.105)*(1.-.85*max(max(aCol.z,aCol.x),0.)*float(NB>40));p+=(p-cam.xyz)/d*min(.022,d*.012);uv=aUV;vec4 q=VP*vec4(p,1.);q.z+=.0004*q.w;gl_Position=q;}`,
HEAD+`in vec2 uv;in float ds;out vec4 o;uniform sampler2D uTexC;void main(){vec3 c=texture(uTexC,uv).rgb;o=vec4(mix(c*c*vec3(.22,.10,.24),vec3(.075,.030,.130),.6),1./ds);}`];
// ---- 粒と灯り ---- iB.w: 形の番号 + 回転
SH.part=[HEAD+`layout(location=0)in vec2 aPos;in vec4 iA,iB;out vec2 uv;flat out vec4 c;flat out float k;void main(){vec3 p=bend(iA.xyz);float s=abs(iA.w),r=fract(iB.w)*6.28318;k=floor(iB.w);if(k==3.)r=0.;vec4 q=VP*vec4(p,1.);vec2 a=mat2(cos(r),-sin(r),sin(r),cos(r))*aPos;float mn=iA.w<0.?0.:q.w*2.2/res.y;s=max(s,mn);
  vec3 rt=right.xyz,fw=normalize(p-cam.xyz),up=normalize(cross(rt,fw));p+=(rt*a.x+up*a.y)*s;gl_Position=VP*vec4(p,1.);c=vec4(iB.rgb,1.);uv=(aPos*.5+.5+vec2(mod(k,4.),floor(k/4.)))/vec2(4.,2.);}`,
HEAD+`in vec2 uv;flat in vec4 c;flat in float k;out vec4 o;uniform sampler2D uSpr;void main(){vec4 t=texture(uSpr,uv);o=vec4(c.rgb*t.r,0.);}`];
// 街灯
SH.lamp=[HEAD+LIT+`layout(location=0)in vec2 aPos;in vec4 iA;out vec2 uv;flat out vec3 c;void main(){vec4 h=hm[int(iA.z)];float l=litR(h,iA.xy);vec3 p=bend(vec3(iA.x,4.6,iA.y));vec4 q=VP*vec4(p,1.);float s=max(.95,q.w*3.4/res.y);s*=mix(.7,1.,l);float d=q.w;
  vec3 a=iA.w<.5?mix(AMB,vec3(1.,.90,.80),.4):iA.w<1.5?mix(AMB,RED,step(.5,h1(iA.x))):iA.w<2.5?mix(RED,AMB,step(.5,h1(iA.y))):CYAN;float b=.72+.5*BEAT*step(.5,fract(h1(iA.x+iA.y)+STEP*.5));c=a*mix(.10,b,l)*min(1.,2.4*1.15/s+.25)+a*wavef(iA.xy)*.8;c*=smoothstep(1500.,500.,d);
  vec3 rt=right.xyz,fw=normalize(p-cam.xyz),up=normalize(cross(rt,fw));p+=(rt*aPos.x+up*aPos.y)*s*1.7;gl_Position=VP*vec4(p,1.);if(q.w<1.)gl_Position=vec4(2.,2.,2.,1.);uv=aPos;}`,
HEAD+`in vec2 uv;flat in vec3 c;out vec4 o;void main(){float r=length(uv);float k=smoothstep(.40,.22,r)*1.2+max(0.,1.-r)*max(0.,1.-r)*.40;o=vec4(c*k,0.);}`];
// ---- 光の尾 ---- 金と深紅の細いすじ
SH.trail=[HEAD+`layout(location=0)in vec4 aPos;out vec2 uv;void main(){uv=vec2(aPos.w,fract(float(gl_VertexID)*.5)*2.);gl_Position=VP*vec4(bend(aPos.xyz),1.);}`,
HEAD+`in vec2 uv;out vec4 o;void main(){float x=clamp(uv.y,0.,1.),a=uv.x,l=a*a*smoothstep(1.,.965,a);float r=smoothstep(.060,.0,abs(x-.13))+smoothstep(.060,.0,abs(x-.87)),g=0.;for(int i=0;i<5;i++){float f=float(i);g+=smoothstep(.022,.0,abs(x-(.28+.11*f+.05*sin(a*9.+f*2.+TIME*2.))))*step(.35,fract(a*(5.+f)+TIME*(1.2+.3*f)+f*.37));}vec3 c=vec3(1.,.62,.32)*r*1.1+mix(vec3(1.,.22,.36),vec3(1.,.70,.46),a)*g*.55+vec3(.8,.12,.26)*.10*smoothstep(0.,.2,x)*smoothstep(1.,.8,x);o=vec4(c*l,0.);}`];
// ---- 雪 ---- 手前はぼけた玉になる
SH.snow=[HEAD+`layout(location=0)in vec2 aPos;uniform vec4 uV;out vec2 uv;flat out vec2 a;void main(){float i=float(gl_InstanceID);vec3 h=vec3(h1(i+1.),h1(i+57.),h1(i+131.));vec3 S=vec3(46.,30.,46.);vec3 q=h*S+vec3(sin(TIME*.7+i)*.8,-TIME*(1.5+1.4*h.x),cos(TIME*.6+i*1.3)*.8);q=mod(q-cam.xyz,S)-S*.5+cam.xyz;vec3 d=q-cam.xyz;float l=length(d);float near=smoothstep(7.,2.2,l);float s=mix(.030+.034*h.y,.085+.05*h.y,near);vec4 c=VP*vec4(q,1.);s=max(s,c.w*1.5/res.y);vec3 rt=right.xyz,fw=d/l,up=normalize(cross(rt,fw));vec3 st=uV.xyz*.0022;q+=(rt*aPos.x+up*aPos.y)*s+st*aPos.y;gl_Position=VP*vec4(q,1.);uv=aPos;a=vec2(smoothstep(1.1,2.4,l)*smoothstep(23.,14.,l)*mix(.66,.24,near),near);}`,
HEAD+`in vec2 uv;flat in vec2 a;out vec4 o;void main(){float r=length(uv),k=mix(smoothstep(1.,.35,r),smoothstep(1.,.86,r),a.y)*a.x;o=vec4(mix(vec3(.72,.76,1.),vec3(.85,.70,.92),a.y)*k,k*.6);}`];
// ---- 仕上げ ----
const FS=SH.sky[0];
SH.down0=[FS,HEAD+`uniform sampler2D uSrc;out vec4 o;void main(){vec2 p=1./vec2(textureSize(uSrc,0)),u=gl_FragCoord.xy*2.*p;vec3 s=vec3(0);float w=0.;for(int y=0;y<2;y++)for(int x=0;x<2;x++){vec3 c=min(texture(uSrc,u+(vec2(x,y)*2.-1.)*p).rgb,vec3(6.));float k=1./(1.+max(c.r,max(c.g,c.b)));s+=c*k;w+=k;}s/=w;o=vec4(s,texture(uSrc,u).a);}`];
SH.pick=[FS,HEAD+`uniform sampler2D uSrc;out vec4 o;void main(){vec2 u=gl_FragCoord.xy/vec2(textureSize(uSrc,0));vec3 c=texture(uSrc,u).rgb;float m=max(c.r,max(c.g,c.b));o=vec4(c*smoothstep(.70,1.35,m),1.);}`];
SH.down=[FS,HEAD+`uniform sampler2D uSrc;out vec4 o;void main(){vec2 p=1./vec2(textureSize(uSrc,0)),u=gl_FragCoord.xy*2.*p;
#define S(x,y) texture(uSrc,u+vec2(x,y)*p).rgb
  o=vec4(S(0,0)*.125+(S(-2,-2)+S(2,-2)+S(-2,2)+S(2,2))*.03125+(S(0,-2)+S(0,2)+S(-2,0)+S(2,0))*.0625+(S(-1,-1)+S(1,-1)+S(-1,1)+S(1,1))*.125,1.);}`];
SH.up=[FS,HEAD+`uniform sampler2D uSrc,uBloom;uniform vec4 uR;out vec4 o;void main(){vec2 u=gl_FragCoord.xy/uR.xy,p=1./vec2(textureSize(uSrc,0));vec3 s=vec3(0);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)s+=texture(uSrc,u+vec2(x,y)*p).rgb*float((2-abs(x))*(2-abs(y)));o=vec4((texture(uBloom,u).rgb+s/16.*uR.z)*(uR.w>0.?uR.w:1.),1.);}`];
// 丸いぼけ。半分の解像度で集め、手前のぼけは前へにじませる  uD: ピントの距離, 強さ, 最大半径(px), 奥のぼけ始め
SH.blur=[FS,HEAD+`uniform sampler2D uSrc,uBloom;uniform vec4 uD;out vec4 o;
float coc(float k){float d=1./max(k,1e-5);float q=(d-uD.x)/d;return clamp(q>0.?max(0.,q-uD.w)*uD.y:q*uD.y*1.2,-1.,1.)*uD.z;}
void main(){vec2 p=1./vec2(textureSize(uSrc,0)),u=gl_FragCoord.xy*p;vec4 s0=texture(uSrc,u);float c0=coc(s0.a),ac=max(c0,0.);vec3 bg=s0.rgb;float bw=1.;vec3 fg=vec3(0);float fw=1e-4,n=0.;
  float ig=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),far_=smoothstep(3.,9.,uD.z);int M=uD.z<5.?20:60;for(int i=0;i<60;i++){if(i>=M)break;float r=sqrt((float(i)+.5)/float(M))*uD.z,a=float(i)*2.3999632+ig*1.1;vec2 q=u+vec2(cos(a),sin(a))*r*p;vec4 s=texture(uSrc,q);s.rgb=mix(s.rgb,texture(uBloom,q).rgb,far_*.85);float c=coc(s.a);float hi=1.+3.5*smoothstep(.50,1.2,max(s.r,max(s.g,s.b)));
    float w=smoothstep(r-1.5,r+1.5,min(max(c,0.),ac+.01))*hi;bg+=s.rgb*w;bw+=w;float g=smoothstep(r-1.5,r+1.5,-c);fg+=s.rgb*g*hi;fw+=g*hi;n+=g;}
  float fa=clamp(n/float(M)*2.6,0.,1.);fa=max(fa,smoothstep(.5,2.,-c0));fg=fw>.01?fg/fw:s0.rgb;vec3 r=mix(bg/bw,fg,fa);o=vec4(r,max(smoothstep(.4,1.6,ac),fa));}`];
SH.final=[FS,HEAD+`uniform sampler2D uSrc,uBloom,uFar;uniform vec4 uG,uD,uC;out vec4 o; // uG: 暗転, 加速, 解像度比, 白飛び  uD.y: ぼけの有無  uC: 色かぶり
void main(){vec2 u=gl_FragCoord.xy/res.xy,p=uG.z/vec2(textureSize(uSrc,0));vec4 s=texture(uSrc,u);vec3 c=s.rgb;float k=s.a;
  float a=texture(uSrc,u+vec2(p.x,0)).a,b=texture(uSrc,u-vec2(p.x,0)).a,e=texture(uSrc,u+vec2(0,p.y)).a,f=texture(uSrc,u-vec2(0,p.y)).a;float lap=max(abs(a+b-2.*k),abs(e+f-2.*k))/max(k,max(max(a,b),max(e,f)));float ds=1./max(k,1e-5),ed=smoothstep(.020,.070,lap)*smoothstep(420.,70.,ds)*step(1.5e-4,max(k,max(a,b)));
  float L=max(c.r,max(c.g,c.b));c=mix(c,c*vec3(.30,.22,.42),ed*.55*smoothstep(1.2,.6,L));
  if(uD.y>0.){vec4 q=texture(uFar,u);c=mix(c,q.rgb,q.a);}
  vec3 bl=texture(uBloom,u).rgb;c+=bl*vec3(.62,.50,.60);c=1.-(1.-min(c,1.))*(1.-min(bl*vec3(.20,.13,.20),1.))+max(c-1.,0.);
  if(uG.y>.01){vec2 q=(u-vec2(.5,.52))*vec2(res.x/res.y,1.);float an=atan(q.y,q.x)*22.,i=floor(an),h=h1(i+floor(TIME*14.)*7.),r=length(q);float w=smoothstep(.5,.1,abs(fract(an)-.5)/(.04+h*.25))*step(.66,h)*smoothstep(.30+.18*h1(i),.72,r);c+=vec3(.55,.60,1.)*w*uG.y*.34;}
  c*=uC.rgb;vec2 q=u-.5;c+=vec3(.10,.012,.05)*smoothstep(.75,.0,length((u-vec2(.9,.0))*vec2(1.,.7)))+vec3(.0,.012,.06)*smoothstep(.8,.0,length(u-vec2(.0,1.)));c*=1.-dot(q,q)*.72;
  // 暗部は紺へ、明部は少し暖かく
  float y=dot(c,vec3(.3,.59,.11));c=mix(c,c*vec3(.90,.92,1.16)+vec3(.004,.006,.030),smoothstep(.35,.0,y));vec3 x=max(c-.80,0.);c=min(c,.80)+x/(1.+x*2.2)*.70;c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.10);
  c=c*(1.-uG.w)+uG.w*vec3(.96,.95,1.);c*=uG.x;c+=(h2(gl_FragCoord.xy+fract(TIME)*61.)-.5)*.022*(1.-uG.w);o=vec4(c,1.);}`];
