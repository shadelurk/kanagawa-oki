// 形状づくり: すべての部品を数式から生成する（単位 mm、正面が +z、12時が +y）
export const TAU = Math.PI * 2, RAD = Math.PI / 180;
const { sin, cos, tan, atan2, acos, sqrt, abs, min, max, hypot, PI, ceil, floor } = Math;

export class Mesh {
  constructor() { this.v = []; this.i = []; }
  get n() { return this.v.length / 7; }
  vert(x, y, z, a, b, c, k) { this.v.push(x, y, z, a, b, c, k); return this.n - 1; }
  tri(a, b, c) { this.i.push(a, b, c); }
  quad(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  // 他の形を変換して取り込む
  add(m, f = null) {
    const o = this.n, v = m.v;
    for (let q = 0; q < v.length; q += 7) {
      let p = [v[q], v[q + 1], v[q + 2]], n = [v[q + 3], v[q + 4], v[q + 5]];
      if (f) { p = f(p, 1); n = f(n, 0); }
      this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], v[q + 6]);
    }
    for (const t of m.i) this.i.push(t + o);
    return this;
  }
}
export const move = (x, y, z = 0) => (p, w) => w ? [p[0] + x, p[1] + y, p[2] + z] : p;
export const spin = a => { const c = cos(a), s = sin(a); return p => [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]]; };
export const both = (f, g) => (p, w) => g(f(p, w), w);
// z軸の形を、中心から外向き（角度 a）に寝かせる
export const radial = (a, r, z) => (p, w) => {
  const c = cos(a), s = sin(a), X = p[2] + (w ? r : 0), Y = p[0], Z = p[1] + (w ? z : 0);
  return [X * c - Y * s, X * s + Y * c, Z];
};

