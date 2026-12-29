// Run synchronously in Electron's dedicated speech process, rooted at kokoro/.
// Only a bundled synthetic reference is used. No user audio is captured.
const {OfflineTts,GenerationConfig}=require('sherpa-onnx-node')
const {readFileSync}=require('node:fs')
// Electron forbids native external buffers. Copy the bundled 24 kHz PCM16
// mono reference into a JS-owned array before invoking the native model.
function loadPrompt(){
 const wav=readFileSync(prefix+'star.wav')
 if(wav.toString('ascii',0,4)!=='RIFF'||wav.readUInt16LE(20)!==1||wav.readUInt16LE(22)!==1||wav.readUInt32LE(24)!==24000||wav.readUInt16LE(34)!==16)throw Error('Invalid prompt')
 for(let offset=12;offset+8<=wav.length;){
  const size=wav.readUInt32LE(offset+4)
  if(wav.toString('ascii',offset,offset+4)==='data'&&offset+8+size<=wav.length){
   const samples=new Float32Array(size/2)
   for(let i=0;i<samples.length;i++)samples[i]=wav.readInt16LE(offset+8+i*2)/32768
   return {samples,sampleRate:24000}
  }
  offset+=8+size+(size%2)
 }
 throw Error('Missing prompt audio')
}
const prefix='../zipvoice/'
let classic,natural,reference
function synthesize(text,sid,rate){
 if(sid===31){
  reference??=loadPrompt()
  natural??=new OfflineTts({
   model:{zipvoice:{
    tokens:prefix+'tokens.txt',lexicon:prefix+'lexicon.txt',encoder:prefix+'encoder.onnx',
    decoder:prefix+'decoder.onnx',vocoder:prefix+'vocos_24khz.onnx'
   },numThreads:2,provider:'cpu',debug:false},maxNumSentences:1
  })
  // Keep each planned phrase together. Splitting at every comma restarts the melody.
  const generationConfig=new GenerationConfig({
   referenceAudio:reference.samples,referenceSampleRate:reference.sampleRate,
   referenceText:'大家好，欢迎来到云端直播间！我是今天的主持人，星澜。看，第一颗流星已经划过天空了。',
   speed:(text.length<8?.89:.94)*rate,numSteps:4,
   extra:{min_words_in_sentence:80,max_words_in_sentence:96}
  })
  return natural.generate({text,generationConfig,enableExternalBuffer:false})
 }
 classic??=new OfflineTts({
  model:{kokoro:{model:'model.onnx',voices:'voices.bin',tokens:'tokens.txt',
   lexicon:'lexicon-zh.txt,lexicon-us-en.txt'},provider:'cpu',numThreads:2,debug:false},
  ruleFsts:'date-zh.fst,phone-zh.fst,number-zh.fst',maxNumSentences:1
 })
 return classic.generate({text,sid,speed:rate,enableExternalBuffer:false})
}
process.parentPort.on('message',({data:{id,text,sid,rate}})=>{
 try{
  const audio=synthesize(text,sid,rate)
  if(audio.sampleRate!==24000||!audio.samples.length)throw Error('Invalid audio')
  process.parentPort.postMessage({id,samples:Float32Array.from(audio.samples)})
 }catch(err){process.parentPort.postMessage({id,error:String(err)})}
})
