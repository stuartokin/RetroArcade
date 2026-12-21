'use strict';
// Retro Arcade — ORIGINAL games, copied unchanged from the ApolloMaths secret arcade (Classic look).
// PRESENTATION: four ORIGINAL arcade games (inspired by classic genres; no code, art or names copied from commercial games).
// Each game: create(env) → {W,H,score,lives,level,levelName,over, update(dt,inp), render(ctx), swipe?(dx,dy), pointer?(fx)}.
// inp = {l,r,u,d,f} (held buttons). Scores are deliberately big — players like to score thousands!
const GAME_LIST=[
 {id:'invaders',name:'Invaders',icon:'👾',desc:'Defend the base — and a bonus game after every wave.'},
 {id:'maze',name:'Maze Muncher',icon:'🟡',desc:'Munch every dot. Grab a power dot to chase the monsters!'},
 {id:'meteor',name:'Meteor Storm',icon:'☄️',desc:'Rotate, thrust and blast the meteors in deep space.'},
 {id:'guardian',name:'Planet Guardian',icon:'🚀',desc:'Fly over the planet and save the colonists from the grabbers.'}];
const PADS={invaders:[['l','r'],['f']],maze:[['l','r'],['u','d']],meteor:[['l','r'],['d','u','f']],guardian:[['u','d'],['l','r','b','f']]};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const EMOJI_FONT='system-ui,"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
function drawBanner(ctx,W,H,b){if(!b)return;Retro.banner(ctx,W,H,b);}
const fmtN=n=>Math.round(n).toLocaleString('en-GB');

// =====================================================================================================
// 1. INVADERS (+ a bonus game between every wave)
// =====================================================================================================
// the child's avatar head as the player (or mascot), in a ring of their theme colour
// Standalone arcade: no player avatars, so the avatar head is never drawn (games fall back to the classic look).
function AVH(){return false;}
function makeInvaders(env){
 const W=480,H=600,cl=env.theme==='classic',G={W,H,score:0,lives:3,level:1,levelName:'Wave',over:false};
 const SPR={a:[["....XXX....","..XXXXXXX..",".XX.XXX.XX.","XXXXXXXXXXX","X.XXXXXXX.X","X.X.....X.X","...XX.XX...","..........."],["....XXX....","..XXXXXXX..",".XX.XXX.XX.","XXXXXXXXXXX","..XXXXXXX..",".X.X...X.X.","X.........X","..........."]],
  b:[["...X...X...","....X.X....","..XXXXXXX..",".XX.XXX.XX.","XXXXXXXXXXX","X.X.X.X.X.X","..X.....X..","..........."],["...X...X...","X...X.X...X","X.XXXXXXX.X","XXX.XXX.XXX","XXXXXXXXXXX",".X.X.X.X.X.","X.........X","..........."]],
  c:[["..XXXXXXX..",".XXXXXXXXX.","XX..XXX..XX","XXXXXXXXXXX",".XXX...XXX.","..X.XXX.X..",".X.......X.","..........."],["..XXXXXXX..",".XXXXXXXXX.","XX..XXX..XX","XXXXXXXXXXX",".XXX...XXX.","X..X...X..X","..X.....X..","..........."]],
  ship:["....XXXXX....","..XXXXXXXXX..",".XX.XX.XX.XX.","XXXXXXXXXXXXX","..XX..X..XX..","...X.....X..."],cannon:["......X......",".....XXX.....",".....XXX.....",".XXXXXXXXXXX.","XXXXXXXXXXXXX","XXXXXXXXXXXXX"]};
 const ROWS=['a','b','b','c','c'],PTS=[300,200,200,100,100],EMO=['👾','🤖','🤖','👽','👽'];
 const FX=Retro.fx(),MARCH=[110,98,87,82];let note=0,ufoBeep=0,t=0,ctx,p={x:W/2,inv:0},pb=null,eb=[],inv=[],dir=1,stepT=0,frame=0,ufo=null,ufoT=R(14,24),bk=[],boom=[],phase='wave',bon=null,held=false,banner={t:1.6,text:'WAVE 1',sub:'Get ready!'};
 const stars=Array.from({length:60},()=>[R(0,W),R(0,H),Math.random()]);
 const px=(spr,x,y,s,col)=>{ctx.fillStyle=col;spr.forEach((row,j)=>{for(let i=0;i<row.length;i++)if(row[i]==='X')ctx.fillRect(Math.round(x+i*s),Math.round(y+j*s),Math.ceil(s),Math.ceil(s));});};
 function bunkers(){const out=[];for(let i=0;i<4;i++){const bx=45+i*112,by=470;for(let y=0;y<8;y++)for(let x=0;x<14;x++){if(y<2&&(x<2||x>11))continue;if(y>4&&x>3&&x<10)continue;out.push({x:bx+x*4.5,y:by+y*4.5,a:true});}}return out;}
 function wave(){inv=[];const oy=78+Math.min(6,G.level-1)*10;for(let r=0;r<5;r++)for(let c=0;c<9;c++)inv.push({x:62+c*40,y:oy+r*34,r,alive:true});dir=1;stepT=0;pb=null;eb=[];}
 wave();bk=bunkers();
 const hitBunker=(x,y,r)=>{let h=false;for(const b of bk)if(b.a&&Math.abs(b.x+2-x)<r&&Math.abs(b.y+2-y)<r){b.a=false;h=true;}return h;};
 const press=inp=>{const f=inp.f&&!held;held=inp.f;return f;};
 const add=(n,x,y)=>{G.score+=n;if(bon)bon.earned+=n;boom.push({x,y,t:.8,pts:n});};
 // ---------- bonus rounds ----------
 const KINDS=['maths','meteors','ufo']; // run 4: the football penalty round is retired
 function newQ(){const t=R(0,2);let a,b,ans,txt;if(t===0){a=R(3,12);b=R(3,12);ans=a*b;txt=`${a} × ${b}`;}else if(t===1){a=R(15,79);b=R(12,59);ans=a+b;txt=`${a} + ${b}`;}else{a=R(40,99);b=R(11,a-5);ans=a-b;txt=`${a} − ${b}`;}
  const o=new Set([ans]);while(o.size<4){const d=ans+pick([-10,-2,-1,1,2,10,R(-12,12)]);if(d>0)o.add(d);}
  bon.q={txt,ans};bon.bub=[...o].sort(()=>Math.random()-.5).map((v,i)=>({v,x:70+i*112,y:R(200,330),vx:pick([-1,1])*R(40,60+G.level*6)}));}
 function startBonus(){const k=KINDS[(G.level-1)%KINDS.length];phase='bonus';bon={k,earned:0,msg:'',msgT:0,shot:null};
  if(k==='penalty')Object.assign(bon,{shots:5,goals:0,kx:W/2,kv:110+G.level*18});
  if(k==='maths'){Object.assign(bon,{left:25,qs:0});newQ();}
  if(k==='meteors')Object.assign(bon,{left:15,rocks:[],spawn:0,hits:0,flash:0});
  if(k==='ufo')Object.assign(bon,{left:15,ufos:[],spawn:0});
  banner={t:2.4,text:'BONUS ROUND!',sub:{penalty:'⚽ Penalty shoot-out — 5 kicks',maths:'🧮 Maths blast — shoot the right answer',meteors:'☄️ Meteor shower — dodge for 15 seconds',ufo:'🛸 UFO hunt — 15 seconds'}[k]};}
 function endBonus(){if(bon.k==='meteors'){const e=Math.max(0,7500-bon.hits*1500);G.score+=e;bon.earned+=e;}
  const e=bon.earned;banner={t:2.6,text:`BONUS +${fmtN(e)}`,sub:`Wave ${G.level+1} — get ready!`,then:()=>{G.level++;phase='wave';bon=null;wave();bk=bunkers();}};}
 function updBonus(dt,inp){p.x=clamp(p.x+(inp.r-inp.l)*260*dt,22,W-22);if(bon.msgT>0)bon.msgT-=dt;const fire=press(inp);
  if(bon.k==='penalty'){bon.kx+=bon.kv*dt;if(bon.kx>W/2+85||bon.kx<W/2-85)bon.kv*=-1;
   if(fire&&!bon.shot&&bon.shots>0){bon.shot={x:p.x,y:H-90};bon.shots--;env.beep(500,.08,'triangle',.04,1.5);}
   if(bon.shot){bon.shot.y-=520*dt;if(bon.shot.y<=112){const x=bon.shot.x;bon.shot=null;bon.msgT=1.1;
    if(Math.abs(x-bon.kx)<30){bon.msg='SAVED! 🧤';env.beep(120,.3,'sawtooth',.05,.5);}else if(Math.abs(x-W/2)<100){bon.goals++;const n=2000*bon.goals;add(n,x,100);bon.msg=`GOAL! ⚽ +${fmtN(n)}`;env.beep(880,.35,'triangle',.06,1.6);}else{bon.msg='Wide! 😬';}}}
   if(bon.shots===0&&!bon.shot&&bon.msgT<=0)endBonus();}
  else if(bon.k==='maths'){bon.left-=dt;for(const b of bon.bub){b.x+=b.vx*dt;if(b.x<40||b.x>W-40)b.vx*=-1;}
   if(fire&&!bon.shot){bon.shot={x:p.x,y:H-80};env.beep(880,.06,'square',.03,.5);}
   if(bon.shot){bon.shot.y-=520*dt;const hit=bon.bub.find(b=>Math.hypot(b.x-bon.shot.x,b.y-bon.shot.y)<30);
    if(hit){bon.shot=null;if(hit.v===bon.q.ans){bon.qs++;add(3000,hit.x,hit.y);bon.msg='✅ Correct! +3,000';bon.msgT=1;env.beep(1000,.25,'triangle',.06,1.5);if(bon.qs>=3)endBonus();else newQ();}
     else{bon.bub=bon.bub.filter(b=>b!==hit);bon.msg='❌ Not that one!';bon.msgT=1;env.beep(150,.2,'sawtooth',.05,.6);}}
    else if(bon.shot&&bon.shot.y<0)bon.shot=null;}
   if(bon.left<=0&&phase==='bonus'&&!banner)endBonus();}
  else if(bon.k==='meteors'){bon.left-=dt;bon.spawn-=dt;if(bon.flash>0)bon.flash-=dt;
   if(bon.spawn<=0){bon.spawn=Math.max(.16,.38-G.level*.02);bon.rocks.push({x:R(10,W-10),y:-20,vy:R(160,260)+G.level*10,vx:R(-40,40),r:R(10,22)});}
   for(const r of bon.rocks){r.y+=r.vy*dt;r.x+=r.vx*dt;}
   bon.rocks=bon.rocks.filter(r=>{if(r.y>H+30)return false;if(Math.abs(r.x-p.x)<r.r+14&&Math.abs(r.y-(H-50))<r.r+16){bon.hits++;bon.flash=.4;env.beep(80,.3,'sawtooth',.06,.5);return false;}return true;});
   if(bon.left<=0)endBonus();}
  else if(bon.k==='ufo'){bon.left-=dt;bon.spawn-=dt;if(bon.spawn<=0){bon.spawn=.75;const L=Math.random()<.5;bon.ufos.push({x:L?-30:W+30,y:R(70,330),v:(L?1:-1)*R(110,190+G.level*8)});}
   for(const u of bon.ufos)u.x+=u.v*dt;bon.ufos=bon.ufos.filter(u=>u.x>-40&&u.x<W+40);
   if(fire&&!bon.shot){bon.shot={x:p.x,y:H-80};env.beep(880,.06,'square',.03,.5);}
   if(bon.shot){bon.shot.y-=560*dt;const hit=bon.ufos.find(u=>Math.abs(u.x-bon.shot.x)<24&&Math.abs(u.y-bon.shot.y)<14);if(hit){bon.ufos=bon.ufos.filter(u=>u!==hit);add(1000,hit.x,hit.y);bon.shot=null;env.beep(1200,.15,'triangle',.05,.5);}else if(bon.shot.y<0)bon.shot=null;}
   if(bon.left<=0)endBonus();}
  boom.forEach(b=>b.t-=dt);boom=boom.filter(b=>b.t>0);}
 // ---------- normal waves ----------
 function updWave(dt,inp){p.x=clamp(p.x+(inp.r-inp.l)*230*dt,22,W-22);if(p.inv>0)p.inv-=dt;
  if(inp.f&&!pb){pb={x:p.x,y:H-72};env.beep(880,.07,'square',.03,.4);}
  if(pb){pb.y-=470*dt;if(pb.y<30)pb=null;else if(hitBunker(pb.x,pb.y,6))pb=null;
   else{for(const v of inv)if(v.alive&&Math.abs(v.x-pb.x)<15&&Math.abs(v.y-pb.y)<13){v.alive=false;add(PTS[v.r]*G.level,v.x,v.y);pb=null;env.beep(160,.12,'sawtooth',.04,.3);env.noise(.18,.05,1800);FX.burst(v.x,v.y,cl?['#fff',v.r===0?'#ff5ad8':v.r<3?'#64d9f5':'#fff']:['#ffe45e','#ff8a1c','#fff'],16,160,.5,3);break;}
    if(pb&&ufo&&Math.abs(ufo.x-pb.x)<22&&Math.abs(48-pb.y)<12){add(pick([500,1000,1500,3000])*G.level,ufo.x,48);FX.burst(ufo.x,48,['#ff3b3b','#ffe45e','#fff'],34,220,.8,3);FX.shake(6);env.noise(.5,.08,900);ufo=null;pb=null;env.beep(1200,.25,'triangle',.05,.5);}}}
  const alive=inv.filter(v=>v.alive),n=alive.length;
  if(!n){const b=1000*G.level;G.score+=b;banner={t:2,text:`WAVE ${G.level} CLEAR!`,sub:`+${fmtN(b)} bonus`,then:startBonus};env.beep(660,.3,'triangle',.05,2);return;}
  const interval=Math.max(.05,(0.62-(G.level-1)*.05)*(0.15+0.85*n/45));stepT+=dt;
  if(stepT>=interval){stepT=0;frame^=1;const edge=alive.some(v=>v.x+dir*9>W-18||v.x+dir*9<18);if(edge){dir*=-1;alive.forEach(v=>v.y+=16);}else alive.forEach(v=>v.x+=dir*9);env.beep(MARCH[note++%4],.07,'square',.035);for(const v of alive)hitBunker(v.x,v.y+10,14);}
  if(alive.some(v=>v.y>H-105))G.lives=0;
  if(eb.length<2+Math.min(4,G.level)&&Math.random()<dt*(0.8+G.level*0.2)){const cols={};for(const v of alive)if(!cols[v.x]||cols[v.x].y<v.y)cols[v.x]=v;const s=pick(Object.values(cols));eb.push({x:s.x,y:s.y+12,vy:170+G.level*14});}
  for(const b of eb)b.y+=b.vy*dt;
  eb=eb.filter(b=>{if(b.y>H)return false;if(hitBunker(b.x,b.y,6))return false;if(p.inv<=0&&Math.abs(b.x-p.x)<20&&b.y>H-64&&b.y<H-30){G.lives--;p.inv=1.6;boom.push({x:p.x,y:H-48,t:.5});env.beep(70,.4,'sawtooth',.06,.5);env.noise(.8,.1,700);FX.burst(p.x,H-48,cl?['#3cff6a','#fff']:['#e51c35','#fff','#ffe45e'],50,240,1.1,3);FX.shake(12);return false;}return true;});
  ufoT-=dt;if(ufo){ufoBeep-=dt;if(ufoBeep<=0){ufoBeep=.12;env.beep(Math.floor(t*8)%2?620:720,.1,'triangle',.018);}}if(!ufo&&ufoT<=0){const L=Math.random()<.5;ufo={x:L?-30:W+30,v:L?95:-95};}if(ufo){ufo.x+=ufo.v*dt;if(ufo.x<-40||ufo.x>W+40){ufo=null;ufoT=R(16,28);}}
  boom.forEach(b=>b.t-=dt);boom=boom.filter(b=>b.t>0);if(G.lives<=0)G.over=true;}
 G.update=(dt,inp)=>{t+=dt;FX.update(dt);if(banner){banner.t-=dt;if(banner.t<=0){const f=banner.then;banner=null;if(f)f();}return;}if(phase==='wave')updWave(dt,inp);else updBonus(dt,inp);};
 G.pointer=fx=>{p.x=clamp(fx*W,22,W-22);};
 G._clear=()=>inv.forEach(v=>v.alive=false);G._phase=()=>phase+(bon?':'+bon.k:'');
 function drawPlayer(){const blink=p.inv>0&&Math.floor(p.inv*10)%2===0;if(blink)return;if(cl)px(SPR.cannon,p.x-16,H-58,2.5,'#3cff6a');else if(env.avatar&&env.avatar.complete)ctx.drawImage(env.avatar,p.x-24,H-82,48,60);else{ctx.font=`32px ${EMOJI_FONT}`;ctx.fillText('🧍',p.x,H-50);}}
 const shotDraw=s=>{if(!s)return;if(cl){ctx.fillStyle='#fff';ctx.fillRect(s.x-1,s.y-8,3,12);}else{ctx.font=`16px ${EMOJI_FONT}`;ctx.fillText(env.themeEm||'⚽',s.x,s.y);}};
 G.render=c=>{ctx=c;const[ox,oy]=FX.offset();ctx.save();ctx.translate(ox,oy);ctx.textAlign='center';ctx.textBaseline='middle';
  const bg=phase==='bonus'&&bon&&bon.k==='penalty'?(cl?'#000':'#1f7a34'):(cl?'#000':'#0b1236');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
  if(!cl&&!(phase==='bonus'&&bon&&bon.k==='penalty'))for(const[x,y,b]of stars){ctx.fillStyle=`rgba(255,255,255,${.3+b*.7})`;ctx.fillRect(x,y,b>.8?2:1,b>.8?2:1);}
  if(phase==='wave'){
   for(const v of inv)if(v.alive){if(cl)px(SPR[ROWS[v.r]][frame],v.x-13,v.y-10,2.4,v.r===0?'#ff5ad8':v.r<3?'#64d9f5':'#fff');else{ctx.font=`26px ${EMOJI_FONT}`;ctx.fillText(EMO[v.r],v.x,v.y+(frame?1:-1));}}
   ctx.fillStyle=cl?'#3cff6a':'#64d9f5';for(const b of bk)if(b.a)ctx.fillRect(b.x,b.y,4.6,4.6);
   if(ufo){if(cl)px(SPR.ship,ufo.x-16,40,2.5,'#ff3b3b');else{ctx.font=`28px ${EMOJI_FONT}`;ctx.fillText('🛸',ufo.x,48);}}
   shotDraw(pb);ctx.strokeStyle=cl?'#fff':'#ff5a5a';ctx.lineWidth=2.5;for(const b of eb){ctx.beginPath();ctx.moveTo(b.x,b.y-10);ctx.lineTo(b.x+3,b.y-5);ctx.lineTo(b.x-3,b.y);ctx.lineTo(b.x,b.y+4);ctx.stroke();}}
  else if(bon){const k=bon.k;ctx.font=`bold 16px monospace`;ctx.fillStyle=cl?'#3cff6a':'#fff';
   if(k==='penalty'){ctx.strokeStyle='#fff';ctx.lineWidth=4;ctx.strokeRect(W/2-100,40,200,72);ctx.lineWidth=1;ctx.strokeStyle='rgba(255,255,255,.35)';for(let x=W/2-90;x<W/2+100;x+=14){ctx.beginPath();ctx.moveTo(x,40);ctx.lineTo(x,112);ctx.stroke();}
    ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.strokeRect(W/2-170,40,340,150);ctx.beginPath();ctx.arc(W/2,190,50,0,Math.PI);ctx.stroke();
    if(cl){ctx.fillStyle='#ffe45e';ctx.fillRect(bon.kx-22,92,44,22);}else{ctx.font=`34px ${EMOJI_FONT}`;ctx.fillText('🧤',bon.kx,102);}
    if(bon.shot){if(cl){ctx.fillStyle='#fff';ctx.fillRect(bon.shot.x-5,bon.shot.y-5,10,10);}else{ctx.font=`22px ${EMOJI_FONT}`;ctx.fillText(env.themeEm||'⚽',bon.shot.x,bon.shot.y);}}
    ctx.fillStyle='#fff';ctx.font='bold 16px monospace';ctx.fillText(`Kicks left: ${bon.shots}   Goals: ${bon.goals}`,W/2,240);}
   if(k==='maths'){ctx.fillStyle='#ffe45e';ctx.font='bold 34px monospace';ctx.fillText(`${bon.q.txt} = ?`,W/2,110);ctx.font='bold 14px monospace';ctx.fillStyle='#fff';ctx.fillText(`Question ${bon.qs+1} of 3 · ${Math.ceil(bon.left)}s`,W/2,148);
    for(const b of bon.bub){ctx.beginPath();ctx.arc(b.x,b.y,28,0,Math.PI*2);ctx.fillStyle=cl?'#000':'#2457d6';ctx.fill();ctx.lineWidth=3;ctx.strokeStyle=cl?'#3cff6a':'#64d9f5';ctx.stroke();ctx.fillStyle='#fff';ctx.font='bold 18px monospace';ctx.fillText(b.v,b.x,b.y+1);}shotDraw(bon.shot);}
   if(k==='meteors'){for(const r of bon.rocks){if(cl){ctx.fillStyle='#aaa';ctx.fillRect(r.x-r.r/1.4,r.y-r.r/1.4,r.r*1.4,r.r*1.4);}else{ctx.font=`${Math.round(r.r*2)}px ${EMOJI_FONT}`;ctx.fillText('☄️',r.x,r.y);}}ctx.fillStyle='#fff';ctx.font='bold 16px monospace';ctx.fillText(`Dodge! ${Math.ceil(bon.left)}s · hits: ${bon.hits}`,W/2,30);if(bon.flash>0){ctx.fillStyle='rgba(255,0,0,.25)';ctx.fillRect(0,0,W,H);}}
   if(k==='ufo'){for(const u of bon.ufos){if(cl)px(SPR.ship,u.x-16,u.y-8,2.5,'#ff3b3b');else{ctx.font=`28px ${EMOJI_FONT}`;ctx.fillText('🛸',u.x,u.y);}}shotDraw(bon.shot);ctx.fillStyle='#fff';ctx.font='bold 16px monospace';ctx.fillText(`UFO hunt! ${Math.ceil(bon.left)}s`,W/2,30);}
   if(bon.msgT>0){ctx.font=`bold 26px ${EMOJI_FONT}`;ctx.fillStyle='#ffe45e';ctx.fillText(bon.msg,W/2,H/2+20);}}
  drawPlayer();
  for(const b of boom){ctx.globalAlpha=Math.min(1,b.t*2);ctx.fillStyle='#ffe45e';ctx.font='bold 15px monospace';ctx.fillText(b.pts?'+'+fmtN(b.pts):'✶',b.x,b.y-(.8-b.t)*30);ctx.globalAlpha=1;}
  if(!cl&&phase!=='bonus'){ctx.fillStyle='#2f9a4a';ctx.fillRect(0,H-22,W,22);}else if(cl){ctx.fillStyle='#3cff6a';ctx.fillRect(0,H-20,W,2);}
  FX.render(ctx);ctx.restore();
  // classic arcade HUD in pixel letters
  Retro.text(ctx,'SCORE',12,6,1,cl?'#fff':'#9aa3c7');Retro.text(ctx,String(G.score).padStart(6,'0'),12,16,2,cl?'#fff':'#ffe45e');
  Retro.text(ctx,'HI-SCORE',W-12,6,1,cl?'#fff':'#9aa3c7','right');Retro.text(ctx,String(Math.max(G.score,env.hi())).padStart(6,'0'),W-12,16,2,cl?'#3cff6a':'#3fe0ff','right');
  if(phase==='wave'){Retro.text(ctx,String(Math.max(0,G.lives)),10,H-14,2,cl?'#3cff6a':'#fff');for(let i=0;i<Math.max(0,G.lives-1);i++){if(cl)px(SPR.cannon,30+i*34,H-16,2,'#3cff6a');else{ctx.font=`14px ${EMOJI_FONT}`;ctx.fillText(env.themeEm||'⚽',42+i*22,H-10);}}}
  drawBanner(ctx,W,H,banner);};
 const legend=[{k:'ship',name:'MYSTERY',pts:'?',col:'#ff3b3b'},{k:'a',name:'',pts:'300',col:'#ff5ad8',r:0},{k:'b',name:'',pts:'200',col:'#64d9f5',r:1},{k:'c',name:'',pts:'100',col:'#fff',r:3}].map(e=>({name:e.name||'POINTS',pts:e.pts,color:cl?e.col:'#ffe45e',draw:(c2,x,y,tt)=>{ctx=c2;if(cl){const sp=e.k==='ship'?SPR.ship:SPR[e.k][Math.floor(tt*2)%2];px(sp,x-sp[0].length*1.5,y-10,3,e.col);}else{c2.font=`30px ${EMOJI_FONT}`;c2.textAlign='center';c2.textBaseline='middle';c2.fillText(e.k==='ship'?'🛸':EMO[e.r],x,y);}}}));
 return Retro.intro(G,{title:cl?'SPACE RAIDERS':'PITCH INVADERS',color:cl?'#3cff6a':'#ffe45e',sub:cl?'DEFEND THE BASE':'DEFEND THE PITCH',tableTitle:'SCORE ADVANCE TABLE',legend,stars:!cl,hi:env.hi,hint:'ARROWS MOVE - SPACE FIRE - BONUS GAME AFTER EVERY WAVE',onStart:()=>env.beep(330,.3,'square',.05,2)});}

