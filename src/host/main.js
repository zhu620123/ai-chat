import {HOST} from './mandarin.mjs'
import {initActor,stage,perform,clamp} from '../actor'
import {expressions,actions} from '../cues.mjs'
import {nextIndex,splitScript,plan} from './segments.mjs'
import {player,prepare,erase,cached} from './voice'
const $=id=>document.getElementById(id)
const api=window.astra,canvas=$('actor'),body=document.body
const floating=!!api&&location.search.includes('overlay=1')
const key='astra:host:3'
const example=['【点头】大家好，我是星澜。欢迎来到今天的分享！','【看屏幕】请看这张图。你觉得，接下来会发生什么？','【星星眼】谢谢大家的回答！接下来，就让我们一起揭晓答案吧。']
let lines=example.slice(),next=0,last=-1,selected=0,size=400,ready=false,working=false,preparing=false
let timer,token=0,revision=0,activity='idle',current=-1,active=false,lip=null,lastFrame=0
let speed=1,sid=api?HOST:0
const available=new Set()
const sound=player(cue,finish)
function toast(text){$('toast').hidden=false;$('toast').textContent=text;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,3800)}
function cue({expression=0,action=0}={}){
 stage.expression=expression
 perform(action)
 if(!floating&&active)api?.pose({expression,action})
}
function level(ms){
 if(floating)return lip
 const v=sound.level()
 if(active&&ms-lastFrame>=32){
  api?.pose({lip:v})
  lastFrame=ms
 }
 return v
}
function actor(){
 canvas.dataset.host=floating?'float':'edit'
 stage.zoom=floating?1.03:1
 initActor(canvas,level).then(()=>{
  ready=true
  if(floating)api.ready()
  else update()
 }).catch(error=>{
  console.error(error)
  if(floating)api.action('overlayError')
  else{$('badge').textContent='未能加载';toast('请确认已解压全部文件，且设备支持 WebGL 2。')}
 })
}
function overlay(){
 body.classList.add('overlay')
 api.onPose(p=>{
  if('lip'in p)lip=p.lip
  else cue(p)
 })
 let start=null,dragging=false
 canvas.onpointerdown=e=>{
  if(e.button!==0)return
  canvas.setPointerCapture(e.pointerId)
  start=[e.screenX,e.screenY]
  api.drag(true)
 }
 canvas.onpointermove=e=>{
  if(start&&Math.hypot(e.screenX-start[0],e.screenY-start[1])>5)dragging=true
 }
 canvas.onpointerup=e=>{
  if(e.button!==0||!start)return
  api.drag(false)
  if(!dragging&&Math.hypot(e.screenX-start[0],e.screenY-start[1])<6)api.action('next')
  start=null;dragging=false
 }
 canvas.onpointercancel=()=>{api.drag(false);start=null;dragging=false}
 canvas.oncontextmenu=e=>{e.preventDefault();api.context()}
 canvas.onwheel=e=>api.resize(e.deltaY<0?24:-24)
 actor()
}
function persist(){
 try{
  localStorage.setItem(key,JSON.stringify({lines,sid,speed,size,voiceVersion:1}))
  $('saved').textContent='已存本机'
 }catch{$('saved').textContent='请导出保存'}
}
function recover(){
 try{
  const s=JSON.parse(localStorage.getItem(key))
  if(s&&s.lines.length&&s.lines.every(x=>typeof x==='string')){
   lines=s.lines
   sid=api&&s.voiceVersion===1&&[HOST,3,12,24].includes(s.sid)?s.sid:sid
   speed=clamp(+s.speed||1,.8,1.25)
   size=clamp(+s.size||400,190,850)
  }
 }catch{}
}
async function restoreReady(){
 const id=revision
 for(const text of new Set(lines)){
  if(id!==revision)return
  if(await cached(text,sid,speed)&&id===revision)available.add(text)
 }
 if(id===revision)update()
}
function update(){
 const count=lines.length
 const idx=nextIndex(lines,next,sid===HOST)
 const playing=activity==='playing'
 const busy=activity!=='idle'
 const paused=activity==='paused'
 const label=activity==='waiting'?'正在合成':paused?'已暂停':'正在朗读'
 $('count').textContent=count+' 段'
 $('badge').textContent=!ready?'载入中':busy?label:'待机中'
 $('status').textContent=busy?label+' · 第 '+(current+1)+' 段':idx<count?'待播 · 第 '+(idx+1)+' / '+count+' 段':'已到末尾'
 $('summary').textContent=busy?lines[current]:idx<count?lines[idx]:'点击回到第一段，可重新开始'
 $('pause').disabled=!playing&&!paused
 $('pause').innerHTML=ICONS[paused?'play':'pause']
 $('stop').disabled=!busy
 $('replay').disabled=last<0
 $('next').disabled=idx===count
 $('next').querySelector('span').textContent=idx===count?'播完了':next===0?'播放第一段':'播放下一段'
 const all=lines.filter(s=>plan(s,sid===HOST).some(p=>p.text))
 const n=all.filter(s=>available.has(s)).length
 const total=all.length
 $('warm').disabled=!total
 $('warm').classList.toggle('preparing',preparing)
 $('warm').querySelector('span').textContent=preparing?'取消合成 · '+n+' / '+total:'提前合成全部'
 $('warmHint').textContent=preparing?'本机合成中，请稍候 · 可随时取消':
  n?'已备好 '+n+' / '+total+' 段'+(n===total?' · 现场可直接播放':' · 继续合成剩余台词'):
  sid===HOST?'自然声首次合成较慢，建议上台前提前合成。':'提前合成后，现场点击就能播。'
 $('test').disabled=!lines[selected]?.trim()
 $('retake').hidden=sid!==HOST
 $('retake').disabled=busy||preparing||!available.has(lines[selected])
 for(const [i,card] of Array.from($('cards').children).entries()){
  const here=busy?i===current:i===idx
  card.classList.toggle('active',here)
  card.querySelector('.lineNo span').textContent=here?(busy?label:'下一段'):available.has(lines[i])?'已合成':''
 }
}
function finish(){
 ++token
 sound.stop();activity='idle';current=-1
 cue()
 update()
}
function invalidate(clear=false){
 revision++
 preparing=false
 if(clear)available.clear()
 if(activity!=='idle')finish()
 persist()
}
function restart(){
 finish()
 next=0;last=-1
 update()
}
function scroll(i){
 const card=$('cards').children[i]
 if(card)card.scrollIntoView({block:'nearest',behavior:'smooth'})
}
async function play(i,advance=false,retake=false){
 if(!advance)selected=i
 if(i<0||i>=lines.length||!plan(lines[i],sid===HOST).some(x=>x.text))return toast('请先输入这段台词')
 finish()
 sound.unlock()
 current=i
 if(advance){last=i;next=i+1}
 const call=++token
 activity='waiting'
 update();scroll(i)
 try{
  const result=await prepare(lines[i],sid,speed,()=>token===call,retake)
  if(token!==call)return
  available.add(lines[i])
  sound.play(result);activity='playing';update()
 }catch(e){
  if(call!==token)return
  console.error(e)
  if(advance)next=i
  finish()
  toast('语音合成失败，请确认资源完整，换一段简短中文再试。')
  if(active)api?.return()
 }
}
let when=-1000
function action(type){
 if(type==='next'){
  const t=performance.now()
  if(t-when<280)return
  when=t
  const i=nextIndex(lines,next,sid===HOST)
  if(i<lines.length)play(i,true)
  else if(activity==='idle'){perform(1);api?.pose({expression:8,action:1});toast('已到末尾，请先重置')}
 }else if(type==='stop')finish()
 else if(type==='replay'&&last>=0)play(last)
 else if(type==='reset')restart()
 else if(type==='pause'&&['paused','playing'].includes(activity)){
  sound.pause()
  activity=activity==='paused'?'playing':'paused'
  update()
 }else if(type==='restored'){
  active=false;stage.sleep=false
  $('float').disabled=false;$('float').querySelector('span').textContent='悬浮到桌面'
  if(working)toast('部分全局快捷键已被占用，仍可点击角色或使用右键菜单。')
 }
}
async function warm(){
 if(preparing){++revision;preparing=false;update();return}
 const id=++revision
 preparing=true;update()
 try{
  for(const text of lines){
   if(id!==revision)return
   if(!plan(text,sid===HOST).some(p=>p.text))continue
   await prepare(text,sid,speed,()=>id===revision)
   if(id!==revision)return
   available.add(text);update()
  }
  toast('语音已提前合成，可以开始悬浮了。')
 }catch(e){
  console.error(e)
  toast('合成中断，请检查台词和本地语音资源。')
 }finally{if(id===revision){preparing=false;update()}}
}
function resizeText(el){
 el.style.height='auto'
 el.style.height=Math.min(260,Math.max(44,el.scrollHeight))+'px'
}
function change(data,index){
 lines=data.length?data:[''];selected=clamp(index,0,lines.length-1)
 invalidate();restart();render()
 const el=$('cards').children[selected]?.querySelector('textarea')
 el?.focus({preventScroll:true});scroll(selected)
}
function iconButton(icon,title,handler){
 const b=document.createElement('button')
 b.title=title;b.setAttribute('aria-label',title);b.innerHTML=ICONS[icon];b.onclick=handler
 return b
}
function render(){
 const parent=$('cards')
 parent.replaceChildren()
 lines.forEach((text,i)=>{
  const c=document.createElement('div')
  c.className='card'
  c.innerHTML='<div class="row"><div class="lineNo"><button title="设为下一段"></button><span></span></div><div class="cardTools"></div></div><textarea rows="1" placeholder="在这里输入台词…"></textarea>'
  const num=c.querySelector('button')
  num.textContent=String(i+1).padStart(2,'0')
  num.onclick=()=>{finish();next=selected=i;update()}
  const field=c.querySelector('textarea')
  field.value=text;field.setAttribute('aria-label','第 '+(i+1)+' 段')
  field.onfocus=()=>{selected=i;update()}
  field.oninput=()=>{lines[i]=field.value;resizeText(field);invalidate();next=0;last=-1;update()}
  const split=()=>{
   const at=field.selectionStart
   const list=[...lines]
   list.splice(i,1,field.value.slice(0,at).trimEnd(),field.value.slice(at).trimStart())
   change(list,i+1)
  }
  field.onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();split()}}
  const swap=j=>{
   if(j<0||j>=lines.length)return
   const list=[...lines]
   ;[list[i],list[j]]=[list[j],list[i]]
   change(list,j)
  }
  const tools=c.querySelector('.cardTools')
  tools.append(iconButton('play','试听本段',()=>play(i)),iconButton('scissors','在光标处分段',split),iconButton('chevron-up','上移',()=>swap(i-1)),iconButton('chevron-down','下移',()=>swap(i+1)),iconButton('trash-2','删除这段',()=>{
   if(!field.value||confirm('删除第 '+(i+1)+' 段台词？'))change(lines.filter((_,j)=>i!==j),i)
  }))
  tools.children[2].disabled=i===0
  tools.children[3].disabled=i===lines.length-1
  parent.append(c)
 })
 parent.querySelectorAll('textarea').forEach(resizeText)
 update()
}
const modal=$('popup')
function popup(title,html){
 modal.querySelector('h2').textContent=title
 $('body').innerHTML=html
 modal.showModal()
}
function bulk(value=''){
 popup('批量录入台词','<p>每两段之间空一行，或用独占一行的 --- 隔开。段内换行只停顿，不会跳到下一段。</p><textarea id="long" placeholder="第一段台词…&#10;&#10;第二段台词…"></textarea><div class="row"><button id="append">追加到末尾</button><button id="replace" class="primary">替换全部</button></div>')
 $('long').value=value
 for(const id of ['append','replace'])$(id).onclick=()=>{
  const data=splitScript($('long').value)
  if(!data.length)return $('long').focus()
  const append=id==='append'
  if(!append&&lines.some(s=>s.trim())&&!confirm('用这 '+data.length+' 段新台词替换当前台本？'))return
  modal.close()
  change(append?[...lines,...data]:data,append?lines.length:0)
 }
}
function help(){
 popup('如何使用星澜','<p>桌面版的「星澜 · 自然主持」用 ZipVoice 在本机生成，适合提前排练。选中一段后点试听，建议先试 1.00 ×。如果某段语气不合适，点「重合成」重新生成并替换这一段的缓存，相同句子共用缓存。更改音色或语速后请重新合成。上台前检查人名、数字和多音字。</p><p>每张卡片对应一次点击。点击编号指定下一段。按 Ctrl + Enter 在光标处分段。台本暂存于这台设备，建议再保存一份 TXT。</p><p>上台前先提前合成全部语音。悬浮后可拖动角色、滚轮缩放，右键打开菜单。点击星澜或按 F8 说下一段，正在说话时会切到新段。F7 重播，F9 暂停或继续，F10 返回编辑。</p><p>桌面版可悬浮在 PowerPoint 上，网页版仅能在当前页面排练。编辑器里的格子表示透明区域，不会出现在悬浮窗口。</p><p>星澜 · 仅限个人非商业使用。原案 ZipZipPipe，模型 Sonata1015，渲染使用 LangCore。源码及许可随安装包提供。</p><div class="row"><button id="clearAudio">清除语音缓存</button><button id="ok" class="primary">知道了</button></div>')
 $('ok').onclick=()=>modal.close()
 $('clearAudio').onclick=async()=>{
  if(!confirm('清空当前设备上的预合成缓存？台本会保留。'))return
  invalidate(true);await erase();modal.close();update();toast('语音缓存已清空')
 }
}
async function launch(){
 if(!ready)return toast('正在载入角色，请稍候。')
 if(!lines.some(x=>x.trim()))return toast('请先输入台词')
 if(nextIndex(lines,next,sid===HOST)===lines.length)restart()
 if(!api){
  body.classList.add('rehearse')
  return
 }
 active=true;$('float').disabled=true;$('float').querySelector('span').textContent='启动悬浮中…'
 try{await api.float(size)}
 catch{action('restored');toast('悬浮启动失败，请检查桌面版文件。')}
}
function editor(){
 recover()
 if(!api)$('float').querySelector('span').textContent='排练模式'
 document.querySelectorAll('[data-i]').forEach(el=>el.innerHTML=ICONS[el.dataset.i])
 $('voice').replaceChildren(...(api?[[HOST,'星澜 · 自然主持（离线）'],[12,'清澈 · 普通话'],[3,'轻快 · 普通话'],[24,'沉静 · 普通话']]:[[0,'小雅 · 网页试听']]).map(([id,label])=>new Option(label,id)))
 $('voice').value=String(sid)
 $('rate').value=String(speed);$('speed').textContent=speed.toFixed(2)+' ×'
 $('voice').onchange=e=>{sid=+e.target.value;invalidate(true);restart();restoreReady()}
 $('rate').oninput=e=>{speed=+e.target.value;$('speed').textContent=speed.toFixed(2)+' ×';invalidate(true);restart();restoreReady()}
 for(const name of ['next','reset','replay','pause','stop'])$(name).onclick=()=>action(name)
 $('test').onclick=()=>play(selected)
 $('retake').onclick=()=>play(selected,false,true)
 $('warm').onclick=warm
 $('float').onclick=launch
 $('add').onclick=()=>{change([...lines,''],lines.length)}
 $('load').onclick=()=>$('file').click()
 $('paste').onclick=()=>bulk()
 $('file').onchange=async e=>{
  const file=e.target.files[0];e.target.value=''
  if(file)bulk(await file.text())
 }
 $('save').onclick=()=>{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob(['\uFEFF'+lines.join('\n---\n')],{type:'text/plain;charset=utf-8'}))
  a.download='星澜分段台本.txt'
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)
 }
 $('tags').onclick=()=>{
  const field=$('cards').children[selected].querySelector('textarea')
  popup('插入表情或动作','<p>放在要表演的台词之前。提示只执行，不发音。</p><div class="grid"></div>')
  for(const t of [...expressions,...actions,'看屏幕','提问','鼓掌','停顿']){
   const btn=document.createElement('button')
   btn.textContent=t
   btn.onclick=()=>{modal.close();field.setRangeText('【'+t+'】',field.selectionStart,field.selectionStart,'end');field.dispatchEvent(new Event('input'));field.focus()}
   modal.querySelector('.grid').append(btn)
  }
 }
 $('info').onclick=help
 $('close').onclick=()=>modal.close()
 function adjust(n){size=clamp(size+n,190,850);stage.zoom=clamp(size/400,.66,1.32);persist();toast('悬浮高度 '+size+' px')}
 $('smaller').onclick=()=>adjust(-32);$('larger').onclick=()=>adjust(32)
 canvas.onclick=()=>action('next')
 canvas.oncontextmenu=e=>{e.preventDefault();body.classList.remove('rehearse')}
 canvas.onpointermove=e=>{
  const r=canvas.getBoundingClientRect()
  stage.lookAt=performance.now()/1000;stage.lookX=(e.clientX-r.x)/r.width*2-1;stage.lookY=1-(e.clientY-r.y)/r.height*2
 }
 document.addEventListener('keydown',e=>{
  if(modal.open||e.repeat)return
  const cmd={F7:'replay',F8:'next',F9:'pause',F10:'return',Escape:'return'}[e.key]
  if(!cmd)return
  e.preventDefault()
  if(cmd==='return')body.classList.remove('rehearse')
  else action(cmd)
 })
 $('leave').onclick=()=>body.classList.remove('rehearse')
 setInterval(()=>{if(active&&performance.now()-lastFrame>60)level(performance.now())},43)
 api?.onAction(a=>{
  if(a==='started'){stage.sleep=true;return}
  if(a==='overlayError'){toast('悬浮窗口无法启动，请检查显卡驱动并重启程序。');return}
  action(a)
 })
 api?.onKeys(keys=>{working=keys.length>0})
 api?.onSize(h=>{size=h;persist()})
 window.addEventListener('resize',()=>$('cards').querySelectorAll('textarea').forEach(resizeText))
 render();actor();restoreReady()
}
if(floating)overlay()
else editor()
