// Анимации оценок хода. Рисует на двух холстах: один под фигурами, другой над ними. Без зависимостей
// Marks.play(board, move, cls, { stay, delay, speed }) запускает анимацию, Marks.stop(board) убирает её, Marks.time(cls) — длительность в мс
const Marks = (() => {
// С плашкой идут только важные ходы, остальные отмечаются у самой клетки
const LOUD={brilliant:1,great:1,mistake:1,blunder:1};
const color=cls=>Coach.CLASSES[cls].color;
const beam=(c,x,y0,y1,col,a,S)=>{if(a<=0||y1<=y0)return;const g=c.createLinearGradient(0,y0,0,y1);g.addColorStop(0,hex(col,.9*a));g.addColorStop(1,hex(col,.25*a));c.fillStyle=g;c.fillRect(x-S*.02,y0,S*.04,(y1-y0)*a)};
const T={move:[250,700],hit:700,build:[780,1250],pill:[1200,1560],text:[1300,1680],glint:[1650,2200],out:[2750,3150],end:3600};
const cl=x=>x<0?0:x>1?1:x, seg=(t,a,b)=>cl((t-a)/(b-a)), mix=(a,b,k)=>a+(b-a)*k;
const outC=k=>1-(1-k)**3, inOut=k=>k<.5?4*k**3:1-((-2*k+2)**3)/2, back=k=>1+2.2*(k-1)**3+1.2*(k-1)**2;
const rnd=i=>{const v=Math.sin(i*127.1+11.7)*43758.5453;return v-Math.floor(v)};
const P={a:[-.55,-.62],b:[0,-.62],c:[.55,-.62],d:[-1,-.2],e:[-.42,-.2],f:[.42,-.2],g:[1,-.2],h:[0,.95]};
const FACETS=[['ade','#a9fff4'],['abe','#5fe3d5'],['bef','#e4fffc'],['bcf','#4fd3c6'],['cfg','#2aa79f'],['deh','#43cfc2'],['efh','#8ff5e9'],['fgh','#178a86']];
const poly=(c,p)=>{c.beginPath();p.forEach((q,i)=>i?c.lineTo(...q):c.moveTo(...q));c.closePath()};
function gem(c,x,y,r,k,glint){
  c.save();c.translate(x,y);
  FACETS.forEach(([ids,col],i)=>{
    const p=[...ids].map(q=>P[q]),mx=(p[0][0]+p[1][0]+p[2][0])/3,my=(p[0][1]+p[1][1]+p[2][1])/3;
    const q=cl(k*1.5-i*.06),e=outC(q),d=(1-e)*3.2,L=Math.hypot(mx,my)||1;
    if(!q)return;
    c.save();c.globalAlpha*=cl(q*2.5);
    c.translate((mx+mx/L*d)*r,(my+my/L*d)*r);c.rotate((1-e)*(i%2?3:-3));
    poly(c,p.map(v=>[(v[0]-mx)*r,(v[1]-my)*r]));
    c.fillStyle=col;c.strokeStyle=col;c.lineWidth=r*.03;c.lineJoin='round';c.fill();c.stroke();c.restore();
  });
  if(glint>0&&glint<1){
    poly(c,'acghd'.split('').map(q=>P[q].map(v=>v*r)));c.clip();
    c.globalCompositeOperation='lighter';c.rotate(.45);
    const gx=mix(-1.8,1.8,glint)*r,g=c.createLinearGradient(gx-r*.4,0,gx+r*.4,0);
    g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,'rgba(255,255,255,.9)');g.addColorStop(1,'rgba(255,255,255,0)');
    c.fillStyle=g;c.fillRect(-2*r,-2*r,4*r,4*r);
  }
  c.restore();
}
function star(c,x,y,r,a,col='#dffffb'){
  if(r<=0||a<=0)return;c.save();c.globalAlpha*=a;c.translate(x,y);c.fillStyle=col;c.beginPath();
  c.moveTo(0,-r);c.quadraticCurveTo(0,0,r,0);c.quadraticCurveTo(0,0,0,r);c.quadraticCurveTo(0,0,-r,0);c.quadraticCurveTo(0,0,0,-r);c.fill();c.restore();
}
function glow(c,x,y,r,rgb,a){
  if(a<=0)return;const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,`rgba(${rgb},${a})`);g.addColorStop(.45,`rgba(${rgb},${a*.3})`);g.addColorStop(1,`rgba(${rgb},0)`);
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
const mid=(o,[a,b])=>[o.x+(a+.5)*o.S,o.y+(b+.5)*o.S];
/* светящаяся рамка клетки: сама клетка и фигура остаются чистыми. Без размытия, чтобы не нагружать телефон */
function frameGlow(c,x,y,S,col,a,p=0,w=1){
  if(a<=0)return;c.save();c.lineJoin='round';
  for(const[q,al]of[[.34,.07],[.24,.12],[.155,.2]]){c.strokeStyle=hex(col,al*a*(1+.35*p));c.lineWidth=S*q*w;c.beginPath();c.roundRect(x-S/2,y-S/2,S,S,S*.05);c.stroke()}
  c.strokeStyle=hex(lite(col,.35),a);c.lineWidth=S*.06*w;c.strokeRect(x-S*.47,y-S*.47,S*.94,S*.94);c.restore()}
/* лучи «Бриллианта»: лежат под фигурами, поэтому позицию не закрывают */
function rays(c,x,y,S,t,edge){
  const a=seg(t,T.hit,T.hit+260)*(1-inOut(seg(t,2100,2800)));if(a<=0)return;
  const L=S*4.4*outC(seg(t,T.hit,T.hit+520)),r0=t/2600;c.save();c.translate(x,y);
  for(let i=0;i<10;i++){const l=L*(.7+.3*rnd(i+3)),w=.075+.05*rnd(i+17),wh=i%3===2,g=c.createRadialGradient(0,0,S*.45,0,0,l);
    const k=a*(.75+.25*Math.sin(t/240+i*1.7));g.addColorStop(0,wh?`rgba(255,240,205,${.8*k})`:`rgba(110,240,225,${.85*k})`);g.addColorStop(1,wh?'rgba(255,240,205,0)':'rgba(110,240,225,0)');
    const q=r0+i*.6283+(rnd(i+50)-.5)*.25;c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.arc(0,0,l,q-w,q+w);c.closePath();c.fill()}
  // К верхнему краю холста лучи гаснут, чтобы не было среза
  c.translate(-x,-y);const f=c.createLinearGradient(0,edge,0,edge+S*.8);f.addColorStop(0,'#000');f.addColorStop(1,'rgba(0,0,0,0)');c.globalCompositeOperation='destination-out';c.fillStyle=f;c.fillRect(x-S*8,edge,S*16,S*.8);
  c.restore()}
/* След хода: яркий у клетки, откуда пошла фигура, к самой фигуре тает */
function tail(c,S,[x0,y0],[x,y],col,a){
  if(a<=0||Math.hypot(x-x0,y-y0)<1)return;c.save();c.lineCap='round';
  for(const[w,q]of[[.62,.16],[.38,.95]]){const g=c.createLinearGradient(x0,y0,x,y);g.addColorStop(0,hex(col,q*a));g.addColorStop(.55,hex(col,q*a*.62));g.addColorStop(1,hex(col,q*a*.12));c.strokeStyle=g;c.lineWidth=S*w;c.beginPath();c.moveTo(x0,y0);c.lineTo(x,y);c.stroke()}
  c.restore();
}
/* Клетка загорается, когда анимация закончилась, и горит до следующего хода: ровная заливка, светлая рамка и мягкий свет вокруг.
   Размытие считается один раз в отдельную картинку, дальше она только проявляется */
const LIT={brilliant:'#4c9da3',great:'#4f9968'},HALO={brilliant:'#63b7bb',great:'#66b380'};
const litOn=(cls,t)=>LIT[cls]?seg(t,plan(cls).out[1]-120,plan(cls).out[1]+300):0;
function litCell(S,col,halo,dpr){
  const e=document.createElement('canvas'),R=S*1.9,c=e.getContext('2d');e.width=e.height=Math.ceil(2*R*dpr);c.scale(dpr,dpr);c.translate(R,R);
  const box=(q,d)=>{c.beginPath();c.roundRect(-S*q/2,-S*q/2,S*q,S*q,S*d)};
  c.fillStyle=c.shadowColor=halo;
  for(const[b,a]of[[.8,.4],[.3,.5]]){c.save();c.globalAlpha=a;c.shadowBlur=S*b*dpr;box(1,.03);c.fill();c.restore()}
  c.clearRect(-S/2,-S/2,S,S);
  const g=c.createRadialGradient(0,0,S*.1,0,0,S*.75);g.addColorStop(0,col);g.addColorStop(1,lite(col,.07));c.fillStyle=g;c.fillRect(-S/2,-S/2,S,S);
  c.save();box(1,0);c.clip();c.shadowColor=lite(col,.3);c.shadowBlur=S*.12*dpr;c.strokeStyle=lite(col,.25);c.lineWidth=S*.05;c.strokeRect(-S/2,-S/2,S,S);c.restore();
  c.strokeStyle=lite(col,.42);c.lineWidth=S*.035;c.strokeRect(-S*.485,-S*.485,S*.97,S*.97);
  return e}
function lit(c,o,cls,t){
  const q=litOn(cls,t);if(q<=0)return;const S=o.S,[x,y]=mid(o,o.to),R=S*1.9,k=outC(q);
  o.cell||=litCell(S,LIT[cls],HALO[cls],o.dpr);
  c.save();c.globalAlpha=k;c.drawImage(o.cell,x-R,y-R,2*R,2*R);c.restore()}
const fromCell=(c,S,x,y,cls,t,col,a)=>{const q=litOn(cls,t);c.fillStyle=hex(col,a*(1-q));c.fillRect(x-S/2,y-S/2,S,S);if(q>0){c.fillStyle=hex(LIT[cls],.6*q);c.fillRect(x-S/2,y-S/2,S,S)}};
const linger=(t,hit)=>1-inOut(seg(t,hit+350,hit+850));
/* под фигурами: след, подсветка поля, кольцо удара */
function fxUnder(c,t,o){
  const S=o.S,[x0,y0]=mid(o,o.from),[x1,y1]=mid(o,o.to),m=inOut(seg(t,...T.move));
  c.save();
  if(m>0){
    const x=mix(x0,x1,m),y=mix(y0,y1,m);
    fromCell(c,S,x0,y0,'brilliant',t,'#3fe0cf',.4);
    tail(c,S,[x0,y0],[x,y],'#3fe0cf',linger(t,T.hit));
  }
  if(t>=T.hit){
    const k=seg(t,T.hit,T.hit+160)*(1-litOn('brilliant',t)),pulse=.5+.5*Math.sin((t-T.hit)/260);
    rays(c,x1,y1,S,t,o.y-S*1.75);
    glow(c,x1,y1,S*1.5,'90,235,220',.4*k*(.75+.25*pulse));
    frameGlow(c,x1,y1,S,'#6ff0e0',k,pulse);c.globalAlpha=1;
    for(const dl of [0,130]){const r=seg(t,T.hit+dl,T.hit+dl+620);
      if(r>0&&r<1){c.globalAlpha=(1-r)*.8;c.strokeStyle='#8ff5e9';c.lineWidth=S*.09*(1-r)+.5;c.beginPath();c.arc(x1,y1,S*(.5+1.55*outC(r)),0,7);c.stroke()}}
  }
  c.restore();
}
/* над фигурами: искры, алмаз, плашка */
function fxOver(c,t,o){
  if(t<T.hit)return;
  const S=o.S,u=o.u,[x1,y1]=mid(o,o.to),H=u*1.06;
  const flash=1-seg(t,T.hit,T.hit+220);if(flash>0)glow(c,x1,y1,S*1.7,'255,255,255',.8*flash);
  c.save();
  for(let i=0;i<46;i++){
    const late=i>=30,s0=T.hit+(late?350+rnd(i)*900:rnd(i)*70),k=seg(t,s0,s0+(late?700:560)+rnd(i+40)*480);if(k<=0||k>=1)continue;
    const a=i*2.39996+rnd(i+9)*.5,d=S*(.55+outC(k)*(late?.5+rnd(i+70)*.9:1.2+rnd(i+70)*2.1)),x=x1+Math.cos(a)*d,y=y1+Math.sin(a)*d+S*.7*k*k,r=S*(.07+rnd(i+20)*.1)*(1-k*.5);
    if(i%4===1){c.globalAlpha=(1-k*k);c.fillStyle='#e9fffb';c.beginPath();c.arc(x,y,r*.38,0,7);c.fill();c.globalAlpha=1}else star(c,x,y,r,1-k*k,i%3?'#a9fff4':'#ffdf9a');
  }
  c.font=`600 ${u*.47}px Manrope, sans-serif`;c.textBaseline='middle';
  const tw=c.measureText(o.text).width,gr=u*.34,full=u*.32+gr*2+u*.2+tw+u*.36;
  const out=inOut(seg(t,...T.out)),open=outC(seg(t,...T.pill))*(1-out),w=mix(H,full,open);
  const by=o.y-H/2-u*.24;
  const left=Math.max(o.x,Math.min(o.x+8*S-full,x1-full/2)),L=mix(x1-H/2,left,open);
  const gxOpen=L+mix(H/2,u*.32+gr,open),mk=S*.14,k=seg(t,...T.build);
  const gx=mix(gxOpen,x1+S*.256,out),gy=mix(by,y1-S*.256,out)-Math.sin(out*Math.PI)*S*.25;
  const pa=seg(t,T.pill[0]-60,T.pill[0]+120)*(1-seg(t,T.out[0]+150,T.out[1]));
  if(k>0&&pa<1&&!out)glow(c,gx,gy,u*1.5,'90,235,220',.6*k*(1-pa));
  if(pa>0){
    beam(c,x1,o.y,y1-S/2,'#5AEBDC',pa*outC(seg(t,...T.pill)),S);
    c.save();c.globalAlpha=pa;c.shadowColor='rgba(70,225,210,.55)';c.shadowBlur=u*.5*o.dpr;
    const rr=u*.26,tx=Math.max(L+rr+u*.16,Math.min(L+w-rr-u*.16,x1)),b=by+H/2,top=by-H/2;
    c.beginPath();c.moveTo(L+rr,top);c.arcTo(L+w,top,L+w,b,rr);c.arcTo(L+w,b,L,b,rr);
    c.lineTo(tx+u*.16,b);c.lineTo(tx,b+u*.17);c.lineTo(tx-u*.16,b);
    c.arcTo(L,b,L,top,rr);c.arcTo(L,top,L+w,top,rr);c.closePath();
    const g=c.createLinearGradient(0,top,0,b);g.addColorStop(0,'#12504e');g.addColorStop(1,'#0a2f30');
    c.fillStyle=g;c.fill();c.shadowBlur=0;c.strokeStyle='#3fb5aa';c.lineWidth=u*.03;c.stroke();c.clip();
    let x=L+u*.32+gr*2+u*.2;const n=o.text.length,x0=x;
    [...o.text].forEach((ch,i)=>{
      const s=T.text[0]+(T.text[1]-T.text[0]-160)*i/n,q=seg(t,s,s+160);
      c.globalAlpha=pa*q*(1-seg(t,T.out[0],T.out[0]+180));c.fillStyle='#eafffc';
      c.fillText(ch,x0+c.measureText(o.text.slice(0,i)).width,by+u*.03+(1-back(q))*u*.4);
    });
    const sh=seg(t,T.glint[0]+80,T.glint[1]+150);
    if(sh>0&&sh<1){c.globalAlpha=.35;c.globalCompositeOperation='lighter';const sx=L+mix(-.1,1.1,sh)*w,q=c.createLinearGradient(sx-u*.7,0,sx+u*.7,0);
      q.addColorStop(0,'rgba(143,245,233,0)');q.addColorStop(.5,'rgba(143,245,233,1)');q.addColorStop(1,'rgba(143,245,233,0)');c.fillStyle=q;c.fillRect(L,top,w,H)}
    c.restore();
  }
  if(k>0){
    const pop=1+.28*Math.sin(cl((t-T.build[1])/260)*Math.PI),r=mix(gr*pop,mk,out);
    if(out>0){c.globalAlpha=out;c.fillStyle='#0a2f30';c.strokeStyle='#8ff5e9';c.lineWidth=u*.03;c.beginPath();c.arc(gx,gy,S*.224,0,7);c.fill();c.stroke();c.globalAlpha=1}
    gem(c,gx,gy-r*.12,r,k,seg(t,...T.glint));
    [[.8,-.75,1650],[-.85,-.5,1950],[.45,.6,2250]].forEach(([a,b,s])=>{const q=seg(t,s,s+420);star(c,gx+a*gr,gy+b*gr,u*.24*Math.sin(q*Math.PI),q>0&&q<1?1:0,'#fff')});
  }
  c.restore();
}
const A={move:[250,650],hit:650,build:[720,1080],pill:[1000,1300],text:[1080,1420],out:[2350,2700]},
      B={move:[250,650],hit:650,build:[700,1100],out:[1400,1680]},
      // «Единственный» при шахах идёт несколько раз подряд, поэтому он самый короткий
      F={move:[250,650],hit:650,build:[690,930],out:[1200,1420]};
const plan=cls=>cls==='brilliant'?T:cls==='forced'?F:LOUD[cls]?A:B;
const hex=(h,a)=>`rgba(${parseInt(h.slice(1,3),16)},${parseInt(h.slice(3,5),16)},${parseInt(h.slice(5,7),16)},${a})`;
const tint=(h,k,to)=>'#'+[1,3,5].map((i,j)=>Math.round(mix(parseInt(h.slice(i,i+2),16),to[j],k)).toString(16).padStart(2,'0')).join('');
const lite=(h,k)=>tint(h,k,[255,255,255]),dark=(h,k)=>tint(h,k,[13,17,19]);
const damp=(t,a,len,f)=>{const k=(t-a)/len;return k<=0||k>=1?0:Math.sin(k*f*6.283)*(1-k)**1.6};
const bounce=k=>{if(k<.5)return 4*k*k;if(k<.8){const q=(k-.65)/.15;return 1-.12*(1-q*q)}const q=(k-.9)/.1;return 1-.03*(1-q*q)};
/* линия рисуется от начала до доли k */
function trace(c,pts,k){
  let L=0;const seg=pts.slice(1).map((p,i)=>{const d=Math.hypot(p[0]-pts[i][0],p[1]-pts[i][1]);L+=d;return d});
  let left=L*k;c.beginPath();c.moveTo(...pts[0]);
  for(let i=0;i<seg.length&&left>0;i++){const q=Math.min(1,left/seg[i]);c.lineTo(mix(pts[i][0],pts[i+1][0],q),mix(pts[i][1],pts[i+1][1],q));left-=seg[i]}
  c.stroke();
}
const STAR=Array.from({length:11},(_,i)=>{const a=-Math.PI/2+i*Math.PI/5,r=i%2?.45:1;return[Math.cos(a)*r,Math.sin(a)*r+.06]});
/* значок оценки: k собирает его от 0 до 1 */
const ICON={
 great(c,k){const s=1+(1-outC(k))*1.6;c.globalAlpha*=cl(k*2);c.scale(s,s);poly(c,[[.25,-1],[-.65,.16],[-.08,.16],[-.28,1],[.65,-.26],[.08,-.26]]);c.fill();c.lineWidth=.1;c.stroke()},
 best(c,k){c.lineWidth=.15;trace(c,STAR,cl(k*1.6));const f=back(cl(k*2-1));if(k>.5){c.save();c.scale(f,f);poly(c,STAR);c.fill();c.restore()}},
 good(c,k){c.lineWidth=.34;trace(c,[[-.75,.05],[-.2,.6],[.8,-.6]],inOut(k))},
 book(c,k){
   const e=outC(k),pg=w=>{c.beginPath();c.moveTo(0,-.55);c.quadraticCurveTo(w*.5,-.85,w,-.6);c.lineTo(w,.55);c.quadraticCurveTo(w*.5,.3,0,.62);c.closePath()};
   c.globalAlpha*=cl(k*3);c.lineWidth=.08;const line=c.strokeStyle;c.strokeStyle='#15161a';
   pg(e);c.fill();c.stroke();pg(-e);c.fill();c.stroke();
   for(let i=0;i<3;i++){const q=cl(k*2-1);c.lineWidth=.09;for(const d of[-1,1]){c.beginPath();c.moveTo(d*.22,-.32+i*.26);c.lineTo(d*mix(.22,.78,q),-.4+i*.27);c.stroke()}}
   const w=Math.cos(cl((k-.35)/.65)*Math.PI);if(k>.35&&k<1){c.fillStyle='#fff3dd';pg(w);c.fill();c.stroke()}c.strokeStyle=line},
 forced(c,k){
   const q=bounce(cl(k*1.3));c.globalAlpha*=cl(k*3);c.lineWidth=.2;c.beginPath();const y=mix(-.75,-.3,q);
   c.moveTo(-.38,y+.45);c.lineTo(-.38,y);c.arc(0,y,.38,Math.PI,0);c.lineTo(.38,mix(y+.1,y+.45,q));c.stroke();
   c.beginPath();c.roundRect(-.65,-.05,1.3,.95,.18);c.fill();c.fillStyle='#15161a';c.beginPath();c.arc(0,.36,.14,0,7);c.fill();c.fillRect(-.055,.36,.11,.3)},
 dubious(c,k,t){c.globalAlpha*=cl(k*2);c.rotate(damp(t,760,900,3)*.6);c.scale(outC(k),outC(k));c.scale(.0175,.0175);c.font='600 100px Manrope, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('?!',0,6)},
 mistake(c,k){c.lineWidth=.36;trace(c,[[-.62,-.62],[.62,.62]],outC(cl(k*2.2)));if(k>.5)trace(c,[[.62,-.62],[-.62,.62]],outC(cl(k*2.2-1.2)))},
 blunder(c,k){c.globalAlpha*=cl(k*3);c.translate(0,-(1-bounce(k))*1.6);c.scale(.0175,.0175);c.font='600 100px Manrope, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('??',0,6)},
};
function icon(c,cls,x,y,r,k,t,col){if(k<=0)return;c.save();c.translate(x,y);c.scale(r,r);c.fillStyle=c.strokeStyle=col;c.lineCap=c.lineJoin='round';ICON[cls](c,k,t);c.restore()}
const BOLT=[[0,0],[-.28,.3],[.2,.42],[-.16,.72],[0,1]];

const NEON='#2fe07a',SILVER='#cfd9de';
/* под фигурами */
function under(c,t,o,cls){
  const S=o.S,col=color(cls),Z=plan(cls),[x0,y0]=mid(o,o.from),[x,y]=mid(o,o.to),k=inOut(seg(t,...Z.move)),h=t-Z.hit;
  c.save();
  if(k>0){cls==='great'?fromCell(c,S,x0,y0,cls,t,NEON,.42):fromCell(c,S,x0,y0,cls,t,col,.3);
    const f=1-seg(t,650,1000),X=mix(x0,x,k),Y=mix(y0,y,k);
    if(cls==='great'||cls==='forced')tail(c,S,[x0,y0],[X,Y],cls==='great'?NEON:SILVER,(cls==='great'?linger(t,Z.hit):.75*(1-inOut(seg(t,850,1200)))));
    else if(LOUD[cls]&&f>0&&Math.hypot(X-x0,Y-y0)>1){const g=c.createLinearGradient(x0,y0,X,Y);g.addColorStop(0,hex(col,0));g.addColorStop(1,hex(col,.5*f));c.strokeStyle=g;c.lineCap='round';c.lineWidth=S*.2;c.beginPath();c.moveTo(x0,y0);c.lineTo(X,Y);c.stroke()}}
  if(h>=0){
    const q=cl(h/150)*(1-litOn(cls,t));let a=cls==='good'?.38:.62;
    if(cls==='dubious'&&h<900)a*=.55+.45*Math.sign(Math.sin(h/70));
    if(cls==='blunder')glow(c,x,y,S*1.7,'229,60,50',.1*q);
    if(cls==='great'){const w=.8+.2*Math.sin(h/240);glow(c,x,y,S*2,'47,224,122',.6*q*w)}
    if(cls==='forced')glow(c,x,y,S*1.25,'207,217,222',.35*q*(1-seg(t,...Z.out)));
    frameGlow(c,x,y,S,cls==='great'?NEON:cls==='forced'?SILVER:col,q*Math.min(1,a/.62+(LOUD[cls]?.3:.12)),0,LOUD[cls]?1:.8);
    if(cls==='best'){const z=seg(t,Z.hit,1450);if(z<1){c.save();c.translate(x,y);c.rotate(z*.7);c.fillStyle=hex(lite(col,.35),.55*Math.sin(z*Math.PI));for(let i=0;i<10;i++){c.rotate(.6283);c.beginPath();c.moveTo(-S*.06,-S*.3);c.lineTo(0,-S*(1+.5*outC(z)));c.lineTo(S*.06,-S*.3);c.fill()}c.restore()}}
    const rings=cls==='great'?[0,140]:cls==='good'?[0]:[];
    for(const d of rings){const z=cl((h-d)/550);if(z>0&&z<1){c.strokeStyle=hex(d?'#eafff2':cls==='great'?NEON:lite(col,.25),(1-z)*.85);c.lineWidth=S*.08*(1-z)+.5;c.beginPath();c.arc(x,y,S*(.45+(cls==='good'?.55:d?1.5:2)*outC(z)),0,7);c.stroke()}}
  }
  c.restore();
}
/* над фигурами */
function over(c,t,o,cls){
  const S=o.S,col=color(cls),hi=lite(col,.25),Z=plan(cls),[x,y]=mid(o,o.to),h=t-Z.hit;if(h<0)return;
  const out=inOut(seg(t,...Z.out)),u=o.u,H=u*1.06,by=o.y-H/2-u*.24,k=seg(t,...Z.build),gr=u*.32;
  c.save();
  if(cls==='forced'){ /* скобки сходятся к клетке, замок в её углу защёлкивается */
    const q=seg(h,0,190),d=(q<1?mix(1.15,.56,q*q):.56+.07*damp(h,190,240,1.5))*S,l=S*.27,on=1-seg(h,190,420),a=1-out;
    c.lineCap=c.lineJoin='round';
    for(const[w,al,k2]of[[.24,.12+.3*on,SILVER],[.15,.7,dark(col,.75)],[.08,1,q===1?lite(SILVER,on):SILVER]]){c.strokeStyle=hex(k2,al*cl(q*3)*a);c.lineWidth=S*w;
      for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]]){c.beginPath();c.moveTo(x+a*d,y+b*(d-l));c.lineTo(x+a*d,y+b*d);c.lineTo(x+a*(d-l),y+b*d);c.stroke()}}
    const up=back(cl(k*2.2)),pop=1+.14*Math.sin(seg(t,Z.build[1]-60,Z.build[1]+160)*Math.PI),r=mix(S*.36*up*pop,S*.224,out),ix=mix(Math.min(x+S*.5,o.x+S*7.62),x+S*.256,out),iy=mix(y-S*.5,y-S*.256,out);
    if(r>0){c.fillStyle=dark(col,.8);c.strokeStyle=SILVER;c.lineWidth=S*.035;c.beginPath();c.arc(ix,iy,r,0,7);c.fill();c.stroke();icon(c,cls,ix,iy-r*.06,r*.6,k,t,'#eef3f5')}
    c.restore();return;
  }
  if(cls==='great'&&h<520){ /* молния падает в клетку сверху */
    const z=cl(h/90),a=1-inOut(cl((h-190)/330)),H2=Math.min(S*2.7,y-o.y+S*1.6),w=S*.62,P2=[[.35,-1],[-.75,.08],[-.1,.08],[-.05,1],[.8,-.24],[.14,-.24]].map(([u,v])=>[x+u*w,y+(v-1)*H2/2-(1-z*z)*S*1.6]);
    c.save();c.globalAlpha=a*cl(z*3);c.lineJoin='round';poly(c,P2);
    c.strokeStyle=hex(NEON,.18);c.lineWidth=S*.62;c.stroke();c.strokeStyle=hex(NEON,.3);c.lineWidth=S*.34;c.stroke();
    c.fillStyle=NEON;c.fill();c.strokeStyle='#f2fff6';c.lineWidth=S*.07;c.stroke();c.restore();
    glow(c,x,y,S*1.9,'225,255,235',.95*(1-cl((h-60)/380))*z);
  }
  if(cls==='great')for(let i=0;i<54;i++){ /* искры: чёрточки и звёздочки, вторая волна слабее */
    const late=i>=38,s0=late?560+rnd(i)*700:40+rnd(i)*70,k=(h-s0)/((late?520:620)+rnd(i+30)*520);if(k<=0||k>=1)continue;
    const a=i*2.39996+rnd(i+5)*.6,far=late?.4+rnd(i+60)*.8:.7+rnd(i+60)*1.7,d=S*(.5+outC(k)*far),X=x+Math.cos(a)*d,Y=y+Math.sin(a)*d+S*.45*k*k,col2=i%3?NEON:'#f2fff6';
    if(i%2){const l=S*(.14+rnd(i+9)*.2)*(1-k*.6);c.save();c.globalAlpha=1-k**3;c.strokeStyle=col2;c.lineWidth=S*.05;c.lineCap='round';c.beginPath();c.moveTo(X,Y);c.lineTo(X+Math.cos(a)*l,Y+Math.sin(a)*l+S*.12*k);c.stroke();c.restore()}
    else star(c,X,Y,S*(.13+rnd(i+9)*.12)*(1-k*.45),1-k**3,col2);
  }
  if(cls==='best'){for(let i=0;i<6;i++){const z=cl((h-60-rnd(i)*120)/(420+rnd(i+30)*300));if(z<=0||z>=1)continue;const a=i/6*6.283+rnd(i+5),d=S*(.4+outC(z)*(.7+rnd(i+60)));star(c,x+Math.cos(a)*d,y+Math.sin(a)*d,S*(.1+rnd(i+9)*.08),1-z,lite(col,.5))}}
  if(cls==='dubious'){c.font=`600 ${S*.4}px Manrope, sans-serif`;c.textAlign='center';for(let i=0;i<4;i++){const z=cl((h-i*110)/640);if(z>0&&z<1){c.fillStyle=hex(hi,Math.sin(z*Math.PI)*.8);c.fillText('?',x+(i-1.6)*S*.42+Math.sin(z*6+i)*S*.12,y-S*(.2+z*1.1))}}c.textAlign='start'}
  if(cls==='blunder')for(let i=0;i<12;i++){ /* мелкие осколки рядом с фигурой */
    const b0=rnd(i+4)*90,k=seg(t-900,b0,b0+560+rnd(i+14)*380);if(k<=0||k>=1)continue;
    const sd=i%2?1:-1,a=sd>0?rnd(i+2)*1.5-.9:Math.PI+.9-rnd(i+2)*1.5,d=S*(.3+outC(k)*(.28+rnd(i+7)*.42)),r=S*(.05+rnd(i+13)*.06);
    c.save();c.globalAlpha=1-k**3;c.translate(x+Math.cos(a)*d,y+Math.sin(a)*d+S*.55*k*k);c.rotate(a+k*sd*2.4);poly(c,[[-r,-r*.35],[r*1.1,-r*.6],[r*.5,r*.75]]);c.fillStyle=i%3?'#E8453A':'#ff9a8c';c.fill();c.restore();
  }
  if(LOUD[cls]){
    c.font=`600 ${u*.47}px Manrope, sans-serif`;c.textBaseline='middle';c.textAlign='start';
    const tw=c.measureText(o.text).width,full=u*.32+gr*2+u*.2+tw+u*.36,open=outC(seg(t,...Z.pill))*(1-out),w=mix(H,full,open);
    const left=Math.max(o.x,Math.min(o.x+8*S-full,x-full/2)),L=mix(x-H/2,left,open),pa=seg(t,Z.pill[0]-60,Z.pill[0]+100)*(1-seg(t,Z.out[0]+150,Z.out[1]));
    const dy=cls==='blunder'?-(1-bounce(seg(t,940,1330)))*u*.4:0,Y=by+dy,dx=cls==='mistake'?damp(t,1020,500,5)*u*.16:0;
    if(pa>0){
      beam(c,x,o.y,y-S/2,cls==='great'?NEON:col,pa*outC(seg(t,1000,1250)),S);
      c.save();c.translate(dx,0);c.globalAlpha=pa;const neon=cls==='great'?NEON:0;c.shadowColor=hex(neon||col,neon?.75:.5);c.shadowBlur=u*(neon?.6:.4)*o.dpr;
      const rr=u*.26,tx=Math.max(L+rr+u*.16,Math.min(L+w-rr-u*.16,x)),b=Y+H/2,top=Y-H/2;
      c.beginPath();c.moveTo(L+rr,top);c.arcTo(L+w,top,L+w,b,rr);c.arcTo(L+w,b,L,b,rr);c.lineTo(tx+u*.16,b);c.lineTo(tx,b+u*.17);c.lineTo(tx-u*.16,b);c.arcTo(L,b,L,top,rr);c.arcTo(L,top,L+w,top,rr);c.closePath();
      const g=c.createLinearGradient(0,top,0,b);g.addColorStop(0,dark(col,.66));g.addColorStop(1,dark(col,.82));c.fillStyle=g;c.fill();c.shadowBlur=0;c.strokeStyle=neon||dark(col,.2);c.lineWidth=u*(neon?.055:.03);c.stroke();c.clip();
      const X=L+u*.32+gr*2+u*.2,n=o.text.length;c.fillStyle=lite(col,.8);
      [...o.text].forEach((ch,i)=>{const s=Z.text[0]+(Z.text[1]-Z.text[0]-140)*i/n,q=seg(t,s,s+140);c.globalAlpha=pa*q*(1-seg(t,Z.out[0],Z.out[0]+180));
        const e=1-outC(q);c.fillText(ch,X+c.measureText(o.text.slice(0,i)).width+(cls==='mistake'?e*u*.5:0),Y+u*.03+(cls==='great'?-e*u*.5:0))});
      if(cls==='great'){const sh=seg(t,1500,2100);if(sh>0&&sh<1){c.globalAlpha=.35;c.globalCompositeOperation='lighter';const sx=L+mix(-.1,1.1,sh)*w,q=c.createLinearGradient(sx-u*.7,0,sx+u*.7,0);q.addColorStop(0,hex(hi,0));q.addColorStop(.5,hex(hi,1));q.addColorStop(1,hex(hi,0));c.fillStyle=q;c.fillRect(L,top,w,H)}}
      c.restore();
    }
    /* значок: из плашки в угол клетки */
    const ks=cls==='great'?seg(t,860,1080):cls==='blunder'?seg(t,1040,1400):cls==='mistake'?seg(t,1020,1400):seg(t,...Z.build);
    const ix=mix(L+mix(H/2,u*.32+gr,open)+dx,x+S*.256,out),iy=mix(Y,y-S*.256,out)-Math.sin(out*Math.PI)*u*.25;
    corner(c,cls,ix,iy,S,out,mix(gr*.92,S*.14,out),ks,t,hi);
  }else{
    /* тихие: значок над клеткой, затем в угол */
    const up=back(cl(k*1.4)),sx=x,sy=y-S*.92,ix=mix(sx,x+S*.256,out),iy=mix(mix(y,sy,up),y-S*.256,out),q=seg(t,Z.build[0],Z.build[0]+120);
    if(out<1){c.globalAlpha=q*(1-out);c.fillStyle=dark(col,.78);c.strokeStyle=dark(col,.25);c.lineWidth=S*.03;c.beginPath();c.arc(ix,iy,S*.46*mix(1,.55,out),0,7);c.fill();c.stroke();c.globalAlpha=1}
    corner(c,cls,ix,iy,S,out,mix(S*.27,S*.14,out),seg(t,Z.build[0]+60,Z.build[1]+180),t,hi);
  }
  c.restore();
}
function corner(c,cls,x,y,S,out,r,k,t,col){
  if(out>0){c.save();c.globalAlpha=out;c.fillStyle=dark(color(cls),.82);c.strokeStyle=col;c.lineWidth=S*.03;c.beginPath();c.arc(x,y,S*.224,0,7);c.fill();c.stroke();c.restore()}
  icon(c,cls,x,y,r,k,t,col);
}

