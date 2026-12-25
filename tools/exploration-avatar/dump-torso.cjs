const fs=require('fs'),vm=require('vm'),path=require('path');const [repo,dir]=process.argv.slice(2),T=require(path.resolve(repo,'three.min.js'));const ctx={T};vm.createContext(ctx);
const g=vm.runInContext(fs.readFileSync(path.join(__dirname,'garment74.js'),'utf8')+';explorationTorso74(T)',ctx);
const round=x=>+x.toFixed(5);
const arr=a=>Array.from(g.attributes[a].array,round);
const o={position:arr('position'),normal:arr('normal'),uv:arr('uv'),color:arr('color'),index:Array.from(g.index.array)};fs.writeFileSync(path.resolve(dir,'torso74.json'),JSON.stringify(o));
console.log('torso vertices',g.attributes.position.count,'triangles',g.index.count/3,'JSON bytes',fs.statSync(path.resolve(dir,'torso74.json')).size);