// =====================================================================================================
// 2. MAZE MUNCHER (original maze)
// =====================================================================================================
const MAZE=["###################","#o.......#.......o#","#.##.###.#.###.##.#","#.................#","#.##.#.#####.#.##.#","#....#...#...#....#","####.###.#.###.####","####.#.......#.####","####.#.##-##.#.####",".....#.#GGG#.#.....","####.#.#####.#.####","####.#.......#.####","####.#.#####.#.####","#........#........#","#.##.###.#.###.##.#","#o.#.....P.....#.o#","##.#.#.#####.#.#.##","#....#...#...#....#","#.######.#.######.#","#.................#","###################"];
function makeMaze(env){
 const COLS=MAZE[0].length,ROWS=MAZE.length,T=24,OY=30,W=COLS*T,H=ROWS*T+OY+30,G={W,H,score:0,lives:3,level:1,levelName:'Level',over:false};const NAMES=['ROCKET','BUBBLES','FROSTY','TANGO'];
 const DIRS=[[1,0],[-1,0],[0,1],[0,-1]],COL=['#ff3b3b','#ff8ad8','#3fe0ff','#ffb347'];
 let grid,dots,pl,gh,fright=0,chain=0,fruit=null,eaten=0,mouth=0,banner=null,readyT=2.2,freezeT=0,popup=null,deathT=0,time=0,want=[-1,0];
 const at=(x,y)=>{if(y<0||y>=ROWS)return'#';return grid[y][(x+COLS)%COLS];};
 const wall=(x,y,door)=>{const c=at(x,y);return c==='#'||(c==='-'&&!door);};
 function placeActors(){pl={tx:9,ty:15,dx:0,dy:0,p:0};gh=COL.map((c,i)=>({tx:i===0?9:7+i,ty:i===0?7:9,dx:i===0?-1:0,dy:0,p:0,c,state:i===0?'chase':'pen',rel:i*3/Math.min(2,1+G.level*.2),fr:false}));fright=0;}
 function newLevel(){grid=MAZE.map(r=>r.split('').map(c=>c==='P'||c==='G'?(c==='P'?' ':' '):c));dots=0;for(const r of grid)for(const c of r)if(c==='.'||c==='o')dots++;eaten=0;fruit=null;placeActors();time=0;}
 newLevel();
 const dist2=(a,b,x,y)=>(a-x)**2+(b-y)**2;
 function levelClear(){const b=10000*G.level;G.score+=b;banner={t:2.4,text:`LEVEL ${G.level} CLEAR!`,sub:`+${fmtN(b)} bonus`,then:()=>{G.level++;newLevel();readyT=2;}};}
 function eat(x,y){const c=grid[y][x];if(c==='.'||c==='o'){grid[y][x]=' ';dots--;eaten++;if(c==='.'){G.score+=100;env.beep(eaten%2?520:390,.05,'triangle',.035);}else{G.score+=500;fright=Math.max(2.5,7-G.level*.6);chain=0;gh.forEach(g=>{if(g.state==='chase'){g.fr=true;g.dx=-g.dx;g.dy=-g.dy;}});env.beep(300,.3,'triangle',.05,2);}
  if(eaten===40||eaten===120)fruit={t:9};if(dots===0)levelClear();}
  if(fruit&&x===9&&y===15){G.score+=5000*G.level;fruit=null;env.beep(900,.3,'triangle',.06,1.5);}}
 function decidePlayer(e){if(!wall(e.tx+want[0],e.ty+want[1])){e.dx=want[0];e.dy=want[1];}else if(wall(e.tx+e.dx,e.ty+e.dy)){e.dx=0;e.dy=0;}eat((e.tx+COLS)%COLS,e.ty);}
 function decideGhost(g){const door=g.state==='leave'||g.state==='eyes';
  if(g.state==='leave'&&g.tx===9&&g.ty===7)g.state='chase';if(g.state==='eyes'&&g.tx===9&&g.ty===9){g.state='leave';g.fr=false;}
  let opts=DIRS.filter(d=>!wall(g.tx+d[0],g.ty+d[1],door)&&!(d[0]===-g.dx&&d[1]===-g.dy));if(!opts.length)opts=DIRS.filter(d=>!wall(g.tx+d[0],g.ty+d[1],door));if(!opts.length){g.dx=0;g.dy=0;return;}
  let tx,ty;if(g.state==='eyes'){tx=9;ty=9;}else if(g.state==='leave'){tx=9;ty=7;}else if(g.fr||Math.random()<.18){const d=pick(opts);g.dx=d[0];g.dy=d[1];return;}
  else{const i=COL.indexOf(g.c);if(i===1){tx=pl.tx+pl.dx*4;ty=pl.ty+pl.dy*4;}else if(i===2&&time%20<6){tx=COLS;ty=ROWS;}else if(i===3&&dist2(g.tx,g.ty,pl.tx,pl.ty)<36){tx=0;ty=ROWS;}else{tx=pl.tx;ty=pl.ty;}}
  opts.sort((a,b)=>dist2(g.tx+a[0],g.ty+a[1],tx,ty)-dist2(g.tx+b[0],g.ty+b[1],tx,ty));g.dx=opts[0][0];g.dy=opts[0][1];}
 function step(e,speed,dt,decide){if(!e.dx&&!e.dy){decide(e);if(!e.dx&&!e.dy)return;}e.p+=speed*dt;let k=0;while(e.p>=1&&k++<4){e.p-=1;e.tx=(e.tx+e.dx+COLS)%COLS;e.ty+=e.dy;decide(e);if(!e.dx&&!e.dy){e.p=0;break;}}}
 const pos=e=>[e.tx+e.dx*e.p,e.ty+e.dy*e.p];
 G.update=(dt,inp)=>{if(banner){banner.t-=dt;if(banner.t<=0){const f=banner.then;banner=null;if(f)f();}return;}
  if(readyT>0){readyT-=dt;return;}if(freezeT>0){freezeT-=dt;if(freezeT<=0)popup=null;return;}
  if(deathT>0){deathT-=dt;if(deathT<=0){if(G.lives<=0)G.over=true;else{placeActors();readyT=1.6;}}return;}
  time+=dt;mouth+=dt*12;
  if(inp.l)want=[-1,0];else if(inp.r)want=[1,0];else if(inp.u)want=[0,-1];else if(inp.d)want=[0,1];
  if((pl.dx||pl.dy)&&want[0]===-pl.dx&&want[1]===-pl.dy){pl.tx=(pl.tx+pl.dx+COLS)%COLS;pl.ty+=pl.dy;pl.p=1-pl.p;pl.dx=-pl.dx;pl.dy=-pl.dy;}
  step(pl,Math.min(8.5,6.4+G.level*.25),dt,decidePlayer);
  if(fright>0){fright-=dt;if(fright<=0)gh.forEach(g=>g.fr=false);}
  if(fruit){fruit.t-=dt;if(fruit.t<=0)fruit=null;}
  for(const g of gh){if(g.state==='pen'){g.rel-=dt;if(g.rel<=0){g.state='leave';g.tx=9;g.ty=9;g.dx=0;g.dy=-1;g.p=0;}continue;}
   const sp=g.state==='eyes'?12:g.fr?3.6:Math.min(8,5.4+G.level*.3);step(g,sp,dt,decideGhost);
   const[a,b]=pos(pl),[c,d]=pos(g);if(Math.abs(a-c)<.7&&Math.abs(b-d)<.7&&g.state==='chase'){
    if(g.fr){chain++;const n=Math.min(16000,1000*2**chain);G.score+=n;g.state='eyes';g.fr=false;env.beep(1400,.2,'square',.05,.3);freezeT=.6;popup={x:c,y:d,txt:fmtN(n)};}
    else{G.lives--;deathT=1.6;env.beep(600,1.4,'triangle',.05,.15);return;}}}};
 G.swipe=(dx,dy)=>{want=Math.abs(dx)>Math.abs(dy)?[Math.sign(dx),0]:[0,Math.sign(dy)];};
 G._clear=()=>{for(const r of grid)for(let i=0;i<r.length;i++)if(r[i]==='.'||r[i]==='o')r[i]=' ';dots=0;levelClear();};G._tp=(x,y)=>{pl.tx=x;pl.ty=y;pl.p=0;pl.dx=0;pl.dy=0;};G._state=()=>({pl:{...pl},fright,gh:gh.map(g=>({tx:g.tx,ty:g.ty,state:g.state,fr:g.fr})),dots});
 function muncher(ctx,cx,cy,r,ang,m){ctx.fillStyle='#ffe45e';ctx.beginPath();ctx.moveTo(cx,cy);ctx.arc(cx,cy,r,ang+m,ang+Math.PI*2-m);ctx.closePath();ctx.fill();}
 function monster(ctx,x,y,r,col,ddx,ddy,eyesOnly,wob){if(!eyesOnly){ctx.fillStyle=col;ctx.beginPath();ctx.arc(x,y-1,r,Math.PI,0);ctx.lineTo(x+r,y+r);for(let i=0;i<4;i++)ctx.lineTo(x+r-(i+.5)*r/2,y+r-((i+wob)%2?0:4));ctx.lineTo(x-r,y+r);ctx.closePath();ctx.fill();}
  ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x-r*.4,y-r*.3,r*.36,0,Math.PI*2);ctx.arc(x+r*.4,y-r*.3,r*.36,0,Math.PI*2);ctx.fill();ctx.fillStyle='#1d2b5c';ctx.beginPath();ctx.arc(x-r*.4+ddx*r*.16,y-r*.3+ddy*r*.16,r*.18,0,Math.PI*2);ctx.arc(x+r*.4+ddx*r*.16,y-r*.3+ddy*r*.16,r*.18,0,Math.PI*2);ctx.fill();}
 const isW=(x,y)=>{if(y<0||y>=ROWS||x<0||x>=COLS)return false;return grid[y][x]==='#';};
 G.render=ctx=>{ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);
  Retro.text(ctx,'1UP',14,4,1,Math.floor(time*2)%2?'#fff':'#ff2d55');Retro.text(ctx,String(G.score),14,13,2,'#fff');Retro.text(ctx,'HIGH SCORE',W/2,4,1,'#fff','center');Retro.text(ctx,String(Math.max(G.score,env.hi())),W/2,13,2,'#fff','center');
  ctx.save();ctx.translate(0,OY);
  // neon outline walls: draw each wall edge that faces open space
  ctx.save();ctx.shadowColor='#3b6bff';ctx.shadowBlur=6;ctx.strokeStyle='#2f55ff';ctx.lineWidth=2.5;ctx.beginPath();const I=6;
  for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){if(!isW(x,y))continue;const X=x*T,Y=y*T;
   if(!isW(x,y-1)){ctx.moveTo(X+(isW(x-1,y)&&!isW(x-1,y-1)?0:I),Y+I);ctx.lineTo(X+T-(isW(x+1,y)&&!isW(x+1,y-1)?0:I),Y+I);}
   if(!isW(x,y+1)){ctx.moveTo(X+(isW(x-1,y)&&!isW(x-1,y+1)?0:I),Y+T-I);ctx.lineTo(X+T-(isW(x+1,y)&&!isW(x+1,y+1)?0:I),Y+T-I);}
   if(!isW(x-1,y)){ctx.moveTo(X+I,Y+(isW(x,y-1)&&!isW(x-1,y-1)?0:I));ctx.lineTo(X+I,Y+T-(isW(x,y+1)&&!isW(x-1,y+1)?0:I));}
   if(!isW(x+1,y)){ctx.moveTo(X+T-I,Y+(isW(x,y-1)&&!isW(x+1,y-1)?0:I));ctx.lineTo(X+T-I,Y+T-(isW(x,y+1)&&!isW(x+1,y+1)?0:I));}}
  ctx.stroke();ctx.restore();
  for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){const c=grid[y][x];if(c==='-'){ctx.fillStyle='#ff8ad8';ctx.fillRect(x*T,y*T+T/2-2,T,4);}else if(c==='.'){ctx.fillStyle='#ffd9a0';ctx.fillRect(x*T+T/2-2,y*T+T/2-2,4,4);}else if(c==='o'&&Math.floor(time*4)%2===0){ctx.fillStyle='#ffd9a0';ctx.beginPath();ctx.arc(x*T+T/2,y*T+T/2,7,0,Math.PI*2);ctx.fill();}}
  if(fruit){ctx.font=`20px ${EMOJI_FONT}`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(env.themeEm||'⚽',9*T+T/2,15*T+T/2);}
  const[px2,py2]=pos(pl),cx=px2*T+T/2,cy=py2*T+T/2,ang=Math.atan2(pl.dy||want[1],pl.dx||want[0]),m=deathT>0?Math.min(Math.PI,(1.6-deathT)*2.5):.08+Math.abs(Math.sin(mouth))*.6;
  if(!(freezeT>0))muncher(ctx,cx,cy,T/2-2,deathT>0?-Math.PI/2:ang,m);
  if(deathT<=0&&!(freezeT>0)){ctx.fillStyle='#000';ctx.beginPath();ctx.arc(cx+Math.cos(ang-1.2)*5,cy+Math.sin(ang-1.2)*5,2.2,0,Math.PI*2);ctx.fill();}if(deathT<=0&&!(freezeT>0))AVH(env,ctx,cx,cy,T+4);
  if(!(deathT>0&&deathT<1.1))for(const g of gh){const[gx,gy]=pos(g);monster(ctx,gx*T+T/2,gy*T+T/2,T/2-2,g.fr?(fright<1.6&&Math.floor(time*6)%2?'#fff':'#2340ff'):g.c,g.dx,g.dy,g.state==='eyes',Math.floor(time*8)%2);}
  if(popup)Retro.text(ctx,popup.txt,popup.x*T+T/2,popup.y*T+T/2-5,1,'#3fe0ff','center');
  if(readyT>0)Retro.text(ctx,G.level>1&&readyT>1.6?`LEVEL ${G.level}`:'READY!',W/2,11*T+5,2,'#ffe45e','center');
  ctx.restore();
  for(let i=0;i<Math.max(0,G.lives-1);i++)muncher(ctx,20+i*26,H-15,9,Math.PI,.5);
  for(let i=0;i<Math.min(7,G.level);i++){ctx.font=`16px ${EMOJI_FONT}`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(env.themeEm||'⚽',W-18-i*22,H-15);}
  drawBanner(ctx,W,H,banner);};
 const legend=NAMES.map((n,i)=>({name:n,pts:'1,000+',color:COL[i],draw:(c,x,y,tt)=>monster(c,x,y,13,COL[i],Math.cos(tt*2),0,false,Math.floor(tt*8)%2)}));
 legend.push({name:'DOT',pts:'100',color:'#ffd9a0',draw:(c,x,y)=>{c.fillStyle='#ffd9a0';c.fillRect(x-3,y-3,6,6);}},{name:'POWER DOT',pts:'500',color:'#ffd9a0',draw:(c,x,y,tt)=>{if(Math.floor(tt*4)%2)return;c.fillStyle='#ffd9a0';c.beginPath();c.arc(x,y,8,0,Math.PI*2);c.fill();}});
 return Retro.intro(G,{title:'MAZE MUNCHER',color:'#ffe45e',sub:'CHARACTER - NICKNAME',tableTitle:'MEET THE MONSTERS',legend,hi:env.hi,hint:'ARROWS OR SWIPE TO STEER - POWER DOTS TURN THE MONSTERS BLUE'});}

// =====================================================================================================
// 3. METEOR STORM (neon vector style)
// =====================================================================================================
function makeMeteor(env){
 const W=800,H=500,G={W,H,score:0,lives:3,level:1,levelName:'Level',over:false};
 let ship,bullets=[],rocks=[],parts=[],cool=0,banner={t:1.6,text:'LEVEL 1',sub:'ROTATE - THRUST - FIRE - HYPERSPACE'},nextLife=50000;
 const FX=Retro.fx();let saucers=[],sb=[],ufoT=R(12,20),beatT=1,beatHi=false,heldD=false,t=0;
 const stars=Array.from({length:120},()=>[R(0,W),R(0,H),Math.random()]);
 const rock=(x,y,size)=>{const r=[0,15,27,46][size],n=R(9,12),pts=Array.from({length:n},(_,i)=>{const a=i/n*Math.PI*2;return[Math.cos(a)*r*(0.75+Math.random()*.35),Math.sin(a)*r*(0.75+Math.random()*.35)];});const sp=(4-size)*30+R(10,40)+G.level*6,a=Math.random()*Math.PI*2;return{x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,r,size,pts,rot:0,vr:(Math.random()-.5)*2};};
 const spawnShip=()=>{ship={x:W/2,y:H/2,a:-Math.PI/2,vx:0,vy:0,inv:2.5};};
 function level(){rocks=[];for(let i=0;i<2+G.level;i++){let x,y;do{x=R(0,W);y=R(0,H);}while(Math.hypot(x-W/2,y-H/2)<160);rocks.push(rock(x,y,3));}}
 spawnShip();level();
 const wrap=o=>{o.x=(o.x+W)%W;o.y=(o.y+H)%H;};
 const burst=(x,y,c,n=14)=>{for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,s=R(40,180);parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,t:.7,c});}};
 G.update=(dt,inp)=>{t+=dt;FX.update(dt);parts.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.t-=dt;});parts=parts.filter(p=>p.t>0);
  if(banner){banner.t-=dt;if(banner.t<=0){const f=banner.then;banner=null;if(f)f();}return;}
  if(ship){ship.a+=(inp.r-inp.l)*4.2*dt;if(inp.u){ship.vx+=Math.cos(ship.a)*300*dt;ship.vy+=Math.sin(ship.a)*300*dt;if(Math.random()<.4)parts.push({x:ship.x-Math.cos(ship.a)*14,y:ship.y-Math.sin(ship.a)*14,vx:-Math.cos(ship.a)*120+R(-30,30),vy:-Math.sin(ship.a)*120+R(-30,30),t:.3,c:'#ff8a1c'});}
   if(inp.d&&!heldD){ship.x=R(40,W-40);ship.y=R(40,H-40);ship.vx=ship.vy=0;ship.inv=Math.max(ship.inv,.7);FX.burst(ship.x,ship.y,['#3fe0ff','#fff'],24,160,.6,2);env.beep(180,.4,'sine',.05,5);}heldD=inp.d;
   ship.vx*=Math.pow(.6,dt);ship.vy*=Math.pow(.6,dt);ship.x+=ship.vx*dt;ship.y+=ship.vy*dt;wrap(ship);if(ship.inv>0)ship.inv-=dt;
   cool-=dt;if(inp.f&&cool<=0&&bullets.length<6){cool=.2;bullets.push({x:ship.x+Math.cos(ship.a)*16,y:ship.y+Math.sin(ship.a)*16,vx:Math.cos(ship.a)*560+ship.vx,vy:Math.sin(ship.a)*560+ship.vy,t:1});env.beep(980,.05,'square',.025,.5);}}
  for(const b of bullets){b.x+=b.vx*dt;b.y+=b.vy*dt;b.t-=dt;wrap(b);}bullets=bullets.filter(b=>b.t>0);
  for(const r of rocks){r.x+=r.vx*dt;r.y+=r.vy*dt;r.rot+=r.vr*dt;wrap(r);}
  const born=[];rocks=rocks.filter(r=>{const hit=bullets.find(b=>Math.hypot(b.x-r.x,b.y-r.y)<r.r);if(!hit)return true;hit.t=0;G.score+=[0,2000,1000,500][r.size]*G.level;burst(r.x,r.y,'#ff8a1c');FX.burst(r.x,r.y,['#ff9a3c','#ffe45e','#fff'],8+r.size*6,140,.7,2);FX.shake(r.size*2);env.noise(.2+r.size*.12,.06+r.size*.02,500+r.size*300);if(r.size>1){born.push(rock(r.x,r.y,r.size-1),rock(r.x,r.y,r.size-1));}return false;});rocks.push(...born);
  if(ship&&ship.inv<=0&&rocks.some(r=>Math.hypot(r.x-ship.x,r.y-ship.y)<r.r+10)){burst(ship.x,ship.y,'#ffe45e',30);FX.lines(ship.x,ship.y,'#ffc94a',10);FX.shake(12);env.noise(1,.12,700);G.lives--;ship=null;if(G.lives<=0){banner={t:1.5,text:'GAME OVER',sub:'',then:()=>G.over=true};}else banner={t:1.4,text:'GET READY',sub:`${G.lives} ship${G.lives>1?'s':''} left`,then:spawnShip};}
  // ---- flying saucers ----
  ufoT-=dt;if(ufoT<=0&&!saucers.length&&!banner){ufoT=R(14,24);const small=G.level>=2&&Math.random()<.45,L=Math.random()<.5;saucers.push({x:L?-20:W+20,y:R(60,H-60),vx:(L?1:-1)*(small?150:95),vy:0,small,shootT:1,turnT:1.2});}
  for(const u of saucers){u.x+=u.vx*dt;u.y=(u.y+u.vy*dt+H)%H;u.turnT-=dt;if(u.turnT<=0){u.turnT=R(.8,1.6);u.vy=pick([-70,0,70]);}u.shootT-=dt;
   if(u.shootT<=0&&ship){u.shootT=u.small?.9:1.4;const a=u.small?Math.atan2(ship.y-u.y,ship.x-u.x)+R(-10,10)/100:Math.random()*Math.PI*2;sb.push({x:u.x,y:u.y,vx:Math.cos(a)*260,vy:Math.sin(a)*260,t:1.6});env.beep(500,.08,'square',.025,.6);}
   if(Math.floor(t*10)%2===0&&Math.random()<dt*8)env.beep(u.small?900:520,.08,'triangle',.015);
   const hit=bullets.find(b=>Math.hypot(b.x-u.x,b.y-u.y)<(u.small?10:16));if(hit){hit.t=0;u.dead=true;const pts=(u.small?10000:2000)*G.level;G.score+=pts;FX.burst(u.x,u.y,['#3fe0ff','#fff','#ff4fd8'],30,200,.9,3);FX.shake(6);env.noise(.6,.09,900);burst(u.x,u.y,'#3fe0ff');}
   if(rocks.some(r=>Math.hypot(r.x-u.x,r.y-u.y)<r.r+8)){u.dead=true;FX.burst(u.x,u.y,['#3fe0ff','#fff'],20,160,.7,2);}}
  saucers=saucers.filter(u=>!u.dead&&u.x>-40&&u.x<W+40);
  for(const b of sb){b.x=(b.x+b.vx*dt+W)%W;b.y=(b.y+b.vy*dt+H)%H;b.t-=dt;}sb=sb.filter(b=>b.t>0);
  if(ship&&ship.inv<=0&&(sb.some(b=>Math.hypot(b.x-ship.x,b.y-ship.y)<10)||saucers.some(u=>Math.hypot(u.x-ship.x,u.y-ship.y)<(u.small?14:20)))){sb=[];burst(ship.x,ship.y,'#ffe45e',30);FX.lines(ship.x,ship.y,'#ffc94a',10);FX.shake(12);env.noise(1,.12,700);G.lives--;ship=null;
   if(G.lives<=0){banner={t:1.5,text:'GAME OVER',sub:'',then:()=>G.over=true};}else banner={t:1.4,text:'GET READY',sub:`${G.lives} SHIP${G.lives>1?'S':''} LEFT`,then:spawnShip};}
  // ---- heartbeat: speeds up as the rocks thin out ----
  beatT-=dt;if(beatT<=0&&rocks.length){beatT=.28+.8*Math.min(1,rocks.length/(4+G.level*3));env.beep(beatHi?62:52,.13,'square',.08);beatHi=!beatHi;}
  if(G.score>=nextLife){G.lives++;nextLife+=50000;env.beep(1500,.3,'triangle',.05,1.2);}
  if(!rocks.length&&!banner){const b=5000*G.level;G.score+=b;banner={t:2.2,text:`LEVEL ${G.level} CLEAR!`,sub:`+${fmtN(b)} bonus`,then:()=>{G.level++;level();if(ship)ship.inv=2;}};}};
 G._clear=()=>{rocks=[];};
 G.render=ctx=>{const[ox,oy]=FX.offset();ctx.save();ctx.translate(ox,oy);ctx.fillStyle='#03041a';ctx.fillRect(-20,-20,W+40,H+40);for(const[x,y,b]of stars){ctx.fillStyle=`rgba(170,190,255,${.25+b*.6})`;ctx.fillRect(x,y,b>.85?2:1,b>.85?2:1);}
  ctx.save();ctx.lineJoin='round';ctx.shadowBlur=14;ctx.lineWidth=2.5;
  ctx.shadowColor='#ff5a1c';ctx.strokeStyle='#ff9a3c';for(const r of rocks){ctx.beginPath();r.pts.forEach(([px,py],i)=>{const c=Math.cos(r.rot),s=Math.sin(r.rot),x=r.x+px*c-py*s,y=r.y+px*s+py*c;i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.closePath();ctx.stroke();}
  ctx.shadowColor='#4f7bff';ctx.strokeStyle='#d6e2ff';for(const b of bullets){ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(b.x-b.vx*.015,b.y-b.vy*.015);ctx.stroke();}
  if(ship&&!(ship.inv>0&&Math.floor(ship.inv*8)%2)){ctx.shadowColor='#ffb000';ctx.strokeStyle='#ffc94a';const a=ship.a,pt=(d,o)=>[ship.x+Math.cos(a+o)*d,ship.y+Math.sin(a+o)*d];ctx.beginPath();ctx.moveTo(...pt(16,0));ctx.lineTo(...pt(12,2.5));ctx.lineTo(...pt(5,Math.PI));ctx.lineTo(...pt(12,-2.5));ctx.closePath();ctx.stroke();AVH(env,ctx,ship.x,ship.y,20);}
  for(const p of parts){ctx.shadowColor=p.c;ctx.fillStyle=p.c;ctx.globalAlpha=p.t/.7;ctx.fillRect(p.x-1.5,p.y-1.5,3,3);}ctx.globalAlpha=1;
  ctx.shadowColor='#3fe0ff';ctx.strokeStyle='#bff4ff';for(const u of saucers){const k=u.small?.55:1;ctx.beginPath();ctx.moveTo(u.x-18*k,u.y);ctx.lineTo(u.x+18*k,u.y);ctx.lineTo(u.x+9*k,u.y+7*k);ctx.lineTo(u.x-9*k,u.y+7*k);ctx.closePath();ctx.moveTo(u.x-18*k,u.y);ctx.lineTo(u.x-9*k,u.y-6*k);ctx.lineTo(u.x+9*k,u.y-6*k);ctx.lineTo(u.x+18*k,u.y);ctx.moveTo(u.x-6*k,u.y-6*k);ctx.lineTo(u.x-3*k,u.y-12*k);ctx.lineTo(u.x+3*k,u.y-12*k);ctx.lineTo(u.x+6*k,u.y-6*k);ctx.stroke();}
  ctx.fillStyle='#ff4fd8';for(const b of sb)ctx.fillRect(b.x-2,b.y-2,4,4);
  ctx.restore();FX.render(ctx);ctx.restore();
  ctx.save();ctx.shadowColor='#4f7bff';ctx.shadowBlur=8;Retro.text(ctx,String(G.score),20,12,3,'#d6e2ff');Retro.text(ctx,String(Math.max(G.score,env.hi())),W/2,12,2,'#9aa3c7','center');ctx.restore();
  ctx.strokeStyle='#ffc94a';ctx.lineWidth=2;for(let i=0;i<Math.min(6,G.lives);i++){const x=26+i*20,y=52;ctx.beginPath();ctx.moveTo(x,y-9);ctx.lineTo(x+6,y+7);ctx.lineTo(x,y+3);ctx.lineTo(x-6,y+7);ctx.closePath();ctx.stroke();}
  drawBanner(ctx,W,H,banner);};
 const rk=(r)=>(c,x,y)=>{c.save();c.strokeStyle='#ff9a3c';c.shadowColor='#ff5a1c';c.shadowBlur=10;c.lineWidth=2;c.beginPath();for(let i=0;i<10;i++){const a=i/10*Math.PI*2,rr=r*(i%3?1:.75);i?c.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr):c.moveTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr);}c.closePath();c.stroke();c.restore();};
 const sc=(k)=>(c,x,y)=>{c.save();c.strokeStyle='#bff4ff';c.shadowColor='#3fe0ff';c.shadowBlur=10;c.lineWidth=2;c.beginPath();c.moveTo(x-18*k,y);c.lineTo(x+18*k,y);c.lineTo(x+9*k,y+7*k);c.lineTo(x-9*k,y+7*k);c.closePath();c.moveTo(x-18*k,y);c.lineTo(x-9*k,y-6*k);c.lineTo(x+9*k,y-6*k);c.lineTo(x+18*k,y);c.stroke();c.restore();};
 const legend=[{name:'LARGE',pts:'500',draw:rk(16)},{name:'MEDIUM',pts:'1,000',draw:rk(11)},{name:'SMALL',pts:'2,000',draw:rk(6)},{name:'SAUCER',pts:'2,000',draw:sc(.8)},{name:'MINI SAUCER',pts:'10,000',draw:sc(.45)}].map(e=>({...e,color:'#d6e2ff'}));
 return Retro.intro(G,{title:'METEOR STORM',color:'#ff9a3c',sub:'BLAST THE ROCKS - DODGE THE SAUCERS',tableTitle:'POINTS PER LEVEL',legend,stars:true,bg:'#03041a',hi:env.hi,hint:'LEFT RIGHT ROTATE - UP THRUST - SPACE FIRE - DOWN HYPERSPACE'});}