/* ---------- Связь с доской приложения ---------- */
// Фигуру двигает сама доска, поэтому начинаем почти с удара: след успевает догнать фигуру
const start=cls=>plan(cls).hit-(cls==='brilliant'?220:LOUD[cls]?150:0);
// Клетка должна успеть погореть до ответа соперника
const time=cls=>plan(cls).out[1]-start(cls)+(LIT[cls]?900:0);
const DIM={brilliant:.42,great:.42};
const runs=new WeakMap();
/* ---------- Трещины на самой фигуре: «Ошибка» и «Зевок» ----------
   Рисунок фигуры в клетке делится на части по линиям излома, всё движение в style.css. Держатся до следующего хода */
const CRACK={mistake:1,blunder:1};
// Линии по полю рисунка: ширина 0–100, высота от -26 (верх) до 136 (низ)
const ONE=[[-14,90],[20,76],[38,66],[53,80],[74,58],[114,46]],MAIN=[[58,-34],[50,-4],[60,22],[45,46],[58,70],[46,94],[57,114],[46,142]];
const L1=[MAIN[3],[30,36],[14,42],[-14,34]],L2=[MAIN[5],[32,86],[16,96],[-14,92]],R1=[MAIN[2],[74,32],[88,24],[114,30]],R2=[MAIN[4],[68,84],[84,78],[114,88]];
const HAIR=[[MAIN[1],[38,6],[33,16]],[MAIN[6],[72,120],[84,117]],[[32,86],[36,104],[28,114]],[[74,32],[70,46],[77,56]]];
const back2=(a,...z)=>[...a.slice(1).reverse(),...z];
// Часть фигуры: контур, сдвиг по x и y, поворот в градусах
const PART={mistake:[[[...ONE,[114,-60],[-14,-60]],-1.5,-3,-2],[[...ONE,[114,170],[-14,170]],0,0,0]],
  blunder:[[[...MAIN.slice(0,4),...L1.slice(1),[-14,-60]],-4.3,-2.5,-3.2],[[...MAIN.slice(3,6),...L2.slice(1),...back2(L1)],-3.1,0,1.8],[[...MAIN.slice(5),[-14,142],...back2(L2)],-1.9,0,0],
    [[...MAIN.slice(0,3),...R1.slice(1),[114,-60]],4.3,-1.2,3.6],[[...MAIN.slice(2,5),...R2.slice(1),...back2(R1)],3.7,.6,-1.8],[[...MAIN.slice(4),[114,142],...back2(R2)],2.2,0,0]]};
