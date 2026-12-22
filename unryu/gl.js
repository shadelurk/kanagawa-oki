'use strict';
/* ---- small WebGL2 + math layer: no libraries ---- */
const CFG=Object.assign({hold:false,scale:0,sky:0,mesh:1},window.CFG||{});
const cv=document.getElementById('view');
const gl=cv.getContext('webgl2',{antialias:false,alpha:false,depth:false,stencil:false,powerPreference:'high-performance'});
const GLOK=!!gl&&!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'));
if(gl)gl.getExtension('OES_texture_float_linear');
const {sin,cos,abs,min,max,PI,floor,round,sqrt,exp,pow,atan2,hypot,sign,tan,acos}=Math;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)};
const damp=(a,b,k,dt)=>lerp(b,a,exp(-k*dt));
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
/* vectors are plain arrays */
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const len=a=>hypot(a[0],a[1],a[2]),norm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l,a[2]/l]},mix3=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
/* column-major 4x4 */
const M4={
  persp(f,a,n,r){const t=1/tan(f/2);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(r+n)/(n-r),-1,0,0,2*r*n/(n-r),0])},
  ortho(w,h,n,f){return new Float32Array([1/w,0,0,0,0,1/h,0,0,0,0,2/(n-f),0,0,0,(f+n)/(n-f),1])},
  look(e,t,u){const z=norm(sub(e,t)),x=norm(cross(u,z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1])},
  mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o},
  basis(x,y,z,p){return new Float32Array([x[0],x[1],x[2],0,y[0],y[1],y[2],0,z[0],z[1],z[2],0,p[0],p[1],p[2],1])},
  invRigid(m){const o=new Float32Array(16);for(let i=0;i<3;i++)for(let j=0;j<3;j++)o[i*4+j]=m[j*4+i];for(let j=0;j<3;j++)o[12+j]=-(m[12]*m[j*4]+m[13]*m[j*4+1]+m[14]*m[j*4+2]);o[15]=1;return o},
  pt(m,p,w=1){return[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12]*w,m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13]*w,m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]*w]}};