// ---- 平面図形の三角形分割（耳切り法、穴はつないで一筆にする） ----
const area = p => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return a / 2; };
const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
function triangulate(loops) {
  const pts = [], rings = loops.map(l => l.map(p => (pts.push(p), pts.length - 1)));
  const outer = [], holes = [];
  rings.forEach((r, i) => (area(loops[i]) > 0 ? outer : holes).push(r));
  const out = [];
  const inside = (p, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = pts[r[i]], b = pts[r[j]]; if (a[1] > p[1] !== b[1] > p[1] && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  // 入れ子になった輪郭では、穴をいちばん内側の外周に結び付ける
  const size = new Map(outer.map(o => [o, area(o.map(i => pts[i]))])), owner = h => { let b = null; for (const o of outer) if (inside(pts[h[0]], o) && (!b || size.get(o) < size.get(b))) b = o; return b; };
  for (const o of outer) {
    let ring = o.slice();
    const mine = holes.filter(h => owner(h) === o).map(h => {
      let m = 0; h.forEach((q, i) => { if (pts[q][0] > pts[h[m]][0]) m = i; });
      return [...h.slice(m), ...h.slice(0, m)];
    }).sort((a, b) => pts[b[0]][0] - pts[a[0]][0]);
    for (const h of mine) {
      const P = pts[h[0]]; let best = -1, bx = 1e9, n = ring.length;
      for (let i = 0; i < n; i++) {
        const a = pts[ring[i]], b = pts[ring[(i + 1) % n]];
        if (a[1] <= P[1] && b[1] >= P[1] && a[1] !== b[1]) {
          const x = a[0] + (P[1] - a[1]) / (b[1] - a[1]) * (b[0] - a[0]);
          if (x >= P[0] - 1e-9 && x < bx) { bx = x; best = a[0] > b[0] ? i : (i + 1) % n; }
        }
      }
      if (best < 0) continue;
      const M = [bx, P[1]], Q = pts[ring[best]]; let bt = 1e9;
      const t3 = cross(P, M, Q) > 0 ? [P, M, Q] : [P, Q, M];
      for (let i = 0; i < n; i++) {
        const c = pts[ring[i]]; if (i === best) continue;
        if (cross(t3[0], t3[1], c) >= 0 && cross(t3[1], t3[2], c) >= 0 && cross(t3[2], t3[0], c) >= 0) {
          const pr = pts[ring[(i + n - 1) % n]], nx = pts[ring[(i + 1) % n]];
          if (cross(pr, c, nx) >= 0 && !(c[0] === Q[0] && c[1] === Q[1])) continue;
          const tn = abs(c[1] - P[1]) / (abs(c[0] - P[0]) + 1e-9); if (tn < bt) { bt = tn; best = i; }
        }
      }
      ring.splice(best + 1, 0, ...h, h[0], ring[best]);
    }
    const n = ring.length, nx = ring.map((_, i) => (i + 1) % n), pv = ring.map((_, i) => (i + n - 1) % n);
    const P = i => pts[ring[i]], refl = new Set();
    const isR = i => cross(P(pv[i]), P(i), P(nx[i])) <= 1e-12;
    for (let i = 0; i < n; i++) if (isR(i)) refl.add(i);
    const ear = i => {
      const a = P(pv[i]), b = P(i), c = P(nx[i]); if (cross(a, b, c) <= 1e-12) return false;
      const x0 = min(a[0], b[0], c[0]), x1 = max(a[0], b[0], c[0]), y0 = min(a[1], b[1], c[1]), y1 = max(a[1], b[1], c[1]);
      for (const r of refl) {
        const p = P(r); if (p[0] < x0 || p[0] > x1 || p[1] < y0 || p[1] > y1) continue;
        if (p === a || p === b || p === c) continue;
        if (cross(a, b, p) >= 0 && cross(b, c, p) >= 0 && cross(c, a, p) >= 0) return false;
      }
      return true;
    };
    let left = n, i = 0, stall = 0;
    while (left > 3 && stall <= left) {
      if (ear(i)) {
        out.push(ring[pv[i]], ring[i], ring[nx[i]]);
        const a = pv[i], b = nx[i]; nx[a] = b; pv[b] = a; refl.delete(i); left--; stall = 0;
        for (const q of [a, b]) isR(q) ? refl.add(q) : refl.delete(q);
        i = nx[b];
      } else {
        i = nx[i]; stall++;
        if (stall === left) { // 行き詰まったら、最も小さい出っ張りを切り落とす
          let bi = i, ba = 1e9, q = i; for (let c = 0; c < left; c++, q = nx[q]) { const s = cross(P(pv[q]), P(q), P(nx[q])), v = s > 0 ? s : -s * 1e-3 + (s < -1e-7 ? 1e6 : 0); if (v < ba) { ba = v; bi = q; } }
          i = bi; const a = pv[i], b = nx[i]; if (cross(P(a), P(i), P(b)) > 0) out.push(ring[a], ring[i], ring[b]);
          nx[a] = b; pv[b] = a; refl.delete(i); left--; stall = 0; for (const e of [a, b]) isR(e) ? refl.add(e) : refl.delete(e); i = b;
        }
      }
    }
    out.push(ring[pv[i]], ring[i], ring[nx[i]]);
  }
  return { pts, tris: out };
}

// ---- 輪郭に厚みと面取りを付ける。k: 0=表面 1=面取り 2=側面 3=裏面 ----
export function prism(loops, z0, z1, bev = 0, bevB = 0, m = new Mesh(), crease = 32) {
  const cc = cos(crease * RAD), top = [], bot = [];
  for (const L of loops) {
    const p = L.p || L, n = p.length, en = [];
    for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; en.push([(b[1] - a[1]) / l, -(b[0] - a[0]) / l]); }
    const ns = [], ne = [], mt = [];
    for (let i = 0; i < n; i++) {
      const a = en[(i + n - 1) % n], b = en[i], d = a[0] * b[0] + a[1] * b[1];
      if (L.n) { ns[i] = ne[i] = L.n[i]; mt[i] = L.n[i]; }
      else {
        const s = [a[0] + b[0], a[1] + b[1]], l = hypot(...s) || 1, q = min(1 / max(1 + d, .35), 1.6);
        mt[i] = [s[0] * q, s[1] * q];
        if (d > cc) ns[i] = ne[i] = [s[0] / l, s[1] / l]; else { ne[i] = a; ns[i] = b; }
      }
    }
    const slide = b => p.map((q, i) => { let x = q[0] - mt[i][0] * b, y = q[1] - mt[i][1] * b; if (loops.f && b) for (let s = 0; s < 4; s++) { const e = .002, v = loops.f([x, y]), gx = (loops.f([x + e, y]) - v) / e, gy = (loops.f([x, y + e]) - v) / e, l = hypot(gx, gy) || 1, d = max(-b, min(b, (v + b) / l)); if (abs(d) < 1e-4) break; x -= gx / l * d; y -= gy / l * d; } return [x, y]; });
    const T = slide(bev), B = bevB ? slide(bevB) : p;
    top.push(T); bot.push(B);
    const h = Math.SQRT1_2;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = ns[i], b = ne[j], P = p[i], Q = p[j];
      m.quad(m.vert(P[0], P[1], z0 + bevB, a[0], a[1], 0, 2), m.vert(Q[0], Q[1], z0 + bevB, b[0], b[1], 0, 2), m.vert(Q[0], Q[1], z1 - bev, b[0], b[1], 0, 2), m.vert(P[0], P[1], z1 - bev, a[0], a[1], 0, 2));
      if (bev) m.quad(m.vert(P[0], P[1], z1 - bev, a[0] * h, a[1] * h, h, 1), m.vert(Q[0], Q[1], z1 - bev, b[0] * h, b[1] * h, h, 1), m.vert(T[j][0], T[j][1], z1, b[0] * h, b[1] * h, h, 1), m.vert(T[i][0], T[i][1], z1, a[0] * h, a[1] * h, h, 1));
      if (bevB) m.quad(m.vert(B[i][0], B[i][1], z0, a[0] * h, a[1] * h, -h, 1), m.vert(B[j][0], B[j][1], z0, b[0] * h, b[1] * h, -h, 1), m.vert(Q[0], Q[1], z0 + bevB, b[0] * h, b[1] * h, -h, 1), m.vert(P[0], P[1], z0 + bevB, a[0] * h, a[1] * h, -h, 1));
    }
  }
  const cap = (ls, z, s) => {
    const { pts, tris } = triangulate(ls), o = m.n; if (globalThis.__chk) globalThis.__chk(ls, pts, tris);
    for (const q of pts) m.vert(q[0], q[1], z, 0, 0, s, s > 0 ? 0 : 3);
    for (let i = 0; i < tris.length; i += 3) s > 0 ? m.tri(o + tris[i], o + tris[i + 1], o + tris[i + 2]) : m.tri(o + tris[i], o + tris[i + 2], o + tris[i + 1]);
  };
  const ls = (b, d) => loops.f && b ? loops.inset(b).map(l => l.p) : d; cap(ls(bev, top), z1, 1); cap(ls(bevB, bot), z0, -1);
  return m;
}

