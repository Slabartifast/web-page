// Static inventory, not a claim that unexecuted code is safe to delete.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(root,'tower_defense_demo_codex.html'),'utf8');
const overrides=[...html.matchAll(/^\s*([\w$]+(?:\.[\w$]+)*)\s*=\s*function\s+([\w$]+)/gm)];
const candidates=['applyTownProduction','applyTownProductionV9','applyTownProductionV10','applyTownProductionV11','applyTownProductionHousingV66','applyTownProductionV69','getTownLayout','getTownLayoutV10','getTownLayoutV31','drawTownScreenOverlay','drawTownScreenOverlayV10','drawTownScreenOverlayV31'];
const spans=[];
for(const name of candidates){
  const m=html.match(new RegExp('^( *)(?:[\\w$.]+ = )?function '+name+'\\([^\\n]*\\) \\{','m'));if(!m)continue;
  const end=html.slice(m.index+m[0].length).match(new RegExp('^'+m[1]+'\\}','m'));if(!end)continue;
  const finish=m.index+m[0].length+end.index+end[0].length;
  spans.push({name,line:html.slice(0,m.index).split('\n').length,lines:html.slice(m.index,finish).split('\n').length});
}
const report={htmlLines:html.split('\n').length-(html.endsWith('\n')?1:0),externalScripts:[...html.matchAll(/<script src=/g)].length,
  historicalInstallers:[...html.matchAll(/\(function\s+(?:apply|install)\w+\(/g)].length,
  directFunctionOverrides:overrides.length,overrideTargets:new Set(overrides.map(m=>m[1])).size,
  registeredHooks:[...html.matchAll(/\bregister(?:HotPathHookV77|ChainHookV79)\('/g)].length,
  scopeBridges:new Set([...html.matchAll(/__mountedVillageDefenseV\d+Scope/g)].map(m=>m[0])).size,
  inspectedLegacyCandidates:spans,candidateLines:spans.reduce((sum,item)=>sum+item.lines,0),
  confirmedDeadCodeTotal:null,
  interpretation:'Remaining candidates are superseded economy implementations. Town/research draw and layout chains have been removed. Static counts and uncalled test paths are not deletion proof. Archives and test reference fixtures are excluded.'};
console.log(JSON.stringify(report,null,2));
