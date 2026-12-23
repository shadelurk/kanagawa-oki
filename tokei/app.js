// 進行役: 時刻、カメラ、操作、自動撮影
import { Engine, Q, V } from './engine.js';
import { INFO } from './watch.js';
const $ = i => document.getElementById(i), { min, max, abs, exp, tan, PI, floor, round, log, sin, cos, hypot } = Math;
const cv = $('view'), mobile = matchMedia('(pointer:coarse)').matches || innerWidth < 700, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const TOP = new Set(['bezel', 'crystal', 'dial', 'index', 'hands']), FRONT = new Set([...TOP, 'regulator', 'bridge', 'screw', 'jewel', 'motion', 'ratchet', 'crownwheel', 'click']);
const DEEP = new Set([...FRONT, 'balance', 'hairspring', 'forkbridge', 'cover']);
const lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t), portrait = () => cv.clientWidth < cv.clientHeight * .95;

// ---- 自動撮影のカット割り ----  [方位, 仰角, 傾き, x, y, z, 画角に収める半径]
const SHOTS = [
  { s: 9, r: u => u < .2 ? 1 : 900 ** min(1, (u - .2) / .3), a: [-34, 14, -5, 0, 0, 0, 36], b: [-9, 7, 0, 0, 0, 0, 27], pa: [-34, 14, -5, 0, 0, 0, 31], pb: [-9, 7, 0, 0, 0, 0, 23], ap: 14, t: '時を早める', d: '今の時刻から、900倍速へ。針と歯車が一斉に回り始めます。' },
  { s: 8, r: 240, a: [-30, 42, 10, -4.5, -7, 1.2, 8.2], b: [22, 33, -6, 6.5, 5.5, 1.6, 8.6], ap: 46, hide: TOP, t: '輪列', d: '歯車が、回転を60倍、600倍へと速めていきます。文字盤を外して撮影。' },
  { s: 8, r: .15, a: [-34, 24, 4, -9, -4, .4, 9.5], b: [-8, 12, -3, -9, -4.4, .4, 6.4], ap: 52, t: 'テンプ', d: '毎秒2.5往復。この往復が時間の基準になります。' },
  { s: 9, r: .06, a: [26, -39, 6, -5.2, -7.5, -2, 4.9], b: [6, -32, -4, -5.7, -7.5, -2, 3.6], ap: 50, hide: DEEP, t: '脱進機', d: 'ルビーの爪が、歯を1枚ずつ止めては放します。テンプと受けを外して撮影。' },
  { s: 9, r: 60, w: 1, a: [68, 18, 0, 14, 0, 1, 13], b: [-6, 34, 0, 5.5, 5.4, 1.6, 12.5], ap: 30, hide: TOP, t: '巻き上げ', d: 'りゅうずの回転が、丸穴車と角穴車を通って、ぜんまいに蓄えられます。文字盤を外して撮影。' },
  { s: 8, r: 400, e: [0, 1], a: [26, 9, 0, 0, 0, 0, 30], b: [56, 19, 0, 0, 0, 44, 49], pa: [20, 9, 10, 0, 0, 0, 25], pb: [66, 16, 80, 0, 0, 43, 51], ap: 9, t: '分解', d: 'およそ110点の部品を、動かしたまま組み立ての順に並べます。' },
  { s: 5, r: 400, e: [1, 1], a: [56, 19, 0, 0, 0, 44, 49], b: [44, 27, 0, 0, 0, 46, 45], pa: [66, 16, 80, 0, 0, 43, 51], pb: [56, 24, 74, 0, 0, 44, 46], ap: 9, cont: 1, keep: 1 },
  { s: 10, r: 300, w: 1, e: [1, 1], a: [9, -5, -14, -4.6, 2.4, 132, 12.5], b: [-3, 4, 16, -5.2, 1.2, 12, 11.5], fov: 48, ap: 24, t: '内部へ', d: '風防から地板まで、回る歯車の間を通り抜けます。' },
  { s: 7, r: 900, e: [1, 0], a: [-58, 20, 0, 0, 0, 44, 46], b: [-24, 10, 0, 0, 0, 0, 29], pa: [-66, 16, -80, 0, 0, 43, 51], pb: [-24, 10, -8, 0, 0, 0, 25], ap: 10, t: '組立', d: '' },
  { s: 7, r: 240, w: 1, a: [146, 16, 0, 0, 0, 0, 30], b: [186, 6, 0, 0, 0, 0, 25], ap: 14, t: '裏側', d: '窓の奥で、香箱とテンプが動いています。' },
];
// 部品に触れたとき、その部品の働きがよく見える速さ（'w' は、りゅうずを巻く動き）
const SHOW = { strap: 240, crystal: 900, bezel: 900, caseback: 240, hands: 900, index: 600, dial: 600, motion: 1500, screw: 240, crown: 'w', crownwheel: 'w', ratchet: 'w', click: 'w', mainspring: 'w', case: 240, frame: 240, regulator: 1, jewel: 240, bridge: 240, hairspring: .2, balance: .25, forkbridge: .1, fork: .06, escape: .4, center: 900, third: 120, fourth: 20, barrel: 4000, cover: 4000, plate: 240 };
const say = r => r === '' ? '' : r === 'w' ? '巻き上げ中' : r < .95 ? `${round(1 / r)}分の1の速さ` : r < 1.3 ? '等速' : `${r < 10 ? r.toFixed(1) : Number(r.toPrecision(2))}倍速`;
const pose = (p, fov) => ({ q: Q.pose(p[0], p[1], p[2]), t: [p[3], p[4], p[5]], fit: p[6], fov });
const mixCam = (a, b, t) => ({ q: Q.slerp(a.q, b.q, t), t: V.mix(a.t, b.t, t), fit: a.fit * (b.fit / a.fit) ** t, fov: lerp(a.fov, b.fov, t) });
const lens = c => ({ ...c, d: c.fit / tan(c.fov * PI / 360) });

