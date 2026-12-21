// Retro Arcade test rig. Plays every game on phone, Fold, iPad, laptop and big screens, and checks the
// home page and the evolution log. Exit code 0 only if every check passes.
//
//   node tests/check.js                     everything (both sides, all devices)
//   node tests/check.js --quick             laptop + phone + folded Fold
//   node tests/check.js --side=enhanced     only the AI's games (also: original)
//   node tests/check.js --games=maze,snake  only these games
//   node tests/check.js --url=https://horizonqltd.com/RetroArcade/   check the live site (not the github.io address: it
//   redirects there, and the hosted checks then see a frame on another site and stop)
const {chromium}=require('playwright');
const {serve}=require('./serve.js');
const fs=require('fs'),path=require('path');
const arg=(k,d)=>{const a=process.argv.find(x=>x.startsWith(`--${k}=`));return a?a.split('=').slice(1).join('='):process.argv.includes(`--${k}`)?true:d;};
const QUICK=!!arg('quick',false),SIDE=arg('side','both'),ONLY=arg('games','')?String(arg('games')).split(',').filter(Boolean):null,URL0=arg('url','');
const ROOT=path.resolve(__dirname,'..');

const DEVICES=[
 {name:'laptop',w:1440,h:900,touch:false,games:'all'},
 {name:'phone',w:390,h:844,touch:true,games:'all'},
 {name:'fold-folded',w:344,h:882,touch:true,games:'all'},
 {name:'fold-open',w:884,h:1104,touch:true,games:'some'},
 {name:'fold-sideways',w:882,h:344,touch:true,games:'some'},
 {name:'ipad',w:820,h:1180,touch:true,games:'some'},
 {name:'stuart-1908',w:1908,h:950,touch:false,games:'some'},
 {name:'qhd',w:2560,h:1440,touch:false,games:'none'},
 {name:'4k',w:3840,h:2160,touch:false,games:'some'},
].filter(d=>!QUICK||['laptop','phone','fold-folded'].includes(d.name));

let pass=0,fail=0;const fails=[];
const ok=(c,name,detail='')=>{if(c){pass++;}else{fail++;fails.push(`${name}${detail?' — '+detail:''}`);console.log(`  ✗ ${name}${detail?' — '+detail:''}`);}};

async function newPage(browser,d){const ctx=await browser.newContext({viewport:{width:d.w,height:d.h},hasTouch:d.touch,isMobile:d.touch,deviceScaleFactor:1});const page=await ctx.newPage();
 const errs=[];page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!/favicon|fonts\.g/.test(m.text()))errs.push(m.text());});
 // Chrome cancels preview-video downloads part-way when a video is paused or swapped (net::ERR_ABORTED): not a fault.
 // A missing file is still caught (that is a 404 response, or a different network error).
 page.on('requestfailed',r=>{const u=r.url(),why=(r.failure()||{}).errorText||'';if(/fonts\.(googleapis|gstatic)/.test(u))return;if(/\.(mp4|webm)(\?|$)/.test(u)&&/ERR_ABORTED/.test(why))return;errs.push('request failed: '+u+(why?' ('+why+')':''));});
 return{ctx,page,errs};}
const overflow=page=>page.evaluate(()=>Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-window.innerWidth);

