// Runs in a dedicated child process. Keep relative paths for non-ASCII Windows directories.
const { OfflineTts }=require('sherpa-onnx-node')
let engine
process.parentPort.on('message',({data:{id,text,sid,rate}})=>{
 try{
  engine??=new OfflineTts({
   model:{kokoro:{model:'model.onnx',voices:'voices.bin',tokens:'tokens.txt',
    lexicon:'lexicon-zh.txt,lexicon-us-en.txt'},provider:'cpu',numThreads:2,debug:false},
   ruleFsts:'date-zh.fst,phone-zh.fst,number-zh.fst',maxNumSentences:1
  })
  const audio=engine.generate({text,sid,speed:rate,enableExternalBuffer:false})
  if(!audio.samples.length)throw Error('No samples')
  process.parentPort.postMessage({id,samples:Float32Array.from(audio.samples)})
 }catch(err){process.parentPort.postMessage({id,error:String(err)})}
})
