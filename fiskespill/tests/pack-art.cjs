// Offline palette packing of normalized PNGs. No runtime image processing.
const fs=require('fs'),vm=require('vm'),zlib=require('zlib'),path=require('path');
const crcTable=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0;});
function crc(b){let n=0xffffffff;for(const byte of b)n=crcTable[(n^byte)&255]^(n>>>8);return (n^0xffffffff)>>>0;}
function chunk(type,data){const name=Buffer.from(type),out=Buffer.alloc(data.length+12);out.writeUInt32BE(data.length);name.copy(out,4);data.copy(out,8);out.writeUInt32BE(crc(Buffer.concat([name,data])),data.length+8);return out;}
function decode(png){
 let at=8,w,h,type,compressed=[];
 while(at<png.length){const n=png.readUInt32BE(at),kind=png.toString('ascii',at+4,at+8),data=png.subarray(at+8,at+8+n);if(kind==='IHDR'){w=data.readUInt32BE(0);h=data.readUInt32BE(4);type=data[9];if(data[8]!==8)throw Error('Expected 8-bit PNG');}if(kind==='IDAT')compressed.push(data);at+=n+12;}
 if(![2,6].includes(type))throw Error('Pack expects original RGB/RGBA normalized PNG');
 const bytes=type===6?4:3,stride=w*bytes,raw=zlib.inflateSync(Buffer.concat(compressed)),out=Buffer.alloc(w*h*4);let previous=Buffer.alloc(stride);
 for(let y=0;y<h;y++){
  const row=Buffer.alloc(stride),filter=raw[y*(stride+1)];
  for(let x=0;x<stride;x++){const a=x>=bytes?row[x-bytes]:0,b=previous[x],c=x>=bytes?previous[x-bytes]:0;let p=0;
   if(filter===1)p=a;else if(filter===2)p=b;else if(filter===3)p=(a+b)>>1;else if(filter===4){const q=a+b-c,pa=Math.abs(q-a),pb=Math.abs(q-b),pc=Math.abs(q-c);p=pa<=pb&&pa<=pc?a:pb<=pc?b:c;}
   row[x]=(raw[y*(stride+1)+1+x]+p)&255;
  }
  for(let x=0;x<w;x++){const target=(y*w+x)*4;out[target]=row[x*bytes];out[target+1]=row[x*bytes+1];out[target+2]=row[x*bytes+2];out[target+3]=bytes===4?row[x*bytes+3]:255;}previous=row;
 }return {w,h,pixels:out};
}
function pack(png){
 const {w,h,pixels}=decode(png),hist=new Map(),keys=new Uint32Array(w*h);
 for(let i=0;i<w*h;i++){const a=Math.round(pixels[i*4+3]/17)*17;if(!a){keys[i]=0;continue;}const rgba=[(pixels[i*4]>>3)*8+4,(pixels[i*4+1]>>3)*8+4,(pixels[i*4+2]>>3)*8+4,a],key=((rgba[0]<<24)|(rgba[1]<<16)|(rgba[2]<<8)|a)>>>0;keys[i]=key;const old=hist.get(key);if(old)old.count++;else hist.set(key,{key,rgba,count:1});}
 function box(entries){const low=[255,255,255,255],high=[0,0,0,0];let count=0;for(const e of entries){count+=e.count;for(let c=0;c<4;c++){low[c]=Math.min(low[c],e.rgba[c]);high[c]=Math.max(high[c],e.rgba[c]);}}const ranges=low.map((v,c)=>(high[c]-v)*(c===1?1.15:1));return {entries,count,ranges,score:Math.max(...ranges)*Math.sqrt(count)};}
 let boxes=[box([...hist.values()])];
 while(boxes.length<255){let best=-1;for(let i=0;i<boxes.length;i++)if(boxes[i].entries.length>1&&(best<0||boxes[i].score>boxes[best].score))best=i;if(best<0)break;
  const current=boxes.splice(best,1)[0],axis=current.ranges.indexOf(Math.max(...current.ranges)),entries=current.entries.sort((a,b)=>a.rgba[axis]-b.rgba[axis]);let sum=0,split=1;for(;split<entries.length;split++){sum+=entries[split-1].count;if(sum>=current.count/2)break;}split=Math.min(split,entries.length-1);boxes.push(box(entries.slice(0,split)),box(entries.slice(split)));
 }
 const palette=[[0,0,0,0]],mapping=new Map([[0,0]]);
 for(const b of boxes){const color=[0,0,0,0];for(const e of b.entries)for(let c=0;c<4;c++)color[c]+=e.rgba[c]*e.count/b.count;const index=palette.length;palette.push(color.map(Math.round));for(const e of b.entries)mapping.set(e.key,index);}
 const raw=Buffer.alloc((w+1)*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++)raw[y*(w+1)+x+1]=mapping.get(keys[y*w+x]);
 const header=Buffer.alloc(13);header.writeUInt32BE(w);header.writeUInt32BE(h,4);header[8]=8;header[9]=3;
 return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),chunk('PLTE',Buffer.from(palette.flatMap(c=>c.slice(0,3)))),chunk('tRNS',Buffer.from(palette.map(c=>c[3]))),chunk('IDAT',zlib.deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]);
}
if(process.argv.includes('--atlases-only')){for(const name of ['vegetation-wind','coastal-props','restaurant-layers','restaurant-room']){const file=path.join(__dirname,'../assets/'+name+'.png'),before=fs.statSync(file).size;fs.writeFileSync(file,pack(fs.readFileSync(file)));console.log(name+': '+before+' -> '+fs.statSync(file).size);}process.exit(0);}
const file=path.join(__dirname,'../src/artDirectionData.js'),before=fs.statSync(file).size,c=vm.createContext({window:{FjordFritert:{}}});vm.runInContext(fs.readFileSync(file,'utf8'),c);
const data=c.window.FjordFritert;let count=0;
function convert(value){if(typeof value==='string'&&value.startsWith('data:image/png;base64,')){count++;return 'data:image/png;base64,'+pack(Buffer.from(value.split(',')[1],'base64')).toString('base64');}if(Array.isArray(value))return value.map(convert);if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,convert(v)]));return value;}
const result=convert(data);fs.writeFileSync(file,'// Original normalized, palette-packed raster art.\n'+Object.entries(result).map(([k,v])=>'window.FjordFritert.'+k+'='+JSON.stringify(v)+';').join('\n')+'\n');
console.log(JSON.stringify({pngs:count,before,after:fs.statSync(file).size}));