async function checkHome(browser,base,d,E,O){const want=new Set([...E.games.map(g=>g.id),...O.games.map(g=>g.id)]).size;
 for(const view of ['tiles','carousel']){const {ctx,page,errs}=await newPage(browser,d);const tag=`home ${view} @${d.name}`;
  await page.goto(base+`?view=${view}`,{waitUntil:'load'});await page.waitForFunction(()=>window.ARCADE_HOME&&ARCADE_HOME.ready,null,{timeout:8000}).catch(()=>{});await page.waitForTimeout(150);
  ok(await overflow(page)<=1,`${tag}: not wider than the screen`,`${await overflow(page)}px too wide`);
  ok(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1),`${tag}: the page itself never scrolls (one screen)`);
  if(view==='tiles'){const n=await page.$$eval('.tile',t=>t.length);ok(n===want,`${tag}: one tile per game`,`${n} tiles, ${want} games`);
   // on anything bigger than a phone every tile fits on screen without scrolling
   const big=d.w>=700&&d.h>=600;
   // (once there are too many games for one screen, the tiles scroll instead: checked below with pretend games)
   if(big&&!(await page.$eval('#tiles',t=>t.classList.contains('scroll')))){const off=await page.evaluate(()=>[...document.querySelectorAll('.tile')].filter(t=>{const r=t.getBoundingClientRect();return r.bottom>innerHeight+1||r.right>innerWidth+1||r.top<0||r.height<120;}).length);
    ok(off===0,`${tag}: every game fits on one screen`,`${off} tiles off screen or too small`);}
   const clipped=await page.evaluate(()=>[...document.querySelectorAll('.tile .acts .btn')].filter(b=>{const r=b.getBoundingClientRect(),t=b.closest('.tile').getBoundingClientRect();return r.right>t.right+1||r.left<t.left-1||b.scrollWidth>b.clientWidth+1;}).length);
   ok(clipped===0,`${tag}: play buttons fit inside their tiles`,`${clipped} clipped`);
   if(d.name==='laptop'){const hrefs=await page.$$eval('.tile .acts a',a=>a.map(x=>x.href));
    for(const h of hrefs){const r=await page.request.get(h.split('?')[0]);ok(r.ok(),`${tag}: link works ${h.replace(base,'')}`,String(r.status()));}}}
  else{const n=await page.$$eval('.card',t=>t.length);ok(n===want,`${tag}: one card per game`,`${n} cards`);
   const f=await page.evaluate(()=>{const c=document.querySelector('.card.front');if(!c)return null;const r=c.getBoundingClientRect();return{l:r.left,r:r.right,t:r.top,b:r.bottom,o:+getComputedStyle(c).opacity,id:c.id};});
   ok(f&&f.o>.95&&f.l>=-1&&f.r<=d.w+1&&f.t>=-1&&f.b<=d.h+1,`${tag}: the front card is clear and on screen`,JSON.stringify(f));
   const before=await page.evaluate(()=>ARCADE_HOME.front());await page.click('#next');await page.waitForTimeout(650);
   ok(await page.evaluate(()=>ARCADE_HOME.front())!==before,`${tag}: the › button turns the carousel`);
   // a swipe turns it too
   const box=await page.$eval('#ringWrap',e=>{const r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2};});const b2=await page.evaluate(()=>ARCADE_HOME.front());
   await page.mouse.move(box.x+120,box.y);await page.mouse.down();for(let i=1;i<=8;i++)await page.mouse.move(box.x+120-i*40,box.y);await page.mouse.up();await page.waitForTimeout(650);
   ok(await page.evaluate(()=>ARCADE_HOME.front())!==b2,`${tag}: dragging turns the carousel`);
   // every game's play buttons can really be pressed when its card is at the front (Road Hopper's couldn't, Dec 2026)
   await page.addStyleTag({content:'.card{transition:none!important}'});
   const dead=await page.evaluate(async()=>{const bad=[];for(const c of document.querySelectorAll('.card')){const id=c.id.slice(2);ARCADE_HOME.highlight(id);
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    for(const a of c.querySelectorAll('.acts a')){const r=a.getBoundingClientRect(),e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);if(!e||e.closest('a')!==a)bad.push(id+(a.classList.contains('ai')?' (AI)':''));}}return bad;});
   ok(!dead.length,`${tag}: every game's play buttons can be pressed in the carousel`,dead.join(', '));
   await page.evaluate(()=>ARCADE_HOME.highlight('blocks'));await page.waitForTimeout(700);ok(await page.evaluate(()=>ARCADE_HOME.front())==='blocks',`${tag}: a search result turns the carousel to that game`);
   ok(await page.$$eval('.card video.clip',v=>v.filter(x=>!x.paused).length)<=1,`${tag}: only the front card plays its preview`);}
  ok(!errs.length,`${tag}: no errors`,errs.join(' | '));await ctx.close();}
 // room to grow: with 40 more (pretend) AI games, tiles stay a usable size and scroll inside the page, the page
 // itself never scrolls or gets wider than the screen, and the carousel shows a counter instead of 51 dots
 {const {ctx,page,errs}=await newPage(browser,d);const tag=`home with ${want+40} games @${d.name}`;
  await page.route('**/enhanced/games.json',async r=>{const j=await (await r.fetch()).json();const src=j.games.slice();for(let i=0;i<40;i++){const g=src[i%src.length];j.games.push({...g,id:'pretend'+i,name:'Pretend '+(i+1),origin:'ai',born:'2026-12-01'});}r.fulfill({json:j});});
  await page.goto(base+'?view=tiles',{waitUntil:'load'});await page.waitForFunction(()=>window.ARCADE_HOME&&ARCADE_HOME.ready,null,{timeout:8000}).catch(()=>{});await page.waitForTimeout(150);
  // tiles are 2 px wide until the first layout, which a slow machine (4K on a CI runner) may not reach in 150 ms
  await page.waitForFunction(()=>{const t=document.querySelector('.tile');return t&&t.getBoundingClientRect().width>20;},null,{timeout:5000}).catch(()=>{});
  ok(await page.$$eval('.tile',t=>t.length)===want+40,`${tag}: a tile for every game`);
  ok(await overflow(page)<=1,`${tag}: not wider than the screen`,`${await overflow(page)}px too wide`);
  ok(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1),`${tag}: the page itself never scrolls`);
  const sz=await page.evaluate(()=>{const t=[...document.querySelectorAll('.tile')].map(e=>e.getBoundingClientRect());return{w:Math.min(...t.map(r=>r.width)),h:Math.min(...t.map(r=>r.height)),right:Math.max(...t.map(r=>r.right))};});
  ok(sz.w>=140&&sz.h>=120&&sz.right<=d.w+1,`${tag}: tiles stay a usable size`,JSON.stringify(sz));
  const last=await page.evaluate(()=>{const g=document.getElementById('tiles'),t=[...document.querySelectorAll('.tile')].pop();g.scrollTop=g.scrollHeight;const r=t.getBoundingClientRect(),G=g.getBoundingClientRect();return r.top>=G.top-1&&r.bottom<=G.bottom+1;});
  ok(last,`${tag}: the last game can be scrolled to`);
  await page.click('button[data-view="carousel"]');await page.waitForTimeout(500);
  ok((await page.textContent('#dots')).trim()===`1 / ${want+40}`,`${tag}: the carousel shows "1 / ${want+40}"`,(await page.textContent('#dots')).trim().slice(0,40));
  await page.click('#next');await page.waitForTimeout(650);ok((await page.textContent('#dots')).trim()===`2 / ${want+40}`,`${tag}: › moves the counter on`);
  ok(await overflow(page)<=1,`${tag}: carousel not wider than the screen`);
  const real=errs.filter(e=>!/pretend|404/.test(e));ok(!real.length,`${tag}: no errors`,real.join(' | '));await ctx.close();}
 // the ⋮ menu opens the log and help as windows; Escape closes them; the ⓘ shows the description
 const {ctx,page,errs}=await newPage(browser,d);const tag=`windows @${d.name}`;
 await page.goto(base+'?view=tiles',{waitUntil:'load'});await page.waitForFunction(()=>window.ARCADE_HOME&&ARCADE_HOME.ready,null,{timeout:8000}).catch(()=>{});
 await page.click('#menuBtn');ok(await page.isVisible('#menu'),`${tag}: ⋮ opens the menu`);
 await page.click('#menu [data-open="log"]');await page.waitForSelector('#win-log .run',{timeout:6000}).catch(()=>{});
 ok(await page.isVisible('#win-log')&&await page.$$eval('#win-log .run',r=>r.length)>=1,`${tag}: Evolution log opens in a window with the runs`);
 const wb=await page.$eval('#win-log',w=>{const r=w.getBoundingClientRect();return r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1;});ok(wb,`${tag}: the log window is fully on screen`);
 ok(await overflow(page)<=1,`${tag}: log window not wider than the screen`);
 await page.keyboard.press('Escape');await page.waitForTimeout(150);ok(!(await page.isVisible('#win-log')),`${tag}: Escape closes the window`);
 await page.click('#menuBtn');await page.click('#menu [data-open="how"]');ok(await page.isVisible('#win-how'),`${tag}: How it works opens in a window`);
 await page.click('#win-how [data-close]');await page.waitForTimeout(150);ok(!(await page.isVisible('#win-how')),`${tag}: ✕ closes the window`);
 await page.click('#infoBtn');ok(await page.isVisible('#info')&&/experiment/.test(await page.textContent('#info')),`${tag}: ⓘ shows the description`);
 await page.keyboard.press('Escape');
 // search: a classic's name finds our game, and picking it highlights the tile
 if(d.w<=700)await page.click('#searchBtn');
 await page.fill('#q','planet');await page.waitForTimeout(150);
 const first=await page.$eval('#results [role=option]',b=>b.dataset.id).catch(()=>null);
 ok(first==='guardian',`${tag}: searching "planet" finds Planet Guardian`,String(first));
 await page.keyboard.press('Enter');await page.waitForTimeout(500);
 const hit=await page.evaluate(()=>{const t=document.querySelector('.tile.hit');if(!t)return null;const r=t.getBoundingClientRect();return{id:t.id,on:r.top>=-1&&r.bottom<=innerHeight+1};});
 ok(hit&&hit.id==='g-guardian'&&hit.on,`${tag}: the found game is highlighted and on screen`,JSON.stringify(hit));
 ok(await overflow(page)<=1,`${tag}: search not wider than the screen`);
 for(const [t,id] of [['snake','snake'],['hop','hopper'],['muncher','maze'],['meteors','meteor'],['brick','bricks']]){const r=await page.evaluate(t=>ARCADE_HOME.find(t)[0],t);ok(r===id,`${tag}: "${t}" finds ${id||'nothing (no classic names in search)'}`,String(r));}
 // wide games (Planet Guardian) show whole, not a blown-up middle
 ok(await page.$eval('#g-guardian img.pic',i=>i.classList.contains('wide')&&getComputedStyle(i).objectFit==='contain'),`${tag}: wide game pictures are shown whole`);
 // moving previews play in the tiles on screen
 await page.waitForTimeout(800);const playing=await page.$$eval('.tile video.clip',v=>v.filter(x=>!x.paused&&x.readyState>=2).length);
 ok(playing>=1,`${tag}: game previews are playing`,`${playing} playing`);
 ok(!errs.length,`${tag}: no errors`,errs.join(' | '));await ctx.close();
 // old evolution.html links still land in the log window
 if(d.name==='laptop'){const x=await newPage(browser,d);await x.page.goto(base+'evolution.html#run-0');await x.page.waitForSelector('#win-log .run',{timeout:8000}).catch(()=>{});
  ok(await x.page.isVisible('#win-log'),'evolution.html: redirects to the log window');await x.ctx.close();}}