// ---- 距離関数から滑らかな輪郭を取り出す ----
export const sd = {
  circle: (x, y, r) => p => hypot(p[0] - x, p[1] - y) - r,
  ring: (x, y, a, b) => p => { const d = hypot(p[0] - x, p[1] - y); return max(d - b, a - d); },
  cap: (a, b, r, r2 = r) => { const vx = b[0] - a[0], vy = b[1] - a[1], l = vx * vx + vy * vy; return p => { const t = min(1, max(0, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / l)); return hypot(p[0] - a[0] - vx * t, p[1] - a[1] - vy * t) - (r + (r2 - r) * t); }; },
  // 円弧の帯（角度は度、反時計回り）
  arc: (R, w, a0, a1, cx = 0, cy = 0) => { const am = (a0 + a1) / 2 * RAD, ha = (a1 - a0) / 2 * RAD; return p => { const x = p[0] - cx, y = p[1] - cy; let d = atan2(y, x) - am; d -= TAU * Math.round(d / TAU); if (abs(d) <= ha) return abs(hypot(x, y) - R) - w; const e = am + Math.sign(d) * ha; return hypot(x - R * cos(e), y - R * sin(e)) - w; }; },
  box: (x, y, w, h, a = 0, r = 0) => { const c = cos(a), s = sin(a); return p => { const u = p[0] - x, v = p[1] - y, X = abs(u * c + v * s) - w + r, Y = abs(-u * s + v * c) - h + r; return hypot(max(X, 0), max(Y, 0)) + min(max(X, Y), 0) - r; }; },
  poly: q => p => { let d = 1e9, s = 1; for (let i = 0, j = q.length - 1; i < q.length; j = i++) { const e = [q[j][0] - q[i][0], q[j][1] - q[i][1]], w = [p[0] - q[i][0], p[1] - q[i][1]], t = min(1, max(0, (w[0] * e[0] + w[1] * e[1]) / (e[0] * e[0] + e[1] * e[1]))); d = min(d, hypot(w[0] - e[0] * t, w[1] - e[1] * t)); const a = p[1] >= q[i][1], b = p[1] < q[j][1], c = e[0] * w[1] > e[1] * w[0]; if ((a && b && c) || (!a && !b && !c)) s = -s; } return s * d; },
  or: (...f) => p => { let d = 1e9; for (const g of f) d = min(d, g(p)); return d; },
  and: (...f) => p => { let d = -1e9; for (const g of f) d = max(d, g(p)); return d; },
  not: (a, ...f) => p => { let d = a(p); for (const g of f) d = max(d, -g(p)); return d; },
  smooth: (k, ...f) => p => { let d = 1e9; for (const g of f) { const b = g(p), h = max(k - abs(d - b), 0) / k; d = min(d, b) - h * h * k / 4; } return d; },
  // 角の丸い引き算
  cut: (k, a, ...f) => p => { let d = a(p); for (const g of f) { const b = -g(p), h = max(k - abs(d - b), 0) / k; d = max(d, b) + h * h * k / 4; } return d; },
  // n本の腕を残した窓（rは外、qは内、wは腕の半幅）
  spokes: (n, q, r, w, rot = 0, k = .35) => p => { const d = hypot(p[0], p[1]); let a = atan2(p[1], p[0]) - rot; const s = TAU / n; a -= s * Math.round(a / s); const e = d * abs(sin(a)); const x = [d - r, q - d, w - e]; let m = x[0]; for (const b of [x[1], x[2]]) { const h = max(k - abs(m - b), 0) / k; m = max(m, b) + h * h * k / 4; } return m; },
  at: (f, x, y) => p => f([p[0] - x, p[1] - y]),
};
export function contour(f0, box, step, tol = step * .025, iso = 0, grid = null) {
  const f = iso ? p => f0(p) + iso : f0;
  const [x0, y0, x1, y1] = box, nx = ceil((x1 - x0) / step), ny = ceil((y1 - y0) / step), raw = grid || new Float32Array((nx + 1) * (ny + 1));
  if (!grid) for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) raw[j * (nx + 1) + i] = f0([x0 + i * step, y0 + j * step]);
  const g = raw.map(v => v + iso || 1e-7);
  const next = new Map(), pos = new Map(), key = (i, j, h) => (j * (nx + 1) + i) * 2 + h;
  const pt = (i, j, h) => { const k = key(i, j, h); if (!pos.has(k)) { const a = g[j * (nx + 1) + i], b = h ? g[(j + 1) * (nx + 1) + i] : g[j * (nx + 1) + i + 1], t = a / (a - b); pos.set(k, [x0 + (i + (h ? 0 : t)) * step, y0 + (j + (h ? t : 0)) * step]); } return k; };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const o = j * (nx + 1) + i, a = g[o] < 0, b = g[o + 1] < 0, c = g[o + nx + 2] < 0, d = g[o + nx + 1] < 0, s = a | b << 1 | c << 2 | d << 3;
    if (!s || s === 15) continue;
    const B = () => pt(i, j, 0), R = () => pt(i + 1, j, 1), T = () => pt(i, j + 1, 0), L = () => pt(i, j, 1), e = (p, q) => next.set(p, q);
    switch (s) { case 1: e(B(), L()); break; case 2: e(R(), B()); break; case 3: e(R(), L()); break; case 4: e(T(), R()); break; case 5: e(B(), L()); e(T(), R()); break; case 6: e(T(), B()); break; case 7: e(T(), L()); break; case 8: e(L(), T()); break; case 9: e(B(), T()); break; case 10: e(R(), B()); e(L(), T()); break; case 11: e(R(), T()); break; case 12: e(L(), R()); break; case 13: e(B(), R()); break; case 14: e(L(), B()); break; }
  }
  const loops = [], h = step * .05;
  const grad = p => { const a = f([p[0] + h, p[1]]) - f([p[0] - h, p[1]]), b = f([p[0], p[1] + h]) - f([p[0], p[1] - h]), l = hypot(a, b) || 1; return [a / l, b / l]; };
  while (next.size) {
    const s = next.keys().next().value; let k = s; const L = [];
    while (next.has(k)) { L.push(pos.get(k)); const q = next.get(k); next.delete(k); k = q; }
    if (L.length < 6) continue;
    for (const p of L) for (let q = 0; q < 2; q++) { const n = grad(p), d = max(-step * .3, min(step * .3, f(p))); p[0] -= n[0] * d; p[1] -= n[1] * d; }
    // 直線部分の点を間引く
    const keep = new Uint8Array(L.length), n = L.length, half = floor(n / 2), st = [[0, half], [half, n]]; keep[0] = keep[half] = 1;
    while (st.length) { const [a, b] = st.pop(); if (b - a < 2) continue; const A = L[a], B = L[b % n], l = hypot(B[0] - A[0], B[1] - A[1]) || 1e-9; let w = 0, wi = -1; for (let q = a + 1; q < b; q++) { const d = abs(cross(A, B, L[q])) / l; if (d > w) { w = d; wi = q; } } if (w > tol) { keep[wi] = 1; st.push([a, wi], [wi, b]); } }
    const P = L.filter((_, i) => keep[i]); if (P.length < 3) continue;
    loops.push({ p: P, n: P.map(grad) });
  }
  // 面取りの内側の輪郭を、交差させずに取り直すための情報
  loops.inset = b => contour(f0, box, step, tol, iso + b, raw); loops.f = f; return loops;
}
const tr2 = o => { const { pts, tris } = triangulate(o.map(l => l.p || l)); return tris.length; };

