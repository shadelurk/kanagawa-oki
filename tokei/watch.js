// 時計の設計: 部品の形・材質・配置・動き
import { Mesh, prism, lathe, contour, sd, wheel, gearLoop, pinion, rod, ribbon, coil, loft, move, spin, both, radial, arcPts, TAU, RAD } from './geometry.js';
const { sin, cos, tan, atan2, atan, hypot, PI, min, max, abs, round, sqrt } = Math;

// 仕上げの種類（シェーダーと対応）
export const F = { POLISH: 0, LINE: 1, CIRC: 2, SUN: 3, GENEVA: 4, PERLAGE: 5, FROST: 6, LEATHER: 7, DIAL: 8, RUBY: 9, THREAD: 10, ENGRAVE: 11, BACK: 12, SNAIL: 13 };

// ---- 軸の位置（歯数とモジュールから決めた中心距離） ----
export const AX = { C: [0, 0], B: [2.7909, 7.6679], T: [3.2919, -4.2806], F: [0, -7.6], E: [-4.4025, -9.0008], P: [-6.5782, -6.7674], A: [-9.2996, -3.9738], W: [10.2106, 0], M: [2.0483, -2.6635] };
const { C, B, T, E, P, A, W, M } = AX, F4 = AX.F;
const H1 = [8.9, -11.4], H2 = [-3.2, -14.2], H3 = [-6.6, 3.6], K1 = [-6.6, 12.6], K2 = [12.2, 7.6], K3 = [12.6, -5.6], G1 = [-8.2, -12.1], G2 = [-14.2, 2.6], J = [-4.2917, 11.3877];
const PF1 = [-4.6442, -4.8834], PF2 = [-8.5122, -8.6514], UA = 134.25 * RAD;
const dir = (a, b) => atan2(b[1] - a[1], b[0] - a[0]);
const TIPA = dir(B, J) + 9.5 * RAD;
const mesh = (f1, n1, d, n2) => d + PI - (.5 - (d - f1) * n1 / TAU) * TAU / n2;

// ---- 材質 ----
const M0 = (f0, rough, fin = 0, fp = [0, 0, 0, .16], dif = [0, 0, 0]) => ({ f0, rough, fin, fp, dif });
const GILT = [.94, .70, .36], ROSE = [.95, .62, .42], RHOD = [.80, .785, .76], STEEL = [.60, .595, .59], BLUE = [.022, .078, .33], PINK = [.97, .69, .50];
export const MAT = {
  caseBrush: M0(PINK, .20, F.CIRC, [0, 0, 7, .18]), casePolish: M0([.98, .72, .53], .065), lug: M0(PINK, .19, F.LINE, [0, 1, 7, .17]), frame: M0([.72, .70, .665], .30, F.FROST),
  plate: M0([.70, .675, .64], .17, F.PERLAGE, [1.6, 1.14, 0, .22]), relief: M0(RHOD, .17, F.GENEVA, [.82, .57, 1.25, .17]),
  bridge: M0(RHOD, .15, F.GENEVA, [.94, .34, 1.15, .17]), engrave: M0(RHOD, .17, F.ENGRAVE, [.82, .57, 1.3, .17]),
  gilt: M0(GILT, .16, F.CIRC, [0, 0, 9, .17]), barrel: M0(GILT, .17, F.SUN, [0, 0, 150, .17]), rose: M0(ROSE, .12, F.CIRC, [0, 0, 6, .10]), gold: M0([1, .77, .40], .08),
  steel: M0([.64, .63, .62], .10), steelCirc: M0([.66, .65, .64], .15, F.CIRC, [0, 0, 9, .14]), snail: M0([.70, .69, .675], .14, F.SNAIL, [0, 0, 170, .20]), sun: M0([.70, .69, .675], .14, F.SUN, [0, 0, 170, .18]),
  blue: M0(BLUE, .09), blueBrush: M0(BLUE, .13, F.CIRC, [0, 0, 10, .10]), hair: M0([.05, .13, .55], .13), spring: M0([.40, .46, .56], .16),
  ruby: M0([.075, .075, .075], .04, F.RUBY), dial: M0([.40, .39, .365], .30, F.DIAL, [0, 0, 0, 0], [.33, .322, .30]),
  leather: M0([.045, .045, .045], .34, F.LEATHER, [0, 0, 0, 0], [.052, .007, .010]), thread: M0([.03, .03, .03], .7, F.THREAD, [0, 0, 0, 0], [.62, .53, .40]),
  back: M0(PINK, .17, F.BACK, [0, 0, 8, .17]),
};