async function checkGame(browser,base,d,side,g){const {ctx,page,errs}=await newPage(browser,d);const tag=`${side}/${g.id} @${d.name}`;
 try{
  const r=await page.goto(base+`${side}/`+g.play,{waitUntil:'load'});ok(r&&r.ok(),`${tag}: page opens`,String(r&&r.status()));
  const ready=await page.waitForFunction(()=>window.ARCADE&&window.ARCADE.ready,null,{timeout:10000}).then(()=>true,()=>false);
  ok(ready,`${tag}: game says it is ready (window.ARCADE.ready)`);if(!ready){await ctx.close();return;}
  // the game area: the biggest canvas (or the stage) must be on screen and a decent size
  const box=await page.evaluate(()=>{const els=[...document.querySelectorAll('canvas')].map(c=>c.getBoundingClientRect()).sort((a,b)=>b.width*b.height-a.width*a.height);const r=els[0];return r?{x:r.x,y:r.y,w:r.width,h:r.height,W:innerWidth,H:innerHeight}:null;});
  ok(!!box,`${tag}: has a game area`);
  if(box){ok(box.x>=-1&&box.y>=-1&&box.x+box.w<=box.W+1&&box.y+box.h<=box.H+1,`${tag}: game fully on screen`,JSON.stringify(box));
   ok(box.w*box.h>=box.W*box.H*.15,`${tag}: game is big enough`,`${Math.round(box.w)}×${Math.round(box.h)} on ${box.W}×${box.H}`);}
  // let the attract screen draw a couple of frames first, as a person would see it before pressing
  // (the intro ignores a key already held on its first frame, so on a slow machine an early press is lost)
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))));
  // start it: a tap with a small wobble on touch screens, Space on keyboards
  const cx=box?box.x+box.w/2:d.w/2,cy=box?box.y+box.h/2:d.h/2;
  if(d.touch){await page.touchscreen.tap(cx,cy);await page.waitForTimeout(60);await page.touchscreen.tap(cx+4,cy+3);}
  else{await page.keyboard.press('Space');await page.waitForTimeout(80);await page.keyboard.press('Enter');}
  await page.waitForTimeout(300);
  // give a slow machine (4K on a CI runner) up to 2 s to act on that one press
  await page.waitForFunction(()=>window.ARCADE.state&&!window.ARCADE.state().intro,null,{timeout:2000}).catch(()=>{});
  const st0=await page.evaluate(()=>window.ARCADE.state?window.ARCADE.state():{});
  ok(!st0.intro,`${tag}: starts from a ${d.touch?'tap':'key press'}`,JSON.stringify(st0));
  // play for a bit with a mix of controls
  const keys=['ArrowLeft','ArrowRight','ArrowUp','Space','ArrowDown'];
  for(let i=0;i<10;i++){const k=keys[i%keys.length];await page.keyboard.down(k);await page.waitForTimeout(150);await page.keyboard.up(k);}
  if(d.touch){const pads=await page.$$('.pad button');for(const b of pads.slice(0,4)){const bb=await b.boundingBox();if(bb)await page.touchscreen.tap(bb.x+bb.width/2+3,bb.y+bb.height/2-2);}}
  const a=await page.screenshot({type:'jpeg',quality:70}),b2=await page.waitForTimeout(350).then(()=>page.screenshot({type:'jpeg',quality:70}));
  ok(!a.equals(b2),`${tag}: picture is moving`);
  ok(a.length>Math.min(9000,d.w*d.h/60),`${tag}: picture isn't blank`,`${a.length} bytes`);
  ok(await overflow(page)<=1,`${tag}: not wider than the screen`,`${await overflow(page)}px too wide`);
  ok(!errs.length,`${tag}: no errors`,errs.slice(0,3).join(' | '));
 }catch(e){ok(false,`${tag}: ran without crashing`,e.message.split('\n')[0]);}
 await ctx.close();}


