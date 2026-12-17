const fs=require('fs');
const art=Object.fromEntries(['sild','hvitting'].map(id=>[id,'data:image/png;base64,'+fs.readFileSync('assets/fish/'+id+'.png').toString('base64')]));
const path='src/fishArt.js',source=fs.readFileSync(path,'utf8').split('// Coastal fish additions')[0].trimEnd();
fs.writeFileSync(path,source+'\n// Coastal fish additions\nObject.assign(window.FjordFritert.FISH_ART,'+JSON.stringify(art)+');\n');
