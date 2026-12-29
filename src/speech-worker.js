import {pinyin} from 'pinyin-pro'
import cfg from '../public/voice/config.json'
const digits='零一二三四五六七八九'
const spell=n=>[...n].map(i=>digits[i]).join('')
function number(n){
 if(n.length>8||/^0/.test(n))return spell(n)
 if(n.length>4){
  const low=n.slice(-4)
  return number(n.slice(0,-4))+'万'+(+low?(+low<1000?'零':'')+number(String(+low)):'')
 }
 let out='',zero=false
 for(let i=0;i<n.length;i++){
  const place=n.length-i-1
  if(n[i]==='0'){zero=true;continue}
  out+=(zero?'零':'')+(i===0&&place===1&&n[i]==='1'?'':digits[n[i]])+['','十','百','千'][place]
  zero=false
 }
 return out
}
function normalize(text){
 const letters='诶 比 西 迪 伊 艾弗 吉 艾尺 爱 杰 开 艾尔 艾姆 恩 欧 批 丘 阿尔 艾斯 提 优 维 达不溜 艾克斯 歪 贼德'.split(' ')
 return text.normalize('NFKC').replace(/(\d{4})年/g,(_,n)=>spell(n)+'年')
  .replace(/(\d),(?=\d{3}(?:\D|$))/g,'$1')
  .replace(/(-?)(\d+)(?:\.(\d+))?(%?)/g,(_,sign,n,dec,pct)=>(sign?'负':'')+(pct?'百分之':'')+number(n)+(dec?'点'+spell(dec):''))
  .replace(/[a-z]/gi,c=>letters[c.toUpperCase().charCodeAt(0)-65])
}
function tokens(text){
 const ids=[1],map=cfg.phoneme_id_map
 for(const s of pinyin(normalize(text),{toneType:'num',type:'array',v:true})){
  const parts=s.match(/^(zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])?([a-zv]+)([0-5])$/)
  if(parts){
   const [,a,b,t]=parts
   if(map[b])ids.push(map[a||'Ø'][0],map[b][0],map[t==='0'?'5':t][0],0)
  }else if(map[s]&&s.trim())ids.push(map[s][0],0)
 }
 ids.push(2)
 return ids
}
let ready,ort
async function load(files){
 ort=await import(files.js)
 ort.env.wasm.numThreads=1
 ort.env.wasm.simd=true
 ort.env.wasm.wasmPaths={mjs:files.mjs,wasm:files.wasm}
 const model=await fetch(files.model)
 if(!model.ok)throw Error('voice unavailable')
 return ort.InferenceSession.create(await model.arrayBuffer(),{executionProviders:['wasm']})
}
let queue=Promise.resolve()
self.onmessage=({data})=>{
 const {id,text,rate,files}=data
 queue=queue.then(async()=>{
  const session=await (ready??=load(files))
  const ids=tokens(text)
  if(ids.length<=2){self.postMessage({id,samples:new Float32Array(2205)});return}
  const int=(arr,shape)=>new ort.Tensor('int64',BigInt64Array.from(arr,BigInt),shape)
  const feeds={input:int(ids,[1,ids.length]),input_lengths:int([ids.length],[1]),scales:new ort.Tensor('float32',Float32Array.of(.54,1/rate,.58),[3])}
  const output=await session.run(feeds)
  const samples=output[session.outputNames[0]].data.slice()
  let peak=.12
  for(const v of samples)peak=Math.max(peak,Math.abs(v))
  for(let i=0;i<samples.length;i++)samples[i]*=.86/peak
  self.postMessage({id,samples},[samples.buffer])
 }).catch(error=>{ready=null;self.postMessage({id,error:String(error)})})
}