// ---------- game controller (11 Dec 2026): play.html drives each game with a simulated pad; the carousel turns with
// the mouse wheel; opened from ApolloMaths (window.RetroHost), the page shows a way back and can hide the AI's games
const PAD_STUB=()=>{const B=n=>Array.from({length:n},()=>({pressed:false,value:0,touched:false}));
 window.__gp={id:'Rig pad (STANDARD GAMEPAD)',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:B(17),timestamp:0};
 navigator.getGamepads=()=>[window.__gp,null,null,null];};
async function padPress(page,i,hold=220){await page.evaluate(i=>{const b=__gp.buttons[i];b.pressed=true;b.value=1;},i);await page.waitForTimeout(hold);
 await page.evaluate(i=>{const b=__gp.buttons[i];b.pressed=false;b.value=0;},i);await page.waitForTimeout(140);}
const inner=(page,fn)=>page.evaluate(fn=>{try{return (new Function('w',`return (${fn})(w)`))(document.getElementById('game').contentWindow);}catch(e){return 'ERR '+e.message;}},String(fn));
async function padGame(browser,base,d,side,g){const {ctx,page,errs}=await newPage(browser,d);const tag=`controller ${side}/${g.id} @${d.name}`;
 try{await ctx.addInitScript(PAD_STUB);
  await page.goto(base+'play.html?p='+encodeURIComponent(`${side}/${g.play}`),{waitUntil:'load'});
  const ready=await page.waitForFunction(()=>window.PLAY&&PLAY.ready&&(()=>{try{return document.getElementById('game').contentWindow.ARCADE.ready}catch(e){return false}})(),null,{timeout:10000}).then(()=>true,()=>false);
  ok(ready,`${tag}: opens inside play.html`);if(!ready){await ctx.close();return;}
  await page.waitForTimeout(250);await padPress(page,0);
  await page.waitForFunction(()=>!PLAY.state().intro,null,{timeout:2500}).catch(()=>{});
  ok(!(await page.evaluate(()=>PLAY.state().intro)),`${tag}: A starts the game`,JSON.stringify(await page.evaluate(()=>PLAY.state())));
  await padPress(page,9);ok(await page.evaluate(()=>!!PLAY.state().paused),`${tag}: START pauses`);
  await padPress(page,9);ok(await page.evaluate(()=>!PLAY.state().paused),`${tag}: START carries on`);
  ok(!errs.length,`${tag}: no errors`,errs.slice(0,3).join(' | '));
 }catch(e){ok(false,`${tag}: ran without crashing`,e.message.split('\n')[0]);}
 await ctx.close();}
