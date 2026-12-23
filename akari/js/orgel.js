// オルゴール: 箱と蓋、ツリー、耳、踊り子の形は a/ のモデル。ここでは内側、回転台、灯りの粒と、動きを作る
import{M,clamp,mix,sstep}from'./math.js';
import{Toy,K}from'./toy.js';
import{solve}from'./ride.js';
const T=6.2831853;
// 半分の幅と奥行き、合わせ目の高さ(m)
export const HW=.7525,HD=.577,BH=.7492,LH=.295,STAGE=BH+.05,PIV=[0,BH,-HD],SR=.50;
export function body(){const t=new Toy(),w=.055,X=HW-w,Z=HD-w,r=(x0,x1,z0,z1)=>t.quad([x0,BH+.003,z1],[x1,BH+.003,z1],[x1,BH+.003,z0],[x0,BH+.003,z0],[.62,.09,.20],K.plain),o=.005;r(-HW+o,HW-o,Z,HD-o);r(-HW+o,HW-o,-HD+o,-Z);r(-HW+o,-X,-Z,Z);r(X,HW-o,-Z,Z);
  const F=.22,q=(a,b)=>t.quad([a[0],F,a[1]],[b[0],F,b[1]],[b[0],BH+.003,b[1]],[a[0],BH+.003,a[1]],[.30,.05,.17],K.velvet);q([X,Z],[-X,Z]);q([-X,-Z],[X,-Z]);q([-X,Z],[-X,-Z]);q([X,-Z],[X,Z]);t.quad([-X,F,Z],[X,F,Z],[X,F,-Z],[-X,F,-Z],[.24,.04,.14],K.velvet);return t}
export function lid(){const t=new Toy(),D=HD,w=.055,X=HW-w,Z0=w,Z1=2*D-w,o=.014,r=(x0,x1,z0,z1)=>t.quad([x0,-.002,z0],[x1,-.002,z0],[x1,-.002,z1],[x0,-.002,z1],[.62,.09,.20],K.plain);r(-HW+o,HW-o,Z1,2*D-o);r(-HW+o,HW-o,o,Z0);r(-HW+o,-X,Z0,Z1);r(X,HW-o,Z0,Z1);
  const e=.12;t.quad([-X,e,Z0],[X,e,Z0],[X,e,Z1],[-X,e,Z1],[.40,.07,.22],K.velvet,[[-X,-D],[X,-D],[X,D],[-X,D]]);for(const[a,b]of[[[X,Z0],[-X,Z0]],[[-X,Z1],[X,Z1]],[[-X,Z0],[-X,Z1]],[[X,Z1],[X,Z0]]])t.quad([a[0],-.002,a[1]],[b[0],-.002,b[1]],[b[0],e,b[1]],[a[0],e,a[1]],[.24,.04,.14],K.velvet);return t}
// 回転台。上面が y=0
export function stage(){const t=new Toy(),r=SR;t.lathe([[r-.03,-.30],[r-.03,-.052],[r,-.050],[r,-.006],[r-.006,0]],56,[.86,.93,1],K.stage);t.lathe([[r-.006,0],[r-.08,0.002],[r-.09,.004],[0,.004]],56,[.93,.97,1],K.stage);return t}
// ツリーの枝先の灯りと、てっぺんの星
export function lights(L){const t=new Toy();L.forEach((p,i)=>t.ball(p,.0095+.005*(i*.618%1),[.8,1,1],K.star,6,5));t.star([0,L.top+.030,0],.075,[.85,1,1],K.star,.36,.42);return t}
// 踊り子。0腰 1胸 2頭 3,4右腕 5,6左腕 7すそ 8,9耳 10,11足
export function dance(D,b){const s=Math.sin,p=b*Math.PI,w=s(p),u=Math.abs(w),k=s(p-.9),q=[];q[0]=M.mul(M.tr(.012*w,.030*u,0),M.rz(-.06*w));q[1]=M.mul(M.rz(.11*w),M.ry(.12*k));q[2]=M.mul(M.rz(.13*k),M.rx(-.05+.05*u));
  const lift=(g,f)=>.30+.55*s(p+f);q[3]=M.mul(M.rz(-lift(-1,0)),M.ry(.15));q[4]=M.rz(-.30-.35*s(p-.5));q[5]=M.mul(M.rz(lift(1,2.2)),M.ry(-.15));q[6]=M.rz(.30+.35*s(p+1.7));const f=1+.10*Math.abs(s(p-.7));q[7]=M.mul(M.mul(M.rz(.10*k),M.ry(-.16*s(p-1.2))),M.sc(f,1-.05*u,f));q[8]=M.mul(M.rx(-.16-.30*Math.abs(s(p-.6))),M.rz(.10*k));q[9]=M.mul(M.rx(-.10-.22*Math.abs(s(p-.9))),M.rz(.10*k));q[10]=M.rx(-.30*Math.max(0,w));q[11]=M.rx(-.30*Math.max(0,-w));return solve('bunny',D,q,12).B}
// 耳。根元から先へ少しずつ曲げる
export function ears(m,e){const q=[];for(let i=1;i<6;i++)q[i]=M.rz(-e/5);return solve('ear',m,q,6,1).B}
// ---- 動き ---- s: 開いてからの秒数、beat: 拍 → 各部の行列
const back=(u,c=1.7)=>{u=clamp(u);u-=1;return 1+u*u*((c+1)*u+c)},spring=(t,f,d)=>t<=0?0:1-Math.exp(-d*t)*Math.cos(f*t);
export function motion(s,beat){const fr=beat-Math.floor(beat),bob=Math.exp(-fr*5);return{lid:1.98*spring(s,9.5,6.5),rise:back((s-.16)/.42,1.3),ear:[mix(2.75,.16*bob,spring(s-.42,10.5,5.2)),mix(2.75,.16*bob,spring(s-.54,10.5,5.2))],tree:back((s-.26)/.55,1.9),spin:beat*Math.PI*.5,turn:.55*Math.sin(beat*Math.PI*.5)+T*sstep(.70,1,beat/4%1),bob,glow:clamp((s-.12)/.5)}}
