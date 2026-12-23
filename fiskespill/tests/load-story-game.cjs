const fs=require('fs'),vm=require('vm'),path=require('path');
module.exports=function(){
 const root=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 const c=vm.createContext({window:{addEventListener(){}},Image:class{constructor(){this.complete=false;}},Math,Date,console});
 for(const [,file]of html.matchAll(/<script src="\.\/(src\/[^?]+)\?/g))if(file!=='src/main.js')vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),c,{filename:file});
 return c.window.FjordFritert;
};