let E, cam = pose([-20, 9, 0, 0, 0, 0, 26], 24), tween = null, vel = [0, 0], cine = !calm, shot = 0, st = 0, ex = 0, exT = 0, rate = 60, rc = 1, simT = null, simB = 0, windT = 0, windV = 0, wd = 0, picked = false, last = 0, el = 0, names = true, idle = 0, fade = 0, beat = 0, audio = null, spin = 0, shift = 0;
const goto = (c, s = 1.4) => { tween = { a: { ...cam }, b: { fov: 24, ...c }, t: 0, s }; vel = [0, 0]; };
const homePose = () => ex > .3 || exT > .3 ? pose(portrait() ? [66, 16, 80, 0, 0, 43, 52] : [54, 19, 0, 0, 0, 45, 50], 24) : pose([-16, 8, 0, 0, 0, 0, portrait() ? 23.5 : 28], 24);
const press = (g, b) => { for (const q of g.children) q.setAttribute('aria-pressed', q === b); };
function setCine(v) { if (cine === v) return; cine = v; $('cine').setAttribute('aria-pressed', v); $('cap').style.opacity = 0; if (v) { shot = 0; st = 0; fade = 0; $('card').hidden = true; E.focus = null; E.dim = 0; E.reset = 2; } else { E.hide = null; exT = ex; sync(); cam = { ...cam, fov: 24, fit: min(cam.fit, 46) }; wake(); } }
const sync = () => { $('ex').value = exT * 100; $('ex').style.setProperty('--v', exT * 100 + '%'); };
const wake = () => { idle = 0; document.body.classList.remove('quiet'); };
let stTxt = '';
function state() { const r = rc, t = (cine ? say(abs(r - 1) < .1 ? 1 : r) : !$('card').hidden && !picked && SHOW[E.focus] === 'w' ? 'りゅうずを巻いています' : abs(r - 1) < .1 ? '現在時刻で動いています' : r > 2 ? `${say(r)}。テンプは速さを抑えています` : `${say(r)}で動いています`); if (t !== stTxt) $('state').textContent = stTxt = t; }
function caption() { const s = SHOTS[shot]; if (s.keep) return; const c = $('cap'); c.style.opacity = 0; setTimeout(() => { if (!cine) return; c.replaceChildren(); const b = document.createElement('b'), p = document.createElement('span'); b.textContent = s.t; p.textContent = s.d; c.append(b, p); c.style.opacity = 1; }, 450); }

// ---- 音: 1拍を3つの短い打音で合成 ----
let tooth = 0;
function tock(w = 0) { const A = audio, t = A.currentTime + .005; for (const [d, f, v] of w ? [[0, 2900, .10], [.004, 4300, .05]] : [[0, 5200, .10], [.0075, 3600, .06], [.0135, 6400, .16]]) { const s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(); s.buffer = A.nz; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 5; g.gain.setValueAtTime(v, t + d); g.gain.exponentialRampToValueAtTime(.0004, t + d + .035); s.connect(b).connect(g).connect(A.destination); s.start(t + d, Math.random() * .4, .05); } }

