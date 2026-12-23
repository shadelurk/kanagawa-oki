// 音: 夜の街を走る、ファンク仕立ての「ジングルベル」(1857)。ドラム、ベース、エレピ、鈴、ブラスを波形から作り、拍に合わせて並べる
import{rng,clamp}from'./math.js';
const F=n=>440*2**((n-69)/12),TAU=6.2831853;
export const BPM=126,SPB=60/BPM,BAR=SPB*4;
const SC=[0,2,4,5,7,9,11],third=m=>{const o=Math.floor(m/12),i=SC.indexOf(m%12);return i<2?(o-1)*12+SC[i+5]:o*12+SC[i-2]};
export class Sound{
  constructor(ac){this.ac=ac;const g=v=>{const n=ac.createGain();n.gain.value=v;return n},c=ac.createDynamicsCompressor();c.threshold.value=-13;c.ratio.value=3.4;c.attack.value=.004;c.release.value=.16;this.master=g(.86);this.master.connect(c);const lm=ac.createDynamicsCompressor();lm.threshold.value=-5;lm.knee.value=0;lm.ratio.value=20;lm.attack.value=.001;lm.release.value=.08;c.connect(lm);const og=g(.80);lm.connect(og);og.connect(ac.destination);
    const L=Math.floor(ac.sampleRate*1.7),ir=ac.createBuffer(2,L,ac.sampleRate),r=rng(3);for(let k=0;k<2;k++){const d=ir.getChannelData(k);let y=0;for(let i=0;i<L;i++){const t=i/L;y+=(.6*Math.exp(-t*2)+.1)*((r()*2-1)-y);d[i]=y*Math.exp(-t*6)*Math.min(1,i/600)*1.5}}const cv=ac.createConvolver();cv.buffer=ir;this.wet=g(.5);this.wet.connect(cv);cv.connect(this.master);
    const bus=(v,w)=>{const a=g(v),b=g(w);a.connect(this.master);a.connect(b);b.connect(this.wet);return a};this.drum=bus(.90,.05);this.bassB=bus(.56,0);this.keys=bus(1.42,.24);this.bells=bus(1.36,.42);this.fx=bus(.85,.50);
    // 低い太鼓に合わせて和音を少し沈ませ、うねりを出す
    this.duck=g(1);this.duck.connect(this.keys);this.bank()}
  bank(){const SR=32000,ac=this.ac,R=rng(9),mk=(sec,f)=>{const b=ac.createBuffer(1,Math.floor(SR*sec),SR);f(b.getChannelData(0));return b};this.bk={};this.one={};
    const lp=(d,fc,q=.7)=>{let l=0,b=0;for(let i=0;i<d.length;i++){const c=2*Math.sin(Math.PI*Math.min(.24,(typeof fc=='function'?fc(i/SR):fc)/SR));const h=d[i]-l-b/q;b+=c*h;l+=c*b;d[i]=l}},hp=(d,fc)=>{const a=1/(1+TAU*fc/SR);let y=0,x=0;for(let i=0;i<d.length;i++){y=a*(y+d[i]-x);x=d[i];d[i]=y}};
    const saw=(d,f,cents=0,v=0)=>{const k0=f*2**(cents/1200)/SR;let p=R();for(let i=0;i<d.length;i++){const k=k0*(1+(v?v*Math.sin(TAU*5.4*i/SR)*Math.min(1,i/SR*3):0));p+=k;if(p>=1)p-=1;let y=2*p-1;if(p<k){const t=p/k;y-=t+t-t*t-1}else if(p>1-k){const t=(p-1)/k;y-=t*t+t+t+1}d[i]+=y}};
    const one=(n,sec,f)=>this.one[n]=mk(sec,f),multi=(k,ns,sec,f)=>this.bk[k]=ns.map(n=>[n,mk(sec,d=>f(d,F(n)))]);
    one('kick',.32,d=>{let p=0;for(let i=0;i<d.length;i++){const t=i/SR;p+=(47+150*Math.exp(-t*34))/SR;d[i]=(Math.sin(TAU*p)*Math.exp(-t*9.5)+(R()*2-1)*Math.exp(-t*420)*.5)*1.05}for(let i=0;i<d.length;i++)d[i]=Math.tanh(d[i]*1.5)*.8});
    one('clap',.26,d=>{for(let i=0;i<d.length;i++){const t=i/SR;let e=0;for(const o of[0,.011,.022])if(t>=o)e+=Math.exp(-(t-o)*170);if(t>.03)e+=Math.exp(-(t-.03)*22)*.8;d[i]=(R()*2-1)*e*.55}lp(d,3600,1);hp(d,700)});
    one('snr',.2,d=>{for(let i=0;i<d.length;i++){const t=i/SR;d[i]=(R()*2-1)*Math.exp(-t*26)*.5+Math.sin(TAU*195*t)*Math.exp(-t*34)*.6}hp(d,160)});
    one('hat',.07,d=>{for(let i=0;i<d.length;i++)d[i]=(R()*2-1)*Math.exp(-i/SR*75);hp(d,8200)});one('open',.26,d=>{for(let i=0;i<d.length;i++)d[i]=(R()*2-1)*Math.exp(-i/SR*13);hp(d,7600)});
    one('jing',.30,d=>{const q=[];for(let i=0;i<20;i++)q.push([4200+R()*6800,R()*6.28,.4+R()]);for(let i=0;i<d.length;i++){const t=i/SR;let s=0;for(const[f,p,a]of q)s+=a*Math.sin(TAU*f*t+p);d[i]=(s/20*.9+(R()*2-1)*.18)*Math.exp(-t*19)*Math.min(1,t*800)}});
    one('crash',1.9,d=>{for(let i=0;i<d.length;i++)d[i]=(R()*2-1)*Math.exp(-i/SR*2.6)*.7;hp(d,4300)});one('noise',2,d=>{for(let i=0;i<d.length;i++)d[i]=R()*2-1});
    multi('bass',[28,31,34,37,40,43,46],.62,(d,f)=>{saw(d,f);const s=new Float32Array(d.length);let p=0;for(let i=0;i<d.length;i++){p+=f/SR;s[i]=Math.sin(TAU*p)}lp(d,t=>240+2600*Math.exp(-t*24),1.6);for(let i=0;i<d.length;i++){const t=i/SR;d[i]=Math.tanh((d[i]*.62+s[i]*.66)*1.35)*Math.exp(-t*3.2)*Math.min(1,i/60)+(R()*2-1)*Math.exp(-t*380)*.16}});
    multi('ep',[48,53,58,63,68,73],1.7,(d,f)=>{for(let i=0;i<d.length;i++){const t=i/SR,m=Math.sin(TAU*f*13.98*t)*.55*Math.exp(-t*16)+Math.sin(TAU*f*t)*1.05*Math.exp(-t*2.6);d[i]=Math.sin(TAU*f*t+m)*Math.exp(-t*2.5)*Math.min(1,i/50)*.62}});
    multi('clav',[52,57,62,67,72],.20,(d,f)=>{saw(d,f);saw(d,f*2,4);lp(d,t=>900+4200*Math.exp(-t*40),2.2);hp(d,300);for(let i=0;i<d.length;i++)d[i]*=Math.exp(-i/SR*24)*.42});
    multi('brass',[53,58,63,68,73],.62,(d,f)=>{for(const c of[-9,0,8])saw(d,f,c,.003);lp(d,t=>700+3600*Math.min(1,t*26)*Math.exp(-t*3.4),1.1);for(let i=0;i<d.length;i++)d[i]*=Math.min(1,i/260)*.24});
    multi('lead',[64,69,74,79],1.3,(d,f)=>{let p=0;for(let i=0;i<d.length;i++){const t=i/SR;p+=f/SR*(1+.005*Math.sin(TAU*5.6*t)*Math.min(1,t*4));d[i]=(Math.sin(TAU*p)+.34*Math.sin(TAU*3*p)+.12*Math.sin(TAU*5*p)+.25*Math.sin(TAU*2*p))*.52*Math.min(1,i/200)}});
    multi('pad',[50,56,62,68,74],3.4,(d,f)=>{for(const c of[-8,0,7])saw(d,f,c);lp(d,1500,.8);for(let i=0;i<d.length;i++)d[i]*=.24});
    const bell=P=>(d,f)=>{for(const[m,a,T]of P){if(f*m>14500)continue;const w=TAU*f*m/SR,k=Math.exp(-1/(SR*T*.24));let e=a;for(let i=0;i<d.length;i++){d[i]+=e*Math.sin(w*i)*Math.min(1,i/50);e*=k}}};multi('bell',[67,73,79,85,91,97],1.6,bell([[1,1,1.5],[2.76,.30,.5],[5.4,.13,.24]]));const mb=bell([[1,1,2.3],[2,.16,1.1],[3.01,.07,.7],[6.27,.17,.22],[11.4,.06,.08]]);multi('box',[64,70,76,82,88,94],2.0,(d,f)=>{mb(d,f);for(let i=0;i<260;i++)d[i]+=(R()*2-1)*.16*Math.exp(-i/50)})}
  hit(n,t,v,out=this.drum,rate=1){const s=this.ac.createBufferSource(),g=this.ac.createGain();s.buffer=this.one[n];s.playbackRate.value=rate;g.gain.value=v;s.connect(g);g.connect(out);s.start(t)}
  note(k,n,t,len,v,out,rel=.05){let b=null,d=99;for(const q of this.bk[k])if(Math.abs(q[0]-n)<d){d=Math.abs(q[0]-n);b=q}const s=this.ac.createBufferSource(),g=this.ac.createGain();s.buffer=b[1];s.playbackRate.value=2**((n-b[0])/12);g.gain.setValueAtTime(v,t);g.gain.setTargetAtTime(0,t+len,rel);s.connect(g);g.connect(out);s.start(t);s.stop(t+len+rel*7)}
  // ---- 曲 ---- サビ16小節、歌い出しの節16小節をくり返す。i<0 はオルゴールだけの前奏
  bar(i,t0,lv,full){const q=SPB/4,sw=k=>t0+k*q+(k%2?q*.13:0);
    const C=[[52,55,57,60],36],Am=[[52,55,57,60],45],CE=[[52,55,60,62],40],C7=[[52,55,58,62],36],F=[[53,57,60,64],41],Dm=[[53,57,60,62],38],D7=[[54,57,60,64],38],G7=[[53,55,59,62],43],FA=[[53,57,60,62],41],EG=[[52,55,59,62],40];
    // 旋律: [十六分の位置, 音, 長さ]
    const J=[[[0,76,3],[4,76,3],[8,76,6]],[[0,76,3],[4,76,3],[8,76,6]],[[0,76,3],[4,79,3],[8,72,5],[14,74,1.6]],[[0,76,12]],[[0,77,3],[4,77,3],[8,77,5],[14,77,1.6]],[[0,77,3],[4,76,3],[8,76,3],[12,76,1.8],[14,76,1.8]],[[0,76,3],[4,74,3],[8,74,3],[12,76,3]],[[0,74,6],[8,79,6]],
      [[0,76,3],[4,76,2],[7,76,7]],[[0,76,3],[4,76,2],[7,76,7]],[[0,76,3],[4,79,2],[7,72,6],[14,74,1.6]],[[0,76,12]],[[0,77,3],[4,77,2],[7,77,6],[14,77,1.6]],[[0,77,3],[4,76,3],[8,76,3],[12,76,1.8],[14,76,1.8]],[[0,79,3],[4,79,3],[8,77,3],[12,74,3]],[[0,72,9],[12,79,1.4],[14,81,1.4]]],
     N=[[0,67,3],[4,76,3],[8,74,3],[12,72,3]],L=[N,[[0,67,9],[12,67,1.6],[14,67,1.6]],N,[[0,69,10]],[[0,69,3],[4,77,3],[8,76,3],[12,74,3]],[[0,71,10]],[[0,79,3],[4,79,3],[8,77,3],[12,74,3]],[[0,76,10]],N,[[0,67,10]],N,[[0,69,9],[12,69,2.5]],[[0,69,3],[4,77,3],[8,76,3],[12,74,3]],[[0,79,3],[4,79,3],[8,79,3],[12,79,3]],[[0,81,3],[4,79,3],[8,77,3],[12,74,3]],[[0,72,9],[12,79,2.5]]];
    const JC=[C,Am,CE,C7,FA,CE,D7,G7,C,Am,CE,C7,FA,CE,G7,C],LC=[C,Am,CE,F,Dm,G7,G7,C,C,Am,CE,F,Dm,EG,G7,C];
    // 前奏: 箱の中の櫛歯が鳴る
    if(i<0){const k=(i%4+4)%4,c=JC[k][0],m=(n,x,l,v)=>this.note('box',n,x,l*q+.5,v,this.bells,.25);J[k].forEach(([p,n,l])=>{m(n+12,t0+p*q,l,.34);if(p%8==0)m(n,t0+p*q,l,.13)});for(let p=0;p<16;p+=2)m(c[[0,2,1,3][p/2%4]]+12,t0+p*q,1,.105);if(k>1)for(let p=0;p<16;p++)this.hit('jing',sw(p),(p%4==0?.20:.09)*(k-1));if(k==3){for(const p of[8,10,12,13,14,15])this.hit('snr',sw(p),.12+.028*(p-6));this.hit('kick',sw(12),.4);this.hit('kick',sw(14),.5)}return}
    const n=full?i%16:i%32,A=n<16,g=n%16,CH=(A?JC:LC)[g],c1=CH[0],b1=CH[1],last=g==7||g==15,c2=last&&A?G7[0]:c1,b2=last&&A?43:b1,B=b=>b<36?b+12:b;
    for(let k=0;k<4;k++){this.hit('kick',sw(k*4),k==0?.72:.64);const d=this.duck.gain;d.setValueAtTime(.50,sw(k*4));d.linearRampToValueAtTime(1,sw(k*4)+q*2.4)}this.hit('kick',sw(last?14:10),.30);if(n%2)this.hit('kick',sw(7),.22);for(const k of[4,12]){this.hit('clap',sw(k),.78);this.hit('snr',sw(k),.58)}for(const k of[7,9,15])this.hit('snr',sw(k),.10);if(last)for(const[k,v]of[[11,.24],[13,.34],[14,.44],[15,.52]])this.hit('snr',sw(k),v,this.drum,1.1);
    for(let k=0;k<16;k++){if(k%4==2)this.hit('open',sw(k),.40);else this.hit('hat',sw(k),k%4==0?.34:.23);this.hit('jing',sw(k),(k%4==0?.44:k%2==0?.27:.15)*(A?1.1:.8),this.drum,1+(k%4)*.02)}if(g%8==0)this.hit('crash',t0,.34);
    // ベース: 親指と引っかけ
    const bp=A?[[0,0,1.6,1],[2,12,1,.84],[4,0,1.6,.9],[6,12,1,.84],[7,7,.8,.55],[8,0,1.6,.95],[10,12,1,.84],[12,0,1.6,.9],[14,12,1,.86],[15,10,.7,.6]]:[[0,0,2.4,1],[3,0,.9,.62],[4,12,1.1,.86],[6,0,1.4,.8],[8,0,2.2,.95],[10,12,.8,.70],[11,7,.9,.7],[12,12,1.1,.88],[14,10,1.1,.74],[15,7,.8,.6]];for(const[k,o,l,v]of bp){const r=B(k<8?b1:b2);this.note('bass',r+(o==10&&(r%12==5||r%12==0)?9:o),sw(k),l*q,v*.62,this.bassB,.02)}
    // 刻み
    for(const[k,l,v]of[[0,2.6,.19],[3,1,.12],[6,2.4,.17],[10,1.2,.14],[13,1.6,.12]])(k<8?c1:c2).forEach(m=>this.note('ep',m,sw(k),l*q,v,this.duck,.07));for(const[k,v]of[[1,.07],[2,.15],[5,.08],[7,.15],[9,.07],[11,.12],[12,.07],[15,.15]])(k<8?c1:c2).slice(1).forEach(m=>this.note('clav',m+12,sw(k),q*.55,v,this.duck,.02));
    if(lv>=5||full)for(const[k,l]of A?(g%4==3?[[4,1],[6,1],[10,2.4]]:[[11,1],[14,1.4]]):(g%2?[[6,1.2],[7,2.2]]:[[14,1.4]]))(k<8?c1:c2).slice(1).forEach(m=>this.note('brass',m+12,sw(k),l*q,.105,this.keys,.05));
    if(lv>=10||full)c1.forEach((m,j)=>this.note('pad',m+(j>1?12:0),t0,(c2!=c1?8:16)*q*.96,.050,this.duck,.2));if(c2!=c1&&(lv>=10||full))c2.forEach((m,j)=>this.note('pad',m+(j>1?12:0),sw(8),8*q*.96,.050,this.duck,.2));
    // 歌
    (A?J:L)[g].forEach(([k,m,l])=>{this.note('lead',m,sw(k),l*q*.93,.150,this.keys,.05);this.note('box',m+12,sw(k),l*q+.3,.20,this.bells,.15);if(A)this.note('brass',m,sw(k),l*q*.88,.110,this.keys,.05);if((lv>=12||full)&&SC.includes(m%12))this.note('lead',third(m),sw(k),l*q*.92,.060,this.keys,.05)});
    if(g%4==3)[[84,4],[88,5],[91,6],[96,8]].forEach(([m,k])=>this.note('box',m,sw(k+2),.3,.13,this.bells,.12));
    if(lv>=16||full)for(let k=0;k<16;k+=2)this.note('bell',(k<8?c1:c2)[(k/2)%4]+36,sw(k),.15,.032,this.bells,.08);
    if(lv>=20||full)for(const k of[4,12])this.hit('clap',sw(k)+.012,.34,this.fx,1.12)}
  // ---- 効果音 ----
  play(n,t,a={}){const Q=[72,74,76,79,81,84,86,88,91,93,96,98,100,103],nz=(t,v,d,f0,f1)=>{const s=this.ac.createBufferSource(),b=this.ac.createBiquadFilter(),g=this.ac.createGain();s.buffer=this.one.noise;b.type='bandpass';b.Q.value=.9;b.frequency.setValueAtTime(f0,t);b.frequency.exponentialRampToValueAtTime(f1,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+d*.3);g.gain.linearRampToValueAtTime(0,t+d);s.connect(b);b.connect(g);g.connect(this.fx);s.start(t);s.stop(t+d+.05)};
    if(n=='throw'){nz(t,.22,.28,900,4200);[4,6,8,10].forEach((k,i)=>this.note('bell',Q[k],t+i*.032,.12,.10,this.fx,.08))}
    else if(n=='land'){this.hit('kick',t,a.s?.35:.75,this.fx,a.s?1.6:1.05);this.hit('snr',t,a.s?.10:.22,this.fx,.62);nz(t,a.s?.05:.10,.16,1600,500)}
    else if(n=='light'){const e=SPB/4,P=[[[0,76],[2,76],[4,76]],[[0,76],[2,79],[4,72],[7,74],[8,76]],[[0,77],[2,77],[4,77],[7,77],[8,77]],[[0,79],[2,79],[4,77],[6,74],[8,72]]][((a.i||1)-1)%4],o=a.combo>2?24:12;nz(t,.10,.12,2600,900);P.forEach(([k,m])=>{this.note('box',m+o,t+k*e,.5,.34,this.fx,.25);this.note('box',m+o-12,t+k*e,.4,.12,this.fx,.2)});this.hit('crash',t+.05,.22,this.fx,1.3);this.hit('kick',t,.6,this.fx,1.5);for(let i=0;i<7;i++)this.hit('jing',t+.05+i*.05,.16*(1-i/9),this.fx,1.05+i*.03)}
    else if(n=='open'){this.hit('crash',t,.20,this.fx,1.3);this.hit('kick',t,.5,this.fx,1.5);for(let i=0;i<7;i++)this.hit('jing',t+i*.05,.15*(1-i/9),this.fx,1.05+i*.03);[72,76,79,84,88,91].forEach((m,i)=>this.note('box',m+(a.i%2?0:12),t+i*SPB/8,.5,.20,this.fx,.2))}
    else if(n=='spark')[8,10].forEach((k,i)=>this.note('bell',Q[k],t+i*.05,.15,.09,this.fx,.1));
    else if(n=='boost'){nz(t,.30,.7,400,2600);for(let i=0;i<6;i++)this.hit('jing',t+i*.05,.14,this.fx,1+i*.05)}
    else if(n=='dark'){nz(t,.26,1.2,3000,180);[12,10,8,6,4,2,0].forEach((k,i)=>this.note('lead',Q[k]-12,t+i*.10,.09,.10,this.fx,.06))}
    else if(n=='gather'){for(let i=0;i<22;i++)this.note('bell',Q[i%8]+(i>10?12:0),t+i*.105,.3,.05+.004*i,this.fx,.14);nz(t,.24,2.4,500,5200)}
    else if(n=='great'){this.hit('crash',t,.5,this.fx,.9);this.hit('kick',t,.9,this.fx,.8);[60,67,72,76,79,84,88].forEach((k,i)=>this.note('bell',Math.max(66,k+7),t+i*.03,1,.13,this.fx,.4))}
    else if(n=='wave'){this.hit('crash',t,.45,this.fx,1.1);this.hit('kick',t,.9,this.fx,.7);nz(t,.35,1.4,4000,300)}
    else if(n=='pon'){const v=(a.v||.7);this.hit('kick',t,.34*v,this.fx,.62);for(let i=0;i<9;i++)this.hit('hat',t+.12+i*.045+.02*Math.sin(i*7),.10*v*(1-i/10),this.fx,.7+.1*(i%3))}}
}
