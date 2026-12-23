// Tripoで作ったサンタ(きゃらくる)、トナカイ、そり、オルゴールを読み込む。形は a/cast.json、色と凹凸は a/ の画像
import{tex}from'./gl.js';
const base=new URL('../a/',import.meta.url),T3=n=>[n+'_c.webp',n+'_n.jpg',n+'_m.jpg'];
// 形の名前 → 画像。小道具(箱、ツリー、耳)は一枚の画像を分け合う
const PIC={girl:['girl_c.webp'],head:['head_c.webp'],deer:T3('deer'),sleigh:T3('sleigh'),bunny:['bunny_c.webp'],box:['prop_c.webp'],tree:[],ear:[]},NAMES=Object.keys(PIC),NI=NAMES.reduce((a,k)=>a+PIC[k].length,0);
const bytes=s=>{const b=atob(s),n=b.length,a=new Uint8Array(n);for(let i=0;i<n;i++)a[i]=b.charCodeAt(i);return a.buffer};
const image=async n=>{const im=new Image();im.decoding='async';im.src=new URL(n,base).href;await im.decode();return im};
export function fetchCast(){let n=0;const c=p=>p.then(v=>{n++;return v});
  const p=Promise.all([c(fetch(new URL('cast.json',base)).then(r=>{if(!r.ok)throw new Error('cast.json '+r.status);return r.json()})),...NAMES.flatMap(k=>PIC[k].map(q=>c(image(q))))]).then(([J,...im])=>({J,im}));
  p.part=()=>n/(NI+1);p.then(()=>p.ok=true,()=>p.ok=true);return p}
const mesh=(gl,m)=>{ // 32バイトの並び: 位置 法線 接線 骨 重み 画像の座標
  const n=m.n,P=new Uint16Array(bytes(m.p)),N=new Int8Array(bytes(m.q)),T=new Int8Array(bytes(m.t)),U=new Uint16Array(bytes(m.u)),B=m.b&&new Uint8Array(bytes(m.b)),W=m.b&&new Uint8Array(bytes(m.w));
  const d=new ArrayBuffer(n*32),f=new Float32Array(d),b=new Int8Array(d),u=new Uint8Array(d),h=new Uint16Array(d),k=m.k/65535;
  for(let i=0;i<n;i++){const o=i*32,q=i*8;for(let a=0;a<3;a++){f[q+a]=m.lo[a]+P[i*3+a]*k;b[o+12+a]=N[i*3+a]}for(let a=0;a<4;a++){b[o+16+a]=T[i*4+a];u[o+20+a]=B?B[i*4+a]:0;u[o+24+a]=W?W[i*4+a]:a?0:255}h[i*16+14]=U[i*2];h[i*16+15]=U[i*2+1]}
  const vao=gl.createVertexArray(),vb=gl.createBuffer(),ib=gl.createBuffer(),at=(l,c,t,z,o)=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,c,t,z,32,o)};gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);
  at(0,3,gl.FLOAT,false,0);at(1,3,gl.BYTE,true,12);at(2,4,gl.BYTE,true,16);gl.enableVertexAttribArray(3);gl.vertexAttribIPointer(3,4,gl.UNSIGNED_BYTE,32,20);at(4,4,gl.UNSIGNED_BYTE,true,24);at(7,2,gl.UNSIGNED_SHORT,true,28);
  const I=new Uint16Array(bytes(m.i));gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,I,gl.STATIC_DRAW);gl.bindVertexArray(null);return{vao,count:I.length,type:gl.UNSIGNED_SHORT}};
const picture=(gl,im)=>{const w=im.naturalWidth,h=im.naturalHeight,t=tex(gl,{w,h,fmt:gl.RGBA8,mip:true,aniso:4});gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.BROWSER_DEFAULT_WEBGL);gl.generateMipmap(gl.TEXTURE_2D);return t};
export async function buildCast(gl,src,step){const{J,im}=src,C={J};let k=0;for(const n of NAMES){const q=im.slice(k,k+=PIC[n].length);C[n]={m:J[n].m.map(q=>mesh(gl,q)),t:q.map(i=>picture(gl,i))};await step();delete J[n].m}C.tree.t=C.ear.t=C.box.t;im.length=0;return C}
