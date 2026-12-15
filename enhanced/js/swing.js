'use strict';
// =====================================================================================================
// 12. VINE SWING (Run 6, 15 Dec 2026): the first game the AI made up for the arcade.
// A monkey swings from hook to hook across the jungle treetops. Hold the button (or a finger on the
// game) to throw a vine at the hook shown with the dotted line; let go to fly. ◀ ▶ pump the swing.
// Fall in the river and you start again from your last hook. Everything is drawn in code.
// =====================================================================================================
function makeSwing(env){
 // upright screens (phones, the folded Fold) get a taller, narrower view so the game fills more of the screen
 const tall=typeof innerWidth==='number'&&innerHeight>innerWidth*1.15,W=tall?480:720,H=tall?640:480;
 const CEIL=40,RIVER=H-44,HY=Math.min(300,RIVER-231),M=40,RANGE=270,GRAV=980,PUMP=430,STEER=140;
 const G={W,H,score:0,lives:3,level:1,levelName:'Zone',over:false},FX=Retro.fx();
 const rnd=(a,b)=>a+Math.random()*(b-a),TAU=Math.PI*2;
 const saved=(env.store&&env.store.get())||{},flagM=saved.bestM|0;let bestM=flagM;
 // four times of day, one per zone, in turn. Colours blend when the zone changes.
 const PAL=[
  {sky0:'#6cc6ff',sky1:'#e6f8ff',far:'#94c7b0',mid:'#4f9a62',leaf:'#3f8a52',canopy:'#2e7a3c',canopy2:'#45a050',river0:'#2aa0d8',river1:'#15628f',sun:'#fff6c4'},
  {sky0:'#3fa5ff',sky1:'#c4ecff',far:'#7db697',mid:'#3c8a4d',leaf:'#2f7d40',canopy:'#21692f',canopy2:'#3a9447',river0:'#1f8cc6',river1:'#0f5580',sun:'#fffbe0'},
  {sky0:'#ff6f61',sky1:'#ffd37a',far:'#b0707a',mid:'#62486a',leaf:'#54405c',canopy:'#33452c',canopy2:'#4e6236',river0:'#8a64b8',river1:'#3a2a6a',sun:'#ffb347'},
  {sky0:'#0a1034',sky1:'#2a3d80',far:'#25335f',mid:'#1a2a4c',leaf:'#162441',canopy:'#0f2a1e',canopy2:'#1c3f2b',river0:'#173a6a',river1:'#0a1a36',sun:'#f4f1d0'}];
 const ZN=['MORNING CANOPY','SUNNY TREETOPS','SUNSET JUNGLE','FIREFLY NIGHT'];
 const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
 const mix=(a,b,f)=>{if(f>=1)return b;const A=hex(a),B=hex(b);return'#'+A.map((v,i)=>Math.round(v+(B[i]-v)*f).toString(16).padStart(2,'0')).join('');};
 const hash=i=>{const s=Math.sin(i*127.1+311.7)*43758.5453;return s-Math.floor(s);};
 let t=0,camX=0,hooks=[],fruit=[],birds=[],pops=[],anchor=null,L=0,Lgo=0,sticky=true,needRel=true,grace=0,lastHook=null,airT=0,
  chain=0,metres=0,startX=0,grabs=0,birdT=7,dead=0,hurtT=0,palA=0,palB=0,palF=1,toast=null,banner=null,touches=new Set(),flips=0,spin=0,wind=0,wAng=null,loops=0,wheeT=0;
 const mon={x:0,y:0,vx:0,vy:0,face:1};
 const pal=()=>{const a=PAL[palA],b=PAL[palB],o={};for(const k in a)o[k]=mix(a[k],b[k],palF);return o;};
 let P=pal();

 // ---------- the course: hooks hang from the canopy, fruit hangs where you'll swing ----------
 function addHook(){const z=G.level,prev=hooks[hooks.length-1],n=hooks.length;
  const x=prev?prev.x+rnd(150,200)+Math.min(64,(z-1)*16):300,y=prev?Math.max(78,Math.min(HY,prev.y+rnd(-55,55))):112;
  let kind='n';if(prev&&n>4){const r=Math.random();
   if(z>=3&&prev.kind!=='c'&&r<Math.min(.32,.1*(z-2)))kind='c';else if(z>=2&&r<Math.min(.55,.2*(z-1)))kind='m';}
  const h={x,y,by:y,kind,ph:rnd(0,TAU),crack:0,gone:false,fall:0,bend:rnd(-18,18)};hooks.push(h);
  if(prev&&n>0){const mx=(prev.x+x)/2,low=Math.min(RIVER-70,Math.max(prev.y,y)+rnd(80,150)),r=Math.random();
   if(r<.45)for(let k=-1;k<=1;k++)fruit.push({x:mx+k*30,y:low-(1-Math.abs(k))*12,k:'b',bob:rnd(0,TAU)});
   else if(r<.7)fruit.push({x:mx,y:low,k:'r',bob:rnd(0,TAU)});
   else if(r<.78&&z>=2)fruit.push({x:mx,y:Math.max(CEIL+40,Math.min(prev.y,y)-rnd(10,40)),k:'s',bob:rnd(0,TAU)});
   else if(r<.9)fruit.push({x:mx,y:low,k:'b',bob:rnd(0,TAU)});}}
 const FRUIT={b:[100,'#ffe45e'],r:[250,'#c86bff'],s:[1000,'#ffd700']};

 function hangFrom(h,ang=-.95){anchor=h;L=Lgo=Math.min(125,RIVER-60-h.y);mon.x=h.x+Math.sin(ang)*L;mon.y=h.y+Math.cos(ang)*L;mon.vx=mon.vy=0;
  sticky=true;needRel=true;grace=.35;airT=0;spin=0;lastHook=h;}
 function reset(){hooks=[];fruit=[];birds=[];for(let i=0;i<8;i++)addHook();hangFrom(hooks[0]);startX=mon.x;camX=mon.x-W*.33;}
 reset();

 function target(){let best=null,bs=1e9;for(const h of hooks){if(h.gone)continue;const dx=h.x-mon.x,dy=h.y-mon.y,d=Math.hypot(dx,dy);
   if(d>RANGE||dy>-12||dx<-70)continue;const s=d-dx*.4;if(s<bs){bs=s;best=h;}}return best;}
 function say(x,y,txt,c='#fff',big=false){pops.push({x,y,txt,c,t:1.1,big});}
 function grab(h){const d=Math.hypot(mon.x-h.x,mon.y-h.y);anchor=h;L=Math.max(50,d);Lgo=Math.max(60,Math.min(d,190,RIVER-58-h.y));lastHook=h;grabs++;
  env.beep(520,.09,'triangle',.05,1.6);FX.burst(h.x,h.y,['#7bd36a','#c9f08a'],6,70,.4,3);
  if(airT>1.1){const b=Math.round(airT*4)*50;G.score+=b;say(mon.x,mon.y-36,`BIG AIR +${b}`,'#3fe0ff',true);env.beep(990,.12,'square',.03,1.5);}
  if(flips>0){const b=flips*500;G.score+=b;say(mon.x,mon.y-56,flips>1?`${flips} FLIPS +${b}`:`FLIP +${b}`,'#ff8adf',true);env.beep(1320,.15,'square',.03,1.3);}
  airT=0;flips=0;spin=0;wind=0;wAng=null;loops=0;}
 function letGo(jump){anchor=null;sticky=false;
  if(jump){env.noise(.18,.03,3200);const s=Math.hypot(mon.vx,mon.vy);if(s>640&&mon.vx>0&&mon.vy<0&&t>wheeT){wheeT=t+3;say(mon.x,mon.y-30,'WHEE!','#ffe45e');}}}
 function splash(){dead=1.5;G.lives--;chain=0;anchor=null;FX.burst(mon.x,RIVER,['#bfe9ff','#fff','#3fa5ff'],34,260,1,4);FX.shake(8);env.noise(.7,.08,700);env.beep(300,.4,'triangle',.05,.4);
  if(bestM<metres){bestM=metres;if(env.store)env.store.set({bestM});}
  banner=G.lives>0?{t:0,text:'SPLASH!',color:'#3fe0ff',sub:G.lives>1?`${G.lives} LIVES LEFT`:'LAST LIFE!'}:{t:0,text:'GAME OVER',color:'#ff2d55',sub:`${metres} METRES`};if(G.lives<=0)dead=2.4;}
 function respawn(){banner=null;let h=lastHook&&!lastHook.gone&&lastHook.kind!=='c'&&lastHook.x>camX+60?lastHook:null;
  if(!h)h=hooks.find(k=>!k.gone&&k.kind!=='c'&&k.x>camX+140)||hooks.find(k=>!k.gone);if(h.kind==='m'){h.kind='n';h.y=h.by;}
  hangFrom(h);hurtT=1.2;}

 G.onPointer=(type,x,y,id)=>{if(type==='down'){if(G.intro){G.tap();return;}touches.add(id);}else if(type==='up')touches.delete(id);};
 G.update=(dt,inp)=>{t+=dt;FX.update(dt);
  for(const p of pops){p.t-=dt;p.y-=26*dt;}pops=pops.filter(p=>p.t>0);
  if(toast){toast.t-=dt;if(toast.t<=0)toast=null;}if(palF<1){palF=Math.min(1,palF+dt*.5);}P=pal();
  for(const h of hooks){if(h.kind==='m'&&!h.gone)h.y=h.by+Math.sin(t*1.5+h.ph)*36;
   if(h.kind==='c'&&anchor===h&&!h.gone){h.crack+=dt;if(h.crack>1.25){h.gone=true;anchor=null;sticky=false;env.noise(.25,.06,1800);env.beep(180,.15,'square',.04,.6);FX.burst(h.x,h.y,['#9b6a3c','#c9935a'],12,120,.6,3);say(h.x,h.y+20,'SNAP!','#ff8a1c');}}
   if(h.gone)h.fall+=dt;}
  for(const b of birds){b.x+=b.vx*dt;b.y+=(b.hit?-220:Math.sin(t*2.4+b.ph)*40)*dt;}birds=birds.filter(b=>b.x>camX-80&&b.y>-60);
  const cT=mon.x-W*.33;camX+=(cT-camX)*Math.min(1,dt*4);
  while(hooks[hooks.length-1].x<camX+W+320)addHook();
  hooks=hooks.filter(h=>h.x>camX-420||h===anchor);fruit=fruit.filter(f=>f.x>camX-100&&!f.got);
  if(banner)banner.t+=dt;
  if(dead>0){dead-=dt;if(dead<=0){if(G.lives<=0){G.over=true;return;}respawn();}return;}
  hurtT=Math.max(0,hurtT-dt);grace-=dt;
  // ---- the one button ----
  const hold=!!(inp.f||inp.u)||touches.size>0;if(!hold)needRel=false;
  if(sticky){if(hold&&!needRel&&grace<=0)sticky=false;}
  else if(anchor){if(!hold)letGo(true);}
  else if(hold&&!needRel){const h=target();if(h)grab(h);}
  // ---- swinging and flying ----
  const pump=(inp.r?1:0)-(inp.l?1:0),n=4,h=dt/n;
  for(let k=0;k<n;k++){mon.vy+=GRAV*h;
   if(anchor){const dx=mon.x-anchor.x,dy=mon.y-anchor.y,d=Math.hypot(dx,dy)||1;let tx=dy/d,ty=-dx/d;if(tx<0){tx=-tx;ty=-ty;}
    if(pump){mon.vx+=tx*pump*PUMP*h;mon.vy+=ty*pump*PUMP*h;}}
   else mon.vx+=pump*STEER*h;
   mon.x+=mon.vx*h;mon.y+=mon.vy*h;
   if(anchor){if(L>Lgo)L=Math.max(Lgo,L-420*h);const dx=mon.x-anchor.x,dy=mon.y-anchor.y,d=Math.hypot(dx,dy)||1;
    if(d>L){const nx=dx/d,ny=dy/d;mon.x=anchor.x+nx*L;mon.y=anchor.y+ny*L;const vr=mon.vx*nx+mon.vy*ny;if(vr>0){mon.vx-=vr*nx;mon.vy-=vr*ny;}}}
   if(mon.y<CEIL+14){mon.y=CEIL+14;if(mon.vy<0)mon.vy*=-.25;}}
  // swinging right round the hook is a loop-the-loop
  if(anchor){const a=Math.atan2(mon.y-anchor.y,mon.x-anchor.x);if(wAng!==null){let d=a-wAng;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;wind+=d;
    if(Math.abs(wind)>=TAU){wind-=Math.sign(wind)*TAU;loops++;if(loops<=3){const b=300*loops;G.score+=b;say(anchor.x,anchor.y-22,loops>1?`LOOP X${loops} +${b}`:`LOOP +${b}`,'#3cff6a',true);env.beep(880,.1,'square',.035,1.6);FX.burst(anchor.x,anchor.y,Retro.CYCLE,14,120,.5,3);}}}wAng=a;}
  const sp=Math.hypot(mon.vx,mon.vy);if(sp>950){mon.vx*=950/sp;mon.vy*=950/sp;}
  if(Math.abs(mon.vx)>30)mon.face=mon.vx>0?1:-1;
  if(!anchor){airT+=dt;mon.vx*=Math.pow(.97,dt);
   // a long, fast flight turns into a somersault (and a bonus when you catch the next hook)
   if(airT>.35&&sp>430){spin+=dt*11*mon.face;if(Math.abs(spin)>=TAU*(flips+1)){flips++;env.beep(760+flips*120,.06,'triangle',.03,1.4);}}
   else spin+=(Math.round(spin/TAU)*TAU-spin)*Math.min(1,dt*10);}
  // ---- distance, zones, fruit, parrots ----
  const m=Math.max(0,Math.floor((mon.x-startX)/M));if(m>metres){G.score+=(m-metres)*10;metres=m;
   if(metres>flagM&&flagM>0&&!G._passed){G._passed=true;say(mon.x,mon.y-40,'NEW BEST!','#3cff6a',true);env.beep(1046,.2,'square',.04,1.5);}}
  const z=1+Math.floor(metres/200);if(z>G.level){G.level=z;palA=palB;palB=(z-1)%PAL.length;palF=0;toast={t:3,text:`ZONE ${z}`,sub:ZN[(z-1)%ZN.length]};
   [523,659,784,1046].forEach((f,i)=>setTimeout(()=>env.beep(f,.12,'square',.035),i*90));
   if(z%2===1&&G.lives<5){G.lives++;toast.sub+=' - EXTRA LIFE!';}}
  for(const f of fruit){if(f.got)continue;const fy=f.y+Math.sin(t*2+f.bob)*4;if(Math.hypot(f.x-mon.x,fy-mon.y)<26){f.got=true;chain++;const mult=1+Math.min(4,Math.floor(chain/8)),pts=FRUIT[f.k][0]*mult;G.score+=pts;
    say(f.x,fy-12,mult>1?`${pts} X${mult}`:String(pts),FRUIT[f.k][1]);FX.burst(f.x,fy,[FRUIT[f.k][1],'#fff'],f.k==='s'?24:10,f.k==='s'?200:110,.5,3);
    env.beep(f.k==='s'?1320:f.k==='r'?990:740+Math.min(8,chain%8)*40,.07,'square',.035,1.3);if(chain%8===0&&mult<5)say(mon.x,mon.y-50,`FRUIT X${mult+1}!`,'#ff8adf',true);}}
  birdT-=dt;if(G.level>=2&&birdT<=0){birdT=rnd(4.5,8)-Math.min(2.5,(G.level-2)*.5);birds.push({x:camX+W+60,y:rnd(130,RIVER-90),vx:-(120+18*G.level),ph:rnd(0,TAU),hit:false});}
  for(const b of birds){if(b.hit||hurtT>0)continue;if(Math.hypot(b.x-mon.x,b.y-mon.y)<28){b.hit=true;hurtT=1.2;chain=0;anchor=null;sticky=false;needRel=true;
    mon.vx=-140;mon.vy=Math.max(mon.vy,160);FX.burst(b.x,b.y,['#ff2d55','#ffe45e','#3fa5ff'],14,140,.6,3);env.beep(240,.2,'square',.04,.5);say(mon.x,mon.y-30,'BUMP!','#ff2d55');}}
  if(mon.y>RIVER+8)splash();};

 // ---------- drawing ----------
 function banana(c,x,y,s=1){c.save();c.translate(x,y);c.scale(s,s);c.rotate(-.4);c.fillStyle='#ffe45e';c.beginPath();c.arc(0,-8,12,.35,Math.PI-.35);c.arc(0,-14,13,Math.PI-.5,.5,true);c.fill();
  c.strokeStyle='#c99a1e';c.lineWidth=1.5;c.stroke();c.fillStyle='#6b4a1a';c.fillRect(-11,-4,3,3);c.restore();}
 function berries(c,x,y,s=1){c.save();c.translate(x,y);c.scale(s,s);for(const [dx,dy] of [[-5,2],[5,2],[0,-6],[0,8]]){c.fillStyle='#8f3bd6';c.beginPath();c.arc(dx,dy,6,0,TAU);c.fill();c.fillStyle='#d9a6ff';c.beginPath();c.arc(dx-2,dy-2,2,0,TAU);c.fill();}
  c.fillStyle='#3cbf4a';c.beginPath();c.ellipse(4,-13,6,3,-.5,0,TAU);c.fill();c.restore();}
 function star(c,x,y,s=1,tt=0){c.save();c.translate(x,y);c.scale(s,s);c.rotate(Math.sin(tt*2)*.2);c.fillStyle='rgba(255,230,120,.25)';c.beginPath();c.arc(0,0,17,0,TAU);c.fill();
  c.fillStyle='#ffd700';c.strokeStyle='#b8860b';c.lineWidth=1.5;c.beginPath();for(let i=0;i<10;i++){const r=i%2?5:12,a=i*Math.PI/5-Math.PI/2;c.lineTo(Math.cos(a)*r,Math.sin(a)*r);}c.closePath();c.fill();c.stroke();c.restore();}
 function hookIcon(c,x,y,kind,cr=0){const wob=kind==='c'&&cr>0?Math.sin(t*50)*cr*2:0;c.save();c.translate(x+wob,y);
  c.strokeStyle=kind==='c'?'#ff8a1c':kind==='m'?'#7ff0ff':'#ffd75e';c.lineWidth=3.5;c.beginPath();c.arc(0,0,7,0,TAU);c.stroke();
  c.fillStyle='rgba(255,255,255,.55)';c.beginPath();c.arc(-2,-3,2,0,TAU);c.fill();c.restore();}
 function branch(c,h,x,y){const top=CEIL-6,kind=h.kind,cx=x+h.bend;c.lineCap='round';
  if(kind==='m'){c.strokeStyle='#3b7a2a';c.lineWidth=2.5;c.setLineDash([5,4]);c.beginPath();c.moveTo(x,top);c.lineTo(x,y-7);c.stroke();c.setLineDash([]);
   c.fillStyle='#4caf50';for(let yy=top+16;yy<y-10;yy+=22){c.beginPath();c.ellipse(x+(yy%44?5:-5),yy,5,2.5,yy%44?.6:-.6,0,TAU);c.fill();}return;}
  c.strokeStyle=kind==='c'?'#a0703f':'#6b4423';c.lineWidth=6;c.beginPath();c.moveTo(cx-6,top);c.quadraticCurveTo(cx,(top+y)/2,x,y-7);c.stroke();
  c.strokeStyle=kind==='c'?'#c99a63':'#8a5a2b';c.lineWidth=2;c.beginPath();c.moveTo(cx-7,top);c.quadraticCurveTo(cx-1,(top+y)/2,x-1,y-7);c.stroke();
  if(kind==='c'){c.strokeStyle='#2a1a0a';c.lineWidth=1.5;c.beginPath();c.moveTo(x-3,y-18);c.lineTo(x+2,y-14);c.lineTo(x-2,y-11);c.stroke();}
  else{c.fillStyle='#4caf50';c.beginPath();c.ellipse(x+8,y-18,7,3.5,.5,0,TAU);c.fill();}}
 function parrot(c,x,y,f=-1,tt=0){c.save();c.translate(x,y);c.scale(-f,1);const fl=Math.sin(tt*14);
  c.fillStyle='#3fa5ff';c.beginPath();c.moveTo(-10,2);c.lineTo(-24,8);c.lineTo(-22,2);c.closePath();c.fill();
  c.fillStyle='#ff2d55';c.beginPath();c.ellipse(0,0,12,8,0,0,TAU);c.fill();c.beginPath();c.arc(10,-5,7,0,TAU);c.fill();
  c.fillStyle='#ffe45e';c.beginPath();c.moveTo(-2,-2);c.lineTo(6,-4-fl*14);c.lineTo(-8,-4-fl*12);c.closePath();c.fill();
  c.fillStyle='#fff';c.beginPath();c.arc(12,-6,2.6,0,TAU);c.fill();c.fillStyle='#000';c.beginPath();c.arc(12.6,-6,1.3,0,TAU);c.fill();
  c.fillStyle='#ffe0a0';c.beginPath();c.moveTo(16,-6);c.quadraticCurveTo(22,-4,17,1);c.lineTo(15,-2);c.closePath();c.fill();c.restore();}
 function monkey(c,x,y,rot,face,hang,tt=0){c.save();c.translate(x,y);c.rotate(rot);c.scale(face,1);
  const fur='#8a5a2b',dark='#5e3a18',cream='#f2d3a1';c.lineCap='round';
  c.strokeStyle=dark;c.lineWidth=3.5;c.beginPath();c.moveTo(-7,10);c.quadraticCurveTo(-22,14,-20,0);c.quadraticCurveTo(-18,-8,-12,-4+Math.sin(tt*4)*2);c.stroke();
  c.strokeStyle=fur;c.lineWidth=4.5;c.beginPath();
  if(hang){c.moveTo(-5,-4);c.lineTo(-1,-23);c.moveTo(5,-4);c.lineTo(1,-23);}else{const w=Math.sin(tt*9)*3;c.moveTo(-6,-2);c.lineTo(-15,-12+w);c.moveTo(6,-2);c.lineTo(16,-9-w);}
  c.moveTo(-4,12);c.lineTo(-7,21);c.moveTo(4,12);c.lineTo(8,20);c.stroke();
  c.fillStyle=fur;c.beginPath();c.ellipse(0,5,10,11,0,0,TAU);c.fill();c.fillStyle=cream;c.beginPath();c.ellipse(1,7,6,7,0,0,TAU);c.fill();
  const hy=hang?-9:-11;c.fillStyle=fur;for(const ex of [-9,9]){c.beginPath();c.arc(ex,hy-2,4.5,0,TAU);c.fill();}c.fillStyle='#e8b98a';for(const ex of [-9,9]){c.beginPath();c.arc(ex,hy-2,2.3,0,TAU);c.fill();}
  c.fillStyle=fur;c.beginPath();c.arc(0,hy,10,0,TAU);c.fill();c.fillStyle=cream;c.beginPath();c.ellipse(2.5,hy+2,7,6,0,0,TAU);c.fill();
  c.fillStyle='#1a1a1a';c.beginPath();c.arc(-.5,hy-1.5,1.7,0,TAU);c.arc(5,hy-1.5,1.7,0,TAU);c.fill();
  c.strokeStyle='#5e3a18';c.lineWidth=1.3;c.beginPath();c.arc(2.5,hy+2.5,3,.2,Math.PI-.2);c.stroke();c.restore();}

 function sky(c){const g=c.createLinearGradient(0,0,0,RIVER);g.addColorStop(0,P.sky0);g.addColorStop(1,P.sky1);c.fillStyle=g;c.fillRect(0,0,W,H);
  const night=palB===3?palF:palA===3?1-palF:0,dusk=palB===2?palF:palA===2?1-palF:0;
  if(night>0){c.globalAlpha=night;for(let i=0;i<60;i++){const sx=((i*137.5-camX*.05)%W+W)%W,sy=(i*71.3)%(RIVER-160)+30;c.fillStyle=(i+Math.floor(t*2))%11?'rgba(255,255,255,.7)':'#fff';c.fillRect(sx,sy,i%5?1.5:2.5,i%5?1.5:2.5);}c.globalAlpha=1;}
  const sx=W*.78-((camX*.03)%60),sy=dusk>0?150+dusk*80:90;c.fillStyle=P.sun;c.globalAlpha=.25;c.beginPath();c.arc(sx,sy,44,0,TAU);c.fill();c.globalAlpha=1;c.beginPath();c.arc(sx,sy,28,0,TAU);c.fill();
  if(night>.3){c.fillStyle=P.sky0;c.beginPath();c.arc(sx+12,sy-6,24,0,TAU);c.fill();}
  // far hills and jungle trees on two slower layers
  c.fillStyle=P.far;c.beginPath();c.moveTo(0,RIVER);for(let x=0;x<=W;x+=12){const wx=x+camX*.2;c.lineTo(x,RIVER-136+Math.sin(wx*.006)*34+Math.sin(wx*.017+1)*14);}c.lineTo(W,RIVER);c.fill();
  const off=camX*.5,i0=Math.floor(off/70)-1;for(let i=i0;i<i0+W/70+3;i++){const x=i*70-off,r=hash(i),th=120+r*90,base=RIVER+4;
   c.fillStyle=P.mid;c.fillRect(x-4,base-th,8+r*4,th);c.fillStyle=P.leaf;c.beginPath();c.arc(x,base-th,26+r*14,0,TAU);c.arc(x-22,base-th+14,18+r*8,0,TAU);c.arc(x+22,base-th+12,20,0,TAU);c.fill();}
  if(night>0){c.save();c.globalCompositeOperation='lighter';for(let i=0;i<22;i++){const fx=((i*97+Math.sin(t*.7+i)*40-camX*.7)%W+W)%W,fy=190+Math.sin(t*.9+i*1.7)*70+(i*37)%120,a=(.5+.5*Math.sin(t*3+i))*night;
   c.fillStyle=`rgba(190,255,60,${a*.35})`;c.beginPath();c.arc(fx,fy,6,0,TAU);c.fill();c.fillStyle=`rgba(245,255,150,${a})`;c.beginPath();c.arc(fx,fy,2,0,TAU);c.fill();}c.restore();}}
 function river(c){const g=c.createLinearGradient(0,RIVER,0,H);g.addColorStop(0,P.river0);g.addColorStop(1,P.river1);c.fillStyle=g;c.fillRect(0,RIVER,W,H-RIVER);
  c.strokeStyle='rgba(255,255,255,.35)';c.lineWidth=2;for(let r=0;r<3;r++){const y=RIVER+8+r*12,o=(camX*(1+r*.15)+t*30*(r%2?1:-1))%80;c.beginPath();for(let x=-o;x<W;x+=80){c.moveTo(x,y);c.quadraticCurveTo(x+10,y-4,x+20,y);}c.stroke();}
  // lily pads and distance posts move with the world
  const o=camX,j0=Math.floor(o/230)-1;for(let j=j0;j<j0+W/230+3;j++){const x=j*230+hash(j)*120-o;c.fillStyle='#2e9a4a';c.beginPath();c.ellipse(x,RIVER+24+hash(j+5)*14,16,6,0,.3,TAU-.1);c.fill();
   if(hash(j+9)>.7){c.fillStyle='#ff8adf';c.beginPath();c.arc(x+4,RIVER+20+hash(j+5)*14,3,0,TAU);c.fill();}}
  const step=50*M,k0=Math.floor((camX-startX)/step);for(let k=Math.max(1,k0);k<=k0+3;k++){const x=startX+k*step-camX;if(x<-30||x>W+30)continue;
   c.fillStyle='#6b4423';c.fillRect(x-3,RIVER-30,6,44);c.fillStyle='#e8c88f';c.fillRect(x-18,RIVER-44,36,16);Retro.text(c,`${k*50}M`,x,RIVER-40,1,'#4a2c10','center');}
  if(flagM>0){const x=startX+flagM*M-camX;if(x>-40&&x<W+40){c.fillStyle='#ddd';c.fillRect(x-2,RIVER-90,4,100);c.fillStyle=G._passed?'#3cff6a':'#ff2d55';
   c.beginPath();c.moveTo(x+2,RIVER-90);c.lineTo(x+40+Math.sin(t*6)*3,RIVER-80);c.lineTo(x+2,RIVER-68);c.fill();Retro.text(c,'BEST',x+6,RIVER-83,1,'#fff');}}}
 function canopy(c){c.fillStyle=P.canopy;c.fillRect(0,0,W,CEIL-4);const off=camX,i0=Math.floor(off/34)-1;
  for(let i=i0;i<i0+W/34+3;i++){const x=i*34-off,r=hash(i*3+1);c.fillStyle=r>.5?P.canopy:P.canopy2;c.beginPath();c.arc(x,CEIL-8+r*6,16+r*8,0,TAU);c.fill();
   if(r>.8){c.strokeStyle=P.canopy2;c.lineWidth=2;c.beginPath();c.moveTo(x,CEIL);c.quadraticCurveTo(x+6,CEIL+20+r*20,x-2,CEIL+34+r*30);c.stroke();}}}

 G.render=c=>{const [ox,oy]=FX.offset();c.save();c.translate(ox,oy);sky(c);river(c);
  c.save();c.translate(-camX,0);
  for(const h of hooks){if(h.gone){if(h.fall<1.5){c.save();c.globalAlpha=Math.max(0,1-h.fall/1.5);c.translate(h.x,h.y+h.fall*h.fall*300);c.rotate(h.fall*3);hookIcon(c,0,0,'c');c.restore();}continue;}
   if(h.x<camX-40||h.x>camX+W+40)continue;branch(c,h,h.x,h.y);hookIcon(c,h.x,h.y,h.kind,h===anchor?h.crack:0);}
  const tg=!anchor&&dead<=0?target():null;
  if(tg){const a=.55+.35*Math.sin(t*10);c.strokeStyle=`rgba(255,255,255,${a})`;c.lineWidth=2;c.setLineDash([4,6]);c.beginPath();c.moveTo(mon.x,mon.y);c.lineTo(tg.x,tg.y);c.stroke();c.setLineDash([]);
   c.strokeStyle=`rgba(255,240,120,${a})`;c.lineWidth=2.5;c.beginPath();c.arc(tg.x,tg.y,13+Math.sin(t*10)*2,0,TAU);c.stroke();}
  for(const f of fruit){if(f.got||f.x<camX-30||f.x>camX+W+30)continue;const y=f.y+Math.sin(t*2+f.bob)*4;if(f.k==='b')banana(c,f.x,y);else if(f.k==='r')berries(c,f.x,y);else star(c,f.x,y,1,t);}
  if(dead<=0||mon.y<RIVER){const hang=!!anchor;let rot=0;
   if(anchor){const dx=anchor.x-mon.x,dy=anchor.y-mon.y,d=Math.hypot(dx,dy)||1;rot=Math.atan2(dx/d,-dy/d);
    const hx=mon.x+dx/d*20,hy=mon.y+dy/d*20,ax=anchor.x+(anchor.kind==='c'&&anchor.crack>0?Math.sin(t*50)*anchor.crack*2:0);c.strokeStyle='#3c8a2f';c.lineWidth=3;c.beginPath();c.moveTo(ax,anchor.y+6);c.lineTo(hx,hy);c.stroke();
    c.fillStyle='#5cc04a';const n=Math.floor(d/26);for(let i=1;i<n;i++){const f=i/n,lx=anchor.x+(hx-anchor.x)*f,ly=anchor.y+(hy-anchor.y)*f;c.beginPath();c.ellipse(lx+(i%2?4:-4),ly,4,2,i%2?.7:-.7,0,TAU);c.fill();}}
   else rot=spin+Math.max(-.5,Math.min(.5,mon.vy/900))*mon.face;
   if(hurtT>0&&Math.floor(t*14)%2)c.globalAlpha=.45;monkey(c,mon.x,mon.y,rot,mon.face,hang,t);c.globalAlpha=1;}
  for(const b of birds)parrot(c,b.x,b.y,-1,t+b.ph);
  FX.render(c);
  for(const p of pops){c.globalAlpha=Math.min(1,p.t*2);Retro.text(c,p.txt,p.x+1,p.y+1,2,'rgba(0,0,0,.45)','center');Retro.text(c,p.txt,p.x,p.y,2,p.c,'center');}c.globalAlpha=1;
  c.restore();canopy(c);c.restore();
  // ---- on-screen text ----
  Retro.text(c,`${metres}M`,12,8,3,'#fff');Retro.text(c,String(Math.round(G.score)).padStart(7,'0'),W-12,8,2,'#ffe45e','right');
  Retro.text(c,`BEST ${Math.max(bestM,metres)}M`,W-12,26,1,'#e6f8ff','right');
  const mult=1+Math.min(4,Math.floor(chain/8));if(mult>1)Retro.text(c,`FRUIT X${mult}`,W/2,10,2,'#ff8adf','center');
  for(let i=0;i<Math.max(0,G.lives);i++){c.fillStyle='#ff2d55';c.beginPath();const x=110+i*16,y=16;c.arc(x-3,y,4,Math.PI,0);c.arc(x+3,y,4,Math.PI,0);c.lineTo(x,y+8);c.fill();}
  if(sticky&&dead<=0){const a=Math.floor(t*2.2)%2===0;c.fillStyle='rgba(0,0,0,.45)';c.fillRect(W/2-190,H-92,380,40);
   Retro.text(c,'PRESS AND LET GO TO FLY!',W/2,H-86,2,a?'#ffe45e':'#fff','center');Retro.text(c,'HOLD AGAIN TO GRAB THE NEXT HOOK',W/2,H-66,1,'#e6f8ff','center');}
  else if(grabs<3&&!anchor&&tg&&dead<=0){c.fillStyle='rgba(0,0,0,.45)';c.fillRect(W/2-100,H-88,200,28);Retro.text(c,'HOLD TO GRAB!',W/2,H-81,2,'#ffe45e','center');}
  if(toast){c.globalAlpha=Math.min(1,toast.t);c.fillStyle='rgba(0,0,0,.45)';c.fillRect(W/2-170,62,340,52);Retro.text(c,toast.text,W/2,68,3,'#ffe45e','center');Retro.text(c,toast.sub,W/2,96,1,'#fff','center');c.globalAlpha=1;}
  if(banner)Retro.banner(c,W,H,banner);};
 G._zone=z=>{metres=(z-1)*200;G.level=z;palA=palB=(z-1)%PAL.length;palF=1;};
 G._peek=()=>({mon,anchor,L,sticky,hooks,fruit,birds,metres,target:target(),dead,camX});
 const legend=[{name:'BANANA',pts:'100',draw:(c,x,y)=>banana(c,x,y+4)},{name:'BERRIES',pts:'250',draw:(c,x,y)=>berries(c,x,y)},{name:'GOLD STAR',pts:'1,000',draw:(c,x,y,tt)=>star(c,x,y,1,tt)},
  {name:'WOBBLY HOOK',pts:'IT MOVES',draw:(c,x,y)=>hookIcon(c,x,y,'m')},{name:'OLD TWIG',pts:'IT SNAPS!',draw:(c,x,y)=>hookIcon(c,x,y,'c')},{name:'PARROT',pts:'DODGE IT',draw:(c,x,y,tt)=>parrot(c,x,y,-1,tt)}].map(e=>({...e,color:'#7bd36a'}));
 return Retro.intro(G,{title:'VINE SWING',color:'#ffe45e',bg:'#0c3a24',sub:'HOLD TO SWING - LET GO TO FLY',tableTitle:'JUNGLE GUIDE',legend,hi:env.hi,
  hint:'SPACE OR HOLD THE SCREEN TO GRAB - ARROWS PUMP THE SWING'});}
GAME_LIST.push({id:'swing',name:'Vine Swing',icon:'🐒',desc:'Swing through the jungle treetops: hold to grab a hook, let go to fly!'});
Object.assign(PADS,{swing:[['l','r'],['f']]});
Object.assign(GAMES,{swing:makeSwing});