// =====================================================================================================
// 4. PLANET GUARDIAN (side-scrolling retro shooter in the classic style: scanner, landers, smart bombs)
// =====================================================================================================
function makeGuardian(env){
 // Run 5: Planet Guardian gets its own cast (colonists, grabbers, frenzies, hunters, seeders, hives,
 // stingers) and is drawn entirely in code: sky, moon, parallax hills, domes, ship, laser and HUD.
 const W=800,H=450,WW=3600,TOP=58,GROUND=H-6,G={W,H,score:0,lives:3,level:1,levelName:'Wave',over:false};
 const FX=Retro.fx(),PTS={L:1500,M:1500,B:2000,O:2500,P:10000,S:1500},TAU=Math.PI*2;
 const NAME={L:'GRABBER',M:'FRENZY',B:'HUNTER',O:'SEEDER',P:'HIVE',S:'STINGER'};
 const COL={L:['#3cff6a','#b8ff5e','#fff'],M:['#ff4f8a','#ffb03f','#fff'],B:['#ffe45e','#ff8a1c','#fff'],O:['#d06bff','#ff4fd8','#fff'],P:['#ff8a1c','#ffe45e','#ff2d55'],S:['#ffe45e','#ff2d55']};
 // ---- the planet's surface: a jagged ridge, softened a little ----
 const STEP=4,N=WW/STEP,hts=new Float32Array(N+1);
 {let base=24;for(let i=0;i<=N;i++){base=clamp(base+(Math.random()<.5?-2:2),12,40);hts[i]=base;}
  for(let k=0;k<10;k++){const c=R(0,N),w=R(35,110),h=R(55,150);for(let i=-w;i<=w;i++){const j=((c+i)%N+N)%N;hts[j]=Math.max(hts[j],h*(1-Math.abs(i)/w)+(Math.random()<.5?0:2));}}
  const c=hts.slice();for(let i=0;i<N;i++)hts[i]=(c[(i-1+N)%N]+c[i]*2+c[(i+1)%N])/4;hts[N]=hts[0];}
 const gy=x=>{x=((x%WW)+WW)%WW;const f=x/STEP,i=Math.floor(f),a=f-i;return GROUND-(hts[i]*(1-a)+hts[Math.min(N,i+1)]*a);};
 const dx=(a,b)=>{let d=((a-b)%WW+WW)%WW;if(d>WW/2)d-=WW;return d;},wrap=x=>((x%WW)+WW)%WW;
 // far hills: half the planet's width, scrolled at half speed, so they wrap seamlessly
 const FW=WW/2,FN=FW/8,far=new Float32Array(FN+1);
 {const a=Math.random()*6,b=Math.random()*6,c=Math.random()*6;for(let i=0;i<=FN;i++){const x=i/FN*TAU;far[i]=95+38*Math.sin(x*3+a)+22*Math.sin(x*7+b)+10*Math.sin(x*17+c);}}
 const farY=wx=>{wx=((wx%FW)+FW)%FW;const f=wx/8,i=Math.floor(f),a=f-i;return GROUND-12-(far[i]*(1-a)+far[Math.min(FN,i+1)]*a);};
 const stars=[0,1].map(L=>Array.from({length:L?40:70},()=>({x:Math.random()*(L?FW:WW/4),y:R(TOP+6,H-90),c:pick(['#fff','#fff','#bfe9ff','#ffe9a8','#ffc4ef']),s:L?1.8:1.1,tw:Math.random()*6})));
 const crystals=Array.from({length:70},()=>({x:Math.random()*WW,d:R(6,40),h:R(3,7),c:pick(['#3fe0ff','#b45bd6','#3cff9a','#ff4fd8'])}));
 const homes=Array.from({length:8},(_,i)=>wrap((i+.5)*WW/8+R(-110,110)));
 let ship={x:300,y:200,face:1,vx:0,inv:3,fs:1,tilt:0},camX=0,lasers=[],en=[],eb=[],mines=[],people=[],pops=[],rings=[],trail=[],bombs=3,banner=null,waveT=0,baiterT=0,spawnQ=0,spawnT=0,planetGone=false,tally=null,cool=0,heldB=false,nextLife=100000,t=0;
 function spawnPeople(){people=homes.map((h,i)=>{const x=wrap(h+R(-30,30));return{x,y:gy(x),st:'ground',vy:0,walk:pick([-1,1])*R(6,12),fromY:0,home:i,ph:Math.random()*6};});}
 const away=()=>{let x;do{x=R(0,WW);}while(ship&&Math.abs(dx(x,ship.x))<420);return x;};
 const kind=()=>G.level<=2?1.35:1; // the first two waves give a little longer between enemy shots
 const add=(type,x,y)=>en.push({type,x,y,vx:pick([-1,1])*R(30,60),vy:0,st:'hunt',target:null,carry:null,shootT:R(2,4.5)*kind(),ph:Math.random()*6,wait:G.level<=2?R(5,10):R(1,4)});
 function startWave(){en=[];eb=[];mines=[];waveT=0;baiterT=0;bombs=Math.max(bombs,3);spawnQ=Math.min(25,5+G.level*3);spawnT=0;
  if(!people.some(p=>p.st!=='lost')){spawnPeople();if(planetGone)pops.push({x:camX+W/2,y:TOP+60,txt:'THE COLONY IS REBUILT',t:3,c:'#3cff9a'});planetGone=false;}
  for(let i=0;i<Math.min(4,1+Math.floor(G.level/2));i++)add('O',away(),R(TOP+40,H-150));
  for(let i=0;i<Math.min(3,Math.ceil(G.level/2));i++)add('P',away(),R(TOP+30,H-160));}
 spawnPeople();startWave();
 const pop=(x,y,txt,c='#ffe45e')=>pops.push({x,y,txt,t:1.1,c});
 const ring=(x,y,c,r=40,life=.45)=>rings.push({x,y,c,r,life,t:life});
 function kill(e){G.score+=PTS[e.type];FX.burst(e.x,e.y,COL[e.type],30,220,.9,3);ring(e.x,e.y,COL[e.type][0],e.type==='P'?70:42);FX.shake(4);env.noise(.35,.07,900);pop(e.x,e.y-14,fmtN(PTS[e.type]));
  if(e.carry){e.carry.st='fall';e.carry.vy=0;e.carry.fromY=e.carry.y;e.carry=null;env.beep(1400,.6,'sine',.03,.3);}
  if(e.type==='P')for(let i=0;i<5;i++)en.push({type:'S',x:wrap(e.x+R(-12,12)),y:e.y+R(-12,12),vx:R(-120,120),vy:R(-120,120),shootT:R(2,4),ph:Math.random()*6});}
 function loseShip(){FX.burst(ship.x,ship.y,['#fff','#ff4fd8','#3fe0ff','#ffe45e'],80,320,1.6,4);FX.lines(ship.x,ship.y,'#e6e9f2',14);ring(ship.x,ship.y,'#fff',90,.7);FX.shake(14);FX.flash(.12);env.noise(1.1,.12,600);
  G.lives--;eb=[];mines=[];const sx=ship.x;ship=null;trail=[];if(G.lives<=0){banner={t:2.5,text:'GAME OVER',color:'#ff2d55',then:()=>G.over=true};}else{banner={t:1.6,text:'GET READY',sub:`${G.lives} SHIP${G.lives>1?'S':''} LEFT`,then:()=>{ship={x:sx,y:180,face:1,vx:0,inv:2.5,fs:1,tilt:0};for(const e of en)if(Math.abs(dx(e.x,sx))<420&&(e.type==="M"||e.type==="B"||e.type==="S"))e.x=away();}};}}
 function nova(){if(!ship||bombs<=0)return;bombs--;FX.flash(.3);FX.shake(10);env.noise(.9,.14,400);env.beep(160,.7,'sawtooth',.05,.3);ring(ship.x,ship.y,'#ffe45e',W*.6,.6);ring(ship.x,ship.y,'#ff4fd8',W*.4,.5);const mid=camX+W/2;
  for(const e of en.slice())if(Math.abs(dx(e.x,mid))<W/2+20){kill(e);e.dead=true;}en=en.filter(e=>!e.dead);eb=eb.filter(b=>Math.abs(dx(b.x,mid))>W/2);mines=mines.filter(m=>Math.abs(dx(m.x,mid))>W/2);}
 G.update=(dt,inp)=>{t+=dt;FX.update(dt);pops.forEach(p=>{p.t-=dt;p.y-=20*dt;});pops=pops.filter(p=>p.t>0);
  rings.forEach(r=>r.t-=dt);rings=rings.filter(r=>r.t>0);trail.forEach(p=>{p.t-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;});trail=trail.filter(p=>p.t>0);
  if(tally){tally.t+=dt;const step=.3;while(tally.shown<tally.n&&tally.t>.8+tally.shown*step){tally.shown++;G.score+=tally.each;env.beep(700+tally.shown*80,.12,'square',.04,1.2);}
   if(tally.t>.8+tally.n*step+2.2){tally=null;G.level++;startWave();banner={t:1.6,text:`WAVE ${G.level}`,sub:'GET READY'};}return;}
  if(banner){banner.t-=dt;if(banner.t<=0){const f=banner.then;banner=null;if(f)f();}if(!ship)return;}
  waveT+=dt;
  // ---- ship ----
  if(ship){if(inp.r&&ship.face<0)ship.face=1;else if(inp.l&&ship.face>0)ship.face=-1;const thrust=(ship.face>0&&inp.r)||(ship.face<0&&inp.l);
   ship.vx+=thrust?ship.face*900*dt:-Math.sign(ship.vx)*Math.min(Math.abs(ship.vx),500*dt);ship.vx=clamp(ship.vx,-560,560);ship.thrust=thrust;
   ship.x=wrap(ship.x+ship.vx*dt);ship.y=clamp(ship.y+(inp.d-inp.u)*300*dt,TOP+10,GROUND-6);if(ship.inv>0)ship.inv-=dt;
   ship.fs+=clamp(ship.face-ship.fs,-dt*9,dt*9);ship.tilt+=((inp.d-inp.u)*.13-ship.tilt)*Math.min(1,dt*10);
   if(thrust&&Math.random()<dt*60)trail.push({x:ship.x-ship.face*18,y:ship.y+R(-2,2),vx:-ship.face*R(40,120)+ship.vx*.6,vy:R(-12,12),t:.35,c:pick(['#ff8a1c','#ffe45e','#ff4fd8'])});
   cool-=dt;if(inp.f&&cool<=0){cool=.13;lasers.push({x:ship.x+ship.face*20,y:ship.y+1,dir:ship.face,head:0,life:.45,seed:Math.random()*99,c:Retro.CYCLE[R(0,5)]});env.beep(1800,.07,'square',.025,.25);}
   if(inp.b&&!heldB)nova();heldB=inp.b;}
  const target=ship?ship.x-(ship.face>0?W*.28:W*.72):camX;camX=wrap(camX+dx(target,camX)*Math.min(1,dt*3.2));
  for(const l of lasers){l.head=Math.min(760,l.head+2400*dt);l.life-=dt;}lasers=lasers.filter(l=>l.life>0);
  // ---- spawning ----
  spawnT-=dt;if(spawnQ>0&&spawnT<=0){const n=Math.min(spawnQ,5);for(let i=0;i<n;i++){add(planetGone?'M':'L',away(),R(TOP+12,TOP+80));ring(en[en.length-1].x,en[en.length-1].y,'#3cff6a',24,.5);}spawnQ-=n;spawnT=9;env.beep(220,.3,'triangle',.04,2);}
  if(waveT>30){baiterT-=dt;if(baiterT<=0&&ship&&en.filter(e=>e.type==='B').length<3){baiterT=Math.max(6,12-G.level);en.push({type:'B',x:wrap(ship.x+pick([-1,1])*W*.7),y:R(TOP+20,H-120),vx:0,vy:0,shootT:1,ph:0});}}
  // ---- enemies ----
  for(const e of en){e.shootT-=dt;e.ph+=dt;if(e.wait>0)e.wait-=dt;const sxd=ship?dx(ship.x,e.x):0;
   if(e.type==='L'){if(e.st==='hunt'){if(!e.target||e.target.st!=='ground'){const free=people.filter(p=>p.st==='ground'&&!en.some(o=>o!==e&&o.target===p));e.target=free.length?free.sort((a,b)=>Math.abs(dx(a.x,e.x))-Math.abs(dx(b.x,e.x)))[0]:null;}
     if(e.target){const d=dx(e.target.x,e.x);e.vx=clamp(d*1.5,-(60+G.level*6),60+G.level*6);const hover=gy(e.x)-95;e.vy=Math.abs(d)<24&&!(e.wait>0)?(e.y<e.target.y-22?55:0):clamp((hover-e.y)*1.5,-50,50);
      if(Math.abs(d)<6&&!(e.wait>0)&&e.y>=e.target.y-24){e.st='up';e.carry=e.target;e.target.st='carried';e.vx=0;env.beep(300,.5,'sine',.04,2.5);env.beep(880,.12,'square',.03);env.beep(660,.25,'square',.02,1.33);pop(e.x,e.y-20,'HELP!','#ff4fd8');}}
     else{e.vy=Math.sin(e.ph)*30;}}
    else{e.vy=-(34+G.level*4);e.vx=Math.sin(e.ph*3)*20;if(e.carry){e.carry.x=e.x;e.carry.y=e.y+30;}if(e.y<TOP+16){e.type='M';e.st='m';if(e.carry){e.carry.st='lost';e.carry=null;}env.beep(90,.6,'sawtooth',.05,.5);FX.burst(e.x,e.y,COL.M,16,120);ring(e.x,e.y,'#ff4f8a',36);}}}
   else if(e.type==='M'){const sp=190+G.level*10;e.vx+=(Math.sign(sxd)*sp*2.2-e.vx)*dt*2;e.vy=ship?clamp((ship.y-e.y)*2,-150,150)+Math.sin(e.ph*14)*120:Math.sin(e.ph*8)*100;}
   else if(e.type==='B'){e.vx+=(Math.sign(sxd)*420-e.vx)*dt*1.6;e.vy=ship?clamp((ship.y-e.y)*1.8,-200,200):0;}
   else if(e.type==='O'){e.vx=e.vx>0?40:-40;e.vy=Math.sin(e.ph*1.4)*40;if(Math.random()<dt*.7)mines.push({x:e.x,y:e.y,t:7,ph:Math.random()*6});}
   else if(e.type==='P'){e.vy=Math.sin(e.ph)*20;e.vx=e.vx>0?28:-28;}
   else if(e.type==='S'&&ship){e.vx=clamp(e.vx+Math.sign(sxd)*520*dt,-320,320);e.vy=clamp(e.vy+Math.sign(ship.y-e.y)*420*dt,-220,220);}
   e.x=wrap(e.x+e.vx*dt);e.y=clamp(e.y+e.vy*dt,TOP+8,H-14);if(e.type!=='M'&&e.type!=='B'&&e.type!=='S')e.y=Math.min(e.y,gy(e.x)-12);
   const onScreen=Math.abs(dx(e.x,camX+W/2))<W/2;
   if(ship&&onScreen&&e.shootT<=0&&e.type!=='O'&&e.type!=='P'){e.shootT=(e.type==='B'?.8:e.type==='S'?2.5:R(2,4)*kind())/Math.min(2,1+G.level*.08);const a=Math.atan2(ship.y-e.y,dx(ship.x,e.x)),s=(G.level<=2?150:170)+G.level*10;eb.push({x:e.x,y:e.y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,t:3});}}
  for(const b of eb){b.x=wrap(b.x+b.vx*dt);b.y+=b.vy*dt;b.t-=dt;}eb=eb.filter(b=>b.t>0&&b.y>TOP&&b.y<H);
  for(const m of mines)m.t-=dt;mines=mines.filter(m=>m.t>0);
  // ---- colonists: wander near their dome, fall when dropped, ride the ship home ----
  for(const p of people){p.ph+=dt;if(p.st==='ground'){p.x=wrap(p.x+p.walk*dt);p.y=gy(p.x);const hd=dx(p.x,homes[p.home]);if(Math.abs(hd)>60)p.walk=-Math.sign(hd)*Math.abs(p.walk);else if(Math.random()<dt*.2)p.walk*=-1;}
   else if(p.st==='fall'){p.vy=Math.min(220,p.vy+160*dt);p.y+=p.vy*dt;
    if(ship&&Math.abs(dx(p.x,ship.x))<20&&Math.abs(p.y-ship.y)<18){p.st='ship';G.score+=5000;pop(p.x,p.y-12,'SAVED! 5,000','#3cff9a');env.beep(1200,.25,'triangle',.05,1.5);}
    else if(p.y>=gy(p.x)){p.y=gy(p.x);p.st='ground';if(p.y-p.fromY>60){G.score+=2500;pop(p.x,p.y-20,'2,500');}}}
   else if(p.st==='ship'){if(!ship){p.st='fall';p.vy=0;p.fromY=p.y;continue;}p.x=ship.x;p.y=ship.y+20;if(ship.y>=gy(ship.x)-30){p.st='ground';p.y=gy(p.x);G.score+=5000;pop(p.x,p.y-20,'HOME SAFE 5,000','#3cff9a');ring(p.x,p.y-6,'#3cff9a',30);env.beep(1500,.25,'triangle',.05,1.5);}}}
  if(!planetGone&&!people.some(p=>p.st!=='lost')){planetGone=true;FX.flash(.6);FX.shake(20);env.noise(2,.15,300);en.forEach(e=>{if(e.type==='L'){e.type='M';e.carry=null;}});banner={t:2.4,text:'COLONY LOST',color:'#ff2d55',sub:'EVERY GRABBER HAS GONE INTO A FRENZY'};}
  // ---- laser hits ----
  for(const l of lasers)for(const e of en){if(e.dead)continue;const d=dx(e.x,l.x)*l.dir;if(d>=-6&&d<=l.head&&Math.abs(e.y-l.y)<(e.type==='P'?13:10)){e.dead=true;kill(e);l.head=Math.max(0,d);}}
  en=en.filter(e=>!e.dead);
  // ---- ship hit ----
  if(ship&&ship.inv<=0&&(en.some(e=>Math.abs(dx(e.x,ship.x))<16&&Math.abs(e.y-ship.y)<10)||eb.some(b=>Math.abs(dx(b.x,ship.x))<12&&Math.abs(b.y-ship.y)<7)||mines.some(m=>Math.abs(dx(m.x,ship.x))<10&&Math.abs(m.y-ship.y)<8)))loseShip();
  if(G.score>=nextLife){nextLife+=100000;G.lives++;bombs++;env.beep(1500,.5,'triangle',.06,1.4);pop(ship?ship.x:camX+W/2,TOP+40,'BONUS SHIP');}
  // ---- wave complete ----
  if(ship&&!banner&&spawnQ===0&&!en.some(e=>e.type==='L'||e.type==='M')){const n=people.filter(p=>p.st!=='lost').length;tally={t:0,n,shown:0,each:1000*Math.min(G.level,5)};eb=[];mines=[];en=[];env.beep(660,.4,'triangle',.05,2);}};
 G._clear=()=>{en=en.filter(e=>e.type!=='L'&&e.type!=='M');spawnQ=0;};
 G._peek=()=>({ship:ship&&{x:ship.x,y:ship.y,face:ship.face},camX,en:en.map(e=>({type:e.type,x:e.x,y:e.y,st:e.st})),people:people.map(p=>({x:p.x,y:p.y,st:p.st})),planetGone,bombs,tally:!!tally});
 // ---------- drawing (everything in code) ----------
 const sx=x=>{let d=dx(x,camX);return d<-80?d+WW:d;};
 const glowC={};function glow(ctx,x,y,r,c,a=1){let g=glowC[c];if(!g){g=document.createElement('canvas');g.width=g.height=64;const q=g.getContext('2d'),gr=q.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,c);gr.addColorStop(.35,c+'66');gr.addColorStop(1,c+'00');q.fillStyle=gr;q.fillRect(0,0,64,64);glowC[c]=g;}
  const o=ctx.globalCompositeOperation,pa=ctx.globalAlpha;ctx.globalCompositeOperation="lighter";ctx.globalAlpha=a*pa;ctx.drawImage(g,x-r,y-r,r*2,r*2);ctx.globalAlpha=pa;ctx.globalCompositeOperation=o;}
 const ell=(ctx,x,y,rx,ry,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);ctx.fill();};
 function drawShip(ctx,X,Y,fs,tilt,thr,s=1){ctx.save();ctx.translate(X,Y);ctx.rotate(tilt*Math.sign(fs||1));ctx.scale(fs*s,s);
  if(thr){const fl=10+Math.random()*10;glow(ctx,-20,0,14,'#ff8a1c',.8);ctx.fillStyle=Math.random()<.5?'#ff8a1c':'#ffe45e';ctx.beginPath();ctx.moveTo(-15,-3);ctx.lineTo(-15-fl,0);ctx.lineTo(-15,3);ctx.fill();ctx.fillStyle='#fff';ctx.fillRect(-17,-1,3,2);}
  ctx.fillStyle='#7c86b4';ctx.beginPath();ctx.moveTo(-6,-4);ctx.lineTo(-13,-11);ctx.lineTo(-17,-11);ctx.lineTo(-14,-3);ctx.fill();
  ctx.fillStyle='#dfe4f5';ctx.beginPath();ctx.moveTo(21,2);ctx.lineTo(9,-3);ctx.lineTo(-6,-5);ctx.lineTo(-16,-4);ctx.lineTo(-17,1);ctx.lineTo(-15,5);ctx.lineTo(8,5);ctx.closePath();ctx.fill();
  ctx.fillStyle='#9aa4cf';ctx.beginPath();ctx.moveTo(21,2);ctx.lineTo(8,5);ctx.lineTo(-15,5);ctx.lineTo(-16,2);ctx.closePath();ctx.fill();
  ctx.fillStyle='#ff4fd8';ctx.fillRect(-13,0,20,1.6);ctx.fillStyle='#5d668f';ctx.beginPath();ctx.moveTo(-4,4);ctx.lineTo(-10,9);ctx.lineTo(-13,9);ctx.lineTo(-11,4);ctx.fill();
  ell(ctx,3,-3.5,6.5,3,'#3fe0ff');ell(ctx,4.5,-4.6,2.5,1,'#e8fdff');ctx.restore();}
 function drawGrabber(ctx,s,tt,ph){ctx.strokeStyle='#2fd25a';ctx.lineWidth=1.6;ctx.beginPath();
  for(let k=-1;k<=1;k++){const w=Math.sin(tt*5+ph+k)*2;ctx.moveTo(k*5,3);ctx.lineTo(k*8+w,10);ctx.lineTo(k*8+w+(k||1)*2,12);}ctx.stroke();
  ell(ctx,0,3,12,4,'#1d8f45');ell(ctx,0,1.5,12,3.2,'#3cff6a');ctx.fillStyle='rgba(190,255,210,.9)';ctx.beginPath();ctx.ellipse(0,0,6.5,7,0,Math.PI,0);ctx.fill();
  ell(ctx,0,-2.5,2.6,2.6,'#0a3a1c');ell(ctx,Math.sin(tt*2+ph)*1,-2.5,1.2,1.2,'#ffe45e');
  for(let k=0;k<4;k++){ctx.fillStyle=Retro.CYCLE[(k+Math.floor(tt*6+ph))%6];ctx.fillRect(-10+k*6,2,2,2);}}
 function drawFrenzy(ctx,s,tt,ph,lx){ctx.save();ctx.rotate(tt*4+ph);ctx.fillStyle=Math.floor(tt*8)%2?'#ff4f8a':'#d06bff';ctx.beginPath();for(let k=0;k<14;k++){const a=k/14*TAU,r=k%2?6:11.5;ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);}ctx.fill();ctx.restore();
  ell(ctx,0,0,7,7,'#ffb03f');const lk=clamp(lx||0,-1,1);ell(ctx,-2.8,-1,2.3,2.3,'#fff');ell(ctx,2.8,-1,2.3,2.3,'#fff');ell(ctx,-2.8+lk,-.8,1.1,1.1,'#200');ell(ctx,2.8+lk,-.8,1.1,1.1,'#200');
  ctx.strokeStyle='#200';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-5,-4.5);ctx.lineTo(-1,-3);ctx.moveTo(5,-4.5);ctx.lineTo(1,-3);ctx.moveTo(-2,3);ctx.lineTo(2,3);ctx.stroke();}
 function drawHunter(ctx,s,tt){ell(ctx,0,0,16,4.5,'#ffe45e');ell(ctx,0,1.5,16,2.6,'#d49a1c');ell(ctx,0,-3,7,3.5,'#ff8a1c');for(let k=-2;k<=2;k++){ctx.fillStyle=(k+Math.floor(tt*10))%3?'#3a2200':'#fff';ctx.fillRect(k*5-1,-1,2,2);}}
 function drawSeeder(ctx,s,tt,ph){ctx.save();ctx.rotate(tt*1.5+ph);for(let k=0;k<4;k++){ctx.save();ctx.rotate(k*Math.PI/2);ell(ctx,7,0,5,3,'#b45bd6');ctx.restore();}ctx.restore();ell(ctx,0,0,5.5,5.5,'#ff4fd8');ell(ctx,0,0,2.2,2.2,Math.floor(tt*4)%2?'#fff':'#ffe45e');}
 function drawHive(ctx,s,tt){const hex=(x,y,r,c)=>{ctx.fillStyle=c;ctx.beginPath();for(let k=0;k<6;k++){const a=k/6*TAU+Math.PI/6;ctx.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r);}ctx.fill();};
  hex(0,0,4.4,'#ffb03f');for(let k=0;k<6;k++){const a=k/6*TAU;hex(Math.cos(a)*7.6,Math.sin(a)*7.6,4.4,k%2?'#ff8a1c':'#ffb03f');}
  for(let k=0;k<7;k++){const a=k/6*TAU,r=k===6?0:7.6;ctx.globalAlpha=.5+.5*Math.sin(tt*5+k);ell(ctx,Math.cos(a)*r,Math.sin(a)*r,1.8,1.8,'#ffe45e');}ctx.globalAlpha=1;}
 function drawStinger(ctx,s,tt,vx){ctx.scale(vx<0?-1:1,1);ctx.fillStyle='rgba(220,240,255,.75)';const fl=Math.floor(tt*20)%2?2.2:1.2;ctx.beginPath();ctx.ellipse(-1,-3.5,3,fl,0,0,TAU);ctx.fill();
  ell(ctx,0,0,5,3,'#ffe45e');ctx.fillStyle='#2a1a00';ctx.fillRect(-2.5,-3,1.3,6);ctx.fillRect(.5,-3,1.3,6);ell(ctx,4.8,0,2.3,2.3,'#ff2d55');ctx.fillStyle='#ff2d55';ctx.beginPath();ctx.moveTo(-5,-1);ctx.lineTo(-8,0);ctx.lineTo(-5,1);ctx.fill();}
 const DRAW={L:drawGrabber,M:drawFrenzy,B:drawHunter,O:drawSeeder,P:drawHive,S:drawStinger};
 function drawEnemy(ctx,type,X,Y,s,tt,ph,extra){ctx.save();ctx.translate(X,Y);ctx.scale(s,s);DRAW[type](ctx,s,tt,ph||0,extra);ctx.restore();}
 function drawColonist(ctx,X,Y,s,tt,st,ph){ctx.save();ctx.translate(X,Y);ctx.scale(s,s);const walk=st==='ground'?Math.sin(tt*8+ph)*2:0,up=st!=='ground';
  ctx.strokeStyle='#2b6cb0';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(-1,-4);ctx.lineTo(-1-walk,0);ctx.moveTo(1,-4);ctx.lineTo(1+walk,0);ctx.stroke();
  ctx.strokeStyle='#64d9f5';ctx.beginPath();if(up){const w=Math.sin(tt*14+ph)*1.5;ctx.moveTo(-2.5,-8);ctx.lineTo(-5,-12+w);ctx.moveTo(2.5,-8);ctx.lineTo(5,-12-w);}else{ctx.moveTo(-2.5,-8);ctx.lineTo(-3.5+walk*.5,-4.5);ctx.moveTo(2.5,-8);ctx.lineTo(3.5-walk*.5,-4.5);}ctx.stroke();
  ctx.fillStyle='#64d9f5';ctx.fillRect(-2.5,-9,5,5.5);ell(ctx,0,-11.5,2.6,2.6,'#ffd3a0');ctx.strokeStyle='rgba(200,245,255,.9)';ctx.lineWidth=.8;ctx.beginPath();ctx.arc(0,-11.5,3.5,0,TAU);ctx.stroke();ctx.restore();}
 function drawDome(ctx,X,Y,lit,tt){ctx.fillStyle='#27324f';ctx.fillRect(X-14,Y-3,28,6);ctx.fillStyle=lit?'rgba(120,230,255,.28)':'rgba(60,60,80,.5)';ctx.beginPath();ctx.arc(X,Y-3,11,Math.PI,0);ctx.fill();
  ctx.strokeStyle=lit?'#7fe8ff':'#4a4a5e';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(X,Y-3,11,Math.PI,0);ctx.moveTo(X-6,Y-12);ctx.lineTo(X-6,Y-3);ctx.moveTo(X+6,Y-12);ctx.lineTo(X+6,Y-3);ctx.stroke();
  ctx.fillStyle=lit?'#ffe45e':'#333';ctx.fillRect(X-2,Y-9,4,5);ctx.strokeStyle=lit?'#7fe8ff':'#4a4a5e';ctx.beginPath();ctx.moveTo(X,Y-14);ctx.lineTo(X,Y-19);ctx.stroke();
  if(lit){ctx.fillStyle=Math.floor(tt*2)%2?'#ff2d55':'#ff8a8a';ctx.fillRect(X-1,Y-21,2,2);glow(ctx,X,Y-6,16,'#3fe0ff',.35);}}
 let sky=null,groundG=null;
 function scene(ctx){if(!sky){sky=ctx.createLinearGradient(0,TOP,0,H);sky.addColorStop(0,'#02010c');sky.addColorStop(.55,'#0a0930');sky.addColorStop(1,'#2b0f4a');groundG=ctx.createLinearGradient(0,GROUND-170,0,H);groundG.addColorStop(0,'#1d6b4a');groundG.addColorStop(.5,'#0f3a2c');groundG.addColorStop(1,'#061710');}
  ctx.fillStyle=sky;ctx.fillRect(-20,-20,W+40,H+40);
  // stars on two layers, each repeating exactly as the camera wraps round the planet
  stars.forEach((L,li)=>{const per=li?FW:WW/4,par=li?.5:.25;for(const s of L){const X=((s.x-camX*par)%per+per)%per;if(X>W)continue;if(Math.floor(t*3+s.tw)%9===0)continue;ctx.fillStyle=s.c;ctx.fillRect(X,s.y,s.s,s.s);}});
  // a ringed moon, drifting gently
  const mX=W*.5+Math.sin(camX/WW*TAU)*60,mY=TOP+50;glow(ctx,mX,mY,70,'#b45bd6',.35);
  ctx.save();ctx.translate(mX,mY);ctx.rotate(-.35);ctx.strokeStyle='rgba(255,200,240,.55)';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(0,0,46,9,0,Math.PI,TAU);ctx.stroke();
  ell(ctx,0,0,26,26,'#6b3fa0');ell(ctx,-6,-6,20,20,'#8d5cc4');ell(ctx,8,6,5,4,'#5a3290');ell(ctx,-9,4,3,3,'#5a3290');ell(ctx,4,-12,3.5,2.5,'#a77ad8');
  ctx.beginPath();ctx.ellipse(0,0,46,9,0,0,Math.PI);ctx.stroke();ctx.restore();
  // far hills
  ctx.fillStyle=planetGone?'#1b0d18':'#151542';ctx.beginPath();ctx.moveTo(-4,H);for(let X=-4;X<=W+8;X+=8)ctx.lineTo(X,farY(X+camX*.5));ctx.lineTo(W+8,H);ctx.fill();
  // near ground
  ctx.beginPath();ctx.moveTo(-4,H+4);for(let X=-4;X<=W+4;X+=4)ctx.lineTo(X,gy(camX+X));ctx.lineTo(W+4,H+4);ctx.closePath();ctx.fillStyle=planetGone?'#1a0a0c':groundG;ctx.fill();
  ctx.lineJoin='round';ctx.strokeStyle=planetGone?'rgba(255,60,40,.18)':'rgba(60,255,154,.18)';ctx.lineWidth=6;ctx.beginPath();for(let X=-4;X<=W+4;X+=4){const y=gy(camX+X);X>-4?ctx.lineTo(X,y):ctx.moveTo(X,y);}ctx.stroke();
  ctx.strokeStyle=planetGone?'#a8321e':'#3cff9a';ctx.lineWidth=2;ctx.stroke();
  if(!planetGone)for(const c of crystals){const X=sx(c.x);if(X<-8||X>W+8)continue;const y=gy(c.x)+c.d;ctx.fillStyle=c.c;ctx.globalAlpha=.75;ctx.beginPath();ctx.moveTo(X,y-c.h);ctx.lineTo(X+2.5,y);ctx.lineTo(X-2.5,y);ctx.fill();}ctx.globalAlpha=1;
  homes.forEach((h,i)=>{const X=sx(h);if(X<-30||X>W+30)return;const p=people[i];drawDome(ctx,X,gy(h),!planetGone&&p&&p.st!=='lost',t);});}
 function drawLaser(ctx,l){const x0=sx(l.x),len=l.head,tail=Math.max(0,len-560),a=Math.max(.25,l.life/.45);ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=a;
  for(let d=tail;d<len;d+=14+((Math.sin(l.seed+d*.37)+1)*6)){const seg=10+((Math.cos(l.seed+d*.21)+1)*8);if(Math.sin(l.seed*3+d*.9)>.7)continue;const X=x0+l.dir*d,x=l.dir>0?X:X-seg;
   ctx.fillStyle=l.c;ctx.globalAlpha=a*.7;ctx.fillRect(x,l.y-3,seg,6);ctx.globalAlpha=a;ctx.fillStyle=d>len-40?'#fff':'#e8fdff';ctx.fillRect(x,l.y-1,seg,2);}
  ctx.restore();if(len<760)glow(ctx,x0+l.dir*len,l.y,10,'#ffffff',.6*a);}
 G.render=ctx=>{const[ox,oy]=FX.offset();ctx.save();ctx.translate(ox,oy);scene(ctx);
  // tractor beams under grabbers carrying someone
  for(const e of en)if(e.type==='L'&&e.carry){const X=sx(e.x);if(X<-30||X>W+30)continue;ctx.fillStyle=`rgba(120,255,160,${.18+.08*Math.sin(t*12)})`;ctx.beginPath();ctx.moveTo(X-5,e.y+5);ctx.lineTo(X+5,e.y+5);ctx.lineTo(X+11,e.y+31);ctx.lineTo(X-11,e.y+31);ctx.fill();}
  for(const p of people)if(p.st!=='lost'){const X=sx(p.x);if(X>-10&&X<W+10)drawColonist(ctx,X,p.y,1.2,t,p.st,p.ph);}
  for(const m of mines){const X=sx(m.x);if(X<-6||X>W+6)continue;const k=1+.3*Math.sin(t*8+m.ph);glow(ctx,X,m.y,8*k,'#ff4fd8',.6);ctx.fillStyle=Math.floor(t*10)%2?'#ffb0f0':'#ff4fd8';ctx.beginPath();for(let i=0;i<8;i++){const a=i/8*TAU+t,r=i%2?1.4:4*k;ctx.lineTo(X+Math.cos(a)*r,m.y+Math.sin(a)*r);}ctx.fill();}
  for(const e of en){const X=sx(e.x);if(X<-30||X>W+30)continue;glow(ctx,X,e.y,e.type==='P'?26:18,COL[e.type][0],.28);drawEnemy(ctx,e.type,X,e.y,e.type==='S'?1.2:1.25,t,e.ph,e.type==='M'&&ship?dx(ship.x,e.x)/60:e.vx);}
  for(const b of eb){const X=sx(b.x);glow(ctx,X,b.y,9,'#ffe45e',.8);ctx.fillStyle=Math.floor(t*16)%2?'#fff':'#ffe45e';ctx.beginPath();ctx.arc(X,b.y,2.4,0,TAU);ctx.fill();}
  for(const l of lasers)drawLaser(ctx,l);
  for(const p of trail){ctx.globalAlpha=p.t/.35;ctx.fillStyle=p.c;ctx.fillRect(sx(p.x)-1.5,p.y-1.5,3,3);}ctx.globalAlpha=1;
  if(ship){const X=sx(ship.x);if(ship.inv>0){ctx.strokeStyle=`rgba(63,224,255,${.3+.2*Math.sin(t*20)})`;ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(X,ship.y,26,13,0,0,TAU);ctx.stroke();}if(ship.inv>0&&Math.floor(ship.inv*10)%2)ctx.globalAlpha=.45;drawShip(ctx,X,ship.y,ship.fs,ship.tilt,ship.thrust,1.05);ctx.globalAlpha=1;}
  FX.render(ctx,camX,WW);
  for(const r of rings){const k=1-r.t/r.life,X=sx(r.x);ctx.globalAlpha=r.t/r.life;ctx.strokeStyle=r.c;ctx.lineWidth=2+3*(1-k);ctx.beginPath();ctx.arc(X,r.y,4+r.r*k,0,TAU);ctx.stroke();}ctx.globalAlpha=1;
  for(const p of pops){ctx.globalAlpha=Math.min(1,p.t*2);Retro.text(ctx,p.txt,clamp(sx(p.x),60,W-60),p.y,1,p.c||'#ffe45e','center');}ctx.globalAlpha=1;
  // a flashing arrow at the screen edge when a colonist is being carried off out of sight
  if(ship&&!tally)for(const e of en)if(e.type==='L'&&e.carry){const X=sx(e.x);if(X>=-10&&X<=W+10)continue;const d=dx(e.x,camX+W/2),right=d>0,ax=right?W-14:14,ay=clamp(e.y+10,TOP+24,H-24);if(Math.floor(t*6)%3===0)continue;
   ctx.fillStyle='#ff2d55';ctx.beginPath();const s=right?1:-1;ctx.moveTo(ax+s*10,ay);ctx.lineTo(ax-s*4,ay-11);ctx.lineTo(ax-s*4,ay+11);ctx.fill();glow(ctx,ax,ay,22,'#ff2d55',.5);drawColonist(ctx,ax-s*16,ay+8,1,t,'carried',0);}
  ctx.restore();
  // ---- HUD + scanner ----
  ctx.fillStyle='#05041a';ctx.fillRect(0,0,W,TOP-2);ctx.fillStyle='#3fe0ff';ctx.globalAlpha=.55;ctx.fillRect(0,TOP-3,W,2);ctx.globalAlpha=1;
  const S0=W/2-190,SW=380,SY=4,SH=TOP-10,mid=ship?ship.x:camX+W/2;ctx.fillStyle='rgba(63,224,255,.07)';ctx.fillRect(S0,SY,SW,SH+2);ctx.strokeStyle='#2b6cff';ctx.lineWidth=1.5;ctx.strokeRect(S0-1,SY-1,SW+2,SH+4);
  const mx=x=>S0+((dx(x,mid)+WW/2)/WW)*SW,my=y=>SY+3+(y-TOP)/(H-TOP)*(SH-6);
  ctx.strokeStyle=planetGone?'#a8321e':'#3cff9a';ctx.lineWidth=1;ctx.beginPath();for(let k=0;k<=120;k++){const wx=mid-WW/2+k*WW/120,X=S0+k*SW/120,Y=my(gy(wx));k?ctx.lineTo(X,Y):ctx.moveTo(X,Y);}ctx.stroke();
  for(const p of people)if(p.st!=='lost'){ctx.fillStyle=p.st==='carried'&&Math.floor(t*6)%2?'#ff2d55':'#bff4ff';ctx.fillRect(mx(p.x)-1,my(p.y)-1,2,2);}
  for(const e of en){const alarm=e.type==='L'&&e.carry;ctx.fillStyle=alarm&&Math.floor(t*6)%2?'#fff':COL[e.type][0];const z=alarm?4.5:3;ctx.fillRect(mx(e.x)-z/2,my(e.y)-z/2,z,z);}
  if(ship){ctx.fillStyle='#fff';ctx.fillRect(mx(ship.x)-2,my(ship.y)-1,5,3);}
  const vx0=mx(camX),vw=W/WW*SW;ctx.fillStyle='#fff';ctx.fillRect(vx0,SY,vw,2);ctx.fillRect(vx0,SY+SH,vw,2);ctx.fillRect(vx0,SY,2,5);ctx.fillRect(vx0+vw-2,SY,2,5);ctx.fillRect(vx0,SY+SH-3,2,5);ctx.fillRect(vx0+vw-2,SY+SH-3,2,5);
  Retro.text(ctx,fmtN(G.score),12,8,2,'#ffe45e');
  for(let i=0;i<Math.min(5,G.lives);i++)drawShip(ctx,24+i*30,40,1,0,false,.6);
  for(let i=0;i<Math.min(5,bombs);i++){const X=S0-16-i*13,Y=40;glow(ctx,X,Y,8,'#ff8a1c',.5);ctx.fillStyle='#ffe45e';ctx.beginPath();for(let k=0;k<10;k++){const a=k/10*TAU,r=k%2?2:5;ctx.lineTo(X+Math.cos(a)*r,Y+Math.sin(a)*r);}ctx.fill();}
  Retro.text(ctx,`WAVE ${G.level}`,W-12,8,2,'#3fe0ff','right');const nc=people.filter(p=>p.st!=="lost").length,ct=`COLONISTS ${nc}`;drawColonist(ctx,W-20-Retro.textW(ct,2)-4,48,1,t,"ground",0);Retro.text(ctx,ct,W-12,34,2,nc>2?'#bff4ff':'#ff2d55','right');
  if(tally){ctx.fillStyle='rgba(4,3,20,.92)';ctx.fillRect(0,TOP,W,H-TOP);Retro.text(ctx,`WAVE ${G.level} CLEAR`,W/2,TOP+60,4,'#3cff9a','center');
   Retro.text(ctx,'COLONISTS SAFE',W/2,TOP+120,3,'#bff4ff','center');Retro.text(ctx,`BONUS ${fmtN(tally.each)} EACH`,W/2,TOP+160,2,'#ffe45e','center');
   for(let i=0;i<tally.shown;i++){const X=W/2-(tally.n-1)*16+i*32;glow(ctx,X,TOP+240,20,'#3fe0ff',.4);drawColonist(ctx,X,TOP+255,2.2,t,'carried',i);}
   if(!tally.n)Retro.text(ctx,'NO COLONISTS LEFT',W/2,TOP+235,2,'#ff2d55','center');}
  if(banner)Retro.banner(ctx,W,H,{...banner,t});FX.renderFlash(ctx,W,H);};
 const legend=['L','M','B','O','P','S'].map(k=>({name:NAME[k],pts:fmtN(PTS[k]),color:COL[k][0],draw:(ctx,x,y,tt)=>{glow(ctx,x,y,22,COL[k][0],.3);drawEnemy(ctx,k,x,y,1.6,tt,0,1);}}));
 return Retro.intro(G,{title:'PLANET GUARDIAN',color:'#3cff9a',sub:'SAVE THE COLONISTS',tableTitle:'THE INVADERS',legend,stars:true,bg:'#05041a',hi:env.hi,hint:'ARROWS FLY AND TURN - SPACE FIRE - B NOVA BOMB - CATCH FALLING COLONISTS',onStart:()=>env.beep(440,.4,'square',.05,2)});}

