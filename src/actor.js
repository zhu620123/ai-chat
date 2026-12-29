import { Live2DWebGLRenderer } from '../vendor/src/engine/webglRenderer'
import { Live2DPhysicsEngine } from '../vendor/src/engine/physics'
import { createDefaultParams } from '../vendor/src/types/live2d'
import { parseRigManifest } from '../vendor/src/characters/parseRig'
import rig from '../public/astra/rig.json'
import pack from '../public/astra/pack.json'

export const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(n,max))
export const stage={zoom:1,x:0,y:0,follow:true,animation:true,expression:0,action:0,start:0,face:null,lookX:0,lookY:0,lookAt:-100}
export const perform=id=>{stage.action=id;stage.start=performance.now()/1000}
export const reset=()=>Object.assign(stage,{zoom:1,x:0,y:0})
export const zoom=f=>stage.zoom=clamp(stage.zoom*f,.31,1.85)
const physics=new Live2DPhysicsEngine()
const config={enabled:true,hairStiffness:1,hairDamping:1,eyeJellyIntensity:.66,clothIntensity:1,earBounce:1,bustIntensity:0,bustSoftness:1,breathEnabled:true,breathSpeed:.82,breathAmp:.9,autoBlink:true,blinkInterval:3.6,ledPulse:false}
const {sin,cos,PI}=Math
function pose(t,voice){
 const {animation,face,action,expression}=stage
 const look=stage.follow?clamp(4-(t-stage.lookAt)):0
 const lx=look*stage.lookX,ly=look*stage.lookY
 const p=createDefaultParams()
 let x=lx*10,y=ly*7,z=-3*lx,bx=0,by=0,bz=0,open=1,smile=.32,blush=.12,star=0,cheer=0,brow=0,lip=0,pout=0,wink=0
 if(animation){
  x+=sin(.77*t)*3+sin(t*1.53)*.9
  y+=cos(1.4*t)*1.6+sin(.61*t)*1.8
  z+=sin(.87*t)*2.3
  bx=1.7*sin(.78*t-.4);bz=1.15*sin(.72*t+.4)
 }
 if(face){
  x=face.x;y=face.y;z=face.z;bx=x*.21;bz=z*.18
  smile+=face.smile*.65;brow=face.brow;pout=face.pout
 }
 switch(expression){
  case 1:open=.06;smile=1;cheer=1;blush=.65;brow=.4;lip=.21;break
  case 2:star=1;open=1.16;smile=1;blush=.68;lip=.23;brow=.7;break
  case 3:open=1.22;smile=-.25;lip=.65;pout=.5;brow=.94;break
  case 4:smile=-.86;open=.82;blush=.85;brow=-.62;p.ParamBrowLAngle=p.ParamBrowRAngle=-.86;p.ParamCheekPuff=.7;break
  case 6:open=.86;smile=.04;z+=7;brow=.43;x-=6;y+=4;break
  case 7:open=.94;smile=.05;brow=-.22;p.ParamBrowLAngle=p.ParamBrowRAngle=-.32;break
  case 8:open=1.12;smile=.85;blush=.42;brow=.38;break
  case 5:open=.8;smile=.65;blush=1;z+=6;y-=7;break
 }
 const phase=clamp((t-stage.start)/2)
 const amp=sin(phase*PI)**2, wave=sin(phase*PI*4)
 switch(action){
 case 1:y-=amp*21;by-=8*amp;open*=1-amp;bz*=1-amp;break
 case 2:y+=amp*wave*16;break
 case 3:x+=amp*wave*23;z+=amp*wave*6;break
 case 4:wink=clamp(amp*2);z+=amp*10;blush+=.75*amp;smile+=amp*.6;break
 case 5:z-=amp*14;x+=amp*7;bz-=amp*4;brow+=amp*.49;break
 case 7:x-=23*amp;z-=amp*4;bx-=amp*6;break
 case 6:bz+=amp*wave*7;x-=wave*amp*11;cheer=amp;smile+=.5*amp;star=amp;p.ParamBodyPosY=Math.abs(wave)*amp*.5;p.ParamArmL=p.ParamArmR=amp*.7;break
 }
 if(voice!==null){lip=voice;if(animation){y+=1.5*sin(5*t);brow+=.2*voice}}
 else if(face)lip=face.jaw
 Object.assign(p,{ParamAngleX:x,ParamAngleY:y,ParamAngleZ:z,ParamBodyAngleX:bx,ParamBodyAngleY:by,ParamBodyAngleZ:bz,
 ParamEyeLOpen:open*(face?.left??1),ParamEyeROpen:open*(face?.right??1)*(1-wink),
 ParamEyeLSmile:cheer,ParamEyeRSmile:Math.max(cheer,wink),ParamEyeBallX:face?0:action===7?-amp:lx*.75,ParamEyeBallY:face?0:ly*.66,
 ParamMouthOpenY:clamp(lip),ParamMouthForm:clamp(smile,-1),ParamMouthFunnel:pout,ParamCheek:clamp(blush),ParamEyeStarry:star,ParamBrowLY:brow,ParamBrowRY:brow})
 return p
}
export async function initActor(canvas,level){
 const data=parseRigManifest(rig,'astra',{assetBaseUrl:'./astra'})
 if(window.assets)for(const part of data.parts)part.src=window.assets[part.src.replace(/^\.\//,'')]
 const renderer=new Live2DWebGLRenderer(canvas,{onContextRestored:()=>renderer.loadRig(data,pack.render)})
 await renderer.loadRig(data,pack.render)
 const current=createDefaultParams()
 let last=0
 function tick(ms){
  const dt=Math.min(.05,(ms-last)/1000)
  last=ms
  const voice=level(ms)
  if(stage.sleep){requestAnimationFrame(tick);return}
  const p=pose(ms/1000,voice)
  for(const key in p)current[key]+=(p[key]-current[key])*(1-Math.exp(-dt*(key.includes('Mouth')?30:key.includes('Eye')?19:10)))
  config.breathEnabled=stage.animation
  const state=physics.update(dt,current,config,!stage.face)
  const w=canvas.clientWidth,h=canvas.clientHeight
  const deck=document.body.classList.contains('withDeck')
  const mobile=w/h<.82
  const host=canvas.dataset.host
  const scale=host?(host==='float'?Math.min(h/1050,w/760):Math.min(h/745,w/485))*stage.zoom:(deck?Math.min(h/1050,w/710):Math.min(h/(mobile?923:835),w/468))*stage.zoom
  const aimY=host?h*(host==='float'?.34:.435):h*(deck?(innerWidth<=innerHeight&&!document.body.classList.contains('pure')?.34:.46):mobile?.431:.43)
  const dy=aimY+(1152-554)*scale+stage.y*h
  renderer.render(state,{zoom:scale/Math.min(w/1728,h/2304),panX:stage.x*2,panY:1-2*dy/h,head9AxisEnabled:true,backgroundStyle:'transparent'})
  requestAnimationFrame(tick)
 }
 tick(performance.now())
}
