import {createReader} from './reader'
import {clamp} from './actor'
const audio=new Audio()
audio.preload='metadata'
audio.playsInline=true
const opening=window.assets?.['intro.mp3']||'intro.mp3'
const lines=[[.1,'大家好，欢迎来到云端直播间！'],[2.1,'我是今天的主持人，星澜。'],[4.8,'看，第一颗流星已经划过天空了。'],[8,'我们的节目，现在开始！']]
const synth=window.speechSynthesis
export const voices=()=>synth?.getVoices().filter(v=>/^(zh|cmn|yue)/i.test(v.lang))||[]
export function createVoice(update,toast){
 let ctx,analyser,buffer,source,micSource,micStream,session=0,clip=''
 const state={mode:'',gain:1,rate:1,voice:'local',subtitles:true,filename:'',autoMood:true,script:'大家好，我是星澜。欢迎来到今天的分享！\n【思考】【歪头】在开始之前，我想问大家一个问题。\n如果能去太空旅行，你最想去哪颗星球？【等回答】\n【星星眼】【点头】谢谢大家的分享！接下来，让我们一起出发吧。'}
 const sub=document.getElementById('subtitle')
 function caption(text=''){
  if(text!==sub.textContent)sub.textContent=text
  sub.hidden=!text||!state.subtitles
 }
 function context(){
  if(!ctx){
   ctx=new AudioContext()
   analyser=ctx.createAnalyser()
   analyser.fftSize=1024
   buffer=new Float32Array(analyser.fftSize)
   source=ctx.createMediaElementSource(audio)
   source.connect(ctx.destination)
  }
  if(ctx.state!=='running')ctx.resume().catch(()=>{})
  return {ctx,analyser}
 }
 function stop(){
  session++
  if(state.mode==='script')reader.end()
  audio.onended=audio.onerror=null
  audio.pause()
  if(source){source.disconnect();source.connect(ctx.destination)}
  micSource?.disconnect()
  micStream?.getTracks().forEach(t=>t.stop())
  micSource=micStream=null
  state.mode=''
  caption()
  update()
 }
 async function mic(){
  const active=state.mode==='mic'||state.mode==='pending'
  stop()
  if(active)return
  const token=session
  state.mode='pending'
  update()
  try{
   context()
   const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}})
   if(session!==token){stream.getTracks().forEach(t=>t.stop());return}
   micStream=stream
   micSource=ctx.createMediaStreamSource(stream)
   micSource.connect(analyser)
   stream.getAudioTracks()[0].onended=()=>{if(session===token)stop()}
   state.mode='mic'
   update()
   toast('麦克风已开启，说话即可驱动口型，不会扩音')
  }catch(e){
   if(token===session){stop();toast('麦克风不可用，请检查设备及浏览器的麦克风权限。')}
  }
 }
 function play(mode){
  if(state.mode===mode){stop();return}
  stop()
  const token=session
  const failed=()=>{if(token===session){stop();toast('音频无法播放，请检查设备音量权限或换用 MP3、WAV 文件。')}}
  try{
   context()
   source.connect(analyser)
   state.mode=mode
   audio.src=mode==='intro'?opening:clip
   audio.onended=()=>{if(session===token)stop()}
   audio.onerror=failed
   audio.play().catch(failed)
   update()
  }catch{failed()}
 }
 function choose(file){
  stop()
  if(clip)URL.revokeObjectURL(clip)
  state.filename=file.name
  clip=URL.createObjectURL(file)
 }
 const reader=createReader({state,stop,update,toast,context,caption,voices})
 function level(ms){
  if(!state.mode||state.mode==='pending')return null
  if(state.mode==='intro')caption(lines.reduce((s,[time,line])=>time<=audio.currentTime?line:s,''))
  if(state.mode==='script'){
   const v=reader.level(ms)
   if(v!==null)return v
  }
  analyser.getFloatTimeDomainData(buffer)
  let power=0
  for(let i=0;i<buffer.length;i++)power+=buffer[i]**2
  const energy=Math.sqrt(power/buffer.length)
  const value=clamp(Math.sqrt(Math.max(0,energy*(state.mode==='mic'?state.gain:1)-.005))*2.9)
  if(state.mode==='mic'&&document.getElementById('mic'))document.getElementById('mic').style.setProperty('--vol',3+value*9+'px')
  return value
 }
 return {state,play,mic,stop,level,choose,reader,speak:reader.start}
}