// ---- 回転体。断面は [半径, z, 面の種類] の列 ----
export function lathe(prof, seg = 96, closed = false, m = new Mesh(), crease = 28) {
  const n = prof.length, e = closed ? n : n - 1, cc = cos(crease * RAD), en = [];
  for (let i = 0; i < e; i++) { const a = prof[i], b = prof[(i + 1) % n], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; en.push([(b[1] - a[1]) / l, -(b[0] - a[0]) / l]); }
  const nm = (i, side) => { const a = en[(i + e - 1) % e], b = en[i % e]; if (!closed && i === 0) return en[0]; if (!closed && i === n - 1) return en[e - 1]; const d = a[0] * b[0] + a[1] * b[1]; if (d < cc) return side ? b : a; const s = [a[0] + b[0], a[1] + b[1]], l = hypot(...s); return [s[0] / l, s[1] / l]; };
  for (let i = 0; i < e; i++) {
    const a = prof[i], b = prof[(i + 1) % n], na = nm(i, 1), nb = nm((i + 1) % n, 0), k = a[2] ?? 2, o = m.n;
    for (let s = 0; s <= seg; s++) { const t = s / seg * TAU, c = cos(t), q = sin(t); m.vert(a[0] * c, a[0] * q, a[1], na[0] * c, na[0] * q, na[1], k); m.vert(b[0] * c, b[0] * q, b[1], nb[0] * c, nb[0] * q, nb[1], k); }
    for (let s = 0; s < seg; s++) m.quad(o + s * 2, o + s * 2 + 2, o + s * 2 + 3, o + s * 2 + 1);
  }
  return m;
}
// 角の丸い断面をつくる補助
export const arcPts = (cx, cy, r, a0, a1, n, k) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * RAD; return [cx + r * cos(a), cy + r * sin(a), k]; });

