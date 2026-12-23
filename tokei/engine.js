// 描画エンジン: WebGL2 を直接使い、影・映り込み・ぼけ・発光を毎フレーム合成する
import * as S from './shaders.js';
import { buildStatic, glass, hairCurve, HS, kinematics, MAT, TD, MS, springCurve } from './watch.js';
const { sin, cos, tan, max, min, hypot, PI, floor, abs, round, ceil } = Math;

// ---- 行列 ----
export const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[r + 4] * b[c * 4 + 1] + a[r + 8] * b[c * 4 + 2] + a[r + 12] * b[c * 4 + 3]; return o; };
export const inv = m => { const o = new Float64Array(16), a = m, b = []; const s = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]]; const A = s.map(([i, j]) => a[i] * a[4 + j] - a[j] * a[4 + i]), B = s.map(([i, j]) => a[8 + i] * a[12 + j] - a[8 + j] * a[12 + i]); const d = 1 / (A[0] * B[5] - A[1] * B[4] + A[2] * B[3] + A[3] * B[2] - A[4] * B[1] + A[5] * B[0]);
  o[0] = (a[5] * B[5] - a[6] * B[4] + a[7] * B[3]) * d; o[1] = (a[2] * B[4] - a[1] * B[5] - a[3] * B[3]) * d; o[2] = (a[13] * A[5] - a[14] * A[4] + a[15] * A[3]) * d; o[3] = (a[10] * A[4] - a[9] * A[5] - a[11] * A[3]) * d;
  o[4] = (a[6] * B[2] - a[4] * B[5] - a[7] * B[1]) * d; o[5] = (a[0] * B[5] - a[2] * B[2] + a[3] * B[1]) * d; o[6] = (a[14] * A[2] - a[12] * A[5] - a[15] * A[1]) * d; o[7] = (a[8] * A[5] - a[10] * A[2] + a[11] * A[1]) * d;
  o[8] = (a[4] * B[4] - a[5] * B[2] + a[7] * B[0]) * d; o[9] = (a[1] * B[2] - a[0] * B[4] - a[3] * B[0]) * d; o[10] = (a[12] * A[4] - a[13] * A[2] + a[15] * A[0]) * d; o[11] = (a[9] * A[2] - a[8] * A[4] - a[11] * A[0]) * d;
  o[12] = (a[5] * B[1] - a[4] * B[3] - a[6] * B[0]) * d; o[13] = (a[0] * B[3] - a[1] * B[1] + a[2] * B[0]) * d; o[14] = (a[13] * A[1] - a[12] * A[3] - a[14] * A[0]) * d; o[15] = (a[8] * A[3] - a[9] * A[1] + a[10] * A[0]) * d; return new Float32Array(o); };
export const V = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm: a => { const l = hypot(...a) || 1; return a.map(x => x / l); }, mix: (a, b, t) => a.map((x, i) => x + (b[i] - x) * t) };
export const Q = {
  axis: (a, t) => { const s = sin(t / 2); return [a[0] * s, a[1] * s, a[2] * s, cos(t / 2)]; },
  mul: (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]],
  rot: (q, v) => { const u = [q[0], q[1], q[2]], c = V.cross(u, v), d = V.cross(u, c); return [v[0] + 2 * (q[3] * c[0] + d[0]), v[1] + 2 * (q[3] * c[1] + d[1]), v[2] + 2 * (q[3] * c[2] + d[2])]; },
  slerp: (a, b, t) => { let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = 1; if (d < 0) { d = -d; s = -1; } if (d > .9995) { const o = a.map((x, i) => x + (b[i] * s - x) * t), l = hypot(...o); return o.map(x => x / l); } const w = Math.acos(d), k = sin(w), x = sin((1 - t) * w) / k, y = sin(t * w) / k * s; return a.map((e, i) => e * x + b[i] * y); },
  norm: q => { const l = hypot(...q); return q.map(x => x / l); },
  pose: (az, el, roll = 0) => Q.mul(Q.mul(Q.axis([0, 1, 0], az * PI / 180), Q.axis([1, 0, 0], -el * PI / 180)), Q.axis([0, 0, 1], roll * PI / 180)),
};

const MODES = [
  { ld: [-.52, .62, .59], lc: [6.6, 6.5, 6.35], soft: .16, amb: 1, exp: .92, dust: [.55, .53, .50] },
  { ld: [-.80, .30, .52], lc: [15, 8.2, 3.9], soft: .05, amb: 1.05, exp: .95, dust: [1.0, .55, .28] },
  { ld: [-.80, .58, .16], lc: [6, 6, 6.2], soft: .06, amb: 1, exp: 1.12, dust: [.32, .38, .5] },
];

