const fs=require('fs'),path=require('path');
const files=fs.readdirSync(__dirname).filter(name=>/\.test\.(cjs|js)$/.test(name));
let passed=0;
for(const file of files){
  try{require(path.join(__dirname,file));passed++;}
  catch(error){console.error('FAILED '+file+'\n'+error.stack);}
}
console.log(`${passed}/${files.length} test files passed`);
if(passed!==files.length)process.exitCode=1;
