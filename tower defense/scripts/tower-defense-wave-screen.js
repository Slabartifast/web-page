(function(global){
  'use strict';
  function createScreen({width:W,height:H,getState,getEntries,drawEnemyIcon,ctx,iconSize=()=>({w:34,h:34}),getResultLayout}){
    function summary(){const w=Math.min(760,W-44),h=410;return {x:(W-w)/2,y:(H-h)/2,w,h};}
    function reportRect(phase){
      if(phase==='summary'){const panel=summary();return {x:panel.x+panel.w-118,y:panel.y+14,w:104,h:30};}
      const panel=getResultLayout();return {x:panel.x+panel.w-132,y:panel.y+panel.h-114,w:112,h:30};
    }
    function layout(){
      const s=getState(),entries=getEntries(s.briefingWave??s.nextWave)||[],w=Math.min(940,W-32),rows=Math.max(1,Math.ceil(entries.length/4)),cols=Math.max(1,Math.ceil(entries.length/rows));
      const gap=10,pad=16,header=62,footer=48,maxH=H-84;
      const cardH=Math.min(122,(maxH-header-footer-pad*2-gap*(rows-1))/rows),h=header+footer+pad*2+cardH*rows+gap*(rows-1),x=(W-w)/2,y=Math.max(76,(H-h)/2),cardW=(w-pad*2-gap*(cols-1))/cols;
      const cards=entries.map((entry,i)=>({entry,x:x+pad+(i%cols)*(cardW+gap),y:y+header+pad+Math.floor(i/cols)*(cardH+gap),w:cardW,h:cardH}));
      return {x,y,w,h,cards,back:{x:W/2-130,y:y+h-footer+8,w:116,h:32},begin:{x:W/2+8,y:y+h-footer+8,w:126,h:32}};
    }
    function draw(){
      const s=getState();if(s.phase!=='briefing')return;const l=layout();ctx.save();ctx.textBaseline='alphabetic';
      ctx.fillStyle='rgba(4,8,5,.88)';ctx.fillRect(0,72,W,H-72);ctx.fillStyle='#111b0e';ctx.fillRect(l.x,l.y,l.w,l.h);ctx.strokeStyle='#6c7242';ctx.strokeRect(l.x+.5,l.y+.5,l.w-1,l.h-1);
      ctx.textAlign='center';ctx.fillStyle='#edf2dd';ctx.font='900 26px Inter, sans-serif';ctx.fillText('Wave '+((s.briefingWave??s.nextWave)+1),W/2,l.y+30);ctx.font='12px Inter, sans-serif';ctx.fillStyle='#b8c3a3';ctx.fillText('Space or click to begin. Back returns to preparations.',W/2,l.y+50);
      for(const c of l.cards){
        const e=c.entry;ctx.fillStyle='#182313';ctx.fillRect(c.x,c.y,c.w,c.h);ctx.strokeStyle=e.boss?'#caa95f':'#3c4b30';ctx.strokeRect(c.x+.5,c.y+.5,c.w-1,c.h-1);
        const size=iconSize(e.typeKey),scale=36/Math.max(size.w,size.h);
        ctx.save();ctx.beginPath();ctx.rect(c.x+8,c.y+8,36,36);ctx.clip();drawEnemyIcon(e.typeKey,c.x+26,c.y+26,scale);ctx.restore();
        ctx.textAlign='left';ctx.fillStyle='#edf2dd';ctx.font='800 16px Inter, sans-serif';ctx.fillText(e.label+(e.boss?' · Boss':''),c.x+62,c.y+18,c.w-70);
        ctx.font='12px Inter, sans-serif';ctx.fillStyle='#b8c3a3';ctx.fillText('Count: '+e.count,c.x+62,c.y+35);ctx.fillText('HP: '+e.hp,c.x+62,c.y+49);ctx.fillText('Attack: '+e.damage,c.x+62,c.y+63);
      }
      for(const [rect,label,fill]of [[l.back,'Back','#24331b'],[l.begin,'Begin wave','#89b86c']]){ctx.fillStyle=fill;ctx.fillRect(rect.x,rect.y,rect.w,rect.h);ctx.fillStyle=label==='Back'?'#edf2dd':'#10200c';ctx.font='800 12px Inter, sans-serif';ctx.textAlign='center';ctx.fillText(label,rect.x+rect.w/2,rect.y+21);}
      ctx.restore();
    }
    return {draw,layout,summary,reportRect};
  }
  global.TowerDefenseWaveScreen={createScreen};
})(typeof window!=='undefined'?window:globalThis);