const LINES={mistake:[[ONE,7.5,0]],blunder:[[MAIN,6,0],...[L1,R1,L2,R2].map(l=>[l,5,.35]),...HAIR.map(l=>[l,2.8,.6])]};
let uid=0;
/* mode: '' трескается сейчас, 'still' уже треснула, 'heal' срастается */
function crack(svg,cls,mode,wait=0,speed=1){
  if(!svg||svg.crk)return;
  const [rim,body,mark]=[...svg.children].map(e=>e.innerHTML),flat=svg.classList.contains('set-1'),n=`crk${++uid}`;
  const pt=([x,y])=>`${x} ${(flat?(y+26)*96/162:y).toFixed(1)}`,d=p=>'M'+p.map(pt).join('L');
  svg.crk=svg.innerHTML;
  svg.innerHTML=`<defs><clipPath id="${n}">${body}</clipPath>${PART[cls].map((p,i)=>`<clipPath id="${n}-${i}"><path d="${d(p[0])}z"/></clipPath>`).join('')}</defs>`
    +`<g class="rim">${rim}</g><g class="core">${body}</g>`
    +PART[cls].map(([,x,y,a],i)=>`<g class="shard${i>2?' far':''}" style="--go:translate(${x}px,${y}px) translate(50px,60px) rotate(${a}deg) translate(-50px,-60px)"><g clip-path="url(#${n}-${i})"><g class="rim">${rim}</g><g class="body">${body}</g><g class="mark">${mark}</g></g></g>`).join('')
    +`<g class="split" clip-path="url(#${n})">${LINES[cls].map(([p,w,at])=>`<path d="${d(p)}" pathLength="1" style="--at:${at};stroke-width:${flat?w*.68:w}"/>`).join('')}</g>`;
  svg.style.setProperty('--w',`${Math.round(wait)}ms`);svg.style.setProperty('--k',1/speed);
  svg.classList.add('crk','crk-'+cls);if(mode)svg.classList.add(mode);
}
function whole(svg){if(!svg?.crk)return;svg.innerHTML=svg.crk;svg.crk=null;svg.classList.remove('crk','crk-mistake','crk-blunder','still','heal')}
const svgAt=(board,sq)=>board.piece(sq)?.firstElementChild;
/* Доска перерисована: трещины остаются, пока стоит та же позиция, а после следующего хода фигура срастается */
function sync(board){
  glowing(board);
  const {pos,last,badges=[]}=board.s,old=board.crk,ply=last&&badges.find(b=>b.sq===last.to&&b.ply!==undefined&&CRACK[b.cls]);
  if(old&&old.pos===pos)return crack(svgAt(board,old.sq),old.cls,'still');
  if(old){
    const r=runs.get(board),svg=svgAt(board,old.sq);board.crk=null;
    if(r&&CRACK[r.cls])stop(board);
    if(svg&&pos.b[old.sq]===old.x&&!document.documentElement.classList.contains('calm')&&last?.to!==old.sq){whole(svg);crack(svg,old.cls,'heal');setTimeout(()=>whole(svg),420)}
  }
  if(ply&&pos.b[ply.sq]){board.crk={pos,sq:ply.sq,cls:ply.cls,x:pos.b[ply.sq]};crack(svgAt(board,ply.sq),ply.cls,'still')}
}
// Взятая фигура уходит с доски вместе с трещинами
const eaten=(old,el,sq,x)=>{if(old&&old.sq===sq&&old.x===x)crack(el?.firstElementChild,old.cls,'still')};
function canvas(cl){const e=document.createElement('canvas');e.className='fx '+cl;e.setAttribute('aria-hidden','true');return e}
function reset(r){
  cancelAnimationFrame(r.raf);clearTimeout(r.timer);r.board.host.style.transform='';r.board.host.parentElement?.classList.remove('loud');
  const svg=r.board.piece(r.m.to)?.firstElementChild;if(svg)svg.style.transform=svg.style.transformOrigin='';
  const b=badge(r);if(b)b.style.visibility='';
}
const badge=r=>r.board.top.querySelector(`[data-sq="${r.m.to}"]`);
function stop(board){const r=runs.get(board);if(!r)return;runs.delete(board);reset(r);r.low.remove();r.top.remove()}
function fade(r){reset(r);r.top.remove();r.low.classList.add('gone');r.timer=setTimeout(()=>{if(runs.get(r.board)===r)stop(r.board)},300)}
// Размеры слоёв: g — запас по бокам, up — сверху
function stage(board){
  const W=board.host.clientWidth,box=board.host.getBoundingClientRect(),page=(board.host.closest('.view')||board.host).getBoundingClientRect(),g=Math.max(0,Math.min(12,Math.floor(box.left-page.left),Math.floor(page.right-box.right))),up=W/8*1.75;
  return{W,S:W/8,g,up,w:W+2*g,h:W+up+g,dpr:Math.min(2,devicePixelRatio||1)}}
