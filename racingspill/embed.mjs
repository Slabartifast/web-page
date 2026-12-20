const section=document.getElementById('racingspill'),frame=document.getElementById('racing-frame');
if(section&&frame){
  const notify=()=>frame.contentWindow?.postMessage({type:'racing-active',active:section.classList.contains('active')},location.origin);
  new MutationObserver(notify).observe(section,{attributes:true,attributeFilter:['class']});
  frame.addEventListener('load',notify);
  window.addEventListener('message',e=>{
    if(e.origin===location.origin&&e.source===frame.contentWindow&&e.data?.type==='racing-height'&&Number.isFinite(e.data.height)&&e.data.height>200&&e.data.height<10000)frame.style.height=Math.ceil(e.data.height)+'px';
  });
}
