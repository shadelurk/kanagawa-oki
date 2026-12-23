// 拍に合わせて一字ずつ起き上がる、角ばった大きな文字。縦画は立てたまま、並びだけ右上がりにする
const FONT='"Dela Gothic One","Hiragino Sans","Noto Sans JP",sans-serif';
export const SKINS={cream:['#ffffff','#ffe6d0','#6b5890','#3a2a5c'],gold:['#ffe08a','#ffa62e','#a8501c','#5a2414'],cyan:['#d4fcff','#44d0f0','#1f6890','#143560'],red:['#ff5a70','#cf0e38','#6c0a30','#340622']};
const back=x=>{const c=1.9;x-=1;return 1+x*x*((c+1)*x+c)},cl=x=>x<0?0:x>1?1:x;
export class Words{
  constructor(canvas){this.cv=canvas;this.g=canvas.getContext('2d');this.L=[];this.C=new Map();this.dirty=false}
  glyph(ch,skin,px){const k=ch+skin+px;let c=this.C.get(k);if(c)return c;c=document.createElement('canvas');const g=c.getContext('2d');g.font=`${px}px ${FONT}`;const w=g.measureText(ch).width,p=Math.ceil(px*.24);c.width=Math.ceil(w+p*2);c.height=Math.ceil(px*1.16+p*2);c.adv=w;c.p=p;g.font=`${px}px ${FONT}`;g.textBaseline='alphabetic';g.lineJoin='miter';const x=p,y=p+px*.92,S=SKINS[skin],D=px*.085;
    g.save();g.shadowColor='rgba(8,2,30,.75)';g.shadowBlur=px*.13;g.shadowOffsetY=px*.07;g.fillStyle=S[3];g.fillText(ch,x+px*.018,y+D);g.restore();
    const n=Math.max(4,Math.round(D));for(let i=n;i>0;i--){const u=i/n;g.fillStyle=u>.55?S[3]:S[2];g.fillText(ch,x+px*.018*u,y+D*u)}
    const q=g.createLinearGradient(0,y-px*.86,0,y+px*.08);q.addColorStop(0,S[0]);q.addColorStop(.30,S[0]);q.addColorStop(1,S[1]);g.fillStyle=q;g.fillText(ch,x,y);g.globalCompositeOperation='source-atop';g.globalCompositeOperation='source-over';if(this.C.size>220)this.C.delete(this.C.keys().next().value);this.C.set(k,c);return c}
  // o: {t, life, size(画面幅比), x, y(左端ではなく中央), skew(右上がり), skin, step(一字ごとの間)}
  say(text,o){this.L.push({text,life:1.4,size:.15,x:.5,y:.30,skew:-.13,skin:'cream',step:.055,...o});if(this.L.length>6)this.L.shift()}
  clear(){this.L.length=0}
  draw(t,w,h,beat=0,clear=true){const g=this.g;if(clear){if(!this.L.length&&!this.dirty)return;if(this.cv.width!=w||this.cv.height!=h){this.cv.width=w;this.cv.height=h}else g.clearRect(0,0,w,h)}this.dirty=this.L.length>0;const U=Math.min(w,h*.62);
    this.L=this.L.filter(o=>t-o.t<o.life);for(const o of this.L){const e=t-o.t;if(e<0)continue;const chs=[...o.text],px=Math.round(U*o.size),im=chs.map((c,i)=>this.glyph(c,Array.isArray(o.skin)?o.skin[i%o.skin.length]:o.skin,px));const n=im.length,sz=i=>1+.035*(i-(n-1)/2)/Math.max(1,(n-1)/2)*Math.min(2,n/3);let W=im.reduce((a,c,i)=>a+c.adv*.97*sz(i),0),k=Math.min(1,w*.90/W);
      g.save();g.translate(w*o.x,h*o.y);g.transform(1,o.skew,0,1,0,0);const d=1+.015*Math.exp(-(beat%1)*5);g.scale(k*d,k*d);let x=-W/2;im.forEach((c,i)=>{const z=sz(i),u=cl((e-i*o.step)/.20),v=cl((e-o.life+.20+(n-1-i)*.012)/.16);if(u>0&&v<1){const sy=back(u)*(1-v*v),sx=1+(1-u)*.55;g.save();g.translate(x+c.adv*z/2,px*.36);g.transform(z*sx,0,(1-u)*-.9+v*.5,z*Math.max(.02,sy),0,0);g.globalAlpha=Math.min(1,u*3);g.drawImage(c,-c.width/2,-c.p-px*.92);g.restore()}x+=c.adv*.97*z});g.restore()}}
}
export const loadFont=t=>document.fonts?.load?Promise.race([document.fonts.load(`40px "Dela Gothic One"`,t),new Promise(r=>setTimeout(r,4000))]).catch(()=>0):Promise.resolve();
