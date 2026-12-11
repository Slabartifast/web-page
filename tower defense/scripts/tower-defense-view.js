(function attachView(global) {
  function createViewControls({canvas,getState,width,height,worldWidth,worldHeight,syncPointer,onChange,storage,listen,openRunLog,getReportRect}) {
    const STORAGE_KEY = global.TowerDefenseStorage.KEYS.zoom;
    let zoom=1;
    const saved=Number(storage.readRaw(STORAGE_KEY));if(saved>=0.5&&saved<=1.6)zoom=saved;
    const host=canvas.parentElement,toolbar=document.createElement('div');
    toolbar.id='td-zoom-controls';toolbar.setAttribute('role','group');toolbar.setAttribute('aria-label','Map zoom');
    toolbar.style.cssText='position:absolute;z-index:20;display:none;align-items:center;gap:6px;justify-content:center;box-sizing:border-box;padding:3px 5px;background:#10180e;border:1px solid #64724b;border-radius:8px;min-height:32px;pointer-events:auto;';
    const label=document.createElement('span');label.textContent='Map zoom';label.style.cssText='font:12px system-ui;color:#dce8bf;margin-right:8px;white-space:nowrap;';toolbar.appendChild(label);
    const makeButton=(label,text,title,action)=>{
      const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',label);b.title=title;b.textContent=text;
      b.style.cssText='min-height:26px;min-width:26px;padding:2px 6px;border:1px solid #64724b;border-radius:5px;background:#26331e;color:#edf2dd;font:bold 13px system-ui;cursor:pointer;';
      listen(b,'click',event=>{event.preventDefault();event.stopPropagation();action();});toolbar.appendChild(b);return b;
    };
    const minus=makeButton('Zoom out','−','Show more of the map (−)',()=>setZoom(zoom-0.1));
    const reset=makeButton('Reset map zoom','100%','Reset to 100% (0)',()=>setZoom(1));
    const plus=makeButton('Zoom in','+','Show less of the map (+)',()=>setZoom(zoom+0.1));
    const logButton=openRunLog?makeButton('Open run log','Run log','Statistics and copyable combat log',openRunLog):null;
    toolbar.style.flexWrap='wrap';
    host.appendChild(toolbar);
    function active(){const s=getState();return s&&['build','wave'].includes(s.phase)&&!s.townOpen&&!s.v33ResearchOpen&&!s.v33IdlePrompt;}
    function setZoom(value){
      const next=Math.round(Math.max(0.5,Math.min(1.6,value))*10)/10,s=getState();
      if(next===zoom)return;
      const focusX=s.camera.x+width/(2*zoom),focusY=s.camera.y+height/(2*zoom);
      zoom=next;
      s.camera.x=Math.max(0,Math.min(worldWidth-width/zoom,focusX-width/(2*zoom)));
      s.camera.y=Math.max(0,Math.min(worldHeight-height/zoom,focusY-height/(2*zoom)));
      storage.writeRaw(STORAGE_KEY,String(zoom));
      syncPointer();onChange();refresh();
    }
    function refresh(){
      const s=getState(),ended=['summary','defeat','victory'].includes(s.phase),visible=(active()&&s.v88?.menuOpen)||ended;
      toolbar.style.display=visible?'flex':'none';
      for(const item of [minus,reset,plus])item.style.display=ended?'none':'';
      if(ended)label.style.display='none';
      reset.textContent=Math.round(zoom*100)+'%';minus.disabled=zoom<=0.5;plus.disabled=zoom>=1.6;
      if(!visible)return;
      const r=canvas.getBoundingClientRect(),p=host.getBoundingClientRect();
      if(ended){
        const box=getReportRect(s.phase);
        toolbar.style.left=(r.left-p.left+box.x/width*r.width)+'px';
        toolbar.style.top=(r.top-p.top+box.y/height*r.height)+'px';
        toolbar.style.width=(box.w/width*r.width)+'px';
        toolbar.style.minHeight='30px';
        return;
      }
      toolbar.style.minHeight='32px';
      const panelWidth=Math.max(128,312/width*r.width);
      toolbar.style.left=Math.min(r.left-p.left+(width-348)/width*r.width,r.right-p.left-panelWidth-6)+'px';
      toolbar.style.top=(r.top-p.top+424/height*r.height)+'px';
      toolbar.style.width=panelWidth+'px';label.style.display=!ended&&panelWidth>=270?'':'none';
    }
    listen(window,'keydown',event=>{
      if(!active()||event.ctrlKey||event.metaKey||event.altKey||/INPUT|TEXTAREA|SELECT/.test(event.target?.tagName)||event.target?.isContentEditable)return;
      if(['+','=','Add'].includes(event.key))setZoom(zoom+0.1);
      else if(['-','_','Subtract'].includes(event.key))setZoom(zoom-0.1);
      else if(event.key==='0')setZoom(1);else return;
      event.preventDefault();
    });
    return {getZoom:()=>zoom,setZoom,refresh};
  }
  global.TowerDefenseView={createViewControls};
})(typeof window!=='undefined'?window:globalThis);