// ---- 歯車（インボリュート歯形） ----
export function gearLoop(N, m, bl = .1, add = 1, ded = 1.25) {
  const rp = N * m / 2, rb = rp * cos(20 * RAD), ra = rp + m * add, rd = rp - m * ded, inv = a => tan(a) - a, P = [];
  const half = r => { const al = r > rb ? acos(rb / r) : 0; return PI / (2 * N) + inv(20 * RAD) - inv(al) - bl * m / 2 / rp; };
  const rs = [rd, max(rd * 1.02, min(rb, rp * .97)), rp - m * .3, rp + m * .3, ra - m * .16], tip = max(half(ra), .12 * m / ra);
  for (let i = 0; i < N; i++) {
    const c = i * TAU / N, o = (r, a) => P.push([r * cos(c + a), r * sin(c + a)]);
    const w = rs.map(r => max(half(r), tip * .9)); w[0] = min(w[1] * 1.03, PI / N * .72); w[1] = min(w[1], PI / N * .74);
    for (let q = 0; q < 5; q++) o(rs[q], -w[q]);
    o(ra, -tip * .62); o(ra, tip * .62);
    for (let q = 4; q >= 0; q--) o(rs[q], w[q]);
  }
  return P;
}
const box = r => [-r, -r, r, r];
const rev = l => l.map(q => q);