async function checkPad(browser,base,d,E,O){const tag=`controller @${d.name}`;
 // play.html: the stick moves (arrow key held in the game), SELECT opens the settings and pauses, a new button is saved
 {const {ctx,page,errs}=await newPage(browser,d);await ctx.addInitScript(PAD_STUB);
  const g=O.games.find(x=>x.id==='invaders')||O.games[0];
  await page.goto(base+'play.html?p='+encodeURIComponent('original/'+g.play),{waitUntil:'load'});
  await page.waitForFunction(()=>window.PLAY&&PLAY.ready,null,{timeout:10000}).catch(()=>{});await page.waitForTimeout(250);
  ok(await inner(page,w=>w.location.pathname.endsWith('/original/play.html')),`${tag}: play.html shows the game page in its frame`);
  ok(await inner(page,w=>[...w.document.querySelectorAll('a.home')].every(a=>a.target==='_parent')),`${tag}: the game's "back to the arcade" links leave the frame`);
  await padPress(page,0);
  await page.evaluate(()=>{__gp.axes=[0.9,0,0,0];});await page.waitForTimeout(200);
  ok(JSON.stringify(await page.evaluate(()=>RetroPad.sent))==='["ArrowRight"]',`${tag}: pushing the stick right holds the right arrow in the game`,JSON.stringify(await page.evaluate(()=>RetroPad.sent)));
  await page.evaluate(()=>{RetroPad.settings.invX=true;});await page.waitForTimeout(150);
  ok(JSON.stringify(await page.evaluate(()=>RetroPad.sent))==='["ArrowLeft"]',`${tag}: invert left/right turns it into the left arrow`,JSON.stringify(await page.evaluate(()=>RetroPad.sent)));
  await page.evaluate(()=>{RetroPad.settings.invX=false;__gp.axes=[0,0,0,0];});await page.waitForTimeout(150);
  ok((await page.evaluate(()=>RetroPad.sent)).length===0,`${tag}: letting go releases the key`);
  await padPress(page,8);
  ok(await page.evaluate(()=>PLAY.panel()&&PLAY.state().paused),`${tag}: SELECT opens the controller settings and pauses the game`);
  const box=await page.$eval('#panel',e=>{const r=e.getBoundingClientRect();return{l:r.left,t:r.top,r:r.right,b:r.bottom};});
  ok(box.l>=-1&&box.t>=-1&&box.r<=d.w+1&&box.b<=d.h+1,`${tag}: the settings panel is on screen`,JSON.stringify(box));
  ok(await overflow(page)<=1,`${tag}: not wider than the screen`);
  ok(await page.evaluate(()=>RetroPad.focus&&RetroPad.focus.dataset.cap==='fire'),`${tag}: the yellow box starts on the first row`);
  await padPress(page,0);ok(await page.evaluate(()=>RetroPad.capture==='fire'),`${tag}: A on a row waits for a new button`);
  await padPress(page,3);ok(JSON.stringify(await page.evaluate(()=>RetroPad.settings.map.fire))==='3',`${tag}: pressing Y saves it for Fire`);
  ok(await page.evaluate(()=>JSON.parse(localStorage.getItem('retro.pad')).map.fire===3),`${tag}: the setting is kept on this device`);
  await padPress(page,1);ok(await page.evaluate(()=>!PLAY.panel()&&!PLAY.state().paused),`${tag}: B closes the panel and the game carries on`);
  await page.evaluate(()=>{const b=__gp.buttons[3];b.pressed=true;b.value=1;});await page.waitForTimeout(200);
  ok(JSON.stringify(await page.evaluate(()=>RetroPad.sent))==='[" "]',`${tag}: the new Fire button (Y) holds Space in the game`,JSON.stringify(await page.evaluate(()=>RetroPad.sent)));
  await page.evaluate(()=>{const b=__gp.buttons[3];b.pressed=false;b.value=0;localStorage.removeItem('retro.pad');});
  ok(!errs.length,`${tag}: no errors`,errs.slice(0,3).join(' | '));await ctx.close();}
 // home page: tiles open through play.html; the wheel and the pad turn the carousel; ⋮ → Game controller
 {const {ctx,page,errs}=await newPage(browser,d);await ctx.addInitScript(PAD_STUB);
  await page.goto(base+'?view=carousel',{waitUntil:'load'});await page.waitForFunction(()=>window.ARCADE_HOME&&ARCADE_HOME.ready,null,{timeout:8000}).catch(()=>{});await page.waitForTimeout(300);
  ok(await page.$$eval('.acts a',a=>a.length>0&&a.every(x=>/play\.html\?p=(original|enhanced)%2F/.test(x.getAttribute('href')))),`${tag}: every play button opens through play.html`);
  if(!d.touch){const c=await page.$eval('#ringWrap',e=>{const r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2};});await page.mouse.move(c.x,c.y);
   const f0=await page.evaluate(()=>ARCADE_HOME.front());await page.mouse.wheel(0,120);await page.waitForTimeout(650);const f1=await page.evaluate(()=>ARCADE_HOME.front());
   ok(f1!==f0,`${tag}: the mouse wheel turns the carousel`,`${f0} → ${f1}`);
   await page.mouse.wheel(0,-120);await page.waitForTimeout(650);ok(await page.evaluate(()=>ARCADE_HOME.front())===f0,`${tag}: wheel the other way turns it back`);
   ok(await page.evaluate(()=>document.documentElement.scrollTop===0&&document.scrollingElement.scrollTop===0),`${tag}: the wheel doesn't scroll the page`);}
  const p0=await page.evaluate(()=>ARCADE_HOME.front());await padPress(page,15);await page.waitForFunction(p0=>ARCADE_HOME.front()!==p0&&RetroPad.focus&&RetroPad.focus.closest('.card.front'),p0,{timeout:3000}).catch(()=>{});
  ok(await page.evaluate(()=>ARCADE_HOME.front())!==p0,`${tag}: D-pad right turns the carousel`);
  ok(await page.evaluate(()=>!!(RetroPad.focus&&RetroPad.focus.closest('.card.front'))),`${tag}: the yellow box is on the front game's play button`);
  await padPress(page,0);await page.waitForURL(/play\.html\?p=/,{timeout:6000}).catch(()=>{});
  ok(/play\.html\?p=/.test(page.url()),`${tag}: A plays the front game`,page.url().replace(base,''));
  await page.goto(base+'?view=tiles#pad',{waitUntil:'load'});await page.waitForTimeout(500);
  ok(await page.isVisible('#win-pad')&&await page.$$eval('#padBody [data-cap]',b=>b.length)>=4,`${tag}: ⋮ → Game controller opens the settings window`);
  ok(/Connected: Rig pad/.test(await page.textContent('#padBody')),`${tag}: it names the connected controller`);
  ok(await overflow(page)<=1,`${tag}: settings window not wider than the screen`);
  ok(!errs.length,`${tag}: no errors`,errs.slice(0,3).join(' | '));await ctx.close();}
 // opened from ApolloMaths: a parent page with window.RetroHost; AI games hidden when the grown-ups say so
 for(const allowAI of [true,false]){const {ctx,page,errs}=await newPage(browser,d);const t2=`${tag} hosted (AI ${allowAI?'allowed':'hidden'})`;
  await page.route('**/__host.html',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><body style="margin:0"><script>window.RetroHost={v:1,allowAI:${allowAI},exited:0,exit(){this.exited++;}};</script><iframe id="f" src="./?view=tiles" style="border:0;width:100vw;height:100vh" allow="fullscreen; gamepad"></iframe></body>`}));
  await page.goto(base+'__host.html',{waitUntil:'load'});const fr=page.frameLocator('#f');
  await page.waitForFunction(()=>{try{return document.getElementById('f').contentWindow.ARCADE_HOME.ready}catch(e){return false}},null,{timeout:8000}).catch(()=>{});await page.waitForTimeout(300);
  const st=await page.evaluate(()=>{const w=document.getElementById('f').contentWindow,doc=w.document;if(!w.ARCADE_HOME)return{url:w.location.href};return{hosted:w.ARCADE_HOME.hosted,back:!doc.getElementById('hostBack').hidden,ext:doc.querySelectorAll('#menu a[href^="http"],#info a[href^="http"]').length,ai:doc.querySelectorAll('.acts a.ai').length,tiles:doc.querySelectorAll('.tile').length,log:doc.querySelectorAll('#menu [data-open="log"]').length};});
  ok(st.hosted&&st.back&&st.ext===0,`${t2}: shows ◀ Back and no links off the site`,JSON.stringify(st)+' '+errs.join(' | '));if(!st.hosted){await ctx.close();continue;}
  ok(allowAI?st.ai>0&&st.log===1:st.ai===0&&st.log===0&&st.tiles===O.games.length,`${t2}: AI versions ${allowAI?'shown':'and the log hidden; one tile per original game'}`,JSON.stringify(st));
  await fr.locator('#hostBack').click();ok(await page.evaluate(()=>RetroHost.exited===1),`${t2}: ◀ Back asks ApolloMaths to close the arcade`);
  if(!allowAI){await page.evaluate(()=>{document.getElementById('f').src='play.html?p='+encodeURIComponent('enhanced/play.html?game=maze');});await page.waitForTimeout(1500);
   ok(await page.evaluate(()=>{const p=document.getElementById('f').contentWindow.location.pathname;return !/play\.html$/.test(p);}),`${t2}: an AI game can't be opened by its address`);}
  ok(!errs.length,`${t2}: no errors`,errs.slice(0,3).join(' | '));await ctx.close();}}