// ---- 樽型の輪郭: 4つの大きな円弧を滑らかにつなぐ ----
const smax = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return max(a, b) + h * h * k / 4; };
const tonneau = (hw, hh, rs, rt, k) => p => { const x = abs(p[0]), y = abs(p[1]); return smax(hypot(x + rs - hw, y) - rs, hypot(x, y + rt - hh) - rt, k); };
export const TO = tonneau(20, 25, 38, 78, 6), TD = tonneau(12.2, 13.5, 26, 48, 5), BEND = 110;
const TBOX = [-22, -27, 22, 27];
// 腕に沿う反り: 上下の端ほど奥へ下げる
const bend = m => { const v = m.v; for (let i = 0; i < v.length; i += 7) { const y = v[i + 1]; v[i + 2] -= y * y / 2 / BEND; const ny = v[i + 4] + y / BEND * v[i + 5], l = hypot(v[i + 3], ny, v[i + 5]) || 1; v[i + 3] /= l; v[i + 4] = ny / l; v[i + 5] /= l; } return m; };
const onIso = (f, p, d) => { let [x, y] = p, g = [0, 0]; const e = .004; for (let i = 0; i < 9; i++) { const v = f([x, y]); g = [(f([x + e, y]) - f([x - e, y])) / 2 / e, (f([x, y + e]) - f([x, y - e])) / 2 / e]; const l = hypot(...g) || 1; g = [g[0] / l, g[1] / l]; x -= g[0] * (v - d) / l; y -= g[1] * (v - d) / l; } return [x, y, g[0], g[1]]; };
// 樽型の輪郭に沿って断面を一周させる。断面は [輪郭からの距離, z, 面の種類]
let ringBase = null;
function sweep(prof, closed = true, m = new Mesh()) {
  ringBase ||= Array.from({ length: 220 }, (_, i) => { const a = i / 220 * TAU; return onIso(TO, [18 * cos(a), 21 * sin(a)], 0); });
  const n = prof.length, e = closed ? n : n - 1, N = ringBase.length, en = [], pts = prof.map(q => ringBase.map(b => onIso(TO, b, q[0])));
  for (let i = 0; i < e; i++) { const a = prof[i], b = prof[(i + 1) % n], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; en.push([(b[1] - a[1]) / l, -(b[0] - a[0]) / l]); }
  const nm = (i, side) => { if (!closed && !i) return en[0]; if (!closed && i === n - 1) return en[e - 1]; const a = en[(i + e - 1) % e], b = en[i % e]; if (a[0] * b[0] + a[1] * b[1] < .86) return side ? b : a; const s = [a[0] + b[0], a[1] + b[1]], l = hypot(...s); return [s[0] / l, s[1] / l]; };
  for (let i = 0; i < e; i++) { const j = (i + 1) % n, na = nm(i, 1), nb = nm(j, 0), k = prof[i][2] ?? 2, o = m.n; for (let s = 0; s <= N; s++) { const a = pts[i][s % N], b = pts[j][s % N]; m.vert(a[0], a[1], prof[i][1], a[2] * na[0], a[3] * na[0], na[1], k); m.vert(b[0], b[1], prof[j][1], b[2] * nb[0], b[3] * nb[0], nb[1], k); } for (let s = 0; s < N; s++) m.quad(o + s * 2, o + s * 2 + 2, o + s * 2 + 3, o + s * 2 + 1); }
  return m;
}
const quarter = (d, z, r, h, n = 9, k = 0) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * 86 * RAD; return [d - r + r * cos(a), z + h * sin(a), k]; });
// ---- 縁取り数字: 線を引き、その両側だけを残す ----
const ar = (x, y, a, b, s, e, n = 20) => Array.from({ length: n + 1 }, (_, i) => { const t = (s + (e - s) * i / n) * RAD; return [x + a * cos(t), y + b * sin(t)]; });
const SIX = [[.80, 1.6], [.50, 1.38], [.22, 1.02], [.06, .66], ...ar(.5, .47, .46, .47, 172, 532, 30)];
const GLYPH = { 0: [ar(.5, .8, .45, .8, 0, 360, 34)], 1: [[[.08, 1.22], [.42, 1.6], [.42, 0]]], 2: [[...ar(.49, 1.14, .44, .46, 168, -36, 18), [.04, 0], [.98, 0]]], 3: [ar(.44, 1.21, .41, .39, 152, -92, 16), ar(.44, .46, .49, .46, 92, -152, 18)], 4: [[[1.0, .42], [.0, .42], [.72, 1.6], [.72, 0]]], 5: [[[.90, 1.6], [.20, 1.6], [.12, .88], ...ar(.45, .5, .50, .5, 128, -148, 20)]], 6: [SIX], 7: [[[.02, 1.6], [.98, 1.6], [.36, 0]]], 8: [ar(.5, 1.2, .37, .4, 0, 360, 26), ar(.5, .42, .47, .42, 0, 360, 28)], 9: [SIX.map(p => [1 - p[0], 1.6 - p[1]])] };
const WID = { 1: .5 };
function numerals() {
  const m = new Mesh(), H = 3.15, s = H / 1.6, gap = .52;
  for (let h = 1; h <= 12; h++) {
    const a = PI / 2 - h * TAU / 12, u = [cos(a), sin(a)]; let lo = 9, hi = 24; for (let i = 0; i < 40; i++) { const r = (lo + hi) / 2, p = [u[0] * r, u[1] * r]; TD(p) + TO(p) + 3.3 < 0 ? lo = r : hi = r; }
    const c = [u[0] * lo, u[1] * lo], ds = [...String(h)], tw = ds.reduce((t, d) => t + (WID[d] || 1), 0) + gap * (ds.length - 1), seg = []; let x = -tw / 2;
    for (const d of ds) { for (const L of GLYPH[d]) for (let i = 0; i < L.length - 1; i++) seg.push([(L[i][0] + x) * s, (L[i][1] - .8) * s, (L[i + 1][0] + x) * s, (L[i + 1][1] - .8) * s]); x += (WID[d] || 1) + gap; }
    const f = p => { let d = 1e9; for (const q of seg) { const vx = q[2] - q[0], vy = q[3] - q[1], t = min(1, max(0, ((p[0] - q[0]) * vx + (p[1] - q[1]) * vy) / (vx * vx + vy * vy))), e = (p[0] - q[0] - vx * t) ** 2 + (p[1] - q[1] - vy * t) ** 2; if (e < d) d = e; } return abs(sqrt(d) - .235) - .092; };
    const bx = tw / 2 * s + .5; prism(contour(f, [-bx, -H / 2 - .5, bx, H / 2 + .5], .045, .0015), 3.08, 3.34, .035, 0, m); const z = m.v; for (let i = m.done || 0; i < z.length; i += 7) { z[i] += c[0]; z[i + 1] += c[1]; } m.done = z.length;
  }
  return bend(m);
}

// ---- 部品表 ----
export const parts = [];
const P0 = (id, subs, o = {}) => { const p = { id, subs: subs.map(([m, mat]) => ({ m, mat })), x: 0, y: 0, dz: 0, a: () => 0, ...o }; parts.push(p); return p; };
const S = (f, r, st = .13, c = [0, 0]) => contour(f, [c[0] - r, c[1] - r, c[0] + r, c[1] + r], st);

