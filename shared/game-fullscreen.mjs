// Request in the click handler itself: browsers require a user gesture.
// Canvas bounds remain the drawing bounds even when the screen letterboxes.
export function gameFullscreen({root,button,className,stage,surface,ratio,status}){
 const current=()=>document.fullscreenElement||document.webkitFullscreenElement;
 const fit=()=>{
  if(!root.classList.contains('screen-mode')){surface.style.width='';surface.style.height='';return;}
  const box=stage.getBoundingClientRect(),style=getComputedStyle(surface),bx=parseFloat(style.borderLeftWidth)+parseFloat(style.borderRightWidth),by=parseFloat(style.borderTopWidth)+parseFloat(style.borderBottomWidth);
  const width=Math.max(1,Math.min(box.width-bx,(box.height-by)*ratio));
  surface.style.width=(width+bx)+'px';surface.style.height=(width/ratio+by)+'px';
 };
 const setMode=active=>{
  root.classList.toggle(className,active);root.classList.toggle('screen-mode',active);
  button.textContent=active?'⛶ Avslutt fullskjerm':'⛶ Fullskjerm';button.setAttribute('aria-pressed',String(active));
  requestAnimationFrame(fit);
 };
 const exit=()=>document.exitFullscreen?.()||document.webkitExitFullscreen?.();
 button.addEventListener('click',async()=>{
  if(root.classList.contains('screen-mode')){if(current())await exit();setMode(false);return;}
  setMode(true);
  try{
   if(root.requestFullscreen&&document.fullscreenEnabled)await root.requestFullscreen({navigationUI:'hide'});
   else if(root.webkitRequestFullscreen)root.webkitRequestFullscreen();
   else {button.textContent='⛶ Avslutt stor visning';status('Stor visning er åpnet. Denne nettleseren kan ikke skjule adresselinjen fra spillet.');}
  }catch{button.textContent='⛶ Avslutt stor visning';status('Stor visning er åpnet. Nettleseren tillot ikke fullskjerm denne gangen.');}
 });
 let wasNative=false;
 const changed=()=>{const active=current()===root;if(active){wasNative=true;setMode(true);}else if(wasNative){wasNative=false;setMode(false);}};
 document.addEventListener('fullscreenchange',changed);document.addEventListener('webkitfullscreenchange',changed);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(current()===root)Promise.resolve(exit()).catch(()=>{});else if(!current())setMode(false);}});
 new ResizeObserver(fit).observe(stage);window.addEventListener('resize',fit);
 button.textContent='⛶ Fullskjerm';button.setAttribute('aria-pressed','false');
}