// =====================================================================================================
const GAMES={invaders:makeInvaders,maze:makeMaze,meteor:makeMeteor,guardian:makeGuardian};

// =====================================================================================================
// 5. LADDER DASH (climb the girders, jump the rolling barrels, reach the trophy)
// =====================================================================================================
function makeLadder(env){
 // Run 7 (AI): Ladder Dash moved to a snowy mountain with its own cast. Climb the rope ladders from
 // ledge to ledge, jump the snowballs (they grow as they roll), dodge the Frostlings that hatch when
 // a snowball smashes at the bottom, grab a warm lantern to melt snow, and raise your flag on the summit.
 // Four mountains take turns: two layouts and their mirror images.
 const W=480,H=580,G={W,H,score:0,lives:3,level:1,levelName:'Level',over:false};
 const MA={name:'FOOTHILLS',start:40,flag:220,moon:100,sky:['#141a4a','#3b2f74','#c0607a'],seed:7,
  L:[{a:0,b:480,yl:552,yr:552},{a:0,b:420,yl:462,yr:480},{a:60,b:480,yl:384,yr:366},{a:0,b:420,yl:274,yr:292},{a:60,b:480,yl:194,yr:176},{a:170,b:330,yl:100,yr:100}],
  D:[{x:380,g:0},{x:120,g:1},{x:330,g:1},{x:400,g:2},{x:100,g:3},{x:260,g:3},{x:300,g:4}],
  lan:[{g:1,x:250},{g:3,x:330}]};
 const MB={name:'ICE FALLS',start:40,flag:60,moon:390,sky:['#050a24','#0f2a5a','#2f6d8c'],seed:19,
  L:[{a:0,b:480,yl:552,yr:552},{a:0,b:400,yl:478,yr:492},{a:80,b:480,yl:410,yr:396},{a:0,b:400,yl:328,yr:342},{a:80,b:480,yl:260,yr:246},{a:0,b:400,yl:176,yr:190},{a:20,b:190,yl:100,yr:100}],
  D:[{x:360,g:0},{x:140,g:1},{x:300,g:1},{x:380,g:2},{x:120,g:3},{x:250,g:3},{x:330,g:4},{x:110,g:4},{x:160,g:5}],
  lan:[{g:2,x:200},{g:4,x:410}]};
 const mirror=(m,name,sky,seed)=>({name,sky,seed,start:W-m.start,flag:W-m.flag,moon:W-m.moon,L:m.L.map(r=>({a:W-r.b,b:W-r.a,yl:r.yr,yr:r.yl})),D:m.D.map(l=>({x:W-l.x,g:l.g})),lan:m.lan.map(l=>({g:l.g,x:W-l.x}))});
 const MOUNTAINS=[MA,MB,mirror(MA,'PINE RIDGE',['#1a2a6c','#6b4fa0','#f2a35e'],31),mirror(MB,'CLOUD PEAK',['#02040f','#1b1240','#4a2d6e'],43)];
 let M,GIR,LAD,TOP,bg=null;
 const gy=(g,x)=>{const r=GIR[g];return r.yl+(r.yr-r.yl)*(clamp(x,r.a,r.b)-r.a)/(r.b-r.a);};
 const slope=g=>Math.sign(GIR[g].yr-GIR[g].yl);
 const FX=Retro.fx();
 let p,balls=[],gems=[],lamps=[],frost=[],lanT=0,bonus=5000,bonusTick=2,shed=0,t=0,spawn=1.6,deathT=0,held=false,pops=[],flagUp=.15,banner={t:1.8,text:'LEVEL 1',sub:'FOOTHILLS - CLIMB TO THE SUMMIT!'};
 const src=()=>{const g=TOP-1,r=GIR[g],d=slope(g);return{g,d,x:d<0?r.b-22:r.a+22};};
 function reset(){M=MOUNTAINS[(G.level-1)%MOUNTAINS.length];GIR=M.L;LAD=M.D;TOP=GIR.length-1;bg=null;
  p={x:M.start,g:0,y:gy(0,M.start),st:'walk',vy:0,jx:0,lad:null,face:M.start<W/2?1:-1,ph:0};
  balls=[];frost=[];lanT=0;bonus=5000*G.level;bonusTick=2;spawn=1.6;flagUp=.15;shed=0;
  lamps=M.lan.map(l=>({...l,got:false}));
  const ledges=[];for(let g=1;g<TOP;g++)ledges.push(g);ledges.sort(()=>Math.random()-.5);
  gems=ledges.slice(0,3).map(g=>{const r=GIR[g];let x=0;for(let k=0;k<20;k++){x=r.a+40+Math.random()*(r.b-r.a-80);if(!lamps.some(l=>l.g===g&&Math.abs(l.x-x)<40)&&!LAD.some(l=>(l.g===g||l.g===g-1)&&Math.abs(l.x-x)<26))break;}return{g,x,got:false,c:['#7ff5ff','#ff7ad9','#b6ff6a'][g%3]};});}
 reset();
 const spd=()=>Math.min(230,100+G.level*16);
 const pop=(x,y,txt)=>pops.push({x,y,t:.9,txt});
 function melt(x,y,pts){G.score+=pts;pop(x,y-24,'+'+fmtN(pts));FX.burst(x,y,['#fff','#bfe8ff','#ffd27a'],22,150,.6,3);env.beep(1400,.18,'sine',.05,.5);env.noise(.2,.04,3000);}
 G.update=(dt,inp)=>{t+=dt;FX.update(dt);pops.forEach(q=>q.t-=dt);pops=pops.filter(q=>q.t>0);if(shed>0)shed-=dt;
  if(p.g===TOP&&flagUp<1){flagUp=Math.min(1,flagUp+dt*.7);if(Math.random()<dt*5)FX.burst(60+Math.random()*360,80+Math.random()*120,[Retro.CYCLE[Math.floor(Math.random()*6)],'#fff'],26,170,1,3);}
  if(banner){banner.t-=dt;if(banner.t<=0){const f=banner.then;banner=null;if(f)f();}return;}
  if(deathT>0){deathT-=dt;if(deathT<=0){if(G.lives<=0)G.over=true;else reset();}return;}
  const jump=inp.f&&!held;held=inp.f;if(lanT>0)lanT-=dt;
  bonusTick-=dt;if(bonusTick<=0){bonusTick=2;bonus=Math.max(0,bonus-100*G.level);}
  // the climber
  if(p.st==='walk'){const r=GIR[p.g],mv=(inp.r-inp.l);p.x=clamp(p.x+mv*135*dt,r.a+8,r.b-8);if(mv)p.face=mv;p.ph+=mv?dt*14:0;p.y=gy(p.g,p.x);
   const up=LAD.find(l=>l.g===p.g&&Math.abs(l.x-p.x)<11),down=LAD.find(l=>l.g===p.g-1&&Math.abs(l.x-p.x)<11);
   if(inp.u&&up){p.st='climb';p.lad=up;p.x=up.x;}else if(inp.d&&down){p.st='climb';p.lad=down;p.x=down.x;p.g=down.g;}
   else if(jump){p.st='jump';p.vy=-310;p.jx=mv;env.beep(600,.1,'square',.03,1.6);}}
  else if(p.st==='climb'){const l=p.lad,bot=gy(l.g,l.x),top=gy(l.g+1,l.x),mv=inp.d-inp.u;p.y=clamp(p.y+mv*95*dt,top,bot);p.g=l.g;p.ph+=mv?dt*12:0;
   if(p.y<=top+.5&&inp.u){p.g=l.g+1;p.st='walk';p.lad=null;
    if(p.g===TOP){const b=5000*G.level+bonus;G.score+=b;env.beep(660,.25,'triangle',.06,1.5);setTimeout(()=>env.beep(990,.4,'triangle',.06,1.4),220);FX.burst(p.x,p.y-20,['#ffe45e','#fff','#7ff5ff','#ff7ad9'],60,240,1.4,3);
     banner={t:2.8,text:'SUMMIT!',sub:`FLAG + TIME BONUS ${fmtN(b)}`,then:()=>{G.level++;reset();banner={t:1.6,text:`LEVEL ${G.level}`,sub:`${M.name} - FASTER SNOW!`};}};return;}}
   else if(p.y>=bot-.5&&inp.d){p.st='walk';p.lad=null;}}
  else if(p.st==='jump'){const r=GIR[p.g];p.x=clamp(p.x+p.jx*135*dt,r.a+8,r.b-8);p.vy+=900*dt;p.y+=p.vy*dt;const gnd=gy(p.g,p.x);if(p.vy>0&&p.y>=gnd){p.y=gnd;p.st='walk';}}
  const hx=p.x,hy=p.y-14;
  // snowballs: shed by the cornice, they grow as they roll
  spawn-=dt;if(spawn<=0){spawn=Math.max(.95,2.6-G.level*.22)*(0.7+Math.random()*.6);const s=src();shed=.5;env.noise(.25,.025,900);
   balls.push({x:s.x,g:s.g,y:gy(s.g,s.x),dir:s.d,st:'roll',vy:0,lad:null,tried:new Set(),jumped:false,rot:0,dist:0,r:6});}
  for(const b of balls){const v=spd();
   if(b.st==='roll'){b.x+=b.dir*v*dt;b.dist+=v*dt;b.r=Math.min(13,6+b.dist*.005);b.rot+=b.dir*v*dt/b.r;const r=GIR[b.g];b.y=gy(b.g,b.x);
    const l=b.g>0&&LAD.find(l=>l.g===b.g-1&&Math.abs(l.x-b.x)<4&&!b.tried.has(l));if(l){b.tried.add(l);if(Math.random()<(p.g<b.g?.4:.22)){b.st='ladder';b.lad=l;b.x=l.x;}}
    if(b.x>r.b||b.x<r.a){if(b.g===0){b.gone=true;const ex=clamp(b.x,22,W-22);FX.burst(ex,b.y-b.r,['#fff','#bfe8ff'],18,140,.6,3);env.noise(.3,.04,700);
      if(frost.length<Math.min(3,G.level))frost.push({x:ex,g:0,dir:-Math.sign(b.dir)||1,climb:null,y:gy(0,ex),born:.6,ph:Math.random()*6});}
     else{b.st='fall';b.vy=0;}}}
   else if(b.st==='fall'){b.x+=b.dir*45*dt;b.vy+=700*dt;b.y+=b.vy*dt;const ng=b.g-1;
    if(b.y>=gy(ng,b.x)&&b.x>=GIR[ng].a-5&&b.x<=GIR[ng].b+5){b.g=ng;b.st='roll';b.x=clamp(b.x,GIR[ng].a,GIR[ng].b);const s=slope(ng);if(s)b.dir=s;b.y=gy(ng,b.x);env.noise(.08,.02,500);}else if(b.y>H+30)b.gone=true;}
   else if(b.st==='ladder'){b.y+=v*.55*dt;b.rot+=dt*4;const gnd=gy(b.lad.g,b.lad.x);if(b.y>=gnd){b.g=b.lad.g;b.y=gnd;b.st='roll';const s=slope(b.g);if(s)b.dir=s;}}
   if(b.x<-30||b.x>W+30)b.gone=true;if(b.gone)continue;
   const bx=b.x,by=b.y-b.r;
   if(lanT>0&&Math.hypot(bx-hx,by-hy)<b.r+30){b.gone=true;melt(bx,by,3000*G.level);continue;}
   // jumping clean over a snowball scores; a big one scores double
   if(!b.jumped&&p.st==='jump'&&b.st==='roll'&&b.g===p.g&&Math.abs(bx-p.x)<b.r+4&&p.y<b.y-2*b.r+4){b.jumped=true;const pts=(b.r>=11?2000:1000)*G.level;G.score+=pts;pop(p.x,p.y-40,(b.r>=11?'BIG ':'')+'+'+fmtN(pts));env.beep(1200,.12,'triangle',.05,1.3);}
   if(Math.hypot(bx-hx,by-hy)<b.r+8){die();return;}}
  balls=balls.filter(b=>!b.gone);
  // lanterns, crystals
  for(const l of lamps)if(!l.got&&l.g===p.g&&Math.abs(l.x-p.x)<16&&p.st!=='climb'){l.got=true;lanT=8;env.beep(520,.35,'triangle',.06,2);FX.burst(l.x,gy(l.g,l.x)-16,['#ffd27a','#ff8a1c','#fff'],24,140,.7,3);}
  for(const s of gems)if(!s.got&&s.g===p.g&&Math.abs(s.x-p.x)<14&&p.st!=='climb'){s.got=true;G.score+=2000*G.level;pop(s.x,gy(s.g,s.x)-40,'+'+fmtN(2000*G.level));FX.burst(s.x,gy(s.g,s.x)-18,[s.c,'#fff'],16,120,.6,2);env.beep(1500,.2,'triangle',.05,1.4);}
  // Frostlings wander and drift towards you; on the low ledges they can climb up
  for(const f of frost){const sp=40+G.level*7;f.ph+=dt*8;if(f.born>0)f.born-=dt;
   if(f.climb){f.y-=sp*.5*dt;const top=gy(f.climb.g+1,f.climb.x);if(f.y<=top){f.g=f.climb.g+1;f.y=top;f.climb=null;}}
   else{f.x+=f.dir*sp*dt*(.75+.35*Math.sin(f.ph*.7));const r=GIR[f.g];if(f.x<r.a+10){f.x=r.a+10;f.dir=1;}if(f.x>r.b-10){f.x=r.b-10;f.dir=-1;}f.y=gy(f.g,f.x);
    if(Math.random()<dt*.4)f.dir=Math.sign(p.x-f.x)||1;const l=f.g<2&&LAD.find(l=>l.g===f.g&&Math.abs(l.x-f.x)<2);if(l&&Math.random()<.3)f.climb=l;}
   if(f.born>0)continue;const fx=f.x,fy=f.y-9,d=Math.hypot(fx-hx,fy-hy);
   if(lanT>0&&d<36){f.dead=true;melt(fx,fy,3000*G.level);}else if(d<16){die();return;}}
  frost=frost.filter(f=>!f.dead);};
 function die(){G.lives--;deathT=1.4;lanT=0;env.beep(90,.6,'sawtooth',.07,.3);env.noise(.7,.09,800);FX.burst(p.x,p.y-15,['#fff','#bfe8ff','#e8304a'],40,200,1,3);FX.shake(10);}
 G._state=()=>({g:p.g,st:p.st,x:Math.round(p.x),y:Math.round(p.y),barrels:balls.length});
 G._peek=()=>({p,balls,frost,gems,lamps,lanT,M:M.name,TOP,GIR,LAD,banner:!!banner});
 G._clear=()=>{p.g=TOP;p.x=(GIR[TOP].a+GIR[TOP].b)/2;p.y=gy(TOP,p.x);const b=5000*G.level;G.score+=b;banner={t:1.2,text:'SUMMIT!',sub:'',then:()=>{G.level++;reset();}};};
 // ---------- drawing ----------
 const srnd=s=>()=>(s=(s*16807)%2147483647)/2147483647;
 function box(c,x,y,w,h,r){c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);c.fill();}
 function drawLedge(c,r){const T=12;
  c.fillStyle='#3d3350';c.beginPath();c.moveTo(r.a,r.yl);c.lineTo(r.b,r.yr);c.lineTo(r.b,r.yr+T);c.lineTo(r.a,r.yl+T);c.closePath();c.fill();
  c.fillStyle='#2a2238';c.beginPath();c.moveTo(r.a,r.yl+T-4);c.lineTo(r.b,r.yr+T-4);c.lineTo(r.b,r.yr+T);c.lineTo(r.a,r.yl+T);c.closePath();c.fill();
  c.fillStyle='#57496e';for(let x=r.a+9;x<r.b-6;x+=23){const y=r.yl+(r.yr-r.yl)*(x-r.a)/(r.b-r.a);c.fillRect(x,y+4,6,3);}
  // snow on top, with soft bumps, and icicles underneath
  c.fillStyle='#f2f7ff';c.beginPath();c.moveTo(r.a,r.yl+2);for(let x=r.a;x<=r.b;x+=12){const y=r.yl+(r.yr-r.yl)*(x-r.a)/(r.b-r.a);c.lineTo(x,y-2-((x*7)%5)*.5);}c.lineTo(r.b,r.yr+3);
  for(let x=r.b;x>=r.a;x-=8){const y=r.yl+(r.yr-r.yl)*(x-r.a)/(r.b-r.a);c.lineTo(x,y+2+((x*13)%7>3?2:0));}c.closePath();c.fill();
  c.fillStyle='#bfe8ff';for(let x=r.a+12;x<r.b-6;x+=22){const y=r.yl+(r.yr-r.yl)*(x-r.a)/(r.b-r.a)+T,l=4+((x*11)%7);c.beginPath();c.moveTo(x-3,y-1);c.lineTo(x,y+l);c.lineTo(x+3,y-1);c.fill();}}
 function drawRope(c,l){const b=gy(l.g,l.x),tp=gy(l.g+1,l.x)+4;c.strokeStyle='#c9a26b';c.lineWidth=2;c.beginPath();c.moveTo(l.x-9,b);c.lineTo(l.x-9,tp);c.moveTo(l.x+9,b);c.lineTo(l.x+9,tp);c.stroke();
  c.strokeStyle='#8b5a2b';c.lineWidth=3;c.beginPath();for(let y=b-7;y>tp;y-=10){c.moveTo(l.x-10,y);c.lineTo(l.x+10,y+1);}c.stroke();}
 function pine(c,x,y,s){c.fillStyle='#163a2c';for(let i=0;i<3;i++){c.beginPath();c.moveTo(x,y-s*(1.05-i*.28)-s*.4);c.lineTo(x-s*(.45-i*.1),y-s*(.25-i*.28)-s*.4+s*.35);c.lineTo(x+s*(.45-i*.1),y-s*(.25-i*.28)-s*.4+s*.35);c.fill();}
  c.fillStyle='#e8f0ff';c.beginPath();c.moveTo(x,y-s*1.45);c.lineTo(x-s*.12,y-s*1.22);c.lineTo(x+s*.12,y-s*1.22);c.fill();c.fillStyle='#4a2e1a';c.fillRect(x-2,y-s*.12,4,s*.12+1);}
 function buildBg(){const cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d'),rnd=srnd(M.seed*977+1);
  const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,M.sky[0]);g.addColorStop(.55,M.sky[1]);g.addColorStop(1,M.sky[2]);c.fillStyle=g;c.fillRect(0,0,W,H);
  for(let i=0;i<90;i++){c.fillStyle=`rgba(255,255,255,${.25+rnd()*.6})`;const s=rnd()<.1?2:1;c.fillRect(rnd()*W,rnd()*H*.55,s,s);}
  const mg=c.createRadialGradient(M.moon,112,10,M.moon,112,46);mg.addColorStop(0,'rgba(255,250,220,.35)');mg.addColorStop(1,'rgba(255,250,220,0)');c.fillStyle=mg;c.fillRect(M.moon-50,60,100,100);c.fillStyle='#fff6dc';c.beginPath();c.arc(M.moon,112,17,0,Math.PI*2);c.fill();c.fillStyle='rgba(190,180,160,.45)';[[-5,-4,4],[6,3,3],[-2,8,2.5]].forEach(([a,b,r])=>{c.beginPath();c.arc(M.moon+a,112+b,r,0,Math.PI*2);c.fill();});
  // two rows of far peaks with snowy tops
  [[300,150,'#2c2c5e',.7],[400,110,'#1f2049',.85]].forEach(([base,amp,col,al])=>{const pts=[];for(let x=-40;x<=W+40;x+=50+rnd()*40)pts.push([x,base-amp*(.3+rnd()*.7)]);
   c.globalAlpha=al;c.fillStyle=col;c.beginPath();c.moveTo(-40,H);pts.forEach(q=>c.lineTo(q[0],q[1]));c.lineTo(W+40,H);c.fill();
   c.fillStyle='#dfe8ff';for(let i=1;i<pts.length-1;i++){const[a,b,d]=[pts[i-1],pts[i],pts[i+1]];if(b[1]>a[1]||b[1]>d[1])continue;c.beginPath();c.moveTo(b[0],b[1]);c.lineTo(b[0]+(a[0]-b[0])*.25,b[1]+(a[1]-b[1])*.25);c.lineTo(b[0]-4,b[1]+(a[1]-b[1])*.18);c.lineTo(b[0]+(d[0]-b[0])*.25,b[1]+(d[1]-b[1])*.25);c.fill();}c.globalAlpha=1;});
  for(let i=0;i<9;i++){const x=rnd()*W;if(Math.abs(x-M.start)>40)pine(c,x,552,22+rnd()*22);}
  for(const l of LAD)drawRope(c,l);for(const r of GIR)drawLedge(c,r);return cv;}
 function drawHero(c,x,y,f,st,ph,lamp){c.save();c.translate(x,y);c.scale(f,1);c.lineCap='round';const sw=Math.sin(ph)*5,k=Math.sin(ph)*4;
  c.strokeStyle='#2b3a67';c.lineWidth=4;c.beginPath();
  if(st==='climb'){c.moveTo(-4,-10);c.lineTo(-4,-2+k);c.moveTo(4,-10);c.lineTo(4,-2-k);}else if(st==='jump'){c.moveTo(-3,-10);c.lineTo(-7,-3);c.moveTo(3,-10);c.lineTo(7,-5);}else{c.moveTo(-3,-10);c.lineTo(-3+sw,-1);c.moveTo(3,-10);c.lineTo(3-sw,-1);}c.stroke();
  c.fillStyle='#ff8a1c';box(c,-11,-25,6,12,2);
  c.fillStyle='#3f8cff';box(c,-6,-26,12,16,4);
  c.strokeStyle='#3f8cff';c.lineWidth=3.5;c.beginPath();
  if(st==='climb'){c.moveTo(-4,-22);c.lineTo(-6,-33-k);c.moveTo(4,-22);c.lineTo(6,-33+k);}else if(st==='jump'){c.moveTo(-3,-22);c.lineTo(-8,-31);c.moveTo(3,-22);c.lineTo(9,-30);}else{c.moveTo(0,-22);c.lineTo(-sw*.8,-14);c.moveTo(1,-22);c.lineTo(5+sw*.5,-15);}c.stroke();
  c.fillStyle='#ffe45e';c.fillRect(-6,-27,12,3);c.fillRect(-9,-27,4,7);
  c.fillStyle='#ffd2a8';c.beginPath();c.arc(1,-32,5.5,0,Math.PI*2);c.fill();
  if(st!=='climb'){c.fillStyle='#222';c.fillRect(3,-33,1.8,2.2);c.fillStyle='#ff9b9b';c.fillRect(2,-30,2.5,1.2);}
  c.fillStyle='#e8304a';c.beginPath();c.arc(1,-33,6,Math.PI,Math.PI*2);c.fill();c.fillRect(-5.5,-34,13,3);c.fillStyle='#fff';c.beginPath();c.arc(1,-40,2.6,0,Math.PI*2);c.fill();
  if(lamp){c.strokeStyle='#8a6a3a';c.lineWidth=1.5;c.beginPath();c.moveTo(7,-16);c.lineTo(7,-12);c.stroke();drawLamp(c,7,-6,.8,t);}
  c.restore();}
 function drawLamp(c,x,y,s,tt){c.save();c.translate(x,y);c.scale(s,s);c.strokeStyle='#8a6a3a';c.lineWidth=1.5;c.beginPath();c.arc(0,-9,4,Math.PI,Math.PI*2);c.stroke();
  c.fillStyle='#5a3d22';c.fillRect(-6,-8,12,3);c.fillRect(-6,6,12,3);c.fillStyle=`rgba(255,${190+Math.sin(tt*12)*30|0},90,1)`;c.fillRect(-5,-5,10,11);c.fillStyle='#fff6c0';c.fillRect(-2,-2,4,6);c.restore();}
 function glow(c,x,y,rad,col){const g=c.createRadialGradient(x,y,0,x,y,rad);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.beginPath();c.arc(x,y,rad,0,Math.PI*2);c.fill();}
 function drawBall(c,x,y,r,rot){const g=c.createRadialGradient(x-r*.35,y-r*.4,r*.1,x,y,r);g.addColorStop(0,'#ffffff');g.addColorStop(1,'#a9c3e8');c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  c.fillStyle='rgba(120,150,200,.55)';for(let i=0;i<3;i++){const a=rot+i*2.1;c.beginPath();c.arc(x+Math.cos(a)*r*.55,y+Math.sin(a)*r*.55,Math.max(1,r*.13),0,Math.PI*2);c.fill();}}
 function drawFrost(c,x,y,dir,ph,s=1){c.save();c.translate(x,y+Math.abs(Math.sin(ph))*-2);c.scale(s,s);c.fillStyle='#a9e8ff';c.beginPath();c.moveTo(-9,0);c.lineTo(-9,-8);c.arc(0,-8,9,Math.PI,0);c.lineTo(9,0);for(let i=0;i<3;i++){c.lineTo(6-i*6,-3);c.lineTo(3-i*6,0);}c.fill();
  c.fillStyle='#e6fbff';c.beginPath();c.moveTo(-5,-15);c.lineTo(-3,-21);c.lineTo(-1,-16);c.lineTo(2,-22);c.lineTo(4,-16);c.fill();
  c.fillStyle='#fff';c.beginPath();c.arc(-3,-9,3,0,Math.PI*2);c.arc(4,-9,3,0,Math.PI*2);c.fill();c.fillStyle='#163a6a';c.fillRect(-3+dir*1.3-1,-10,2,3);c.fillRect(4+dir*1.3-1,-10,2,3);c.fillStyle='#ff9bd0';c.fillRect(-7,-5,3,1.5);c.fillRect(5,-5,3,1.5);c.restore();}
 function drawGem(c,x,y,col,tt){c.fillStyle=col;c.beginPath();c.moveTo(x,y-9);c.lineTo(x+7,y-2);c.lineTo(x,y+8);c.lineTo(x-7,y-2);c.closePath();c.fill();c.fillStyle='rgba(255,255,255,.7)';c.beginPath();c.moveTo(x,y-9);c.lineTo(x+3,y-2);c.lineTo(x,y+1);c.lineTo(x-3,y-2);c.fill();
  const s=Math.max(0,Math.sin(tt*3+x));if(s>.6){c.fillStyle='#fff';c.fillRect(x+5,y-11,1.5,6*s);c.fillRect(x+2.5,y-8.5,6*s,1.5);}}
 function drawFlag(c,x,y,up,tt){c.fillStyle='#d9d9e6';c.fillRect(x-1.5,y-46,3,46);c.fillStyle='#ffe45e';c.beginPath();c.arc(x,y-47,2.5,0,Math.PI*2);c.fill();
  const fy=y-8-up*34;c.fillStyle='#e8304a';c.beginPath();c.moveTo(x+1,fy-6);for(let i=0;i<=6;i++){c.lineTo(x+1+i*4,fy-6+Math.sin(tt*6+i)*1.5*up);}c.lineTo(x+1+24,fy+6);for(let i=6;i>=0;i--){c.lineTo(x+1+i*4,fy+6+Math.sin(tt*6+i)*1.5*up);}c.fill();
  c.fillStyle='#fff';c.beginPath();c.moveTo(x+8,fy+3);c.lineTo(x+12,fy-3);c.lineTo(x+16,fy+3);c.fill();}
 function drawCornice(c){const s=src(),r=GIR[s.g],y=gy(s.g,s.d<0?r.b:r.a),x=s.d<0?W-14:14,w=shed>0?Math.sin(shed*40)*2:0;
  c.fillStyle='#e8f0ff';c.beginPath();c.ellipse(x+w,y-12,30,18,0,Math.PI,0);c.fill();c.beginPath();c.ellipse(x+w-s.d*14,y-24,16,12,0,0,Math.PI*2);c.fill();c.fillStyle='#c4d6f2';c.beginPath();c.ellipse(x+w+s.d*6,y-8,22,6,0,0,Math.PI*2);c.fill();}
 G.render=ctx=>{const[ox,oy]=FX.offset();ctx.save();ctx.translate(ox,oy);ctx.fillStyle='#000';ctx.fillRect(-20,-20,W+40,H+40);if(!bg)bg=buildBg();ctx.drawImage(bg,0,0);ctx.textAlign='center';ctx.textBaseline='middle';
  drawFlag(ctx,M.flag,gy(TOP,M.flag),flagUp,t);drawCornice(ctx);
  for(const s of gems)if(!s.got)drawGem(ctx,s.x,gy(s.g,s.x)-18+Math.sin(t*3+s.x)*2,s.c,t);
  for(const l of lamps)if(!l.got){const ly=gy(l.g,l.x)-16+Math.sin(t*4)*2;ctx.globalCompositeOperation='lighter';glow(ctx,l.x,ly,22,'rgba(255,170,60,.45)');ctx.globalCompositeOperation='source-over';drawLamp(ctx,l.x,ly,1,t);}
  for(const f of frost)drawFrost(ctx,f.x,f.y,f.dir,f.ph,f.born>0?1-f.born/.6:1);
  for(const b of balls)drawBall(ctx,b.x,b.y-b.r,b.r,b.rot);
  if(lanT>0&&!(deathT>0)&&(lanT>2||Math.floor(t*8)%2)){ctx.globalCompositeOperation='lighter';glow(ctx,p.x,p.y-14,44+Math.sin(t*14)*3,'rgba(255,160,60,.42)');ctx.globalCompositeOperation='source-over';}
  if(!(deathT>0&&Math.floor(deathT*8)%2))drawHero(ctx,p.x,p.y,p.face,p.st,p.ph,lanT>0);
  ctx.font='bold 15px monospace';ctx.fillStyle='#ffe45e';for(const q of pops){ctx.globalAlpha=Math.min(1,q.t*2);ctx.fillText(q.txt,q.x,q.y-(.9-q.t)*25);}ctx.globalAlpha=1;
  FX.render(ctx);
  // falling snow
  ctx.fillStyle='rgba(255,255,255,.75)';for(let i=0;i<46;i++){const sp=18+(i%5)*7,y=((i*131.7)+t*sp)%(H+10)-5,x=((i*97.3)%W+Math.sin(t*.8+i)*12+W)%W,s=i%4===0?2.5:1.5;ctx.fillRect(x,y,s,s);}
  ctx.restore();
  // HUD
  ctx.fillStyle='rgba(5,8,30,.55)';box(ctx,W-112,6,106,38,8);Retro.text(ctx,'BONUS',W-59,11,1,'#bfe8ff','center');Retro.text(ctx,String(bonus),W-59,23,2,bonus<1000*G.level?'#ff5a7a':'#fff','center');
  Retro.text(ctx,String(G.score).padStart(6,'0'),10,10,2,'#fff');Retro.text(ctx,'TOP '+String(Math.max(G.score,env.hi())),10,30,1,'#ffb3c4');
  Retro.text(ctx,`${M.name}`,W/2,12,1,'#bfe8ff','center');const nl=clamp(G.lives,0,5);for(let i=0;i<nl;i++){const x=W/2-(nl-1)*9+i*18;ctx.fillStyle='#e8304a';ctx.beginPath();ctx.arc(x,32,6,Math.PI,Math.PI*2);ctx.fill();ctx.fillRect(x-6.5,31,13,3);ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x,25,2.3,0,Math.PI*2);ctx.fill();}
  drawBanner(ctx,W,H,banner);};
 const lg=(name,pts,draw)=>({name,pts,draw,color:'#bfe8ff'});
 const legend=[lg('JUMP A SNOWBALL','1,000',(c,x,y,tt)=>drawBall(c,x,y,10,tt*4)),lg('CRYSTAL','2,000',(c,x,y,tt)=>drawGem(c,x,y,'#7ff5ff',tt)),
  lg('LANTERN MELT','3,000',(c,x,y,tt)=>{c.globalCompositeOperation='lighter';glow(c,x,y,20,'rgba(255,170,60,.5)');c.globalCompositeOperation='source-over';drawLamp(c,x,y+2,1.1,tt);}),
  lg('SUMMIT FLAG','5,000+BONUS',(c,x,y,tt)=>{c.save();c.translate(x-6,y+10);c.scale(.55,.55);drawFlag(c,0,0,1,tt);c.restore();})];
 return Retro.intro(G,{title:'LADDER DASH',color:'#bfe8ff',bg:'#0b1030',stars:true,sub:'CLIMB TO THE SUMMIT!',tableTitle:'POINTS',legend,hi:env.hi,hint:'ARROWS MOVE AND CLIMB - SPACE JUMP - A LANTERN MELTS SNOW'});}

