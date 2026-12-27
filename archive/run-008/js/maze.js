'use strict';
// Run 8 (AI): MAZE MUNCHER, now under the sea. You are a small puffer fish eating plankton in a reef.
// Four sea creatures hunt you, each in its own way. A pearl makes you puff up into a spiky ball: then
// they swim away, and any you bump is caught in a bubble and floats home. Every level is a new reef,
// grown in code from the level number, so everybody gets the same reefs. Find the three lost babies!
// The reef is a lattice: open squares are at odd columns and rows, with gaps opened between them.
function makeMaze(env){
 const COLS=19,ROWS=21,T=24,OY=32,W=COLS*T,H=ROWS*T+OY+32,TAU=Math.PI*2;
 const G={W,H,score:0,lives:3,level:1,levelName:'Reef',over:false};
 const DIRS=[[1,0],[-1,0],[0,1],[0,-1]];
 const FOES=[{id:'crab',name:'SNIP',col:'#ff5a4a'},{id:'eel',name:'VOLT',col:'#d8f04a'},{id:'jelly',name:'WOBBLE',col:'#ff9af0'},{id:'octo',name:'BLOT',col:'#a98bff'}];
 const REEFS=[
  {name:'CORAL GARDEN',sky:['#1590b4','#0a5480'],wall:['#8e2f5c','#f0709a','#ffb3c6'],style:'coral',deco:['fan','star','tuft']},
  {name:'KELP FOREST',sky:['#1d7f6c','#08413f'],wall:['#3d4a1c','#86a03c','#cbdc7a'],style:'coral',deco:['kelp','kelp','star']},
  {name:'SUNKEN CITY',sky:['#28609c','#0e2a5c'],wall:['#6d5630','#cfae6a','#f6e2a8'],style:'stone',deco:['tuft','fan']},
  {name:'MIDNIGHT DEEP',sky:['#141b4c','#050820'],wall:['#2b1c66','#6a4fd0','#b6a2ff'],style:'coral',deco:['glow','glow','fan'],dark:true}];
 const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
 let grid,flow,den,start,reef,dots,total,pl,foes,babies,trail,ink,treasure,treasureDue,fx=Retro.fx();
 let want=[-1,0],puff=0,chain=0,time=0,readyT=2,deathT=0,bumpT=0,banner=null,pops=[],bg=null,face=1,chomp=0,size=0,nextLife=250000;

 // ---------- growing a reef ----------
 // Work on the left half (columns 0-4 of 9) and mirror it. First join every square up with a random
 // tree, then open a second way out of every dead end, so you can never be trapped by the walls alone.
 function grow(level){const r=rng(level*7919+101),CX=9,CY=10,D=[4,3,5,6,2][(level-1)%5],open=new Set();
  const inDen=(x,y)=>y===D&&x>=3&&x<=5,key=(x,y,a,b)=>x<a||y<b?`${x},${y},${a},${b}`:`${a},${b},${x},${y}`;
  const add=(x,y,a,b)=>{open.add(key(x,y,a,b));open.add(key(8-x,y,8-a,b));};
  const has=(x,y,a,b)=>open.has(key(x,y,a,b));
  const par={},find=i=>par[i]===i?i:(par[i]=find(par[i])),id=(x,y)=>x+y*5;
  for(let y=0;y<CY;y++)for(let x=0;x<5;x++)par[id(x,y)]=id(x,y);
  const join=(x,y,a,b)=>{add(x,y,a,b);par[find(id(x,y))]=find(id(a,b));};
  // a clear ring of water round the den
  for(const y of [D-1,D+1])for(let x=2;x<4;x++)join(x,y,x+1,y);join(2,D-1,2,D);join(2,D,2,D+1);
  const edges=[];for(let y=0;y<CY;y++)for(let x=0;x<5;x++){if(inDen(x,y))continue;if(x<4&&!inDen(x+1,y))edges.push([x,y,x+1,y,r()]);if(y<CY-1&&!inDen(x,y+1))edges.push([x,y,x,y+1,r()-.08]);}
  edges.sort((a,b)=>a[4]-b[4]);
  for(const [x,y,a,b] of edges)if(find(id(x,y))!==find(id(a,b)))join(x,y,a,b);
  const nb=(x,y)=>DIRS.map(d=>[x+d[0],y+d[1]]).filter(([a,b])=>a>=0&&b>=0&&a<CX&&b<CY&&!inDen(a,b));
  const deg=(x,y)=>nb(x,y).filter(([a,b])=>has(x,y,a,b)).length;
  const gate=(()=>{let g;do g=1+Math.floor(r()*8);while(Math.abs(g-D)<1);return g;})();
  for(let y=0;y<CY;y++)for(let x=0;x<5;x++){if(inDen(x,y)||(x===0&&y===gate))continue;
   while(deg(x,y)<2){const c=nb(x,y).filter(([a,b])=>!has(x,y,a,b));if(!c.length)break;
    c.sort((p,q)=>deg(...p)-deg(...q)||r()-.5);add(x,y,...c[0]);}}
  for(let i=0,n=6;i<n;i++){const e=edges[Math.floor(r()*edges.length)];if(deg(e[0],e[1])<3&&deg(e[2],e[3])<3)add(e[0],e[1],e[2],e[3]);}
  const g=Array.from({length:ROWS},()=>Array(COLS).fill('#'));
  for(let y=0;y<CY;y++)for(let x=0;x<CX;x++){if(inDen(x,y))continue;g[2*y+1][2*x+1]='.';if(x<CX-1&&has(x,y,x+1,y))g[2*y+1][2*x+2]='.';if(y<CY-1&&has(x,y,x,y+1))g[2*y+2][2*x+1]='.';}
  g[2*gate+1][0]=g[2*gate+1][COLS-1]=' ';
  for(let x=7;x<=11;x++)g[2*D+1][x]='D';g[2*D][9]='-';
  for(const [x,y] of [[1,D>4?1:3],[1,D>4?15:17]]){g[y][x]='o';g[y][COLS-1-x]='o';}
  den={x:9,y:2*D+1,out:2*D-1};start={x:9,y:D<=4?17:3};g[start.y][start.x]=' ';
  // currents: from reef 2, the longest straight stretches (away from the den) carry you along
  flow=Array.from({length:ROWS},()=>Array(COLS).fill(null));
  if(level>1){const runs=[],free=(x,y)=>'.o '.includes(g[y][x])&&!(Math.abs(y-den.y)<3&&x>3&&x<15);
   for(let x=1;x<9;x+=2){let a=1;for(let y=1;y<=ROWS;y++)if(y===ROWS||!free(x,y)){if(y-a>=5)runs.push({n:y-a,v:1,x,a});a=y+1;}}
   for(let y=1;y<ROWS;y+=2){let a=1;for(let x=1;x<=9;x++)if(x===9||!free(x,y)){if(x-a>=5)runs.push({n:x-a,v:0,y,a});a=x+1;}}
   runs.sort((p,q)=>q.n-p.n);let left=Math.min(3,1+Math.floor(level/3));
   for(const q of runs){if(!left)break;const s=r()<.5?1:-1;let clash=false;for(let i=0;i<q.n;i++)if(flow[q.v?q.a+i:q.y][q.v?q.x:q.a+i])clash=true;if(clash)continue;left--;
    for(let i=0;i<q.n;i++){const x=q.v?q.x:q.a+i,y=q.v?q.a+i:q.y;flow[y][x]=q.v?[0,s]:[s,0];flow[y][COLS-1-x]=q.v?[0,s]:[-s,0];}}}
  return g;}
 const mod=x=>(x%COLS+COLS)%COLS;
 const wall=(x,y)=>{if(y<0||y>=ROWS)return true;const c=grid[y][mod(x)];return c==='#'||c==='D'||c==='-';};
 const dist2=(a,b,x,y)=>(a-x)**2+(b-y)**2;
 function farCell(min){for(let k=0;k<200;k++){const x=R(1,COLS-2),y=R(1,ROWS-2);if(!wall(x,y)&&dist2(x,y,pl.tx,pl.ty)>min*min&&!babies.some(b=>!b.with&&b.x===x&&b.y===y))return{x,y};}return{x:1,y:1};}
 function place(){pl={tx:start.x,ty:start.y,dx:0,dy:0,p:0};trail=[];puff=0;ink=[];pops=[];
  foes=FOES.map((f,i)=>({...f,i,tx:den.x,ty:den.out,dx:0,dy:0,p:0,st:i?'den':'hunt',x:7+[2,0,2,4][i],y:den.y,wait:i?1.5+i*Math.max(1.6,3.6-G.level*.35):0,scared:false,zap:0,cool:3,inkT:3}));}
 function newReef(){reef=REEFS[(G.level-1)%REEFS.length];grid=grow(G.level);dots=0;for(const r of grid)for(const c of r)if(c==='.'||c==='o')dots++;total=dots;
  treasure=null;treasureDue=[.3,.65];babies=[];place();for(let i=0;i<3;i++)babies.push({...farCell(5),with:false,hue:['#8ee6ff','#ffc0dd','#c8f58a'][i],t:i});time=0;bg=null;want=wall(start.x-1,start.y)?[0,-1]:[-1,0];}
 newReef();

 // ---------- playing ----------
 const crew=()=>babies.filter(b=>b.with);
 const say=(x,y,txt,col='#fff')=>pops.push({x,y,txt,col,t:1});
 const px=v=>v*T+T/2;
 function cleared(){const n=crew().length,b=10000*G.level+5000*G.level*n;G.score+=b;const life=G.level%3===0&&G.lives<6;
  if(life)G.lives++;[523,659,784,1047].forEach((f,i)=>setTimeout(()=>env.beep(f,.18,'triangle',.05),i*110));
  banner={t:2.6,text:'REEF CLEAR!',sub:life?`+${fmtN(b)}  EXTRA LIFE!`:n===3?`+${fmtN(b)}  ALL BABIES SAFE!`:`+${fmtN(b)}`,then:()=>{G.level++;newReef();readyT=2;}};}
 function nibble(x,y){const c=grid[y][x];
  if(c==='.'||c==='o'){grid[y][x]=' ';dots--;chomp=.12;
   if(c==='.'){G.score+=100+50*crew().length;env.beep(dots%2?560:430,.05,'triangle',.035);}
   else{G.score+=500;puff=Math.max(3.2,7.6-G.level*.4);chain=0;for(const f of foes)if(f.st==='hunt'){f.scared=true;f.zap=0;turn(f);}env.beep(220,.35,'triangle',.06,3);fx.burst(px(x),px(y),['#fff','#bff4ff'],16,90,.7,3);}
   if(treasureDue.length&&1-dots/total>treasureDue[0]){treasureDue.shift();treasure={...farCell(5),t:11,kind:R(0,2)};env.beep(990,.2,'sine',.04,1.3);}
   if(dots===0)cleared();}
  for(const b of babies)if(!b.with&&b.x===x&&b.y===y){b.with=true;G.score+=2000*G.level;say(x,y,`+${fmtN(2000*G.level)}`,b.hue);env.beep(780,.25,'sine',.06,1.7);fx.burst(px(x),px(y),['#fff',b.hue],14,80,.6,2);}
  if(treasure&&treasure.x===x&&treasure.y===y){G.score+=5000*G.level;say(x,y,`+${fmtN(5000*G.level)}`,'#ffe45e');treasure=null;env.beep(900,.3,'triangle',.06,1.5);}}
 function steer(e){if(!wall(e.tx+want[0],e.ty+want[1])){e.dx=want[0];e.dy=want[1];}else if(wall(e.tx+e.dx,e.ty+e.dy)){e.dx=0;e.dy=0;}nibble(mod(e.tx),e.ty);}
 function turn(e){if(!e.dx&&!e.dy)return;e.tx=mod(e.tx+e.dx);e.ty+=e.dy;e.p=1-e.p;e.dx=-e.dx;e.dy=-e.dy;}
 // can this creature see the player straight along a clear stretch?
 function sees(f){if(f.tx!==pl.tx&&f.ty!==pl.ty)return null;const dx=Math.sign(pl.tx-f.tx),dy=Math.sign(pl.ty-f.ty);if(!dx&&!dy)return null;
  let x=f.tx,y=f.ty;for(let k=0;k<8;k++){x+=dx;y+=dy;if(x<0||x>=COLS||wall(x,y))return null;if(x===pl.tx&&y===pl.ty)return[dx,dy];}return null;}
 const calm=()=>time%24>18;// every so often they all give up and swim to their corners for a breather
 function hunt(f){let o=DIRS.filter(d=>!wall(f.tx+d[0],f.ty+d[1])&&!(d[0]===-f.dx&&d[1]===-f.dy));if(!o.length)o=DIRS.filter(d=>!wall(f.tx+d[0],f.ty+d[1]));if(!o.length){f.dx=f.dy=0;return;}
  const go=d=>{f.dx=d[0];f.dy=d[1];},near=(x,y)=>go(o.slice().sort((a,b)=>dist2(f.tx+a[0],f.ty+a[1],x,y)-dist2(f.tx+b[0],f.ty+b[1],x,y))[0]);
  if(f.scared){if(Math.random()<.35)return go(pick(o));return go(o.slice().sort((a,b)=>dist2(f.tx+b[0],f.ty+b[1],pl.tx,pl.ty)-dist2(f.tx+a[0],f.ty+a[1],pl.tx,pl.ty))[0]);}
  if(calm())return near(f.i%2?COLS:0,f.i<2?0:ROWS);
  if(f.id==='eel'){const s=f.cool<=0&&sees(f);if(s&&o.some(d=>d[0]===s[0]&&d[1]===s[1])){f.zap=.9;f.cool=5;env.beep(180,.3,'sawtooth',.03,4);return go(s);}if(Math.random()<.3)return go(pick(o));return near(pl.tx,pl.ty);}
  if(Math.random()<.14)return go(pick(o));
  if(f.id==='jelly')return near(pl.tx+pl.dx*5,pl.ty+pl.dy*5);
  if(f.id==='octo')return dist2(f.tx,f.ty,pl.tx,pl.ty)<20?near(f.tx<9?0:COLS,ROWS-f.ty):near(pl.tx-pl.dx*3,pl.ty-pl.dy*3);
  near(pl.tx,pl.ty);}
 function move(e,speed,dt,decide){if(!e.dx&&!e.dy){decide(e);if(!e.dx&&!e.dy)return;}e.p+=speed*dt;let k=0;while(e.p>=1&&k++<4){e.p-=1;e.tx=mod(e.tx+e.dx);e.ty+=e.dy;decide(e);if(!e.dx&&!e.dy){e.p=0;break;}}}
 const pos=e=>[e.tx+e.dx*e.p,e.ty+e.dy*e.p];
 const flowAt=e=>{const f=flow[e.ty][mod(e.tx)];return f&&(e.dx||e.dy)?f[0]*e.dx+f[1]*e.dy:0;};
 function caught(){G.lives--;deathT=1.7;fx.burst(px(pos(pl)[0]),px(pos(pl)[1]),['#fff','#bff4ff','#ffb057'],30,120,1.1,4);env.beep(600,1.3,'triangle',.06,.15);}
 G.update=(dt,inp)=>{fx.update(dt);pops=pops.filter(p=>(p.t-=dt)>0);time+=dt;chomp=Math.max(0,chomp-dt);size+=((puff>0?1:0)-size)*Math.min(1,dt*10);
  if(banner){banner.t-=dt;if(banner.t<=0){const f=banner.then;banner=null;f();}return;}
  if(inp.l)want=[-1,0];else if(inp.r)want=[1,0];else if(inp.u)want=[0,-1];else if(inp.d)want=[0,1];
  if(readyT>0){readyT-=dt;return;}if(bumpT>0){bumpT-=dt;return;}
  if(deathT>0){deathT-=dt;if(deathT<=0){if(G.lives<=0)G.over=true;else{const lost=crew();place();for(const b of lost){b.with=false;Object.assign(b,farCell(5));}readyT=1.5;}}return;}
  if((pl.dx||pl.dy)&&want[0]===-pl.dx&&want[1]===-pl.dy)turn(pl);
  if(pl.dx)face=pl.dx;
  let sp=Math.min(7.6,6+G.level*.2);const fl=flowAt(pl);if(fl>0)sp*=1.5;else if(fl<0)sp*=.75;
  if(ink.some(k=>k.x===mod(pl.tx)&&k.y===pl.ty))sp*=.62;
  move(pl,sp,dt,steer);if(banner)return;
  const [a,b]=pos(pl),l=trail[0];if(!l||Math.abs(l[0]-a)+Math.abs(l[1]-b)>.12){trail.unshift([a,b]);if(trail.length>60)trail.pop();}
  if(G.score>=nextLife){nextLife*=2;if(G.lives<6){G.lives++;say(a,b,'EXTRA LIFE!','#8dffb0');env.beep(660,.5,'triangle',.06,2);}}
  if(puff>0){puff-=dt;if(puff<=0){for(const f of foes)f.scared=false;env.beep(400,.3,'sine',.05,.4);}}
  if(treasure&&(treasure.t-=dt)<=0)treasure=null;
  ink=ink.filter(k=>(k.t-=dt)>0);
  for(const f of foes){f.cool-=dt;f.zap=Math.max(0,f.zap-dt);
   if(f.st==='den'){f.wait-=dt;if(f.wait<=0)f.st='out';continue;}
   if(f.st==='out'){const v=4*dt;if(Math.abs(f.x-den.x)>v)f.x+=Math.sign(den.x-f.x)*v;else{f.x=den.x;f.y-=v;if(f.y<=den.out){Object.assign(f,{st:'hunt',tx:den.x,ty:den.out,dx:0,dy:0,p:0,scared:false});}}continue;}
   if(f.st==='bubble'){const d=Math.hypot(den.x-f.x,den.y-f.y),v=5.5*dt;if(d<=v){f.st='den';f.x=den.x;f.y=den.y;f.wait=1.2;env.beep(1300,.08,'sine',.04,1.6);}else{f.x+=(den.x-f.x)/d*v;f.y+=(den.y-f.y)/d*v;}continue;}
   let s=f.scared?3.3:Math.min(7.2,4.7+G.level*.24)*(f.id==='jelly'?.92:1);if(f.zap>0)s*=1.45;if(flowAt(f))s*=.8;
   move(f,s,dt,hunt);
   if(f.id==='octo'&&!f.scared&&(f.inkT-=dt)<=0){f.inkT=Math.max(3.5,7-G.level*.3);ink.push({x:mod(f.tx),y:f.ty,t:6});env.beep(140,.2,'sine',.04,.5);}
   const [c,d]=pos(f);if(Math.abs(a-c)<.72&&Math.abs(b-d)<.72){
    if(f.scared){chain++;const n=Math.min(16000,1000*2**chain);G.score+=n;f.st='bubble';f.scared=false;f.x=c;f.y=d;f.dx=f.dy=0;bumpT=.22;say(c,d,fmtN(n),'#fff');env.beep(700,.25,'sine',.07,2.2);fx.burst(px(c),px(d),['#fff','#bff4ff',f.col],18,110,.7,3);}
    else{caught();return;}}}};
 G.swipe=(dx,dy)=>{want=Math.abs(dx)>Math.abs(dy)?[Math.sign(dx),0]:[0,Math.sign(dy)];};
 G._clear=()=>{for(const r of grid)for(let i=0;i<COLS;i++)if(r[i]==='.'||r[i]==='o')r[i]=' ';dots=0;cleared();};
 G._peek=()=>({pl,foes,grid,flow,den,start,babies,ink,treasure,puff,dots,readyT,deathT,banner:!!banner,reef:reef.name,wall});
 G._grow=n=>{G.level=n;newReef();readyT=0;};

 // ---------- drawing the reef (painted once for each level) ----------
 function deco(c,k,x,y,r,cols){c.save();c.translate(x,y);c.lineCap='round';
  if(k==='star'){c.fillStyle='#ffb84d';c.rotate(r()*6);c.beginPath();for(let i=0;i<10;i++){const a=i*TAU/10,q=i%2?2.4:6;c.lineTo(Math.cos(a)*q,Math.sin(a)*q);}c.closePath();c.fill();}
  else if(k==='kelp'){c.strokeStyle='#4fb35a';c.lineWidth=2.5;for(let i=-1;i<2;i++){c.beginPath();c.moveTo(i*4,5);c.quadraticCurveTo(i*4+5,-1,i*5-2,-9-r()*3);c.stroke();}}
  else if(k==='fan'){c.strokeStyle=cols[2];c.lineWidth=1.8;for(let i=-2;i<3;i++){c.beginPath();c.moveTo(0,4);c.lineTo(i*3.4,-7+Math.abs(i)*1.6);c.stroke();}}
  else if(k==='tuft'){c.fillStyle='#ffe08a';for(let i=0;i<6;i++){const a=i*TAU/6;c.beginPath();c.arc(Math.cos(a)*3.6,Math.sin(a)*3.6,1.9,0,TAU);c.fill();}c.fillStyle='#e0803c';c.beginPath();c.arc(0,0,2.4,0,TAU);c.fill();}
  else{const g=c.createRadialGradient(0,0,0,0,0,15);g.addColorStop(0,'rgba(120,255,230,.75)');g.addColorStop(1,'rgba(120,255,230,0)');c.fillStyle=g;c.fillRect(-15,-15,30,30);c.fillStyle='#d8fff6';c.beginPath();c.arc(0,0,2.6,0,TAU);c.fill();}
  c.restore();}
 function paint(){const cv=document.createElement('canvas'),K=2;cv.width=W*K;cv.height=ROWS*T*K;const c=cv.getContext('2d'),r=rng(G.level*31+7),h=ROWS*T;c.scale(K,K);
  const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,reef.sky[0]);g.addColorStop(1,reef.sky[1]);c.fillStyle=g;c.fillRect(0,0,W,h);
  c.fillStyle='rgba(255,255,255,.05)';for(let i=0;i<90;i++){c.beginPath();c.ellipse(r()*W,r()*h,2+r()*9,1+r()*3,0,0,TAU);c.fill();}
  c.fillStyle='rgba(0,8,30,.5)';c.fillRect(6.5*T,den.y*T-6,6*T,T+12);
  const w=(x,y)=>y>=0&&y<ROWS&&x>=0&&x<COLS&&grid[y][x]==='#',stone=reef.style==='stone',segs=[];
  for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){if(!w(x,y))continue;let any=false;if(w(x+1,y))segs.push([x,y,x+1,y]);if(w(x,y+1))segs.push([x,y,x,y+1]);any=w(x+1,y)||w(x-1,y)||w(x,y+1)||w(x,y-1);if(!any)segs.push([x,y,x+.01,y]);}
  const lay=(wd,col,ox,oy)=>{c.lineCap=stone?'square':'round';c.lineWidth=wd;c.strokeStyle=col;c.beginPath();for(const [x,y,a,b] of segs){c.moveTo(px(x)+ox,px(y)+oy);c.lineTo(px(a)+ox,px(b)+oy);}c.stroke();};
  // solid rock right out to the edge of the picture, except at the side gate
  c.fillStyle=reef.wall[0];c.fillRect(0,0,W,9);c.fillRect(0,h-9,W,9);for(let y=0;y<ROWS;y++)for(const x of [0,COLS-1])if(w(x,y))c.fillRect(x?W-9:0,y*T,9,T);
  if(reef.dark)lay(24,'rgba(130,100,255,.16)',0,0);
  lay(15,'rgba(0,10,40,.35)',1,5);lay(15,reef.wall[0],0,2);lay(12.5,reef.wall[1],0,0);lay(stone?3:3.5,reef.wall[2],stone?0:-2,-3);
  if(stone){c.strokeStyle='rgba(70,48,16,.55)';c.lineWidth=1.2;c.beginPath();for(const [x,y,a,b] of segs){const mx=(px(x)+px(a))/2,my=(px(y)+px(b))/2;if(a>x+.5){c.moveTo(mx,my-6);c.lineTo(mx,my+6);}else if(b>y){c.moveTo(mx-6,my);c.lineTo(mx+6,my);}}c.stroke();}
  else{for(const [x,y,a,b] of segs)for(let i=0;i<3;i++){const t=r();c.fillStyle=i%2?reef.wall[2]:reef.wall[0];c.globalAlpha=.55;c.beginPath();c.arc(px(x+(a-x)*t)+(r()-.5)*8,px(y+(b-y)*t)+(r()-.5)*7,1+r()*1.1,0,TAU);c.fill();}c.globalAlpha=1;}
  for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++)if(w(x,y)&&r()<.13)deco(c,reef.deco[Math.floor(r()*reef.deco.length)],px(x),px(y),r,reef.wall);
  return cv;}

 // ---------- drawing the cast ----------
 function eye(c,x,y,r,dx,dy,wide){c.fillStyle='#fff';c.beginPath();c.arc(x,y,r,0,TAU);c.fill();c.fillStyle='#14213d';c.beginPath();c.arc(x+dx*r*.4,y+dy*r*.4,r*(wide?.35:.55),0,TAU);c.fill();}
 // the puffer fish: s = size in pixels, big 0..1 = how puffed up, open 0..1 = mouth
 function puffer(c,x,y,s,o={}){const big=o.big||0,r=s*(1+big*.42),t=o.t||0,col=o.col||'#ff9f3f';c.save();c.translate(x,y);c.scale(o.face||1,1);c.rotate(o.rot||0);
  const flap=Math.sin(t*16)*.35;
  c.fillStyle='#ffcf5a';c.beginPath();c.moveTo(-r*.8,0);c.lineTo(-r*1.45,-r*(.5+flap*.5));c.quadraticCurveTo(-r*1.2,0,-r*1.45,r*(.5-flap*.5));c.closePath();c.fill();
  c.beginPath();c.moveTo(-r*.35,-r*.8);c.quadraticCurveTo(-r*.3,-r*1.35,r*.25,-r*.9);c.fill();
  if(big>.05){c.fillStyle='#fff3cf';for(let i=0;i<14;i++){const a=i*TAU/14+.1;if(Math.abs(Math.sin(a/2))<.2)continue;const q=r*(1+.38*big);c.beginPath();c.moveTo(Math.cos(a-.11)*r*.95,Math.sin(a-.11)*r*.92);c.lineTo(Math.cos(a)*q,Math.sin(a)*q);c.lineTo(Math.cos(a+.11)*r*.95,Math.sin(a+.11)*r*.92);c.fill();}}
  c.fillStyle=col;c.beginPath();c.ellipse(0,0,r,r*.92,0,0,TAU);c.fill();
  c.save();c.clip();c.fillStyle='#fff3dc';c.beginPath();c.ellipse(r*.1,r*.75,r*1.05,r*.62,0,0,TAU);c.fill();
  c.fillStyle='rgba(150,60,10,.5)';for(const [a,b,q] of [[-.5,-.5,.15],[-.1,-.68,.12],[-.7,-.05,.12],[-.28,-.2,.1]]){c.beginPath();c.arc(a*r,b*r,q*r,0,TAU);c.fill();}c.restore();
  c.fillStyle='#ffcf5a';c.save();c.translate(-r*.2,r*.18);c.rotate(.4+flap);c.beginPath();c.ellipse(-r*.2,0,r*.34,r*.18,0,0,TAU);c.fill();c.restore();
  const m=o.open||0;c.fillStyle='#7a1f2b';c.beginPath();c.ellipse(r*.86,r*.14,r*(.12+m*.12),r*(.09+m*.26),0,0,TAU);c.fill();
  eye(c,r*.42,-r*.26,r*.3,.6,0);
  if(o.hurt){c.strokeStyle='#14213d';c.lineWidth=1.5;c.beginPath();c.moveTo(r*.2,-r*.45);c.lineTo(r*.62,-r*.08);c.moveTo(r*.62,-r*.45);c.lineTo(r*.2,-r*.08);c.stroke();}
  c.restore();}
 // the four hunters; m = 'scared' (pale, wide eyes) | 'blink' | undefined
 function foe(c,id,x,y,t,dx,dy,m,zap){const base=FOES.find(f=>f.id===id).col,col=m==='scared'?'#9fc4e8':m==='blink'?'#fff':base,dk=m?'#5d86b8':{crab:'#b32a22',eel:'#6f9a1a',jelly:'#c254b4',octo:'#6848c8'}[id],wide=!!m,w=Math.sin(t*10);c.save();c.translate(x,y);if(m)c.translate(Math.sin(t*50)*.7,0);c.lineCap='round';c.lineJoin='round';
  if(id==='crab'){c.strokeStyle=dk;c.lineWidth=2.4;for(const s of [-1,1])for(let i=0;i<3;i++){const q=i*4-1+w*(i%2?1.5:-1.5);c.beginPath();c.moveTo(s*7,2+i*2);c.lineTo(s*13,q+1);c.lineTo(s*14,q+7);c.stroke();}
   c.fillStyle=col;for(const s of [-1,1]){c.save();c.translate(s*11,-8+w*s);c.rotate(s*.5);c.beginPath();c.moveTo(0,0);c.arc(0,0,5.4,-Math.PI/2+.45,-Math.PI/2-.45+TAU);c.closePath();c.fill();c.restore();}
   c.beginPath();c.ellipse(0,2,11,8.5,0,0,TAU);c.fill();c.fillStyle=dk;c.beginPath();c.ellipse(0,6,6,1.6,0,0,TAU);c.fill();eye(c,-4,-5,3.6,dx,dy,wide);eye(c,4,-5,3.6,dx,dy,wide);}
  else if(id==='eel'){const f=dx||1;if(!dx&&dy)c.rotate(dy*Math.PI/2);else c.scale(f,1);const P=[];for(let i=0;i<=9;i++)P.push([7-i*2.9,Math.sin(t*12-i*.8)*(i*.45)]);const ln=(wd,cl)=>{c.strokeStyle=cl;c.lineWidth=wd;c.beginPath();P.forEach(p=>c.lineTo(...p));c.stroke();};
   if(zap>0){ln(18,'rgba(255,255,140,.35)');}ln(11,dk);ln(8.5,col);c.fillStyle=col;c.beginPath();c.ellipse(8,0,7.5,6.6,0,0,TAU);c.fill();c.strokeStyle='rgba(30,50,0,.4)';c.lineWidth=1.6;for(let i=3;i<9;i+=2){c.beginPath();c.moveTo(P[i][0],P[i][1]-3.5);c.lineTo(P[i][0]-1,P[i][1]+3.5);c.stroke();}
   eye(c,9,-3,3.3,.6,0,wide);c.strokeStyle='#26340a';c.lineWidth=1.3;c.beginPath();c.moveTo(10,3.2);c.lineTo(14.5,2);c.stroke();
   if(zap>0){c.strokeStyle='#fffbc0';c.lineWidth=1.6;for(let k=0;k<3;k++){const a=t*20+k*2;c.beginPath();c.moveTo(Math.cos(a)*10,Math.sin(a)*9);c.lineTo(Math.cos(a+.3)*14,Math.sin(a+.3)*13);c.lineTo(Math.cos(a+.1)*18,Math.sin(a+.1)*16);c.stroke();}}}
  else if(id==='jelly'){const p=1+Math.sin(t*6)*.08;c.strokeStyle=dk;c.lineWidth=2;for(let i=-2;i<3;i++){c.beginPath();c.moveTo(i*4,3);c.quadraticCurveTo(i*4+Math.sin(t*7+i)*4,8,i*4.4+Math.sin(t*7+i+1)*3,14);c.stroke();}
   c.fillStyle=col;c.beginPath();c.arc(0,1,11.5*p,Math.PI,0);for(let i=0;i<4;i++){const a=11.5*p*(1-i*.5);c.quadraticCurveTo(a-2.9,6,a-5.75*p,1);}c.fill();c.fillStyle='rgba(255,255,255,.45)';c.beginPath();c.ellipse(-5,-6,3,1.8,-.6,0,TAU);c.fill();eye(c,-4,-1.5,3.2,dx,dy,wide);eye(c,4,-1.5,3.2,dx,dy,wide);}
  else{c.strokeStyle=dk;c.lineWidth=4;for(let i=0;i<4;i++){const q=-9+i*6;c.beginPath();c.moveTo(q*.6,4);c.quadraticCurveTo(q*1.1,9,q*1.25+Math.sin(t*8+i*1.6)*3,13);c.stroke();}
   c.fillStyle=col;c.beginPath();c.ellipse(0,-3,10,11,0,0,TAU);c.fill();c.fillStyle='rgba(255,255,255,.28)';c.beginPath();c.ellipse(-4,-10,3,2,-.5,0,TAU);c.fill();eye(c,-4,-1,3.6,dx,dy,wide);eye(c,4,-1,3.6,dx,dy,wide);}
  if(wide){c.fillStyle='#14213d';if(id!=='eel'){c.beginPath();c.ellipse(0,id==='crab'?4:5,1.8,2.2,0,0,TAU);c.fill();}}
  c.restore();}
 function bubble(c,x,y,r){c.fillStyle='rgba(200,245,255,.18)';c.strokeStyle='rgba(225,250,255,.85)';c.lineWidth=1.4;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();c.stroke();c.fillStyle='rgba(255,255,255,.8)';c.beginPath();c.ellipse(x-r*.4,y-r*.45,r*.22,r*.13,-.7,0,TAU);c.fill();}
 function speck(c,x,y,i,t){const b=Math.sin(t*3+i)*1.2;c.fillStyle='rgba(255,250,190,.25)';c.beginPath();c.arc(x,y+b,4.6,0,TAU);c.fill();c.fillStyle='#fffbd0';c.beginPath();c.arc(x,y+b,2.3,0,TAU);c.fill();}
 function pearl(c,x,y,t){const s=1+Math.sin(t*5)*.12;c.fillStyle='rgba(255,255,255,.22)';c.beginPath();c.arc(x,y,12*s,0,TAU);c.fill();c.fillStyle='#e58fb5';c.beginPath();c.arc(x,y+2,10,.05,Math.PI-.05);c.fill();c.strokeStyle='#b85a86';c.lineWidth=1.2;for(let i=-1;i<2;i++){c.beginPath();c.moveTo(x+i*3,y+4);c.lineTo(x+i*5,y+10);c.stroke();}
  c.fillStyle='#fff';c.beginPath();c.arc(x,y-1,6,0,TAU);c.fill();c.fillStyle='#cfe3ff';c.beginPath();c.arc(x+1.6,y+.8,3.4,0,TAU);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(x-1.4,y-2.6,2.6,0,TAU);c.fill();}
 function prize(c,k,x,y){c.save();c.translate(x,y);if(k===0){c.fillStyle='#8a5527';c.fillRect(-10,-2,20,10);c.beginPath();c.arc(0,-2,10,Math.PI,0);c.fill();c.fillStyle='#ffd34d';c.fillRect(-10,-3,20,2.4);c.fillRect(-2.5,-5,5,7);c.fillRect(-7.5,-9,2,17);c.fillRect(5.5,-9,2,17);}
  else if(k===1){c.fillStyle='#ffd34d';c.beginPath();c.moveTo(-10,7);c.lineTo(-11,-7);c.lineTo(-5,-1);c.lineTo(0,-10);c.lineTo(5,-1);c.lineTo(11,-7);c.lineTo(10,7);c.fill();c.fillStyle='#ff4f7a';for(const q of [-5,0,5]){c.beginPath();c.arc(q,3.5,1.8,0,TAU);c.fill();}}
  else{c.fillStyle='#5cf0d0';c.beginPath();c.moveTo(-10,-3);c.lineTo(-5,-9);c.lineTo(5,-9);c.lineTo(10,-3);c.lineTo(0,10);c.fill();c.fillStyle='rgba(255,255,255,.55)';c.beginPath();c.moveTo(-10,-3);c.lineTo(-5,-9);c.lineTo(-3,-3);c.lineTo(0,10);c.fill();}c.restore();}
 // things that swim through the side gate are drawn on both edges while they cross
 const both=(x,f)=>{f(px(x));if(x<.5)f(px(x+COLS));if(x>COLS-1.5)f(px(x-COLS));};
 G.render=ctx=>{ctx.fillStyle='#04101f';ctx.fillRect(0,0,W,H);
  Retro.text(ctx,String(G.score),10,8,2,'#fff');Retro.text(ctx,`BEST ${Math.max(G.score,env.hi())}`,W-10,12,1,'#9fdcff','right');Retro.text(ctx,reef.name,W/2+16,12,1,reef.wall[2],'center');
  if(!bg)bg=paint();
  ctx.save();ctx.translate(0,OY);ctx.beginPath();ctx.rect(0,0,W,ROWS*T);ctx.clip();ctx.drawImage(bg,0,0,W,ROWS*T);
  for(let i=0;i<4;i++){const x=(i*140+Math.sin(time*.25+i)*40)-30;ctx.fillStyle=`rgba(255,255,255,${(reef.dark?.018:.05)+Math.sin(time*.8+i*2)*.015})`;ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+46,0);ctx.lineTo(x+130,ROWS*T);ctx.lineTo(x+20,ROWS*T);ctx.fill();}
  ctx.lineCap='round';
  for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){const f=flow[y][x];if(f){ctx.save();ctx.translate(px(x),px(y));ctx.rotate(Math.atan2(f[1],f[0]));ctx.strokeStyle='rgba(190,240,255,.5)';ctx.lineWidth=2;const q=(time*2.2%1)*T-T/2;ctx.globalAlpha=1-Math.abs(q)/T*1.6;ctx.beginPath();ctx.moveTo(q-3,-8);ctx.lineTo(q+4,0);ctx.lineTo(q-3,8);ctx.stroke();ctx.restore();}
   const c=grid[y][x];if(c==='.')speck(ctx,px(x),px(y),x*3+y*5,time);else if(c==='o')pearl(ctx,px(x),px(y),time);
   else if(c==='-'){ctx.strokeStyle='#6fdc8a';ctx.lineWidth=3;for(let i=0;i<4;i++){const q=px(x)-9+i*6;ctx.beginPath();ctx.moveTo(q,y*T);ctx.quadraticCurveTo(q+Math.sin(time*3+i)*4,y*T+12,q+Math.sin(time*3+i+1)*4,y*T+T);ctx.stroke();}}}
  for(const k of ink){ctx.fillStyle=`rgba(30,10,60,${Math.min(.75,k.t*.5)})`;for(let i=0;i<5;i++){ctx.beginPath();ctx.arc(px(k.x)+Math.cos(i*1.3+time*.6)*7,px(k.y)+Math.sin(i*1.3+time*.6)*7,8,0,TAU);ctx.fill();}}
  if(treasure&&(treasure.t>2.5||Math.floor(time*7)%2))prize(ctx,treasure.kind,px(treasure.x),px(treasure.y)+Math.sin(time*4)*2);
  for(const b of babies)if(!b.with){const y=px(b.y)+Math.sin(time*2.5+b.t)*2;puffer(ctx,px(b.x),y,6,{col:b.hue,t:time,face:Math.sin(time+b.t)>0?1:-1});bubble(ctx,px(b.x),y,12);}
  const [x,y]=pos(pl),dead=deathT>0;
  crew().forEach((b,i)=>{const q=trail[Math.min(trail.length-1,6+i*6)];if(q&&!dead)both(q[0],X=>puffer(ctx,X,px(q[1])+Math.sin(time*9+i*2)*1.5,6.5,{col:b.hue,t:time+i,face}));});
  if(!dead||deathT>1.1)for(const f of foes){if(f.st==='hunt'){const [a,b]=pos(f);both(a,X=>foe(ctx,f.id,X,px(b),time+f.i,f.dx,f.dy,f.scared?(puff<1.7&&Math.floor(time*7)%2?'blink':'scared'):undefined,f.zap));}
   else{const X=px(f.x),Y=px(f.y)+Math.sin(time*4+f.i)*2;foe(ctx,f.id,X,Y,time+f.i,0,0,f.st==='bubble'?'scared':undefined,0);if(f.st==='bubble')bubble(ctx,X,Y,18);}}
  const rot=pl.dy*.95;
  if(dead){const k=1.7-deathT;ctx.globalAlpha=Math.max(0,Math.min(1,deathT*1.5));puffer(ctx,px(x)+Math.sin(k*9)*6,px(y)-k*26,12*(1-k*.25),{face,rot:k*5,hurt:true,t:time});ctx.globalAlpha=1;}
  else{const wob=puff>0&&puff<1.7?Math.sin(time*22)*.18:0;both(x,X=>puffer(ctx,X,px(y)+(pl.dx||pl.dy?0:Math.sin(time*3)*1.5),12,{face,rot,big:Math.max(0,size+wob*size),t:time,open:chomp>0?1:.15}));}
  ctx.fillStyle='rgba(220,248,255,.35)';for(let i=0;i<14;i++){const q=(i*71+time*(16+i%5*7))%(ROWS*T+20);ctx.beginPath();ctx.arc((i*83)%W+Math.sin(time*1.5+i)*6,ROWS*T+10-q,1.2+i%3*.8,0,TAU);ctx.fill();}
  fx.render(ctx);
  for(const p of pops)Retro.text(ctx,p.txt,clamp(px(p.x),44,W-44),Math.max(4,px(p.y)-22-(1-p.t)*16),p.txt.length>8?1:2,p.col,'center');
  if(readyT>0&&!banner){const t=G.level>1?`REEF ${G.level}`:'DIVE IN!',cy=ROWS*T/2-14;ctx.fillStyle='rgba(2,14,36,.72)';ctx.fillRect(0,cy-14,W,56);Retro.text(ctx,t,W/2,cy-2,3,'#ffe45e','center');Retro.text(ctx,reef.name,W/2,cy+27,1,'#fff','center');}
  ctx.restore();
  for(let i=0;i<Math.min(6,Math.max(0,G.lives-1));i++)puffer(ctx,20+i*27,H-15,8,{t:0});
  babies.forEach((b,i)=>{ctx.globalAlpha=b.with?1:.3;puffer(ctx,W-70+i*24,H-15,6.5,{col:b.hue,t:0});});ctx.globalAlpha=1;Retro.text(ctx,'BABIES',W-86,H-18,1,'#9fdcff','right');
  if(puff>0){ctx.fillStyle='rgba(255,255,255,.18)';ctx.fillRect(W/2-55,H-18,90,6);ctx.fillStyle=puff<1.7?'#ff7a5c':'#ffcf5a';ctx.fillRect(W/2-55,H-18,90*Math.min(1,puff/7.2),6);}
  drawBanner(ctx,W,H,banner);};

 const how=['FOLLOWS YOU','LUNGES!','CUTS YOU OFF','LEAVES INK'];
 const legend=FOES.map((f,i)=>({name:f.name,pts:how[i],color:f.col,draw:(c,x,y,t)=>foe(c,f.id,x,y,t+i,Math.cos(t*2)>0?1:-1,0)}));
 legend.push({name:'PLANKTON',pts:'100',color:'#fffbd0',draw:(c,x,y,t)=>{for(let i=-1;i<2;i++)speck(c,x+i*14,y,i*2,t);}},{name:'PEARL',pts:'PUFF UP!',color:'#fff',draw:(c,x,y,t)=>{const b=Math.max(0,Math.sin(t*2));pearl(c,x-20,y,t);puffer(c,x+18,y,9,{big:b,t});}});
 return Retro.intro(G,{title:'MAZE MUNCHER',color:'#ffb057',sub:'EAT UP THE REEF, LITTLE PUFFER!',tableTitle:'WHO LIVES HERE',bg:'#06304c',legend,hi:env.hi,hint:'STEER: ARROWS OR SWIPE - FIND THE 3 LOST BABIES'});}
GAMES.maze=makeMaze;