// ---- 部品解説: 触れて、寄って、動きを見せて、外す ----  [部品, 方位, 仰角, 傾き, x, y, z, 半径, 触れる点x, y, z, 引き出す量, 回り込む角度]
const TOUR = [
  ['strap', -34, 20, 0, 0, 12, -6, 27, 0, 33, -6, 0, 34], ['crystal', -26, 30, 0, 0, 3, 4.4, 20, 7, 13, 5, 0, 26], ['bezel', -40, 38, 8, 4, 18.5, 2.6, 11.5, 9, 21, 2, 0, 34], ['caseback', 146, 18, 0, 0, 0, -5, 24, 0, -20, -6, 0, 40], ['hands', -14, 26, 0, 0, 1, 3.8, 10.5, 0, 0, 4.2, 0, 14],
  ['index', -20, 30, 0, 1.5, 14.5, 2, 9, 0, 17.3, 2, 0, 24], ['dial', 14, 28, 0, 3, -9.5, 2, 10.5, 9.5, -13.5, 2, 0, 22], ['motion', -12, 32, 0, 1, -1.3, 2.2, 4.8, 2, -2.7, 2.2, 0, 12], ['screw', -28, 32, 0, 2.8, 7.7, 3.2, 5.2, 2.8, 7.7, 2.2, .42, 16], ['crown', 50, 22, 0, 18.5, 0, .6, 8.6, 22.6, 0, 1, 0, -16],
  ['crownwheel', 22, 30, 0, 11, .3, 1.6, 6.6, 12.6, -1.4, 1.8, 0, -14], ['ratchet', -16, 30, 0, 3.6, 7, 1.6, 8.8, 5.5, 12, 1.8, 0, 14], ['click', -18, 36, 0, -3.6, 10.6, 1.6, 3.5, -4.3, 11.4, 1.8, 0, 10], ['case', -40, 24, 0, 0, 0, 0, 23, 12.6, 15, 1.6, 0, 36], ['frame', 26, 30, 0, 0, 5, 0, 20, 0, 18.4, -1.2, 0, -34],
  ['regulator', -16, 32, 0, -8.2, -3.4, 1.5, 4, -6.4, -2.9, 1.5, 0, 10], ['jewel', -14, 34, 0, 2.2, -4.2, 1.2, 4.4, 3.3, -4.3, 1.4, 0, 16], ['bridge', -26, 36, 4, -.5, -2.6, 1.2, 11, 5.5, 13.6, 1.4, 0, 30], ['hairspring', -12, 32, 0, -9.3, -4, 0, 4.2, -9.3, -1.6, 0, 0, 10], ['balance', -20, 34, 0, -9.3, -4, -.9, 6.2, -9.3, -8.6, -.7, 0, 12],
  ['forkbridge', -10, 34, 0, -6.4, -7, -1.7, 3.9, -6.6, -6.8, -1.5, 0, 12], ['fork', -26, 34, 0, -5.9, -7.3, -2, 3.7, -7, -6, -2, 0, 10], ['center', -14, 30, 0, .4, -1.2, 0, 6.8, -3.6, 2.4, .1, 0, 14], ['third', 12, 32, 0, 2.6, -5, -.7, 6, 6.6, -5.4, -.8, 0, -14], ['fourth', -10, 32, 0, 0, -7.6, -1.2, 5.4, 0, -11.3, -1.4, 0, 14],
  ['escape', -20, 34, 0, -5.0, -8.5, -2, 3.7, -5.4, -10.5, -2, 0, 16], ['mainspring', -16, 38, 0, 2.8, 7.7, -1, 7.2, 2.8, 11.6, -.6, 0, 14], ['barrel', 14, 34, 0, 2.8, 7.7, -1.6, 8.6, 8.8, 8, -1.6, 0, -16], ['plate', -50, 30, 0, 0, 0, -2.4, 17.5, -8, 7.5, -1.2, 0, 90],
];
const KEEP = { crown: 'click', crownwheel: 'click', ratchet: 'click', fork: 'escape', plate: 'end' }; // 連動を見せるため、まとめて外す部品
const NEAR = { crown: ['crownwheel', 'ratchet'], crownwheel: ['crown', 'ratchet'], ratchet: ['crownwheel', 'click', 'mainspring'], click: ['ratchet'], fork: ['escape'], escape: ['fork'], hairspring: ['balance'], balance: ['hairspring'], regulator: ['hairspring', 'balance'], center: ['third'], third: ['center', 'fourth'], fourth: ['third'], mainspring: ['barrel'], jewel: ['third', 'fourth', 'center'], bridge: ['third', 'fourth', 'center', 'balance'], crystal: ['hands'], motion: ['center'] };
const at = id => TOUR.findIndex(t => t[0] === id), goes = i => TOUR.filter((t, k) => k <= i && (KEEP[t[0]] || t[0]) === TOUR[i][0]).map(t => t[0]);
const I_MS = at('mainspring'), T_IN = .55, T_ZOOM = .8, tDur = i => 2.45 + INFO[TOUR[i][0]][1].length * .054, T_AT = [0]; TOUR.forEach((_, i) => T_AT.push(T_AT[i] + tDur(i)));
const T_END = T_AT[TOUR.length], T_ALL = T_END + 9.2; let tour = -1;
const wide = i => TOUR[i] && TOUR[i][0] === 'caseback' ? pose([168, 12, 0, 0, 0, 0, portrait() ? 25 : 29], 24) : pose([-15 + 11 * sin(i * .8), 13, 0, 0, 0, 0, portrait() ? 23.5 : 28], 24);
const sm = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return ease(t); };
function setTour(v) {
  if (v && tour < 0) { if (cine) setCine(false); tour = 0; tweenIn = { ...cam }; exT = ex = 0; sync(); $('card').hidden = true; document.body.classList.add('tour'); document.body.classList.remove('quiet'); }
  else if (!v && tour >= 0) { tour = -1; E.lift = null; E.focus = null; E.dim = 0; E.hide = null; ex = exT = 0; sync(); document.body.classList.remove('tour'); $('tc').style.visibility = 'hidden'; $('tap').style.opacity = 0; $('cap').style.opacity = 0; goto(homePose()); }
  $('tour').setAttribute('aria-pressed', !!v);
}
let tweenIn = null, tIdx = -1;
function tourFrame(dt) {
  tour += dt; let i = 0; while (i < TOUR.length - 1 && tour >= T_AT[i + 1]) i++; const u = tour - T_AT[i], D = tDur(i), s = TOUR[i], L = new Map(); let c, f = 1, tapO = 0;
  if (tour < T_END) {
    const W0 = i || !tweenIn ? wide(i) : tweenIn, W1 = wide(i), drift = (q, k) => { const p = q.slice(1, 8); p[0] += q[12] * k; p[6] *= 1 - .07 * k; return pose(p, 24); };
    const hold = drift(s, min(1, max(0, (u - T_IN) / (D - T_IN))));
    const prev = i ? drift(TOUR[i - 1], 1) : W0;
    // 前の部品から少し引いて全体の中の位置を見せ、触れてから寄る
    const small = min(prev.fit, s[7]) , back = mixCam(prev, W1, .8), mid = { ...back, fit: min(back.fit, max(15, small * 2.4)) };
    c = u < T_IN ? mixCam(prev, mid, sm(-.12, T_IN, u)) : mixCam(mid, hold, sm(T_IN, T_IN + T_ZOOM, u));
    const ease1 = (k, x) => lerp(TOUR[k][11] || 0, 1, min(1, max(0, x)));
    for (let k = 0; k < i - 1; k++) for (const id of goes(k)) L.set(id, 1); if (i) for (const id of goes(i - 1)) L.set(id, ease1(id === TOUR[i - 1][0] ? i - 1 : 0, (u + .32) / .8));
    if (s[11]) L.set(s[0], s[11] * sm(1.0, D - .4, u)); if (u > D - .32) for (const id of goes(i)) L.set(id, ease1(id === s[0] ? i : 0, (u - D + .32) / .8));
    if (i > I_MS) L.set('cover', 1); if (s[0] === 'mainspring') L.set('cover', sm(.7, 1.3, u));
    const p = E.cam && E.screen([s[8], s[9], s[10]]); tapO = sm(T_IN - .22, T_IN - .06, u) * (1 - sm(T_IN + .10, T_IN + .34, u)); if (p) { const press = 1 - .3 * sm(T_IN - .1, T_IN, u) + .75 * sm(T_IN, T_IN + .3, u); $('tap').style.transform = `translate(${p[0] * cv.clientWidth}px,${p[1] * cv.clientHeight}px) scale(${press})`; }
    if (tIdx !== i) { tIdx = i; $('tc').querySelector('em').textContent = `${i + 1} / ${TOUR.length}`; $('tc').querySelector('b').textContent = INFO[s[0]][0]; $('tc').querySelector('span').textContent = INFO[s[0]][1]; $('tc').querySelector('u').textContent = s[0] === 'plate' ? '' : say(SHOW[s[0]]); }
    $('tc').querySelector('u').style.opacity = sm(T_IN + .15, T_IN + .5, u) * (1 - sm(D - .2, D, u));
    $('tc').style.visibility = 'visible'; $('tc').style.opacity = i ? 1 : sm(T_IN, T_IN + .5, u); $('tc').querySelector('i').style.setProperty('--p', min(100, tour / T_END * 100) + '%'); $('tc').querySelector('div').style.opacity = sm(T_IN + .15, T_IN + .5, u) * (1 - sm(D - .2, D, u));
    ex = 0; E.focus = s[0]; E.near = NEAR[s[0]] || null; E.dim = .66 * sm(T_IN + .25, T_IN + .9, u) * (1 - sm(D - .45, D - .05, u));
  } else { // 最後に、並べた部品を組み立て直す
    const v = tour - T_END, P = portrait(); f = v < .35 ? 1 - v / .35 : min(1, (v - .35) / .5); if (v < .35) { for (const t of TOUR) L.set(t[0], 1); }
    E.focus = null; const A = pose(P ? [66, 16, 80, 0, 0, 44, 55] : [54, 19, 0, 0, 0, 45, 52], 24), B = pose(P ? [60, 20, 76, 0, 0, 44, 53] : [46, 23, 0, 0, 0, 45, 50], 24), C = pose([-14, 8, 0, 0, 0, 0, P ? 23.5 : 28], 24); c = v < 2.4 ? mixCam(A, B, max(0, v - .35) / 2.05) : mixCam(B, C, sm(2.4, 6.2, v)); ex = v < .35 ? 0 : 1 - sm(2.4, 6.0, v);
    $('tc').style.opacity = v < .35 ? 1 - v / .35 : sm(.7, 1.2, v); if (v > .35 && tIdx !== 99) { tIdx = 99; $('tc').querySelector('em').textContent = '29 / 29'; $('tc').querySelector('i').style.setProperty('--p', '100%'); $('tc').querySelector('b').textContent = '組み立て'; $('tc').querySelector('span').textContent = '29種、およそ110点の部品が、再び時を刻みます。'; } if (v > .35) { $('tc').querySelector('u').textContent = say(abs(rc - 1) < .1 ? 1 : rc); $('tc').querySelector('u').style.opacity = 1; } $('tc').querySelector('div').style.opacity = 1;
  }
  $('tap').style.opacity = tapO * .95; E.lift = L; const v = tour - T_END, r = tour < T_END ? SHOW[s[0]] : v < 6.4 ? 900 : 1; return { c: { ...c, ap: 5 + 220 / (c.fit + 1.5) }, f, r: r === 'w' ? 60 : r, w: r === 'w', reg: s[0] === 'regulator' && tour < T_END ? .20 * sin((u - .9) * 2.6) * sm(.9, 1.3, u) : 0, flex: s[0] === 'strap' && tour < T_END ? .13 * (1 - cos((u - .7) * 2.9)) * sm(.7, 1.2, u) : 0 };
}