/* Клетка загорелась и остаётся: слой уходит под буквы, цифры и отметки взятия, иначе он их закроет.
   Размер у него в процентах, потому что доска может его сменить */
function settle(r,{W,g,up,w,h}){
  const e=r.low;r.lit=true;e.classList.add('lit');e.style.cssText=`left:${-g/W*100}%;top:${-up/W*100}%;width:${w/W*100}%;height:${h/W*100}%`;r.board.hl.before(e)}
/* Доска перерисована: свечение гаснет после следующего хода, а на той же позиции (поворот доски, возврат в партию) появляется снова */
function glowing(board){
  const {pos,last,badges=[]}=board.s,r=runs.get(board);
  if(r){if(r.lit&&r.pos!==pos){r.lit=false;fade(r)}return}
  const ply=last&&badges.find(b=>b.sq===last.to&&b.ply!==undefined&&LIT[b.cls]),z=ply&&stage(board);
  if(!ply||!z.W||!pos.b[ply.sq])return;
  const n={board,m:last,cls:ply.cls,pos,low:canvas('under'),top:canvas('over')},c=n.low.getContext('2d'),o={S:z.S,x:z.g,y:z.up,from:board.xy(last.from),to:board.xy(last.to),dpr:z.dpr},[x,y]=mid(o,o.from);
  n.low.width=z.w*z.dpr;n.low.height=z.h*z.dpr;c.scale(z.dpr,z.dpr);
  fromCell(c,z.S,x,y,ply.cls,1e5,'#000000',0);lit(c,o,ply.cls,1e5);settle(n,z);runs.set(board,n)}
