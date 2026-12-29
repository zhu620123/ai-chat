import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import * as pe from 'resedit'
import pngToIco from 'png-to-ico'
import './build-host.mjs'
const [input,output]=process.argv.slice(2)
if(!input||!output||fs.existsSync(output))throw Error('Specify an input and a fresh output directory')
const src=path.resolve(input),out=path.resolve(output),app=out+'/resources/app'
const copy=(a,b)=>fs.cpSync(a,b,{recursive:true})
fs.mkdirSync(app,{recursive:true})
for(const file of fs.readdirSync(src+'/win')){
 if(['electron.exe','resources','locales'].includes(file))continue
 copy(src+'/win/'+file,out+'/'+file)
}
for(const f of ['en-US','zh-CN','zh-TW'])copy(src+'/win/locales/'+f+'.pak',out+'/locales/'+f+'.pak')
const exe=pe.NtExecutable.from(fs.readFileSync(src+'/win/electron.exe'))
const res=pe.NtExecutableResource.from(exe)
const ico=pe.Data.IconFile.from(await pngToIco('public/astra/avatar.png'))
for(const e of pe.Resource.IconGroupEntry.fromEntries(res.entries)){
 pe.Resource.IconGroupEntry.replaceIconsForResource(res.entries,e.id,e.lang,ico.icons.map(i=>i.data))
}
for(const v of pe.Resource.VersionInfo.fromEntries(res.entries)){
 v.setFileVersion(3,1,0,0,1033)
 v.setProductVersion(3,1,0,0,1033)
 v.setStringValues({lang:1033,codepage:1200},{FileDescription:'星澜 · 悬浮主持台',ProductName:'Astra Host',InternalName:'Astra',OriginalFilename:'Astra.exe',CompanyName:'Astra Host'})
 v.outputToResourceEntries(res.entries)
}
res.outputResource(exe)
fs.writeFileSync(out+'/Astra.exe',Buffer.from(exe.generate()))
for(const file of ['main.cjs','tts.cjs','preload.cjs','package.json','Sherpa-LICENSE.txt','ORT-LICENSE.txt'])copy('desktop/'+file,app+'/'+file)
for(const file of ['host.html','host.js','host.css'])copy('dist/'+file,app+'/'+file)
copy('public/astra',app+'/astra')
copy('vendor/LICENSE',app+'/AGPL.txt')
copy('node_modules/lucide-static/LICENSE',app+'/Lucide.txt')
copy(src+'/node_modules/sherpa-onnx-node',app+'/node_modules/sherpa-onnx-node')
copy(src+'/winaddon/package',app+'/node_modules/sherpa-onnx-win-x64')
const zipvoice=src+'/sherpa-onnx-zipvoice-distill-fp32-zh-en-emilia/'
for(const f of ['encoder.onnx','decoder.onnx','lexicon.txt','tokens.txt'])copy(zipvoice+f,app+'/zipvoice/'+f)
copy(src+'/vocos_24khz.onnx',app+'/zipvoice/vocos_24khz.onnx')
for(const f of ['star.wav','Vocos-LICENSE.txt','ZipVoice-NOTICE.txt'])copy('desktop/'+f,app+'/zipvoice/'+f)
for(const f of ['LICENSE','README.md','model.onnx','tokens.txt','voices.bin','lexicon-zh.txt','lexicon-us-en.txt','number-zh.fst','phone-zh.fst','date-zh.fst']){
 copy(src+'/kokoro-multi-lang-v1_1/'+f,app+'/kokoro/'+f)
}
fs.writeFileSync(out+'/使用说明.txt','\ufeff'+fs.readFileSync('desktop/Guide.txt','utf8').replaceAll('\n','\r\n'))
execFileSync('zip',['-qr',app+'/source.zip','src/actor.js','src/host','src/cues.mjs','desktop','tests/host.test.mjs','vendor','build-host.mjs','package-win.mjs','package.json','package-lock.json'])
