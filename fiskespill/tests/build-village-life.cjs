const fs=require('fs');
const uri=p=>'data:image/png;base64,'+fs.readFileSync(p).toString('base64');
const residents={};
for(const person of ['astrid','ivar','mina'])residents[person]=Object.fromEntries(['down','right','up','left'].map(direction=>[direction,Array.from({length:4},(_,i)=>uri(`assets/residents/${person}-${direction}-${i}.png`))]));
const water=Object.fromEntries(['pond-shallow','pond-deep','river','sea-shallow','fjord','sea-deep'].map(name=>[name,uri('assets/terrain-calm/'+name+'.png')]));
fs.writeFileSync('src/residentArtData.js','window.FjordFritert.RESIDENT_ART='+JSON.stringify(residents)+';\n');
fs.writeFileSync('src/calmWaterArt.js','window.FjordFritert.CALM_WATER_ART='+JSON.stringify(water)+';\n');
console.log('Built 48 anchored resident frames and 6 calm water tiles');
