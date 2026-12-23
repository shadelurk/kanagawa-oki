// 描画: 街と空 → 主役と輪郭 → 灯りと粒 → にじみ → 仕上げ
import{M,V,clamp}from'./math.js';
import{program,tex,fbo,mesh}from'./gl.js';
import{SH,UNITS}from'./look.js';
import*as Y from'./toy.js';
import*as O from'./orgel.js';
import{W,paint}from'./town.js';
import{buildCast}from'./cast.js';
import{setCast}from'./ride.js';
function sprites(){const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,512,256);g.globalCompositeOperation='lighter';
  const at=(k,f)=>{g.save();g.translate((k%4)*128+64,Math.floor(k/4)*128+64);g.beginPath();g.rect(-63,-63,126,126);g.clip();g.scale(1,-1);f();g.restore()},rg=(r0,r1,st)=>{const q=g.createRadialGradient(0,0,r0,0,0,r1);st.forEach(([o,a,b=0])=>q.addColorStop(o,`rgb(${a*255|0},${b*255|0},0)`));return q};
  const poly=(p,rd)=>{g.lineJoin='round';g.lineWidth=rd;g.beginPath();p.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.closePath();g.globalCompositeOperation='source-over';g.strokeStyle=g.fillStyle='#f00';g.stroke();g.fill();g.globalCompositeOperation='lighter'};
  at(0,()=>{g.fillStyle=rg(0,62,[[0,1],[.12,.80],[.3,.36],[.6,.09],[1,0]]);g.fillRect(-64,-64,128,128)});
  const ray=(l,w,a)=>{g.save();g.rotate(a);const q=g.createLinearGradient(0,0,l,0);q.addColorStop(0,'#f00');q.addColorStop(.35,'#800000');q.addColorStop(1,'#000');g.fillStyle=q;g.beginPath();g.moveTo(0,w);g.quadraticCurveTo(l*.12,w*.3,l,0);g.quadraticCurveTo(l*.12,-w*.3,0,-w);g.fill();g.restore()};
  // 3: 光条(横に長い) 4: 細かなきらめき 7: 玉ぼけ
  at(3,()=>{for(const a of[0,Math.PI]){ray(63,4.5,a)}for(const a of[Math.PI/2,-Math.PI/2])ray(46,4,a);for(let k=0;k<4;k++)ray(27,3,Math.PI/4+k*Math.PI/2);for(let k=0;k<8;k++)ray(17,2,Math.PI/8+k*Math.PI/4);g.fillStyle=rg(0,30,[[0,1],[.25,.62],[.6,.14],[1,0]]);g.fillRect(-64,-64,128,128)});
  at(4,()=>{for(let k=0;k<4;k++)ray(40,4,k*Math.PI/2);g.fillStyle=rg(0,16,[[0,1],[1,0]]);g.fillRect(-64,-64,128,128)});
  at(6,()=>{g.strokeStyle='#f00';g.lineWidth=4;g.beginPath();g.arc(0,0,54,0,7);g.stroke()});
  at(7,()=>{g.fillStyle=rg(0,56,[[0,.42],[.80,.48],[.92,.70],[1,0]]);g.fillRect(-64,-64,128,128)});return c}

