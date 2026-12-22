'use strict';
const R={ready:false,fr:0,rings:[[0,0,0,0],[0,0,0,0],[0,0,0,0]]};
const NEAR=.6,FAR=26000;
/* the five heavens. sea: base height, relief, – ; ct: tint of the cloud itself */
const SKY=[
 {name:'暁',kana:'あかつき',sun:[.60,.105,.79],cl:[.455,1500,0,.9],turb:[4.2e-6,1,1],seed:5200,ex:.40,tint:[1.03,1,1.0],sea:[-62,1.0],ct:[1,1,1],haze:7600,sunK:1.15},
 {name:'白昼',kana:'はくちゅう',sun:[.62,.66,-.42],cl:[.475,1700,0,.55],turb:[1.4e-6,1,1],seed:900,ex:.150,tint:[1,1,1],sea:[-70,1.12],ct:[1.16,1.16,1.16],haze:11500,sunK:1},
 {name:'落日',kana:'らくじつ',sun:[-.42,.062,-.905],cl:[.445,1500,0,1.1],turb:[6.2e-6,1,1],seed:15400,ex:.62,tint:[1.05,.97,1.0],sea:[-66,1.15],ct:[1,1,1],haze:8200,sunK:1.25},
 {name:'雷雲',kana:'らいうん',sun:[-.45,.62,.30],cl:[.375,2300,0,.6],turb:[2.6e-6,1,1],seed:300,ex:.28,tint:[.93,.98,1.06],sea:[-112,1.28],ct:[.62,.68,.80],haze:6200,sunK:.16,storm:1},
 {name:'星夜',kana:'せいや',sun:[-.33,.40,.86],cl:[.52,1300,0,.18],turb:[1.0e-6,1,1],seed:2600,ex:.070,tint:[.72,.87,1.26],sea:[-70,1.05],ct:[1,1,1],haze:9800,sunK:.8,night:1}];
const mk3D=()=>{const n=64,d=new Uint8Array(n*n*n*4),r=rng(11),cells=c=>{const a=new Float32Array(c*c*c*3);for(let i=0;i<a.length;i++)a[i]=r();return{c,a}};
  const wor=(g,x,y,z)=>{const c=g.c,X=x*c,Y=y*c,Z=z*c,ix=floor(X),iy=floor(Y),iz=floor(Z);let m=9;for(let k=-1;k<2;k++){const kz=((iz+k+c)%c)*c*c;for(let j=-1;j<2;j++){const jy=((iy+j+c)%c)*c;for(let i=-1;i<2;i++){const q=(kz+jy+(ix+i+c)%c)*3,a=ix+i+g.a[q]-X,b=iy+j+g.a[q+1]-Y,e=iz+k+g.a[q+2]-Z,s=a*a+b*b+e*e;if(s<m)m=s}}}return 1-min(1,sqrt(m)*1.05)};
  const val=(g,x,y,z)=>{const c=g.c,X=x*c,Y=y*c,Z=z*c,ix=floor(X),iy=floor(Y),iz=floor(Z),f=t=>t*t*(3-2*t),u=f(X-ix),v=f(Y-iy),w=f(Z-iz),A=(i,j,k)=>g.a[(((iz+k)%c)*c*c+((iy+j)%c)*c+(ix+i)%c)*3];return lerp(lerp(lerp(A(0,0,0),A(1,0,0),u),lerp(A(0,1,0),A(1,1,0),u),v),lerp(lerp(A(0,0,1),A(1,0,1),u),lerp(A(0,1,1),A(1,1,1),u),v),w)};
  const w1=cells(4),w2=cells(8),w3=cells(16),v1=cells(4),v2=cells(8),v3=cells(16),v4=cells(32);let o=0;
  for(let z=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++){const a=(x+.5)/n,b=(y+.5)/n,c=(z+.5)/n,A=wor(w1,a,b,c),B=wor(w2,a,b,c),D=wor(w3,a,b,c),wf=A*.6+B*.28+D*.12,V=val(v1,a,b,c)*.5+val(v2,a,b,c)*.27+val(v3,a,b,c)*.15+val(v4,a,b,c)*.08;d[o++]=clamp((V*.55+wf*.62-.10)*255,0,255);d[o++]=clamp((A*.3+B*.4+D*.3)*300,0,255);d[o++]=V*255;d[o++]=255}
  const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_3D,t);gl.texImage3D(gl.TEXTURE_3D,0,gl.RGBA8,n,n,n,0,gl.RGBA,gl.UNSIGNED_BYTE,d);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])gl.texParameteri(gl.TEXTURE_3D,k,gl.REPEAT);gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);return{t,target:gl.TEXTURE_3D}};
