'use strict';
// play.html?p=<side>/<page> — e.g. play.html?p=original/play.html%3Fgame%3Dmaze — holds one game in a frame and
// drives it with a game controller (assets/pad.js). SELECT (or the 🎮 button) opens the controller settings and
// pauses the game. When the arcade is opened from ApolloMaths, the parent page provides window.RetroHost
// ({allowAI, exit()}); with allowAI false only the original games open.
(()=>{
 const $=id=>document.getElementById(id),qs=new URLSearchParams(location.search);
 const host=(()=>{try{return window.parent!==window&&window.parent.RetroHost||null;}catch(e){return null;}})();
 const HOME=new URL('./',location.href).href;
 const p=qs.get('p')||'';
 const okPath=/^(original|enhanced|archive\/run-\d+)\/[\w-]+\.html(\?[\w=&%.-]*)?$/.test(p);
 const aiOK=!host||host.allowAI!==false;
 if(!okPath||(!aiOK&&!p.startsWith('original/'))){location.replace(HOME);return;}
 const fr=$('game'),st={open:false,paused:false};
 const gs=()=>{try{const w=fr.contentWindow;return w.ARCADE&&w.ARCADE.state?w.ARCADE.state():{};}catch(e){return{};}};
 window.PLAY={ready:false,path:p,panel:()=>st.open,state:gs,hosted:!!host};
 fr.addEventListener('load',()=>{let w,doc;try{w=fr.contentWindow;doc=fr.contentDocument;}catch(e){return;}
  // a link inside the game that leaves it (◀ Arcade, Other games) leaves this frame page too
  if(!/\/(original|enhanced|archive\/[^/]+)\/[^/]*$/.test(w.location.pathname)){location.replace(w.location.href);return;}
  const fix=()=>doc.querySelectorAll('a.home').forEach(a=>{a.href=HOME;a.target='_parent';});fix();setTimeout(fix,300);
  if(doc.title)document.title=doc.title;
  try{fr.focus();w.focus();}catch(e){}
  window.PLAY.ready=true;});
 fr.src=p;

 // ---------- the 🎮 panel ----------
 const pn=RetroPad.panel($('panelBody'),'<button type="button" class="go" data-carry>▶ Carry on</button><a href="'+HOME+'" data-home>◀ Back to the arcade</a>');
 function openPanel(on,byPad){if(on===st.open)return;st.open=on;$('panel').hidden=!on;$('scrim').hidden=!on;const s=gs();
  if(on){RetroPad.release();st.paused=false;if(!s.paused&&!s.over&&!s.intro){RetroPad.tap(fr.contentWindow,'p');st.paused=true;}pn.draw();
   if(byPad){const b=$('panelBody').querySelector('[data-cap]');if(b)RetroPad.setFocus(b);}}
  else{RetroPad.cancelCapture();RetroPad.setFocus(null);if(st.paused&&gs().paused)RetroPad.tap(fr.contentWindow,'p');st.paused=false;RetroPad.holdBack();try{fr.focus();fr.contentWindow.focus();}catch(e){}}}
 $('padBtn').onclick=()=>openPanel(true,false);
 $('scrim').onclick=()=>openPanel(false);
 $('panel').addEventListener('click',e=>{if(e.target.closest('[data-carry]'))openPanel(false);});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&st.open){e.preventDefault();openPanel(false);}});
 window.PLAY.openPanel=openPanel;

 function loop(){RetroPad.read();$('padBtn').hidden=!RetroPad.pad||st.open;
  if(st.open){pn.tick();
   RetroPad.nav({scope:()=>$('panel'),onBack:()=>{if(RetroPad.capture){RetroPad.cancelCapture();pn.draw();}else openPanel(false);return true;}});
   if(st.open&&!RetroPad.capture&&RetroPad.actEdge('menu'))openPanel(false);}
  else if(window.PLAY.ready){if(RetroPad.actEdge('menu'))openPanel(true,true);else RetroPad.drive(fr.contentWindow);}
  requestAnimationFrame(loop);}
 requestAnimationFrame(loop);
})();
