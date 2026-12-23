// WebGL2 の薄い道具箱
export function makeGL(canvas){
  const gl=canvas.getContext('webgl2',{antialias:false,alpha:false,depth:false,stencil:false,powerPreference:'high-performance',preserveDrawingBuffer:false});
  if(!gl)return null;
  const f=gl.getExtension('EXT_color_buffer_float'),h=gl.getExtension('EXT_color_buffer_half_float');gl.getExtension('OES_texture_float_linear');
  gl.hdr=!!(f||h);if(!gl.hdr)return null;return gl}
export function program(gl,name,vs,fs,defs=''){
  const mk=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s.replace('#version 300 es','#version 300 es\n'+defs));gl.compileShader(o);return o};
  const v=mk(gl.VERTEX_SHADER,vs),f=mk(gl.FRAGMENT_SHADER,fs),p=gl.createProgram();gl.attachShader(p,v);gl.attachShader(p,f);
  ['aPos','aNrm','aCol','aBone','aWgt','iA','iB','aUV'].forEach((n,i)=>gl.bindAttribLocation(p,i,n));gl.linkProgram(p);
  return{name,p,v,f,u:{},done(units,blocks){
    if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost()){const e=(gl.getShaderInfoLog(v)||'')+(gl.getShaderInfoLog(f)||'')+(gl.getProgramInfoLog(p)||'');throw new Error('shader '+name+': '+e)}
    gl.useProgram(p);const n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);
    for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i),k=a.name.replace('[0]','');const l=gl.getUniformLocation(p,a.name);if(l){this.u[k]=l;if(k in units)gl.uniform1i(l,units[k])}}
    blocks.forEach((b,i)=>{const x=gl.getUniformBlockIndex(p,b);if(x!=gl.INVALID_INDEX)gl.uniformBlockBinding(p,x,i)});gl.deleteShader(v);gl.deleteShader(f)}}}
export function tex(gl,o){
  const t=gl.createTexture(),T=o.d3?gl.TEXTURE_3D:gl.TEXTURE_2D;gl.activeTexture(gl.TEXTURE0+31-16+0);gl.bindTexture(T,t);
  const lv=o.mip?Math.floor(Math.log2(Math.max(o.w,o.h)))+1:1;
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
  if(o.d3){gl.texStorage3D(T,lv,o.fmt,o.w,o.h,o.d3);if(o.data)gl.texSubImage3D(T,0,0,0,0,o.w,o.h,o.d3,o.ef,o.ty,o.data)}
  else{gl.texStorage2D(T,lv,o.fmt,o.w,o.h);if(o.data)gl.texSubImage2D(T,0,0,0,o.w,o.h,o.ef,o.ty,o.data)}
  const w=o.wrap||gl.CLAMP_TO_EDGE;gl.texParameteri(T,gl.TEXTURE_WRAP_S,w);gl.texParameteri(T,gl.TEXTURE_WRAP_T,w);if(o.d3)gl.texParameteri(T,gl.TEXTURE_WRAP_R,w);
  gl.texParameteri(T,gl.TEXTURE_MAG_FILTER,o.near?gl.NEAREST:gl.LINEAR);gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,o.near?gl.NEAREST:o.mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
  if(o.aniso){const e=gl.getExtension('EXT_texture_filter_anisotropic');if(e)gl.texParameterf(T,e.TEXTURE_MAX_ANISOTROPY_EXT,o.aniso)}
  if(o.mip&&o.data)gl.generateMipmap(T);t.w=o.w;t.h=o.h;t.T=T;return t}
export function fbo(gl,cols,depth){
  const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);
  cols.forEach((t,i)=>gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,t,0));if(cols.length>1)gl.drawBuffers(cols.map((_,i)=>gl.COLOR_ATTACHMENT0+i));
  if(depth){const r=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,r);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,cols[0].w,cols[0].h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,r);f.rb=r}
  f.w=cols[0]?.w;f.h=cols[0]?.h;f.t=cols;return f}
export function mesh(gl,m,inst){ // inst: {buf,stride,attrs:[[loc,size,off]]}
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,m.data,gl.STATIC_DRAW);const s=m.stride;
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,s,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.BYTE,true,s,12);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,4,gl.UNSIGNED_BYTE,true,s,16);
  if(m.skin){gl.enableVertexAttribArray(3);gl.vertexAttribIPointer(3,4,gl.UNSIGNED_BYTE,s,20);gl.enableVertexAttribArray(4);gl.vertexAttribPointer(4,4,gl.UNSIGNED_BYTE,true,s,24)}
  const i=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,i);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.index,gl.STATIC_DRAW);
  if(inst){gl.bindBuffer(gl.ARRAY_BUFFER,inst.buf);for(const[l,n,o]of inst.attrs){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,inst.stride,o);gl.vertexAttribDivisor(l,1)}}
  gl.bindVertexArray(null);return{vao,count:m.count,type:m.index instanceof Uint16Array?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT}}
