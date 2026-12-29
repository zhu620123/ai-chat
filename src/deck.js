import JSZip from 'jszip'

function paragraphs(xml,notes){
 if(!xml)return ''
 const doc=new DOMParser().parseFromString(xml,'application/xml')
 const all=(root,tag)=>Array.from(root.getElementsByTagNameNS('*',tag))
 const roots=notes?all(doc,'sp').filter(el=>all(el,'ph')[0]?.getAttribute('type')==='body'):[doc]
 return roots.flatMap(root=>all(root,'p').map(p=>all(p,'t').map(el=>el.textContent).join('').trim())).filter(Boolean).join('\n')
}
async function readDeck(file){
 const mod=await import(window.assets?.['ppt.mjs']||'./ppt.mjs')
 const buffer=await file.arrayBuffer()
 const files=await mod.parseZip(buffer,mod.RECOMMENDED_ZIP_LIMITS)
 const pres=mod.buildPresentation(files,{lazySlides:true})
 const zip=await JSZip.loadAsync(buffer)
 const slides=pres.slides.filter(s=>!s.hidden)
 if(!slides.length)throw Error('empty')
 const pages=[]
 for(const s of slides){
  const rel=[...s.rels.values()].find(r=>r.type.endsWith('/notesSlide')&&r.targetMode!=='External')
  let notes=''
  if(rel){
   const path=new URL(rel.target,'https://local.invalid/'+s.slidePath).pathname.slice(1)
   const entry=zip.file(path)||zip.file(rel.target)
   if(entry)notes=paragraphs(await entry.async('string'),true)
  }
  const text=paragraphs(files.slides.get(s.slidePath),false)
  pages.push({slide:s,text,notes,script:notes||text,source:notes?'演讲者备注':text?'页面文字':'空白讲稿'})
 }
 return {pages,render:i=>mod.renderSlide(pres,pages[i].slide,{externalMedia:'block',pdfjs:false})}
}
export function deckController(voice,toast,change){
 const $=id=>document.getElementById(id)
 const container=$('slide'),state=voice.state
 let deck=null,handle=null,pos=0,plain='',rev=0
 const api={open,exit,nav,edit,
  exportScripts:()=>deck.pages.map(p=>p.script).join('\n---\n'),
  importScripts(text){
   const parts=text.split(/\r?\n---\r?\n/)
   if(parts.length!==api.count){toast('讲稿页数与 PPT 不符，请检查分页符。');return false}
   voice.stop()
   deck.pages.forEach((page,i)=>{page.script=parts[i];page.source='自编讲稿'})
   state.script=api.current.script
   change()
   return true
  },auto:false,get active(){return !!deck},get current(){return deck?.pages[pos]},get page(){return pos+1},get count(){return deck?.pages.length||0}}
 function fit(){
  if(!handle)return
  const el=handle.element
  const scale=Math.min(container.clientWidth/el.offsetWidth,container.clientHeight/el.offsetHeight)
  el.style.transform='translate(-50%,-50%) scale('+scale+')'
 }
 new ResizeObserver(fit).observe(container)
 function draw(){
  handle?.dispose()
  handle=deck.render(pos)
  const el=handle.element
  Object.assign(el.style,{position:'absolute',top:'50%',left:'50%',transformOrigin:'center'})
  container.replaceChildren(el)
  fit()
  $('pageNumber').textContent=api.page+' / '+api.count
  $('pageBack').disabled=pos===0
  $('pageNext').disabled=pos+1===api.count
  state.script=api.current.script
  change(false)
 }
 function edit(text){
  state.script=text
  if(deck){api.current.script=text;api.current.source='自编讲稿'}
 }
 function nav(delta,play=false){
  if(!deck||pos+delta<0||pos+delta>=api.count)return
  voice.stop()
  pos+=delta
  draw()
  if(play){
   if(state.script.trim())voice.speak()
   else toast('本页没有可朗读的内容，请填写台本或手动翻页。')
  }
 }
 async function open(file){
  if(!file)return
  const ticket=++rev
  toast('正在本机读取幻灯片…',20000)
  try{
   const next=await readDeck(file)
   if(ticket!==rev)return
   if(deck&&deck.pages.some(p=>p.source==='自编讲稿')&&!confirm('更换演示文稿会清除这份 PPT 的临时讲稿。继续吗？'))return toast('保留了原来的讲稿')
   voice.stop()
   if(!deck)plain=state.script
   deck=next;pos=0
   document.body.classList.add('withDeck')
   change(true)
   draw()
   toast('已载入 '+api.count+' 页，'+deck.pages.filter(p=>p.notes).length+' 页带有演讲者备注')
  }catch(err){
   console.warn(err)
   toast('无法读取这份文件，请用 PowerPoint 另存为未加密的 .pptx 后再试。',4300)
  }
 }
 function exit(){
  if(!deck)return
  if(deck.pages.some(p=>p.source==='自编讲稿')&&!confirm('退出后将清除本次 PPT 的临时讲稿。确认退出吗？'))return
  rev++
  voice.stop()
  document.body.classList.remove('withDeck')
  handle?.dispose();handle=null
  container.replaceChildren()
  state.script=plain;deck=null
  change(true)
 }
 voice.reader.onFinish=()=>{
  if(deck&&api.auto&&pos+1<api.count)nav(1,true)
 }
 $('pageBack').onclick=()=>nav(-1)
 $('pageNext').onclick=()=>nav(1)
 $('leaveDeck').onclick=exit
 return api
}
