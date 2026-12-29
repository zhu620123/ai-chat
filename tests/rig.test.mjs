import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {build} from 'esbuild'
const result=await build({stdin:{contents:`
export {parseRigManifest} from './vendor/src/characters/parseRig'
export {createDefaultParams} from './vendor/src/types/live2d'
export {Live2DPhysicsEngine} from './vendor/src/engine/physics'
`,resolveDir:process.cwd()},bundle:true,format:'esm',write:false})
const {parseRigManifest,createDefaultParams,Live2DPhysicsEngine}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'))
test('All Astra textures and clip targets are available offline',()=>{
 const raw=JSON.parse(fs.readFileSync('public/astra/rig.json'))
 const rig=parseRigManifest(raw,'astra',{assetBaseUrl:'./astra'})
 const ids=new Set(rig.parts.map(p=>p.id))
 assert.equal(ids.size,78)
 assert.ok(rig.head9Axis)
 for(const p of rig.parts){
  if(p.clipBy)assert.ok(ids.has(p.clipBy),p.id)
  const buf=fs.readFileSync('public/'+p.src)
  assert.equal(buf.subarray(1,4).toString(),'PNG',p.src)
 }
})
test('Physics produces finite values when turning and speaking',()=>{
 const engine=new Live2DPhysicsEngine()
 const p=createDefaultParams()
 const config={enabled:true,hairStiffness:1,hairDamping:1,eyeJellyIntensity:.66,clothIntensity:1,earBounce:1,bustIntensity:0,bustSoftness:1,breathEnabled:true,breathSpeed:.82,breathAmp:.9,autoBlink:true,blinkInterval:3.6,ledPulse:false}
 for(let i=0;i<600;i++){
  p.ParamAngleX=Math.sin(i/18)*22
  p.ParamMouthOpenY=Math.abs(Math.sin(i/5))
  assert.ok(Object.values(engine.update(1/60,p,config,true)).every(Number.isFinite))
 }
})
