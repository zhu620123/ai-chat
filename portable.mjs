import fs from 'node:fs'
import path from 'node:path'
const dir='portable'
fs.mkdirSync(dir,{recursive:true})
const read=f=>fs.readFileSync('dist/'+f,'utf8')
const mime={'.mjs':'text/javascript','.js':'text/javascript','.png':'image/png','.wasm':'application/wasm','.mp3':'audio/mpeg','.onnx':'application/octet-stream','.task':'application/octet-stream'}
let script='window.assets={};function assetFile(key,encoded,type){let b=atob(encoded),bytes=new Uint8Array(b.length);for(let i=0;i<b.length;i++)bytes[i]=b.charCodeAt(i);window.assets[key]=URL.createObjectURL(new Blob([bytes],{type}))}\n'
for(const f of fs.readdirSync('dist',{recursive:true})){
 if(!fs.statSync('dist/'+f).isFile()||f==='app.js'||f==='host.js')continue
 const type=mime[path.extname(f)]
 if(type){
  script+='assetFile("'+f+'","'+fs.readFileSync('dist/'+f).toString('base64')+'","'+type+'");\n'
 }else if(/LICENSE|\.txt$|source.zip/.test(f))fs.cpSync('dist/'+f,dir+'/'+f)
}
const result=read('index.html').replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css').replace('url(sky.png)','none')+'</style>').replace('<script src="app.js"></script>',()=>'<script>'+script+'document.getElementById("sky").style.backgroundImage="url("+assets["sky.png"]+")";</script><script>'+read('app.js').replace(/<\/script/gi,'<\\/script')+'</script>')
fs.writeFileSync(dir+'/Astra.html',result)
fs.copyFileSync('README.md',dir+'/使用说明.txt')