const TRN=256,TRS=1536;
R.init=function*(){
  const once=(fs,t)=>{const p=Prog(FULL,fs),f=Fbo([t]);f.bind();p.use();tri();f.free();t.mip()};gl.disable(gl.DEPTH_TEST);
  R.nz=Tex(512,512,{wrap:'repeat',mips:true});once(FS_NOISE,R.nz);R.bl=Tex(512,512,{wrap:'repeat',mips:true});once(FS_BILL,R.bl);yield;
  R.n3=mk3D();yield;W.build();yield;
  R.P={land:W.prog=Prog(VS_LAND,FS_LAND),hsh:Prog(FULL,FS_HSH),sky:Prog(FULL,FS_SKY),dome:Prog(VS_DOME,FS_DOME),sea:Prog(FULL,FS_SEAC.replace('STEPS',CFG.steps||64)),taa:Prog(FULL,FS_CTAA),comp:Prog(FULL,FS_COMP),down:Prog(FULL,FS_DOWN),up:Prog(FULL,FS_UP),rays:Prog(FULL,FS_RAYS),tone:Prog(FULL,FS_TONE),fxaa:Prog(FULL,FS_FXAA)};yield;
  R.tr=Tex(TRN,TRN,{fmt:'rgba8',wrap:'repeat',data:new Uint8Array(TRN*TRN*4)});R.dsT=Tex(1024,1024,{fmt:'depth',filter:'nearest'});R.dsF=Fbo([],R.dsT);
  const w=CFG.sky||2048;R.sk=[0,1].map(()=>{const t=Tex(w,w/4,{wrap:'u',mips:true});return{t,f:Fbo([t]),key:-1}});R.hs=[0,1].map(()=>{const t=Tex(HN,HN,{wrap:'repeat'});return{t,f:Fbo([t])}});R.cur=0;R.mix=0};
/* paint one heaven into the spare slot, a tile at a time */
R.paint=function*(i,slot){const p=SKY[i],s=norm(p.sun),K=R.sk[slot],w=K.t.w,h=K.t.h,nx=16,ny=4;p.s=s;p.sunC=sunCol(s,p.turb).map(v=>v*p.sunK);
  R.hs[slot].f.bind();gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);R.P.hsh.use().f('uSun',s).t('uHt',W.tex);tri();yield 0;
  for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){K.f.bind();gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.viewport(x*w/nx,y*h/ny,w/nx,h/ny);R.P.sky.use().f('uSun',s).f('uCl',p.cl).f('uTurb',p.turb).f('uSeed',p.seed).f('uTileA',x/nx,y/ny).f('uTileB',(x+1)/nx,(y+1)/ny).t('uN3',R.n3);tri();gl.flush();yield(y*nx+x+1)/(nx*ny)}
  K.t.mip();const t=Tex(1,1,{fmt:'rgba8'}),f=Fbo([t]),q=R.ambP||(R.ambP=Prog(FULL,G_ENV+'in vec2 uv;out vec4 o;void main(){vec3 s=vec3(0.);float n=0.;for(int i=0;i<24;i++)for(int j=0;j<8;j++){float a=(float(i)+.5)/24.*6.2832,y=sqrt((float(j)+.5)/8.),r=sqrt(1.-y*y);s+=min(env(vec3(r*cos(a),y,r*sin(a)),4.),vec3(12.));n+=1.;}o=vec4(sqrt(s/n/16.),1.);}'));
  gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);f.bind();q.use().t('uSky',K.t).t('uSky2',K.t).f('uSkyM',0);tri();const b=new Uint8Array(4);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,b);p.amb=[0,1,2].map(i=>pow(b[i]/255,2)*16);f.free();t.free();K.key=i};
const sunCol=(d,t)=>{const od=[0,0,0],Re=6371e3,b=Re*d[1],T=-b+sqrt(b*b+2*Re*6e4+36e8);let pv=0;for(let i=1;i<=24;i++){const x=T*pow(i/24,2),m=(x+pv)/2,h=m*d[1]+m*m*(1-d[1]*d[1])/(2*Re);od[0]+=exp(-h/8000)*(x-pv);od[1]+=exp(-h/1300)*(x-pv);od[2]+=max(0,1-abs(h-25000)/15000)*(x-pv);pv=x}
  return[5.8e-6,13.5e-6,33.1e-6].map((r,i)=>20*exp(-(r*od[0]+t[0]*1.1*od[1]+[.65e-6,1.88e-6,.085e-6][i]*od[2])))};
