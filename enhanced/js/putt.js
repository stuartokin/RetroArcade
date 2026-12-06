'use strict';
// Run 6 (AI): Twilight Putt, the arcade's first game invented by the AI. Neon mini golf after dark:
// aim, choose your strength and putt round nine holes. After hole 9 the course starts again, mirrored,
// with faster moving parts. Lives here (not in games.js) so the older file doesn't keep growing.
//
// Controls: LEFT/RIGHT aim (UP/DOWN aim slowly), hold FIRE to swing the power meter, let go to putt.
// Touch or mouse: drag back from anywhere on the course (like a catapult) and let go.
function makePutt(env){
 let W=640,H=480;const TOP=44,BR=6,CUP=9,G={W,H,score:0,lives:3,level:1,levelName:'Hole',over:false},FX=Retro.fx();
 // ---------- the nine holes ----------
 // out: the course outline(s); blocks: solid walls inside; bump: [x,y,r]; sand, water: [x,y,w,h];
 // slope: [x,y,w,h,ax,ay] (the ball is pushed that way); move: sliding gates {r:[x,y,w,h],dx,dy,per,ph};
 // spin: spinning bars {x,y,len,spd}; warp: [[x,y],[x,y]] a wormhole pair; stars: bonus stars.
 const rect=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
 const HOLES=[
  {name:'FIRST PUTT',par:2,tee:[140,250],cup:[500,250],out:[rect(80,150,480,200)],stars:[[320,195]],
   blocks:[[[290,300],[350,300],[320,350]]]},
  {name:'DOG LEG',par:3,tee:[140,130],cup:[520,385],out:[[[60,80],[220,80],[220,320],[580,320],[580,440],[60,440]]],
   blocks:[[[60,380],[120,440],[60,440]],[[220,80],[220,120],[190,80]]],stars:[[140,300],[400,380]]},
  {name:'BUMPER ALLEY',par:2,tee:[110,240],cup:[530,240],out:[rect(60,100,520,280)],
   bump:[[250,185,18],[250,295,18],[380,240,22],[430,150,14],[430,330,14]],stars:[[320,140],[320,340]]},
  {name:'SAND DUNES',par:3,tee:[120,140],cup:[510,370],out:[rect(60,90,520,330)],
   blocks:[rect(220,90,20,240),rect(400,180,20,240)],sand:[[250,330,140,90],[430,100,90,60]],stars:[[310,140],[490,250]]},
  {name:'THE BRIDGE',par:3,tee:[120,250],cup:[515,160],out:[rect(60,90,520,320)],
   water:[[260,90,120,135],[260,275,120,135]],bump:[[470,300,16]],stars:[[320,250],[540,370]]},
  {name:'THE SPINNER',par:3,tee:[110,240],cup:[530,240],out:[rect(60,140,520,200)],
   spin:[{x:320,y:240,len:88,spd:1.5}],blocks:[[[60,140],[110,140],[60,190]],[[60,340],[110,340],[60,290]]],stars:[[320,160],[455,315]]},
  {name:'HILLTOP',par:2,tee:[320,395],cup:[320,130],out:[rect(60,80,520,350)],
   blocks:[rect(180,80,20,120),rect(440,80,20,120)],slope:[[200,200,240,60,0,240]],stars:[[110,120],[530,120]]},
  {name:'SLIDING GATES',par:3,tee:[110,250],cup:[530,250],out:[rect(60,100,520,300)],
   blocks:[rect(230,100,20,100),rect(230,300,20,100),rect(410,100,20,100),rect(410,300,20,100)],
   move:[{r:[226,200,28,50],dx:0,dy:50,per:2.4,ph:0},{r:[406,200,28,50],dx:0,dy:50,per:2.4,ph:Math.PI}],stars:[[330,140],[330,360]]},
  {name:'WORMHOLE',par:3,tee:[120,330],cup:[530,150],out:[rect(60,100,220,300),rect(360,100,220,300)],
   blocks:[rect(440,200,140,16)],warp:[[230,170],[410,330]],stars:[[150,150],[520,340]]}];
 const N=HOLES.length;
 // mirror a hole left to right (used on even rounds)
 function mirror(h){const mx=x=>640-x,mp=p=>[mx(p[0]),p[1]],mr=r=>[640-r[0]-r[2],r[1],r[2],r[3],...r.slice(4)];
  return{...h,tee:mp(h.tee),cup:mp(h.cup),out:h.out.map(P=>P.map(mp)),blocks:(h.blocks||[]).map(P=>P.map(mp)),bump:(h.bump||[]).map(b=>[mx(b[0]),b[1],b[2]]),
   sand:(h.sand||[]).map(mr),water:(h.water||[]).map(mr),slope:(h.slope||[]).map(s=>{const r=mr(s);r[4]=-s[4];return r;}),
   move:(h.move||[]).map(m=>({...m,r:mr(m.r),dx:-m.dx})),spin:(h.spin||[]).map(s=>({...s,x:mx(s.x),spd:-s.spd})),warp:(h.warp||[]).map(mp),stars:(h.stars||[]).map(mp)};}
 // turn a hole on its side for upright screens (a 480×640 course instead of 640×480)
 function upright(h){const tp=p=>[p[1]-20,p[0]+20],tr=r=>[r[1]-20,r[0]+20,r[3],r[2],...(r.length>4?[r[5],r[4]]:[])];
  return{...h,tee:tp(h.tee),cup:tp(h.cup),out:h.out.map(P=>P.map(tp)),blocks:h.blocks.map(P=>P.map(tp)),bump:h.bump.map(b=>[...tp(b),b[2]]),
   sand:h.sand.map(tr),water:h.water.map(tr),slope:h.slope.map(tr),move:h.move.map(m=>({...m,r:tr(m.r),dx:m.dy,dy:m.dx})),spin:h.spin.map(s=>{const[x,y]=tp([s.x,s.y]);return{...s,x,y,spd:-s.spd};}),warp:h.warp.map(tp),stars:h.stars.map(tp)};}
 const tallScreen=()=>{try{return innerHeight>innerWidth*1.15;}catch(e){return false;}};

 let hole,round=1,segs=[],ball,state='aim',aim=0,power=0,charging=false,pdir=1,fHeld=true,turnT=0,strokes=0,stars=[],bumpFlash=[],
  last=[0,0],rest=0,stateT=0,banner=null,t=0,drag=null,pops=[],warpLock=false,result=null,bg=null,holeIdx=0,sunk=0,moved=false;
 const spd=()=>1+.25*(round-1);
 function load(){holeIdx=(G.level-1)%N;round=Math.floor((G.level-1)/N)+1;const h=HOLES[holeIdx];hole=round%2===0?mirror(h):{...h};
  for(const k of ['blocks','bump','sand','water','slope','move','spin','warp','stars'])hole[k]=hole[k]||[];
  const tall=tallScreen();if(tall)hole=upright(hole);
  const nW=tall?480:640,nH=tall?640:480;if(nW!==W){W=G.W=nW;H=G.H=nH;try{setTimeout(()=>dispatchEvent(new Event('resize')),0);}catch(e){}}
  segs=[];const addPoly=P=>{for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];segs.push({ax:a[0],ay:a[1],bx:b[0],by:b[1],t:0});}};
  hole.out.forEach(addPoly);hole.blocks.forEach(addPoly);
  stars=hole.stars.map(s=>({x:s[0],y:s[1],got:false}));bumpFlash=hole.bump.map(()=>0);
  ball={x:hole.tee[0],y:hole.tee[1],vx:0,vy:0,s:1};last=[ball.x,ball.y];strokes=0;state='aim';stateT=0;charging=false;power=0;drag=null;warpLock=false;result=null;
  aimAtCup();bake();
  banner={t:2.2,text:`HOLE ${G.level}`,sub:`${hole.name} - PAR ${hole.par}${round>1?` - ROUND ${round}`:''}`,color:'#ffe45e'};}
 const limit=()=>hole.par+(round>1?3:4);
 function aimAtCup(){aim=Math.atan2(hole.cup[1]-ball.y,hole.cup[0]-ball.x);}

 // ---------- moving parts ----------
 function moverAt(m,tt){const k=(Math.sin(tt*2*Math.PI/m.per*spd()+m.ph)*.5+.5),c=Math.cos(tt*2*Math.PI/m.per*spd()+m.ph)*.5*2*Math.PI/m.per*spd();
  return{x:m.r[0]+m.dx*k,y:m.r[1]+m.dy*k,w:m.r[2],h:m.r[3],vx:m.dx*c,vy:m.dy*c};}
 function spinAt(s,tt){const a=tt*s.spd*spd();return{a,x1:s.x-Math.cos(a)*s.len,y1:s.y-Math.sin(a)*s.len,x2:s.x+Math.cos(a)*s.len,y2:s.y+Math.sin(a)*s.len,w:s.spd*spd()};}
 // ---------- geometry ----------
 function inPoly(x,y,P){let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const[xi,yi]=P[i],[xj,yj]=P[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c;}return c;}
 const inRect=(x,y,r)=>x>=r[0]&&x<=r[0]+r[2]&&y>=r[1]&&y<=r[1]+r[3];
 function closest(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,L=dx*dx+dy*dy||1;let u=((px-ax)*dx+(py-ay)*dy)/L;u=Math.max(0,Math.min(1,u));return[ax+dx*u,ay+dy*u];}
 let bounceT=0;
 function hitSeg(ax,ay,bx,by,th,vel,e){const[qx,qy]=closest(ball.x,ball.y,ax,ay,bx,by),dx=ball.x-qx,dy=ball.y-qy,d=Math.hypot(dx,dy),m=BR+th;
  if(d>=m||d<1e-6)return;const nx=dx/d,ny=dy/d;ball.x=qx+nx*m;ball.y=qy+ny*m;const[vx,vy]=vel?vel(qx,qy):[0,0];
  const rx=ball.vx-vx,ry=ball.vy-vy,vn=rx*nx+ry*ny;if(vn<0){ball.vx-=(1+e)*vn*nx;ball.vy-=(1+e)*vn*ny;
   if(-vn>60&&bounceT<=0){env.beep(520+Math.min(400,-vn),.03,'square',.025);bounceT=.06;}}}
 function collide(tt){for(const s of segs)hitSeg(s.ax,s.ay,s.bx,s.by,0,null,.72);
  for(const m of hole.move){const p=moverAt(m,tt),P=[[p.x,p.y],[p.x+p.w,p.y],[p.x+p.w,p.y+p.h],[p.x,p.y+p.h]];
   // squeezed inside a gate: push out of the nearest side
   if(inRect(ball.x,ball.y,[p.x,p.y,p.w,p.h])){const o=[ball.x-p.x,p.x+p.w-ball.x,ball.y-p.y,p.y+p.h-ball.y],i=o.indexOf(Math.min(...o));
    if(i===0)ball.x=p.x-BR;else if(i===1)ball.x=p.x+p.w+BR;else if(i===2)ball.y=p.y-BR;else ball.y=p.y+p.h+BR;}
   for(let i=0;i<4;i++){const a=P[i],b=P[(i+1)%4];hitSeg(a[0],a[1],b[0],b[1],0,()=>[p.vx,p.vy],.7);}}
  for(const s of hole.spin){const p=spinAt(s,tt);hitSeg(p.x1,p.y1,p.x2,p.y2,5,(qx,qy)=>[-p.w*(qy-s.y),p.w*(qx-s.x)],.6);}
  hole.bump.forEach((b,i)=>{const dx=ball.x-b[0],dy=ball.y-b[1],d=Math.hypot(dx,dy),m=b[2]+BR;if(d<m&&d>1e-6){const nx=dx/d,ny=dy/d;ball.x=b[0]+nx*m;ball.y=b[1]+ny*m;
   const vn=ball.vx*nx+ball.vy*ny;if(vn<0){ball.vx-=2*vn*nx;ball.vy-=2*vn*ny;const sp=Math.hypot(ball.vx,ball.vy),ns=Math.min(760,sp*1.15+40);ball.vx*=ns/sp;ball.vy*=ns/sp;
    bumpFlash[i]=.25;env.beep(880,.06,'square',.035,1.6);G.score+=10*round;}}});}
 const onCourse=(x,y)=>hole.out.some(P=>inPoly(x,y,P))&&!hole.blocks.some(P=>inPoly(x,y,P));

 // ---------- putting ----------
 function putt(p){p=Math.max(.04,Math.min(1,p));const v=30+690*p;ball.vx=Math.cos(aim)*v;ball.vy=Math.sin(aim)*v;strokes++;state='roll';rest=0;charging=false;power=0;drag=null;
  env.beep(180+p*160,.05,'triangle',.06);env.noise(.04,.05,3000);}
 function sink(){state='sink';stateT=0;sunk=0;const diff=strokes-hole.par;
  const T=strokes===1?['HOLE IN ONE!',5000,'#ff4fd8']:diff<=-2?['EAGLE!',3000,'#3fe0ff']:diff===-1?['BIRDIE!',2000,'#3cff6a']:diff===0?['PAR',1000,'#ffe45e']:diff===1?['BOGEY',400,'#ff8a1c']:diff===2?['DOUBLE BOGEY',200,'#ff8a1c']:['TRIPLE BOGEY',100,'#ff8a1c'];
  result={text:T[0],pts:T[1]*round,color:T[2],one:strokes===1};
  [523,659,784,1047].forEach((f,i)=>setTimeout(()=>env.beep(f,.09,'square',.04),i*85));}
 function finishHole(){G.score+=result.pts;pops.push({x:hole.cup[0],y:hole.cup[1]-20,txt:'+'+result.pts.toLocaleString('en-GB'),t:1.4,c:result.color});
  let sub=`${strokes} STROKE${strokes>1?'S':''} - +${result.pts}`;
  if(result.one&&G.lives<5){G.lives++;sub+=' - EXTRA HEART';}
  if(G.level%N===0){const b=5000*round;G.score+=b;sub=`COURSE CLEAR! BONUS +${b}`;}
  FX.burst(hole.cup[0],hole.cup[1],['#ffe45e','#ff4fd8','#3fe0ff','#fff'],result.one?60:30,240,1,3);
  banner={t:2.4,text:result.text,sub,color:result.color,next:true};state='done';}
 function fail(){state='done';G.lives--;env.beep(300,.25,'sawtooth',.04,.4);
  banner={t:2.4,text:'OUT OF STROKES',sub:G.lives>0?`${G.lives} HEART${G.lives>1?'S':''} LEFT - ON TO THE NEXT HOLE`:'GAME OVER',color:'#ff2d55',next:true,end:G.lives<=0};}

 // ---------- update ----------
 G.update=(dt,inp)=>{t+=dt;FX.update(dt);bounceT-=dt;pops.forEach(p=>{p.t-=dt;p.y-=22*dt;});pops=pops.filter(p=>p.t>0);bumpFlash=bumpFlash.map(f=>Math.max(0,f-dt));
  if(banner){banner.t-=dt;if(banner.t<=0){const b=banner;banner=null;if(b.end){G.over=true;return;}if(b.next){G.level++;load();return;}}}
  // stars
  for(const s of stars)if(!s.got&&Math.hypot(ball.x-s.x,ball.y-s.y)<BR+10&&state!=='done'){s.got=true;const p=250*round;G.score+=p;pops.push({x:s.x,y:s.y-12,txt:'+'+p,t:1,c:'#ffe45e'});FX.burst(s.x,s.y,['#ffe45e','#fff'],14,120,.6,2);env.beep(1320,.08,'triangle',.05,1.5);}
  if(state==='aim'){
   const holdBanner=banner&&banner.t>1.5;
   // aim: hold to turn faster; a tap turns a tiny bit
   const turn=(inp.r?1:0)-(inp.l?1:0),fine=(inp.d?1:0)-(inp.u?1:0);
   if(turn){turnT+=dt;aim+=turn*dt*Math.min(2.4,.5+turnT*1.6);}else turnT=0;
   if(fine)aim+=fine*dt*.3;
   if(turn||fine||charging||drag)moved=true;
   if(inp.f&&!fHeld&&!drag&&!holdBanner){charging=true;pdir=1;power=0;}
   if(charging){if(inp.f){power+=pdir*dt/1.05;if(power>=1){power=1;pdir=-1;}if(power<=0){power=0;pdir=1;}}else putt(power);}
   fHeld=!!inp.f;
   physics(dt,true);return;}
  fHeld=!!inp.f;
  if(state==='roll'){physics(dt,false);return;}
  if(state==='sink'){stateT+=dt;sunk=Math.min(1,stateT/.35);ball.x+=(hole.cup[0]-ball.x)*Math.min(1,dt*14);ball.y+=(hole.cup[1]-ball.y)*Math.min(1,dt*14);if(stateT>.45)finishHole();return;}
  if(state==='splash'){stateT+=dt;if(stateT>1){ball.x=last[0];ball.y=last[1];ball.vx=ball.vy=0;if(strokes>=limit()){fail();return;}state='aim';aimAtCup();}return;}
  if(state==='done'){physics(dt,true);}};
 function physics(dt,still){
  // while waiting, the ball only moves if something (a gate or the spinner) knocks it
  const sp0=Math.hypot(ball.vx,ball.vy),steps=Math.max(1,Math.min(40,Math.ceil(sp0*dt/2.5)+(hole.move.length||hole.spin.length?1:0))),h=dt/steps;
  for(let k=0;k<steps;k++){const tt=t-dt+h*(k+1);
   const sand=hole.sand.some(r=>inRect(ball.x,ball.y,r));let ax=0,ay=0;for(const s of hole.slope)if(inRect(ball.x,ball.y,s)){ax+=s[4];ay+=s[5];}
   if(!still||ax||ay){ball.vx+=ax*h;ball.vy+=ay*h;}
   // rolling friction: a steady drag plus a little that grows with speed (much more in sand)
   let sp=Math.hypot(ball.vx,ball.vy);if(sp>0){const ns=Math.max(0,(sp-(sand?620:110)*h)*(1-(sand?2.6:.55)*h));ball.vx*=ns/sp;ball.vy*=ns/sp;}
   // pulled in near the cup
   const cx=hole.cup[0]-ball.x,cy=hole.cup[1]-ball.y,cd=Math.hypot(cx,cy);
   if(state==='roll'&&cd<18&&cd>.1){ball.vx+=cx/cd*260*h;ball.vy+=cy/cd*260*h;}
   ball.x+=ball.vx*h;ball.y+=ball.vy*h;collide(tt);
   if(state==='done')continue;
   if(cd<CUP){sp=Math.hypot(ball.vx,ball.vy);if(sp<380){if(state==='roll'||state==='aim'){if(state==='aim'&&strokes===0)continue;sink();return;}}
    else{const a=(Math.random()-.5)*.6,c=Math.cos(a),s=Math.sin(a);[ball.vx,ball.vy]=[(ball.vx*c-ball.vy*s)*.8,(ball.vx*s+ball.vy*c)*.8];env.beep(700,.03,'triangle',.03);}}
   if(hole.water.some(r=>inRect(ball.x,ball.y,r))){state='splash';stateT=0;strokes++;FX.burst(ball.x,ball.y,['#7fd3ff','#fff','#3f8cff'],22,140,.7,3);env.noise(.5,.07,900);
    pops.push({x:ball.x,y:ball.y-14,txt:'SPLASH! +1',t:1.1,c:'#7fd3ff'});return;}
   if(hole.warp.length===2){const d0=Math.hypot(ball.x-hole.warp[0][0],ball.y-hole.warp[0][1]),d1=Math.hypot(ball.x-hole.warp[1][0],ball.y-hole.warp[1][1]);
    if(!warpLock&&(d0<12||d1<12)){const to=hole.warp[d0<12?1:0];ball.x=to[0];ball.y=to[1];warpLock=true;FX.burst(to[0],to[1],['#b45bd6','#ff4fd8','#fff'],18,130,.6,2);env.beep(300,.25,'sine',.05,4);}
    else if(warpLock&&d0>20&&d1>20)warpLock=false;}}
  // safety: if the ball ever ends up outside the course, put it back where it last stopped
  if(!onCourse(ball.x,ball.y)){ball.x=last[0];ball.y=last[1];ball.vx=ball.vy=0;}
  const sp=Math.hypot(ball.vx,ball.vy);
  if(state==='aim'&&sp>25){state='roll';rest=0;charging=false;power=0;drag=null;return;}
  if(state==='aim'&&sp<=25){ball.vx=ball.vy=0;}
  if(state==='roll'){if(sp<10)rest+=dt;else rest=0;
   if(rest>.25||sp<2){ball.vx=ball.vy=0;last=[ball.x,ball.y];if(strokes>=limit()){fail();return;}state='aim';aimAtCup();moved=false;}}}

 // ---------- touch and mouse: drag back like a catapult ----------
 G.onPointer=(type,x,y,id)=>{
  if(type==='down'){if(G.intro){G.tap();fHeld=true;drag={id,x0:x,y0:y,dead:true};return;}
   const st=window.ARCADE&&window.ARCADE.state?window.ARCADE.state():{};if(st.paused||st.over)return;
   if(state==='aim'&&!(banner&&banner.t>1.5)&&!drag){drag={id,x0:x,y0:y,on:false};charging=false;}return;}
  if(!drag||drag.id!==id)return;
  if(type==='move'&&!drag.dead){const dx=drag.x0-x,dy=drag.y0-y,L=Math.hypot(dx,dy);if(L>8){drag.on=true;aim=Math.atan2(dy,dx);power=Math.min(1,(L-8)/160);}else{drag.on=false;power=0;}return;}
  if(type==='up'){const d=drag;drag=null;if(!d.dead&&d.on&&power>.03&&state==='aim')putt(power);else power=0;}};

 // ---------- drawing ----------
 const NEON='#3fe0ff',PINK='#ff4fd8';
 function bake(){const S=2;bg=makePutt.bg=makePutt.bg||document.createElement('canvas');bg.width=W*S;bg.height=H*S;const c=bg.getContext('2d');c.scale(S,S);
  const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#24104a');g.addColorStop(.6,'#120c33');g.addColorStop(1,'#081428');c.fillStyle=g;c.fillRect(0,0,W,H);
  for(let i=0;i<90;i++){c.fillStyle=`rgba(255,255,255,${.2+(i%5)*.12})`;const s=i%9===0?2:1;c.fillRect((i*137.5)%W,(i*71.3)%H,s,s);}
  // moon
  const clear=(x,y)=>{for(let a=0;a<16;a++)for(const r of [0,20,30])if(hole.out.some(P=>inPoly(x+Math.cos(a*Math.PI/8)*r,y+Math.sin(a*Math.PI/8)*r,P)))return false;return true;};
  const mp=[[W-46,TOP+30],[46,TOP+30],[W-40,H-34],[40,H-34]].find(([x,y])=>clear(x,y));
  if(mp){const[mx,my]=mp;c.fillStyle='#fff4c4';c.beginPath();c.arc(mx,my,16,0,7);c.fill();c.fillStyle=my>H/2?'#0a1430':'#1c0f3f';c.beginPath();c.arc(mx+8,my-5,14,0,7);c.fill();}
  const path=P=>{c.beginPath();P.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();};
  // the green, with mowing stripes
  for(const P of hole.out){c.save();c.shadowColor=NEON;c.shadowBlur=18;path(P);c.fillStyle='#14703d';c.fill();c.restore();
   c.save();path(P);c.clip();c.fillStyle='rgba(255,255,255,.045)';for(let x=-H;x<W;x+=44){c.beginPath();c.moveTo(x,0);c.lineTo(x+22,0);c.lineTo(x+22+H,H);c.lineTo(x+H,H);c.fill();}
   const vg=c.createRadialGradient(W/2,H/2,60,W/2,H/2,420);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.35)');c.fillStyle=vg;c.fillRect(0,0,W,H);c.restore();}
  // sand
  for(const r of hole.sand){c.fillStyle='#d9b96a';rr(c,r[0],r[1],r[2],r[3],14);c.fill();c.fillStyle='rgba(120,80,30,.35)';for(let i=0;i<r[2]*r[3]/90;i++)c.fillRect(r[0]+6+((i*37.7)%(r[2]-12)),r[1]+6+((i*19.3)%(r[3]-12)),1.5,1.5);}
  // water base
  for(const r of hole.water){c.fillStyle='#164e96';c.fillRect(r[0],r[1],r[2],r[3]);c.fillStyle='rgba(0,0,0,.25)';c.fillRect(r[0],r[1],r[2],4);}
  // slopes: lighter turf
  for(const s of hole.slope){c.fillStyle='rgba(180,255,180,.08)';c.fillRect(s[0],s[1],s[2],s[3]);}
  // the tee mat
  c.fillStyle='rgba(255,255,255,.12)';rr(c,hole.tee[0]-14,hole.tee[1]-14,28,28,6);c.fill();
  // walls inside
  for(const P of hole.blocks){c.save();c.shadowColor=PINK;c.shadowBlur=12;path(P);c.fillStyle='#2b1a52';c.fill();c.restore();path(P);c.lineWidth=2.5;c.strokeStyle=PINK;c.lineJoin='round';c.stroke();}
  // the edge of the course
  for(const P of hole.out){c.save();c.shadowColor=NEON;c.shadowBlur=10;path(P);c.lineWidth=5;c.lineJoin='round';c.strokeStyle=NEON;c.stroke();c.restore();path(P);c.lineWidth=1.5;c.strokeStyle='#dffbff';c.stroke();}
  // cup
  const[x,y]=hole.cup;c.fillStyle='rgba(255,255,255,.25)';c.beginPath();c.arc(x,y,CUP+3,0,7);c.fill();c.fillStyle='#04060c';c.beginPath();c.arc(x,y,CUP,0,7);c.fill();c.fillStyle='#202638';c.beginPath();c.arc(x,y+2,CUP-2,Math.PI,2*Math.PI);c.fill();}
 function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}
 function star5(c,x,y,r,col){c.fillStyle=col;c.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.45:r;c.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q);}c.closePath();c.fill();}
 function flag(c,x,y){const top=y-46;c.strokeStyle='#e9ecf5';c.lineWidth=2;c.beginPath();c.moveTo(x,y-2);c.lineTo(x,top);c.stroke();
  c.fillStyle=PINK;c.beginPath();c.moveTo(x,top);for(let i=0;i<=8;i++){const u=i/8;c.lineTo(x+u*24,top+u*7+Math.sin(t*5-u*4)*2.5*u);}for(let i=8;i>=0;i--){const u=i/8;c.lineTo(x+u*24,top+14-u*7+Math.sin(t*5-u*4)*2.5*u);}c.closePath();c.fill();
  c.fillStyle='#ffe45e';c.beginPath();c.arc(x,top,2.5,0,7);c.fill();}
 function drawBall(c,x,y,s=1){c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.ellipse(x+2,y+3,BR*s,BR*s*.8,0,0,7);c.fill();
  const g=c.createRadialGradient(x-2*s,y-2*s,1,x,y,BR*s);g.addColorStop(0,'#ffffff');g.addColorStop(1,'#bfc8dc');c.fillStyle=g;c.beginPath();c.arc(x,y,BR*s,0,7);c.fill();}
 G.render=c=>{const[sx,sy]=FX.offset();c.save();c.translate(sx,sy);c.drawImage(bg,0,0,W,H);
  // fireflies drifting over the park
  for(let i=0;i<14;i++){const fx=(i*113+Math.sin(t*.4+i)*40+t*8*(i%3+1))%W,fy=TOP+20+((i*67+Math.cos(t*.5+i*2)*30)%(H-TOP-40)),a=.3+.3*Math.sin(t*3+i*1.7);c.fillStyle=`rgba(220,255,120,${a.toFixed(2)})`;c.fillRect(fx,fy,2,2);}
  // water shimmer
  for(const r of hole.water){c.save();c.beginPath();c.rect(r[0],r[1],r[2],r[3]);c.clip();c.strokeStyle='rgba(150,210,255,.35)';c.lineWidth=1.5;
   for(let y=r[1]+8;y<r[1]+r[3];y+=14){c.beginPath();for(let x=r[0];x<=r[0]+r[2];x+=6)c.lineTo(x,y+Math.sin(x*.08+t*2.4+y)*2);c.stroke();}c.restore();}
  // slopes: chevrons moving the way the ground falls
  for(const s of hole.slope){c.save();c.beginPath();c.rect(s[0],s[1],s[2],s[3]);c.clip();c.strokeStyle='rgba(200,255,200,.35)';c.lineWidth=2;const L=Math.hypot(s[4],s[5]),ux=s[4]/L,uy=s[5]/L,off=(t*20)%24;
   for(let i=-2;i<12;i++)for(let j=0;j<Math.ceil(s[2]/30)+1;j++){const px=s[0]+15+j*30-uy*0,py=s[1]+i*24+off;const bx=uy?px:s[0]+i*24+off,by=uy?py:s[1]+15+j*30;
    c.beginPath();c.moveTo(bx-8*uy-6*ux,by-6*uy+8*ux);c.lineTo(bx,by);c.lineTo(bx+8*uy-6*ux,by-6*uy-8*ux);c.stroke();}c.restore();}
  // wormholes
  hole.warp.forEach((p,i)=>{const wg=c.createRadialGradient(p[0],p[1],2,p[0],p[1],22);wg.addColorStop(0,'rgba(255,79,216,.55)');wg.addColorStop(1,'rgba(180,91,214,0)');c.fillStyle=wg;c.beginPath();c.arc(p[0],p[1],22,0,7);c.fill();for(let k=0;k<4;k++){c.strokeStyle=k%2?PINK:'#b45bd6';c.lineWidth=2;c.globalAlpha=.9-k*.18;c.beginPath();c.arc(p[0],p[1],5+k*3.5+Math.sin(t*4+k)*1.2,t*(3+k)*(i?-1:1),t*(3+k)*(i?-1:1)+4.4);c.stroke();}c.globalAlpha=1;});
  // bumpers
  hole.bump.forEach((b,i)=>{const f=bumpFlash[i]>0;c.save();c.shadowColor='#ff2d55';c.shadowBlur=f?22:10;c.fillStyle=f?'#ff8aa0':'#3a0f2a';c.beginPath();c.arc(b[0],b[1],b[2]+(f?2:0),0,7);c.fill();c.restore();
   c.strokeStyle='#ff2d55';c.lineWidth=3;c.beginPath();c.arc(b[0],b[1],b[2]-1,0,7);c.stroke();c.fillStyle='#ffe45e';c.beginPath();c.arc(b[0],b[1],b[2]*.3,0,7);c.fill();});
  // gates
  for(const m of hole.move){const p=moverAt(m,t);c.fillStyle='#3a2a10';c.fillRect(p.x,p.y,p.w,p.h);c.strokeStyle='#ffe45e';c.lineWidth=2.5;c.strokeRect(p.x+1,p.y+1,p.w-2,p.h-2);
   c.fillStyle='#ffe45e';for(let y=p.y+6;y<p.y+p.h-4;y+=10)c.fillRect(p.x+5,y,p.w-10,3);}
  // spinners
  for(const s of hole.spin){const p=spinAt(s,t);c.lineCap='round';c.strokeStyle='#7a3b00';c.lineWidth=12;c.beginPath();c.moveTo(p.x1,p.y1);c.lineTo(p.x2,p.y2);c.stroke();c.strokeStyle='#ff8a1c';c.lineWidth=7;c.stroke();c.lineCap='butt';
   c.fillStyle='#ffe45e';c.beginPath();c.arc(s.x,s.y,7,0,7);c.fill();}
  // stars to collect
  for(const s of stars)if(!s.got){const r=8+Math.sin(t*4+s.x)*1.2;c.save();c.shadowColor='#ffe45e';c.shadowBlur=10;star5(c,s.x,s.y,r,'#ffe45e');c.restore();star5(c,s.x,s.y,r*.45,'#fff8c0');}
  // aim line and power
  if(state==='aim'&&!(banner&&banner.t>1.5)&&!G.over){const len=26+(power||0)*130,ux=Math.cos(aim),uy=Math.sin(aim);
   for(let d=12;d<len;d+=9){const a=1-d/(len+30);c.fillStyle=`rgba(255,255,255,${a.toFixed(2)})`;c.beginPath();c.arc(ball.x+ux*d,ball.y+uy*d,d<len-9?1.8:2.6,0,7);c.fill();}
   c.strokeStyle='rgba(255,255,255,.5)';c.lineWidth=1.5;c.beginPath();c.arc(ball.x,ball.y,BR+4+Math.sin(t*5)*1.5,0,7);c.stroke();
   if(charging||(drag&&drag.on)){const bw=120,bx=W/2-bw/2,by=H-20;c.fillStyle='rgba(0,0,0,.6)';c.fillRect(bx-3,by-3,bw+6,14);
    const pg=c.createLinearGradient(bx,0,bx+bw,0);pg.addColorStop(0,'#3cff6a');pg.addColorStop(.6,'#ffe45e');pg.addColorStop(1,'#ff2d55');c.fillStyle=pg;c.fillRect(bx,by,bw*power,8);
    Retro.text(c,'POWER',bx-8,by-1,1,'#fff','right');}}
  // cup, ball and flag (the flag stands behind a ball that's in front of it)
  const sinking=state==='sink'||(state==='done'&&result);
  if(!sinking||sunk<1)drawBall(c,ball.x,ball.y,sinking?1-sunk*.6:1);
  flag(c,hole.cup[0],hole.cup[1]);
  for(const p of pops){c.globalAlpha=Math.min(1,p.t*2);Retro.text(c,p.txt,p.x,p.y,2,p.c,'center');}c.globalAlpha=1;
  FX.render(c);
  // top strip
  c.fillStyle='rgba(5,6,20,.78)';c.fillRect(0,0,W,TOP-8);c.fillStyle=NEON;c.fillRect(0,TOP-9,W,1);
  Retro.text(c,`HOLE ${(G.level-1)%N+1}/${N}`,12,8,2,'#ffe45e');Retro.text(c,`PAR ${hole.par}`,12,24,1,'#9aa3c7');
  Retro.text(c,hole.name,W/2,8,2,'#fff','center');Retro.text(c,round>1?`ROUND ${round} - MIRRORED`:'TWILIGHT PUTT',W/2,24,1,PINK,'center');
  const lim=limit(),left=lim-strokes;Retro.text(c,`STROKES ${strokes}`,W-12,8,2,left<=1&&state!=='done'?'#ff2d55':'#3cff6a','right');Retro.text(c,`LIMIT ${lim}`,W-12,24,1,'#9aa3c7','right');
  if(state==='aim'&&!banner&&strokes===0&&!moved&&G.level===1){Retro.text(c,env.touch?'DRAG BACK FROM ANYWHERE - LET GO TO PUTT':'LEFT RIGHT TO AIM - HOLD SPACE - LET GO TO PUTT',W/2,H-16,1,'#fff','center');}
  c.restore();FX.renderFlash(c,W,H);if(banner)Retro.banner(c,W,H,{...banner,t});};
 G._peek=()=>({state,hole:holeIdx,round,strokes,par:hole.par,ball:{...ball},cup:hole.cup.slice(),aim,power,stars:stars.filter(s=>!s.got).length});
 G._go=n=>{G.level=n;load();};G._on=(x,y)=>onCourse(x,y)&&!hole.water.some(r=>inRect(x,y,r));
 G._aim=a=>{aim=a;};G._putt=p=>{if(state==='aim')putt(p);};
 load();
 const legend=[
  {name:'HOLE IN ONE',pts:'5,000',color:PINK,draw:(c,x,y)=>{c.fillStyle='#04060c';c.beginPath();c.arc(x,y+6,7,0,7);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(x,y+5,4,0,7);c.fill();}},
  {name:'BIRDIE',pts:'2,000',color:'#3cff6a',draw:(c,x,y)=>{c.strokeStyle='#e9ecf5';c.lineWidth=2;c.beginPath();c.moveTo(x-4,y+12);c.lineTo(x-4,y-8);c.stroke();c.fillStyle=PINK;c.beginPath();c.moveTo(x-4,y-8);c.lineTo(x+10,y-4);c.lineTo(x-4,y);c.fill();}},
  {name:'PAR',pts:'1,000',color:'#ffe45e',draw:(c,x,y)=>{c.fillStyle='#14703d';c.fillRect(x-14,y-4,28,16);c.fillStyle='#04060c';c.beginPath();c.arc(x+5,y+4,4,0,7);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(x-6,y+4,3,0,7);c.fill();}},
  {name:'STAR',pts:'250',color:'#ffe45e',draw:(c,x,y)=>star5(c,x,y+4,9,'#ffe45e')},
  {name:'BUMPER',pts:'10',color:'#ff2d55',draw:(c,x,y)=>{c.fillStyle='#3a0f2a';c.beginPath();c.arc(x,y+4,9,0,7);c.fill();c.strokeStyle='#ff2d55';c.lineWidth=2.5;c.stroke();}},
  {name:'COURSE CLEAR',pts:'5,000',color:NEON,draw:(c,x,y)=>{c.strokeStyle=NEON;c.lineWidth=2;c.strokeRect(x-14,y-4,28,16);}}];
 return Retro.intro(G,{title:'TWILIGHT PUTT',color:'cycle',sub:'NEON MINI GOLF - NINE HOLES',tableTitle:'POINTS',legend,stars:true,bg:'#1a0f3a',hi:env.hi,
  press:env.touch?'TAP TO START':'PRESS SPACE TO START',hint:env.touch?'DRAG BACK FROM ANYWHERE AND LET GO TO PUTT':'LEFT RIGHT AIM - UP DOWN FINE AIM - HOLD SPACE FOR POWER',onStart:()=>{fHeld=true;}});}
GAME_LIST.push({id:'putt',name:'Twilight Putt',icon:'⛳',desc:'Neon mini golf after dark: aim, choose your strength and sink it in as few putts as you can.'});
Object.assign(GAMES,{putt:makePutt});