export const INFO = {
  crystal: ['風防', '機構を覆うサファイアガラス。樽の形に合わせて反っています。'], bezel: ['ベゼル', '風防を押さえる枠。三段の丸い段差で光を拾います。'],
  hands: ['針', '時針、分針、小秒針。熱で青くした鋼を、剣の形に抜いています。'], index: ['時字', '縁取りだけを残した立体の数字。文字盤に植え込みます。'], dial: ['文字盤', '放射状に波打つ彫り模様の輪。下の小さな輪は秒を示します。'],
  motion: ['日の裏の輪列', '分針の回転を12分の1に落として、時針へ伝えます。'], screw: ['青ねじ', '受けや歯車を留める鋼のねじ。約300度の熱で青くします。'],
  ratchet: ['角穴車', 'りゅうずの力を受けて、ぜんまいを巻き上げます。'], crownwheel: ['丸穴車', 'りゅうずの回転を、角穴車へ渡します。'], click: ['こはぜ', '角穴車の逆回転を止める爪。巻いた力を逃がしません。'],
  crown: ['りゅうずと巻真', '指で回す部分と、その回転を中へ伝える軸です。'], regulator: ['緩急針', 'ひげぜんまいの効く長さを変え、進みと遅れを直します。'],
  jewel: ['軸受けの石', '軸の先を支える人工ルビー。摩擦と摩耗を減らします。'], bridge: ['受け', '歯車の軸を上から支える橋。下で輪列が回り続けます。'],
  hairspring: ['ひげぜんまい', 'テンプを中心へ引き戻す細いばね。呼吸するように伸び縮みします。'], balance: ['テンプ', '毎秒2.5往復する輪。この往復が時間の基準です。'],
  forkbridge: ['アンクル受け', 'アンクルの軸を支える、薄い小さな橋です。'], fork: ['アンクル', 'ルビーの爪で歯を止めては放し、力を小刻みに送ります。'], escape: ['ガンギ車', '15枚の歯を持ち、1拍に12度だけ進みます。'],
  fourth: ['四番車', '1分で1周。小秒針を動かします。'], third: ['三番車', '7分30秒で1周。力を四番車へ渡します。'], center: ['二番車', '1時間で1周。分針を動かします。'],
  mainspring: ['ぜんまい', '巻いた帯ばね。ほどける力が、時計全体を動かします。'], barrel: ['香箱', 'ぜんまいを収める箱。約7時間で1周します。'], plate: ['地板', 'すべての軸を支える土台。丸い模様は伝統的な飾り仕上げです。'],
  frame: ['中枠', '丸い機構を、樽型のケースの中で支える枠です。'], caseback: ['裏蓋', '裏からも機構を眺められる、窓付きの蓋です。'],
  case: ['ケース', '樽型の胴とラグ。腕に沿うよう、上下に反っています。'], strap: ['革ベルト', '艶のある型押しの革。ばね棒でラグに留めます。'],
};

