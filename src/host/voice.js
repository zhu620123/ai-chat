import {HOST} from './mandarin.mjs'
import {plan,movement} from './segments.mjs'
const native=window.astra
const rate=native?24000:22050
let db,worker,serial=0
const pending=new Map()
const version='astra3.a'
const cacheKey=(text,voice,speed)=>JSON.stringify([version,text,voice,speed])
function request(req){return new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
async function storage(){
 if(!db){
  const open=indexedDB.open('astra-host-clips',1)
  open.onupgradeneeded=()=>open.result.createObjectStore('audio')
  db=await request(open)
 }
 return db
}
async function read(key){
 try{return await request((await storage()).transaction('audio').objectStore('audio').get(key))}
 catch{return null}
}
const clips=new Map()
function remember(key,value){
 if(clips.size>60)clips.delete(clips.keys().next().value)
 clips.set(key,value)
}
async function store(key,value){
 remember(key,value)
 try{await request((await storage()).transaction('audio','readwrite').objectStore('audio').put(value,key))}
 catch{ /* Playback can use the in-memory copy in private browsing. */ }
}
export async function erase(){
 clips.clear()
 const table=(await storage()).transaction('audio','readwrite').objectStore('audio')
 await request(table.clear())
}
function generate(text,sid,speed){
 if(native)return native.synth(text,sid,speed)
 if(!worker){
  worker=new Worker('voice/reader.mjs',{type:'module'})
  worker.onmessage=({data})=>{pending.get(data.id)?.(data);pending.delete(data.id)}
  worker.onerror=()=>{for(const f of pending.values())f({error:'声音引擎加载失败'});pending.clear();worker.terminate();worker=null}
 }
 return new Promise(resolve=>{
  const id=++serial
  pending.set(id,resolve)
  const file=name=>new URL('voice/'+name,location.href).href
  worker.postMessage({id,text,rate:speed,files:{js:file('ort.mjs'),model:file('ya.onnx'),mjs:file('kernel.mjs'),wasm:file('kernel.wasm')}})
 })
}
function trim(samples){
 let start=0,end=samples.length,peak=.16
 while(start<end&&Math.abs(samples[start])<.003)start++
 while(end>start&&Math.abs(samples[end-1])<.003)end--
 if(end===start)throw Error('没有生成可播放的语音')
 const cut=samples.slice(Math.max(0,start-rate*.04),end+rate*.08)
 for(const x of cut)peak=Math.max(peak,Math.abs(x))
 const gain=Math.min(1.8,.88/peak)
 for(let i=0;i<cut.length;i++)cut[i]*=gain*Math.min(1,i/90,(cut.length-1-i)/125)
 return cut
}
const running=new Map()
function phrase(text,voice,speed,retake){
 const key=cacheKey(text,voice,speed)
 if(running.has(key))return running.get(key)
 const result=(async()=>{
  let value=!retake&&(clips.get(key)||await read(key))
  if(!value){
   const result=await generate(text,voice,speed)
   if(result.error)throw Error(result.error)
   value=trim(result.samples)
   await store(key,value)
  }
  return value
 })().finally(()=>running.delete(key))
 running.set(key,result)
 return result
}
export async function cached(text,voice,speed){
 const speech=plan(text,voice===HOST).filter(p=>p.text)
 if(!speech.length)return false
 for(const part of speech){
  const key=cacheKey(part.text,voice,speed)
  if(!clips.has(key)){
   try{
    const table=(await storage()).transaction('audio').objectStore('audio')
    if(!await request(table.count(key)))return false
   }catch{return false}
  }
 }
 return true
}
export async function prepare(text,voice,speed,live=()=>true,retake=false){
 const pieces=plan(text,voice===HOST),chunks=[],marks=[]
 let length=0
 for(const [i,p] of pieces.entries()){
  if(!live())return null
  const prev=pieces[i-1]
  if(p.text&&prev?.text){
   const full=/[。？！!?]$/.test(prev.text)
   const gap=voice===HOST?(full?.26:.10)/speed:(full?.20:.11)
   length+=Math.round(rate*gap)
  }
  if(p.text||p.tags.length)marks.push({time:length/rate,...movement(p,i)})
  if(p.pause){length+=Math.floor(rate*p.pause);continue}
  const samples=await phrase(p.text,voice,speed,retake)
  chunks.push({samples,offset:length})
  length+=samples.length
 }
 if(!chunks.length)throw Error('段落中没有台词')
 return {chunks,rate,length:length+Math.floor(rate*.11),marks}
}
export function player(cue,done){
 let ctx,analyser,sound,samples,clip,clock=0,offset=0,mark=0
 function unlock(){
  if(!ctx){
   ctx=new AudioContext()
   analyser=ctx.createAnalyser()
   analyser.fftSize=1024
   samples=new Float32Array(analyser.fftSize)
  }
  if(ctx.state!=='running')ctx.resume()
 }
 function silence(){
  if(sound){sound.onended=null;sound.stop();sound.disconnect();sound=null}
 }
 function stop(){silence();clip=null;mark=offset=0}
 function run(){
  unlock()
  const node=sound=ctx.createBufferSource()
  node.buffer=clip.buffer
  node.connect(ctx.destination);node.connect(analyser)
  node.onended=()=>{if(node===sound){stop();done()}}
  clock=ctx.currentTime-offset
  node.start(0,offset)
 }
 function play(prepared){
  stop();unlock()
  const buffer=ctx.createBuffer(1,prepared.length,prepared.rate)
  for(const {samples,offset} of prepared.chunks)buffer.copyToChannel(samples,0,offset)
  clip={buffer,marks:prepared.marks}
  run()
 }
 function pause(){
  if(!clip)return
  if(sound){offset=ctx.currentTime-clock;silence()}
  else run()
 }
 function level(){
  if(!sound)return null
  const time=ctx.currentTime-clock
  while(mark<clip.marks.length&&clip.marks[mark].time<=time)cue(clip.marks[mark++])
  analyser.getFloatTimeDomainData(samples)
  let sum=0
  for(const v of samples)sum+=v*v
  return Math.min(1,Math.sqrt(Math.max(0,Math.sqrt(sum/samples.length)-.004))*2.7)
 }
 return {unlock,stop,play,pause,level}
}