const GLSL_HEAD=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler3D;
#define PI 3.14159265
#define sat(x) clamp(x,0.,1.)
`;
function Prog(vs,fs){
  const mk=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,GLSL_HEAD+s);gl.compileShader(o);return o};
  const v=mk(gl.VERTEX_SHADER,vs),f=mk(gl.FRAGMENT_SHADER,fs),p=gl.createProgram();gl.attachShader(p,v);gl.attachShader(p,f);gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost()){const e=(gl.getShaderInfoLog(v)||'')+(gl.getShaderInfoLog(f)||'')+(gl.getProgramInfoLog(p)||'');console.error('shader: '+e+'\n'+fs.slice(0,90));throw new Error('shader')}
  const u={};let unit=0;const L=n=>n in u?u[n]:(u[n]=gl.getUniformLocation(p,n));
  const o={p,loc:L,use(){gl.useProgram(p);unit=0;return o},
    f(n,...a){const l=L(n);if(l!==null){const v=Array.isArray(a[0])?a[0]:a;v.length===1?gl.uniform1f(l,v[0]):v.length===2?gl.uniform2f(l,v[0],v[1]):v.length===3?gl.uniform3f(l,v[0],v[1],v[2]):gl.uniform4f(l,v[0],v[1],v[2],v[3])}return o},
    m(n,a){const l=L(n);if(l!==null)gl.uniformMatrix4fv(l,false,a);return o},
    v4(n,a){const l=L(n);if(l!==null)gl.uniform4fv(l,a);return o},
    t(n,tex){const l=L(n);if(l!==null){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(tex.target||gl.TEXTURE_2D,tex.t);gl.uniform1i(l,unit++)}return o}};
  return o}
function Tex(w,h,{fmt='rgba16f',data=null,filter='linear',wrap='clamp',mips=false}={}){
  const F={rgba16f:[gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT],rg16f:[gl.RG16F,gl.RG,gl.HALF_FLOAT],rgba8:[gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE],rgba32f:[gl.RGBA32F,gl.RGBA,gl.FLOAT],depth:[gl.DEPTH_COMPONENT24,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT]}[fmt];
  const t=gl.createTexture(),n=mips?1+floor(Math.log2(max(w,h))):1;gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,n,F[0],w,h);if(data)gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,w,h,F[1],F[2],data);
  const li=filter==='linear',W={clamp:gl.CLAMP_TO_EDGE,repeat:gl.REPEAT};
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mips?gl.LINEAR_MIPMAP_LINEAR:li?gl.LINEAR:gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,li?gl.LINEAR:gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,W[wrap==='u'?'repeat':wrap]);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,W[wrap==='u'?'clamp':wrap]);
  if(data&&mips)gl.generateMipmap(gl.TEXTURE_2D);
  return{t,w,h,free(){gl.deleteTexture(t)},mip(){gl.bindTexture(gl.TEXTURE_2D,t);gl.generateMipmap(gl.TEXTURE_2D)}}}
function Fbo(cols,depth){const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);cols.forEach((c,i)=>gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,c.t,0));
  if(depth)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth.t,0);gl.drawBuffers(cols.length?cols.map((_,i)=>gl.COLOR_ATTACHMENT0+i):[gl.NONE]);
  const s=gl.checkFramebufferStatus(gl.FRAMEBUFFER);if(s!==gl.FRAMEBUFFER_COMPLETE&&!gl.isContextLost())console.error('fbo '+s);
  const w=(cols[0]||depth).w,h=(cols[0]||depth).h;return{f,w,h,cols,depth,bind(){gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.viewport(0,0,w,h)},free(){gl.deleteFramebuffer(f)}}}
let emptyVAO;const tri=()=>{gl.bindVertexArray(emptyVAO||(emptyVAO=gl.createVertexArray()));gl.drawArrays(gl.TRIANGLES,0,3)};
const FULL='out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0.,1.);}';
function Vao(attrs,index){const v=gl.createVertexArray();gl.bindVertexArray(v);const bufs=attrs.map(({data,size,div=0,dyn},i)=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,dyn?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,size,gl.FLOAT,false,0,0);if(div)gl.vertexAttribDivisor(i,div);return b});
  let n=0,ty=gl.UNSIGNED_INT;if(index){const b=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,index,gl.STATIC_DRAW);n=index.length}
  gl.bindVertexArray(null);return{v,bufs,n,draw(){gl.bindVertexArray(v);gl.drawElements(gl.TRIANGLES,n,ty,0)},update(i,d){gl.bindBuffer(gl.ARRAY_BUFFER,bufs[i]);gl.bufferSubData(gl.ARRAY_BUFFER,0,d)}}}

/* shared GLSL */
const G_NOISE=`
uint hu(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v.x^v.z;}
uvec3 hu3(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
vec3 h3(ivec3 p){return vec3(hu3(uvec3(p+4096)))/4294967295.;}
/* tileable value noise + voronoi, period per */
float vn(vec2 p,int per,int s){ivec2 i=ivec2(floor(p));vec2 f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
  #define VH(a,b) h3(ivec3((i.x+a+per*8)%per,(i.y+b+per*8)%per,s)).x
  return mix(mix(VH(0,0),VH(1,0),f.x),mix(VH(0,1),VH(1,1),f.x),f.y);}
vec2 vor(vec2 p,int per,int s){ivec2 i=ivec2(floor(p));vec2 f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ivec2 o=ivec2(x,y);vec3 h=h3(ivec3((i.x+x+per*8)%per,(i.y+y+per*8)%per,s));vec2 d=vec2(o)+h.xy-f;float r=dot(d,d);if(r<a){b=a;a=r;}else if(r<b)b=r;}return sqrt(vec2(a,b));}
float fbmT(vec2 u,int per,int oct,int s){float a=.5,r=0.,n=0.;for(int i=0;i<oct;i++){r+=a*vn(u*float(per),per,s+i);n+=a;a*=.5;per*=2;}return r/n;}
`;
const G_ENV=`uniform sampler2D uSky,uSky2;uniform float uSkyM;uniform vec3 uSun,uSunC,uAmb;
vec2 envUV(vec3 d){return vec2(atan(d.z,d.x)/(2.*PI)+.5,sqrt(clamp(asin(clamp(d.y,0.,1.))/(PI*.5),0.,1.)));}
vec3 env(vec3 d,float lod){vec2 u=envUV(d);u.y=max(u.y,.012*exp2(lod));vec3 c=textureLod(uSky,u,lod).rgb;if(uSkyM>.001)c=mix(c,textureLod(uSky2,u,lod).rgb,uSkyM);return c;}
float hg(float c,float g){float k=1.+g*g-2.*g*c;return (1.-g*g)/(4.*PI*k*sqrt(k));}
`;
