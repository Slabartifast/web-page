// Offline asset preparation. The game never downloads from third-party sound sites.
const fs=require('fs'),path=require('path'),os=require('os'),{execFileSync}=require('child_process');
const root=path.resolve(__dirname,'..'),spec=JSON.parse(fs.readFileSync(path.join(root,'assets/audio-sources.json'),'utf8')),out=path.join(root,'assets/audio');
fs.mkdirSync(out,{recursive:true});const temp=fs.mkdtempSync(path.join(os.tmpdir(),'fjord-audio-'));const rate=22050;
async function get(url){let error;for(let i=0;i<3;i++){try{const res=await fetch(url,{headers:{'User-Agent':'FjordAndFritert/1.0 (CC0 sound preparation)'},signal:AbortSignal.timeout(45000)});if(!res.ok)throw Error(res.status+' '+url);return res;}catch(e){error=e;}}throw error;}
function unescape(text){return text.replace(/\\u002[fF]/g,'/').replace(/\\\//g,'/').replace(/&amp;/g,'&').replace(/\\u0026/g,'&');}
async function blob(file){if(process.env.PUBLISH_AUDIO_BLOBS!=='1')return null;const res=await fetch('https://api.github.com/repos/'+process.env.GITHUB_REPOSITORY+'/git/blobs',{method:'POST',headers:{Authorization:'Bearer '+process.env.GITHUB_TOKEN,'X-GitHub-Api-Version':'2022-11-28','Content-Type':'application/json'},body:JSON.stringify({encoding:'base64',content:fs.readFileSync(file).toString('base64')})});if(!res.ok)throw Error('Audio blob upload '+res.status);return (await res.json()).sha;}
function decode(file){const pcm=execFileSync('ffmpeg',['-v','error','-i',file,'-ac','1','-ar',String(rate),'-f','f32le','pipe:1'],{maxBuffer:64*1024*1024});return Float32Array.from({length:pcm.length/4},(_,i)=>pcm.readFloatLE(i*4));}
function encode(samples,file){const raw=Buffer.alloc(samples.length*4);for(let i=0;i<samples.length;i++)raw.writeFloatLE(samples[i],i*4);execFileSync('ffmpeg',['-v','error','-y','-f','f32le','-ar',String(rate),'-ac','1','-i','pipe:0','-map_metadata','-1','-codec:a','libmp3lame','-b:a','40k',file],{input:raw});}
function prepare(source,item){const count=Math.min(Math.round(item.duration*rate),source.length),cross=item.loop?Math.min(Math.round((item.crossfade||.8)*rate),Math.floor(count/4)):0;let start=Math.round((Number(item.start)||0)*rate);
 if(item.start==='strongest'){let best=-1;for(let i=0;i+count<source.length;i+=Math.round(rate*.08)){let sum=0;for(let j=0;j<count;j+=8)sum+=source[i+j]**2;if(sum>best){best=sum;start=i;}}}
 start=Math.max(0,Math.min(start,source.length-count-cross));const result=new Float32Array(count);let peak=0,power=0;
 for(let i=0;i<count;i++){let x=source[start+i];if(cross&&i<cross){const f=i/cross;x=x*f+source[start+count+i]*(1-f);}if(!item.loop)x*=Math.min(1,i/(rate*.004),(count-1-i)/(rate*.035));result[i]=x;peak=Math.max(peak,Math.abs(x));power+=x*x;}
 const rms=Math.sqrt(power/count);if(!Number.isFinite(rms)||rms<.00001)throw Error('Empty recording '+item.id);const gain=Math.min((item.loop?.14:.16)/rms,.75/Math.max(peak,.0001));for(let i=0;i<count;i++)result[i]*=gain;return {samples:result,rms:rms*gain,peak:peak*gain};
}
(async()=>{
 let bytes=0;
 for(const item of spec.clips){const page=unescape(await (await get(item.url)).text());if(!/creativecommons\.org\/publicdomain\/zero\/1\.0/.test(page))throw Error('CC0 declaration missing for '+item.url);
  const urls=[...page.matchAll(/https:\/\/(?:cdn\.freesound\.org|freesound\.org)\/(?:data\/)?previews\/[^\s"'<>\\]+\.mp3/g)].map(m=>m[0]).filter(url=>url.includes('/'+item.soundId+'_'));
  const url=urls.find(u=>u.endsWith('-hq.mp3'))||urls[0];if(!url)throw Error('Public MP3 preview not present for '+item.url);
  const original=path.join(temp,item.id+'.mp3');fs.writeFileSync(original,Buffer.from(await (await get(url)).arrayBuffer()));const data=prepare(decode(original),item),file=path.join(out,item.id+'.mp3');encode(data.samples,file);const size=fs.statSync(file).size;bytes+=size;
  console.log('AUDIO_ASSET '+JSON.stringify({id:item.id,path:'fiskespill/assets/audio/'+item.id+'.mp3',sha:await blob(file),bytes:size,duration:data.samples.length/rate,rms:data.rms,peak:data.peak,source:item.url,preview:url,license:'CC0-1.0'}));
 }
 if(bytes>450000)throw Error('Sound-effect package exceeds 450 kB');
 const response=await get(spec.music.url);let html=unescape(await response.text());const match=html.match(/https:\/\/cdn\d*\.suno\.(?:ai|com)\/[^\s"'<>\\]+\.mp3/);
 if(!match)throw Error('Public soundtrack MP3 was not exposed by the supplied Suno page: '+response.url);
 const file=path.join(out,spec.music.file);fs.writeFileSync(file,Buffer.from(await (await get(match[0])).arrayBuffer()));const info=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','format=duration,bit_rate','-of','json',file],{encoding:'utf8'})).format;
 if(Number(info.duration)<10||!Number.isFinite(Number(info.duration)))throw Error('Invalid soundtrack');
 console.log('AUDIO_ASSET '+JSON.stringify({id:'music',path:'fiskespill/assets/audio/'+spec.music.file,sha:await blob(file),bytes:fs.statSync(file).size,duration:Number(info.duration),source:spec.music.url,stream:match[0],license:spec.music.license}));
 console.log('AUDIO_PACKAGE '+JSON.stringify({effectsBytes:bytes,clips:spec.clips.length}));
})().catch(error=>{console.error(error);process.exitCode=1;});