export async function buildStatic(tick = () => {}) {
  // ---------- ケース（樽型、腕に沿う反り付き） ----------
  const mid = bend(sweep([[-3.25, -3.7, 3], [-1.0, -3.7, 1], [-.34, -3.05, 2], [-.05, -1.6, 2], [0, -.1, 2], [-.05, 1.4, 2], [-.34, 2.5, 1], [-.9, 3.06, 0], [-3.25, 3.06, 2]]));
  const lugR = [], N = 34;
  for (let i = 0; i <= N; i++) {
    const s = i / N, y = 20 + 9.4 * s, top = 1.15 - 5.3 * s ** 1.5, bot = -5.3 - 1.7 * s, e = s > .84 ? sqrt(max(0, 1 - ((s - .84) / .16) ** 2)) : 1, c = (top + bot) / 2, h = max(.02, (top - bot) / 2 * e);
    const x0 = 9.15, x1 = 13.3 - 1.7 * s, zt = c + h, zb = c - h, q = min(.95, h * .8), b = min(.16, h * .3);
    lugR.push([[x0 + b, y, zb], [x1 - b, y, zb], [x1, y, zb + b], [x1, y, zt - q], [x1 - q * .85, y, zt], [x0 + b, y, zt], [x0, y, zt - b], [x0, y, zb + b]]);
  }
  const lug = loft(lugR, null, (i, j) => [3, 1, 2, 1, 0, 1, 2, 1][j]), lugs = new Mesh();
  for (const sx of [1, -1]) for (const sy of [1, -1]) lugs.add(lug, p => [p[0] * sx, p[1] * sy, p[2]]);
  const tube = new Mesh().add(lathe([[1.5, 19.4, 2], [1.5, 20.7, 1], [1.35, 20.85, 0], [.7, 20.85, 0]], 40), p => [p[2], p[0], p[1]]);
  const bars = new Mesh(); for (const s of [1, -1]) bars.add(rod(.75, -9.3, 9.3, .1), (p, w) => [p[2], p[0] + (w ? 26.8 * s : 0), p[1] + (w ? -4.45 : 0)]);
  P0('case', [[mid, MAT.caseBrush], [lugs, MAT.lug], [tube, MAT.casePolish], [bars, MAT.steel]]);
  const cr = []; for (let i = 0; i < 26; i++) for (let q = 0; q < 8; q++) { const a = (i + q / 8) / 26 * TAU, r = 3.3 - .16 * (1 + cos((q / 8) * TAU)); cr.push([r * cos(a), r * sin(a)]); }
  const crown = prism([cr], 20.95, 23.3, .1, .1).add(lathe([[2.75, 23.25, 1], [2.75, 23.5, 1], [2.55, 23.62, 0], [2.1, 23.62, 2], [2.1, 23.85, 1], [1.95, 23.98, 0], ...arcPts(0, 22.9, 1.9, 38, 90, 8, 0)], 64)), cax = p => [p[2], p[0], p[1]];
  P0('crown', [[new Mesh().add(crown, cax), MAT.casePolish], [new Mesh().add(rod(.55, 13.75, 21), cax).add(rod(.33, 12.75, 13.8), cax).add(prism([gearLoop(14, .22, .3)], 14.38, 15.4, .05, .05), cax), MAT.steel]], { dx: 14, ax: 1, a: k => k.stem });
  P0('bezel', [[bend(sweep([[-3.5, 3.1, 1], [-.52, 3.1, 1], ...quarter(-.45, 3.2, .78, .62), [-1.27, 3.72, 2], ...quarter(-1.34, 3.74, .78, .62), [-2.16, 4.26, 2], ...quarter(-2.23, 4.28, .80, .62), [-3.12, 4.86, 2], [-3.18, 4.74, 2], [-3.18, 4.3, 2], [-3.5, 4.2, 2]])), MAT.casePolish]], { dz: 108 });
  P0('caseback', [[bend(prism(contour(p => max(TO(p) + .8, 15.2 - hypot(p[0], p[1])), TBOX, .16), -4.75, -3.72, 0, .32)), MAT.back]], { dz: -20 });
  P0('frame', [[prism(contour(p => max(TO(p) + 3.4, 16.55 - hypot(p[0], p[1])), TBOX, .16), -3.3, -1.1, .12, .08), MAT.frame]], { dz: 7 });
  await tick(.12);
  // ---------- 革ベルト ----------
  for (const sg of [1, -1]) {
    const strap = new Mesh(), thread = new Mesh(), hinge = move(0, -26.8 * sg, 4.45);
    const L = 66, n = 80, c = 44, path = []; let y = 25.5, z = -4.2;
    for (let i = 0; i <= n; i++) { const s = i / n * L, h = -(.42 + 1.5 * (s / L) ** .9); path.push([y, z, h, s]); y += cos(h) * L / n; z += sin(h) * L / n; }
    const w = s => 8.85 - 1.1 * min(1, s / 45), th = s => 2.1 + 2.3 * max(0, 1 - s / 24) ** 1.3 * min(1, .55 + s / 5);
    const at = (i, x, u) => { const [py, pz, h] = path[i]; return [x, (py - sin(h) * u) * sg, pz + cos(h) * u]; };
    const rings = path.map((p, i) => Array.from({ length: c }, (_, j) => {
      const W2 = w(p[3]), t = th(p[3]);
      if (j < c / 2) { const a = j / (c / 2 - 1) * PI, x = cos(a) * W2, e = min(1, (W2 - abs(x)) / .7), pad = min(1, max(0, (W2 - abs(x) - 2.1) / 2.2)); return at(i, x, t * .42 * sqrt(max(0, 1 - (1 - e) ** 2)) + (t - 2.1) * .55 * pad * pad * (3 - 2 * pad)); }
      const a = PI + (j - c / 2 + .5) / (c / 2) * PI, x = cos(a) * W2, e = min(1, (W2 - abs(x)) / .7); return at(i, x, -t * .4 * sqrt(max(0, 1 - (1 - e) ** 2)));
    }));
    const nrm = (i, j) => { const a = rings[i][(j + 1) % c], b = rings[i][(j + c - 1) % c], d = rings[min(n, i + 1)][j], e = rings[max(0, i - 1)][j], u = a.map((q, t) => q - b[t]), v = d.map((q, t) => q - e[t]); const N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = hypot(...N) || 1; return N.map(q => q / l * sg); };
    // 面の番号に道のりを入れておき、革のしぼ模様の座標に使う
    const m = loft(rings, nrm, (i, j, p) => 10 + path[i][3] + (p ? 20 + p[2] : 0)); strap.add(m, hinge);
    const cap = lathe([[0, -1.05, 2], [.2, -.95, 2], [.27, -.7, 2], [.27, .7, 2], [.2, .95, 2], [0, 1.05, 2]], 10);
    for (const sx of [1, -1]) for (let s = 4.2; s < L - 3; s += 2.75) {
      const f = s / L * n, i = Math.floor(f), t = f - i, h = path[i][2], W2 = w(s) - 1.45, p = at(i, sx * W2, th(s) * .42 + .02), q = at(min(n, i + 1), sx * W2, th(s) * .42 + .02), o = p.map((v, k) => v + (q[k] - v) * t);
      thread.add(cap, (v, w) => { const k = .13 * sx, X = v[0] + v[2] * k, u = v[1], g = v[2] - v[0] * k, r = [X, (cos(h) * g - sin(h) * u) * sg, sin(h) * g + cos(h) * u]; return w ? hinge(r.map((e, d) => e + o[d]), 1) : r; });
    }
    P0('strap', [[strap, MAT.leather], [thread, MAT.thread]], { y: 26.8 * sg, z: -4.45, ax: 1, a: k => k.flex * sg });
  }
  await tick(.2);
  // ---------- 地板 ----------
  const jp = [C, T, F4, E, P, A], jh = jp.map(q => sd.circle(...q, .78));
  const plateF = sd.cut(.25, sd.circle(0, 0, 16.2), sd.at(sd.spokes(3, 2.7, 6.1, .85, .4, .6), ...B), sd.at(sd.spokes(3, 1.9, 4.7, 1.35, UA + PI, .6), ...A), sd.circle(...B, 1.7));
  const plate = prism(S(sd.not(plateF, ...jh), 16.6, .13), -3.5, -2.3, .1, .12).add(lathe([[16, -3.5, 3], [16.35, -3.5, 1], [16.35, -2.95, 1], [16, -2.95, 1]], 160, true));
  const isl = sd.cut(.5, sd.circle(0, 0, 15.6), sd.circle(...B, 7.75), sd.circle(...A, 5.75), sd.circle(...E, 3.5), sd.circle(...F4, 4.75), sd.circle(...T, 4.7), sd.circle(...C, 3.1), sd.cap(P, A, 3.0), sd.circle(...PF2, 1.6), sd.cap([12.4, 0], [17, 0], 1.75), sd.circle(...H3, 1.35), sd.circle(...K3, 1.35), sd.circle(...H1, 1.35));
  const relief = prism(S(isl, 16, .11), -2.32, -1.15, .13);
  P0('plate', [[plate, MAT.plate], [relief, MAT.engrave]], { dz: 15 });
  const jewel = (r, h, b) => lathe([[b, 0, 3], [r - .05, 0, 1], [r, .05, 2], [r, h - .1, 1], [r - .06, h - .03, 0], ...Array.from({ length: 7 }, (_, i) => { const t = 1 - i / 6; return [b + .06 + (r * .74 - b - .06) * t, h - .2 + .2 * t * t, 0]; }), [b, h - .25, 2]], 48, true);
  const js = new Mesh(); for (const q of jp) js.add(jewel(.76, .42, .13), both(p => [p[0], -p[1], -p[2]], move(q[0], q[1], -2.88 - .18))); js.add(jewel(1.68, .55, .95), both(p => [p[0], -p[1], -p[2]], move(...B, -2.95)));
  for (const q of jp) js.add(jewel(.76, .4, .13), move(q[0], q[1], -2.78));
  P0('jewel', [[js, MAT.ruby]], { dz: 11 });
  const pil = new Mesh(); for (const q of [H1, H2, H3, K1, K2, K3, G1, G2]) pil.add(rod(.95, -2.4, 1.02, .08, 36), move(...q)); for (const q of [PF1, PF2]) pil.add(rod(.55, -2.35, -1.6, .05), move(...q));
  P0('plate', [[pil, MAT.steelCirc]], { dz: 15 });
  await tick(.32);
  // ---------- 香箱 ----------
  const bar = wheel({ N: 84, m: .17, z0: -1.95, z1: -1.55, rin: 5.6, hub: 1.95, arms: 5, w: .55, bore: .96, bev: .05 }).add(lathe([[6.4, -1.75, 3], [6.75, -1.75, 2], [6.75, -.29, 1], [6.71, -.25, 0], [6.4, -.25, 2]], 128, true));
  const cover = prism(S(sd.cut(.4, sd.circle(0, 0, 6.38), sd.spokes(5, 2.1, 5.55, .5, .3, .5), sd.circle(0, 0, .96)), 6.6, .08), -.47, -.24, .06);
  const arb = rod(.92, -3.3, 1.42).add(rod(1.35, -1.5, -.55));
  P0('barrel', [[bar, MAT.barrel]], { x: B[0], y: B[1], dz: 25, a: k => k.barrel, pitch: TAU / 84 });
  P0('barrel', [[arb.add(prism([[[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]]], 1.4, 1.98, .05)), MAT.steel]], { x: B[0], y: B[1], dz: 25, a: k => k.ratchet });
  P0('mainspring', [[null, MAT.spring]], { x: B[0], y: B[1], dz: 31, dyn: 1 });
  P0('cover', [[cover, MAT.barrel]], { x: B[0], y: B[1], dz: 37, a: k => k.barrel });
  await tick(.4);
  // ---------- 輪列 ----------
  const arbor = (N, m, off, a, b, r, r2, t0, t1) => new Mesh().add(pinion(N, m, a, b), spin(off)).add(rod(r, -2.25, .75)).add(rod(r2, -2.75, t1, .03, 20)).add(lathe([[r, b, 0], [r * 1.5, b, 0], [r * 1.5, b + .12, 1], [r, b + .14, 0]], 28));
  const hubc = (r, z) => lathe([[r * .5, z, 0], [r, z, 2], [r, z + .16, 1], [r - .06, z + .22, 0], [r * .5, z + .22, 0]], 40);
  P0('center', [[wheel({ N: 80, m: .12, z0: -.05, z1: .16, rin: 4.0, hub: 1.15, arms: 5, w: .26 }).add(hubc(.95, .15)), MAT.gilt], [arbor(12, .17, mesh(0, 84, dir(B, C), 12), -1.98, -1.3, .45, .18, 0, 3.9).add(rod(.32, 1.2, 4.0, .04)), MAT.steel]], { dz: 40, a: k => k.center, pitch: TAU / 80 });
  P0('third', [[wheel({ N: 75, m: .11, z0: -.9, z1: -.71, rin: 3.42, hub: .95, arms: 5, w: .22 }).add(hubc(.75, -.72)), MAT.gilt], [arbor(10, .12, mesh(0, 80, dir(C, T), 10), -.25, .32, .3, .12, 0, 1.36), MAT.steel]], { x: T[0], y: T[1], dz: 35, a: k => k.third, pitch: TAU / 75 });
  P0('fourth', [[wheel({ N: 80, m: .105, z0: -1.5, z1: -1.31, rin: 3.5, hub: .95, arms: 5, w: .21 }).add(hubc(.75, -1.32)), MAT.gilt], [arbor(10, .11, mesh(0, 75, dir(T, F4), 10), -1.1, -.45, .28, .12, 0, 3.3), MAT.steel]], { x: F4[0], y: F4[1], dz: 30, a: k => k.fourth, pitch: TAU / 80 });
  const ew = []; for (let i = 0; i < 15; i++) { const o = i * 24, q = (r, d) => ew.push([r * cos((o + d) * RAD), r * sin((o + d) * RAD)]); q(2.02, -12); q(2.3, -7.5); q(2.72, -5); q(2.66, 0); q(1.99, -4.6); for (const d of [-1, 3, 7, 10]) q(1.97, d); }
  const ewW = contour(sd.at(sd.spokes(4, .62, 1.62, .15, .3, .25), 0, 0), [-2, -2, 2, 2], .035).map(c => ({ p: c.p.slice().reverse(), n: c.n.slice().reverse().map(q => [-q[0], -q[1]]) }));
  P0('escape', [[prism([ew, ...ewW], -2.1, -1.92, .025, .025), MAT.steelCirc], [arbor(8, .105, 0, -1.72, -1.05, .24, .12, 0, 1.36), MAT.steel]], { x: E[0], y: E[1], dz: 26, a: k => k.escape, pitch: TAU / 30 });
  parts[parts.length - 1].subs[1].spin = 'epin';
  await tick(.5);
  // ---------- アンクル ----------
  const pol = (r, d) => [-3.118 + r * cos(d * RAD), r * sin(d * RAD)];
  const st = [[pol(2.67, -30), pol(3.5, -29.6), pol(3.5, -25.2), pol(2.615, -24)], [pol(2.67, 30), pol(3.5, 30.6), pol(3.5, 35), pol(2.615, 36)]].map(q => { const [a, b, c, d] = q; return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0 ? q : [d, c, b, a]; });
  const ff = sd.not(sd.or(sd.smooth(.5, sd.cap([0, 0], pol(3.3, -27), .4, .42), sd.cap([0, 0], pol(3.3, 33), .4, .42), sd.circle(0, 0, .5), sd.cap([0, 0], [2.7, 0], .3, .17)), sd.poly([[2.45, .16], [2.85, .5], [3.42, .66], [3.42, -.66], [2.85, -.5], [2.45, -.16]])), sd.circle(-3.118, 0, 2.86), sd.and(sd.circle(3.885, -.34, .87), p => -p[1]), sd.and(sd.circle(3.885, .34, .87), p => p[1]), sd.box(3.52, 0, .5, .18), ...st.map(sd.poly));
  P0('fork', [[prism(contour(ff, [-2, -2.6, 4, 2.6], .03), -2.12, -1.92, .035, .03), MAT.steel], [rod(.22, -2.3, -1.8).add(rod(.1, -2.65, -1.42)), MAT.steel], [prism(st, -2.2, -1.84, .02, .02), MAT.ruby]], { x: P[0], y: P[1], dz: 23, a: k => UA + k.lever });
  P0('forkbridge', [[prism(S(sd.cut(.1, sd.smooth(.6, sd.cap(PF1, PF2, .55), sd.circle(...PF1, .8), sd.circle(...PF2, .8), sd.circle(...P, .92)), sd.circle(...P, .52), sd.circle(...PF1, .44), sd.circle(...PF2, .44)), 3.4, .04, P), -1.75, -1.44, .06), MAT.bridge]], { dz: 29 });
  // ---------- テンプ ----------
  const rim = lathe([[4.28, -1.3, 3], [4.92, -1.3, 1], [5, -1.22, 2], [5, -.73, 1], [4.92, -.65, 0], [4.36, -.65, 1], [4.28, -.73, 2]], 160, true), arms = prism(S(sd.cut(.1, sd.smooth(.5, sd.circle(0, 0, .85), sd.cap([0, 0], [4.4, 0], .34, .27), sd.cap([0, 0], [-2.2, 3.81], .34, .27), sd.cap([0, 0], [-2.2, -3.81], .34, .27)), sd.circle(0, 0, .2)), 4.8, .07), -1.1, -.82, .05, .05);
  const wts = new Mesh(), sl = r => contour(sd.and(sd.circle(0, 0, r), p => .07 - abs(p[1])), [-r - .1, -r - .1, r + .1, r + .1], .02);
  const wt = rod(.17, -.3, .02).add(rod(.3, 0, .22, .03, 24)).add(prism(sl(.3), .2, .3, .02)); for (let i = 0; i < 12; i++) { const a = (i + .5) * TAU / 12; wts.add(wt, radial(a, 5, -.98)); }
  P0('balance', [[rim.add(arms), MAT.rose], [wts, MAT.gold], [rod(.28, -2.2, .72).add(rod(.11, -2.65, 1.36, .02, 20)).add(rod(.55, -.15, .15)).add(rod(.95, -1.75, -1.58, .03, 48)).add(rod(.36, -2.2, -1.7)), MAT.steel], [rod(.15, -2.18, -1.74, .02, 20), MAT.ruby]], { x: A[0], y: A[1], dz: 33, a: k => k.balance, pitch: .26, fine: 1 });
  parts[parts.length - 1].subs[3].off = [.667, UA + PI];
  await tick(.6);
  P0('hairspring', [[null, MAT.hair]], { x: A[0], y: A[1], dz: 41, dyn: 1 });
  // ---------- 受け ----------
  const scr = (r, z, q) => { const o = new Mesh(), w = r * .13; o.add(rod(r, z, z + .15, .03, 48)); return o.add(prism(contour(sd.and(sd.circle(0, 0, r), p => w - abs(p[1])), [-r - .1, -r - .1, r + .1, r + .1], r * .06), z + .14, z + .42, .055), both(spin(q), p => p)); };
  const hole = (r, ...q) => q.map(c => sd.circle(...c, r));
  const bb = sd.cut(.12, sd.and(sd.smooth(1.5, sd.circle(...B, 2.5), sd.cap(B, K1, 1.5, 1.35), sd.cap(B, K2, 1.5, 1.3), sd.cap(B, W, 1.5, 2.2), sd.circle(...W, 2.6), sd.cap(W, K3, 1.9, 1.4), sd.arc(13.9, 1.35, -25, 119), sd.circle(...J, 1.35)), sd.circle(0, 0, 15.3)), ...hole(.86, K1, K2, K3), sd.circle(...B, 1.62));
  P0('bridge', [[prism(S(bb, 15.8, .11), .4, 1.4, .17, .08), MAT.bridge]], { dz: 50 });
  const tb = sd.cut(.12, sd.and(sd.smooth(1.4, sd.cap(H3, C, 1.35, 1.5), sd.circle(...C, 2.1), sd.cap(C, T, 1.4, 1.2), sd.circle(...T, 1.75), sd.cap(T, F4, 1.1), sd.circle(...F4, 1.75), sd.cap(F4, E, 1.0), sd.circle(...E, 1.7), sd.cap(E, H2, 1.0, 1.4), sd.cap(T, H1, 1.1, 1.4), sd.arc(13.95, 1.25, -103, -52)), sd.circle(0, 0, 15.3)), ...hole(.86, H1, H2, H3), ...hole(1.0, T, F4, E), sd.circle(...C, 1.24));
  P0('bridge', [[prism(S(tb, 15.8, .11), .4, 1.4, .17, .08), MAT.bridge]], { dz: 50 });
  const cb = sd.cut(.12, sd.smooth(1.1, sd.arc(9.2, .92, -78, 2, A[0] - 2.2, A[1] - .2 + .5), sd.cap(A, G1, .95, 1.4), sd.cap(A, G2, .95, 1.4), sd.circle(...A, 1.75)), ...hole(.86, G1, G2), ...hole(1.0, A));
  const cb2 = sd.cut(.12, sd.smooth(1.2, sd.cap(A, G1, .85, 1.4), sd.cap(A, G2, .85, 1.4), sd.circle(...A, 1.75)), ...hole(.86, G1, G2), ...hole(1.0, A));
  P0('bridge', [[prism(contour(cb2, [-16.5, -14.2, -5.5, 5], .1), .4, 1.4, .17, .08), MAT.bridge]], { dz: 50 });
  await tick(.72);
  const ch = new Mesh(), jb = new Mesh(), chat = (r, b) => lathe([[b, .92, 2], [r, .92, 2], [r, 1.44, 1], [r - .07, 1.52, 0], [b + .1, 1.52, 1], [b, 1.42, 2]], 56, true);
  for (const q of [T, F4, E, A]) { ch.add(chat(.99, .68), move(...q)); jb.add(jewel(.69, .46, .13), move(q[0], q[1], .98)); } ch.add(chat(1.23, .88), move(...C)); jb.add(jewel(.89, .46, .36), move(0, 0, .98)); jb.add(jewel(.51, .28, .11), move(P[0], P[1], -1.74)); jb.add(jewel(1.6, .55, .95), move(...B, .8));
  P0('jewel', [[ch, MAT.gold], [jb, MAT.ruby]], { dz: 55 });
  const ang = [.4, 1.1, -.5, .9, -.2, 1.7, .2, 1.3], one = scr(.76, 1.02, 0).add(rod(.34, -2.8, 1.04, .1, 16));
  [H1, H2, H3, K1, K2, K3, G1, G2].forEach((q, i) => P0('screw', [[one, MAT.blueBrush]], { x: q[0], y: q[1], dz: 60, a: k => ang[i] + k.unscrew }));
  const sc2 = new Mesh(); [PF1, PF2].forEach((q, i) => sc2.add(scr(.4, -1.72, i + .3), move(...q))); P0('forkbridge', [[sc2, MAT.blueBrush]], { dz: 31 });
  P0('regulator', [[prism(contour(sd.cut(.05, sd.smooth(.3, sd.ring(0, 0, 1.08, 1.46), sd.cap([1.3, .0], [4.1, 0], .26, .05)), sd.circle(0, 0, 1.08)), [-1.8, -1.8, 4.6, 1.8], .05), 1.42, 1.6, .05), MAT.blue]], { x: A[0], y: A[1], dz: 57, a: k => 20 * RAD + k.reg });
  P0('regulator', [[rod(.27, -.15, .5).add(rod(.18, .4, 1.6)), MAT.steel]], { x: A[0] + 3.2 * cos(-60 * RAD), y: A[1] + 3.2 * sin(-60 * RAD), dz: 57 });
  // ---------- 巻き上げ ----------
  const kid = n => sd.cut(.01, sd.spokes(n, 2.35, 4.95, .55, .2, .8));
  const rat = wheel({ N: 58, m: .22, z0: 1.46, z1: 1.86, holes: kid(6), rin: 5, bore: .5, bev: .07 });
  P0('ratchet', [[rat, MAT.snail]], { x: B[0], y: B[1], dz: 65, a: k => k.ratchet });
  const cwf = sd.or(...Array.from({ length: 7 }, (_, i) => sd.circle(2.85 * cos(i * TAU / 7), 2.85 * sin(i * TAU / 7), .56)));
  P0('crownwheel', [[wheel({ N: 39, m: .22, z0: 1.46, z1: 1.86, holes: cwf, rin: 3.6, bore: .5, bev: .07 }), MAT.sun], [rod(.98, 1.38, 1.6), MAT.steel]], { x: W[0], y: W[1], dz: 65, a: k => mesh(0, 58, dir(B, W), 39) - k.ratchet * 58 / 39 });
  P0('screw', [[scr(1.4, 1.85, .7), MAT.blueBrush]], { x: B[0], y: B[1], dz: 70, a: k => k.ratchet + k.unscrew });
  P0('screw', [[scr(1.5, 1.85, -.4), MAT.blueBrush]], { x: W[0], y: W[1], dz: 70, a: k => k.unscrew }); P0('screw', [[scr(.62, 1.8, .2), MAT.blueBrush]], { x: J[0], y: J[1], dz: 70, a: k => k.unscrew });
  // こはぜ: 角穴車が右回りに戻ろうとすると、爪が歯に突き当たる向き
  const tip = [B[0] + 6.34 * cos(TIPA) - J[0], B[1] + 6.34 * sin(TIPA) - J[1]];
  const cl = sd.cut(.05, sd.smooth(.5, sd.circle(0, 0, .85), sd.cap([0, 0], tip, .55, .10), sd.cap([0, 0], [-1.75, .12], .4, .16)), sd.circle(0, 0, .3));
  P0('click', [[prism(S(cl, 3, .04), 1.46, 1.8, .06), MAT.steel]], { x: J[0], y: J[1], dz: 65, a: k => k.click });
  P0('click', [[ribbon(Array.from({ length: 44 }, (_, i) => { const a = (118 + i * .8) * RAD; return [12.75 * cos(a), 12.75 * sin(a)]; }), .16, 1.48, 1.72), MAT.blue]], { dz: 65 });
  await tick(.82);
  // ---------- 針を回す歯車 ----------
  P0('motion', [[pinion(12, .14, 1.62, 2.07).add(rod(.52, 1.62, 4.02)), MAT.steel]], { dz: 73, a: k => k.center, pitch: TAU / 12 });
  const mw = wheel({ N: 36, m: .14, z0: 1.68, z1: 1.86, rin: 2.02, hub: .85, arms: 4, w: .18, bore: .22 });
  P0('motion', [[mw, MAT.gilt], [pinion(10, .1344, 1.86, 2.45).add(rod(.2, 1, 2.6)), MAT.steel]], { x: M[0], y: M[1], dz: 75, a: k => k.minuteW + mesh(0, 12, dir(C, M), 36), pitch: TAU / 36 });
  const hoff = mesh(mesh(0, 12, dir(C, M), 36), 10, dir(M, C), 40);
  P0('motion', [[wheel({ N: 40, m: .1344, z0: 2.2, z1: 2.38, rin: 2.15, hub: 1.05, arms: 5, w: .19, bore: .58 }).add(lathe([[.58, 2.2, 2], [.85, 2.2, 2], [.85, 3.5, 0], [.58, 3.5, 2]], 40, true)), MAT.gilt]], { dz: 79, a: k => k.hour + hoff, pitch: TAU / 40 });
  // ---------- 文字盤と針 ----------
  const df = sd.cut(.05, sd.smooth(.4, p => max(TO(p) + 3.05, -TD(p)), sd.ring(...F4, 3.22, 4.12), sd.cap([-1.75, -11.2], [-2.5, -13.9], .3, .42), sd.cap([1.75, -11.2], [2.5, -13.9], .3, .42)), sd.circle(...F4, 3.22));
  P0('dial', [[bend(prism(contour(df, TBOX, .12), 2.8, 3.1, .06)), MAT.dial]], { dz: 86 });
  P0('index', [[numerals(), MAT.blue]], { dz: 91 });
  // 剣形の針。中を抜いて機構を隠さない
  const lance = (L, wd, boss, bore) => sd.cut(.03, sd.smooth(.35, sd.circle(0, 0, boss), sd.poly([[0, -wd * .55], [L * .68, -wd], [L, -.02], [L, .02], [L * .68, wd], [0, wd * .55]])), sd.poly([[boss + .55, -wd * .20], [L * .68, -wd + .27], [L * .86, 0], [L * .68, wd - .27], [boss + .55, wd * .20]]), sd.circle(0, 0, bore));
  const hb = (L, b) => [-b - .3, -b - .3, L + .3, b + .3];
  P0('hands', [[prism(contour(sd.cut(.02, sd.smooth(.12, sd.circle(0, 0, .4), sd.cap([-1.1, 0], [3.0, 0], .075, .035), sd.circle(-1.15, 0, .25)), sd.circle(0, 0, .12)), [-1.6, -.6, 3.2, .6], .025), 3.18, 3.28, .025).add(rod(.13, 3.2, 3.42, .03, 20)), MAT.blue], [rod(.2, 3.26, 3.4, .04, 24), MAT.gold]], { x: F4[0], y: F4[1], dz: 95, a: k => PI / 2 + k.fourth, pitch: .03, fine: 1 });
  P0('hands', [[prism(contour(lance(8.8, .95, 1.25, .85), hb(8.8, 1.25), .045), 3.5, 3.68, .07), MAT.blue]], { dz: 98, a: k => PI / 2 + k.hour, pitch: .03, fine: 1 });
  P0('hands', [[prism(contour(lance(12.7, .72, .95, .3), hb(12.7, .95), .045), 3.88, 4.03, .06), MAT.blue], [lathe([[.6, 4.0, 2], [.6, 4.1, 1], [.5, 4.18, 0], [.25, 4.24, 0], [0, 4.25, 0]], 40), MAT.gold]], { dz: 101, a: k => PI / 2 + k.center, pitch: .03, fine: 1 });
  await tick(1);
  return parts;
}
// 透明部品（別の描き方をする）
function dome() {
  const m = new Mesh(), n = 12, base = ringBase.map(b => onIso(TO, b, -3.2)), N = base.length;
  for (const [z0, s] of [[4.42, -1], [5.1, 1]]) { const o = m.n; for (let i = 0; i <= n; i++) { const u = i / n * (s > 0 ? .982 : 1); for (let j = 0; j <= N; j++) { const b = base[j % N], x = b[0] * u, y = b[1] * u; m.vert(x, y, z0 + .8 * (1 - u * u), x * .0056 * s, y * .0042 * s, s, s > 0 ? 0 : 3); } } for (let i = 0; i < n; i++) for (let j = 0; j < N; j++) { const a = o + i * (N + 1) + j, b = a + N + 1; m.quad(a, b, b + 1, a + 1); } }
  sweep([[-3.2, 4.42, 2], [-3.2, 4.9, 1], [-3.55, 5.13, 0]], false, m); return bend(m);
}
export const glass = () => [
  { id: 'crystal', m: dome(), dz: 119 },
  { id: 'backcrystal', m: bend(lathe([[0, -4.65, 3], [7, -4.65, 3], [15.1, -4.65, 1], [15.18, -4.55, 1], [15.18, -4.35, 0], [7, -4.35, 0], [0, -4.35, 0]], 128)), dz: -30 },
];

