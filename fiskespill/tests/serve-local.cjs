const http=require("http"),fs=require("fs"),path=require("path");
const root=path.resolve(__dirname,"..");
const scripts=["gameState","spriteData","fishData","fishArt","maps","worldGeometry","world","worldMap","villageSprites","houseSprites","environmentArt","shop","player","fishBehavior","fisherArtData","fisherAnimator","residentArtData","residents","residentDialogueData","residentDialogue","boatArtData","boats","fishingFeatures","fishing","restaurant","restaurantScene","worldArtData","artDirectionData","artDirection","worldArt","natureArtData","nature","worldLife","fishSchools","terrainArt","calmWaterArt","waterArtData","terrain","worldRender"];
const preview='<!doctype html><html lang="no"><meta charset="utf-8"><title>Lokal miljøtest</title><style>body{margin:0;background:#263d39;color:#f4e5c1;font:16px sans-serif}header{padding:12px;display:flex;gap:15px;align-items:center}select,button{padding:8px;font:inherit}canvas{width:100%;max-height:88vh;object-fit:contain;image-rendering:pixelated}</style><header><strong>Lokal miljøtest</strong><select id="region" aria-label="Område"><option>Landsby</option><option>Skogstjern</option><option>Elv</option><option>Fjellvann</option><option>Havn</option><option>Dypfjord</option><option>Enga</option><option>Astrid</option><option>Ivar</option><option>Mina</option></select><button id="overview">Kartoversikt</button><button id="pause">Pause</button><button id="bait">Kast ved fisk</button><button id="retrieve">Ta opp agnet</button><label>Klokka <select id="clock" aria-label="Tid på dagen"><option value="360">06:00</option><option value="480" selected>08:00</option><option value="720">12:00</option><option value="1015">16:55</option><option value="1020">17:00</option><option value="1050">17:30</option><option value="1080">18:00</option></select></label><span id="resident-info"></span><span id="info"></span></header><div id="overview-map" style="display:none;width:650px;height:600px;margin:auto"></div><canvas id="preview" width="1200" height="700"></canvas>'+scripts.map(s=>'<script src="/src/'+s+'.js"></script>').join("")+'<script src="/__preview.js"></script></html>';
http.createServer((req,res)=>{
 const url=new URL(req.url,"http://localhost");
 res.setHeader("Cache-Control","no-store");
 if(url.pathname==="/__playtest"){
   let html=fs.readFileSync(path.join(root,"index.html"),"utf8");
   html=html.replace(/<script src="\.\/src\/main.js[^"]*"><\/script>/,'<script src="/tests/playtest-controls.js"></script><script src="/__playtest-main.js"></script>');
   html=html.replace(/<script src="\.\/src\/saveSystem.js[^"]*"><\/script>/,'<script src="/__playtest-save.js"></script>');
   res.setHeader("Content-Type","text/html");return res.end(html);
 }
 if(url.pathname==="/__playtest-save.js"){res.setHeader("Content-Type","text/javascript");return res.end(fs.readFileSync(path.join(root,"src/saveSystem.js"),"utf8").replace("fjord-og-fritert-save-v1","fjord-og-fritert-playtest-v2"));}
 if(url.pathname==="/__playtest-main.js"){
   let code=fs.readFileSync(path.join(root,"src/main.js"),"utf8").replace("installInput(game);","installInput(game);App.installPlaytest(game);");
   res.setHeader("Content-Type","text/javascript");return res.end(code);
 }
 if(url.pathname==="/__preview"){res.setHeader("Content-Type","text/html");return res.end(preview);}
 if(url.pathname==="/__preview.js"){
   const main=fs.readFileSync(path.join(root,"src/main.js"),"utf8");
   const water=main.slice(main.indexOf("  function drawEllipse("),main.indexOf("  function drawDecor("));
   res.setHeader("Content-Type","text/javascript");
   return res.end(water+`
const App=window.FjordFritert,A=App,s=A.createInitialState(),canvas=document.querySelector("canvas"),ctx=canvas.getContext("2d");
const points=[[2400,3000],[1900,2330],[1800,1910],[1400,1090],[2870,3310],[3900,3550],[2700,2230]];
let t=8,paused=false,mapOpen=false,prev=performance.now();A.beginCareer(s);
function seekVillage(minute){A.startResidentDay(s);for(let i=0;i<=Math.round((minute-360)/.4);i++){s.dayTimeRemaining=180-i*.1;A.updateResidents(s,.1);}s.dayTimeRemaining=(1080-minute)/4;}
seekVillage(480);
document.querySelector("#clock").onchange=()=>seekVillage(Number(document.querySelector("#clock").value));
document.querySelector("#overview").onclick=()=>{mapOpen=!mapOpen;document.querySelector("canvas").style.display=mapOpen?"none":"block";const el=document.querySelector("#overview-map");el.style.display=mapOpen?"block":"none";if(mapOpen){for(let y=0;y<28;y++)for(let x=0;x<30;x++)s.exploredCells[x+","+y]=true;el.innerHTML=A.renderWorldMap(s);const svg=el.querySelector("svg");svg.style.width="100%";svg.style.height="500px";}};
document.querySelector("#bait").onclick=()=>{
 const f=(s.fishSchools||[]).find(f=>f.seed%5<3&&f.opacity>.04&&Math.abs(f.x-s.player.x)<500&&Math.abs(f.y-s.player.y)<260);
 if(!f)return;
 const x=A.getWaterBody(f.x+60,f.y)?f.x+60:f.x-40;
 s.fishing.mode="waiting";s.fishing.castPoint={x,y:f.y};
};
document.querySelector("#retrieve").onclick=()=>{s.fishing=A.createEmptyFishingState();};
document.querySelector("#pause").onclick=()=>{paused=!paused;document.querySelector("#pause").textContent=paused?"Fortsett":"Pause";};
function frame(now){if(mapOpen){prev=now;requestAnimationFrame(frame);return;}const delta=paused?0:Math.min(.05,(now-prev)/1000);if(!paused)t+=delta;prev=now;
 s.dayTimeRemaining=Math.max(0,s.dayTimeRemaining-delta);A.updateResidents(s,delta);
 const selected=document.querySelector("#region").selectedIndex,npc=s.residents[selected-7];const p=selected>=7?[npc.x,npc.y]:points[selected];s.player.x=p[0];s.player.y=p[1];s.worldTime=t;A.updateFishSchools(s,delta);
 ctx.fillStyle=A.WORLD.palette.land;ctx.fillRect(0,0,1200,700);ctx.save();ctx.translate(600-p[0],350-p[1]);
 drawWater(ctx,A.WORLD,t,{x:p[0]-600,y:p[1]-350,width:1200,height:700});A.drawWorld(ctx,s,t);A.drawWorldLighting?.(ctx,s,{x:p[0]-600,y:p[1]-350,width:1200,height:700});
 if(s.fishing.castPoint){ctx.fillStyle="#f2b34c";ctx.beginPath();ctx.arc(s.fishing.castPoint.x,s.fishing.castPoint.y,5,0,Math.PI*2);ctx.fill();}
 ctx.restore();
 document.querySelector("#resident-info").textContent=s.residents.map(r=>r.id+": "+(r.hidden?"inne":r.walking?"går til "+r.destination:r.destination)+" ["+r.visits.join(",")+"]").join(" · ");
 document.querySelector("#info").textContent=A.getAmbientFish(s,t).filter(f=>f.opacity>.03).map(f=>A.getFishById(f.id).name+(f.reacting?" → agn":"")).join(" · ");
 requestAnimationFrame(frame);
}requestAnimationFrame(frame);`);
 }
 const name=path.resolve(root,"."+decodeURIComponent(url.pathname==="/"?"/index.html":url.pathname));
 if(!name.startsWith(root+path.sep)){res.statusCode=403;return res.end();}
 fs.readFile(name,(err,data)=>{if(err){res.statusCode=404;return res.end("Not found");}res.setHeader("Content-Type",({".html":"text/html",".js":"text/javascript",".css":"text/css",".png":"image/png"})[path.extname(name)]||"text/plain");res.end(data);});
}).listen(8765,"127.0.0.1",()=>console.log("Local test server http://127.0.0.1:8765"));