// ---- 名称の表示 ----
const TAGS = [['crystal', 0, 17, 5, 119], ['bezel', 0, -23, 3, 108], ['hands', 0, 0, 4, 100], ['dial', 0, -17, 2, 86], ['motion', 0, 2.4, 2, 79], ['ratchet', 2.8, 13.8, 1.8, 65], ['bridge', 4, -13.8, 1.4, 50], ['balance', -9.3, -8.6, -1, 33], ['mainspring', 2.8, 13.4, -1, 31], ['escape', -4.4, -11.5, -2, 26], ['plate', 9.5, -11.5, -2, 15], ['crown', 37, 0, 0, 0], ['caseback', 0, -21, -6, -20]];
const lab = TAGS.map(t => { const b = document.createElement('button'); b.textContent = INFO[t[0]][0]; b.hidden = true; b.onclick = () => info(t[0]); $('labels').append(b); return b; });
function info(id) { const i = INFO[id]; if (!i) return; $('card').hidden = false; $('card').children[0].textContent = i[0]; $('card').children[1].textContent = i[1]; E.focus = id; E.near = NEAR[id] || null; picked = false; wake(); }
let labOn = false;
function layout() {
  const on = names && !cine && tour < 0 && ex > .72; if (on !== labOn) { labOn = on; for (const b of lab) b.hidden = !on; if (!on) $('lines').replaceChildren(); } if (!on) return;
  const W = cv.clientWidth, H = cv.clientHeight, P = TAGS.map((t, i) => { const e = E.offset({ dz: t[4] }), s = E.screen([t[1], t[2], t[3] + t[4] * e]); return { i, x: s[0] * W, y: s[1] * H, w: lab[i].offsetWidth || 60 }; });
  const top = 74, bot = H - ($('bar').offsetHeight || 60) - 30, vert = abs(P[0].y - P[11].y) > abs(P[0].x - P[11].x); let out = '';
  const V2 = P.filter(p => { const ok = p.x > -W * .06 && p.x < W * 1.06 && p.y > top - 34 && p.y < bot + 26; lab[p.i].hidden = !ok; return ok; });
  for (const side of [0, 1]) {
    const L = V2.filter((_, k) => k % 2 === side);
    if (vert) { L.sort((a, b) => a.y - b.y); let y = top; for (const p of L) { p.ly = max(p.y, y); y = p.ly + 27; } let m = bot; for (let k = L.length - 1; k >= 0; k--) { L[k].ly = min(L[k].ly, m); m = L[k].ly - 27; } for (const p of L) p.lx = side ? W - 10 - p.w : 10; }
    else { L.sort((a, b) => a.x - b.x); let x = 12; for (const p of L) { p.lx = max(p.x - p.w / 2, x); x = p.lx + p.w + 10; } let m = W - 12; for (let k = L.length - 1; k >= 0; k--) { L[k].lx = min(L[k].lx, m - L[k].w); m = L[k].lx - 10; } for (const p of L) p.ly = side ? bot - 8 : top + 14; }
  }
  for (const p of V2) { lab[p.i].style.transform = `translate(${p.lx.toFixed(1)}px,${(p.ly - 13).toFixed(1)}px)`; const X = vert ? (p.lx < W / 2 ? p.lx + p.w + 2 : p.lx - 2) : p.lx + p.w / 2, Y = vert ? p.ly : p.ly + (p.ly < H / 2 ? 14 : -14); out += `<path d="M${X.toFixed(1)} ${Y.toFixed(1)}L${p.x.toFixed(1)} ${p.y.toFixed(1)}"/><circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="2.2"/>`; }
  $('lines').innerHTML = out;
}