// ひげぜんまい: 角度に応じて呼吸するように形を変える（長さは一定）
export const HS = 420;
export function hairCurve(theta, out) {
  const T0 = 10 * TAU, r0 = .6, r1 = 3.2, end = -60 * RAD, Ph = T0 - theta, mean = (r0 + r1) / 2, b = mean * (T0 / Ph - 1) * PI / 2;
  for (let i = 0; i <= HS; i++) { const t = i / HS, a = end - Ph * (1 - t), r = r0 + (r1 - r0) * t + b * sin(PI * t); out[i * 2] = r * cos(a); out[i * 2 + 1] = r * sin(a); }
  return out;
}

// ---- 脱進機: 歯と爪石の接触から、1拍のうちの進み方を求める ----
const TOE = -30.287;
function escTable(entry) {
  const pol = (r, d) => [-3.118 + r * cos(d * RAD), r * sin(d * RAD)];
  const st = [[pol(2.67, -30), pol(3.5, -29.6), pol(3.5, -25.2), pol(2.615, -24)], [pol(2.67, 30), pol(3.5, 30.6), pol(3.5, 35), pol(2.615, 36)]];
  const pts = [[2.66, 0], [2.68, -1.6], [2.7, -3.3], [2.72, -5], [2.5, -6.2]], out = [], n = 100, base = entry ? TOE : TOE + 12;
  const bad = (a, l) => {
    const c = cos(l), s = sin(l);
    for (const q of st) {
      const R = q.map(p => [3.118 + p[0] * c - p[1] * s, p[0] * s + p[1] * c]);
      for (let k = -2; k <= 3; k++) for (const [r, d] of pts) { const t = (base + a + k * 24 + d) * RAD, x = r * cos(t), y = r * sin(t); let sg = 0, ok = true; for (let i = 0; i < 4; i++) { const A1 = R[i], B1 = R[(i + 1) % 4], z = (B1[0] - A1[0]) * (y - A1[1]) - (B1[1] - A1[1]) * (x - A1[0]); if (sg === 0) sg = Math.sign(z); else if (Math.sign(z) !== sg) { ok = false; break; } } if (ok) return true; }
    }
    return false;
  };
  let a = 0;
  for (let i = 0; i <= n; i++) {
    const l = (entry ? -5 + 10 * i / n : 5 - 10 * i / n) * RAD; let g = 0;
    while (bad(a, l) && g++ < 40) a -= .05;
    while (a < 12 && !bad(a + .05, l)) a += .05;
    out.push(min(a, 12) / 12);
  }
  for (let q = 0; q < 2; q++) for (let i = 1; i < n; i++) out[i] = (out[i - 1] + 2 * out[i] + out[i + 1]) / 4;
  out[0] = 0; out[n] = 1; return out;
}
const TE = escTable(true), TX = escTable(false);
const AMP = 265 * RAD;
const epin = mesh(0, 80, dir(F4, E), 8);
// T: 0時からの秒数、Tb: テンプ側の秒数（早回し中は見やすい速さに抑える）、o: 巻き上げなど
export function kinematics(T, k = {}, Tb = T, fast = false, o = {}) {
  const x5 = Tb * 5, N = round(x5), x = x5 - N, s = N % 2 ? -1 : 1, th = AMP * sin(PI * x) * s, r = th * s, lim = 25.1 * RAD, rr = max(-lim, min(lim, r));
  const lr = max(-5, min(5, -atan(.667 * sin(rr) / (3.9 - .667 * cos(rr))) / RAD)), q = (5 - lr) / 10, tb = s < 0 ? TE : TX, f = q * 100, i = min(99, Math.floor(f)), w = tb[i] + (tb[i + 1] - tb[i]) * (f - i);
  const Bt = fast ? T : (N - 1 + w) / 5;
  k.T = Bt; k.beat = N; k.balance = th; k.lever = s * lr * RAD;
  k.center = -TAU * Bt / 3600; k.third = TAU * Bt * 8 / 3600; k.fourth = -TAU * Bt / 60; k.escape = UA + (TOE * RAD) + TAU * Bt / 6; k.epin = epin - UA - TOE * RAD;
  k.barrel = TAU * Bt / 25200; k.minuteW = TAU * Bt / 10800; k.hour = -TAU * Bt / 43200;
  // 巻き上げ: りゅうず → 丸穴車 → 角穴車。こはぜは歯を1枚ずつ乗り越える
  k.ratchet = o.wind || 0; k.stem = k.ratchet * 58 / 14; const p = (TIPA - k.ratchet) * 58 / TAU, ph = p - Math.floor(p); k.click = -.21 * (ph < .86 ? ((.86 - ph) / .86) ** 1.4 : (ph - .86) / .14);
  k.unscrew = o.unscrew || 0; k.reg = o.reg || 0; k.flex = o.flex || 0; return k;
}
// ぜんまい: 巻くと中心へ、ほどけると外壁へ集まる
export const MS = 620;
export function springCurve(out, outer, wd) {
  const N = 9 + wd, u = (wd + 3) / 6, r0 = 1.45, r1 = 6.28;
  for (let i = 0; i <= MS; i++) { const t = i / MS, g = u > .5 ? t ** (1 + (u - .5) * 3.0) : 1 - (1 - t) ** (1 + (.5 - u) * 3.0), a = outer + N * TAU * (1 - t), r = r0 + (r1 - r0) * g; out[i * 2] = r * cos(a); out[i * 2 + 1] = r * sin(a); }
  return out;
}
export { TE, TX };
