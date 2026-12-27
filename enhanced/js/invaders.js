'use strict';
// Run 8 (AI): INVADERS, now the defence of a moon base. Space bugs fly in and glide in a different
// formation every wave; some leave it to swoop at your rover. Energy domes soak up their shots, tumbling
// crates hold power-ups, a mothership comes every fifth wave, and there is a bonus game after every wave.
function makeInvaders(env){
 const W=480,H=600,TAU=Math.PI*2,GY=H-46,PY=GY-14,G={W,H,score:0,lives:3,level:1,levelName:'Wave',over:false};
 const BUGS={g:{name:'GLOOP',pts:100,hp:1,col:'#6df08a',dk:'#1f8f52'},f:{name:'FLUTTER',pts:200,hp:1,col:'#ff8ad0',dk:'#b03a8c'},t:{name:'TANK',pts:300,hp:2,col:'#ffb347',dk:'#a85a18'}};
 const POWERS={twin:{name:'TWIN SHOT',col:'#5ee0ff'},rapid:{name:'RAPID FIRE',col:'#ffe45e'},shield:{name:'SHIELD',col:'#8dffb0'}};
 // formations: one letter per bug; each also has its own way of moving
 const WAVES=[
  {m:'sway',f:['..f...f..','.fff.fff.','ggggggggg','.ggg.ggg.']},
  {m:'ripple',f:['t.......t','.ff...ff.','..ggggg..','...ggg...','....g....']},
  {m:'breathe',f:['...ttt...','..f...f..','.g..t..g.','..f...f..','...ggg...']},
  {m:'split',f:['ttt...ttt','fff...fff','ggg...ggg','.g.....g.']}];
 const SKY=[['#0b1030','#2a1a55'],['#04182c','#0e4560'],['#1b0a2e','#5a1f4e'],['#07140f','#175040']];
 const fx=Retro.fx(),stars=Array.from({length:70},(_,i)=>[(i*97)%W,(i*61)%(H-90),i%7]);
 let t=0,p,shots=[],bombs=[],bugs=[],domes=[],crates=[],pops=[],boss=null,form,diveT=3,crateT=9,phase='wave',bon=null,held=false,tap=false,banner=null;
 const say=(x,y,txt,col='#ffe45e')=>pops.push({x:clamp(x,40,W-40),y,txt,col,t:.9});
 const add=(n,x,y)=>{G.score+=n;if(bon)bon.earned+=n;say(x,y,'+'+fmtN(n));};
 p={x:W/2,inv:0,cool:0,twin:0,rapid:0,shield:0,kick:0};

 // ---------- waves ----------
 const freshDomes=()=>[95,240,385].map(x=>({x,hp:6,hit:0}));
 function newWave(){phase='wave';bon=null;shots=[];bombs=[];crates=[];bugs=[];boss=null;domes=freshDomes();diveT=3.5;crateT=8;form={x:0,y:0,t:0};
  if(G.level%5===0){boss={x:W/2,y:-60,hp:26+G.level*2,max:26+G.level*2,t:0,fire:2,hit:0};banner={t:2,text:'MOTHERSHIP!',sub:'Hit it until it breaks'};return;}
  const d=WAVES[(G.level-1-Math.floor(G.level/5))%WAVES.length];form.m=d.m;
  d.f.forEach((row,r)=>[...row].forEach((k,c)=>{if(k!=='.')bugs.push({k,hp:BUGS[k].hp,c:c-4,r,sx:c<4.5?-60:W+60,sy:120+r*50,in:-(r*.18+Math.abs(c-4)*.09),x:-99,y:0,dive:null,hit:0,ph:Math.random()*6});}));
  banner={t:1.6,text:`WAVE ${G.level}`,sub:'Here they come!'};}
 function slot(b){const f=form.t,s=Math.sin(f*.75);let x=b.c*42,y=80+b.r*36;
  if(form.m==='sway')x+=s*48;else if(form.m==='ripple'){x+=s*44;y+=Math.sin(f*2+b.c*.8)*12;}
  else if(form.m==='breathe'){const k=.88+Math.sin(f*1.1)*.14;x=x*k+s*36;y=152+(b.r-2)*36*(1.02+Math.sin(f*1.1)*.16);}
  else{x+=Math.sign(b.c)*(-14+Math.sin(f*1.2)*24)+Math.sin(f*.5)*22;y+=Math.sin(f*1.2+(b.c>0?Math.PI:0))*14;}
  return[W/2+x,y+form.y];}
 function hurt(){if(p.inv>0)return;if(p.shield>0){p.shield=0;p.inv=1;env.beep(300,.3,'triangle',.06,2);fx.burst(p.x,PY,['#8dffb0','#fff'],24,170,.7,3);return;}
  G.lives--;p.inv=2.2;p.twin=p.rapid=0;env.beep(70,.4,'sawtooth',.06,.5);env.noise(.8,.1,700);fx.burst(p.x,PY,['#5ee0ff','#fff','#ff8a3c'],46,240,1.1,4);fx.shake(12);if(G.lives<=0)G.over=true;}
 function kill(b){const B=BUGS[b.k];add(B.pts*G.level*(b.dive?2:1),b.x,b.y);fx.burst(b.x,b.y,[B.col,'#fff',B.dk],16,160,.5,4);env.beep(260,.12,'square',.03,.4);env.noise(.14,.04,1800);b.dead=true;}
 const speed=()=>260;
 function drive(dt,inp){p.x=clamp(p.x+(inp.r-inp.l)*speed()*dt,24,W-24);p.kick=Math.max(0,p.kick-dt*6);for(const k of ['inv','cool','twin','rapid','shield'])p[k]=Math.max(0,p[k]-dt);}
 function fire(inp){if(!inp.f||p.cool>0||shots.length>=(p.rapid?10:4))return;p.cool=p.rapid?.15:.34;p.kick=1;for(const o of p.twin?[-9,9]:[0])shots.push({x:p.x+o,y:PY-24});env.beep(760,.07,'square',.025,.45);}
 // a hit on one of the energy domes (only the bugs' shots: yours pass through from inside)
 function onDome(x,y){for(const d of domes)if(d.hp>0&&Math.hypot(x-d.x,(y-(GY+2))*1.05)<46){d.hp--;d.hit=.25;env.beep(d.hp?420:120,.12,'triangle',.03,d.hp?1.4:.4);if(!d.hp)fx.burst(d.x,GY-30,['#5ee0ff','#fff'],24,150,.8,3);return true;}return false;}
 function cleared(){const b=1000*G.level*(G.level%5?1:5);G.score+=b;bombs=[];shots=[];const life=G.level%5===0&&G.lives<6;if(life)G.lives++;env.beep(660,.3,'triangle',.05,2);banner={t:2,text:G.level%5?`WAVE ${G.level} CLEAR!`:'IT BROKE UP!',sub:`+${fmtN(b)} bonus${life?' + EXTRA LIFE':''}`,then:startBonus};}
 function updWave(dt,inp){drive(dt,inp);fire(inp);const n=bugs.length;form.t+=dt*(1+Math.min(.9,G.level*.05));
  const settled=bugs.every(b=>b.in>=1);if(settled)form.y+=dt*(2.6+G.level*.35+(n<8?3:0));
  for(const s of shots)s.y-=520*dt;
  for(const b of bugs){b.hit=Math.max(0,b.hit-dt);const [x,y]=slot(b);
   if(b.in<1){b.in+=dt*.75;const q=clamp(b.in,0,1),e=1-(1-q)**3;b.x=b.sx+(x-b.sx)*e;b.y=b.sy+(y-b.sy)*e+Math.sin(q*Math.PI)*70;}
   else if(b.dive){const v=b.dive;v.t+=dt;if(!v.back){b.y+=(150+Math.min(120,G.level*9))*dt;b.x+=clamp(p.x-b.x,-1,1)*Math.min(95,45+G.level*5)*dt+Math.sin(v.t*5)*70*dt;if(!v.shot&&b.y>230){v.shot=true;drop(b.x,b.y);}
     if(b.y>GY-30&&b.y<H){if(Math.abs(b.x-p.x)<28){hurt();kill(b);continue;}}if(b.y>H+20){v.back=true;b.y=-30;b.x=x;}}
    else{b.x+=(x-b.x)*Math.min(1,dt*4);b.y+=(y-b.y)*Math.min(1,dt*3);if(Math.hypot(x-b.x,y-b.y)<6)b.dive=null;}}
   else{b.x=x;b.y=y;}
   for(const s of shots)if(!s.dead&&Math.abs(s.x-b.x)<17&&Math.abs(s.y-b.y)<15){s.dead=true;b.hp--;b.hit=.12;if(b.hp<=0){kill(b);break;}else env.beep(500,.05,'square',.03,.7);}}
  bugs=bugs.filter(b=>!b.dead);
  if(settled&&bugs.length){diveT-=dt;if(diveT<=0){diveT=Math.max(1.1,3.4-G.level*.18)*(.7+Math.random()*.6);const c=bugs.filter(b=>!b.dive);if(c.length){pick(c).dive={t:0};env.beep(900,.5,'sine',.03,.35);}}
   if(bombs.length<2+Math.min(5,G.level)&&Math.random()<dt*(.55+G.level*.16)){const s=pick(bugs);if(s.y<GY-150)drop(s.x,s.y+10);}
   // too low: they raid the base (one life), then have to climb back up
   if(bugs.some(b=>!b.dive&&b.y>GY-75)){form.y=0;p.inv=0;p.shield=0;hurt();banner={t:1.5,text:'BASE RAIDED!',sub:G.lives>0?'They fall back... for now':''};for(const b of bugs)b.in=.2;}}
  if(boss)updBoss(dt);
  crateT-=dt;if(crateT<=0){crateT=R(11,16);crates.push({x:R(50,W-50),y:-16,k:pick(Object.keys(POWERS))});}
  for(const c of crates){c.y+=80*dt;if(Math.abs(c.x-p.x)<32&&c.y>PY-24&&c.y<GY+12){c.dead=true;p[c.k]=c.k==='shield'?14:9;G.score+=500;say(c.x,PY-40,POWERS[c.k].name,POWERS[c.k].col);env.beep(520,.3,'triangle',.06,2);}}
  crates=crates.filter(c=>!c.dead&&c.y<GY+16);
  for(const b of bombs){b.x+=(b.vx||0)*dt;b.y+=b.vy*dt;if(b.y>GY-52&&onDome(b.x,b.y))b.dead=true;else if(Math.abs(b.x-p.x)<19&&b.y>PY-12&&b.y<GY+8){b.dead=true;hurt();}else if(b.y>GY+6){b.dead=true;fx.burst(b.x,GY,['#cfd3ea'],4,50,.3,2);}}
  bombs=bombs.filter(b=>!b.dead);shots=shots.filter(s=>!s.dead&&s.y>20);
  if(!bugs.length&&!boss&&!G.over)cleared();}
 const drop=(x,y,vx=0)=>bombs.push({x,y,vx,vy:150+Math.min(120,G.level*11)});
 function updBoss(dt){const b=boss;b.t+=dt;b.hit=Math.max(0,b.hit-dt);b.y+=(125+Math.sin(b.t*.9)*24-b.y)*Math.min(1,dt*1.6);b.x=W/2+Math.sin(b.t*.6)*130;b.fire-=dt;
  if(b.fire<=0&&b.t>2){b.fire=Math.max(1,2.1-G.level*.04);const n=b.hp<b.max/2?5:3;for(let i=0;i<n;i++)drop(b.x,b.y+34,(i-(n-1)/2)*62);env.beep(200,.25,'sawtooth',.04,.5);}
  for(const s of shots)if(!s.dead&&Math.abs(s.x-b.x)<72&&Math.abs(s.y-b.y)<30){s.dead=true;b.hp--;b.hit=.08;G.score+=100*G.level;fx.burst(s.x,s.y,['#fff','#ffb347'],4,90,.3,3);env.beep(340,.05,'square',.03,.6);}
  if(b.hp<=0){add(5000*G.level,b.x,b.y);for(let i=0;i<5;i++)fx.burst(b.x+R(-60,60),b.y+R(-20,20),['#ff8ad0','#ffe45e','#fff','#5ee0ff'],24,240,1.2,5);fx.shake(16);env.noise(1,.12,600);boss=null;}}

 // ---------- bonus rounds ----------
 const KINDS=['maths','meteors','saucers'],BSUB={maths:'Shoot the right answer',meteors:'Dodge for 15 seconds',saucers:'Saucer hunt - 15 seconds'};
 function newQ(){const k=R(0,2);let a,b,ans,txt;if(k===0){a=R(3,12);b=R(3,12);ans=a*b;txt=`${a} × ${b}`;}else if(k===1){a=R(15,79);b=R(12,59);ans=a+b;txt=`${a} + ${b}`;}else{a=R(40,99);b=R(11,a-5);ans=a-b;txt=`${a} - ${b}`;}
  const o=new Set([ans]);while(o.size<4){const d=ans+pick([-10,-2,-1,1,2,10,R(-12,12)]);if(d>0)o.add(d);}
  bon.txt=txt;bon.ans=ans;bon.bub=[...o].sort(()=>Math.random()-.5).map((v,i)=>({v,x:70+i*112,y:R(210,330),vx:pick([-1,1])*R(35,55+Math.min(40,G.level*4))}));}
 function startBonus(){const k=KINDS[(G.level-1)%3];phase='bonus';bugs=[];crates=[];shots=[];bombs=[];bon={k,earned:0,left:k==='maths'?25:15,items:[],spawn:0,hits:0,flash:0,qs:0,msg:'',msgT:0};if(k==='maths')newQ();banner={t:2.2,text:'BONUS ROUND!',sub:BSUB[k]};}
 function endBonus(){if(bon.done)return;bon.done=true;if(bon.k==='meteors'){const e=Math.max(0,7500-bon.hits*1500);G.score+=e;bon.earned+=e;}banner={t:2.2,text:`BONUS +${fmtN(bon.earned)}`,sub:'Back to the base!',then:()=>{G.level++;newWave();}};}
 function updBonus(dt,inp){drive(dt,inp);const B=bon,pressed=inp.f&&!held;held=inp.f;B.left-=dt;B.msgT-=dt;B.flash=Math.max(0,B.flash-dt);B.spawn-=dt;for(const s of shots)s.y-=540*dt;
  if(B.k==='maths'){if(pressed&&!shots.length){shots.push({x:p.x,y:PY-24});env.beep(760,.07,'square',.025,.45);}for(const b of B.bub){b.x+=b.vx*dt;if(b.x<40||b.x>W-40){b.vx*=-1;b.x=clamp(b.x,40,W-40);}}
   for(const s of shots){const h=B.bub.find(b=>Math.hypot(b.x-s.x,b.y-s.y)<32);if(!h)continue;s.dead=true;B.msgT=1;if(h.v===B.ans){B.qs++;add(3000,h.x,h.y);B.msg='CORRECT!';env.beep(1000,.25,'triangle',.06,1.5);if(B.qs>=3){endBonus();return;}newQ();}else{B.bub=B.bub.filter(b=>b!==h);B.msg='NOT THAT ONE!';env.beep(150,.2,'sawtooth',.05,.6);}break;}}
  else if(B.k==='meteors'){if(B.spawn<=0){B.spawn=Math.max(.17,.4-G.level*.02);B.items.push({x:R(10,W-10),y:-20,vy:R(160,250)+Math.min(120,G.level*9),vx:R(-40,40),r:R(10,21),a:R(0,6)});}
   for(const r of B.items){r.y+=r.vy*dt;r.x+=r.vx*dt;r.a+=dt*2;if(Math.abs(r.x-p.x)<r.r+13&&Math.abs(r.y-PY)<r.r+11){r.dead=true;B.hits++;B.flash=.3;fx.shake(8);env.beep(80,.3,'sawtooth',.06,.5);fx.burst(r.x,r.y,['#ffb347','#a99'],14,150,.5,4);}}B.items=B.items.filter(r=>!r.dead&&r.y<GY+4);}
  else{fire(inp);if(B.spawn<=0){B.spawn=.75;const L=Math.random()<.5;B.items.push({x:L?-30:W+30,y:R(75,330),vx:(L?1:-1)*R(100,170+Math.min(80,G.level*7)),c:pick(['#ff8ad0','#5ee0ff','#ffe45e'])});}
   for(const u of B.items){u.x+=u.vx*dt;for(const s of shots)if(!s.dead&&Math.abs(s.x-u.x)<25&&Math.abs(s.y-u.y)<14){s.dead=u.dead=true;add(1000,u.x,u.y);env.beep(1200,.15,'triangle',.05,.5);fx.burst(u.x,u.y,[u.c,'#fff'],18,190,.6,4);}}B.items=B.items.filter(u=>!u.dead&&u.x>-40&&u.x<W+40);}
  shots=shots.filter(s=>!s.dead&&s.y>20);if(B.left<=0)endBonus();}
 newWave();
 G.update=(dt,inp)=>{t+=dt;fx.update(dt);for(const d of domes)d.hit=Math.max(0,d.hit-dt);pops=pops.filter(o=>(o.t-=dt)>0);
  if(banner){banner.t-=dt;if(phase==='wave')p.x=clamp(p.x+(inp.r-inp.l)*speed()*dt,24,W-24);if(banner.t<=0){const f=banner.then;banner=null;if(f)f();}return;}
  if(phase==='wave')updWave(dt,inp);else updBonus(dt,inp);};
 G.pointer=f=>{p.x=clamp(f*W,24,W-24);};
 G._clear=()=>{bugs=[];boss=null;};G._phase=()=>phase+(bon?':'+bon.k:'');G._go=n=>{G.level=n;newWave();};
 G._peek=()=>({p,bugs,bombs,shots,crates,domes,boss,bon,phase,form,banner:!!banner});

 // ---------- drawing ----------
 const dot=(c,x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();};
 function bug(c,k,x,y,tt,hit,dive){const B=BUGS[k],col=hit?'#fff':B.col,w=Math.sin(tt*9);c.save();c.translate(x,y);if(dive)c.rotate(Math.sin(tt*7)*.25);c.lineCap='round';
  if(k==='g'){const s=1+w*.06;c.fillStyle=B.dk;for(const i of [-7,0,7]){c.beginPath();c.ellipse(i,9+Math.sin(tt*8+i)*1.6,3,5,0,0,TAU);c.fill();}c.fillStyle=col;c.beginPath();c.ellipse(0,0,14*s,11/s,0,0,TAU);c.fill();c.fillStyle='rgba(255,255,255,.4)';c.beginPath();c.ellipse(-6,-6,4,2,-.5,0,TAU);c.fill();dot(c,0,-1,5.4,'#fff');dot(c,0,dive?1:.4,2.8,'#142038');}
  else if(k==='f'){c.fillStyle=hit?'#fff':'rgba(255,190,235,.75)';for(const s of [-1,1]){c.save();c.scale(s*(.7+Math.abs(Math.sin(tt*11))*.4),1);c.beginPath();c.ellipse(10,-4,9,6.5,-.5,0,TAU);c.ellipse(8,6,6,4.5,.5,0,TAU);c.fill();c.restore();}c.strokeStyle=B.dk;c.lineWidth=1.6;c.beginPath();c.moveTo(-2,-8);c.lineTo(-6,-14);c.moveTo(2,-8);c.lineTo(6,-14);c.stroke();c.fillStyle=col;c.beginPath();c.ellipse(0,1,6,10.5,0,0,TAU);c.fill();c.fillStyle=B.dk;c.fillRect(-5,4,10,2);c.fillRect(-4,8,8,1.6);dot(c,-2.8,-4,2.7,'#fff');dot(c,2.8,-4,2.7,'#fff');dot(c,-2.6,-3.4,1.4,'#142038');dot(c,2.6,-3.4,1.4,'#142038');}
  else{c.strokeStyle=B.dk;c.lineWidth=2.6;for(const s of [-1,1])for(const q of [-3,3,9]){c.beginPath();c.moveTo(s*10,q-2);c.lineTo(s*(16+w),q+2);c.stroke();}c.fillStyle=col;c.beginPath();c.arc(0,4,13.5,Math.PI,0);c.lineTo(11,10);c.lineTo(-11,10);c.fill();c.strokeStyle=B.dk;c.lineWidth=1.8;c.beginPath();c.moveTo(0,-9);c.lineTo(0,3);c.stroke();dot(c,-6,-2,2,B.dk);dot(c,6,-2,2,B.dk);c.fillStyle='#3a2140';c.fillRect(-9,3,18,6);dot(c,-4,6,2.2,'#fff36b');dot(c,4,6,2.2,'#fff36b');}
  c.restore();}
 function saucer(c,x,y,s,col,tt){c.save();c.translate(x,y);c.scale(s,s);c.fillStyle='rgba(190,240,255,.75)';c.beginPath();c.arc(0,-3,10,Math.PI,0);c.fill();dot(c,0,-5,3.6,'#6df08a');c.fillStyle=col;c.beginPath();c.ellipse(0,1,22,7,0,0,TAU);c.fill();c.fillStyle='rgba(0,0,0,.25)';c.beginPath();c.ellipse(0,4,17,3.6,0,0,TAU);c.fill();for(let i=-2;i<3;i++)dot(c,i*8,1,1.7,(Math.floor(tt*6)+i)%3===0?'#fff':'#ffe45e');c.restore();}
 function rover(c,x,y,s,kick,tw){c.save();c.translate(x,y);c.scale(s,s);for(const q of [-13,0,13]){dot(c,q,11,5.4,'#20243c');dot(c,q,11,2.2,'#8d95b8');}c.fillStyle='#e9eefb';c.beginPath();c.moveTo(-19,8);c.lineTo(-15,-3);c.lineTo(15,-3);c.lineTo(19,8);c.fill();c.fillStyle='#ff7a3c';c.fillRect(-18,4,36,3);c.fillStyle='#7fd8ff';c.beginPath();c.arc(0,-3,8.5,Math.PI,0);c.fill();c.fillStyle='#4a5480';for(const o of tw?[-9,9]:[0])c.fillRect(o-2.6,-20+kick*4,5.2,13);c.restore();}
 let bgs={};
 function sky(k){if(bgs[k])return bgs[k];const cv=document.createElement('canvas');cv.width=W*2;cv.height=H*2;const c=cv.getContext('2d');c.scale(2,2);const S=SKY[k],g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,S[0]);g.addColorStop(1,S[1]);c.fillStyle=g;c.fillRect(0,0,W,H);
  // the home planet
  const ex=[370,110,250,400][k],ey=[330,300,350,290][k];let q=c.createRadialGradient(ex,ey,40,ex,ey,110);q.addColorStop(0,'rgba(120,200,255,.35)');q.addColorStop(1,'rgba(120,200,255,0)');c.fillStyle=q;c.fillRect(ex-110,ey-110,220,220);
  c.save();c.globalAlpha=.55;c.beginPath();c.arc(ex,ey,52,0,TAU);c.clip();c.fillStyle='#2f78c8';c.fillRect(ex-60,ey-60,120,120);c.fillStyle='#58b070';for(const [a,b,r,s] of [[-20,-16,24,14],[16,14,20,24],[-30,30,16,10],[30,-30,14,8]]){c.beginPath();c.ellipse(ex+a,ey+b,r,s,.5,0,TAU);c.fill();}c.fillStyle='rgba(255,255,255,.6)';c.fillRect(ex-60,ey-4,70,3);c.fillRect(ex-14,ey+8,60,3);c.fillStyle='rgba(0,0,30,.45)';c.beginPath();c.arc(ex+34,ey+20,60,0,TAU);c.fill();c.restore();
  c.fillStyle='rgba(20,18,50,.75)';c.beginPath();c.moveTo(0,GY+4);for(let x=0;x<=W;x+=12)c.lineTo(x,GY-24-Math.sin(x*.021+k)*13-Math.sin(x*.07)*6);c.lineTo(W,GY+4);c.fill();
  q=c.createLinearGradient(0,GY,0,H);q.addColorStop(0,'#aeb4d2');q.addColorStop(1,'#5a5f86');c.fillStyle=q;c.fillRect(0,GY+4,W,H);c.fillStyle='#dfe3f5';c.fillRect(0,GY+4,W,2);
  for(let i=0;i<9;i++){const x=(i*61+20)%W,y=GY+14+(i*7)%16;c.fillStyle='rgba(50,54,92,.45)';c.beginPath();c.ellipse(x,y,9+i%3*4,3,0,0,TAU);c.fill();}
  return bgs[k]=cv;}
 G.render=c=>{const [ox,oy]=fx.offset();c.save();c.drawImage(sky((G.level-1)%SKY.length),0,0,W,H);c.translate(ox,oy);
  for(const [x,y,k] of stars){c.fillStyle=`rgba(255,255,255,${.35+Math.sin(t*2+x)*.3})`;c.fillRect(x,(y+t*(2+k))%(GY-50),k>5?2:1.3,k>5?2:1.3);}
  // energy domes over the little moon houses
  if(phase==='wave')for(const d of domes){c.fillStyle='#e9eefb';c.beginPath();c.arc(d.x-11,GY+4,11,Math.PI,0);c.arc(d.x+13,GY+4,8,Math.PI,0);c.fill();c.fillStyle=d.hp?'#ffe45e':'#4a4f74';c.fillRect(d.x-14,GY-3,5,5);c.fillRect(d.x+11,GY-1,4,4);
   if(d.hp){c.fillStyle=`rgba(94,224,255,${.05+d.hp*.02+d.hit})`;c.strokeStyle=`rgba(150,238,255,${.25+d.hp*.11})`;c.lineWidth=1+d.hp*.35;c.beginPath();c.arc(d.x,GY+4,44,Math.PI,0);c.fill();c.stroke();}}
  for(const b of bugs)if(b.in>0)bug(c,b.k,b.x,b.y,t+b.ph,b.hit>0,b.dive&&!b.dive.back);
  if(boss){const b=boss;saucer(c,b.x,b.y,3.3,b.hit?'#fff':'#b06cff',t);dot(c,b.x,b.y+22,9,b.fire<.5?'#fff':'#ff5a7a');c.fillStyle='rgba(0,0,0,.5)';c.fillRect(W/2-100,46,200,8);c.fillStyle='#ff5a7a';c.fillRect(W/2-99,47,198*Math.max(0,b.hp/b.max),6);}
  if(bon){const B=bon;Retro.text(c,`${Math.max(0,Math.ceil(B.left))}`,W/2,44,3,'#ffe45e','center');
   if(B.k==='maths'){Retro.text(c,`${B.txt} = ?`,W/2,100,5,'#fff','center');Retro.text(c,`QUESTION ${Math.min(3,B.qs+1)} OF 3`,W/2,148,1,'#9fdcff','center');for(const b of B.bub){dot(c,b.x,b.y,30,'rgba(94,224,255,.25)');dot(c,b.x,b.y,27,'#2a4a9c');c.fillStyle='rgba(255,255,255,.35)';c.beginPath();c.ellipse(b.x-10,b.y-14,8,4,-.6,0,TAU);c.fill();Retro.text(c,String(b.v),b.x,b.y-7,2,'#fff','center');}}
   else if(B.k==='meteors')for(const r of B.items){c.save();c.translate(r.x,r.y);c.fillStyle='rgba(255,150,60,.35)';c.beginPath();c.moveTo(-r.r*.8,0);c.lineTo(-r.vx*.15,-r.r*3);c.lineTo(r.r*.8,0);c.fill();c.rotate(r.a);dot(c,0,0,r.r,'#a88672');dot(c,-r.r*.3,-r.r*.25,r.r*.26,'#7a5c50');dot(c,r.r*.35,r.r*.2,r.r*.2,'#7a5c50');c.restore();}
   else for(const u of B.items)saucer(c,u.x,u.y,1,u.c,t);
   if(B.msgT>0)Retro.text(c,B.msg,W/2,H/2+70,3,'#ffe45e','center');if(B.flash){c.fillStyle='rgba(255,60,60,.25)';c.fillRect(0,0,W,H);}}
  for(const o of crates){c.save();c.translate(o.x,o.y);c.rotate(Math.sin(t*3+o.x)*.25);const P=POWERS[o.k];c.fillStyle=P.col;c.globalAlpha=.25;c.beginPath();c.arc(0,0,19,0,TAU);c.fill();c.globalAlpha=1;c.fillRect(-11,-11,22,22);c.fillStyle='#142038';c.fillRect(-9,-9,18,18);Retro.text(c,o.k[0],0,-7,2,P.col,'center');c.restore();}
  for(const s of shots){c.fillStyle='rgba(120,235,255,.35)';c.fillRect(s.x-4,s.y-10,8,20);c.fillStyle='#fff';c.fillRect(s.x-1.6,s.y-9,3.2,16);}
  for(const b of bombs){dot(c,b.x,b.y,7.5,'rgba(255,110,90,.35)');dot(c,b.x,b.y,4.4,'#ff7a5c');dot(c,b.x-1,b.y-1,2,'#fff');}
  if(!G.over&&!(p.inv>0&&Math.floor(p.inv*10)%2)){rover(c,p.x,PY,1,p.kick,p.twin>0);if(p.shield>0&&(p.shield>2||Math.floor(t*8)%2)){c.strokeStyle='#8dffb0';c.lineWidth=2.5;c.beginPath();c.arc(p.x,PY-1,29,0,TAU);c.stroke();}}
  fx.render(c);for(const o of pops){c.globalAlpha=Math.min(1,o.t*2);Retro.text(c,o.txt,o.x,o.y-(.9-o.t)*26,2,o.col,'center');}c.globalAlpha=1;c.restore();
  Retro.text(c,String(G.score),12,10,2,'#fff');Retro.text(c,`BEST ${fmtN(Math.max(G.score,env.hi()))}`,W-12,14,1,'#9fdcff','right');
  for(let i=0;i<Math.min(5,Math.max(0,G.lives-1));i++)rover(c,24+i*32,H-15,.6,0,false);
  let y=0;for(const k of ['twin','rapid','shield'])if(p[k]>0){Retro.text(c,POWERS[k].name,W-62,H-26+y,1,'#142038','right');c.fillStyle='#142038';c.fillRect(W-56,H-26+y,46,6);c.fillStyle=POWERS[k].col;c.fillRect(W-55,H-25+y,44*Math.min(1,p[k]/(k==='shield'?14:9)),4);y+=9;}
  drawBanner(c,W,H,banner);};
 const legend=Object.entries(BUGS).map(([k,B])=>({name:B.name,pts:String(B.pts),color:B.col,draw:(c,x,y,tt)=>bug(c,k,x,y,tt,false,false)}));
 legend.push({name:'CRATE',pts:'POWER-UP',color:'#5ee0ff',draw:(c,x,y,tt)=>{c.fillStyle='#5ee0ff';c.fillRect(x-11,y-11,22,22);c.fillStyle='#142038';c.fillRect(x-9,y-9,18,18);Retro.text(c,'TRS'[Math.floor(tt)%3],x,y-7,2,'#5ee0ff','center');}});
 return Retro.intro(G,{title:'INVADERS',color:'#5ee0ff',sub:'DEFEND THE MOON BASE',tableTitle:'KNOW YOUR BUGS',bg:'#0b1030',stars:true,legend,hi:env.hi,hint:'ARROWS MOVE - HOLD SPACE TO FIRE - BONUS GAME AFTER EVERY WAVE',onStart:()=>env.beep(330,.3,'square',.05,2)});}
GAMES.invaders=makeInvaders;