// 歯車の車: 歯の輪郭＋腕の間の窓
export function wheel({ N, m, z0, z1, rin, hub, arms, w, bore = 0, bev = .03, holes = null, rot = 0 }) {
  const loops = [gearLoop(N, m)];
  const f = holes || (rin ? sd.spokes(arms, hub, rin, w, rot, .5) : null);
  if (f) for (const c of contour(f, box((rin || N * m / 2) + .3), .05)) loops.push({ p: c.p.slice().reverse(), n: c.n.slice().reverse().map(q => [-q[0], -q[1]]) });
  if (bore) loops.push(Array.from({ length: 40 }, (_, i) => [bore * cos(-i * TAU / 40), bore * sin(-i * TAU / 40)]));
  return prism(loops, z0, z1, bev, bev * .8);
}
export const rod = (r, z0, z1, c = .04, seg = 28) => lathe([[0, z0, 3], [r - c, z0, 1], [r, z0 + c, 2], [r, z1 - c, 1], [r - c, z1, 0], [0, z1, 0]], seg);
export const pinion = (N, m, z0, z1) => prism([gearLoop(N, m, .12, .95, 1.1)], z0, z1, m * .16, m * .16);

// ---- 帯ばね（渦巻き） ----
export function ribbon(pts, w, z0, z1, m = new Mesh()) {
  const n = pts.length; let o = m.n;
  for (let i = 0; i < n; i++) {
    const a = pts[max(0, i - 1)], b = pts[min(n - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, x = (b[1] - a[1]) / l, y = -(b[0] - a[0]) / l, p = pts[i], h = w / 2;
    m.vert(p[0] + x * h, p[1] + y * h, z0, x, y, 0, 2); m.vert(p[0] + x * h, p[1] + y * h, z1, x, y, 0, 2);
    m.vert(p[0] + x * h, p[1] + y * h, z1, 0, 0, 1, 0); m.vert(p[0] - x * h, p[1] - y * h, z1, 0, 0, 1, 0);
    m.vert(p[0] - x * h, p[1] - y * h, z1, -x, -y, 0, 2); m.vert(p[0] - x * h, p[1] - y * h, z0, -x, -y, 0, 2);
    m.vert(p[0] - x * h, p[1] - y * h, z0, 0, 0, -1, 3); m.vert(p[0] + x * h, p[1] + y * h, z0, 0, 0, -1, 3);
  }
  for (let i = 0; i < n - 1; i++) for (let q = 0; q < 8; q += 2) { const a = o + i * 8 + q; m.quad(a, a + 8, a + 9, a + 1); }
  return m;
}
export const coil = (r0, r1, turns, n, a0 = 0, dir = 1) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = a0 + dir * turns * TAU * t, r = r0 + (r1 - r0) * t; return [r * cos(a), r * sin(a)]; });