(async()=>{const t0=Date.now();let server=null,base=URL0;
 if(!base){server=await serve(0);base=`http://127.0.0.1:${server.address().port}/`;}if(!base.endsWith('/'))base+='/';
 const read=p=>URL0?fetch(base+p).then(r=>r.json()):Promise.resolve(JSON.parse(fs.readFileSync(path.join(ROOT,p),'utf8')));
 const O=await read('original/games.json'),E=await read('enhanced/games.json');
 // the game lists themselves
 for(const [nm,L] of [['original',O],['enhanced',E]]){ok(Array.isArray(L.games)&&L.games.length>0,`${nm}/games.json lists games`);
  const ids=L.games.map(g=>g.id);ok(new Set(ids).size===ids.length,`${nm}/games.json: ids are unique`);
  for(const g of L.games){ok(/^[a-z0-9-]+$/.test(g.id)&&g.name&&g.icon&&g.desc&&g.play,`${nm}/games.json: ${g.id} has id, name, icon, desc and play`);
   if(!URL0){const f=path.join(ROOT,nm,String(g.play).split('?')[0]);ok(fs.existsSync(f),`${nm}/${g.id}: play page exists`,g.play);}}}
 const log=await read('data/changes.json');ok(Array.isArray(log.runs)&&log.runs.some(r=>r.run===0),'data/changes.json has the starting line (run 0)');
 const browser=await chromium.launch();
 for(const d of DEVICES){console.log(`• ${d.name} (${d.w}×${d.h}${d.touch?', touch':''})`);
  await checkHome(browser,base,d,E,O);
  if(['laptop','phone'].includes(d.name))await checkPad(browser,base,d,E,O);
  if(d.name==='laptop')for(const [side,L] of [['original',O],['enhanced',E]]){if(SIDE!=='both'&&SIDE!==side)continue;for(const g of L.games.filter(g=>!ONLY||ONLY.includes(g.id)))await padGame(browser,base,d,side,g);}
  if(d.games==='none')continue;
  for(const [side,L] of [['original',O],['enhanced',E]]){if(SIDE!=='both'&&SIDE!==side)continue;
   let list=L.games.filter(g=>!ONLY||ONLY.includes(g.id));
   if(d.games==='some'&&!ONLY)list=side==='enhanced'?list:list.filter((g,i)=>i%4===DEVICES.indexOf(d)%4);
   for(const g of list)await checkGame(browser,base,d,side,g);}}
 await browser.close();if(server)server.close();
 console.log(`\n${fail?'❌':'✅'} ${pass} passed, ${fail} failed (${Math.round((Date.now()-t0)/1000)}s)`);
 if(fail){console.log('\nFailures:\n'+fails.map(f=>' - '+f).join('\n'));}
 const out=path.join(__dirname,'out');fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'last-run.txt'),`${pass} passed, ${fail} failed\n${fails.join('\n')}\n`);
 process.exit(fail?1:0);})();