function play(board,m,cls,{stay=false,delay=0,speed=1}={}){
  stop(board);
  if(!m||!cls||cls==='plain')return;
  const pos=board.s.pos,side=Chess.color(pos.b[m.to]),z=stage(board),{W,S,g,up,w,h,dpr}=z;
  if(!W)return;
  // Плашка помещается в поле над доской. Если поля нет, встаёт поверх строки соперника, а та на это время бледнеет
  const field=board.host.parentElement,room=parseFloat(getComputedStyle(field).getPropertyValue('--room'))||0,u=Math.min(S,Math.max(26,(room-2)/1.3));
  const r={board,m,cls,pos,low:canvas('under'),top:canvas('over')};
  for(const e of[r.low,r.top]){e.width=w*dpr;e.height=h*dpr;e.style.cssText=`left:${-g}px;top:${-up}px;width:${w}px;height:${h}px`}
  board.pcs.before(r.low);board.host.append(r.top);runs.set(board,r);field.classList.toggle('loud',!!LOUD[cls]);
  const a=r.low.getContext('2d'),b=r.top.getContext('2d'),name=Coach.CLASSES[cls].name;
  if(CRACK[cls]){const svg=svgAt(board,m.to);whole(svg);board.crk={pos:board.s.pos,sq:m.to,cls,x:board.s.pos.b[m.to]};crack(svg,cls,'',(plan(cls).hit-start(cls)+delay)/speed,speed)}
  const o={S,u,x:g,y:up,from:board.xy(m.from),to:board.xy(m.to),text:name+(cls==='brilliant'||cls==='great'?'!':''),dpr},br=cls==='brilliant',Z=plan(cls);
  const frame=t=>{
    for(const c of[a,b]){c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h)}
    br?fxUnder(a,t,o):under(a,t,o,cls);if(litOn(cls,t)>0&&board.s.pos===pos){if(!r.lit)settle(r,z);lit(a,o,cls,t)}
    const da=(DIM[cls]||0)*seg(t,Z.hit,Z.hit+250)*(1-seg(t,...Z.out));
    if(da>0){const[X,Y]=mid(o,o.to);b.fillStyle=`rgba(6,8,10,${da})`;b.beginPath();b.rect(g,up,W,W);b.rect(X+S/2,Y-S/2,-S,S);b.fill('evenodd')}
    br?fxOver(b,t,o):over(b,t,o,cls);
    const q=badge(r);if(q)q.style.visibility='hidden';
  };
  // Толчок доски и движение самой фигуры
  const act=t=>{
    const h=t-Z.hit;let X=0,Y=0,rot=0,big=1;
    if(br&&h>0&&h<260)Y=Math.sin(h/26)*S*.05*(1-h/260);
    if(cls==='great'){Y=damp(t,Z.hit,260,2)*S*.05;big=1+.16*Math.sin(cl(h/320)*Math.PI)}
    if(cls==='best')big=1+.1*Math.sin(cl(h/380)*Math.PI);
    if(cls==='dubious')rot=damp(t,Z.hit,1000,3)*.28;
    if(cls==='blunder')X=damp(t,880,260,3)*S*.05;
    board.host.style.transform=X||Y?`translate(${X}px,${Y}px)`:'';
    const svg=board.piece(m.to)?.firstElementChild;
    if(svg){svg.style.transformOrigin='50% 86%';svg.style.transform=rot||big!==1?`rotate(${rot}rad) scale(${big})`:''}
  };
  // Конец: метку в углу дальше показывает сама доска, в отчёте остаётся и цвет клетки, у «Бриллианта» и «Сильного» клетка светится до следующего хода
  const done=()=>{if(!r.lit&&!stay&&!CRACK[cls])return fade(r);reset(r);r.top.remove()};
  if(document.documentElement.classList.contains('calm')){frame(Z.out[0]-60);r.timer=setTimeout(()=>{frame(Z.out[1]+300);done()},(LOUD[cls]?2400:900)/speed);return}
  const t0=performance.now(),s0=start(cls)-delay,end=Z.out[1]+(LIT[cls]?300:0);r.end=t0+(Z.out[1]-s0)/speed;
  const tick=n=>{
    // Фигуру уже взяли или доску закрыли
    if(!board.host.isConnected||Chess.color(board.s.pos.b[m.to])!==side)return stop(board);
    const t=Math.min(end,s0+Math.max(0,n-t0)*speed);
    frame(t);act(t);
    if(t<end)r.raf=requestAnimationFrame(tick);else done();
  };
  r.raf=requestAnimationFrame(tick);
}
// Сколько мс осталось до конца анимации на этой доске
const left=board=>Math.max(0,(runs.get(board)?.end||0)-performance.now());
// kit: рисунки «Бриллианта» для окна «Вышла новая версия» в update.js
return{play,stop,time,left,LOUD,sync,eaten,crack:{ONE,PART},kit:{gem,star,glow,rays,hit:T.hit,seg,mix,outC,inOut,back,rnd}};
})();