// ---- 断面を道筋に沿って並べる（ラグ、革帯、縫い糸） ----
export function loft(rings, normals, kf, caps = true, m = new Mesh()) {
  // rings[i][j] は点。隣り合う点ごとに平らな面をつくる
  const n = rings.length, c = rings[0].length, mid = rings.map(R => [0, 1, 2].map(q => R.reduce((a, p) => a + p[q], 0) / c));
  for (let j = 0; j < c; j++) {
    const j2 = (j + 1) % c, o = m.n;
    for (let i = 0; i < n; i++) {
      const A = rings[i][j], B = rings[i][j2], I0 = max(0, i - 1), I1 = min(n - 1, i + 1);
      const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [rings[I1][j][0] - rings[I0][j][0] + rings[I1][j2][0] - rings[I0][j2][0], rings[I1][j][1] - rings[I0][j][1] + rings[I1][j2][1] - rings[I0][j2][1], rings[I1][j][2] - rings[I0][j][2] + rings[I1][j2][2] - rings[I0][j2][2]];
      let N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; let l = hypot(...N) || 1; const O = mid[i]; if (N[0] * ((A[0] + B[0]) / 2 - O[0]) + N[1] * ((A[1] + B[1]) / 2 - O[1]) + N[2] * ((A[2] + B[2]) / 2 - O[2]) < 0) l = -l; N = N.map(q => q / l);
      const na = normals ? normals(i, j) : N, nb = normals ? normals(i, j2) : N, k = kf(i, j);
      m.vert(...A, ...na, k); m.vert(...B, ...nb, k);
    }
    for (let i = 0; i < n - 1; i++) { const a = o + i * 2; m.quad(a, a + 1, a + 3, a + 2); }
  }
  if (caps) for (const [i, s] of [[0, -1], [n - 1, 1]]) {
    const R = rings[i], o = m.n, C = [0, 0, 0]; for (const p of R) for (let q = 0; q < 3; q++) C[q] += p[q] / c;
    const a = R[0], b = R[floor(c / 3)], u = a.map((q, t) => q - C[t]), v = b.map((q, t) => q - C[t]); let N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const D = mid[i].map((q, t) => (q - mid[i ? n - 2 : 1][t])); let l = hypot(...N) || 1; if (N[0] * D[0] + N[1] * D[1] + N[2] * D[2] < 0) l = -l; N = N.map(q => q / l);
    m.vert(...C, ...N, kf(i, 0, C)); for (const p of R) m.vert(...p, ...N, kf(i, 0, p));
    for (let j = 0; j < c; j++) s > 0 ? m.tri(o, o + 1 + j, o + 1 + (j + 1) % c) : m.tri(o, o + 1 + (j + 1) % c, o + 1 + j);
  }
  return m;
}
export { box };
