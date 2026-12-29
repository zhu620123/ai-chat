import fs from 'node:fs'
import {build} from 'esbuild'
import {execFileSync} from 'node:child_process'
const copy=fs.cpSync, read=f=>fs.readFileSync(f,'utf8')
const icons=Object.fromEntries('smile drama image mic mic-off scan-face scroll-text audio-lines settings maximize minimize eye-off eye plus minus scan crosshair play square x upload sparkles check rotate-ccw circle-help heart star angry moon laugh hand-heart party-popper move-horizontal move-vertical rabbit music-2 pause focus volume-2 file-audio cloud sun user-round badge-info video circle-stop radio waves presentation notebook-pen chevron-left chevron-right step-forward step-back download hand lightbulb brain message-circle-question book-open ellipsis mouse-pointer-click file-text timer list-checks wand-sparkles panel-right-close panel-left-close pointer arrow-right rotate-cw'.split(' ').map(name=>[name,read('node_modules/lucide-static/icons/'+name+'.svg').slice(read('node_modules/lucide-static/icons/'+name+'.svg').indexOf('<svg'))]))
copy('public','dist',{recursive:true})
copy('node_modules/lucide-static/LICENSE','dist/Lucide.txt')
copy('vendor/LICENSE','dist/AGPL.txt')
copy('node_modules/@mediapipe/tasks-vision/wasm','dist/vision',{recursive:true})
copy('node_modules/@mediapipe/tasks-vision/vision_bundle.mjs','dist/vision/vision.mjs')
await build({entryPoints:['src/main.js'],bundle:true,define:{ICONS:JSON.stringify(icons)},outfile:'dist/app.js',target:'es2021'})
const ort='node_modules/onnxruntime-web/dist/'
copy(ort+'ort.wasm.min.mjs','dist/voice/ort.mjs')
for(const ext of ['wasm','mjs'])copy(ort+'ort-wasm-simd-threaded.'+ext,'dist/voice/kernel.'+ext)
const ppt='node_modules/@aiden0z/pptx-renderer/'
copy(ppt+'dist/aiden0z-pptx-renderer.browser.es.js','dist/ppt.mjs')
const notices=[ppt+'LICENSE',ppt+'THIRD_PARTY_NOTICES.md',...fs.readdirSync(ppt+'licenses').map(f=>ppt+'licenses/'+f),'node_modules/pinyin-pro/LICENSE','node_modules/jszip/LICENSE.markdown','node_modules/echarts/LICENSE','node_modules/zrender/LICENSE']
fs.writeFileSync('dist/NOTICE.txt',notices.map(f=>f+'\n'+read(f)).join('\n\n'))
await build({entryPoints:['src/speech-worker.js'],bundle:true,format:'esm',outfile:'dist/voice/reader.mjs',target:'es2021'})
copy('src/style.css','dist/style.css')
copy('src/index.html','dist/index.html')
await import('./build-host.mjs')
execFileSync('zip',['-q','-r','dist/source.zip','src','public','vendor','package.json','package-lock.json','build.mjs','build-host.mjs','package-win.mjs','desktop','portable.mjs','tests','README.md'])