export class Engine {
  constructor(cv, mobile) {
    this.cv = cv; this.mobile = mobile;
    const g = this.g = cv.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!g) throw new Error('webgl2');
    this.f32 = !!g.getExtension('EXT_color_buffer_float'); if (!this.f32 && !g.getExtension('EXT_color_buffer_half_float')) throw new Error('float');
    this.an = g.getExtension('EXT_texture_filter_anisotropic'); this.par = g.getExtension('KHR_parallel_shader_compile');
    this.q = mobile ? { ssr: 11, ao: 6, sh: 8, ani: 2, dof: 1.5, sm: 1536, maxPx: 1.25e6, bl: 4 } : { ssr: 18, ao: 9, sh: 14, ani: 2, dof: 1.15, sm: 2048, maxPx: 2.3e6, bl: 7 };
    this.scale = mobile ? .85 : 1; this.fr = 0; this.mode = 0; this.reset = 2; this.explode = 0; this.k = {}; this.hide = null; this.lift = null; this.focus = null; this.near = null; this.dim = 0; this.w = this.h = 0; this.envMode = -1;
  }
  // ---- 準備（進み具合を知らせながら） ----
  async init(prog) {
    const g = this.g, nap = () => new Promise(r => setTimeout(r));
    const src = { env: [S.FULL, S.ENV], pref: [S.FULL, S.PREF], sh: [S.VS, S.SHF], pre: [S.VS, S.PRE], main: [S.VS, S.FS(this.q)], glass: [S.VS, S.GLASS], pick: [S.VS, S.PICK], bg: [S.FULL, S.BG], taa: [S.FULL, S.TAA], dofp: [S.FULL, S.DOFP], dof: [S.FULL, S.DOF(this.q)], mix: [S.FULL, S.MIXF], down: [S.FULL, S.DOWN], up: [S.FULL, S.UP], fin: [S.FULL, S.FIN], dust: [S.DUSTV, S.DUSTF], ae: [S.FULL, S.AE] };
    const P = {}; for (const n in src) { const p = g.createProgram(); src[n].forEach((t, i) => { const s = g.createShader(i ? g.FRAGMENT_SHADER : g.VERTEX_SHADER); g.shaderSource(s, t); g.compileShader(s); g.attachShader(p, s); p['s' + i] = s; }); g.linkProgram(p); P[n] = { p }; }
    let tr = 0; this.parts = await buildStatic(async t => { tr = t; prog(t * .7); await nap(); });
    for (const p of this.parts) for (const s of p.subs) { s.g = s.m ? s.m.gpu || (s.m.gpu = this.upload(s.m)) : p.id === 'hairspring' ? (this.hair = this.dynInit(HS, -.12, .1, 4)) : (this.main = this.dynInit(MS, -1.5, -.55, 6.6)); } for (const p of this.parts) for (const s of p.subs) if (s.m) { s.m.v = s.m.i = null; s.m = null; } this.glassParts = glass().map(o => ({ ...o, g: this.upload(o.m) }));
    if (this.par) { const names = Object.keys(P); for (let i = 0; i < 2400; i++) { const d = names.filter(n => g.getProgramParameter(P[n].p, this.par.COMPLETION_STATUS_KHR)).length; prog(.7 + .3 * d / names.length); if (d === names.length) break; await new Promise(r => setTimeout(r, 25)); } }
    for (const n in P) { const p = P[n].p; if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(n + ': ' + (g.getShaderInfoLog(p.s0) || '') + (g.getShaderInfoLog(p.s1) || '') + g.getProgramInfoLog(p)); const u = P[n].u = {}; for (let i = 0, c = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i < c; i++) { const a = g.getActiveUniform(p, i); u[a.name] = [g.getUniformLocation(p, a.name), a.type]; } }
    this.P = P; this.vao0 = g.createVertexArray();
    this.noise(); this.art();
    const cube = (n, mips, f) => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_CUBE_MAP, t); g.texStorage2D(g.TEXTURE_CUBE_MAP, mips, g.RGBA16F, n, n); g.texParameteri(g.TEXTURE_CUBE_MAP, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_CUBE_MAP, g.TEXTURE_MAG_FILTER, g.LINEAR); return t; };
    this.envSrc = cube(256, 9); this.envTex = cube(256, 7); this.fboE = g.createFramebuffer();
    const n = this.q.sm; this.shT = this.tex(g.DEPTH_COMPONENT24, n, n, g.NEAREST); this.shF = this.fbo(null, this.shT, 1);
    const N = mobileCount(this.mobile), d = new Float32Array(N * 4); for (let i = 0; i < N; i++) { d[i * 4] = (Math.random() - .5) * 220; d[i * 4 + 1] = (Math.random() - .5) * 180; d[i * 4 + 2] = -70 + Math.random() * 250; d[i * 4 + 3] = Math.random(); } this.dustN = N; this.dustV = g.createVertexArray(); g.bindVertexArray(this.dustV); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, d, g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 4, g.FLOAT, false, 0, 0); g.bindVertexArray(null);
    this.aeT = [0, 1].map(() => this.tex(g.RGBA16F, 1, 1, g.NEAREST)); this.aeF = this.aeT.map(t => this.fbo(t)); this.aeN = 0;
    prog(1);
  }
  upload(m, dyn = false) {
    const g = this.g, v = m.v, n = v.length / 7, ix = m.i;
    for (let i = 0; i < ix.length; i += 3) { const a = ix[i] * 7, b = ix[i + 1] * 7, c = ix[i + 2] * 7, ux = v[b] - v[a], uy = v[b + 1] - v[a + 1], uz = v[b + 2] - v[a + 2], wx = v[c] - v[a], wy = v[c + 1] - v[a + 1], wz = v[c + 2] - v[a + 2]; const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; if (nx * (v[a + 3] + v[b + 3] + v[c + 3]) + ny * (v[a + 4] + v[b + 4] + v[c + 4]) + nz * (v[a + 5] + v[b + 5] + v[c + 5]) < 0) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } }
    const buf = new ArrayBuffer(n * 20), f = new Float32Array(buf), b8 = new Int8Array(buf);
    for (let i = 0; i < n; i++) { f[i * 5] = v[i * 7]; f[i * 5 + 1] = v[i * 7 + 1]; f[i * 5 + 2] = v[i * 7 + 2]; b8[i * 20 + 12] = round(v[i * 7 + 3] * 127); b8[i * 20 + 13] = round(v[i * 7 + 4] * 127); b8[i * 20 + 14] = round(v[i * 7 + 5] * 127); f[i * 5 + 4] = v[i * 7 + 6]; }
    const a = g.createVertexArray(), vb = g.createBuffer(); g.bindVertexArray(a); g.bindBuffer(g.ARRAY_BUFFER, vb); g.bufferData(g.ARRAY_BUFFER, buf, dyn ? g.DYNAMIC_DRAW : g.STATIC_DRAW); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint32Array(ix), g.STATIC_DRAW);
    for (const [i, s, t, nr, o] of [[0, 3, g.FLOAT, false, 0], [1, 3, g.BYTE, true, 12], [2, 1, g.FLOAT, false, 16]]) { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, s, t, nr, 20, o); } g.bindVertexArray(null);
    // 画面外の部品を省くための外接球
    let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < v.length; i += 7) for (let q = 0; q < 3; q++) { if (v[i + q] < lo[q]) lo[q] = v[i + q]; if (v[i + q] > hi[q]) hi[q] = v[i + q]; }
    const bc = lo.map((q, i) => (q + hi[i]) / 2); let br = 0; for (let i = 0; i < v.length; i += 7) br = max(br, hypot(v[i] - bc[0], v[i + 1] - bc[1], v[i + 2] - bc[2])); if (dyn) br = 4;
    return { a, vb, n: ix.length, buf, f, b8, bc, br };
  }
  dynInit(N, z0, z1, br) { const v = [], ix = []; for (let i = 0; i <= N; i++) for (let q = 0; q < 8; q++) v.push(0, 0, q === 0 || q > 4 ? z0 : z1, 0, 0, 0, q >> 1 === 1 ? 0 : q >> 1 === 3 ? 3 : 2); for (let i = 0; i < N; i++) for (let q = 0; q < 8; q += 2) { const a = i * 8 + q; ix.push(a, a + 8, a + 9, a, a + 9, a + 1); } const g = this.upload({ v, i: ix }, true); g.N = N; g.p = new Float32Array((N + 1) * 2); g.br = br; return g; }
  dynUpdate(h, w) {
    const p = h.p, HS = h.N, f = h.f, b = h.b8; const X = [1, 1, 1, -1, -1, -1, -1, 1];
    for (let i = 0; i <= HS; i++) { const a = max(0, i - 1) * 2, c = min(HS, i + 1) * 2; let x = p[c + 1] - p[a + 1], y = -(p[c] - p[a]); const l = hypot(x, y) || 1; x /= l; y /= l; for (let q = 0; q < 8; q++) { const o = i * 8 + q, s = X[q]; f[o * 5] = p[i * 2] + x * w * s; f[o * 5 + 1] = p[i * 2 + 1] + y * w * s; const u = q >> 1; b[o * 20 + 12] = u === 0 ? x * 127 : u === 2 ? -x * 127 : 0; b[o * 20 + 13] = u === 0 ? y * 127 : u === 2 ? -y * 127 : 0; b[o * 20 + 14] = u === 1 ? 127 : u === 3 ? -127 : 0; } }
    const g = this.g; g.bindBuffer(g.ARRAY_BUFFER, h.vb); g.bufferSubData(g.ARRAY_BUFFER, 0, h.buf);
  }
  tex(f, w, h, fl) { const g = this.g, t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1, f, w, h); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, fl], [g.TEXTURE_MAG_FILTER, fl], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v); return t; }
  fbo(c, d, dt) { const g = this.g, f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); if (c) g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, c, 0); else { g.drawBuffers([g.NONE]); g.readBuffer(g.NONE); } if (d) dt ? g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, d, 0) : g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, d); return f; }
  // 非力な端末では、映り込みの追跡を省いた軽い版へ切り替える
  async lighten() {
    this.lite = true; const g = this.g, p = g.createProgram(), sh = [S.VS, S.FS({ ssr: 0, ao: 4, sh: 5, ani: 1 })].map((t, i) => { const s = g.createShader(i ? g.FRAGMENT_SHADER : g.VERTEX_SHADER); g.shaderSource(s, t); g.compileShader(s); g.attachShader(p, s); return s; }); g.linkProgram(p);
    if (this.par) while (!g.getProgramParameter(p, this.par.COMPLETION_STATUS_KHR)) await new Promise(r => setTimeout(r, 50)); if (!g.getProgramParameter(p, g.LINK_STATUS)) { console.warn(g.getShaderInfoLog(sh[1])); return; }
    const u = {}; for (let i = 0, c = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i < c; i++) { const a = g.getActiveUniform(p, i); u[a.name] = [g.getUniformLocation(p, a.name), a.type]; } this.P.main = { p, u };
  }
  noise() { const g = this.g, n = 256, d = new Uint8Array(n * n * 4); let s = 1234567; for (let i = 0; i < d.length; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; d[i] = s >> 16 & 255; } this.noi = g.createTexture(); g.bindTexture(g.TEXTURE_2D, this.noi); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, n, n, 0, g.RGBA, g.UNSIGNED_BYTE, d); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); if (this.an) g.texParameterf(g.TEXTURE_2D, this.an.TEXTURE_MAX_ANISOTROPY_EXT, 8); }
  // 文字盤の印刷と彫刻文字
  art() {
    const g = this.g, S0 = this.mobile ? 3072 : 4096, c = document.createElement('canvas'); c.width = c.height = S0; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, S0, S0); x.fillStyle = x.strokeStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; const TAU = PI * 2;
    const at = (cx, cy, mm, f) => { x.save(); x.beginPath(); x.rect((cx - .25) * S0, (cy - .25) * S0, S0 / 2, S0 / 2); x.clip(); x.translate(cx * S0, cy * S0); x.scale(S0 * .5 / mm, S0 * .5 / mm); f(); x.restore(); };
    const ring = (r, w) => { x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); }, tick = (a, r0, r1, w) => { x.lineWidth = w; x.beginPath(); x.moveTo(r0 * sin(a), -r0 * cos(a)); x.lineTo(r1 * sin(a), -r1 * cos(a)); x.stroke(); };
    const arc = (s, r, a0, step, size, font, flip) => { x.font = `${font} ${size}px Georgia,"Times New Roman",serif`; const n = [...s]; let ws = n.map(q => x.measureText(q).width + step), tot = ws.reduce((a, b) => a + b, 0), a = a0 - (flip ? -1 : 1) * tot / r / 2; n.forEach((q, i) => { const h = ws[i] / r / 2 * (flip ? -1 : 1); a += h; x.save(); x.rotate(a); x.translate(0, -r); if (flip) x.rotate(PI); x.fillText(q, 0, 0); x.restore(); a += h; }); };
    at(.25, .25, 42, () => { // 分の目盛りは樽型の窓に沿わせる
      const hit = (a, d) => { const u = [sin(a), cos(a)]; let lo = 5, hi = 24; for (let i = 0; i < 34; i++) { const r = (lo + hi) / 2; TD([u[0] * r, u[1] * r]) < d ? lo = r : hi = r; } return [u[0] * lo, -u[1] * lo]; };
      const loop = (d, w) => { x.lineWidth = w; x.beginPath(); for (let i = 0; i <= 360; i++) x.lineTo(...hit(i * TAU / 360, d)); x.stroke(); }; loop(.34, .06); loop(.88, .06);
      for (let i = 0; i < 60; i++) { x.lineWidth = i % 5 ? .075 : .24; x.beginPath(); x.moveTo(...hit(i * TAU / 60, .34)); x.lineTo(...hit(i * TAU / 60, .88)); x.stroke(); }
      x.translate(0, 7.6); ring(3.42, .03); ring(3.72, .03); for (let i = 0; i < 60; i++) tick(i * TAU / 60, 3.42, i % 5 ? 3.72 : 3.86, i % 5 ? .03 : .075); });
    at(.25, .75, 38, () => { const a = -56 * PI / 180; arc('SEVENTEEN JEWELS', 10.75, a, .13, .82, '600'); arc('18 000 A/h', 9.5, a, .10, .68, 'italic'); });
    at(.75, .75, 38, () => { arc('MANUAL WINDING  ·  SEVENTEEN JEWELS  ·  18 000 A/h', 16.35, 0, .30, 1.18, '600'); arc('SAPPHIRE CRYSTAL  ·  40 × 50 mm  ·  LEVER ESCAPEMENT', 16.35, PI, .20, 1.10, '600', true); });
    this.artT = g.createTexture(); g.bindTexture(g.TEXTURE_2D, this.artT); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.R8, g.RED, g.UNSIGNED_BYTE, c); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); if (this.an) g.texParameterf(g.TEXTURE_2D, this.an.TEXTURE_MAX_ANISOTROPY_EXT, 8); c.width = c.height = 1;
  }
  use(n) { this.cur = this.P[n]; this.g.useProgram(this.cur.p); return this; }
  set(o) {
    const g = this.g; for (const k in o) { const u = this.cur.u[k]; if (!u) continue; const v = o[k]; switch (u[1]) {
      case g.FLOAT: g.uniform1f(u[0], v); break; case g.FLOAT_VEC2: g.uniform2fv(u[0], v); break; case g.FLOAT_VEC3: g.uniform3fv(u[0], v); break; case g.FLOAT_VEC4: g.uniform4fv(u[0], v); break; case g.INT: g.uniform1i(u[0], v); break; case g.INT_VEC3: g.uniform3iv(u[0], v); break; case g.FLOAT_MAT3: g.uniformMatrix3fv(u[0], false, v); break; case g.FLOAT_MAT4: g.uniformMatrix4fv(u[0], false, v); break;
      case g.SAMPLER_2D: case g.SAMPLER_CUBE: { const un = UNIT[k]; g.activeTexture(g.TEXTURE0 + un); g.bindTexture(u[1] === g.SAMPLER_2D ? g.TEXTURE_2D : g.TEXTURE_CUBE_MAP, v); g.uniform1i(u[0], un); break; } } } return this;
  }
  full(f, w, h) { const g = this.g; g.bindFramebuffer(g.FRAMEBUFFER, f); g.viewport(0, 0, w, h); g.bindVertexArray(this.vao0); g.drawArrays(g.TRIANGLES, 0, 3); }
  makeEnv() {
    const g = this.g, F = [[0, 0, -1, 0, -1, 0, 1, 0, 0], [0, 0, 1, 0, -1, 0, -1, 0, 0], [1, 0, 0, 0, 0, 1, 0, 1, 0], [1, 0, 0, 0, 0, -1, 0, -1, 0], [1, 0, 0, 0, -1, 0, 0, 0, 1], [-1, 0, 0, 0, -1, 0, 0, 0, -1]];
    g.disable(g.DEPTH_TEST); g.disable(g.BLEND); g.disable(g.CULL_FACE);
    const go = (t, l, n) => F.forEach((m, i) => { g.bindFramebuffer(g.FRAMEBUFFER, this.fboE); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_CUBE_MAP_POSITIVE_X + i, t, l); this.set({ uFace: m }); this.full(this.fboE, n, n); });
    this.use('env').set({ uMode: this.mode }); go(this.envSrc, 0, 256); g.bindTexture(g.TEXTURE_CUBE_MAP, this.envSrc); g.generateMipmap(g.TEXTURE_CUBE_MAP);
    this.use('env').set({ uMode: this.mode }); go(this.envTex, 0, 256); this.use('pref').set({ uSrc: this.envSrc }); for (let l = 1; l < 7; l++) { this.set({ uR: l / 7 + .02 }); go(this.envTex, l, 256 >> l); }
    this.envMode = this.mode;
  }
  resize() {
    const g = this.g, cw = this.cv.clientWidth, ch = this.cv.clientHeight, dpr = min(window.devicePixelRatio || 1, 2); let W = cw * dpr, H = ch * dpr; const s = min(1, Math.sqrt(this.q.maxPx / (W * H))); W = max(2, round(W * s)); H = max(2, round(H * s)); if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; }
    const w = max(2, round(W * this.scale / 2) * 2), h = max(2, round(H * this.scale / 2) * 2); if (w === this.w && h === this.h) return; this.w = w; this.h = h;
    if (this.R) { for (const t of this.R.t) g.deleteTexture(t); for (const f of this.R.f) g.deleteFramebuffer(f); g.deleteRenderbuffer(this.R.rb); }
    const R = this.R = { t: [], f: [] }, T = (W, H, fl = g.LINEAR) => { const t = this.tex(g.RGBA16F, W, H, fl); R.t.push(t); return t; }, B = (t, d) => { const f = this.fbo(t, d); R.f.push(f); return f; };
    R.rb = g.createRenderbuffer(); g.bindRenderbuffer(g.RENDERBUFFER, R.rb); g.renderbufferStorage(g.RENDERBUFFER, g.DEPTH_COMPONENT24, w, h);
    R.dep = T(w, h, g.NEAREST); R.depF = B(R.dep, R.rb); R.col = T(w, h); R.colF = B(R.col, R.rb); R.his = [T(w, h), T(w, h)]; R.hisF = R.his.map(t => B(t)); R.d0 = T(w / 2, h / 2); R.d0F = B(R.d0); R.d1 = T(w / 2, h / 2); R.d1F = B(R.d1); R.out = T(w, h); R.outF = B(R.out);
    R.bl = []; let bw = w, bh = h; for (let i = 0; i < 6; i++) { bw = max(2, bw >> 1); bh = max(2, bh >> 1); const t = T(bw, bh); R.bl.push({ t, f: B(t), w: bw, h: bh }); } this.reset = 2;
  }
  offset(p) { const e = this.explode, z = p.dz || 0; if (e <= 0) return 0; const s = .55, o = z > 0 ? 1 - z / 119 : 1 - z / -30, t = min(1, max(0, e * (1 + s) - s * o)); return t * t * (3 - 2 * t); }
  lifted(id) { return this.lift && this.lift.get(id) || 0; }
  model(p, k, s, da = 0) {
    const e = this.offset(p), a = p.a(k) + da, c = cos(a), n = sin(a), L = this.lifted(p.id), E3 = L * L * (3 - 2 * L) * 15; let x = p.x, y = p.y, z = p.dz * e + (p.z || 0); if (p.dx) x += p.dx * this.exEase + E3; else z += p.dz < 0 || p.id === 'strap' || p.id === 'case' ? -E3 : E3;
    if (p.ax) return [1, 0, 0, 0, 0, c, n, 0, 0, -n, c, 0, x, y, z, 1];
    let A = c, B = n; if (s && s.spin) { const q = a + k[s.spin]; A = cos(q); B = sin(q); } if (s && s.off) { x += s.off[0] * cos(a + s.off[1]); y += s.off[0] * sin(a + s.off[1]); }
    return [A, B, 0, 0, -B, A, 0, 0, 0, 0, 1, 0, x, y, z, 1];
  }
  camera(c, asp) {
    const fv = asp < 1 ? 2 * Math.atan(tan(c.fov * PI / 360) / asp) : c.fov * PI / 180, d = c.d, f = Q.rot(c.q, [0, 0, 1]), eye = V.add(c.t, f, d), r = Q.rot(c.q, [1, 0, 0]), u = Q.rot(c.q, [0, 1, 0]); const n = max(.6, min(6, d * .04)), fr = 1400, y = 1 / tan(fv / 2), x = y / asp;
    const view = new Float32Array([r[0], u[0], f[0], 0, r[1], u[1], f[1], 0, r[2], u[2], f[2], 0, -V.dot(r, eye), -V.dot(u, eye), -V.dot(f, eye), 1]), P = new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, -(c.shift || 0), -(fr + n) / (fr - n), -1, 0, 0, -2 * fr * n / (fr - n), 0]);
    return { eye, view, P, VP: mul(P, view), shift: c.shift || 0, fwd: f.map(q => -q), Vz: [-f[0], -f[1], -f[2], V.dot(f, eye)], y, r, u };
  }
  visible(g, m, cam, pass) {
    const [x, y, z] = g.bc, w = [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
    if (pass === 'sh') { const L = this.shU.LVP, k = 1 + g.br / this.shU.half; return abs(L[0] * w[0] + L[4] * w[1] + L[8] * w[2] + L[12]) < k && abs(L[1] * w[0] + L[5] * w[1] + L[9] * w[2] + L[13]) < k; }
    const d = V.sub(w, cam.eye), dep = V.dot(d, cam.fwd); if (dep < -g.br) return false; const px = cam.P[0], py = cam.P[5];
    return abs(V.dot(d, cam.r) * px) < max(dep, 0) + g.br * hypot(px, 1) && abs(V.dot(d, cam.u) * py + cam.shift * dep) < max(dep, 0) + g.br * hypot(py, 1.4);
  }
  drawParts(cam, pass) {
    const g = this.g, k = this.k; let li = this.fr;
    this.parts.forEach((p, i) => {
      const L = this.lifted(p.id); if (this.hide && this.hide.has(p.id) || L >= 1 || L > .6 && pass === 'sh' || L > .3 && pass === 'pick') return; if (pass !== 'sh') this.set({ uDis: max(0, (L - .45) / .55), uDim: this.focus && p.id !== this.focus ? 1 - this.dim * (this.near && this.near.includes(p.id) ? .38 : 1) : 1 }); if (pass === 'sh' && p.id === 'strap') return;
      p.subs.forEach((s, j) => {
        if (cam && pass !== 'pick' && !this.visible(s.g, this.model(p, k, s), cam, pass)) return;
        const K = pass !== 'sh' && pass !== 'pick' ? p.K || 1 : 1;
        if (pass === 'main') { const m = s.mat; this.set({ uF0: m.f0, uDif: m.dif, uRough: m.rough, uFin: m.fin, uFp: m.fp }); if (m === MAT.leather) this.set({ uFp: m.fp }); }
        if (pass === 'pick') this.set({ uId: i + 1 });
        g.bindVertexArray(s.g.a);
        for (let q = 0; q < K; q++) { this.set({ uM: this.model(p, k, s, K > 1 ? p.da * ((q + this.jit) / K - .5) : 0), uBl: [q, K, this.fr] }); g.drawElements(g.TRIANGLES, s.g.n, g.UNSIGNED_INT, 0); }
      });
    });
  }
  frame(o) {
    // o: {cam, T, dT(1フレームで進む時計の秒), spin(照明の回転), t(経過秒), fade}
    const g = this.g; this.resize(); const R = this.R, w = this.w, h = this.h, asp = this.cv.width / this.cv.height, L = MODES[this.mode]; if (this.envMode !== this.mode) this.makeEnv();
    this.exEase = this.explode; const ko = o.ko || {}; ko.unscrew = this.lifted('screw') * 26; kinematics(o.T, this.k, o.Tb, o.fast, ko);
    // 残像: シャッターが開いている間に回る角度を求め、細かく分けて重ねる
    const k2 = this.k2 = kinematics(o.T + o.dT * .6, this.k2 || {}, o.Tb + o.dTb * .8, o.fast, { ...ko, wind: (ko.wind || 0) + (o.dW || 0) * .6 }); this.jit = this.fr * .618034 % 1;
    for (const p of this.parts) { if (!p.pitch) continue; let d = p.a(k2) - p.a(this.k); d = max(-6.283, min(6.283, d)); p.da = d; p.K = max(1, min(p.fine ? this.q.bl + 2 : this.q.bl, ceil(abs(d) / (p.pitch * .4)))); }
    hairCurve(this.k.balance, this.hair.p); this.dynUpdate(this.hair, .028); springCurve(this.main.p, this.k.barrel, o.wd || 0); this.dynUpdate(this.main, .065);
    const c = o.cam, cam = this.camera(c, asp), n = this.fr % 16 + 1, hal = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = floor(i / b); } return r - .5; }, jx = hal(n, 2) * 2 / w, jy = hal(n, 3) * 2 / h;
    const Pj = cam.P.slice(); Pj[8] += jx; Pj[9] += jy; const VPj = mul(Pj, cam.view), IVP = inv(cam.VP), prev = this.prevVP && this.reset <= 0 ? this.prevVP : cam.VP;
    const a = o.spin, b = o.spin2 || 0, ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b), Er = [cb, sa * sb, -ca * sb, 0, ca, sa, sb, -sa * cb, ca * cb]; const ld0 = V.norm(L.ld), ld = V.norm([Er[0] * ld0[0] + Er[1] * ld0[1] + Er[2] * ld0[2], Er[3] * ld0[0] + Er[4] * ld0[1] + Er[5] * ld0[2], Er[6] * ld0[0] + Er[7] * ld0[1] + Er[8] * ld0[2]]);
    // 影
    const e = this.explode, half = min(28 + e * 62, max(8, c.fit * 1.9)), rng = 420, X = V.norm(V.cross([0, 1, 0], ld)), Yv = V.cross(ld, X), ct = c.t, le = V.add(ct, ld, 200), LVP = mul(new Float32Array([1 / half, 0, 0, 0, 0, 1 / half, 0, 0, 0, 0, -2 / rng, 0, 0, 0, -1, 1]), new Float32Array([X[0], Yv[0], ld[0], 0, X[1], Yv[1], ld[1], 0, X[2], Yv[2], ld[2], 0, -V.dot(X, le), -V.dot(Yv, le), -V.dot(ld, le), 1]));
    g.disable(g.BLEND); g.enable(g.DEPTH_TEST); g.depthMask(true); g.depthFunc(g.LESS); g.disable(g.CULL_FACE);
    // 影は shStep フレームごとに描き直す
    if (this.reset > 0 || !this.shU || this.fr % (this.shStep || 1) === 0) { this.shU = { LVP, half }; g.bindFramebuffer(g.FRAMEBUFFER, this.shF); g.viewport(0, 0, this.q.sm, this.q.sm); g.clear(g.DEPTH_BUFFER_BIT); this.use('sh').set({ uVP: LVP }); this.drawParts(cam, 'sh'); }
    const sU = this.shU;
    const base = { uVP: VPj, uPrevVP: prev, uLVP: sU.LVP, uEye: cam.eye, uLd: ld, uLc: L.lc, uVz: cam.Vz, uLp: [2.0 / (2 * sU.half), rng * L.soft / (2 * sU.half), .035 / rng, 1.3 / this.q.sm], uEr: Er, uRes: [w, h], uFr: this.fr, uCup: 1 - min(1, e * 6), uCx: cam.r, uCy: cam.u, uPj: [Pj[0], Pj[5], Pj[8], Pj[9]], uAmb: L.amb, uCz: 0, uDep: R.dep, uPrev: R.his[this.fr & 1 ^ 1], uSh: this.shT, uNoi: this.noi, uArt: this.artT, uEnv: this.envTex };
    // 奥行き → 本描画
    g.enable(g.CULL_FACE); g.cullFace(g.BACK); g.bindFramebuffer(g.FRAMEBUFFER, R.depF); g.viewport(0, 0, w, h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); this.use('pre').set(base); this.drawParts(cam, 'pre');
    g.disable(g.DEPTH_TEST); g.disable(g.CULL_FACE); this.use('bg').set({ uIVP: IVP, uEye: cam.eye, uEr: Er, uEnv: this.envTex, uMode: this.mode, uAsp: asp }); this.full(R.colF, w, h);
    g.enable(g.DEPTH_TEST); g.enable(g.CULL_FACE); g.depthFunc(g.LEQUAL); g.depthMask(false); this.use('main').set(base); this.drawParts(cam, 'main');
    if (!o.noGlass && !(this.hide && this.hide.has('crystal'))) { g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); this.use('glass').set(base); for (const p of this.glassParts) { const L = this.lifted(p.id === 'backcrystal' ? 'caseback' : p.id); if (L >= 1) continue; g.bindVertexArray(p.g.a); this.set({ uGl: 1 - L }); this.set({ uM: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, p.dz * this.offset(p) + L * L * (3 - 2 * L) * (p.dz < 0 ? -15 : 15), 1] }); g.cullFace(g.FRONT); g.drawElements(g.TRIANGLES, p.g.n, g.UNSIGNED_INT, 0); g.cullFace(g.BACK); g.drawElements(g.TRIANGLES, p.g.n, g.UNSIGNED_INT, 0); } g.disable(g.BLEND); }
    g.disable(g.DEPTH_TEST); g.disable(g.CULL_FACE); g.depthMask(true);
    // 後処理
    const cu = this.fr & 1; this.use('taa').set({ uCur: R.col, uHis: R.his[cu ^ 1], uDep: R.dep, uIVP: IVP, uPrevVP: prev, uEye: cam.eye, uRes: [w, h], uRst: this.reset > 0 ? 1 : 0, uVz: cam.Vz }); this.full(R.hisF[cu], w, h); const img = R.his[cu];
    const foc = max(1, c.d + (c.foc || 0)), len = [foc, c.ap * h / 1000, min(30, h / 46)]; this.use('dofp').set({ uCol: img, uDep: R.dep, uRes: [w, h], uLens: len }); this.full(R.d0F, w / 2, h / 2); this.use('dof').set({ uSrc: R.d0, uRes: [w / 2, h / 2], uMax: len[2] / 2 }); this.full(R.d1F, w / 2, h / 2); this.use('mix').set({ uCol: img, uBlr: R.d1 }); this.full(R.outF, w, h);
    let src = R.out, sw = w, sh = h; this.use('down'); R.bl.forEach((m, i) => { this.set({ uSrc: src, uPx: [1 / sw, 1 / sh], uFirst: i ? 0 : 1 }); this.full(m.f, m.w, m.h); src = m.t; sw = m.w; sh = m.h; });
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); this.use('up'); for (let i = 5; i > 0; i--) { this.set({ uSrc: R.bl[i].t, uPx: [1 / R.bl[i].w, 1 / R.bl[i].h], uK: .9 }); this.full(R.bl[i - 1].f, R.bl[i - 1].w, R.bl[i - 1].h); } g.disable(g.BLEND);
    const ai = this.aeN ^= 1; this.use('ae').set({ uCol: R.out, uAE: this.aeT[ai ^ 1], uRate: this.reset > -2 || o.cut ? 1 : .045 }); this.full(this.aeF[ai], 1, 1);
    this.use('fin').set({ uAE: this.aeT[ai], uCol: R.out, uBlm: R.bl[0].t, uRes: [w, h], uExp: L.exp, uFr: this.fr, uFade: o.fade ?? 1, uAsp: asp }); this.full(null, this.cv.width, this.cv.height);
    if (!o.noDust) { g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); this.use('dust').set({ uVP: cam.VP, uVz: cam.Vz, uLens: [len[0], len[1] * this.cv.height / h, 0], uT: o.t, uPx: this.cv.height / 1000 * 1.6, uTint: L.dust.map(q => q * .55 * (o.fade ?? 1)) }); g.bindVertexArray(this.dustV); g.drawArrays(g.POINTS, 0, this.dustN); g.disable(g.BLEND); }
    this.prevVP = cam.VP; this.reset--; this.fr++; this.cam = cam; this.asp = asp;
  }
  pick(u, v) { // 画面上の点(0..1)にある部品
    const g = this.g, n = 256; if (!this.pkF) { this.pkT = this.tex(g.RGBA8, n, n, g.NEAREST); this.pkR = g.createRenderbuffer(); g.bindRenderbuffer(g.RENDERBUFFER, this.pkR); g.renderbufferStorage(g.RENDERBUFFER, g.DEPTH_COMPONENT24, n, n); this.pkF = this.fbo(this.pkT, this.pkR); }
    // 触れた点の周りだけを拡大して描く
    const z = 24, S2 = new Float32Array([z, 0, 0, 0, 0, z, 0, 0, 0, 0, 1, 0, -(u * 2 - 1) * z, (v * 2 - 1) * z, 0, 1]), VP = mul(S2, this.cam.VP);
    g.bindFramebuffer(g.FRAMEBUFFER, this.pkF); g.viewport(0, 0, n, n); g.clearColor(0, 0, 0, 0); g.enable(g.DEPTH_TEST); g.depthMask(true); g.depthFunc(g.LESS); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); this.use('pick').set({ uVP: VP }); this.drawParts(null, 'pick'); const px = new Uint8Array(n * n * 4); g.readPixels(0, 0, n, n, g.RGBA, g.UNSIGNED_BYTE, px); g.disable(g.DEPTH_TEST);
    let best = 0, bd = 1e9; for (let y = 0; y < n; y += 2) for (let x = 0; x < n; x += 2) { const i = px[(y * n + x) * 4]; if (!i) continue; const d = (x - n / 2) ** 2 + (y - n / 2) ** 2; if (d < bd) { bd = d; best = i; } } return best && bd < (n * .3) ** 2 ? best - 1 : -1;
  }
  world(p) { return [p.x, p.y, p.dz * this.offset(p)]; }
  screen(q) { const m = this.cam.VP, w = m[3] * q[0] + m[7] * q[1] + m[11] * q[2] + m[15]; return [(m[0] * q[0] + m[4] * q[1] + m[8] * q[2] + m[12]) / w * .5 + .5, .5 - (m[1] * q[0] + m[5] * q[1] + m[9] * q[2] + m[13]) / w * .5, w]; }
}
const UNIT = { uDep: 0, uPrev: 1, uSh: 2, uNoi: 3, uArt: 4, uEnv: 5, uSrc: 6, uCur: 6, uHis: 7, uCol: 6, uBlr: 7, uBlm: 7, uAE: 8 };
const mobileCount = m => m ? 110 : 220;