// =====================================================================================================
// 6. TURBO RACER (top-down retro road race)
// =====================================================================================================
function makeRacer(env){
 const W=400,H=600,RW=250,PY=H-90,G={W,H,score:0,lives:3,level:1,levelName:'Stage',over:false};
 const FX=Retro.fx();let lights=4,lastLight=5,oils=[],ospawn=4,spin=0,t=0;
 let dist=0,speed=0,px=W/2,inv=0,cars=[],coins=[],spawn=1,cspawn=2,nitro=3,boost=0,held=false,next=4000,parts=[],banner=null;
 const centre=d=>W/2+Math.sin(d/700)*55+Math.sin(d/1900+1)*35;
 const atY=y=>dist+(PY-y);   // world distance shown at screen y
 const maxV=()=>(430+G.level*40)*(boost>0?1.45:1);
 const COLS=['#2457d6','#f2c218','#1f9d55','#b45bd6','#ff8a1c','#e6e9f2'];
 G.update=(dt,inp)=>{t+=dt;FX.update(dt);parts.forEach(q=>{q.x+=q.vx*dt;q.y+=q.vy*dt;q.t-=dt;});parts=parts.filter(q=>q.t>0);
  // start lights: 3 red, then GO!
  if(lights>-1){lights-=dt;const n=Math.ceil(lights);if(n!==lastLight){lastLight=n;if(n>=1&&n<=3)env.beep(440,.25,'square',.06);else if(n<=0)env.beep(880,.6,'square',.07);}env.engine.set(55+Math.random()*6,.02);if(lights>0)return;}
  if(banner){banner.t-=dt;if(banner.t<=0){const f=banner.then;banner=null;if(f)f();}env.engine.set(50,.01);return;}
  env.engine.set(55+speed*.38,.028);
  const nit=inp.f&&!held;held=inp.f;if(nit&&nitro>0&&boost<=0){nitro--;boost=2.2;env.beep(300,.5,'sawtooth',.05,3);}
  if(boost>0)boost-=dt;if(inv>0)inv-=dt;
  if(inp.u||boost>0)speed+=320*dt;else if(inp.d)speed-=520*dt;else speed+=(Math.min(260,maxV())-speed)*dt*.6;
  speed=clamp(speed,0,maxV());if(spin>0){spin-=dt;px=clamp(px+Math.sin(t*18)*160*dt,18,W-18);speed*=Math.pow(.5,dt);}else px=clamp(px+(inp.r-inp.l)*(150+speed*.35)*dt,18,W-18);
  ospawn-=dt;if(ospawn<=0){ospawn=R(3,6)/Math.min(2,1+G.level*.15);oils.push({lane:R(-1,1),wy:dist+PY+R(120,220)});}
  oils=oils.filter(o=>{const y=PY-(o.wy-dist),x=centre(o.wy)+o.lane*RW/3;if(y>H+30)return false;if(spin<=0&&inv<=0&&Math.abs(x-px)<24&&Math.abs(y-PY)<30){spin=1.1;env.beep(160,.6,'sawtooth',.04,2.5);FX.burst(px,PY,['#121625','#4a4f63','#fff'],18,140,.6,3);}return true;});
  const off=Math.abs(px-centre(dist))>RW/2-14;if(off){speed*=Math.pow(.35,dt);if(Math.random()<.3)parts.push({x:px+R(-10,10),y:PY+20,vx:R(-40,40),vy:R(40,90),t:.4,c:'#7a5b2a'});}
  dist+=speed*dt;G.score+=Math.round(speed*dt*.35);
  spawn-=dt;if(spawn<=0){spawn=Math.max(.45,1.3-G.level*.1)*(0.6+Math.random()*.8);const wy=dist+PY+R(80,160);cars.push({lane:R(-1,1),wy,v:R(140,240)+G.level*10,c:pick(COLS),passed:false});}
  cspawn-=dt;if(cspawn<=0){cspawn=R(1,3);coins.push({lane:R(-1,1),wy:dist+PY+R(100,200)});}
  for(const c of cars)c.wy+=c.v*dt;
  const pr={x:px,y:PY};
  cars=cars.filter(c=>{const y=PY-(c.wy-dist),x=centre(c.wy)+c.lane*RW/3;if(y>H+60){return false;}if(!c.passed&&y>PY+40){c.passed=true;G.score+=200*G.level;}
   if(inv<=0&&Math.abs(x-pr.x)<26&&Math.abs(y-pr.y)<46){G.lives--;inv=2;speed*=.2;env.beep(80,.5,'sawtooth',.07,.3);env.noise(.8,.12,600);FX.burst(px,PY-20,['#ffe45e','#ff8a1c','#fff',c.c],40,240,.9,4);FX.shake(14);for(let i=0;i<20;i++)parts.push({x:px,y:PY,vx:R(-160,160),vy:R(-160,160),t:.6,c:pick(['#ffe45e','#ff8a1c','#fff'])});if(G.lives<=0)banner={t:1.6,text:'GAME OVER',sub:'',then:()=>G.over=true};return false;}return y>-400;});
  coins=coins.filter(c=>{const y=PY-(c.wy-dist),x=centre(c.wy)+c.lane*RW/3;if(y>H+30)return false;if(Math.abs(x-px)<24&&Math.abs(y-PY)<36){G.score+=500*G.level;env.beep(1300,.12,'triangle',.05,1.4);return false;}return true;});
  if(dist>=next){const b=5000*G.level;G.score+=b;next+=4000+G.level*800;FX.burst(px,PY-60,Retro.CYCLE,60,260,1.3,4);banner={t:2,text:'EXTENDED PLAY!',sub:`STAGE ${G.level+1} - +${fmtN(b)} - NITRO REFILLED`,then:()=>{G.level++;nitro=3;}};env.beep(880,.4,'triangle',.06,1.8);}};
 G._clear=()=>{dist=next;G.update(.016,{l:0,r:0,u:0,d:0,f:0});};
 function car(ctx,x,y,col,me){ctx.fillStyle=col;ctx.fillRect(x-14,y-24,28,48);ctx.fillStyle='#121625';ctx.fillRect(x-17,y-18,5,12);ctx.fillRect(x+12,y-18,5,12);ctx.fillRect(x-17,y+8,5,12);ctx.fillRect(x+12,y+8,5,12);
  ctx.fillStyle=me?'#bfe9ff':'#3a3f55';ctx.fillRect(x-10,y-14,20,9);ctx.fillStyle='rgba(255,255,255,.7)';if(me){ctx.fillRect(x-3,y-24,6,48);}else ctx.fillRect(x-10,y+12,20,4);}
 G.render=ctx=>{const[ox,oy]=FX.offset();ctx.save();ctx.translate(ox,oy);ctx.fillStyle='#2f9a4a';ctx.fillRect(-20,-20,W+40,H+40);
  for(let y=0;y<H;y+=4){const d=atY(y),c=centre(d),stripe=Math.floor(d/40)%2;ctx.fillStyle=stripe?'#2f9a4a':'#34a853';ctx.fillRect(0,y,W,4);ctx.fillStyle='#4a4f63';ctx.fillRect(c-RW/2,y,RW,4);ctx.fillStyle=stripe?'#e51c35':'#fff';ctx.fillRect(c-RW/2-8,y,8,4);ctx.fillRect(c+RW/2,y,8,4);
   if(Math.floor(d/50)%2===0){ctx.fillStyle='#e6e9f2';ctx.fillRect(c-RW/6-2,y,4,4);ctx.fillRect(c+RW/6-2,y,4,4);}}
  for(let i=0;i<8;i++){const d=Math.floor((dist+H)/150)*150-i*150,y=PY-(d-dist),c=centre(d);ctx.font=`22px ${EMOJI_FONT}`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(i%2?'🌳':'🌲',c-RW/2-40,y);ctx.fillText(i%2?'🌲':'🌳',c+RW/2+40,y+70);}
  for(const o of oils){const y=PY-(o.wy-dist),x=centre(o.wy)+o.lane*RW/3;ctx.fillStyle='#121625';ctx.beginPath();ctx.ellipse(x,y,20,12,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='rgba(120,90,255,.35)';ctx.beginPath();ctx.ellipse(x-5,y-3,8,4,0,0,Math.PI*2);ctx.fill();}
  ctx.font=`22px ${EMOJI_FONT}`;for(const c of coins){const y=PY-(c.wy-dist),x=centre(c.wy)+c.lane*RW/3;ctx.fillText('🪙',x,y);}
  for(const c of cars){const y=PY-(c.wy-dist),x=centre(c.wy)+c.lane*RW/3;car(ctx,x,y,c.c,false);}
  if(!(inv>0&&Math.floor(inv*8)%2)){car(ctx,px,PY,env.themeCol||'#e51c35',true);AVH(env,ctx,px,PY,22);}
  if(boost>0){ctx.fillStyle='#ff8a1c';ctx.fillRect(px-8,PY+24,6,R(10,22));ctx.fillRect(px+2,PY+24,6,R(10,22));}
  for(const q of parts){ctx.globalAlpha=q.t/.6;ctx.fillStyle=q.c;ctx.fillRect(q.x-2,q.y-2,4,4);}ctx.globalAlpha=1;
  FX.render(ctx);ctx.restore();
  // pixel dashboard
  ctx.fillStyle='rgba(0,0,0,.65)';ctx.fillRect(6,6,W-12,40);Retro.text(ctx,String(G.score).padStart(7,'0'),14,12,2,'#ffe45e');Retro.text(ctx,`HI ${Math.max(G.score,env.hi())}`,14,32,1,'#9aa3c7');
  Retro.text(ctx,`${Math.round(speed/3)}`,W-58,12,2,boost>0?Retro.cyc(t):'#fff','right');Retro.text(ctx,'KM/H',W-14,16,1,'#9aa3c7','right');Retro.text(ctx,'NITRO',W-14,32,1,'#ff8a1c','right');for(let i=0;i<nitro;i++){ctx.fillStyle='#ff8a1c';ctx.fillRect(W-58-i*9,32,6,7);}
  const prog=1-Math.max(0,next-dist)/(4000+(G.level-1)*800);ctx.fillStyle='#4a4f63';ctx.fillRect(W/2-60,14,120,8);ctx.fillStyle='#3cff6a';ctx.fillRect(W/2-60,14,120*clamp(prog,0,1),8);Retro.text(ctx,`STAGE ${G.level}`,W/2,28,1,'#fff','center');
  if(lights>0){ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(W/2-80,H/2-50,160,70);for(let k=0;k<3;k++){ctx.fillStyle=Math.ceil(lights)<=3-k?'#ff2d55':'#3a1020';if(Math.ceil(lights)<=0)ctx.fillStyle='#3cff6a';ctx.beginPath();ctx.arc(W/2-45+k*45,H/2-15,16,0,Math.PI*2);ctx.fill();}}
  if(lights<=0&&lights>-1)Retro.text(ctx,'GO!',W/2,H/2-40,5,'#3cff6a','center');
  if(spin>0)Retro.text(ctx,'OIL SLICK!',W/2,PY-80,2,'#ffe45e','center');
  drawBanner(ctx,W,H,banner);};
 const legend=[{name:'COIN',pts:'500',draw:(c,x,y)=>{c.font=`22px ${EMOJI_FONT}`;c.textAlign='center';c.textBaseline='middle';c.fillText('🪙',x,y);}},{name:'OVERTAKE',pts:'200',draw:(c,x,y)=>car(c,x,y,'#2457d6',false)},{name:'CHECKPOINT',pts:'5,000',draw:(c,x,y)=>{for(let k=0;k<6;k++){c.fillStyle=k%2?'#fff':'#121625';c.fillRect(x-24+k*8,y-6,8,6);c.fillStyle=k%2?'#121625':'#fff';c.fillRect(x-24+k*8,y,8,6);}}},{name:'AVOID OIL',pts:'SPIN!',draw:(c,x,y)=>{c.fillStyle='#4a4f63';c.fillRect(x-28,y-14,56,28);c.fillStyle='#121625';c.beginPath();c.ellipse(x,y,20,10,0,0,Math.PI*2);c.fill();}}].map(e=>({...e,color:'#ffe45e'}));
 return Retro.intro(G,{title:'TURBO RACER',color:'cycle',sub:'RACE TO THE NEXT CHECKPOINT',tableTitle:'POINTS',legend,bg:'#0b1236',stars:true,hi:env.hi,hint:'LEFT RIGHT STEER - UP GO - DOWN BRAKE - SPACE NITRO'});}

// =====================================================================================================
// 7. SUPER SNAKE
// =====================================================================================================
function makeSnake(env){
 // Run 1 (AI): Super Snake moves to a garden. Fruit instead of footballs, a ladybird to chase,
 // a turn queue so quick double turns always count, a smooth tapered snake, lawn and hedges.
 const two=env.players===2,N=24,C=20,W=N*C,H=N*C,G={W,H,score:0,lives:3,level:1,levelName:'Level',over:false,scores:[0,0],livesArr:[3,3]};
 const FX=Retro.fx(),PER_LEVEL=8;
 const LAYOUTS=[[],
  [...Array(10)].flatMap((_,i)=>[[7+i,7],[7+i,16]]),
  [[5,5],[6,5],[5,6],[6,6],[17,5],[18,5],[17,6],[18,6],[5,17],[6,17],[5,18],[6,18],[17,17],[18,17],[17,18],[18,18]],
  [...Array(9)].flatMap((_,i)=>[[11,7+i],[12,7+i]]).concat([...Array(6)].flatMap((_,i)=>[[5+i,11],[13+i,11]])),
  [...Array(14)].flatMap((_,i)=>i>4&&i<9?[]:[[5+i,5],[5+i,18],[5,5+i],[18,5+i]])];
 // snake colours: [head, body, pattern, belly]
 const COL=[['#ffd23f','#f5b82e','#e0662a','#fff1a8'],['#ff9ad8','#ff6fd0','#a43ad6','#ffd6f2']];
 // fruit kinds: points (×level) and how often they turn up
 const FRUIT=[{n:'APPLE',p:500,w:5},{n:'CHERRIES',p:750,w:3},{n:'PEAR',p:1000,w:2},{n:'STRAWBERRY',p:1500,w:1}];
 let food,bug=null,t=0,eaten=0,clock=0,pops=[],walls=new Set(),lawn=null,banner={t:1.6,text:'LEVEL 1',sub:two?'2 SNAKES - EAT MORE THAN YOUR RIVAL!':'EAT THE FRUIT - CHASE THE LADYBIRD'};
 const key=(x,y)=>x+','+y,isWall=(x,y)=>x<1||y<1||x>N-2||y>N-2||walls.has(key(x,y));
 const setLayout=()=>{walls=new Set(LAYOUTS[(G.level-1)%LAYOUTS.length].map(([x,y])=>key(x,y)));lawn=null;};
 const S=(two?[0,1]:[0]).map(i=>({i,lives:3,score:0,deathT:0,combo:1,lastEat:-9,out:false,q:[],held:'',tongue:0}));
 const occupied=(x,y)=>S.some(s=>!s.out&&s.sn&&s.sn.some(p=>p[0]===x&&p[1]===y));
 const taken=(x,y)=>isWall(x,y)||occupied(x,y)||(food&&food.x===x&&food.y===y)||(bug&&bug.x===x&&bug.y===y);
 const free=()=>{let x,y,k=0;do{x=R(1,N-2);y=R(1,N-2);k++;}while(k<500&&(taken(x,y)||S.some(s=>s.sn&&!s.out&&Math.abs(s.sn[0][0]-x)+Math.abs(s.sn[0][1]-y)<3)));return[x,y];};
 const newFood=()=>{let r=Math.random()*11,k=0;while(r>FRUIT[k].w){r-=FRUIT[k].w;k++;}const[x,y]=free();food={x,y,k,born:clock};};
 function reset(s){if(s.i===0){s.sn=[[4,3],[3,3],[2,3]];s.dir=[1,0];}else{s.sn=[[19,20],[20,20],[21,20]];s.dir=[-1,0];}s.prev=s.sn.map(p=>p.slice());s.q=[];s.combo=1;}
 setLayout();S.forEach(reset);newFood();
 const interval=()=>Math.max(.055,.14-G.level*.012);
 // queue a turn (up to 3 ahead) so two quick key presses inside one step both count
 const DIRS={l:[-1,0],r:[1,0],u:[0,-1],d:[0,1]};
 function queue(s,d){const last=s.q.length?s.q[s.q.length-1]:s.dir;if((d[0]===last[0]&&d[1]===last[1])||(d[0]===-last[0]&&d[1]===-last[1]))return;if(s.q.length<3)s.q.push(d);}
 function crash(s){s.lives--;s.deathT=1.4;env.beep(90,.5,'sawtooth',.07,.3);env.noise(.7,.09,700);FX.shake(10);s.sn.forEach((p,i)=>{if(i%2===0)FX.burst(p[0]*C+C/2,p[1]*C+C/2,[COL[s.i][0],COL[s.i][2],'#fff'],6,120,.8,3);});}
 function moveBug(){if(!bug)return;// the ladybird wanders, and scurries away from a snake head that gets close
  const h=S[0].sn[0],opts=[[1,0],[-1,0],[0,1],[0,-1]].map(d=>[bug.x+d[0],bug.y+d[1],d]).filter(([x,y])=>!isWall(x,y)&&!occupied(x,y)&&!(food&&food.x===x&&food.y===y));
  if(!opts.length)return;const near=Math.abs(h[0]-bug.x)+Math.abs(h[1]-bug.y)<5;
  let best=opts[0];if(near){let bd=-1;for(const o of opts){const dd=Math.abs(h[0]-o[0])+Math.abs(h[1]-o[1])+Math.random()*1.5;if(dd>bd){bd=dd;best=o;}}}
  else{const same=opts.find(o=>o[2][0]===bug.d[0]&&o[2][1]===bug.d[1]);best=same&&Math.random()<.7?same:pick(opts);}
  bug.px=bug.x;bug.py=bug.y;bug.x=best[0];bug.y=best[1];bug.d=best[2];bug.mt=0;}
 function eat(s,h){const f=FRUIT[food.k];eaten++;s.combo=clock-s.lastEat<3?Math.min(5,s.combo+1):1;s.lastEat=clock;const pts=f.p*G.level*s.combo;s.score+=pts;
  pops.push({x:h[0]*C+C/2,y:h[1]*C,t:.9,txt:s.combo>1?`${fmtN(pts)} X${s.combo}`:fmtN(pts),c:COL[s.i][0]});
  env.beep(660+s.combo*110,.07,'square',.04,1.35);setTimeout(()=>env.beep(990+s.combo*110,.06,'square',.03,1.2),55);
  FX.burst(h[0]*C+C/2,h[1]*C+C/2,['#fff','#ff4a4a','#7be05a'],10,120,.5,2);newFood();
  if(eaten%5===0&&!bug){const[x,y]=free();bug={x,y,px:x,py:y,d:[1,0],t:9,mt:0};env.beep(1200,.05,'triangle',.04,1.5);}
  if(eaten%PER_LEVEL===0){const b=5000*G.level;S.forEach(x=>{if(!x.out)x.score+=b;});env.beep(523,.1,'square',.05);setTimeout(()=>env.beep(659,.1,'square',.05),110);setTimeout(()=>env.beep(784,.2,'square',.05),220);
   banner={t:1.8,text:`LEVEL ${G.level+1}!`,sub:`+${fmtN(b)} - NEW GARDEN - A BIT FASTER`,then:()=>{G.level++;setLayout();S.forEach(x=>{if(!x.out)reset(x);});bug=null;newFood();}};}}
 G.update=(dt,i1,i2)=>{clock+=dt;FX.update(dt);pops.forEach(p=>{p.t-=dt;p.y-=18*dt;});pops=pops.filter(p=>p.t>0);
  if(banner){banner.t-=dt;if(banner.t<=0){const f=banner.then;banner=null;if(f)f();}return;}
  const ins=[i1,i2||{}];
  for(const s of S){if(s.out)continue;const inp=ins[s.i];let now='';for(const k of ['l','r','u','d'])if(inp[k]&&!s.held.includes(k))now=k;s.held=['l','r','u','d'].filter(k=>inp[k]).join('');if(now)queue(s,DIRS[now]);
   s.tongue=Math.max(0,s.tongue-dt);if(s.tongue<=0&&Math.random()<dt*.5)s.tongue=.35;
   if(s.deathT>0){s.deathT-=dt;if(s.deathT<=0){if(s.lives<=0)s.out=true;else reset(s);}}}
  if(bug){bug.t-=dt;bug.mt+=dt;if(bug.t<=0){FX.burst(bug.x*C+C/2,bug.y*C+C/2,['#ff3b3b','#222'],8,90,.5,2);bug=null;}else if(bug.mt>=.32)moveBug();}
  t+=dt;
  if(t>=interval()){t=0;
   const live=S.filter(s=>!s.out&&s.deathT<=0);
   for(const s of live){if(s.q.length)s.dir=s.q.shift();s.next=[s.sn[0][0]+s.dir[0],s.sn[0][1]+s.dir[1]];s.prev=s.sn.map(p=>p.slice());}
   for(const s of live){const h=s.next;const hitBody=S.some(o=>!o.out&&o.sn.some((p,j)=>p[0]===h[0]&&p[1]===h[1]&&!(o===s&&j===o.sn.length-1)));const headOn=live.some(o=>o!==s&&o.next[0]===h[0]&&o.next[1]===h[1]);
    if(isWall(h[0],h[1])||hitBody||headOn){crash(s);continue;}
    s.sn.unshift(h);
    if(h[0]===food.x&&h[1]===food.y)eat(s,h);
    else if(bug&&h[0]===bug.x&&h[1]===bug.y){const p=3000*G.level;s.score+=p;pops.push({x:h[0]*C+C/2,y:h[1]*C,t:1.1,txt:fmtN(p),c:'#ff5a5a'});bug=null;env.beep(1500,.2,'triangle',.06,1.4);FX.burst(h[0]*C+C/2,h[1]*C+C/2,Retro.CYCLE,24,160,.7,3);}
    else s.sn.pop();}}
  G.scores=two?S.map(s=>s.score):[S[0].score,0];G.score=Math.max(...S.map(s=>s.score));G.lives=S[0].lives;G.livesArr=S.map(s=>Math.max(0,s.lives));
  if(!banner&&S.every(s=>s.out)){banner={t:1.2,text:'GAME OVER',color:'#ff2d55',then:()=>G.over=true};}};
 G.swipe=(dx,dy)=>{queue(S[0],Math.abs(dx)>Math.abs(dy)?[Math.sign(dx),0]:[0,Math.sign(dy)]);};
 G._peek=()=>({sn:S[0].sn,dir:S[0].dir,q:S[0].q,food,bug,isWall,occupied,banner:!!banner,eaten});// for test drives
 G._clear=()=>{eaten=PER_LEVEL-1;const s=S[0];const h=[s.sn[0][0]+s.dir[0],s.sn[0][1]+s.dir[1]];if(!isWall(h[0],h[1])){food.x=h[0];food.y=h[1];}};
 // ---------- drawing ----------
 function drawFruit(c,k,x,y,sc=1){c.save();c.translate(x,y);c.scale(sc,sc);
  const ball=(bx,by,r,col,hl)=>{c.fillStyle=col;c.beginPath();c.arc(bx,by,r,0,Math.PI*2);c.fill();c.fillStyle=hl;c.beginPath();c.arc(bx-r*.35,by-r*.35,r*.3,0,Math.PI*2);c.fill();};
  const leaf=(lx,ly,a)=>{c.fillStyle='#4fc24a';c.beginPath();c.ellipse(lx,ly,4,2,a,0,Math.PI*2);c.fill();};
  c.strokeStyle='#6b3d1f';c.lineWidth=1.6;c.lineCap='round';
  if(k===0){c.beginPath();c.moveTo(0,-5);c.lineTo(1,-9);c.stroke();leaf(4,-8,-.5);ball(0,1,7,'#e8322b','#ff9a8a');}
  else if(k===1){c.beginPath();c.moveTo(-4,0);c.quadraticCurveTo(-2,-8,2,-9);c.moveTo(4,1);c.quadraticCurveTo(3,-6,2,-9);c.stroke();leaf(5,-8,.4);ball(-4,3,4.6,'#c4122f','#ff8a9a');ball(4,4,4.6,'#d9163a','#ff8a9a');}
  else if(k===2){c.beginPath();c.moveTo(0,-7);c.lineTo(1,-10);c.stroke();leaf(-4,-8,.5);c.fillStyle='#b8d93a';c.beginPath();c.arc(0,-3,4.2,0,Math.PI*2);c.arc(0,3,6.5,0,Math.PI*2);c.fill();c.fillStyle='#e6f59a';c.beginPath();c.arc(-2.5,1,1.8,0,Math.PI*2);c.fill();}
  else{c.fillStyle='#ef2b44';c.beginPath();c.moveTo(-7,-3);c.quadraticCurveTo(0,-7,7,-3);c.quadraticCurveTo(5,6,0,9);c.quadraticCurveTo(-5,6,-7,-3);c.fill();c.fillStyle='#ffe28a';for(const[a,b]of[[-3,0],[2,-1],[0,3],[-1,6],[4,3]])c.fillRect(a,b,1.4,1.4);c.fillStyle='#3fae3a';c.beginPath();c.moveTo(-6,-4);c.lineTo(0,-8);c.lineTo(6,-4);c.lineTo(0,-3);c.fill();}
  c.restore();}
 function drawBug(c,x,y,a,tt){c.save();c.translate(x,y);c.rotate(a);c.strokeStyle='#1a1a1a';c.lineWidth=1.4;const w=Math.sin(tt*30)*1.5;
  for(const s of[-1,1])for(const o of[-3,0,3]){c.beginPath();c.moveTo(o,0);c.lineTo(o+(s*o===0?w:w*s),s*8);c.stroke();}
  c.fillStyle='#1a1a1a';c.beginPath();c.arc(6,0,3.6,0,Math.PI*2);c.fill();c.fillStyle='#e8241e';c.beginPath();c.ellipse(-1,0,7,6.5,0,0,Math.PI*2);c.fill();
  c.strokeStyle='#1a1a1a';c.lineWidth=1;c.beginPath();c.moveTo(5,0);c.lineTo(-8,0);c.stroke();c.fillStyle='#1a1a1a';for(const[a,b]of[[-3,-3],[-3,3],[1,-3.5],[1,3.5],[-6,0]]){c.beginPath();c.arc(a,b,1.3,0,Math.PI*2);c.fill();}
  c.fillStyle='#fff';c.fillRect(7,-2,1.2,1.2);c.fillRect(7,1,1.2,1.2);c.restore();}
 function paintLawn(){lawn=document.createElement('canvas');lawn.width=W;lawn.height=H;const c=lawn.getContext('2d');
  // garden wall round the edge (bricks), then the lawn on top
  c.fillStyle='#8a4b2a';c.fillRect(0,0,W,H);c.fillStyle='#a85d34';for(let y=0;y<H;y+=10)for(let x=(y/10)%2?-10:0;x<W;x+=20)c.fillRect(x+1,y+1,18,8);
  c.fillStyle='#2f7a35';c.fillRect(C,C,W-2*C,H-2*C);for(let y=1;y<N-1;y++){c.fillStyle=y%2?'#33843a':'#2c7432';c.fillRect(C,y*C,W-2*C,C);}// mown stripes
  let sd=7;const rnd=()=>(sd=(sd*9301+49297)%233280)/233280;
  for(let i=0;i<260;i++){const x=C+rnd()*(W-2*C),y=C+rnd()*(H-2*C);c.fillStyle=rnd()<.5?'#3f9446':'#276a2d';c.fillRect(x,y,1.5,3);}
  for(let i=0;i<14;i++){const x=C+rnd()*(W-2*C),y=C+rnd()*(H-2*C);c.fillStyle=rnd()<.5?'#fff':'#ffe45e';for(const[a,b]of[[-2,0],[2,0],[0,-2],[0,2]])c.fillRect(x+a-1,y+b-1,2,2);c.fillStyle='#f5a623';c.fillRect(x-1,y-1,2,2);}
  c.fillStyle='rgba(0,0,0,.25)';c.fillRect(C,C,W-2*C,3);c.fillRect(C,C,3,H-2*C);
  for(const k of walls){const[x,y]=k.split(',').map(Number);const X=x*C,Y=y*C;c.fillStyle='rgba(0,0,0,.25)';c.fillRect(X+2,Y+3,C,C);c.fillStyle='#1d5a24';c.fillRect(X,Y,C,C);
   for(const[a,b,r]of[[5,6,6],[14,6,6],[10,12,7],[5,15,5],[15,15,5]]){c.fillStyle='#2f8a36';c.beginPath();c.arc(X+a,Y+b,r,0,Math.PI*2);c.fill();c.fillStyle='#45a84a';c.beginPath();c.arc(X+a-1.5,Y+b-1.5,r*.45,0,Math.PI*2);c.fill();}}}
 const pos=(s,i,ff)=>{const p=s.sn[i],q=s.prev[i]||s.prev[s.prev.length-1]||p;return[(q[0]+(p[0]-q[0])*ff)*C+C/2,(q[1]+(p[1]-q[1])*ff)*C+C/2];};
 function drawSnake(c,s,ff){const col=COL[s.i],n=s.sn.length,dead=s.deathT>0&&Math.floor(s.deathT*8)%2;const P=[];for(let i=0;i<n;i++)P.push(pos(s,i,ff));
  // tail end creeps smoothly towards where the second-to-last segment was
  const wid=i=>C*(.86-.42*Math.max(0,(i-(n-4))/4));c.lineCap='round';c.lineJoin='round';
  c.strokeStyle='rgba(0,0,0,.28)';for(let i=n-1;i>0;i--){c.lineWidth=wid(i);c.beginPath();c.moveTo(P[i][0]+2,P[i][1]+3);c.lineTo(P[i-1][0]+2,P[i-1][1]+3);c.stroke();}
  for(let i=n-1;i>0;i--){c.lineWidth=wid(i);c.strokeStyle=dead?'#fff':col[1];c.beginPath();c.moveTo(P[i][0],P[i][1]);c.lineTo(P[i-1][0],P[i-1][1]);c.stroke();}
  if(!dead)for(let i=1;i<n;i++)if(i%2===0){c.fillStyle=col[2];const[x,y]=P[i];const r=wid(i)*.22;c.beginPath();c.moveTo(x,y-r);c.lineTo(x+r,y);c.lineTo(x,y+r);c.lineTo(x-r,y);c.fill();}
  const[hx,hy]=P[0],d=s.dir,px=-d[1],py=d[0];
  if(s.tongue>0&&!dead&&s.deathT<=0){const L=7+Math.sin(s.tongue*30)*2;c.strokeStyle='#ff3b5c';c.lineWidth=1.6;c.beginPath();c.moveTo(hx+d[0]*8,hy+d[1]*8);const tx=hx+d[0]*(8+L),ty=hy+d[1]*(8+L);c.lineTo(tx,ty);c.lineTo(tx+d[0]*3+px*2.5,ty+d[1]*3+py*2.5);c.moveTo(tx,ty);c.lineTo(tx+d[0]*3-px*2.5,ty+d[1]*3-py*2.5);c.stroke();}
  c.fillStyle=dead?'#fff':col[0];c.beginPath();c.ellipse(hx+d[0]*1.5,hy+d[1]*1.5,d[0]?C*.56:C*.48,d[1]?C*.56:C*.48,0,0,Math.PI*2);c.fill();
  for(const sg of[-1,1]){const ex=hx+d[0]*3+px*4.2*sg,ey=hy+d[1]*3+py*4.2*sg;c.fillStyle='#fff';c.beginPath();c.arc(ex,ey,3.1,0,Math.PI*2);c.fill();c.fillStyle='#121625';
   if(s.deathT>0){c.fillRect(ex-2,ey-.6,4,1.2);}else{c.beginPath();c.arc(ex+d[0]*1.2,ey+d[1]*1.2,1.7,0,Math.PI*2);c.fill();}}}
 G.render=ctx=>{const[ox,oy]=FX.offset();ctx.save();ctx.translate(ox,oy);ctx.fillStyle='#5c321c';ctx.fillRect(-20,-20,W+40,H+40);if(!lawn)paintLawn();ctx.drawImage(lawn,0,0);
  // fruit pops in, then bobs
  const age=clock-food.born,grow=Math.min(1,age*5);ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(food.x*C+C/2,food.y*C+C-3,6*grow,2.5*grow,0,0,Math.PI*2);ctx.fill();
  drawFruit(ctx,food.k,food.x*C+C/2,food.y*C+C/2-1+Math.sin(clock*5)*1.2,grow*(1+Math.max(0,.25-age)));
  if(bug){const k=Math.min(1,bug.mt/.32),bx=(bug.px+(bug.x-bug.px)*k)*C+C/2,by=(bug.py+(bug.y-bug.py)*k)*C+C/2;if(bug.t>2.5||Math.floor(bug.t*8)%2)drawBug(ctx,bx,by,Math.atan2(bug.d[1],bug.d[0]),clock);
   ctx.fillStyle='rgba(0,0,0,.4)';ctx.fillRect(bx-10,by+12,20,3);ctx.fillStyle='#ff5a5a';ctx.fillRect(bx-10,by+12,20*bug.t/9,3);}
  const f=banner?1:Math.min(1,t/interval());
  for(const s of S){if(s.out)continue;drawSnake(ctx,s,s.deathT>0?1:f);}
  for(const p of pops){ctx.globalAlpha=Math.min(1,p.t*2);Retro.text(ctx,p.txt,p.x+1,p.y+1,1,'#000','center');Retro.text(ctx,p.txt,p.x,p.y,1,p.c||'#ffe45e','center');}ctx.globalAlpha=1;
  FX.render(ctx);ctx.restore();
  const ink='#ffe9c9';
  if(two){Retro.text(ctx,`${(env.names[0]||'P1').slice(0,8)} ${S[0].score}`,8,6,1,ink);Retro.text(ctx,`${(env.names[1]||'P2').slice(0,8)} ${S[1].score}`,W-8,6,1,ink,'right');}
  else{const s=S[0];Retro.text(ctx,String(s.score),8,6,1,ink);Retro.text(ctx,`HI ${Math.max(s.score,env.hi())}`,W-8,6,1,ink,'right');if(s.combo>1&&clock-s.lastEat<3)Retro.text(ctx,`COMBO X${s.combo}`,W/2,6,1,'#ffe45e','center');}
  // fruit still needed for the next level, as little dots along the bottom wall
  const got=eaten%PER_LEVEL,dx=14,x0=W/2-(PER_LEVEL-1)*dx/2;Retro.text(ctx,'NEXT LEVEL',x0-14,H-13,1,ink,'right');
  for(let i=0;i<PER_LEVEL;i++){ctx.fillStyle=i<got?'#7be05a':'rgba(0,0,0,.45)';ctx.beginPath();ctx.arc(x0+i*dx,H-10,4.5,0,Math.PI*2);ctx.fill();}
  drawBanner(ctx,W,H,banner);};
 const fl=k=>(c,x,y)=>drawFruit(c,k,x,y,1.5);
 const legend=[{name:'APPLE',pts:'500',draw:fl(0)},{name:'CHERRIES',pts:'750',draw:fl(1)},{name:'PEAR',pts:'1,000',draw:fl(2)},{name:'STRAWBERRY',pts:'1,500',draw:fl(3)},
  {name:'LADYBIRD',pts:'3,000',draw:(c,x,y,tt)=>drawBug(c,x,y,-Math.PI/2,tt||0)},{name:'QUICK EATS',pts:'COMBO X5',draw:(c,x,y)=>{for(let i=0;i<5;i++){c.fillStyle=i?'#f5b82e':'#ffd23f';c.beginPath();c.arc(x+20-i*10,y,5,0,Math.PI*2);c.fill();}}}].map(e=>({...e,color:'#ffd23f'}));
 return Retro.intro(G,{title:'SUPER SNAKE',color:'#ffd23f',sub:two?'2 PLAYERS - DON\'T CRASH INTO YOUR RIVAL':'A NEW GARDEN EVERY LEVEL',tableTitle:'POINTS',legend,bg:'#1d4d22',hi:env.hi,hint:two?'P1: W A S D   P2: ARROW KEYS':'ARROWS OR SWIPE TO STEER - DON\'T HIT THE HEDGES OR YOUR TAIL'});}

GAME_LIST.push({id:'ladder',name:'Ladder Dash',icon:'🏔️',desc:'Climb the snowy mountain, jump the rolling snowballs and raise your flag on the summit!'},{id:'racer',name:'Turbo Racer',icon:'🏎️',desc:'Race the winding road — dodge traffic, grab coins, use nitro!'},{id:'snake',name:'Super Snake',icon:'🐍',desc:'Eat the fruit, chase the ladybird and don’t bite your tail!',two:'sim'});
Object.assign(PADS,{ladder:[['l','r'],['u','d','f']],racer:[['l','r'],['d','u','f']],snake:[['l','r'],['u','d']]});
Object.assign(GAMES,{ladder:makeLadder,racer:makeRacer,snake:makeSnake});

// =====================================================================================================
// 8. PINBALL (flippers, plunger, bumpers, slingshots, drop targets, G-O-A-L lanes)
// =====================================================================================================
function makePinball(env){
 const W=400,H=660,G={W,H,score:0,lives:3,level:1,levelName:'Ball',over:false},FX=Retro.fx();
 const LANE=348,R0=8;
 // walls: list of segments [x1,y1,x2,y2,bounce]
 const walls=[],arc=(cx,cy,r,a0,a1,n)=>{let p=null;for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n,q=[cx+Math.cos(a)*r,cy+Math.sin(a)*r];if(p)walls.push([p[0],p[1],q[0],q[1],.55]);p=q;}};
 arc(200,200,180,Math.PI,Math.PI*2,28);                      // top dome (x 20..380)
 walls.push([20,200,20,500,.55],[380,200,380,660,.4],[LANE,660,LANE,236,.4]);
 walls.push([20,500,118,586,.4],[LANE,500,252,586,.4]);       // slopes into the flippers
 walls.push([LANE,236,LANE-26,214,.4]);                         // guide at top of the lane
 const slings=[[56,462,104,536],[LANE-36+4,462,LANE-84+4,536]].map(s=>({s,flash:0}));
 const bumpers=[[120,250],[205,205],[275,280]].map(([x,y])=>({x,y,r:22,flash:0}));
 const lanesX=[140,182,224,266],lanes=lanesX.map(x=>({x,y:112,lit:false}));
 const targets=[0,1,2,3].map(i=>({x:30,y:300+i*24,down:false}));
 const fl=[{px:118,py:586,dir:1,a:.5,w:0,up:false},{px:252,py:586,dir:-1,a:.5,w:0,up:false}],LEN=58,REST=.5,UP=-.45;
 let extra=[],multi=false,sets=0,spin={a:0,v:0,last:0},ball=null,plunge=0,held=false,mult=1,save=0,launchT=0,banner=null,t=0,pops=[],extraBall=false,tilt=0;
 function newBall(){ball={x:364,y:604,vx:0,vy:0,inLane:true,rest:true};plunge=0;save=0;}
 newBall();
 const pop=(x,y,txt)=>pops.push({x,y,txt,t:1});
 const add=(n,x,y)=>{const v=n*mult;G.score+=v;pop(x,y,fmtN(v));};
 function segHit(b,x1,y1,x2,y2,rad,bounce,kick){const dx=x2-x1,dy=y2-y1,L2=dx*dx+dy*dy;let u=((b.x-x1)*dx+(b.y-y1)*dy)/L2;u=Math.max(0,Math.min(1,u));const cx=x1+u*dx,cy=y1+u*dy;let nx=b.x-cx,ny=b.y-cy;const d=Math.hypot(nx,ny);
  if(d>=rad||d===0)return false;nx/=d;ny/=d;b.x=cx+nx*rad;b.y=cy+ny*rad;const vn=b.vx*nx+b.vy*ny;if(vn<0){b.vx-=(1+bounce)*vn*nx;b.vy-=(1+bounce)*vn*ny;if(kick){b.vx+=nx*kick;b.vy+=ny*kick;}}return true;}
 function flipHit(b,f){const ex=f.px+f.dir*Math.cos(f.a)*LEN,ey=f.py+Math.sin(f.a)*LEN,dx=ex-f.px,dy=ey-f.py,L2=dx*dx+dy*dy;let u=((b.x-f.px)*dx+(b.y-f.py)*dy)/L2;u=Math.max(0,Math.min(1,u));
  const cx=f.px+u*dx,cy=f.py+u*dy;let nx=b.x-cx,ny=b.y-cy;const d=Math.hypot(nx,ny),rad=R0+5;if(d>=rad||d===0)return;nx/=d;ny/=d;b.x=cx+nx*rad;b.y=cy+ny*rad;
  const s=u*LEN,svx=s*f.w*(-f.dir*Math.sin(f.a)),svy=s*f.w*Math.cos(f.a),rvx=b.vx-svx,rvy=b.vy-svy,vn=rvx*nx+rvy*ny;
  if(vn<0){b.vx=svx+rvx-(1.35)*vn*nx;b.vy=svy+rvy-(1.35)*vn*ny;if(Math.abs(f.w)>3)env.beep(260,.04,'square',.02);}}
 function step(dt,inp){for(const f of fl){const want=(f.dir>0?inp.l:inp.r)?UP:REST,prev=f.a;if(want<f.a)f.a=Math.max(want,f.a-20*dt);else f.a=Math.min(want,f.a+12*dt);f.w=(f.a-prev)/dt;}
  if(ball)ballStep(ball,dt);for(const e of extra)ballStep(e,dt);}
 function startMulti(){multi=true;extra.push({x:190,y:70,vx:R(-160,160),vy:60,inLane:false,rest:false});banner={t:1.4,text:'MULTIBALL!',color:'cycle',sub:'HIT THE MIDDLE BUMPER FOR THE JACKPOT'};env.beep(440,.6,'square',.06,3);FX.flash(.2);}
 function ballStep(b,dt){
  if(b!==ball&&b.y>590&&b.x>LANE){b.gone=true;return;}
  if(b.rest||(b.y>590&&b.x>LANE)){b.rest=true;b.inLane=true;b.x=364;b.vx=0;b.vy=0;b.y=604+plunge*24;return;}
  const py=b.y;b.vy+=820*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.x>28&&b.x<74&&((py>190&&b.y<=190)||(py<190&&b.y>=190))){spin.v=Math.min(40,spin.v+Math.abs(b.vy)/45);}const sp=Math.hypot(b.vx,b.vy);if(sp>1400){b.vx*=1400/sp;b.vy*=1400/sp;}
  for(const w of walls)segHit(b,w[0],w[1],w[2],w[3],R0,w[4]);
  for(const sl of slings)if(segHit(b,...sl.s,R0,.3,0)){const s=sl.s,mx=(s[0]+s[2])/2;b.vx+=(mx<200?1:-1)*320;b.vy-=180;sl.flash=.15;add(500,mx,(s[1]+s[3])/2);env.beep(700,.06,'square',.03);}
  for(const bm of bumpers){const dx=b.x-bm.x,dy=b.y-bm.y,d=Math.hypot(dx,dy);if(d<bm.r+R0){const nx=dx/d,ny=dy/d;b.x=bm.x+nx*(bm.r+R0);b.y=bm.y+ny*(bm.r+R0);b.vx=nx*560;b.vy=ny*560;bm.flash=.18;add(1000,bm.x,bm.y-28);if(multi&&bm===bumpers[1]){add(25000,bm.x,bm.y-46);banner={t:1,text:'JACKPOT!',color:'cycle'};FX.flash(.15);env.beep(1046,.4,'triangle',.06,1.5);}FX.burst(bm.x+nx*bm.r,bm.y+ny*bm.r,['#ffe45e','#ff4fd8','#fff'],10,160,.4,2);env.beep(880+Math.random()*200,.07,'square',.04,.6);}}
  for(const tg of targets)if(!tg.down&&segHit(b,tg.x+6,tg.y-9,tg.x+6,tg.y+9,R0,.5,0)){tg.down=true;add(2500,tg.x+30,tg.y);env.beep(1200,.1,'triangle',.04);
   if(targets.every(x=>x.down)){sets++;if(sets%2===0&&!multi)setTimeout(startMulti,600);mult=Math.min(5,mult+1);add(10000,90,330);banner={t:1.4,text:`MULTIPLIER X${mult}`,color:'cycle'};FX.burst(60,330,Retro.CYCLE,40,220,1,3);setTimeout(()=>targets.forEach(x=>x.down=false),900);}}
  for(const fx of fl)flipHit(b,fx);
  if(b.inLane&&b.x<LANE-4)b.inLane=false;
  for(const ln of lanes)if(!ln.lit&&Math.hypot(b.x-ln.x,b.y-ln.y)<14){ln.lit=true;add(1000,ln.x,ln.y-16);env.beep(1500,.08,'triangle',.04);
   if(lanes.every(l=>l.lit)){add(20000,200,140);G.lives++;banner={t:1.6,text:'STAR! EXTRA BALL',color:'cycle'};FX.burst(200,120,Retro.CYCLE,60,260,1.3,3);env.beep(660,.5,'triangle',.06,2);setTimeout(()=>lanes.forEach(l=>l.lit=false),1200);}}}
 G.update=(dt,inp)=>{t+=dt;FX.update(dt);pops.forEach(p=>{p.t-=dt;p.y-=20*dt;});pops=pops.filter(p=>p.t>0);bumpers.forEach(b=>b.flash=Math.max(0,b.flash-dt));slings.forEach(s=>s.flash=Math.max(0,s.flash-dt));
  if(banner){banner.t-=dt;if(banner.t<=0){const f=banner.then;banner=null;if(f)f();}}
  spin.a+=spin.v*dt;spin.v*=Math.pow(.25,dt);if(spin.v<.3)spin.v=0;const turns=Math.floor(spin.a/Math.PI);if(turns>spin.last){spin.last=turns;add(100,52,176);env.beep(1800,.02,'square',.02);}
  if(!ball&&!extra.length)return;
  // plunger: hold FIRE (or ▲) to pull back, let go to launch
  const pull=inp.f||inp.u;if(ball&&ball.rest){if(pull){plunge=Math.min(1,plunge+dt*1.2);held=true;}else if(held){held=false;ball.rest=false;ball.vy=-(700+plunge*700);ball.y=588;save=8;launchT=0;env.noise(.25,.06,1500);plunge=0;}}
  if(save>0)save-=dt;
  const n=6;for(let i=0;i<n;i++)step(dt/n,inp);
  extra=extra.filter(e=>e.y<=H+20&&!e.gone);if(!extra.length&&multi&&ball&&!ball.rest)multi=multi&&false;
  if(ball&&ball.y>H+20&&extra.length){ball=extra.shift();if(!extra.length)multi=false;}
  if(ball&&ball.y>H+20){if(save>0){banner={t:1.2,text:'BALL SAVED!',color:'#3cff6a'};newBall();env.beep(900,.3,'triangle',.05,1.5);return;}
   G.lives--;FX.shake(8);env.noise(.6,.08,500);ball=null;mult=1;multi=false;
   if(G.lives<=0)banner={t:2,text:'GAME OVER',color:'#ff2d55',then:()=>G.over=true};else banner={t:1.5,text:`BALL ${G.level+1}`,sub:'HOLD FIRE TO PULL THE PLUNGER',then:()=>{G.level++;newBall();}};}};
 G._ball=(x,y,vx,vy)=>{ball={x,y,vx,vy,inLane:x>LANE,rest:false};};G._multi=()=>startMulti();G._state=()=>({multi,extra:extra.length,spin:Math.round(spin.v)});G._get=()=>ball&&{x:Math.round(ball.x),y:Math.round(ball.y),vy:Math.round(ball.vy),inLane:ball.inLane};
 G._clear=()=>{lanes.forEach(l=>l.lit=true);add(20000,200,140);G.lives++;};
 G.render=ctx=>{const[ox,oy]=FX.offset();ctx.save();ctx.translate(ox,oy);
  const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#1a0f3d');g.addColorStop(1,'#07102b');ctx.fillStyle=g;ctx.fillRect(-20,-20,W+40,H+40);
  // playfield art
  ctx.save();ctx.globalAlpha=.18;ctx.strokeStyle='#3fe0ff';for(let i=0;i<8;i++){ctx.beginPath();ctx.arc(184,420,40+i*28,Math.PI*1.1,Math.PI*1.9);ctx.stroke();}ctx.restore();
  Retro.text(ctx,'STAR',184-46,150,4,'rgba(255,255,255,.08)');
  // walls
  ctx.save();ctx.shadowColor='#3fe0ff';ctx.shadowBlur=8;ctx.strokeStyle='#64d9f5';ctx.lineWidth=4;ctx.lineCap='round';ctx.beginPath();for(const w of walls){ctx.moveTo(w[0],w[1]);ctx.lineTo(w[2],w[3]);}ctx.stroke();ctx.restore();
  // slings, bumpers, lanes, targets
  for(const sl of slings){const s=sl.s;ctx.strokeStyle=sl.flash>0?'#fff':'#ff4fd8';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(s[0],s[1]);ctx.lineTo(s[2],s[3]);ctx.stroke();}
  for(const b of bumpers){ctx.save();ctx.shadowColor='#ff4fd8';ctx.shadowBlur=b.flash>0?24:10;ctx.fillStyle=b.flash>0?'#ffe45e':'#b4237a';ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,Math.PI*2);ctx.fill();ctx.restore();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(b.x,b.y,b.r*.55,0,Math.PI*2);ctx.fill();Retro.text(ctx,'1K',b.x,b.y-3,1,'#b4237a','center');}
  lanes.forEach((l,i)=>{ctx.fillStyle=l.lit?Retro.cyc(t,i):'#2a2f55';ctx.beginPath();ctx.arc(l.x,l.y,10,0,Math.PI*2);ctx.fill();Retro.text(ctx,'STAR'[i],l.x,l.y-3,1,l.lit?'#000':'#9aa3c7','center');});
  for(const tg of targets){ctx.fillStyle=tg.down?'#2a2f55':(Math.floor(t*3)%2?'#ffe45e':'#ff8a1c');ctx.fillRect(tg.x+2,tg.y-9,8,18);}
  Retro.text(ctx,`X${mult}`,34,282,1,'#ffe45e');
  // plunger lane
  ctx.fillStyle='#2a2f55';ctx.fillRect(LANE+4,612+(ball&&ball.rest?plunge*24:0),26,40);if(ball&&ball.rest){ctx.fillStyle='#ff2d55';ctx.fillRect(386,640-plunge*90,8,plunge*90);}
  // flippers
  for(const f of fl){const ex=f.px+f.dir*Math.cos(f.a)*LEN,ey=f.py+Math.sin(f.a)*LEN;ctx.save();ctx.shadowColor='#ffe45e';ctx.shadowBlur=8;ctx.strokeStyle='#ffe45e';ctx.lineWidth=12;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(f.px,f.py);ctx.lineTo(ex,ey);ctx.stroke();ctx.restore();ctx.fillStyle='#ff2d55';ctx.beginPath();ctx.arc(f.px,f.py,5,0,Math.PI*2);ctx.fill();}
  // ball
  for(const b of [ball,...extra]){if(!b)continue;const gr=ctx.createRadialGradient(b.x-3,b.y-3,1,b.x,b.y,R0);gr.addColorStop(0,'#fff');gr.addColorStop(1,b===ball?'#9aa3c7':'#ffd27a');ctx.fillStyle=gr;ctx.beginPath();ctx.arc(b.x,b.y,R0,0,Math.PI*2);ctx.fill();}
  {const w=Math.abs(Math.cos(spin.a))*18+2;ctx.fillStyle=spin.v>0?'#ffe45e':'#9aa3c7';ctx.fillRect(51-w,187,w*2,6);ctx.fillStyle='#64d9f5';ctx.fillRect(28,186,4,8);ctx.fillRect(72,186,4,8);Retro.text(ctx,'SPIN',52,174,1,'#9aa3c7','center');}
  if(multi)Retro.text(ctx,'MULTIBALL',184,232,1,Retro.cyc(t),'center');
  if(save>0&&Math.floor(t*4)%2)Retro.text(ctx,'BALL SAVE',184,600,1,'#3cff6a','center');
  for(const p of pops){ctx.globalAlpha=Math.min(1,p.t*2);Retro.text(ctx,p.txt,p.x,p.y,1,'#ffe45e','center');}ctx.globalAlpha=1;
  FX.render(ctx);ctx.restore();
  ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillRect(0,0,W,26);Retro.text(ctx,String(G.score).padStart(7,'0'),8,7,2,Retro.cyc(t*.4));Retro.text(ctx,`BALLS ${Math.max(0,G.lives)}`,W-8,9,1,'#fff','right');Retro.text(ctx,`HI ${Math.max(G.score,env.hi())}`,W-8,17,1,'#9aa3c7','right');
  if(ball&&ball.rest&&!banner)Retro.text(ctx,Math.floor(t*2)%2?'HOLD FIRE - LET GO TO LAUNCH':'',184,560,1,'#fff','center');
  if(banner)Retro.banner(ctx,W,H,{...banner,t});};
 const legend=[{name:'BUMPER',pts:'1,000',draw:(c,x,y)=>{c.fillStyle='#b4237a';c.beginPath();c.arc(x,y,12,0,Math.PI*2);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(x,y,6,0,Math.PI*2);c.fill();}},
  {name:'TARGET',pts:'2,500',draw:(c,x,y)=>{c.fillStyle='#ffe45e';c.fillRect(x-4,y-9,8,18);}},
  {name:'ALL TARGETS',pts:'MULTIPLIER',draw:(c,x,y)=>{for(let i=0;i<4;i++){c.fillStyle='#ff8a1c';c.fillRect(x-20+i*11,y-8,8,16);}}},
  {name:'SPINNER',pts:'100 A SPIN',draw:(c,x,y,tt)=>{const w=Math.abs(Math.cos(tt*6))*14+2;c.fillStyle='#ffe45e';c.fillRect(x-w,y-3,w*2,6);}},
  {name:'TARGETS TWICE',pts:'MULTIBALL',draw:(c,x,y)=>{c.fillStyle='#fff';c.beginPath();c.arc(x-8,y,7,0,Math.PI*2);c.fill();c.fillStyle='#ffd27a';c.beginPath();c.arc(x+8,y,7,0,Math.PI*2);c.fill();}},
  {name:'SPELL STAR',pts:'EXTRA BALL',draw:(c,x,y,tt)=>{'STAR'.split('').forEach((ch,i)=>{c.fillStyle=Retro.cyc(tt,i);c.beginPath();c.arc(x-27+i*18,y,8,0,Math.PI*2);c.fill();Retro.text(c,ch,x-27+i*18,y-3,1,'#000','center');});}}].map(e=>({...e,color:'#ff4fd8'}));
 return Retro.intro(G,{title:'STAR PINBALL',color:'cycle',sub:'FLIP IT - SPELL STAR - GET THE MULTIPLIER',tableTitle:'POINTS',legend,stars:true,bg:'#120a2e',hi:env.hi,hint:'LEFT AND RIGHT FLIP - HOLD SPACE AND LET GO TO LAUNCH'});}

