import {stage,clamp} from './actor'
const video=document.querySelector('video')
let model,loading,token=0,detected=false
async function init(){
 const {FaceLandmarker,FilesetResolver}=await import(window.assets?.['vision/vision.mjs']||'./vision/vision.mjs')
 const files=await FilesetResolver.forVisionTasks('vision')
 if(window.assets){
  files.wasmLoaderPath=window.assets[files.wasmLoaderPath]
  files.wasmBinaryPath=window.assets[files.wasmBinaryPath]
 }
 const baseOptions={modelAssetPath:window.assets?.['vision/face.task']||'vision/face.task',delegate:'CPU'}
 return FaceLandmarker.createFromOptions(files,{baseOptions,runningMode:'VIDEO',numFaces:1,outputFaceBlendshapes:true,outputFacialTransformationMatrixes:true})
}
export function camera(update,toast){
 let active=false
 function stop(){
  token++
  active=detected=false
  stage.face=null
  video.srcObject?.getTracks().forEach(t=>t.stop())
  video.srcObject=null
  update()
 }
 async function toggle(){
  if(active)return stop()
  active=true
  const id=++token
  update()
  try{
   const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:480},height:{ideal:360}},audio:false})
   if(id!==token){stream.getTracks().forEach(t=>t.stop());return}
   video.srcObject=stream
   stream.getTracks()[0].onended=()=>{if(id===token)stop()}
   await video.play()
   if(id!==token)return
   if(!model)toast('正在加载本机面捕，请稍候…',5000)
   model=await (loading??=init())
   if(id!==token)return
   toast('面捕已开启，请正对镜头')
   let last=0,found=0,prev=-1
   function read(t){
    if(id!==token)return
    if(t-last>=56&&video.readyState>=2&&video.currentTime!==prev){
     last=t;prev=video.currentTime
     try{
      const r=model.detectForVideo(video,t)
      const m=r.facialTransformationMatrixes[0]?.data
      if(m){
       const b=Object.fromEntries(r.faceBlendshapes[0].categories.map(c=>[c.categoryName,c.score]))
       const angle=v=>clamp(Math.asin(clamp(v,-1))*57.3,-27,27)
       stage.face={x:-angle(m[8]),y:angle(m[9]),z:angle(m[1]),jaw:clamp(b.jawOpen*2.35-.03),pout:b.mouthPucker,smile:b.mouthSmileLeft+b.mouthSmileRight,brow:b.browInnerUp-b.browDownLeft,left:clamp(1.08-b.eyeBlinkLeft*1.4),right:clamp(1.08-b.eyeBlinkRight*1.4)}
       found=t
      }else if(t-found>440)stage.face=null
      if(detected!==!!stage.face){detected=!!stage.face;update()}
     }catch(e){console.error(e);stop();toast('面捕已中断，请关闭其他使用摄像头的应用再试。');return}
    }
    requestAnimationFrame(read)
   }
   requestAnimationFrame(read)
  }catch(e){
   if(id!==token)return
   loading=null
   const failed=!!video.srcObject
   stop()
   toast(failed?'无法加载面捕模型，请确认浏览器支持 WebAssembly。':'摄像头不可用，请检查设备及摄像头权限。',4300)
  }
 }
 return {toggle,stop,get active(){return active},get detected(){return detected}}
}