// ---- 毎フレーム ----
let slow = 0, good = 0, cool = 90, lock = false;
function tune(ms) { // 実測の速さに合わせて描画の細かさを調整
  if (cool-- > 0) return; slow = ms > 23 ? slow + 1 : max(0, slow - .5); good = ms < 18.5 ? good + 1 : max(0, good - 2);
  if (slow > 22 && E.scale < .6 && !E.lite) { E.lighten(); slow = 0; cool = 90; } else if (slow > 22 && E.scale > .42) { E.scale = max(.42, E.scale * (ms > 45 ? .7 : .85)); slow = good = 0; cool = 50; if (lock === 1) lock = 2; } else if (good > 260 && E.scale < 1 && lock !== 2) { E.scale = min(1, E.scale * 1.12); good = 0; cool = 50; lock = 1; }
}
let fastNow = false, nowT = () => { const d = new Date(); return (d.getHours() % 12) * 3600 + d.getMinutes() * 60 + d.getSeconds() + d.getMilliseconds() / 1000; };
export function step(dt) {
  el += dt; let c, r = rate, cut = false, f = 1, wind = false, reg = 0, flex = 0;
  if (cine) {
    const p = portrait(); let s = SHOTS[shot]; st += dt; if (st >= s.s) { st -= s.s; shot = (shot + 1) % SHOTS.length; s = SHOTS[shot]; if (!s.cont) { cut = true; E.reset = 2; } caption(); }
    const u = st / s.s, k = lerp(u, ease(u), s.cont ? .5 : .62), a = pose(p && s.pa || s.a, s.fov || 24), b = pose(p && s.pb || s.b, s.fov || 24); c = mixCam(a, b, s.e && s.e[0] !== s.e[1] ? ease(u) : k); c.ap = s.ap; r = s.r.call ? s.r(u) : s.r; wind = !!s.w; ex = s.e ? lerp(s.e[0], s.e[1], ease(min(1, u * 1.12))) : 0; exT = ex; if (E.fr % 6 === 0) sync(); E.hide = s.hide || null;
    const nx = SHOTS[(shot + 1) % SHOTS.length]; f = min(1, s.cont ? 1 : st / .45, nx.cont ? 1 : (s.s - st) / .35); cam = { q: c.q, t: c.t, fit: c.fit, fov: c.fov }; spin = lerp(spin, sin(el * .23) * .30, cut ? 1 : .05);
  } else if (tour >= 0) {
    const o = tourFrame(dt); c = o.c; f = o.f; cam = { q: c.q, t: c.t, fit: c.fit, fov: c.fov }; r = o.r; wind = o.w; reg = o.reg; flex = o.flex; spin = lerp(spin, sin(el * .23) * .26, .05); if (tour > T_ALL) { setTour(false); cam = homePose(); tween = null; }
  } else {
    ex += (exT - ex) * (1 - exp(-dt * 3.2)); if (abs(ex - exT) < .0005) ex = exT;
    if (tween) { tween.t = min(1, tween.t + dt / tween.s); cam = mixCam(tween.a, tween.b, ease(tween.t)); if (tween.t >= 1) tween = null; }
    else if (abs(vel[0]) + abs(vel[1]) > .0004 && !ptr.size) { turn(vel[0] * dt * 60, vel[1] * dt * 60); const k = exp(-dt * 3.4); vel[0] *= k; vel[1] *= k; }
    c = { ...cam, ap: 7 + 330 / (cam.fit + 1.5) }; E.dim += (($('card').hidden ? 0 : .55) - E.dim) * min(1, dt * 4); if ($('card').hidden && E.dim < .01) E.focus = null; if (!$('card').hidden && !picked) { const q = SHOW[E.focus]; if (q === 'w') wind = true, r = 60; else if (q) r = q; if (E.focus === 'regulator') reg = .2 * sin(el * 2.6); if (E.focus === 'strap') flex = .13 * (1 - cos(el * 2.6)); } spin += (sin(el * .2) * (calm ? 0 : .16) - spin) * min(1, dt);
  }
  E.explode = max(0, min(1, ex));
  // 時の進み: 速さは滑らかに変え、等速に戻ると現在時刻へ追いつく
  const N = nowT(); if (simT === null) simT = simB = N; rc = cut ? r : exp(lerp(log(rc), log(r), 1 - exp(-dt * 5))); if (abs(rc / r - 1) < .01) rc = r;
  let dT = dt * rc; if (r === 1 && rc < 1.6 && (tour < 0 || tour > T_END)) { let d = (N - simT - dT) % 43200; if (d > 21600) d -= 43200; if (d < -21600) d += 43200; dT += abs(d) < .004 ? d : d * (1 - exp(-dt * 2.2)); }
  simT += dT; const fast = abs(dT) > dt * 2.2; let dB = dT; if (fast) { dB = dt * 1.15; simB += dB; } else simB = simT; fastNow = fast;
  windV += ((wind ? 1 : 0) - windV) * min(1, dt * 6); windT += dt * windV; const turnAt = x => { const c = 1.12, n = floor(x / c), q = min(1, (x / c - n) / .8); return (n + ease(q)) * .98; }, W0 = turnAt(windT - dt * windV), W1 = turnAt(windT);
  wd = max(-2.7, min(2.9, wd + (W1 - W0) / 6.2832 * 2.2 - dT / 25200));
  { const w = tour >= 0 ? .26 : document.body.classList.contains('quiet') ? 0 : ($('bar').offsetHeight || 0) / cv.clientHeight * (portrait() ? .92 : .8); shift += (w - shift) * min(1, dt * (el < .2 ? 60 : 2.2)); } fade += (1 - fade) * min(1, dt * 2.2); E.frame({ cam: { ...lens(c), shift }, T: simT + 43200, dT, Tb: simB + 43200, dTb: dB, fast, ko: { wind: W1, reg, flex }, dW: W1 - W0, wd, spin, spin2: spin * .6, t: el, fade: f * fade, cut });
  if (E.k.beat !== beat) { beat = E.k.beat; if (audio && audio.state === 'running' && !fast) tock(); }
  { const q = floor(W1 * 58 / 6.2832); if (q !== tooth) { tooth = q; if (audio && audio.state === 'running') tock(1); } } if (E.fr % 5 === 0) { state(); if (!$('card').hidden) $('card').children[2].textContent = say(!picked && SHOW[E.focus] === 'w' ? 'w' : abs(rc - 1) < .1 ? 1 : rc); }
  layout(); idle += dt; if (cine && idle > 4.5) document.body.classList.add('quiet'); $('cap').style.bottom = document.body.classList.contains('quiet') ? '' : $('bar').offsetHeight + 28 + 'px';
}
function loop(t) { requestAnimationFrame(loop); const ms = t - last; last = t; if (document.hidden) return; try { step(min(.1, max(.001, ms / 1000))); } catch (e) { console.error(e); } if (ms < 400) tune(ms); }