// =====================================================================================================
// 9. BRICK BLASTER (bat and ball, power-ups, a new wall every level)
// =====================================================================================================
function makeBricks(env){
 // Run 7 (AI): new walls drawn as pictures (heart, smiley, castle, winter tree, bomb walls), bomb bricks
 // that blow up their neighbours, gem bricks, combo bonuses for long rallies, a rare extra-life capsule,
 // a nudge for a ball stuck bouncing in a loop, and a new look (glowing bat and ball, bevelled bricks, starry sky).
 const two=env.players===2,W=480,H=600,G={W,H,score:0,lives:3,level:1,levelName:'Level',over:false,scores:[0,0],livesArr:[3,3]},FX=Retro.fx();
 const COLS=10,BW=44,BH=18,TOP=70,ROWCOL=['#ff2d55','#ff8a1c','#ffe45e','#3cff6a','#3fe0ff','#b45bd6'],BATCOL=['#3fe0ff','#ff4fd8'];
 // Walls: a rule (r,c)=>bool over 6 rows, or a picture of up to 8 rows of 10 characters.
 // 0-5 colour, T tough (two hits), S steel, B bomb, G gem, . empty.
 const WALLS=[r=>true,
  ['.00....00.','0110..0110','0111001110','0111111110','.01111110.','..011110..','...0110...','....00....'],
  (r,c)=>(r+c)%2===0||r<2,
  ['..222222..','.22222222.','2255225522','2222222222','2522222252','2255555522','.22222222.','..222222..'],
  (r,c)=>Math.abs(c-4.5)<=r+1,
  ['3.3.33.3.3','3333333333','3TTTTTTTT3','3T4B44B4T3','3T4G44G4T3','3TT....TT3','SSS....SSS'],
  (r,c)=>c!==4&&c!==5||r<1,
  ['....GG....','...3333...','..330333..','..333303..','.30333333.','.33330033.','3333333333','....TT....'],
  ['0B000000B0','1111111111','22B2222B22','3333333333','44B4444B44','5555555555'],
  (r,c)=>r%2===0||c%3!==1,
  ['5........5','45......54','345....543','2345GG5432','2345..5432','345....543','45......54','5........5'],
  (r,c)=>(c<3||c>6)||r>3];
 const PW={wide:['#3cff6a','W','WIDE BAT!'],multi:['#ff4fd8','M','MULTI-BALL!'],slow:['#3fe0ff','S','SLOW BALL'],laser:['#ff2d55','L','LASERS!'],catch:['#ffe45e','C','CATCH!'],life:['#ff7aa8','+','EXTRA LIFE!']};
 let bats,balls,bricks,drops,shots,banner,t=0,held=[false,false],pops=[],score=[0,0],booms=[];
 function wall(){bricks=[];const lay=WALLS[(G.level-1)%WALLS.length],lap=Math.floor((G.level-1)/WALLS.length);
  const rows=typeof lay==='function'?[0,1,2,3,4,5].map(r=>[...Array(COLS)].map((_,c)=>!lay(r,c)?'.':(G.level>=3&&r===3&&c%3===1)?'S':(G.level>2&&r<2)?'T':String(r)).join('')):lay;
  rows.forEach((row,r)=>[...row].forEach((ch,c)=>{if(ch==='.')return;const b={x:20+c*BW+2,y:TOP+r*(BH+4),r:Math.min(5,r),c,row:r,hp:1,steel:false,kind:'plain'};
   if(ch==='S'){b.steel=true;b.hp=Infinity;}else if(ch==='T'){b.kind='tough';b.hp=2;b.r=0;}else if(ch==='B')b.kind='bomb';else if(ch==='G')b.kind='gem';else{b.r=+ch;if(lap>0&&b.r<2){b.hp=2;b.kind='tough';}}
   bricks.push(b);}));}
 function serve(){bats=(two?[0,1]:[0]).map(i=>({i,x:two?(i?W*.7:W*.3):W/2,w:80,wideT:0,laserT:0,catchT:0}));balls=bats.map(b=>({x:b.x,y:H-62,vx:0,vy:0,stuck:true,on:b.i,off:0,owner:b.i,trail:[],combo:0,idle:0}));drops=[];shots=[];}
 wall();serve();banner={t:1.4,text:'LEVEL 1',sub:two?'CO-OP! FIRE TO SERVE':'FIRE TO SERVE'};
 const speed=()=>Math.min(520,320+G.level*25);
 G.pointer=fx=>{const b=bats[0];b.x=Math.max(b.w/2,Math.min(W-b.w/2,fx*W));};
 const add=(owner,pts,x,y,c)=>{score[owner]+=pts;pops.push({x,y,txt:fmtN(pts),t:.8,c:c||(two?BATCOL[owner]:'#ffe45e')});};
 function smash(br,owner,ball){br.dead=true;const cx=br.x+BW/2,cy=br.y+BH/2;
  if(br.kind==='gem'){add(owner,2000*G.level,cx,br.y,'#7ff5ff');FX.burst(cx,cy,['#7ff5ff','#fff','#ff7ad9'],24,190,.8,3);env.beep(1800,.25,'triangle',.05,1.5);}
  else if(br.kind==='bomb'){add(owner,300*G.level,cx,br.y);booms.push({x:cx,y:cy,t:.45});FX.burst(cx,cy,['#ff8a1c','#ffe45e','#fff','#ff2d55'],30,240,.7,4);FX.shake(7);env.noise(.45,.09,400);
   for(const o of bricks)if(!o.dead&&!o.steel&&Math.abs(o.row-br.row)<=1&&Math.abs(o.c-br.c)<=1){o.hp=1;smash(o,owner,null);}}
  else{add(owner,(br.kind==='tough'?500:(6-br.r)*100)*G.level,cx,br.y);FX.burst(cx,cy,[br.kind==='tough'?'#e6e9f2':ROWCOL[br.r],'#fff'],12,150,.5,3);env.beep(300+(6-br.r)*120,.07,'square',.035,1.2);env.noise(.1,.03,2500);}
  if(ball){ball.combo++;if(ball.combo>=5&&ball.combo%5===0){const b=ball.combo*100*G.level;score[owner]+=b;pops.push({x:W/2,y:H/2+40,txt:`COMBO ${ball.combo}! +${fmtN(b)}`,t:1.2,c:'#3cff6a',big:true});env.beep(700+ball.combo*30,.18,'triangle',.05,1.6);}}
  if(Math.random()<.14){const ks=Object.keys(PW).filter(k=>k!=='life');drops.push({x:cx,y:br.y,k:Math.random()<.06&&G.lives<5?'life':ks[Math.floor(Math.random()*ks.length)]});}}
 function hitBrick(br,owner,x,ball){if(br.steel){env.beep(1500,.04,'square',.03);FX.burst(x,br.y+BH/2,['#e6e9f2','#fff'],4,80,.3,2);return;}
  br.hp--;if(br.hp<=0)smash(br,owner,ball);else{br.hit=.25;env.beep(900,.05,'square',.03);FX.burst(x,br.y+BH/2,['#e6e9f2'],5,90,.3,2);}}
 G.update=(dt,i1,i2)=>{t+=dt;FX.update(dt);pops.forEach(p=>{p.t-=dt;p.y-=20*dt;});pops=pops.filter(p=>p.t>0);booms.forEach(b=>b.t-=dt);booms=booms.filter(b=>b.t>0);for(const br of bricks)if(br.hit>0)br.hit-=dt;
  if(banner){banner.t-=dt;if(banner.t<=0){const f=banner.then;banner=null;if(f)f();}return;}
  const ins=[i1,i2||{}],fire=[0,1].map(i=>{const f=!!(ins[i]&&ins[i].f)&&!held[i];held[i]=!!(ins[i]&&ins[i].f);return f;});
  for(const b of bats){const inp=ins[b.i];b.x=Math.max(b.w/2,Math.min(W-b.w/2,b.x+((inp.r?1:0)-(inp.l?1:0))*420*dt));for(const k of['wideT','laserT','catchT'])if(b[k]>0){b[k]-=dt;if(b[k]<=0&&k==='wideT')b.w=80;}
   if(fire[b.i]&&b.laserT>0){shots.push({x:b.x-b.w/2+6,y:H-54,o:b.i},{x:b.x+b.w/2-6,y:H-54,o:b.i});env.beep(1600,.05,'square',.02,.5);}}
  for(const s of shots){s.y-=640*dt;const br=bricks.find(r=>!r.dead&&s.x>r.x&&s.x<r.x+BW-4&&s.y>r.y&&s.y<r.y+BH);if(br){s.gone=true;hitBrick(br,s.o,s.x,null);}if(s.y<34)s.gone=true;}shots=shots.filter(s=>!s.gone);
  for(const b of balls){if(b.stuck){const bt=bats[b.on];b.x=bt.x+b.off;b.y=H-62;if(fire[b.on]){b.stuck=false;const a=-Math.PI/2+(Math.random()-.5)*.6+(b.off/bt.w)*.8;b.vx=Math.cos(a)*speed();b.vy=Math.sin(a)*speed();env.beep(600,.06,'square',.03);}continue;}
   b.trail.push([b.x,b.y]);if(b.trail.length>8)b.trail.shift();
   // a ball that hasn't touched the bat or broken a brick for a while gets a small nudge out of its loop
   b.idle+=dt;if(b.idle>9){b.idle=0;const a=Math.atan2(b.vy,b.vx)+(Math.random()<.5?-.35:.35),sp=Math.hypot(b.vx,b.vy);b.vx=Math.cos(a)*sp;b.vy=Math.sin(a)*sp;}
   const n=4;for(let k=0;k<n;k++){b.x+=b.vx*dt/n;b.y+=b.vy*dt/n;
    if(b.x<8){b.x=8;b.vx=Math.abs(b.vx);}if(b.x>W-8){b.x=W-8;b.vx=-Math.abs(b.vx);}if(b.y<36){b.y=36;b.vy=Math.abs(b.vy);}
    for(const bt of bats)if(b.vy>0&&b.y>H-58&&b.y<H-44&&Math.abs(b.x-bt.x)<bt.w/2+6){b.owner=bt.i;b.combo=0;b.idle=0;if(bt.catchT>0){b.stuck=true;b.on=bt.i;b.off=b.x-bt.x;b.vx=b.vy=0;break;}
      const off=(b.x-bt.x)/(bt.w/2),a=-Math.PI/2+off*1.05,sp=Math.hypot(b.vx,b.vy);b.vx=Math.cos(a)*sp;b.vy=Math.sin(a)*sp;b.y=H-58;bt.bump=.15;env.beep(330,.05,'square',.03);break;}
    if(b.stuck)break;
    for(const br of bricks){if(br.dead)continue;if(b.x>br.x-6&&b.x<br.x+BW-4+6&&b.y>br.y-6&&b.y<br.y+BH+6){
      const ox=Math.min(b.x-(br.x-6),br.x+BW-4+6-b.x),oy=Math.min(b.y-(br.y-6),br.y+BH+6-b.y);if(ox<oy)b.vx*=-1;else b.vy*=-1;if(!br.steel)b.idle=0;hitBrick(br,b.owner,b.x,b);break;}}}}
  balls=balls.filter(b=>b.y<H+10);
  for(const bt of bats)if(bt.bump>0)bt.bump-=dt;
  for(const d of drops){d.y+=140*dt;const bt=bats.find(bt=>d.y>H-60&&d.y<H-40&&Math.abs(d.x-bt.x)<bt.w/2+10);if(bt){d.got=true;env.beep(1200,.2,'triangle',.05,1.6);
    if(d.k==='wide'){bt.w=130;bt.wideT=12;}else if(d.k==='laser')bt.laserT=8;else if(d.k==='catch')bt.catchT=12;else if(d.k==='life'){G.lives=Math.min(5,G.lives+1);FX.burst(bt.x,H-60,['#ff7aa8','#fff'],20,140,.7,3);}
    else if(d.k==='multi'){const b=balls.find(x=>!x.stuck)||balls[0];if(b)for(const s of[-1,1])balls.push({x:b.x,y:b.y,vx:(b.vx||100)*Math.cos(.4*s)-(b.vy||-300)*Math.sin(.4*s),vy:(b.vx||100)*Math.sin(.4*s)+(b.vy||-300)*Math.cos(.4*s),stuck:false,owner:bt.i,trail:[],combo:0,idle:0});}
    else balls.forEach(b=>{b.vx*=.7;b.vy*=.7;});pops.push({x:bt.x,y:H-80,txt:PW[d.k][2],t:1,c:PW[d.k][0]});}}
  drops=drops.filter(d=>!d.got&&d.y<H);
  G.scores=two?score.slice():[score[0],0];G.score=score[0]+(two?score[1]:0);G.livesArr=[G.lives,G.lives];
  if(!balls.length){G.lives--;FX.shake(8);env.noise(.5,.07,500);if(G.lives<=0)banner={t:2,text:'GAME OVER',color:'#ff2d55',then:()=>G.over=true};else{banner={t:1.2,text:'GET READY',sub:`${G.lives} LIVES LEFT`};serve();}}
  if(bricks.every(b=>b.dead||b.steel)){const bonus=5000*G.level;if(two){score[0]+=bonus/2;score[1]+=bonus/2;}else score[0]+=bonus;G.score=score[0]+(two?score[1]:0);FX.burst(W/2,200,Retro.CYCLE,60,260,1.3,3);banner={t:2,text:`LEVEL ${G.level} CLEAR!`,sub:`+${fmtN(bonus)}`,then:()=>{G.level++;wall();serve();}};}};
 G._clear=()=>{bricks.forEach(b=>b.dead=true);};
 G._peek=()=>({bricks,balls,bats,drops});
 // ---------- drawing ----------
 function rr(c,x,y,w,h,r){c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);}
 let sky=null;
 function buildSky(){const cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0a0622');g.addColorStop(.6,'#0a1030');g.addColorStop(1,'#140a2a');c.fillStyle=g;c.fillRect(0,0,W,H);
  const n=c.createRadialGradient(W*.75,H*.35,10,W*.75,H*.35,260);n.addColorStop(0,'rgba(180,91,214,.22)');n.addColorStop(1,'rgba(180,91,214,0)');c.fillStyle=n;c.fillRect(0,0,W,H);
  const m=c.createRadialGradient(W*.15,H*.7,10,W*.15,H*.7,220);m.addColorStop(0,'rgba(63,224,255,.14)');m.addColorStop(1,'rgba(63,224,255,0)');c.fillStyle=m;c.fillRect(0,0,W,H);
  c.strokeStyle='rgba(63,224,255,.06)';c.lineWidth=1;for(let y=H-160;y<H;y+=14){c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.stroke();}for(let x=-W;x<W*2;x+=40){c.beginPath();c.moveTo(W/2+(x-W/2)*.35,H-160);c.lineTo(x,H);c.stroke();}
  return cv;}
 function drawBrick(c,br){const w=BW-4,x=br.x,y=br.y,f=br.hit>0?1:0;
  if(br.steel){const g=c.createLinearGradient(x,y,x,y+BH);g.addColorStop(0,'#f2f4fa');g.addColorStop(.5,'#9aa1b8');g.addColorStop(1,'#5b6178');c.fillStyle=g;rr(c,x,y,w,BH,3);c.fill();c.fillStyle='#3e4356';c.beginPath();c.arc(x+6,y+BH/2,2,0,Math.PI*2);c.arc(x+w-6,y+BH/2,2,0,Math.PI*2);c.fill();
   const s=(t*120+x*3)%(w+40)-20;c.fillStyle='rgba(255,255,255,.35)';c.beginPath();c.moveTo(x+s,y);c.lineTo(x+s+8,y);c.lineTo(x+s+2,y+BH);c.lineTo(x+s-6,y+BH);c.fill();return;}
  let col=br.kind==='tough'?'#dfe3ee':br.kind==='bomb'?'#2b2340':br.kind==='gem'?'#1d5f8a':ROWCOL[br.r];if(f)col='#fff';
  c.fillStyle=col;rr(c,x,y,w,BH,4);c.fill();
  c.fillStyle='rgba(255,255,255,.38)';rr(c,x+2,y+2,w-4,4,2);c.fill();c.fillStyle='rgba(0,0,0,.25)';c.fillRect(x+3,y+BH-4,w-6,2);
  if(br.kind==='tough'&&br.hp<2){c.strokeStyle='#6b7290';c.lineWidth=1.3;c.beginPath();c.moveTo(x+w*.3,y+2);c.lineTo(x+w*.42,y+8);c.lineTo(x+w*.36,y+12);c.lineTo(x+w*.5,y+BH-2);c.moveTo(x+w*.42,y+8);c.lineTo(x+w*.62,y+6);c.stroke();}
  if(br.kind==='bomb'){const cx=x+w/2,cy=y+BH/2+1;c.fillStyle='#111';c.beginPath();c.arc(cx,cy,6,0,Math.PI*2);c.fill();c.strokeStyle='#c9a26b';c.lineWidth=1.5;c.beginPath();c.moveTo(cx+3,cy-5);c.quadraticCurveTo(cx+6,cy-9,cx+9,cy-7);c.stroke();
   c.fillStyle=Math.floor(t*10)%2?'#ffe45e':'#ff8a1c';c.beginPath();c.arc(cx+9,cy-7,2,0,Math.PI*2);c.fill();c.fillStyle='rgba(255,255,255,.5)';c.fillRect(cx-3,cy-3,2,2);}
  if(br.kind==='gem'){const cx=x+w/2,cy=y+BH/2;c.fillStyle='#7ff5ff';c.beginPath();c.moveTo(cx,cy-7);c.lineTo(cx+7,cy-1);c.lineTo(cx,cy+7);c.lineTo(cx-7,cy-1);c.fill();c.fillStyle='#fff';c.globalAlpha=.5+.5*Math.sin(t*5+x);c.fillRect(cx-1,cy-5,2,4);c.globalAlpha=1;}}
 function drawCap(c,x,y,k,tt){const[col,l]=PW[k];c.save();c.translate(x,y);c.fillStyle=col;rr(c,-14,-8,28,16,8);c.fill();c.fillStyle='rgba(255,255,255,.45)';rr(c,-11,-6,22,4,2);c.fill();
  c.fillStyle='rgba(0,0,0,.18)';const s=((tt*30)%28)-14;c.fillRect(s-2,-8,4,16);Retro.text(c,l,0,-4,1,'#000','center');c.restore();}
 G.render=ctx=>{const[ox,oy]=FX.offset();ctx.save();ctx.translate(ox,oy);if(!sky)sky=buildSky();ctx.fillStyle='#05071a';ctx.fillRect(-20,-20,W+40,H+40);ctx.drawImage(sky,0,0);
  for(let i=0;i<40;i++){const y=((i*137.1)+t*(4+i%4*3))%(H-40)+34,x=(i*89.7)%W;ctx.fillStyle=i%6===0?'rgba(255,255,255,.8)':'rgba(255,255,255,.35)';ctx.fillRect(x,y,i%6===0?2:1,i%6===0?2:1);}
  ctx.fillStyle='#3fe0ff';ctx.fillRect(0,30,W,3);ctx.fillStyle='rgba(63,224,255,.25)';ctx.fillRect(0,33,W,3);
  for(const br of bricks)if(!br.dead)drawBrick(ctx,br);
  for(const b of booms){ctx.globalAlpha=b.t/.45;ctx.strokeStyle='#ffe45e';ctx.lineWidth=4;ctx.beginPath();ctx.arc(b.x,b.y,(.45-b.t)*160+8,0,Math.PI*2);ctx.stroke();}ctx.globalAlpha=1;
  for(const d of drops)drawCap(ctx,d.x,d.y,d.k,t);
  ctx.fillStyle='#ff2d55';for(const s of shots){ctx.fillRect(s.x-1,s.y-8,3,10);}
  for(const bt of bats){const col=two?BATCOL[bt.i]:(bt.catchT>0?'#ffe45e':'#ffd23f'),y=H-50+(bt.bump>0?2:0),x0=bt.x-bt.w/2;ctx.save();ctx.shadowColor=col;ctx.shadowBlur=14;
   const g=ctx.createLinearGradient(0,y,0,y+11);g.addColorStop(0,'#fff6c8');g.addColorStop(.35,col);g.addColorStop(1,'#b07a10');ctx.fillStyle=two?col:g;rr(ctx,x0,y,bt.w,11,5.5);ctx.fill();ctx.restore();
   ctx.fillStyle=bt.laserT>0?'#ff2d55':'#2a3050';rr(ctx,x0-2,y-4,8,16,3);ctx.fill();rr(ctx,x0+bt.w-6,y-4,8,16,3);ctx.fill();
   if(bt.catchT>0){ctx.fillStyle='rgba(255,228,94,.5)';for(let k=8;k<bt.w-8;k+=8)ctx.fillRect(x0+k,y-2,3,2);}if(!bt.i)AVH(env,ctx,bt.x,H-64,24);}
  for(const b of balls){b.trail.forEach((p,i)=>{ctx.globalAlpha=i/18;ctx.fillStyle=two?BATCOL[b.owner]:'#7fb8ff';ctx.beginPath();ctx.arc(p[0],p[1],2+i*.4,0,Math.PI*2);ctx.fill();});ctx.globalAlpha=1;
   const g=ctx.createRadialGradient(b.x,b.y,2,b.x,b.y,15);g.addColorStop(0,'rgba(160,220,255,.55)');g.addColorStop(1,'rgba(160,220,255,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(b.x,b.y,15,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(b.x,b.y,6,0,Math.PI*2);ctx.fill();}
  for(const p of pops){ctx.globalAlpha=Math.min(1,p.t*2);Retro.text(ctx,p.txt,p.x,p.y,p.big?2:1,p.c||'#ffe45e','center');}ctx.globalAlpha=1;
  FX.render(ctx);ctx.restore();
  if(two){Retro.text(ctx,`${(env.names[0]||'P1').slice(0,8)} ${score[0]}`,10,10,1,BATCOL[0]);Retro.text(ctx,`${(env.names[1]||'P2').slice(0,8)} ${score[1]}`,W-10,10,1,BATCOL[1],'right');}
  else{Retro.text(ctx,String(G.score).padStart(6,'0'),10,8,2,'#fff');Retro.text(ctx,`HI ${Math.max(G.score,env.hi())}`,W/2,10,1,'#9aa3c7','center');}
  const nl=Math.max(0,Math.min(5,G.lives));for(let i=0;i<nl;i++){const x=two?W/2-30+i*22:W-20-i*22;ctx.fillStyle='#ffd23f';rr(ctx,x-8,14,16,6,3);ctx.fill();}
  drawBanner(ctx,W,H,banner);};
 const legend=[{name:'BRICK',pts:'100-600',draw:(c,x,y)=>{c.fillStyle=ROWCOL[0];rr(c,x-20,y-8,40,16,4);c.fill();}},
  {name:'GEM BRICK',pts:'2,000',draw:(c,x,y)=>drawBrick(c,{x:x-20,y:y-9,kind:'gem',r:0,hp:1})},
  {name:'BOMB BRICK',pts:'BOOM!',draw:(c,x,y)=>drawBrick(c,{x:x-20,y:y-9,kind:'bomb',r:0,hp:1})},
  ...Object.entries(PW).filter(([k])=>k!=='life').map(([k,[col,l,nm]])=>({name:nm.replace('!',''),pts:'POWER-UP',draw:(c,x,y,tt)=>drawCap(c,x,y,k,tt)}))].map(e=>({...e,color:'#3fe0ff'}));
 return Retro.intro(G,{title:'BRICK BLASTER',color:'#3fe0ff',sub:two?'2 PLAYER CO-OP - TWO BATS, ONE WALL':'A NEW WALL EVERY LEVEL',tableTitle:'POINTS PER LEVEL',legend,hi:env.hi,hint:two?'P1: A D MOVE + SPACE   P2: ARROWS + ENTER':'LEFT RIGHT OR DRAG TO MOVE - SPACE TO SERVE AND FIRE LASERS'});}

// =====================================================================================================
// 10. ROAD HOPPER (cross the roads and the river into the five homes)
// =====================================================================================================
function makeHopper(env){
 const T=32,COLS=13,ROWS=15,W=COLS*T,H=ROWS*T+40,OY=40,G={W,H,score:0,lives:3,level:1,levelName:'Level',over:false},FX=Retro.fx();
 // rows from top: 0 homes, 1-5 river, 6 safe bank, 7-12 road, 13 start pavement, 14 status
 const HOMES=[1,4,6,8,11],HOP=.12,TIME=30,rnd=(a,b)=>a+Math.random()*(b-a),Y=r=>OY+r*T,TAU=Math.PI*2;
 const GREEN={body:'#3cd65a',dark:'#1d8a3a',belly:'#a6ff8f',spot:'#2aa84a'},PINK={body:'#ff7ac8',dark:'#c2408e',belly:'#ffd1ec',spot:'#e55aa8'};
 const CARS=['#ff2d55','#3fe0ff','#ffe45e','#b45bd6','#ff8a1c','#f4f4f4','#3c7bff'];
 let lanes,frog,homes,timer,best,banner,t=0,deathT=0,deathWhy='',last={},pops=[],pend=null,fly={home:-1,t:4},snake=null,lady=null,ladyT=8,tick=0,bg=null;
 function build(){const sp=1+G.level*.15,flip=G.level>1?(Math.random()<.5?-1:1):1,j=()=>G.level>1?rnd(.9,1.12):1;lanes=[
   {row:1,kind:'log',dir:1,v:45,len:4,gap:4},{row:2,kind:'turtle',dir:-1,v:55,len:3,gap:3},{row:3,kind:'log',dir:1,v:70,len:5,gap:4},{row:4,kind:'log',dir:-1,v:40,len:3,gap:3},{row:5,kind:'turtle',dir:1,v:60,len:2,gap:3},
   {row:7,kind:'truck',dir:-1,v:50,len:2,gap:4},{row:8,kind:'car',dir:1,v:90,len:1,gap:4},{row:9,kind:'car',dir:-1,v:65,len:1,gap:3},{row:10,kind:'truck',dir:1,v:45,len:2,gap:5},{row:11,kind:'car',dir:-1,v:100,len:1,gap:5},{row:12,kind:'car',dir:1,v:55,len:1,gap:3}];
  // from level 2 the traffic is shuffled a little: directions may swap and speeds wobble
  for(const l of lanes){l.dir*=flip;l.v*=sp*j();l.items=[];const span=(l.len+l.gap)*T;for(let x=-span;x<W+span;x+=span)l.items.push({x:x+Math.random()*T,col:CARS[Math.floor(Math.random()*CARS.length)],ph:Math.random()*TAU,kind:Math.random()<.3?'sport':'car'});}}
 function reset(){frog={r:13,x:6*T,dir:'u',hop:null};timer=TIME;best=13;}
 function newLevel(){homes=HOMES.map(()=>false);build();reset();fly={home:-1,t:4};snake=G.level>=2?{x:0,dir:1}:null;lady=null;ladyT=rnd(5,9);}
 newLevel();banner={t:1.4,text:'LEVEL 1',sub:'GET HOME SAFELY!'};
 const die=(why)=>{if(deathT>0)return;G.lives--;deathT=1.2;deathWhy=why;frog.hop=null;if(frog.carry){frog.carry=false;pops.push({x:frog.x+T/2,y:Y(frog.r),txt:'OH NO!',t:1});}
  const cx=frog.x+T/2,cy=Y(frog.r)+T/2;if(why==='water'){FX.burst(cx,cy,['#3fe0ff','#bff4ff','#fff'],30,170,.9,3);env.noise(.5,.07,500);}else{FX.burst(cx,cy,['#ff2d55','#ffe45e','#fff'],24,190,.8,3);FX.shake(8);env.noise(.5,.08,900);}};
 const ladyX=()=>lady?lady.item.x+lady.o:0;
 G.update=(dt,inp)=>{t+=dt;FX.update(dt);pops.forEach(p=>{p.t-=dt;p.y-=20*dt;});pops=pops.filter(p=>p.t>0);
  for(const l of lanes)for(const it of l.items){it.x+=l.dir*l.v*dt;const span=(l.len+l.gap)*T*l.items.length;if(l.dir>0&&it.x>W+T)it.x-=span;if(l.dir<0&&it.x<-l.len*T-T)it.x+=span;}
  if(banner){banner.t-=dt;if(banner.t<=0){const f=banner.then;banner=null;if(f)f();}return;}
  if(deathT>0){deathT-=dt;if(deathT<=0){if(G.lives<=0)G.over=true;else reset();}return;}
  fly.t-=dt;if(fly.t<=0){if(fly.home<0){const free=homes.map((h,i)=>h?-1:i).filter(i=>i>=0);fly.home=free.length?pick(free):-1;fly.t=4;}else{fly.home=-1;fly.t=rnd(3,6);}}
  if(snake){snake.x+=snake.dir*(45+G.level*6)*dt;if(snake.x<0){snake.x=0;snake.dir=1;}if(snake.x>W-3*T){snake.x=W-3*T;snake.dir=-1;}}
  // the lady frog: now and then she sits on a log, waiting to be carried home
  if(lady){lady.life-=dt;lady.o+=lady.walk*dt;const L=lady.lane;if(lady.o<2||lady.o>L.len*T-T-2){lady.walk*=-1;lady.o=clamp(lady.o,2,L.len*T-T-2);}const lx=ladyX();if(lady.life<=0||lx<-T||lx>W)lady=null;}
  else if(!frog.carry){ladyT-=dt;if(ladyT<=0){ladyT=rnd(8,14);const logs=lanes.filter(l=>l.kind==='log'),L=pick(logs),its=L.items.filter(it=>it.x>T&&it.x+L.len*T<W-T);if(its.length)lady={lane:L,item:pick(its),o:T,walk:pick([-14,14]),life:11};}}
  // one hop per key press; a press during a hop is kept for straight after
  const press=k=>inp[k]&&!last[k];let want=null;if(pend){want=pend;pend=null;}else if(press('u'))want=[0,-1];else if(press('d'))want=[0,1];else if(press('l'))want=[-1,0];else if(press('r'))want=[1,0];['u','d','l','r'].forEach(k=>last[k]=inp[k]);
  if(want){if(frog.hop)frog.queued=want;else startHop(want);}
  else if(!frog.hop&&frog.queued){startHop(frog.queued);frog.queued=null;}
  if(frog.hop){const h=frog.hop,tl=lanes.find(l=>l.row===frog.r);if(tl&&(tl.kind==='log'||tl.kind==='turtle')){const m=tl.dir*tl.v*dt;frog.x+=m;h.fx+=m;}h.p+=dt/HOP;if(h.p>=1){frog.hop=null;if(frog.r<best){best=frog.r;G.score+=100*G.level;}}}
  timer-=dt;if(timer<=5&&Math.ceil(timer)!==tick){tick=Math.ceil(timer);if(tick>0)env.beep(tick<=2?330:262,.05,'square',.025);}
  if(timer<=0){die('time');return;}
  if(frog.hop)return; // in the air: nothing can touch the frog
  const lane=lanes.find(l=>l.row===frog.r),fx=frog.x+T/2;
  if(frog.r===0){const i=HOMES.findIndex(c=>Math.abs((c*T+T/2)-fx)<T*.6);if(i<0||homes[i]){die('wall');return;}homes[i]=true;const hx=HOMES[i]*T+T/2;
   const flyB=i===fly.home?2000*G.level:0;if(flyB){fly.home=-1;fly.t=rnd(4,7);pops.push({x:hx,y:Y(2),txt:'FLY BONUS',t:1.2});env.beep(1400,.2,'triangle',.05,1.5);}
   const ladyB=frog.carry?3000*G.level:0;if(ladyB){frog.carry=false;pops.push({x:hx,y:Y(2)+(flyB?14:0),txt:'LADY FROG HOME',t:1.4});env.beep(1046,.25,'triangle',.05,1.25);}
   const pts=5000*G.level+Math.ceil(timer)*100+flyB+ladyB;G.score+=pts;pops.push({x:hx,y:Y(1),txt:fmtN(pts),t:1.2});env.beep(880,.3,'triangle',.06,1.6);FX.burst(hx,Y(0)+T/2,Retro.CYCLE,24,160,.8,3);
   if(homes.every(Boolean)){const b=10000*G.level;G.score+=b;banner={t:2.2,text:`LEVEL ${G.level} CLEAR!`,sub:`ALL HOME! +${fmtN(b)}`,then:()=>{G.level++;newLevel();}};}else reset();return;}
  if(snake&&frog.r===6&&fx>snake.x+4&&fx<snake.x+3*T-4){die('car');return;}
  if(lane&&(lane.kind==='car'||lane.kind==='truck')){for(const it of lane.items)if(fx>it.x+4&&fx<it.x+lane.len*T-4){die('car');return;}}
  if(lane&&(lane.kind==='log'||lane.kind==='turtle')){const on=lane.items.find(it=>fx>it.x+2&&fx<it.x+lane.len*T-2&&!(lane.kind==='turtle'&&Math.sin(t*1.3+it.x*.02)<-.75));if(!on){die('water');return;}
   frog.x+=lane.dir*lane.v*dt;if(frog.x<-T/2||frog.x>W-T/2){die('water');return;}
   if(lady&&!frog.carry&&lady.lane===lane&&Math.abs(fx-(ladyX()+T/2))<T*.75){frog.carry=true;lady=null;ladyT=rnd(10,16);pops.push({x:fx,y:Y(frog.r)-4,txt:'TAKE HER HOME!',t:1.4});env.beep(784,.12,'triangle',.05,1.5);}}};
 function startHop([dc,dr]){const nr=clamp(frog.r+dr,0,13),nx=clamp(frog.x+dc*T,0,W-T);frog.dir=dr<0?'u':dr>0?'d':dc<0?'l':'r';if(nr===frog.r&&nx===frog.x)return;
  frog.hop={fx:frog.x,fr:frog.r,p:0};frog.x=nx;frog.r=nr;env.beep(dr<0?520:440,.05,'square',.03,1.3);}
 G.swipe=(dx,dy)=>{pend=Math.abs(dx)>Math.abs(dy)?[Math.sign(dx),0]:[0,Math.sign(dy)];};
 G._clear=()=>{homes=homes.map(()=>true);G.score+=10000*G.level;banner={t:1.2,text:`LEVEL ${G.level} CLEAR!`,then:()=>{G.level++;newLevel();}};};
 G._peek=()=>({frog:{...frog,hop:!!frog.hop},lady:!!lady,lanes:lanes.map(l=>({row:l.row,kind:l.kind,dir:l.dir,v:l.v}))});

 // ---------- drawing ----------
 // A frog seen from above, facing up, centred on (0,0). s = how stretched it is mid-hop (0..1).
 function frogShape(c,s,pal,blink){const ext=s*8;
  c.fillStyle=pal.dark;
  // back legs: folded beside the body, kicked out behind during a hop
  for(const k of[-1,1]){c.beginPath();c.ellipse(k*9,5+ext*.4,4,6+ext*.5,k*.5*(1-s),0,TAU);c.fill();c.beginPath();c.ellipse(k*(10-s*3),11+ext,4,2.6,0,0,TAU);c.fill();}
  // front legs
  for(const k of[-1,1]){c.beginPath();c.ellipse(k*9,-5-ext*.3,2.6,4.5,-k*.4,0,TAU);c.fill();c.beginPath();c.arc(k*10,-9-ext*.4,2.3,0,TAU);c.fill();}
  c.fillStyle=pal.body;c.beginPath();c.ellipse(0,0,9,11+s*2,0,0,TAU);c.fill();
  c.fillStyle=pal.spot;c.beginPath();c.arc(-3,3,2.2,0,TAU);c.arc(3.5,5,1.8,0,TAU);c.arc(0,-1,1.5,0,TAU);c.fill();
  c.fillStyle=pal.belly;c.beginPath();c.ellipse(0,-6,5,3,0,0,TAU);c.fill();
  for(const k of[-1,1]){c.fillStyle=pal.body;c.beginPath();c.arc(k*5,-8,4.2,0,TAU);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(k*5,-8.5,3,0,TAU);c.fill();
   if(blink){c.fillStyle=pal.dark;c.fillRect(k*5-3,-9,6,1.6);}else{c.fillStyle='#000';c.beginPath();c.arc(k*5,-9.3,1.6,0,TAU);c.fill();}}}
 const ANG={u:0,r:Math.PI/2,d:Math.PI,l:-Math.PI/2};
 function drawFrog(c,x,y,dir,s,pal,sc=1,lift=0,blink=false){c.save();if(lift>0){c.fillStyle='rgba(0,0,0,.3)';c.beginPath();c.ellipse(x,y+3,10*sc,7*sc,0,0,TAU);c.fill();}
  c.translate(x,y-lift);c.rotate(ANG[dir]||0);c.scale(sc*(1+lift*.012),sc*(1+lift*.012));frogShape(c,s,pal,blink);c.restore();}
 function drawFly(c,x,y){const f=Math.sin(t*40)>0;c.fillStyle='rgba(220,240,255,.75)';c.beginPath();c.ellipse(x-4,y-3-(f?2:0),4,2.4,-.5,0,TAU);c.ellipse(x+4,y-3-(f?2:0),4,2.4,.5,0,TAU);c.fill();c.fillStyle='#14161f';c.beginPath();c.ellipse(x,y,2.6,4,0,0,TAU);c.fill();c.fillStyle='#d0303a';c.fillRect(x-2.5,y-4.5,2,2);c.fillRect(x+.5,y-4.5,2,2);}
 function lilyPad(c,x,y,r){c.fillStyle='#2f9e44';c.beginPath();c.moveTo(x,y);c.arc(x,y,r,-1.2,4.6);c.closePath();c.fill();c.strokeStyle='#1f7a32';c.lineWidth=1;c.beginPath();for(let a=-.6;a<4.6;a+=.9){c.moveTo(x,y);c.lineTo(x+Math.cos(a)*r*.85,y+Math.sin(a)*r*.85);}c.stroke();}
 // the still parts of the scene are painted once
 function paintBg(){const cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');let seed=7;const rr=()=>((seed=(seed*9301+49297)%233280)/233280);
  c.fillStyle='#000';c.fillRect(0,0,W,H);
  // river
  const g=c.createLinearGradient(0,Y(1),0,Y(6));g.addColorStop(0,'#0a2f6e');g.addColorStop(1,'#13489a');c.fillStyle=g;c.fillRect(0,Y(1),W,5*T);
  // hedge with lily-pad bays
  c.fillStyle='#14531f';c.fillRect(0,Y(0),W,T);for(let i=0;i<70;i++){c.fillStyle=rr()<.5?'#1f7a32':'#2a8f3c';c.beginPath();c.arc(rr()*W,Y(0)+rr()*T,3+rr()*4,0,TAU);c.fill();}
  HOMES.forEach(col=>{const x=col*T;c.fillStyle='#0a2f6e';c.beginPath();if(c.roundRect)c.roundRect(x+1,Y(0)+5,T-2,T,[10,10,0,0]);else c.rect(x+1,Y(0)+5,T-2,T);c.fill();lilyPad(c,x+T/2,Y(0)+T/2+4,10);});
  // grass banks
  const grass=(r,a,b)=>{c.fillStyle=a;c.fillRect(0,Y(r),W,T);for(let i=0;i<120;i++){c.fillStyle=b;c.fillRect(Math.floor(rr()*W),Y(r)+2+Math.floor(rr()*(T-6)),1,3);}};
  grass(6,'#2b7a35','#4aa84f');for(let i=0;i<14;i++){const x=rr()*W,y=Y(6)+5+rr()*(T-10);c.fillStyle=['#ffe45e','#fff','#ff7ac8'][i%3];c.fillRect(x,y,2,2);}
  c.fillStyle='#0a2f6e';c.fillRect(0,Y(6),W,2);
  // road with kerbs and lane markings
  c.fillStyle='#23262f';c.fillRect(0,Y(7),W,6*T);for(let i=0;i<260;i++){c.fillStyle=rr()<.5?'#2b2f3a':'#1c1f27';c.fillRect(rr()*W,Y(7)+rr()*6*T,2,2);}
  c.fillStyle='#bfc4cf';c.fillRect(0,Y(7),W,3);c.fillRect(0,Y(13)-3,W,3);c.fillStyle='#ffd23f';c.fillRect(0,Y(10)-2,W,1.5);c.fillRect(0,Y(10)+1,W,1.5);
  c.fillStyle='rgba(255,255,255,.55)';for(const r of[8,9,11,12])for(let x=6;x<W;x+=40)c.fillRect(x,Y(r)-1,20,2);
  // paving where every frog starts
  c.fillStyle='#8a8296';c.fillRect(0,Y(13),W,T);c.strokeStyle='#6c6578';c.lineWidth=1;for(let x=0;x<W;x+=T){c.strokeRect(x+.5+(x/T%2?0:0),Y(13)+.5,T,T/2);c.strokeRect(x+.5+T/2,Y(13)+T/2+.5,T,T/2);}
  return cv;}
 function drawLog(c,x,y,len){const w=len*T-4,y0=y+6,h=T-12;c.fillStyle='#7a4a22';c.beginPath();if(c.roundRect)c.roundRect(x+2,y0,w,h,h/2);else c.rect(x+2,y0,w,h);c.fill();
  c.fillStyle='#9c6331';c.fillRect(x+8,y0+2,w-12,4);c.fillStyle='#5b3517';for(let k=0;k<len*2-1;k++)c.fillRect(x+8+k*(T/2)+(k%2)*3,y0+h-7,9,2);
  c.fillStyle='#d6a76a';c.beginPath();c.ellipse(x+w-4,y+T/2,4,h/2-1,0,0,TAU);c.fill();c.strokeStyle='#8b5a2b';c.lineWidth=1;c.beginPath();c.ellipse(x+w-4,y+T/2,2,h/4,0,0,TAU);c.stroke();}
 function drawTurtle(c,x,y,dir,sv,ph){const d=clamp((-.45-sv)/.3,0,1);if(d>=1){c.strokeStyle='rgba(191,244,255,.35)';c.lineWidth=1.5;c.beginPath();c.arc(x,y,7+Math.sin(t*4+ph)*2,0,TAU);c.stroke();return;}
  c.save();c.globalAlpha=1-d*.7;c.translate(x,y);c.scale(dir,1);const sc=1-d*.25,pad=Math.sin(t*7+ph)*2;c.scale(sc,sc);
  c.fillStyle='#4fbf6a';for(const k of[-1,1]){c.beginPath();c.ellipse(6+pad*k*.5,k*9,4,2.5,k*.6,0,TAU);c.fill();c.beginPath();c.ellipse(-7-pad*k*.5,k*8,3.5,2,-k*.6,0,TAU);c.fill();}
  c.beginPath();c.arc(12,0,4,0,TAU);c.fill();c.fillStyle='#000';c.fillRect(13,-2.5,1.5,1.5);c.fillRect(13,1,1.5,1.5);
  const warn=d>0;c.fillStyle=warn?'#c8642a':'#2e7d46';c.beginPath();c.arc(0,0,11,0,TAU);c.fill();c.fillStyle=warn?'#e8893f':'#3fa35c';c.beginPath();c.arc(0,0,7.5,0,TAU);c.fill();
  c.strokeStyle=warn?'#9a4a1c':'#24603a';c.lineWidth=1.2;c.beginPath();for(let a=0;a<6;a++){c.moveTo(Math.cos(a*1.047)*7.5,Math.sin(a*1.047)*7.5);c.lineTo(Math.cos(a*1.047)*11,Math.sin(a*1.047)*11);}c.stroke();c.restore();}
 function drawVehicle(c,x,y,len,dir,col,kind){c.save();c.translate(x+len*T/2,y+T/2);c.scale(dir,1);const L=len*T-6,hl=L/2;
  c.fillStyle='#111';for(const wx of len>1?[-hl+8,-hl+22,hl-10]:[-hl+7,hl-8])for(const k of[-1,1])c.fillRect(wx-3,k*10-(k>0?0:3),7,3);
  if(len>1){c.fillStyle='#dfe3ea';c.beginPath();if(c.roundRect)c.roundRect(-hl,-10,L-16,20,2);else c.rect(-hl,-10,L-16,20);c.fill();c.fillStyle=col;c.fillRect(-hl+2,-2,L-20,4);c.fillStyle='#b9bec9';c.fillRect(-hl+2,-9,L-20,2);
   c.fillStyle=col;c.beginPath();if(c.roundRect)c.roundRect(hl-15,-9,15,18,3);else c.rect(hl-15,-9,15,18);c.fill();c.fillStyle='#1b2a4a';c.fillRect(hl-6,-7,3,14);}
  else{c.fillStyle=col;c.beginPath();if(c.roundRect)c.roundRect(-hl,-9,L,18,5);else c.rect(-hl,-9,L,18);c.fill();c.fillStyle='rgba(0,0,0,.18)';c.fillRect(-hl+2,4,L-4,4);
   c.fillStyle='#1b2a4a';c.fillRect(hl-11,-7,5,14);c.fillRect(-hl+3,-6,3,12);c.fillStyle='rgba(255,255,255,.35)';c.fillRect(-hl+7,-6,hl+1,12);
   if(kind==='sport'){c.fillStyle='#fff';c.fillRect(-hl,-1.5,L,3);}}
  c.fillStyle='#fff7b0';c.fillRect(hl-2,-8,2,4);c.fillRect(hl-2,4,2,4);c.fillStyle='#ff2d2d';c.fillRect(-hl,-8,2,3);c.fillRect(-hl,5,2,3);
  c.restore();}
 function drawSnake(c){const y=Y(6)+T/2,d=snake.dir,n=14;c.lineCap='round';c.lineJoin='round';
  const pts=[];for(let i=0;i<n;i++){const sx=snake.x+(d>0?3*T-8-i*6:8+i*6);pts.push([sx,y+Math.sin(t*8-i*.7)*4*(i/n+.3)]);}
  c.strokeStyle='#1f6b2e';c.lineWidth=11;c.beginPath();pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.stroke();
  c.strokeStyle='#6fd24a';c.lineWidth=8;c.stroke();c.strokeStyle='#e8ff7a';c.lineWidth=2;c.setLineDash([3,5]);c.stroke();c.setLineDash([]);
  const [hx,hy]=pts[0];c.fillStyle='#6fd24a';c.beginPath();c.ellipse(hx+d*2,hy,7,6,0,0,TAU);c.fill();c.fillStyle='#fff';c.fillRect(hx+d*3-1,hy-4,3,3);c.fillRect(hx+d*3-1,hy+1,3,3);c.fillStyle='#000';c.fillRect(hx+d*4,hy-3,1.5,1.5);c.fillRect(hx+d*4,hy+2,1.5,1.5);
  if(Math.sin(t*6)>.3){c.strokeStyle='#ff2d55';c.lineWidth=1.5;c.beginPath();c.moveTo(hx+d*8,hy);c.lineTo(hx+d*13,hy);c.lineTo(hx+d*15,hy-2);c.moveTo(hx+d*13,hy);c.lineTo(hx+d*15,hy+2);c.stroke();}}
 G.render=ctx=>{const[ox,oy]=FX.offset();ctx.save();ctx.translate(ox,oy);ctx.fillStyle='#000';ctx.fillRect(-20,-20,W+40,H+40);
  if(!bg)bg=paintBg();ctx.drawImage(bg,0,0);
  // moving ripples on the river
  ctx.fillStyle='rgba(160,210,255,.22)';for(const l of lanes)if(l.row<6)for(let i=0;i<9;i++){const x=(((i*53+l.row*31)+t*l.v*.35*l.dir)%(W+40)+W+40)%(W+40)-20,y=Y(l.row)+6+((i*11)%20);ctx.fillRect(x,y,10+(i%3)*4,1.5);}
  HOMES.forEach((col,i)=>{if(homes[i])drawFrog(ctx,col*T+T/2,Y(0)+T/2+3,'d',0,GREEN,.85,0,Math.sin(t*1.7+i*2)>.96);});
  for(const l of lanes)for(const it of l.items){const x=it.x,y=Y(l.row);
   if(l.kind==='log')drawLog(ctx,x,y,l.len);
   else if(l.kind==='turtle'){const sv=Math.sin(t*1.3+it.x*.02);for(let k=0;k<l.len;k++)drawTurtle(ctx,x+k*T+T/2,y+T/2,l.dir,sv,it.ph+k);}
   else drawVehicle(ctx,x,y,l.len,l.dir,it.col,l.len>1?'truck':it.kind);}
  if(lady){const L=lady.lane,fade=Math.min(1,lady.life);ctx.globalAlpha=fade;drawFrog(ctx,ladyX()+T/2,Y(L.row)+T/2,lady.walk>0?'r':'l',0,PINK,.8,0,Math.sin(t*2)>.95);
   ctx.fillStyle='#ff2d55';ctx.beginPath();ctx.arc(ladyX()+T/2+5,Y(L.row)+6,2.4,0,TAU);ctx.arc(ladyX()+T/2+9,Y(L.row)+6,2.4,0,TAU);ctx.fill();ctx.globalAlpha=1;}
  if(fly.home>=0)drawFly(ctx,HOMES[fly.home]*T+T/2+Math.sin(t*3)*3,Y(0)+T/2+Math.sin(t*9)*2);
  if(snake)drawSnake(ctx);
  // the frog
  const cx=frog.x+T/2;
  if(deathT>0){const k=1-deathT/1.2,cy=Y(frog.r)+T/2;
   if(deathWhy==='water'){ctx.strokeStyle=`rgba(191,244,255,${1-k})`;ctx.lineWidth=2;for(let i=0;i<3;i++){ctx.beginPath();ctx.ellipse(cx,cy,4+k*20+i*6,(4+k*20+i*6)*.6,0,0,TAU);ctx.stroke();}if(k<.3)drawFrog(ctx,cx,cy,frog.dir,0,GREEN,1-k*3);}
   else if(deathWhy==='car'){ctx.save();ctx.translate(cx,cy);ctx.scale(1.4,.35);ctx.globalAlpha=1-k*.6;frogShape(ctx,1,GREEN,true);ctx.restore();ctx.globalAlpha=1;}
   else{ctx.globalAlpha=1-k*.5;drawFrog(ctx,cx,cy,frog.dir,0,GREEN,1,0,true);ctx.globalAlpha=1;for(let i=0;i<3;i++){const a=t*5+i*2.1;Retro.text(ctx,'*',cx+Math.cos(a)*14-3,cy-14+Math.sin(a)*4,1,'#ffe45e');}}}
  else{let dx=cx,dy=Y(frog.r)+T/2,s=0,lift=0;if(frog.hop){const p=Math.min(1,frog.hop.p);dx=frog.hop.fx+T/2+(frog.x-frog.hop.fx)*p;dy=Y(frog.hop.fr)+T/2+(Y(frog.r)-Y(frog.hop.fr))*p;s=Math.sin(p*Math.PI);lift=s*5;}
   drawFrog(ctx,dx,dy,frog.dir,s,GREEN,1,lift,!frog.hop&&Math.sin(t*1.9)>.97);
   if(frog.carry){ctx.save();ctx.translate(dx,dy-lift);ctx.rotate(ANG[frog.dir]);ctx.scale(.5,.5);ctx.translate(0,4);frogShape(ctx,0,PINK,false);ctx.restore();}}
  for(const p of pops){ctx.globalAlpha=Math.min(1,p.t*2);Retro.text(ctx,p.txt,clamp(p.x,Retro.textW(p.txt,1)/2+2,W-Retro.textW(p.txt,1)/2-2),p.y,1,'#ffe45e','center');}ctx.globalAlpha=1;
  FX.render(ctx);ctx.restore();
  Retro.text(ctx,String(G.score).padStart(6,'0'),8,8,2,'#fff');Retro.text(ctx,`HI ${Math.max(G.score,env.hi())}`,8,26,1,'#ff2d55');
  const tf=Math.max(0,timer/TIME),low=timer<=5;ctx.fillStyle=low?(Math.floor(t*6)%2?'#ff2d55':'#ff8a1c'):tf<.4?'#ffe45e':'#3cff6a';ctx.fillRect(W-128,12,tf*110,10);ctx.strokeStyle='#fff';ctx.lineWidth=1;ctx.strokeRect(W-128,12,110,10);Retro.text(ctx,'TIME',W-134,14,1,'#ffe45e','right');
  for(let i=0;i<Math.max(0,G.lives-1);i++)drawFrog(ctx,14+i*22,H-16,'u',0,GREEN,.6);
  Retro.text(ctx,`LEVEL ${G.level}`,W-8,H-20,1,'#9aa3c7','right');
  drawBanner(ctx,W,H,banner);};
 const legend=[{name:'EACH HOP',pts:'100',draw:(c,x,y)=>drawFrog(c,x,y,'u',0,GREEN)},
  {name:'HOME',pts:'5,000+TIME',draw:(c,x,y)=>{c.fillStyle='#14531f';c.fillRect(x-20,y-13,40,26);c.fillStyle='#0a2f6e';c.fillRect(x-13,y-9,26,22);lilyPad(c,x,y+2,9);}},
  {name:'ALL FIVE HOME',pts:'10,000',draw:(c,x,y)=>{for(let i=0;i<5;i++)drawFrog(c,x-28+i*14,y,'d',0,GREEN,.45);}},
  {name:'CATCH A FLY',pts:'2,000',draw:(c,x,y)=>{c.save();c.translate(x,y);c.scale(1.8,1.8);drawFly(c,0,0);c.restore();}},
  {name:'LADY FROG HOME',pts:'3,000',draw:(c,x,y)=>drawFrog(c,x,y,'u',0,PINK,.9)},
  {name:'RIDE THE LOGS',pts:'NOT THE WATER!',draw:(c,x,y)=>{c.fillStyle='#13489a';c.fillRect(x-34,y-13,68,26);drawLog(c,x-30,y-T/2,2);}}].map(e=>({...e,color:'#3cff6a'}));
 return Retro.intro(G,{title:'ROAD HOPPER',color:'#3cff6a',sub:'CROSS THE ROAD - RIDE THE RIVER - GET HOME',tableTitle:'POINTS PER LEVEL',legend,hi:env.hi,hint:'ARROWS OR SWIPE - ONE HOP PER PRESS'});}
GAME_LIST.push({id:'pinball',name:'Star Pinball',icon:'🎱',desc:'Flip it, light S-T-A-R for an extra ball and build the multiplier!'},{id:'bricks',name:'Brick Blaster',icon:'🧱',desc:'Smash picture walls with bombs, gems and power-ups — a new wall every level.',two:'sim'},{id:'hopper',name:'Road Hopper',icon:'🐸',desc:'Hop the traffic, ride the river and carry the lady frog home.'});
Object.assign(PADS,{pinball:[['l'],['f','r']],bricks:[['l','r'],['f']],hopper:[['l','r'],['u','d']]});
Object.assign(GAMES,{pinball:makePinball,bricks:makeBricks,hopper:makeHopper});

// =====================================================================================================
// 11. BLOCK DROP (original falling-blocks puzzle: 3- and 4-block pieces, 12-wide well; 2-player versus)
// =====================================================================================================
function makeBlocks(env){
 const two=env.players===2,COLS=12,ROWS=20,FX=Retro.fx();
 const W=two?640:460,H=520,G={W,H,score:0,lives:1,level:1,levelName:'Level',over:false,scores:[0,0],livesArr:[0,0]};
 const SHAPES=[[[0,0],[1,0],[2,0]],[[0,0],[0,1],[1,1]],[[0,0],[1,0],[2,0],[3,0]],[[0,0],[1,0],[0,1],[1,1]],[[0,0],[1,0],[2,0],[1,1]],[[0,0],[0,1],[0,2],[1,2]],[[1,0],[2,0],[0,1],[1,1]]];
 const COLR=['#3fe0ff','#ff4fd8','#ffe45e','#3cff6a','#ff8a1c','#b45bd6','#ff2d55'],LINE_PTS=[0,1000,3000,6000,10000];
 const norm=c=>{const mx=Math.min(...c.map(p=>p[0])),my=Math.min(...c.map(p=>p[1]));return c.map(([x,y])=>[x-mx,y-my]);};
 const rot=c=>norm(c.map(([x,y])=>[-y,x]));
 let t=0,banner={t:1.4,text:two?'VERSUS!':'LEVEL 1',sub:two?'CLEAR LINES TO SEND JUNK!':'CLEAR THE LINES'};
 function well(i){const w={i,grid:Array.from({length:ROWS},()=>Array(COLS).fill(-1)),next:[R(0,6),R(0,6),R(0,6)],p:null,fallT:0,lines:0,level:1,score:0,dead:false,clear:null,das:{l:0,r:0},held:{},lockT:0};spawn(w);return w;}
 function spawn(w){const k=w.next.shift();w.next.push(R(0,6));const c=SHAPES[k];w.p={k,c,x:Math.floor((COLS-Math.max(...c.map(p=>p[0]))-1)/2),y:0};if(!fits(w,w.p.c,w.p.x,w.p.y)){w.dead=true;env.noise(.8,.1,400);FX.shake(10);}}
 const fits=(w,c,x,y)=>c.every(([a,b])=>{const X=x+a,Y=y+b;return X>=0&&X<COLS&&Y<ROWS&&(Y<0||w.grid[Y][X]<0);});
 function lock(w){for(const[a,b]of w.p.c){const Y=w.p.y+b;if(Y>=0)w.grid[Y][w.p.x+a]=w.p.k;}env.beep(180,.05,'square',.03);
  const full=[];w.grid.forEach((r,y)=>{if(r.every(v=>v>=0))full.push(y);});
  if(full.length){w.clear={rows:full,t:.25};const n=full.length,pts=LINE_PTS[Math.min(4,n)]*w.level;w.score+=pts;w.lines+=n;w.level=1+Math.floor(w.lines/10);
   env.beep(500+n*200,.25,'triangle',.06,1.6);if(n>=3){FX.shake(6);}
   if(two&&n>=2)garbage(wells[1-w.i],n===4?4:n-1);}
  else spawn(w);}
 function garbage(o,n){for(let k=0;k<n;k++){o.grid.shift();const gap=R(0,COLS-1);o.grid.push(Array.from({length:COLS},(_,x)=>x===gap?-1:9));}if(o.p&&!fits(o,o.p.c,o.p.x,o.p.y)){o.p.y=Math.max(-2,o.p.y-n);if(!fits(o,o.p.c,o.p.x,o.p.y)){o.dead=true;}}env.beep(120,.3,'sawtooth',.05,.6);}
 const wells=two?[well(0),well(1)]:[well(0)];
 function control(w,inp,dt){if(w.dead)return;const pr=k=>{const p=inp[k]&&!w.held[k];return p;};
  if(w.clear){w.clear.t-=dt;if(w.clear.t<=0){for(const y of w.clear.rows.sort((a,b)=>b-a))w.grid.splice(y,1);for(let k=0;k<w.clear.rows.length;k++)w.grid.unshift(Array(COLS).fill(-1));w.clear=null;spawn(w);}['l','r','u','d','f'].forEach(k=>w.held[k]=inp[k]);return;}
  const p=w.p;
  for(const k of['l','r']){const dx=k==='l'?-1:1;if(inp[k]){if(!w.held[k]){if(fits(w,p.c,p.x+dx,p.y))p.x+=dx;w.das[k]=.17;}else{w.das[k]-=dt;if(w.das[k]<=0){w.das[k]=.05;if(fits(w,p.c,p.x+dx,p.y))p.x+=dx;}}}}
  if(pr('u')){const c=rot(p.c);for(const kx of[0,-1,1,-2,2]){if(fits(w,c,p.x+kx,p.y)){p.c=c;p.x+=kx;env.beep(700,.03,'square',.02);break;}}}
  if(pr('f')){let n=0;while(fits(w,p.c,p.x,p.y+1)){p.y++;n++;}w.score+=n*20;FX.burst((two?(w.i?364:12):16)+(p.x+1)*cs,oy+(p.y+1)*cs,[COLR[p.k],'#fff'],10,120,.4,2);lock(w);['l','r','u','d','f'].forEach(k=>w.held[k]=inp[k]);return;}
  const speed=inp.d?.04:Math.max(.08,.8-(w.level-1)*.07);w.fallT+=dt;if(w.fallT>=speed){w.fallT=0;if(fits(w,p.c,p.x,p.y+1)){p.y++;if(inp.d)w.score+=10;}else lock(w);}
  ['l','r','u','d','f'].forEach(k=>w.held[k]=inp[k]);}
 const cs=two?22:24,oy=two?62:24,ox=i=>two?(i?364:12):16;
 G.update=(dt,i1,i2)=>{t+=dt;FX.update(dt);if(banner){banner.t-=dt;if(banner.t<=0){const f=banner.then;banner=null;if(f)f();}return;}
  control(wells[0],i1,dt);if(two)control(wells[1],i2||{},dt);
  G.scores=wells.map(w=>w.score);G.score=Math.max(...G.scores);G.level=Math.max(...wells.map(w=>w.level));
  if(!two&&wells[0].dead){banner={t:1.8,text:'GAME OVER',color:'#ff2d55',then:()=>G.over=true};}
  if(two&&wells.some(w=>w.dead)){const loser=wells.findIndex(w=>w.dead);wells[1-loser].score+=10000;G.scores=wells.map(w=>w.score);G.score=Math.max(...G.scores);banner={t:2.2,text:`${(env.names[1-loser]||('PLAYER '+(2-loser))).toUpperCase()} WINS!`,color:'cycle',sub:'+10,000 FOR THE WIN',then:()=>G.over=true};}};
 G._dbg=()=>wells.map(w=>({x:w.p&&w.p.x,y:w.p&&w.p.y,score:w.score,dead:w.dead,clear:!!w.clear}));
 G._clear=()=>{const w=wells[0];for(let y=ROWS-4;y<ROWS;y++)w.grid[y]=Array.from({length:COLS},(_,x)=>x===0?-1:3);w.p={k:2,c:[[0,0],[0,1],[0,2],[0,3]],x:0,y:0};};
 function cell(ctx,x,y,s,col,ghost){if(ghost){ctx.strokeStyle=col;ctx.globalAlpha=.3+.25*Math.sin(t*5);ctx.lineWidth=2;ctx.strokeRect(x+2,y+2,s-4,s-4);ctx.globalAlpha=1;return;}
  ctx.fillStyle=col;ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x+1,y+1,s-2,s-2,5);else ctx.rect(x+1,y+1,s-2,s-2);ctx.fill();ctx.fillStyle='rgba(255,255,255,.45)';ctx.beginPath();ctx.arc(x+s*.32,y+s*.32,s*.14,0,Math.PI*2);ctx.fill();ctx.fillStyle='rgba(0,0,0,.22)';ctx.fillRect(x+3,y+s-6,s-6,3);}
 function drawWell(ctx,w){const X=ox(w.i),Y=oy;ctx.fillStyle='rgba(10,14,40,.92)';ctx.fillRect(X,Y,COLS*cs,ROWS*cs);ctx.strokeStyle=two?(w.i?'#ff4fd8':'#3fe0ff'):'#3fe0ff';ctx.lineWidth=3;ctx.strokeRect(X-2,Y-2,COLS*cs+4,ROWS*cs+4);
  ctx.strokeStyle='rgba(255,255,255,.05)';ctx.lineWidth=1;for(let x=1;x<COLS;x++){ctx.beginPath();ctx.moveTo(X+x*cs,Y);ctx.lineTo(X+x*cs,Y+ROWS*cs);ctx.stroke();}
  w.grid.forEach((r,y)=>r.forEach((v,x)=>{if(v>=0){const fl=w.clear&&w.clear.rows.includes(y);cell(ctx,X+x*cs,Y+y*cs,cs,fl?(Math.floor(t*20)%2?'#fff':'#ffe45e'):v===9?'#4a4f63':COLR[v]);}}));
  if(w.p&&!w.clear&&!w.dead){let gy=w.p.y;while(fits(w,w.p.c,w.p.x,gy+1))gy++;for(const[a,b]of w.p.c){if(gy+b>=0)cell(ctx,X+(w.p.x+a)*cs,Y+(gy+b)*cs,cs,COLR[w.p.k],true);}for(const[a,b]of w.p.c)if(w.p.y+b>=0)cell(ctx,X+(w.p.x+a)*cs,Y+(w.p.y+b)*cs,cs,COLR[w.p.k]);}
  if(w.dead){ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(X,Y,COLS*cs,ROWS*cs);Retro.text(ctx,'TOPPED OUT',X+COLS*cs/2,Y+ROWS*cs/2-8,2,'#ff2d55','center');}}
 function drawNext(ctx,w,x,y,s){w.next.slice(0,two?1:3).forEach((k,n)=>{for(const[a,b]of SHAPES[k])cell(ctx,x+a*s,y+n*s*3.2+b*s,s,COLR[k]);});}
 G.render=ctx=>{const[sx,sy]=FX.offset();ctx.save();ctx.translate(sx,sy);const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#14092e');g.addColorStop(1,'#05112b');ctx.fillStyle=g;ctx.fillRect(-20,-20,W+40,H+40);
  // slowly drifting, twinkling dust behind the wells
  for(let i=0;i<40;i++){const px=(i*97.3)%W,py=((i*53.7)+t*(6+i%5*3))%H,a=.25+.25*Math.sin(t*2+i);ctx.fillStyle=`rgba(180,200,255,${a.toFixed(2)})`;ctx.fillRect(px,py,i%3?1.5:2.5,i%3?1.5:2.5);}
  for(const w of wells)drawWell(ctx,w);
  if(two){wells.forEach(w=>{const X=ox(w.i),c=w.i?'#ff4fd8':'#3fe0ff';Retro.text(ctx,(env.names[w.i]||'P'+(w.i+1)).slice(0,10),X,8,2,c);Retro.text(ctx,String(w.score),X,30,2,'#fff');Retro.text(ctx,`LINES ${w.lines}`,X+COLS*cs-60,32,1,'#9aa3c7');drawNext(ctx,w,X+COLS*cs-34,6,9);});
   Retro.text(ctx,'VS',W/2,H/2-8,3,'#ffe45e','center');}
  else{const w=wells[0],X=ox(0)+COLS*cs+18;Retro.text(ctx,'NEXT',X,24,2,'#3fe0ff');drawNext(ctx,w,X+6,52,16);
   Retro.text(ctx,'SCORE',X,250,2,'#ffe45e');Retro.text(ctx,String(w.score),X,272,2,'#fff');Retro.text(ctx,'LINES',X,310,2,'#ffe45e');Retro.text(ctx,String(w.lines),X,332,2,'#fff');Retro.text(ctx,'LEVEL',X,370,2,'#ffe45e');Retro.text(ctx,String(w.level),X,392,2,'#fff');Retro.text(ctx,'HI',X,430,2,'#ff4fd8');Retro.text(ctx,String(Math.max(w.score,env.hi())),X,452,1,'#fff');}
  FX.render(ctx);ctx.restore();drawBanner(ctx,W,H,banner);};
 const legend=[['SINGLE','1,000',1],['DOUBLE','3,000',2],['TRIPLE','6,000',3],['QUAD','10,000',4]].map(([nm,pts,n])=>({name:nm,pts,color:'#3fe0ff',draw:(c,x,y)=>{for(let k=0;k<n;k++)for(let j=0;j<4;j++){c.fillStyle=COLR[(k+j)%7];c.fillRect(x-16+j*8,y+8-k*7,7,6);}}}));
 return Retro.intro(G,{title:'BLOCK DROP',color:'cycle',sub:two?'2 PLAYER VERSUS - SEND JUNK TO YOUR RIVAL':'STACK - SPIN - CLEAR THE LINES',tableTitle:'POINTS PER LEVEL',legend,stars:true,bg:'#14092e',hi:env.hi,hint:two?'P1: A D MOVE - W TURN - S DOWN - SPACE DROP   P2: ARROWS + ENTER':'LEFT RIGHT MOVE - UP TURN - DOWN FASTER - SPACE DROP'});}
GAME_LIST.push({id:'blocks',name:'Block Drop',icon:'🧩',desc:'Stack, spin and clear lines. 2 players: send junk to your rival!',two:'sim'});
Object.assign(PADS,{blocks:[['l','r'],['u','d','f']]});
Object.assign(GAMES,{blocks:makeBlocks});