export async function createRenderer(gl,world,step,castReq){
  const R={gl,q:{msaa:4,far:1},stat:{tris:0}},P={},need=[];
  const add=(k,n=k,d='')=>{const p=program(gl,k,SH[n][0],SH[n][1],d);P[k]=p;need.push(p)};
  add('paint','paint','#define NB 50\n');add('ink2','ink','#define NB 50\n');for(const k of['ground','sky','cloud','star','ink','part','lamp','trail','snow','down0','pick','down','up','blur','final'])add(k);add('toy');add('toyI','toy','#define INST\n');
  await step(.30,'絵の具を混ぜています');const par=gl.getExtension('KHR_parallel_shader_compile');if(par)for(let i=0;i<600;i++){if(need.every(p=>gl.getProgramParameter(p.p,par.COMPLETION_STATUS_KHR)))break;await new Promise(r=>setTimeout(r,30))}
  for(const p of need){p.done(UNITS,['Frame','Homes']);if(!par)await step()}
  await step(.50,'街に灯りをつるしています');
  const ub=(n,i)=>{const b=gl.createBuffer();gl.bindBuffer(gl.UNIFORM_BUFFER,b);gl.bufferData(gl.UNIFORM_BUFFER,n*4,gl.DYNAMIC_DRAW);gl.bindBufferBase(gl.UNIFORM_BUFFER,i,b);return b},F=new Float32Array(64),uF=ub(64,0),uH=ub(104,1);
  const bind=(n,t)=>{gl.activeTexture(gl.TEXTURE0+UNITS[n]);gl.bindTexture(gl.TEXTURE_2D,t)},use=p=>{gl.useProgram(p.p);return p.u},empty=gl.createVertexArray(),full=()=>{gl.bindVertexArray(empty);gl.drawArrays(gl.TRIANGLES,0,3)},target=f=>{gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.viewport(0,0,f.w,f.h)};
  const canvasTex=(c,mip,aniso)=>{const t=tex(gl,{w:c.width,h:c.height,fmt:gl.RGBA8,mip,aniso});gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,c);if(mip)gl.generateMipmap(gl.TEXTURE_2D);return t};
  const map=canvasTex(paint(world),true,8);bind('uMap',map);bind('uSpr',canvasTex(sprites(),true));
  {const n=512,d=new Uint8Array(n*n);for(let j=0;j<n;j++)for(let i=0;i<n;i++)d[j*n+i]=world.near((i+.5)/n*W-W/2,(j+.5)/n*W-W/2)[0];bind('uIds',tex(gl,{w:n,h:n,fmt:gl.R8,ef:gl.RED,ty:gl.UNSIGNED_BYTE,data:d,near:true}))}
  await step(.58);
  {const t=tex(gl,{w:1024,h:512,fmt:gl.RGBA8});gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);const f=fbo(gl,[t]);target(f);gl.disable(gl.DEPTH_TEST);const u=use(P.cloud);gl.uniform4f(u.uR,1024,512,0,0);full();bind('uCloud',t)}
  await step(.62,'家をならべています');
  // ---- 形 ----
  const attr=[[5,4,0],[6,4,16]],INST=n=>{const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,n*32,gl.DYNAMIC_DRAW);return{buf,stride:32,attrs:attr,a:new Float32Array(n*8),n:0,max:n}};
  const uvAttr=()=>{gl.enableVertexAttribArray(7);gl.vertexAttribPointer(7,2,gl.SHORT,true,24,20)};
  const mk=(t,inst)=>{const p=t.pack(),m=mesh(gl,p,inst);gl.bindVertexArray(m.vao);gl.bindBuffer(gl.ARRAY_BUFFER,m.vb||null);return m};
  // mesh() は uv を持たないため、ここで作る
  const toy=(t,inst)=>{const p=t.pack(),vao=gl.createVertexArray();gl.bindVertexArray(vao);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,p.data,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.BYTE,true,24,12);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,4,gl.UNSIGNED_BYTE,true,24,16);uvAttr();
    const i=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,i);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,p.index,gl.STATIC_DRAW);if(inst){gl.bindBuffer(gl.ARRAY_BUFFER,inst.buf);for(const[l,n,o]of attr){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,32,o);gl.vertexAttribDivisor(l,1)}}gl.bindVertexArray(null);return{vao,count:p.count,type:p.index instanceof Uint16Array?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT}};
  const flat=(pts,comp,idx,inst,at=attr)=>{const vao=gl.createVertexArray();gl.bindVertexArray(vao);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(pts),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,comp,gl.FLOAT,false,0,0);const i=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,i);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(idx),gl.STATIC_DRAW);if(inst){gl.bindBuffer(gl.ARRAY_BUFFER,inst.buf);for(const[l,n,o]of at){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,inst.stride,o);gl.vertexAttribDivisor(l,1)}}gl.bindVertexArray(null);return{vao,count:idx.length,type:gl.UNSIGNED_SHORT}};
  const draw=m=>{gl.bindVertexArray(m.vao);gl.drawElements(gl.TRIANGLES,m.count,m.type,0);R.stat.tris+=m.count/3},drawI=(m,n)=>{if(!n)return;gl.bindVertexArray(m.vao);gl.drawElementsInstanced(gl.TRIANGLES,m.count,m.type,0,n);R.stat.tris+=m.count/3*n},upload=I=>{gl.bindBuffer(gl.ARRAY_BUFFER,I.buf);if(I.n)gl.bufferSubData(gl.ARRAY_BUFFER,0,I.a,0,I.n*8)};
  const Q=[-1,-1,1,-1,1,1,-1,1],QI=[0,1,2,0,2,3],iPart=INST(4200),G={};G.part=flat(Q,2,QI,iPart);G.snow=flat(Q,2,QI);
  {const L=world.lamps,buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(L.flat()),gl.STATIC_DRAW);G.lamp=flat(Q,2,QI,{buf,stride:16},[[5,4,0]]);G.nl=L.length}
  {const NR=60,NA=72,p=[],x=[];for(let j=0;j<=NR;j++)for(let i=0;i<=NA;i++)p.push(j?4*Math.pow(1500/4,(j-1)/(NR-1)):0,i/NA*6.2831853);for(let j=0;j<NR;j++)for(let i=0;i<NA;i++){const a=j*(NA+1)+i,b=a+NA+1;x.push(a,a+1,b,a+1,b+1,b)}G.ground=flat(p,2,x)}
  const nH=Y.HOUSES,iH=[...Array(nH)].map(()=>INST(1800)),mH=iH.map((I,k)=>toy(Y.house(k),I)),iT=[INST(900),INST(2000)],mT=[toy(Y.fir(8),iT[0]),toy(Y.fir(5,1),iT[1])];await step(.68);
  const land=[];for(let k=0;k<5;k++){land.push(toy(Y.landmark(k)));await step(.68+k*.02)}
  G.tree=toy(Y.crystalTree());G.mound=toy(Y.mound());for(const[k,f]of[['mb',O.body],['ml',O.lid],['ms',O.stage]])G[k]=toy(f());G.bulb=toy(Y.bulbs(world.rail||[]));
  // 区画ごとの束
  const CH=128,CN=W/CH,cells=[...Array(CN*CN)].map(()=>({h:[...Array(nH)].map(()=>[]),t:[]}));const ci=(x,z)=>clamp(Math.floor((z+W/2)/CH),0,CN-1)*CN+clamp(Math.floor((x+W/2)/CH),0,CN-1);
  for(const h of world.houses)cells[ci(h.x,h.z)].h[h.k].push(h.x,h.z,h.rot,h.s,h.sy,h.seed,h.g,0);for(const t of world.trees)cells[ci(t.x,t.z)].t.push(t.x,t.z,t.rot,t.s,1,t.seed,t.g,0);cells.forEach((c,i)=>{c.h=c.h.map(a=>new Float32Array(a));c.t=new Float32Array(c.t);c.x=(i%CN+.5)*CH-W/2;c.z=(Math.floor(i/CN)+.5)*CH-W/2});
  await step(.80,'サンタを呼んでいます');while(!castReq.ok){await step(.80+.14*castReq.part());if(!castReq.ok)await new Promise(r=>setTimeout(r,60))}const C=await buildCast(gl,await castReq,step);setCast(C);R.cast=C;bind('uWin',C.box.t[0]);{const L=C.J.tree.lights;L.top=C.J.tree.top;G.mq=toy(O.lights(L))}G.rail=toy(Y.bulbs([...C.J.sleigh.rail.map(p=>[p,.034]),...C.J.sleigh.wreath.map(p=>[p,.026])]));
  const dv=gl.createVertexArray(),db=gl.createBuffer(),di=gl.createBuffer();gl.bindVertexArray(dv);gl.bindBuffer(gl.ARRAY_BUFFER,db);gl.bufferData(gl.ARRAY_BUFFER,2600*24,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.BYTE,true,24,12);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,4,gl.UNSIGNED_BYTE,true,24,16);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,di);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,2600*12,gl.DYNAMIC_DRAW);gl.bindVertexArray(null);
  const tv=gl.createVertexArray(),tb=gl.createBuffer();gl.bindVertexArray(tv);gl.bindBuffer(gl.ARRAY_BUFFER,tb);gl.bufferData(gl.ARRAY_BUFFER,400*16,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,16,0);gl.bindVertexArray(null);
  // ---- 受け皿 ----
  let T=null;const kill=t=>{if(!t)return;for(const f of t.f){gl.deleteFramebuffer(f);if(f.rb)gl.deleteRenderbuffer(f.rb);for(const x of f.t||[])gl.deleteTexture(x)}for(const r of t.r)gl.deleteRenderbuffer(r)},smax=Math.max(0,...gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES));
  function resize(w,h){if(T&&T.w==w&&T.h==h&&T.ms==R.q.msaa)return;for(const n of['uSrc','uBloom','uFar'])bind(n,null);kill(T);const ms=Math.min(R.q.msaa,smax);T={w,h,ms:R.q.msaa,f:[],r:[]};const mkT=(a,b,d)=>{const f=fbo(gl,[tex(gl,{w:Math.max(1,a|0),h:Math.max(1,b|0),fmt:gl.RGBA16F})],d);T.f.push(f);return f};
    T.scene=mkT(w,h,ms<2);if(ms>1){const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);for(const[fm,at]of[[gl.RGBA16F,gl.COLOR_ATTACHMENT0],[gl.DEPTH_COMPONENT24,gl.DEPTH_ATTACHMENT]]){const r=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,r);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,ms,fm,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,at,gl.RENDERBUFFER,r);T.r.push(r)}if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)==gl.FRAMEBUFFER_COMPLETE){T.msf=f;f.w=w;f.h=h;f.t=[];T.f.push(f)}else{gl.deleteFramebuffer(f);R.q.msaa=1;T.w=-1;return resize(w,h)}}
    T.half=mkT(w/2,h/2);T.q=mkT(w/4,h/4);T.e=mkT(w/8,h/8);T.far=mkT(w/2,h/2);T.b=[];let a=w/2,b=h/2;for(let i=0;i<7&&Math.min(a,b)>5;i++){T.b.push(mkT(a,b));a/=2;b/=2}T.u=T.b.slice(0,-1).map(f=>mkT(f.w,f.h))}
  const planes=VP=>{const r=i=>[VP[i],VP[4+i],VP[8+i],VP[12+i]],w=r(3),o=[];for(const i of[0,1])for(const s of[1,-1]){const a=r(i),p=[0,1,2,3].map(k=>w[k]+s*a[k]),l=Math.hypot(p[0],p[1],p[2]);o.push(p.map(v=>v/l))}return o};
  R.render=(v,w,h)=>{
    resize(w,h);R.stat.tris=0;const pr=M.persp(v.fov,w/h,.25,4200),vm=M.look(v.eye,v.at,v.upv||[0,1,0]),VP=M.mul(pr,vm),iVP=M.inv(VP),rt=[vm[0],vm[4],vm[8]],up=[vm[1],vm[5],vm[9]],bk=[vm[2],vm[6],vm[10]],e=v.eye;
    const key=V.norm([0,1,2].map(i=>rt[i]*(v.keyX??-.55)+up[i]*.72+bk[i]*.60+(i==1?.25:0)));F.set(VP,0);F.set(iVP,16);F.set([...e,v.time],32);F.set([w,h,v.beat,v.step],36);F.set([v.prog,v.great,v.wave,v.party],40);F.set([...v.heroC,v.reveal||0],44);F.set([...key,0],48);F.set([...rt,0],52);F.set(v.lkA||[.60,.90,1.42,.95],56);F.set(v.lkB||[1.36,.80,.78,.95],60);gl.bindBuffer(gl.UNIFORM_BUFFER,uF);gl.bufferSubData(gl.UNIFORM_BUFFER,0,F);gl.bindBuffer(gl.UNIFORM_BUFFER,uH);gl.bufferSubData(gl.UNIFORM_BUFFER,0,v.homes);
    const S=T.msf||T.scene;target(S);gl.depthMask(true);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);
    const pl=planes(VP),vis=(x,y,z,r)=>{const dx=x-e[0],dz=z-e[2],yy=y-(dx*dx+dz*dz)/6800;for(const p of pl)if(p[0]*x+p[1]*yy+p[2]*z+p[3]<-r)return false;return true};
    // 主役
    const L0=v.amb||[1,1,1];
    const one=new Float32Array(24*16),PM=(u,m)=>{one.set(m,0);gl.uniformMatrix4fv(u.B,false,one)};
    if(!v.hide){let u=use(P.paint);gl.uniform4f(u.uL,...L0,0);gl.uniform4f(u.uP,0,0,0,0);gl.uniform4f(u.uQ,1,0,0,0);const e0=C.J.girl.eye;gl.uniform4f(u.uFc,0,e0[0][1]+.02,e0[0][2]-.155,0);gl.uniformMatrix4fv(u.B,false,v.girlB);
      for(const[k,q]of[['girl',0],['head',1]]){bind('uTexC',C[k].t[0]);gl.uniform4f(u.uK,q,0,0,0);draw(C[k].m[0])}
      if(!v.noPile){PM(u,M.mul(v.sleighM,M.tr(0,1.24,-1.08)));bind('uTexC',C.box.t[0]);gl.uniform4f(u.uK,2,0,0,0);draw(C.box.m[6])}
      u=use(P.star);const B0=v.bare,tx=o=>{['uTexC','uTexN','uTexM'].forEach((n,i)=>bind(n,o.t[i]))};gl.uniform4f(u.uL,...L0,0);tx(C.sleigh);gl.uniform4f(u.uK,2,1.4,1,0);PM(u,v.sleighM);if(!B0)draw(C.sleigh.m[0]);
      if(!v.noDeer){tx(C.deer);gl.uniform4f(u.uK,1,0,.7,0);for(const q of v.deer){gl.uniformMatrix4fv(u.B,false,q.B);draw(C.deer.m[0])}}
      gl.enable(gl.CULL_FACE);gl.cullFace(gl.FRONT);const iw=v.ink||.0075;u=use(P.ink2);gl.uniformMatrix4fv(u.B,false,v.girlB);for(const[k,w]of[['girl',.62],['head',.42]]){gl.uniform1f(u.uW,iw*w);bind('uTexC',C[k].t[0]);draw(C[k].m[0])}
      u=use(P.ink);gl.uniform1f(u.uW,iw*.7);if(!v.noPile){PM(u,M.mul(v.sleighM,M.tr(0,1.24,-1.08)));bind('uTexC',C.box.t[0]);draw(C.box.m[6])}gl.uniform1f(u.uW,iw);tx(C.sleigh);PM(u,v.sleighM);if(!B0)draw(C.sleigh.m[1]);if(!v.noDeer){tx(C.deer);for(const q of v.deer){gl.uniformMatrix4fv(u.B,false,q.B);draw(C.deer.m[1])}}gl.disable(gl.CULL_FACE);
      u=use(P.toy);gl.uniform1f(u.uFade,1);gl.uniform4f(u.uP,0,0,0,0);gl.uniform4f(u.uQ,1,0,0,0);const toyAt=(m,g,s=.5,go=25)=>{gl.uniformMatrix4fv(u.uM,false,m);gl.uniform4f(u.uI,s,go,1,1);draw(g)};if(!B0)toyAt(v.sleighM,G.rail);
      if(v.lines&&!B0){gl.bindVertexArray(dv);gl.bindBuffer(gl.ARRAY_BUFFER,db);gl.bufferSubData(gl.ARRAY_BUFFER,0,v.lines.v);gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER,0,v.lines.i);gl.uniformMatrix4fv(u.uM,false,M.id());gl.uniform4f(u.uI,.5,27,1,1);gl.vertexAttrib2f(7,0,0);gl.drawElements(gl.TRIANGLES,v.lines.n,gl.UNSIGNED_SHORT,0)}}
    // オルゴール  q: {m, s(倍率), o(動き。無ければ閉じた箱), beat, lo(遠い)}
    if(v.boxes?.length){const L=[];
      for(const q of v.boxes){const c=M.pt(q.m,[0,1.2,0]);if(!vis(c[0],c[1],c[2],q.s*2.2))continue;const o=q.o,r={q,o,lv:q.lo?4:V.dist(c,e)<Math.max(q.s*7,4.5)?0:2,hinge:M.mul(q.m,M.mul(M.tr(...O.PIV),M.rx(o?-o.lid:0))),P:[0,0,0,0]};if(o){const y=r.y=O.STAGE-.24*(1-o.rise);r.P=[...M.pt(q.m,[0,y+.62,-.04]),o.glow];if(o.lid>.12){const t=Math.max(.02,o.tree),w=.86*Math.min(t,1.05);r.tree=M.mul(q.m,M.mul(M.tr(0,y,-.17),M.mul(M.ry(o.spin*.3),M.sc(w,.90*t,w))));r.ear=[1,-1].map(s=>O.ears(M.mul(q.m,M.mul(M.tr(s*.47,y-.20-.55*(1-Math.min(1,o.rise)),-.33),M.mul(M.sc(s,1,1),M.rz(-.17)))),o.ear[s>0?0:1]));
          if(!q.lo)r.doll=O.dance(M.mul(q.m,M.mul(M.tr(0,y-.6*(1-Math.min(1,o.rise)),.235),M.ry(o.turn))),q.beat)}}L.push(r)}
      let u=use(P.paint);gl.uniform4f(u.uL,...L0,0);gl.uniform4f(u.uFc,0,.74,0,0);const kind=k=>gl.uniform4f(u.uK,k,0,0,0),lamp=r=>{gl.uniform4f(u.uP,...r.P);gl.uniform4f(u.uQ,1/r.q.s,0,0,0)};bind('uTexC',C.box.t[0]);
      for(const r of L){lamp(r);kind(2);PM(u,r.q.m);draw(C.box.m[r.lv]);PM(u,r.hinge);draw(C.box.m[r.lv+1]);if(!r.tree)continue;kind(5);PM(u,r.tree);draw(C.tree.m[r.q.lo?1:0]);kind(4);for(const b of r.ear){gl.uniformMatrix4fv(u.B,false,b);draw(C.ear.m[0])}}
      bind('uTexC',C.bunny.t[0]);kind(3);for(const r of L)if(r.doll){lamp(r);gl.uniformMatrix4fv(u.B,false,r.doll);draw(C.bunny.m[0])}
      // 輪郭は近い箱だけ
      u=use(P.ink);gl.enable(gl.CULL_FACE);gl.cullFace(gl.FRONT);const iw=(v.ink||.0075)*.7;for(const r of L){if(r.lv)continue;gl.uniform1f(u.uW,iw);bind('uTexC',C.box.t[0]);PM(u,r.q.m);draw(C.box.m[0]);PM(u,r.hinge);draw(C.box.m[1]);if(r.doll){bind('uTexC',C.bunny.t[0]);gl.uniform1f(u.uW,iw*.55);gl.uniformMatrix4fv(u.B,false,r.doll);draw(C.bunny.m[0])}if(r.ear){bind('uTexC',C.ear.t[0]);gl.uniform1f(u.uW,iw*.8);gl.cullFace(gl.FRONT);gl.uniformMatrix4fv(u.B,false,r.ear[0]);draw(C.ear.m[0]);gl.cullFace(gl.BACK);gl.uniformMatrix4fv(u.B,false,r.ear[1]);draw(C.ear.m[0]);gl.cullFace(gl.FRONT)}}gl.disable(gl.CULL_FACE);
      // 内側、回転台、灯りの粒
      u=use(P.toy);gl.uniform1f(u.uFade,1);gl.uniform4f(u.uI,.5,27,1,1);for(const r of L){if(!r.tree)continue;const p=M.pt(r.q.m,[0,O.STAGE,.235]);gl.uniform4f(u.uP,...r.P);gl.uniform4f(u.uQ,1/r.q.s,0,r.q.lo?1e6:p[0],p[2]);const d=(m,g)=>{gl.uniformMatrix4fv(u.uM,false,m);draw(g)};d(r.q.m,G.mb);d(r.hinge,G.ml);d(M.mul(r.q.m,M.mul(M.tr(0,r.y,0),M.ry(r.o.spin*.5))),G.ms);if(!r.q.lo)d(r.tree,G.mq)}
      gl.uniform4f(u.uP,0,0,0,0)}
    // 街(v.bare は人と箱だけを撮るとき)
    if(!v.bare){{const u=use(P.toy);gl.uniform1f(u.uFade,1);gl.uniform4f(u.uQ,1,0,0,0);const at=(m,g,s,go,q=1)=>{gl.uniformMatrix4fv(u.uM,false,m);gl.uniform4f(u.uI,s,go,1,q);draw(g)};
      world.goals.forEach((g,i)=>{if(Math.hypot(g.x-e[0],g.z-e[2])>1050||!vis(g.x,16,g.z,30))return;const k=v.pop?.[i]||0,s=g.s*(1+.16*Math.sin(k*9)*Math.exp(-k*3.2)*(k>0?1:0)),y=g.s*(1-.20*Math.sin(k*9)*Math.exp(-k*3.2)*(k>0?1:0));at(M.mul(M.tr(g.x,0,g.z),M.mul(M.ry(g.rot),M.sc(s,y,s))),land[g.kind],i/25,i,2)});
      at(M.id(),G.mound,.5,26);at(M.tr(0,7,0),G.tree,.5,26);}
    iH.forEach(I=>I.n=0);iT.forEach(I=>I.n=0);const near2=R.q.far*230;for(const c of cells){const d=Math.hypot(c.x-e[0],c.z-e[2]);if(d>1180*R.q.far+200||!vis(c.x,10,c.z,98))continue;c.h.forEach((a,k)=>{const I=iH[k];if(a.length&&I.n+a.length/8<=I.max){I.a.set(a,I.n*8);I.n+=a.length/8}});const I=iT[d<near2?0:1];if(c.t.length&&I.n+c.t.length/8<=I.max&&d<900*R.q.far+100){I.a.set(c.t,I.n*8);I.n+=c.t.length/8}}
    {const u=use(P.toyI);gl.uniform1f(u.uFade,1);iH.forEach((I,k)=>{upload(I);drawI(mH[k],I.n)});iT.forEach((I,k)=>{upload(I);drawI(mT[k],I.n)});}
    use(P.ground);draw(G.ground);{const u=use(P.sky);full()}
    // 光るもの(奥行きの札は書き換えない)
    gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);gl.depthMask(false);use(P.lamp);drawI(G.lamp,G.nl);
    if(v.tn>3){gl.bindVertexArray(tv);gl.bindBuffer(gl.ARRAY_BUFFER,tb);gl.bufferSubData(gl.ARRAY_BUFFER,0,v.trail,0,v.tn*4);use(P.trail);gl.bindVertexArray(tv);gl.drawArrays(gl.TRIANGLE_STRIP,0,v.tn)}
    iPart.n=Math.min(v.pn,iPart.max);iPart.a.set(v.parts.subarray(0,iPart.n*8));upload(iPart);use(P.part);drawI(G.part,iPart.n);{const u=use(P.snow);gl.uniform4f(u.uV,...(v.vel||[0,0,0]),0);drawI(G.snow,v.snow||900)}}
    gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);
    if(T.msf){gl.bindFramebuffer(gl.READ_FRAMEBUFFER,T.msf);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,T.scene);gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST);if(gl.invalidateFramebuffer)gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER,[gl.COLOR_ATTACHMENT0,gl.DEPTH_ATTACHMENT])}
    if(v.grab){gl.bindFramebuffer(gl.FRAMEBUFFER,T.scene);const a=new Float32Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.FLOAT,a);v.grab(a)}
    const pass=(p,f,s)=>{target(f);const u=use(P[p]);bind('uSrc',s.t[0]);full();return u};pass('down0',T.half,T.scene);pass('down',T.q,T.half);pass('down',T.e,T.q);pass('pick',T.b[0],T.half);for(let i=1;i<T.b.length;i++)pass('down',T.b[i],T.b[i-1]);
    const upP=(f,s,b,k)=>{target(f);const u=use(P.up);bind('uSrc',s.t[0]);bind('uBloom',b.t[0]);gl.uniform4f(u.uR,f.w,f.h,k,0);full()};let s=T.b[T.b.length-1];const K=[.55,.62,.70,.78,.80,.80];for(let i=T.u.length-1;i>=0;i--){upP(T.u[i],s,T.b[i],K[i]);s=T.u[i]}
    // ぼけ: [ピントの距離, 強さ, 最大半径(画面の高さ比), 奥のぼけ始め]
    const D=v.dof||[20,0,0,0],br=D[2]*h/2;if(D[1]>0){target(T.far);const u=use(P.blur);bind('uSrc',T.half.t[0]);bind('uBloom',T.q.t[0]);gl.uniform4f(u.uD,D[0],D[1],br,D[3]||0);full()}
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);const u=use(P.final);bind('uSrc',T.scene.t[0]);bind('uBloom',s.t[0]);bind('uFar',T.far.t[0]);gl.uniform4f(u.uG,v.fade??1,v.boost||0,Math.max(1,Math.min(w,h)/760),v.white||0);gl.uniform4f(u.uD,D[0],D[1],br,0);gl.uniform4f(u.uC,...(v.tint||[1,1,1]),0);full()};
  await step(.96,'もうすぐ出発です');return R}
