import {build} from 'esbuild'
import {readFileSync as read,cpSync as copy,mkdirSync} from 'node:fs'
const icons=Object.fromEntries('circle-help file-input download picture-in-picture-2 clipboard-paste plus smile-plus minus headphones audio-waveform refresh-cw rotate-ccw step-back pause square play x scissors chevron-up chevron-down trash-2'.split(' ').map(id=>{
 const svg=read('node_modules/lucide-static/icons/'+id+'.svg','utf8')
 return [id,svg.slice(svg.indexOf('<svg'))]
}))
mkdirSync('dist',{recursive:true})
await build({entryPoints:['src/host/main.js'],bundle:true,define:{ICONS:JSON.stringify(icons)},outfile:'dist/host.js',target:'es2021'})
copy('src/host/index.html','dist/host.html')
copy('src/host/style.css','dist/host.css')