R.size=function(W_,H_,scale){const w=max(2,round(W_*scale)),h=max(2,round(H_*scale));if(R.w===w&&R.h===h)return;R.w=w;R.h=h;cv.width=w;cv.height=h;for(const o of R.pool||[])o.free();const L=R.pool=[],T=(a,b,o)=>{const t=Tex(max(1,a),max(1,b),o);L.push(t);return t},B=(c,d)=>{const f=Fbo(c,d);L.push(f);return f};
  R.cT=T(w,h);R.dT=T(w,h,{fmt:'depth',filter:'nearest'});R.main=B([R.cT],R.dT);const q=CFG.cdiv||3,cw=ceil(w/q),ch=ceil(h/q);R.kT=T(cw,ch,{filter:'nearest'});R.kD=T(cw,ch,{filter:'nearest'});R.kF=B([R.kT,R.kD]);R.hT=[0,1].map(()=>T(cw,ch));R.hF=R.hT.map(t=>B([t]));R.hist=0;
  R.pT=T(w>>1,h>>1);R.part=B([R.pT]);R.mT=T(w,h);R.mixF=B([R.mT]);R.lT=T(w,h,{fmt:'rgba8'});R.ldr=B([R.lT]);R.bm=[];let a=w>>1,b=h>>1;for(let i=0;i<6&&a>3&&b>3;i++){R.bm.push(B([T(a,b)]));a>>=1;b>>=1}R.rT=T(max(1,w>>2),max(1,h>>2));R.rayF=B([R.rT]);R.pVP=null};
