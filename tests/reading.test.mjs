import test from 'node:test'
import assert from 'node:assert/strict'
import {parseScript,mood} from '../src/cues.mjs'
import {build} from 'esbuild'

test('Stage directions are silent and the audience pause is a separate step',()=>{
 assert.deepEqual(parseScript('【思考】【歪头】你知道吗？【等回答】\n【点头】谢谢！【停顿】'),[
  {text:'你知道吗？',tags:['思考','歪头']},
  {text:'',tags:['等回答']},
  {text:'谢谢！',tags:['点头']},
  {text:'',tags:['停顿']}
 ])
 assert.deepEqual(mood('下一步会怎样？',0),['思考','歪头'])
 assert.deepEqual(mood('感谢大家！',0),['开心','鞠躬'])
})
test('Narration preserves unrecognized brackets, decimals and long text',()=>{
 const line='【实验数据】今天的温度是22.5度。'+'中文'.repeat(55)+'。'
 const parts=parseScript(line)
 assert.equal(parts.map(p=>p.text).join(''),line)
 assert.ok(parts.every(p=>p.text.length<=33))
})
test('Pausing a local reading preserves audio offset and manual response gates progression',async()=>{
 const {outputFiles}=await build({entryPoints:['src/reader.js'],bundle:true,format:'esm',write:false})
 const {createReader}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
 globalThis.location={href:'https://localhost/'}
 globalThis.window={speechSynthesis:null}
 globalThis.Worker=class {postMessage({id}){queueMicrotask(()=>this.onmessage({data:{id,samples:Float32Array.of(0,.8,.3)}}))}}
 let node,ended=false,line
 const state={mode:'',voice:'local',script:'猜一猜？【等回答】谢谢！',rate:1}
 const ctx={currentTime:0,createBuffer(){return {copyToChannel(){},duration:5}},
 createBufferSource(){return node={connect(){},stop(){},disconnect(){},start(_,at){this.at=at}}}}
 const stop=()=>{if(state.mode)reader.end();state.mode=''}
 const reader=createReader({state,stop,update:()=>{},toast:assert.fail,context:()=>({ctx}),caption:s=>line=s})
 const tick=()=>new Promise(resolve=>setImmediate(resolve))
 reader.onFinish=()=>ended=true
 reader.start()
 await tick()
 assert.equal(line,'猜一猜？')
 ctx.currentTime=1.3
 reader.pause()
 assert.equal(state.paused,true)
 reader.pause()
 await tick()
 assert.equal(node.at,1.3)
 node.onended()
 assert.equal(state.waiting,true)
 assert.equal(ended,false)
 reader.pause()
 await tick()
 assert.equal(line,'谢谢！')
 node.onended()
 assert.equal(ended,true)
 assert.equal(state.mode,'')
})
