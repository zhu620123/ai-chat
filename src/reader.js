import {parseScript,mood} from './cues.mjs'
let worker,serial=0
const pending=new Map()
const url=f=>window.assets?.['voice/'+f]||new URL('voice/'+f,location.href).href
function synthesize(text,rate){
 if(!worker){
  worker=new Worker(url('reader.mjs'),{type:'module'})
  worker.onmessage=({data})=>{pending.get(data.id)?.(data);pending.delete(data.id)}
  worker.onerror=()=>{
   for(const send of pending.values())send({error:'worker'})
   pending.clear()
   worker.terminate();worker=null
  }
 }
 const id=++serial
 return new Promise(resolve=>{
  pending.set(id,resolve)
  worker.postMessage({id,text,rate,files:{js:url('ort.mjs'),mjs:url('kernel.mjs'),wasm:url('kernel.wasm'),model:url('ya.onnx')}})
 })
}
export function createReader({state,stop,update,toast,context,caption,voices}){
 let seq=0,items=[],at=0,timer,sound,offset=0,start=0,memo=new Map(),native,waitTime=0
 const synth=window.speechSynthesis
 const api={start:begin,pause,skip,end,level,onCue:()=>{},onFinish:()=>{},onEnd:()=>{}}
 function cancel(){
  seq++
  clearTimeout(timer)
  if(sound){sound.onended=null;sound.stop();sound.disconnect();sound=null}
  if(native){native.onend=native.onerror=native.onstart=null;native=null;synth.cancel()}
 }
 function end(){
  cancel()
  memo.clear()
  items=[]
  state.paused=state.loading=state.waiting=false
  state.position=state.total=0
  api.onEnd()
 }
 function begin(){
  if(state.mode==='script'){pause();return}
  const list=parseScript(state.script)
  if(!list.some(x=>x.text)){toast('请先写一段要朗读的文字');return false}
  stop()
  state.mode='script'
  items=list
  state.total=items.length
  if(state.voice==='local'){
   try{context()}catch{return fail()}
  }
  jump(0)
  return true
 }
 function fail(){
  const local=state.voice==='local'
  stop()
  toast(local?'本机朗读加载失败，可在台本中改选系统语音。':'系统朗读不可用，请改用「小雅 · 本机普通话」。',4800)
  return false
 }
 function skip(step){
  let next=at+step
  while(next>=0&&next<items.length&&!items[next].text)next+=step
  if(next<0||next>=items.length)return
  jump(next)
 }
 function jump(index){
  cancel()
  at=index
  offset=0
  state.paused=state.waiting=state.loading=false
  if(at>=items.length){stop();api.onFinish();return}
  state.position=at+1
  for(const k of memo.keys())if(k<at-1||k>at+2)memo.delete(k)
  const part=items[at]
  if(!part.text){
   api.onCue(part.tags)
   if(part.tags.includes('等回答')){
    state.paused=state.waiting=true
    update()
   }else{
    caption()
    waitTime=part.tags.includes('停顿')?1100:850
    delay()
   }
   return
  }
  say()
 }
 function delay(){
  start=performance.now()
  timer=setTimeout(()=>jump(at+1),waitTime)
  update()
 }
 function prepare(i){
  if(!memo.has(i))memo.set(i,synthesize(items[i].text,state.rate))
  return memo.get(i)
 }
 function show(){
  const part=items[at]
  state.loading=false
  caption(part.text)
  api.onCue(part.tags.length?part.tags:state.autoMood?mood(part.text,at):[])
  update()
 }
 async function say(){
  const token=seq
  const part=items[at]
  state.loading=true
  update()
  try{
   if(state.voice==='local'){
    const {ctx,analyser}=context()
    const {samples,error}=await prepare(at)
    if(token!==seq)return
    if(error)throw Error(error)
    const buffer=ctx.createBuffer(1,samples.length,22050)
    buffer.copyToChannel(samples,0)
    sound=ctx.createBufferSource()
    sound.buffer=buffer
    sound.connect(analyser)
    sound.connect(ctx.destination)
    sound.onended=()=>{if(seq===token)jump(at+1)}
    start=ctx.currentTime
    sound.start(0,Math.min(offset,buffer.duration))
    show()
    const next=items.findIndex((p,i)=>i>at&&p.text)
    if(next>0)prepare(next)
   }else{
    if(!synth)return fail()
    const u=native=new SpeechSynthesisUtterance(part.text)
    const v=voices().find(v=>v.voiceURI===state.voice)
    if(v)u.voice=v
    u.lang=v?.lang||'zh-CN'
    u.rate=state.rate
    u.onstart=()=>{if(seq===token){clearTimeout(timer);start=performance.now();show()}}
    u.onend=()=>{if(seq===token){native=null;jump(at+1)}}
    u.onerror=()=>{if(seq===token)fail()}
    timer=setTimeout(()=>{if(seq===token&&state.loading)fail()},9000)
    synth.speak(u)
   }
  }catch(err){if(token===seq){console.warn(err);fail()}}
 }
 function pause(){
  if(state.mode!=='script')return
  if(state.waiting){jump(at+1);return}
  if(!state.paused){
   if(sound)offset+=context().ctx.currentTime-start
   if(!items[at].text)waitTime=Math.max(0,waitTime-(performance.now()-start))
   cancel()
   state.paused=true;state.loading=false
   update()
  }else{
   state.paused=false
   if(items[at].text)say()
   else delay()
  }
 }
 function level(ms){
  if(state.paused||state.loading||!items[at]?.text)return 0
  if(state.voice==='local')return null
  const t=(ms-start)*state.rate*.001
  return !synth.speaking?0:.08+.72*Math.abs(Math.sin(t*14))*(.75+.25*Math.sin(t*7.1))
 }
 return api
}
