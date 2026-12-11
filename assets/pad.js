'use strict';
// Retro Arcade — game controller bridge (11 Dec 2026). Lives outside original/ and enhanced/ on purpose: the games
// are never changed for it. Games are played inside play.html (a thin frame); this file turns the controller into
// the keys every game already understands, sent as key presses into the game's frame:
//   D-pad / stick → arrow keys · Fire → Space · Second button → B · Pause → P · (game over) Fire → Enter.
// On ordinary pages (the home page, the settings panel) the D-pad moves a yellow highlight, A clicks, B is Escape.
// Settings (per device, in localStorage 'retro.pad'): which button does what, invert up/down and left/right,
// and which stick moves.
const RetroPad=(()=>{
 const KEY='retro.pad';
 const BTN=['A','B','X','Y','LB','RB','LT','RT','SELECT','START','L3','R3','D-PAD ↑','D-PAD ↓','D-PAD ←','D-PAD →','HOME'];
 const bName=i=>i==null||i<0?'—':(BTN[i]||'BUTTON '+i);
 // [id, label, default button]
 const ACT=[['fire','Fire / start',0],['b','Second button (bomb, hyperspace, brake…)',1],['fire2','Fire (spare button)',2],['pause','Pause',9],['menu','Controller menu (in a game)',8]];
 const defaults=()=>({map:Object.fromEntries(ACT.map(a=>[a[0],a[2]])),invY:false,invX:false,stick:'both'});
 function load(){let s=null;try{s=JSON.parse(localStorage.getItem(KEY)||'null');}catch(e){}const d=defaults();s=Object.assign(d,s||{});s.map=Object.assign(defaults().map,s.map||{});if(!['left','right','both'].includes(s.stick))s.stick='both';return s;}
 let S=load();
 const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}};
 // ---------- reading the controller (one pad: the first connected) ----------
 let pad=null,prev=[],now=[],capture=null,onCapture=null,lastUse=0;
 function read(){pad=null;try{const L=navigator.getGamepads?navigator.getGamepads():[];pad=[...L].find(p=>p&&p.connected)||null;}catch(e){}
  prev=now;now=pad?pad.buttons.map(b=>!!(b&&(b.pressed||b.value>.5))):[];
  if(pad&&(now.some(Boolean)||(pad.axes||[]).some(v=>Math.abs(v)>.5)))lastUse=performance.now();
  if(capture&&pad){const i=now.findIndex((v,j)=>v&&!prev[j]);if(i>=0){for(const k in S.map)if(S.map[k]===i)S.map[k]=-1;S.map[capture]=i;capture=null;save();now=now.map(()=>true);if(onCapture)onCapture();}}
  return pad;}
 const down=i=>i!=null&&i>=0&&!!now[i],edge=i=>down(i)&&!prev[i];
 const act=id=>down(S.map[id]),actEdge=id=>edge(S.map[id]);
 // directions from the D-pad and the chosen stick(s), with invert applied to the sticks
 function dirs(){const o={l:down(14),r:down(15),u:down(12),d:down(13)};if(!pad)return o;const a=pad.axes||[],sx=S.invX?-1:1,sy=S.invY?-1:1;
  const st=[];if(S.stick!=='right')st.push([a[0]||0,a[1]||0]);if(S.stick!=='left')st.push([a[2]||0,a[3]||0]);
  for(const [x0,y0] of st){const x=x0*sx,y=y0*sy;if(x<-.5)o.l=true;if(x>.5)o.r=true;if(y<-.5)o.u=true;if(y>.5)o.d=true;}return o;}

 // ---------- driving a game in a frame: hold the matching keys down while the buttons are held ----------
 const KEYS={l:'ArrowLeft',r:'ArrowRight',u:'ArrowUp',d:'ArrowDown',f:' ',b:'b'};
 let sent={},target=null,block={};
 function key(win,type,k){try{const doc=win.document,el=doc.activeElement&&doc.activeElement!==doc.documentElement?doc.activeElement:doc.body||doc.documentElement;
  el.dispatchEvent(new win.KeyboardEvent(type,{key:k,code:k===' '?'Space':k.length===1?'Key'+k.toUpperCase():k,bubbles:true,cancelable:true}));}catch(e){}}
 function tap(win,k){key(win,'keydown',k);key(win,'keyup',k);}
 function release(){if(target)for(const k in sent)key(target,'keyup',k);sent={};}
 // a button still held when control passes to the game (closing a menu with A) waits to be let go
 function holdBack(){block={};now.forEach((v,i)=>{if(v)block[i]=true;});}
 function drive(win){if(win!==target){release();target=win;}if(!win||!pad){release();return;}
  for(const i in block)if(!now[i])delete block[i];
  const ok=i=>down(i)&&!block[i];let st={};try{st=win.ARCADE&&win.ARCADE.state?win.ARCADE.state():{};}catch(e){}
  if(st.over){release();if((edge(S.map.fire)&&!block[S.map.fire])||(edge(S.map.fire2)&&!block[S.map.fire2]))tap(win,'Enter');return;}
  if(edge(S.map.pause)&&!block[S.map.pause])tap(win,'p');
  const d=dirs(),want={l:d.l,r:d.r,u:d.u,d:d.d,f:ok(S.map.fire)||ok(S.map.fire2),b:ok(S.map.b)};
  for(const k in KEYS){const kk=KEYS[k];if(want[k]&&!sent[kk]){sent[kk]=1;key(win,'keydown',kk);}else if(!want[k]&&sent[kk]){delete sent[kk];key(win,'keyup',kk);}}}

 // ---------- pages: a yellow highlight moved with the D-pad / stick, A clicks, B is Escape ----------
 let focus=null,repDir='',repT=0;
 const style=document.createElement('style');style.textContent='.padfocus{outline:3px solid #ffe45e!important;outline-offset:3px!important;box-shadow:0 0 0 3px rgba(7,8,26,.85),0 0 18px #ffe45e!important;}';
 (document.head||document.documentElement).appendChild(style);
 function visible(el){if(!el.isConnected||el.closest('[hidden],[aria-hidden="true"],[inert]'))return false;const r=el.getBoundingClientRect();if(r.width<4||r.height<4)return false;
  if(r.right<0||r.bottom<0||r.left>innerWidth||r.top>innerHeight)return false;const cs=getComputedStyle(el);return cs.visibility!=='hidden'&&+cs.opacity>.3;}
 function candidates(scope){return [...(scope||document).querySelectorAll('a[href],button:not([disabled]),input:not([type=hidden]),select,[tabindex]:not([tabindex="-1"])')].filter(el=>el.tabIndex>=0&&visible(el));}
 function setFocus(el){if(focus&&focus!==el)focus.classList.remove('padfocus');focus=el;if(!el)return;el.classList.add('padfocus');try{el.focus({preventScroll:false});}catch(e){}if(el.scrollIntoView)el.scrollIntoView({block:'nearest',inline:'nearest'});}
 const ctr=el=>{const r=el.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2};};
 function move(dir,scope){const L=candidates(scope);if(!L.length){setFocus(null);return false;}
  if(!focus||!L.includes(focus)){const start=L.find(el=>el===document.activeElement)||L.slice().sort((a,b)=>{const p=ctr(a),q=ctr(b);return(p.y-q.y)||(p.x-q.x);})[0];setFocus(start);return true;}
  const c0=ctr(focus),[dx,dy]={l:[-1,0],r:[1,0],u:[0,-1],d:[0,1]}[dir];let best=null,bs=1e9;
  for(const el of L){if(el===focus)continue;const c=ctr(el),vx=c.x-c0.x,vy=c.y-c0.y,along=vx*dx+vy*dy;if(along<4)continue;const s=along+(Math.abs(vx*dy)+Math.abs(vy*dx))*2.2;if(s<bs){bs=s;best=el;}}
  if(best){setFocus(best);return true;}return false;}
 // opts: {scope:()=>element, onDir(dir,focus)→true if handled, onBack()→true if handled, onShoulder(±1)}
 function nav(opts={}){if(!pad)return;const scope=opts.scope?opts.scope():null;
  if(focus&&(!focus.isConnected||!visible(focus)||(scope&&!scope.contains(focus))))setFocus(null);
  const d=dirs(),dir=d.u?'u':d.d?'d':d.l?'l':d.r?'r':'';
  let go=false;if(dir){if(dir!==repDir){repDir=dir;repT=performance.now()+380;go=true;}else if(performance.now()>repT){repT=performance.now()+130;go=true;}}else repDir='';
  if(go&&!(opts.onDir&&opts.onDir(dir,focus)))move(dir,scope);
  if(edge(0)||edge(S.map.fire)){if(focus&&(!scope||scope.contains(focus)))focus.click();else move('d',scope);}
  if(edge(1)){if(!(opts.onBack&&opts.onBack()))document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));}
  if(opts.onShoulder){if(edge(4))opts.onShoulder(-1);if(edge(5))opts.onShoulder(1);}}

 // ---------- the settings panel (used on the home page and inside a game) ----------
 function panel(box,extra){const draw=()=>{
   // redrawing keeps the yellow box on the same control
   const f=focus&&box.contains(focus)?focus:null,fk=f?(['cap','tog','stick'].map(k=>f.dataset[k]?`[data-${k}="${f.dataset[k]}"]`:'').find(Boolean)||['data-reset','data-carry','data-home'].filter(k=>f.hasAttribute(k)).map(k=>`[${k}]`)[0]):null;
   paint();if(fk){const el=box.querySelector(fk);if(el)setFocus(el);}};
  const paint=()=>{const nm=pad?String(pad.id).replace(/\s*\([^)]*Vendor[^)]*\)\s*/i,' ').trim():'';
   box.innerHTML=`<p class="padst ${nm?'on':''}">${nm?'✅ Connected: '+esc(nm):'🎮 No controller seen yet. Plug one in and press any button on it.'}</p>
    <div class="padrows">${ACT.map(([id,l])=>`<div class="padrow"><span>${esc(l)}</span><button type="button" data-cap="${id}" class="${capture===id?'cap':''}">${capture===id?'press a button…':bName(S.map[id])}</button></div>`).join('')}</div>
    <div class="padopts"><button type="button" data-tog="invY" aria-pressed="${S.invY}">Invert up / down: <b>${S.invY?'ON':'OFF'}</b></button><button type="button" data-tog="invX" aria-pressed="${S.invX}">Invert left / right: <b>${S.invX?'ON':'OFF'}</b></button>
    <div class="padstick" role="group" aria-label="Which stick moves">Stick: ${['left','right','both'].map(k=>`<button type="button" data-stick="${k}" aria-pressed="${S.stick===k}">${k==='both'?'Both':k==='left'?'Left':'Right'}</button>`).join('')}</div></div>
    <p class="padhelp">Choose a row, then press the button you want for it. The D-pad always moves; the sticks follow the setting above. On menus: D-pad moves the yellow box, A chooses, B goes back.</p>
    <div class="padacts"><button type="button" data-reset>Reset controller</button>${extra||''}</div>`;};
  box.addEventListener('click',e=>{const c=e.target.closest('[data-cap]'),t=e.target.closest('[data-tog]'),s=e.target.closest('[data-stick]');
   if(c){capture=capture===c.dataset.cap?null:c.dataset.cap;onCapture=()=>{draw();const b=box.querySelector(`[data-cap="${c.dataset.cap}"]`);if(b)setFocus(b);};draw();const b=box.querySelector(`[data-cap="${c.dataset.cap}"]`);if(b&&focus)setFocus(b);}
   else if(t){S[t.dataset.tog]=!S[t.dataset.tog];save();draw();const b=box.querySelector(`[data-tog="${t.dataset.tog}"]`);if(b&&focus)setFocus(b);}
   else if(s){S.stick=s.dataset.stick;save();draw();const b=box.querySelector(`[data-stick="${s.dataset.stick}"]`);if(b&&focus)setFocus(b);}
   else if(e.target.closest('[data-reset]')){S=defaults();capture=null;save();draw();}});
  let seen=null;const tick=()=>{const has=!!pad;if(has!==seen&&!capture){seen=has;draw();}};
  draw();return{draw,tick};}
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 return{read,drive,release,holdBack,nav,panel,tap,act,actEdge,edge,down,dirs,setFocus,bName,ACT,defaults,
  get pad(){return pad;},get settings(){return S;},get focus(){return focus;},get capture(){return capture;},get lastUse(){return lastUse;},get sent(){return Object.keys(sent);},
  cancelCapture(){capture=null;},reload(){S=load();}};
})();