// ---- 指とマウス ----
const ptr = new Map(); let down = null, pinch = null;
const turn = (x, y) => { cam.q = Q.norm(Q.mul(Q.mul(cam.q, Q.axis([0, 1, 0], -x)), Q.axis([1, 0, 0], -y))); };
const manual = () => { if (tour >= 0) { const k = { ...cam }; setTour(false); cam = k; } if (cine) setCine(false); tween = null; };
const zoom = k => { cam.fit = max(2.4, min(90, cam.fit * k)); };
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 1) { down = [e.clientX, e.clientY, performance.now()]; vel = [0, 0]; } else { down = null; const [a, b] = [...ptr.values()]; pinch = [hypot(a[0] - b[0], a[1] - b[1]), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(b[1] - a[1], b[0] - a[0])]; } });
cv.addEventListener('pointermove', e => {
  const o = ptr.get(e.pointerId); if (!o) return; const x = e.clientX - o[0], y = e.clientY - o[1];
  if (ptr.size === 1) { if (down && hypot(e.clientX - down[0], e.clientY - down[1]) < 7) return; down = null; manual(); idle = 0; ptr.set(e.pointerId, [e.clientX, e.clientY]); const s = 3.4 / min(cv.clientWidth, cv.clientHeight), m = e.shiftKey || e.buttons === 2; if (m) pan(x, y); else { turn(x * s, y * s); vel = [vel[0] * .6 + x * s * .4, vel[1] * .6 + y * s * .4]; } }
  else { ptr.set(e.pointerId, [e.clientX, e.clientY]); const [a, b] = [...ptr.values()], n = [hypot(a[0] - b[0], a[1] - b[1]), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(b[1] - a[1], b[0] - a[0])]; if (pinch) { manual(); zoom(pinch[0] / max(20, n[0])); pan(n[1] - pinch[1], n[2] - pinch[2]); let w = n[3] - pinch[3]; if (abs(w) < 1) cam.q = Q.norm(Q.mul(cam.q, Q.axis([0, 0, 1], w))); } pinch = n; }
});
const pan = (x, y) => { const k = 2 * cam.fit / min(cv.clientWidth, cv.clientHeight); cam.t = V.add(V.add(cam.t, Q.rot(cam.q, [1, 0, 0]), -x * k), Q.rot(cam.q, [0, 1, 0]), y * k); const l = hypot(cam.t[0], cam.t[1]); if (l > 40) { cam.t[0] *= 40 / l; cam.t[1] *= 40 / l; } cam.t[2] = max(-45, min(130, cam.t[2])); };
const up = e => { const had = ptr.delete(e.pointerId); if (ptr.size < 2) pinch = null; if (had && down && e.type === 'pointerup' && performance.now() - down[2] < 450) tap(e.clientX, e.clientY); down = null; };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => { e.preventDefault(); manual(); wake(); zoom(exp(max(-60, min(60, e.deltaY)) * (e.ctrlKey ? .012 : .0022))); }, { passive: false });
cv.addEventListener('keydown', e => { const k = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, -.12], ArrowDown: [0, .12] }[e.key]; if (k) { e.preventDefault(); manual(); turn(...k); } else if (e.key === '+' || e.key === '=') { manual(); zoom(.88); } else if (e.key === '-') { manual(); zoom(1.14); } });
function tap(x, y) {
  if (tour >= 0) { setTour(false); return; } if (cine) { wake(); return; } wake(); const u = x / cv.clientWidth, v = y / cv.clientHeight, i = E.pick(u, v); if (i < 0) { $('card').hidden = true; return; }
  const p = E.parts[i]; info(p.id); const C = E.cam, asp = E.asp, dx = (u * 2 - 1) * asp / C.y, dy = (1 - v * 2 - C.shift) / C.y, ray = V.norm([0, 1, 2].map(k => C.fwd[k] + C.r[k] * dx + C.u[k] * dy)), z = E.world(p)[2] + ({ case: 0, plate: -1.5, dial: 2.6, index: 2.6, hands: 3.8, bezel: 4, caseback: -5 }[p.id] ?? .5); let q;
  if (abs(ray[2]) > .12) { const t = (z - C.eye[2]) / ray[2]; q = V.add(C.eye, ray, t); if (t < 0 || hypot(q[0], q[1]) > 30) q = null; } if (!q || p.id === 'strap' || p.id === 'crown') q = p.id === 'crown' ? [22 + (p.dx || 0) * ex, 0, 0] : q || E.world(p);
  const fit = { case: 20, strap: 26, bezel: 16, dial: 12, index: 5, regulator: 5, forkbridge: 4, frame: 18, caseback: 18, plate: 12, bridge: 9, hands: 9, crown: 9, barrel: 9, mainspring: 8, ratchet: 9, screw: 4.5, jewel: 3.6, escape: 5, fork: 4.4, hairspring: 5, balance: 7 }[p.id] || 7; goto({ q: cam.q, t: q, fit: min(cam.fit, fit) }, 1.1);
}
// ---- 操作盤 ----
$('ex').addEventListener('input', () => { if (cine) setCine(false); const v = $('ex').value / 100, was = exT; exT = v; $('ex').style.setProperty('--v', v * 100 + '%'); if (was < .04 && v >= .04 || was > .04 && v <= .04) { exT = v; $('card').hidden = true; goto(v >= .04 ? pose(portrait() ? [66, 16, 80, 0, 0, 43, 52] : [54, 19, 0, 0, 0, 45, 50], 24) : pose([-16, 8, 0, 0, 0, 0, portrait() ? 23.5 : 28], 24), 1.9); } wake(); });
$('spd').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (cine) setCine(false); rate = +b.dataset.v; picked = true; press($('spd'), b); };
$('lit').onclick = e => { const b = e.target.closest('button'); if (!b) return; E.mode = +b.dataset.v; press($('lit'), b); wake(); };
$('cine').onclick = () => { setCine(!cine); if (!cine) goto(homePose()); else caption(); };
$('tour').onclick = () => setTour(tour < 0);
$('home').onclick = () => { if (cine) setCine(false); $('card').hidden = true; goto(homePose()); };
$('names').onclick = () => { names = !names; $('names').setAttribute('aria-pressed', names); };
$('close').onclick = () => { $('card').hidden = true; };
$('snd').onclick = () => { if (!audio) { audio = new (window.AudioContext || window.webkitAudioContext)(); const b = audio.nz = audio.createBuffer(1, audio.sampleRate * .5, audio.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const on = $('snd').getAttribute('aria-pressed') !== 'true'; on ? audio.resume() : audio.suspend(); $('snd').setAttribute('aria-pressed', on); wake(); };
addEventListener('pointermove', () => { if (!mobile) wake(); });

// ---- 開始 ----
try {
  E = new Engine(cv, mobile);
  await E.init(p => $('load').style.setProperty('--p', p * 100 + '%'));
  $('cine').setAttribute('aria-pressed', cine); if (cine) caption(); else cam = homePose(); self.__app = { E, step, set: o => { if ('shot' in o) { cine = true; shot = o.shot; st = o.st || 0; caption(); } if ('ex' in o) { setCine(false); ex = exT = o.ex; cam = homePose(); sync(); } if (o.cam) cam = { ...cam, ...o.cam }; if ('rate' in o) { rate = o.rate; picked = true; } if (o.sim) { simT = simB = nowT(); rc = 1; windT = windV = 0; wd = 0; } if ('el' in o) el = o.el; if ('tour' in o) { setTour(true); tour = o.tour; tweenIn = homePose(); tIdx = -1; } if (o.clock) nowT = o.clock; fade = 1; }, T_AT, T_ALL, T_END, TOUR, SHOW, say, setCine, info, get rc() { return rc; }, get fast() { return fastNow; }, get beat() { return beat; }, get tooth() { return tooth; } };
  $('load').classList.add('done'); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); location.reload(); });
  if (!self.__hold) requestAnimationFrame(t => { last = t; requestAnimationFrame(loop); });
} catch (e) { console.error(e); $('load').querySelector('p').textContent = 'この端末のブラウザでは、必要な描画機能（WebGL2）を利用できませんでした。別のブラウザかパソコンでお試しください。'; $('load').querySelector('i').style.display = 'none'; }
