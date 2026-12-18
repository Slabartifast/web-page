(function(){
 const App=window.FjordFritert;
 let cachedKey="",cachedHtml="";
 App.renderWorldMap=function(s){
   const key=Object.keys(s.exploredCells||{}).sort().join("|")+":"+Math.round(s.player.x)+":"+Math.round(s.player.y)+":"+Object.keys(s.legacy?.landmarks||{}).sort().join("|");
   if(key===cachedKey)return cachedHtml;
   const revealed=Object.keys(s.exploredCells||{}).map(key=>{const [x,y]=key.split(",").map(Number);return '<rect x="'+x*160+'" y="'+y*160+'" width="161" height="161" fill="white"/>';}).join("");
   const waters=App.WORLD.waterBodies.map(b=>b.type==="rect"
     ? '<rect x="'+b.x+'" y="'+b.y+'" width="'+b.w+'" height="'+b.h+'"/>'
     : b.type==="polygon"?'<polygon points="'+b.points.map(p=>p.join(",")).join(" ")+'"/>': '<ellipse cx="'+b.x+'" cy="'+b.y+'" rx="'+b.rx+'" ry="'+b.ry+'"/>').join("");
   const roads=App.WORLD_PATHS.map(points=>'<polyline points="'+points.map(p=>p.join(",")).join(" ")+'"/>').join("");
   const buildings=App.BUILDINGS.map(b=>'<g><rect x="'+(b.x-65)+'" y="'+(b.y-75)+'" width="130" height="140" fill="'+(b.decorative?"#b6a17d":b.id==="restaurant"?"#a85138":"#3e706b")+'"/>'+
     (!b.decorative?'<text x="'+b.x+'" y="'+(b.y+170)+'">'+b.name+'</text>':"")+'</g>').join("");
   const labels=[[1400,500,"Fjellvann"],[1050,2410,"Skogstjern"],[1780,1680,"Elva"],[3700,3700,"Fjorden"]];
   const landmarks=(App.LEGACY_LANDMARKS||[]).map(p=>'<g><circle cx="'+p.x+'" cy="'+p.y+'" r="48" fill="#ede0ad" stroke="#796340" stroke-width="10"/><text x="'+p.x+'" y="'+(p.y+30)+'">'+(s.legacy?.landmarks[p.id]?'◆':'?')+'</text>'+(s.legacy?.landmarks[p.id]?'<text x="'+p.x+'" y="'+(p.y+145)+'">'+p.name+'</text>':'')+'</g>').join('');
   cachedKey=key;
   cachedHtml='<p class="map-caption">Lyse områder er utforsket. Gå videre for å tegne inn resten.</p>'+
     '<svg class="world-map" viewBox="-130 -150 5060 4700" role="img" aria-label="Utforskningskart over Fjordbygda">'+
     '<defs><mask id="exploredMask"><rect width="4800" height="4400" fill="black"/>'+revealed+'</mask></defs>'+
     '<rect x="-100" y="-100" width="5000" height="4600" rx="70" fill="#ddc797" stroke="#826b48" stroke-width="25"/>'+
     '<rect width="4800" height="4400" fill="#3e4e47"/><g mask="url(#exploredMask)">'+
     '<rect width="4800" height="4400" fill="#bdc79a"/><g fill="#83b1bc">'+waters+'</g>'+
     '<path fill="none" stroke="#527b88" stroke-width="12" d="'+App.WATER_EDGES.map(e=>'M'+e.ax+','+e.ay+'L'+e.bx+','+e.by).join(' ')+'"/>'+
     '<g fill="none" stroke="#e1cb9a" stroke-width="48" stroke-linejoin="round">'+roads+'</g>'+
     '<g fill="#493f2d" font-family="Georgia,serif" font-size="92" text-anchor="middle">'+buildings+
     labels.map(([x,y,t])=>'<text x="'+x+'" y="'+y+'">'+t+'</text>').join("")+landmarks+'</g></g>'+
     '<circle cx="'+s.player.x+'" cy="'+s.player.y+'" r="48" fill="#bd4936" stroke="#fff6d8" stroke-width="17"/>'+
     '<text x="4500" y="200" font-family="Georgia,serif" font-size="120" fill="#eee0bc">N ↑</text></svg>'+
     '<p class="map-legend">● Du · rødt hus: restauranten · blågrønt hus: butikk · mørkt: ukjent</p>';
   return cachedHtml;
 };
})();