const ceil=Math.ceil;
const m3=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
R.frame=function(st){const{P}=R,cam=st.cam,t=st.t,m=R.mix,A=SKY[R.sk[R.cur].key],Bq=SKY[R.sk[1-R.cur].key>=0?R.sk[1-R.cur].key:R.sk[R.cur].key];R.fr++;
  const g=(f)=>{const a=f(A),b=f(Bq);return Array.isArray(a)?m3(a,b,m):lerp(a||0,b||0,m)};
  const sun=norm(g(p=>p.s)),E={sun,sunC:g(p=>p.sunC),amb:g(p=>p.amb||A.amb),sea:g(p=>p.sea),ct:g(p=>p.ct),haze:g(p=>p.haze),ex:exp(g(p=>Math.log(p.ex))),tint:g(p=>p.tint),night:g(p=>p.night||0),storm:g(p=>p.storm||0)};E.lum=.26/E.ex;R.E=E;
  const asp=R.w/R.h,V=M4.look([0,0,0],sub(cam.t,cam.p),cam.u||[0,1,0]),Pj=M4.persp(cam.f,asp,NEAR,FAR),VP=M4.mul(Pj,V),IVP=inv4(VP);const rt=[V[0],V[4],V[8]],up=[V[1],V[5],V[9]];
  const cut=st.cut||!R.pVP,pVP=cut?VP:R.pVP,dc=cut?[0,0,0]:sub(cam.p,R.pCam);R.pVP=VP;R.pCam=cam.p.slice();
  const slot=m>.5?1-R.cur:R.cur,fl=st.flash||[0,0,0,0];
  const envU=q=>q.t('uSky',R.sk[R.cur].t).t('uSky2',R.sk[1-R.cur].t).f('uSkyM',m).f('uSun',sun).f('uSunC',E.sunC).f('uAmb',E.amb);
  let dsM=M4.ortho(1,1,0,1);const shU=q=>q.t('uShH',R.hs[slot].t).t('uDs',R.dsT).m('uDsM',dsM).f('uFl',fl[0],fl[1],fl[2]).f('uFlC',.75*fl[3]*2.2,.86*fl[3]*2.2,1.0*fl[3]*2.2);
  gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);
  if(st.solid){const c=sub(st.solid.center,cam.p),e=add(c,sun,420);dsM=M4.mul(M4.ortho(92,92,10,900),M4.look(e,c,abs(sun[1])>.95?[1,0,0]:[0,1,0]));R.dsF.bind();gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT);st.solid.draw(dsM,cam.p,null)}
  R.main.bind();gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LEQUAL);gl.clearBufferfv(gl.DEPTH,0,[1]);
  if(st.solid)st.solid.draw(VP,cam.p,q=>shU(envU(q)));
  if(st.props)st.props(VP,cam.p,q=>shU(envU(q)),E);
  W.draw(VP,cam.p,q=>shU(envU(q)).t('uHt',W.tex).t('uNz',R.nz).f('uHaze',E.haze).f('uSnow',520).f('uBnc',lerp(1,.35,E.storm)));
  envU(P.dome.use()).m('uIVP',IVP).t('uNz',R.nz).f('uStar',E.night*3.6).f('uAur',E.night*7.5).f('uMoon',E.night).f('uDisc',(1-E.night)*(1-E.storm)*.9).f('uT',t);tri();
  gl.disable(gl.DEPTH_TEST);
  /* cloud sea */
  R.kF.bind();const S=shU(envU(P.sea.use()));gl.uniform4fv(S.loc('uRing'),new Float32Array(R.rings.flat()));
  S.m('uIVP',IVP).f('uCam',cam.p).t('uDp',R.dT).f('uNF',NEAR,FAR).t('uN3',R.n3).t('uBl',R.bl).t('uTr',R.tr).f('uSea',E.sea[0],E.sea[1],0,t).f('uFr',R.fr%32).f('uHaze',E.haze).f('uCt',E.ct);
  if(!st.trC)S.f('uTrB',1e7,1e7,TRS,0);else S.f('uTrB',st.trC[0],st.trC[1],TRS,0);tri();
  const h=R.hist;R.hF[1-h].bind();P.taa.use().t('uC',R.kT).t('uD',R.kD).t('uH',R.hT[h]).m('uIVP',IVP).m('uPVP',pVP).f('uDc',dc).f('uMix',cut?0:.86);tri();R.hist=1-h;
  R.part.bind();gl.clearBufferfv(gl.COLOR,0,[0,0,0,0]);if(st.parts){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);st.parts(VP,cam,rt,up,q=>shU(envU(q)).t('uDp',R.dT).t('uKc',R.hT[1-h]).t('uKd',R.kD).f('uRes',R.pT.w,R.pT.h).f('uNF',NEAR,FAR),E);gl.disable(gl.BLEND)}
  R.mixF.bind();P.comp.use().t('uC',R.cT).t('uCl',R.hT[1-h]).t('uPt',R.pT).t('uDp',R.dT).f('uRes',R.w,R.h).f('uNF',NEAR,FAR).f('uBlur',st.blur===undefined?.5:st.blur).m('uIVP',IVP).m('uPVP',pVP).f('uDc',dc);tri();
  R.bm.forEach((f,i)=>{f.bind();P.down.use().t('uC',i?R.bm[i-1].cols[0]:R.mT).f('uFirst',i?0:1);tri()});
  const sp=M4.pt(VP,sun,0),sw=VP[3]*sun[0]+VP[7]*sun[1]+VP[11]*sun[2],sx=sp[0]/sw*.5+.5,sy=sp[1]/sw*.5+.5,vis=sw>0?ss(1.6,.5,max(abs(sx-.5),abs(sy-.5))):0;
  R.rayF.bind();P.rays.use().t('uC',R.bm[1].cols[0]).f('uSp',sx,sy,vis*.55*(1-E.storm));tri();
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let i=R.bm.length-1;i>0;i--){R.bm[i-1].bind();P.up.use().t('uC',R.bm[i].cols[0]).f('uK',.95);tri()}gl.disable(gl.BLEND);
  R.ldr.bind();P.tone.use().t('uC',R.mT).t('uB',R.bm[0].cols[0]).t('uR',R.rT).f('uRes',R.w,R.h).f('uEx',E.ex*(st.ex||1)).f('uT',t).f('uWhite',st.white||0).f('uFade',st.fade===undefined?1:st.fade).f('uTint',E.tint).f('uSat',lerp(1.12,.62,E.storm));tri();
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,R.w,R.h);P.fxaa.use().t('uC',R.lT);tri()};
function inv4(m){const o=new Float32Array(16),a=Array.from(m),n=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];for(let c=0;c<4;c++){let p=c;for(let r=c+1;r<4;r++)if(abs(a[c*4+r])>abs(a[c*4+p]))p=r;if(p!==c)for(let k=0;k<4;k++){[a[k*4+c],a[k*4+p]]=[a[k*4+p],a[k*4+c]];[n[k*4+c],n[k*4+p]]=[n[k*4+p],n[k*4+c]]}
  const d=a[c*4+c];for(let k=0;k<4;k++){a[k*4+c]/=d;n[k*4+c]/=d}for(let r=0;r<4;r++)if(r!==c){const f=a[c*4+r];for(let k=0;k<4;k++){a[k*4+r]-=f*a[k*4+c];n[k*4+r]-=f*n[k*4+c]}}}o.set(n);return o}
