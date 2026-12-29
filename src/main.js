import {deckController} from './deck'
import {expressions as expr,actions as act} from './cues.mjs'
import {initActor,stage,reset,zoom,perform,clamp} from './actor'
const $=id=>document.getElementById(id)
const canvas=$('actor'),panel=document.querySelector('.panel'),content=$('content')
const icon=id=>ICONS[id]
document.querySelectorAll('[data-i]').forEach(el=>el.innerHTML=icon(el.dataset.i))
for(let i=0;i<44;i++){
 const s=document.createElement('i'),r=Math.random,n=5+r()*15
 s.style.cssText='left:'+r()*100+'%;top:'+r()*96+'%;width:'+n+'px;height:'+n*1.24+'px;animation-delay:-'+r()*6+'s;animation-duration:'+(r()*3+3)+'s'
 $('stars').append(s)
}
let toastTimer
function toast(msg,ms=2800){
 clearTimeout(toastTimer);$('toast').hidden=false;$('toast').textContent=msg
 toastTimer=setTimeout(()=>$('toast').hidden=true,ms)
}
$('plus').onclick=()=>zoom(1.14)
$('minus').onclick=()=>zoom(1/1.14)
$('reset').onclick=reset
import {createVoice,voices} from './voice'
import {camera} from './face'
const voice=createVoice(update,toast),cam=camera(update,toast),state=voice.state
let menu='',scene=0,custom='',introAt=0
const labels={more:'更多工具',deck:'演示设置',interact:'现场互动',expression:'表情',action:'动作',scene:'舞台场景',settings:'主持设置',script:'主持台本',sound:'音频驱动'}
const fx=['smile','laugh','star','sparkles','angry','heart','brain','focus','lightbulb']
const moves=['hand-heart','move-vertical','move-horizontal','eye','rotate-ccw','party-popper']
const asset=f=>window.assets?.[f]||f
const scenes=['url("'+asset('sky.png')+'")','url("'+asset('night.png')+'")','#00ff00']
const elIntro=$('intro')
const deck=deckController(voice,toast,resetView=>{
 const script=menu==='script'
 close()
 if(resetView)reset()
 if(script)open('script')
 update()
})
let effectTimer,restoreTimer,baseMood=0
function burst(symbol){
 const box=$('effect'),r=canvas.getBoundingClientRect()
 box.style.left=r.x+r.width*(.5+stage.x)+'px'
 box.style.top=r.y+r.height*(.42+stage.y)+'px'
 box.replaceChildren()
 for(let j=0;j<10;j++){
  const n=document.createElement('i')
  const side=j%2?1:-1
  n.textContent=symbol
  n.style.cssText='left:'+side*Math.min(r.width*.23,r.height*.24)+'px;--tx:'+side*(20+48*Math.random())+'px;--ty:-'+(45+Math.random()*100)+'px;--rot:'+side*22+'deg;animation-delay:'+j*.07+'s;font-size:'+(17+Math.random()*20)+'px'
  box.append(n)
 }
 clearTimeout(effectTimer)
 effectTimer=setTimeout(()=>box.replaceChildren(),2600)
}
function cue(tags){
 clearTimeout(restoreTimer)
 for(const tag of tags){
  if(expr.includes(tag)){
   stage.expression=expr.indexOf(tag)
   if(stage.expression===1)restoreTimer=setTimeout(()=>stage.expression=8,1200)
  }else if(act.includes(tag))perform(act.indexOf(tag)+1)
  else if(tag==='看屏幕')perform(7)
  else if(tag==='鼓掌'){perform(6);burst('✦')}
  else if(tag==='提问'){perform(5);stage.expression=6;burst('？')}
  else if(tag==='等回答'){stage.expression=8;perform(5)}
 }
}
voice.reader.onCue=cue
voice.reader.onEnd=()=>{clearTimeout(restoreTimer);stage.expression=baseMood}
function update(){
 const {mode}=state
 const mic=mode==='mic'||mode==='pending'
 $('status').textContent=({mic:'麦克风开启',pending:'连接中',intro:'播报中',script:'播报中',file:'播放中'})[mode]||(cam.active?(cam.detected?'面捕中':'寻找人脸'):'待机中')
 const reading=mode==='script'
 const verb=reading?(state.paused?'继续':'暂停'):'朗读'
 if(reading)$('status').textContent=state.waiting?'等待回答':state.paused?'已暂停':state.loading?'准备语音':'朗读中'
 const read=$('read')
 read.classList.toggle('on',reading&&!state.paused)
 read.firstElementChild.innerHTML=icon(reading&&!state.paused?'pause':'play')
 read.lastElementChild.textContent=verb
 read.setAttribute('aria-label',verb)
 elIntro.hidden=reading
 $('transport').hidden=!reading
 $('position').textContent=state.waiting?'等待回答':state.loading?'合成中…':reading?state.position+' / '+state.total:''
 $('prevLine').disabled=state.position<2
 $('nextLine').disabled=state.position>=state.total
 for(const [id,on] of [['mic',mic],['camera',cam.active]]){
  if(!$(id))continue
  $(id).classList.toggle('on',on)
  $(id).setAttribute('aria-pressed',on)
 }
 elIntro.classList.toggle('playing',!!mode&&!mic)
 elIntro.firstElementChild.innerHTML=icon(mode&&!mic?'square':'play')
 elIntro.lastElementChild.textContent=mode==='file'?'停止音频':mode&&!mic?'停止播报':'播放开场白'
 if($('speak'))$('speak').textContent=reading?verb+'朗读':'开始朗读'
 if($('restart'))$('restart').hidden=!reading
 if($('clip'))$('clip').textContent=mode==='file'?'停止播放':'播放录音'
}
function level(ms){
 if(state.mode==='intro'){
  if(!introAt){introAt=ms;perform(2)}
  if(ms-introAt>8500&&introAt>0){perform(4);introAt=-1}
 }else introAt=0
 return voice.level(ms)
}
function close(){
 menu=''
 panel.hidden=true
 document.body.classList.remove('menu')
 document.querySelectorAll('[data-panel]').forEach(b=>{b.classList.remove('on');b.setAttribute('aria-expanded',false)})
}
const row=html=>'<div class="row">'+html+'</div>'
const button=(id,text,c='choice')=>'<button class="'+c+'" id="'+id+'">'+text+'</button>'
const toggle=(id,text,on)=>'<label class="row">'+text+'<input type="checkbox" id="'+id+'" '+(on?'checked':'')+'></label>'
function voiceList(){
 if(menu!=='script')return
 const sel=$('voices')
 sel.replaceChildren(new Option('小雅 · 本机普通话','local'),new Option('系统默认中文语音',''))
 for(const v of voices())sel.add(new Option(v.name+' · '+v.lang,v.voiceURI))
 sel.value=state.voice
}
window.speechSynthesis?.addEventListener('voiceschanged',voiceList)
function open(key){
 if(menu===key)return close()
 close()
 menu=key;panel.dataset.key=key
 document.body.classList.add('menu')
 const trigger=document.querySelector('[data-panel='+key+']')
 trigger?.classList.add('on');trigger?.setAttribute('aria-expanded',true)
 document.querySelector('h2').textContent=labels[key]
 panel.hidden=false
 if(key==='more'){
  content.innerHTML='<div class="grid">'+[['mic','mic','麦克风'],['camera','scan-face','面捕'],['sound','audio-lines','音频'],['scene','image','场景'],['settings','settings','设置'],['demo','play','开场白']].map(([id,i,label])=>'<button id="'+id+'">'+icon(i)+label+'</button>').join('')+'</div>'
  $('mic').onclick=()=>{close();voice.mic()}
  $('camera').onclick=()=>{close();cam.toggle()}
  $('demo').onclick=()=>{close();voice.play('intro')}
  for(const k of ['sound','scene','settings'])$(k).onclick=()=>open(k)
 }else if(key==='interact'){
  const options=[['提问','message-circle-question',['提问']],['鼓励','sparkles',['星星眼','鼓掌']],['致谢','heart',['开心','鞠躬']],['看屏幕','presentation',['看屏幕']],['听回答','hand',['期待','歪头']],['俏皮','smile',['害羞','眨眼']]]
  content.innerHTML='<div class="grid">'+options.map(([label,i])=>'<button>'+icon(i)+label+'</button>').join('')+'</div><p>现场反应只改变表情和动作。要留出回答时间，可在台本中插入「等回答」。</p>'
  content.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
   close();cue(options[i][2])
   if(i===2)burst('♥')
   clearTimeout(restoreTimer)
   restoreTimer=setTimeout(()=>stage.expression=baseMood,2200)
  })
 }else if(key==='deck'){
  content.innerHTML=row(button('importDeck',icon('upload')+(deck.active?'更换 PPT':'选择 .pptx 文件'),'primary'))+
   (deck.active?row(button('pageScript','编辑本页讲稿')+button('finishDeck','退出演示')):'')+
   toggle('continuous','读完自动翻页并继续',deck.auto)+
   '<p>优先使用演讲者备注，没有备注时提取页面文字。左右方向键翻页，空格暂停或继续，按 H 隐藏控件。动画和部分特殊排版可能无法还原。</p>'
  $('importDeck').onclick=()=>$('chooseDeck').click()
  $('continuous').onchange=e=>deck.auto=e.target.checked
  if(deck.active){$('pageScript').onclick=()=>open('script');$('finishDeck').onclick=()=>deck.exit()}
 }else if(key==='expression'||key==='action'){
  const exp=key==='expression'
  content.innerHTML='<div class="grid">'+(exp?expr:act).map((label,i)=>'<button class="'+(exp&&stage.expression===i?'on':'')+'">'+icon((exp?fx:moves)[i])+label+'</button>').join('')+'</div>'
  content.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
    if(exp){clearTimeout(restoreTimer);baseMood=stage.expression=i}
    else perform(i+1)
    close()
  })
 }else if(key==='scene'){
  content.innerHTML='<div class="grid scenes">'+['云上之城','月下夜樱','绿幕','自选图片'].map((name,i)=>'<button class="'+(i===scene?'on':'')+'">'+(i===3?icon('upload'):'')+name+'</button>').join('')+'</div>'
  content.querySelectorAll('button').forEach((b,i)=>{
   b.style.backgroundImage=i<2?scenes[i]:''
   if(i===2)b.style.backgroundColor='#00c963'
   b.onclick=()=>i===3?$('choosePic').click():setScene(i)
  })
 }else if(key==='settings'){
  content.innerHTML=toggle('follow','视线跟随鼠标和触摸',stage.follow)+toggle('idle','待机呼吸与轻摆',stage.animation)+toggle('caption','开场白和台本字幕',state.subtitles)+
  '<label class="row">麦克风灵敏度<input type="range" id="gain" min=".3" max="3" step=".1" value="'+state.gain+'"></label>'+
  '<p>拖动调整位置，双指或滚轮缩放。按 H 隐藏控件，轻点舞台恢复。按 1–9 切换表情，Shift + 1–6 触发动作。空格朗读或暂停，左右键翻页。</p>'+
  '<p>麦克风仅驱动口型，不会扩音。面捕和麦克风均在本机处理。设备朗读可能调用系统的在线语音服务。</p>'+
  '<p>星澜 · 非官方 GPT 龙娘，仅限署名、个人非商业使用。<br>原案 <a href="https://space.bilibili.com/4168597" target="_blank" rel="noopener">ZipZipPipe</a> · 模型 <a href="https://github.com/Sonata1015/aigirls-live2d-usmodels/tree/main/characters/astra" target="_blank" rel="noopener">Sonata1015</a> · 以 <a href="https://github.com/Misakago/langcore-live2d-studio" target="_blank" rel="noopener">LangCore</a> 引擎重编动作、舞台及音频驱动。<br><a href="astra/LICENSE.md" target="_blank">模型声明</a> · <a href="AGPL.txt" target="_blank">AGPL-3.0</a> · <a href="Lucide.txt" target="_blank">Lucide</a> · <a href="vision/LICENSE" target="_blank">MediaPipe</a> · <a href="NOTICE.txt" target="_blank">第三方声明</a> · <a href="voice/LICENSE.txt" target="_blank">小雅</a> · <a href="source.zip" download>下载源码</a></p>'
  $('follow').onchange=e=>stage.follow=e.target.checked
  $('idle').onchange=e=>stage.animation=e.target.checked
  $('caption').onchange=e=>{state.subtitles=e.target.checked;document.body.classList.toggle('noCaption',!state.subtitles);$('subtitle').hidden=!state.subtitles||!$('subtitle').textContent}
  $('gain').oninput=e=>state.gain=+e.target.value
  if(window.assets)for(const a of content.querySelectorAll('a'))a.href=asset(a.getAttribute('href'))
 }else if(key==='script'){
  const title=()=>deck.active?'第 '+deck.page+' 页 · '+deck.current.source:'自由讲稿'
  content.innerHTML=row('<span id="stats"></span>'+button('importText',icon('upload')+'导入 TXT','smallLink')+button('saveText',icon('download')+(deck.active?'保存全部':'保存'),'smallLink'))+
   '<textarea id="editor" aria-label="主持台本" placeholder="输入或粘贴讲稿，在光标处插入表情和动作…" rows="5"></textarea>'+
   '<div id="tags">'+['点头','歪头','星星眼','看屏幕','鼓掌','停顿','等回答','更多'].map(t=>'<button>'+t+'</button>').join('')+'</div>'+
   row('<select id="voices" aria-label="朗读声音"></select>')+
   '<label class="row">语速 <span id="rateInfo">'+state.rate.toFixed(1)+' ×</span><input type="range" id="rate" min=".65" max="1.5" step=".05" value="'+state.rate+'"></label>'+
   toggle('mood','根据台词自动切换表情',state.autoMood)+
   (deck.active?toggle('continuous','读完自动翻页并继续',deck.auto):'')+
   row(button('restart','从头朗读')+button('speak','开始朗读','primary'))+
   '<p>「停顿」留白约 1 秒，「等回答」等你点继续。小雅在本机合成，首次需加载约 30 MB。系统语音可能联网，暂停后从当前句重读。</p>'
  const input=$('editor')
  const stats=()=>{$('stats').textContent=title()+' · '+input.value.length+' 字'}
  input.value=state.script
  stats()
  function changed(){
   if(state.mode==='script')voice.stop()
   deck.edit(input.value)
   stats()
  }
  input.oninput=changed
  $('tags').onclick=e=>{
   if(e.target.tagName!=='BUTTON')return
   const label=e.target.textContent
   if(label==='更多'){
    e.target.remove()
    $('tags').insertAdjacentHTML('beforeend',[...expr,'鞠躬','摇头','眨眼','欢呼','提问'].filter(t=>t!=='星星眼').map(t=>'<button>'+t+'</button>').join(''))
    return
   }
   input.setRangeText('【'+label+'】',input.selectionStart,input.selectionEnd,'end')
   changed()
   input.focus()
  }
  $('restart').onclick=()=>{voice.stop();if(voice.speak())close()}
  $('mood').onchange=e=>state.autoMood=e.target.checked
  if(deck.active)$('continuous').onchange=e=>deck.auto=e.target.checked
  $('importText').onclick=()=>$('chooseText').click()
  $('saveText').onclick=()=>{
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([deck.active?deck.exportScripts():input.value],{type:'text/plain;charset=utf-8'}))
   a.download=(deck.active?'星澜逐页':'星澜')+'讲稿.txt'
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
  }
  $('rate').oninput=e=>{if(state.mode==='script')voice.stop();state.rate=+e.target.value;$('rateInfo').textContent=state.rate+' ×'}
  voiceList()
  $('voices').onchange=e=>{if(state.mode==='script')voice.stop();state.voice=e.target.value}
  $('speak').onclick=()=>{voice.speak();if(state.mode==='script')close()}
 }else{
  content.innerHTML='<p id="filename"></p>'+row(button('upload',icon('upload')+'选择音频')+button('clip','播放录音','primary'))+
  '<p>导入本地录音，星澜会跟着声音开合嘴巴。播放时会自动关闭麦克风，避免回声。</p>'
  $('filename').textContent=state.filename||'还未选择录音，可使用 MP3、WAV 等格式。'
  $('upload').onclick=()=>$('chooseAudio').click()
  $('clip').disabled=!state.filename
  $('clip').onclick=()=>{voice.play('file');close()}
 }
 panel.scrollTop=0
 update()
}
function setScene(i){
 scene=i
 $('sky').style.background=i===2?scenes[2]:(i===3?'url("'+custom+'")':scenes[i])+' '+(innerWidth<700&&i===0?'24%':'center')+' center / cover no-repeat'
 $('stars').hidden=i>1
 close()
}
$('choosePic').onchange=async e=>{
 const file=e.target.files[0]
 if(!file)return
 e.target.value=''
 const url=URL.createObjectURL(file),pic=new Image()
 pic.src=url
 try{await pic.decode()}catch{URL.revokeObjectURL(url);toast('无法读取图片，请选择其他文件。');return}
 if(custom)URL.revokeObjectURL(custom)
 custom=url;setScene(3)
}
$('chooseAudio').onchange=e=>{
 const file=e.target.files[0]
 if(!file)return
 e.target.value=''
 voice.choose(file)
 close();open('sound')
}
document.querySelectorAll('[data-panel]').forEach(b=>b.onclick=()=>open(b.dataset.panel))
$('close').onclick=close
$('read').onclick=()=>{close();voice.speak()}
$('slideTap').onclick=e=>deck.nav(e.clientX<$('slideTap').clientWidth*.33?-1:1)
$('deckButton').onclick=()=>open('deck')
$('chooseDeck').onchange=e=>{const file=e.target.files[0];e.target.value='';if(file){close();deck.open(file)}}
$('chooseText').onchange=async e=>{
 const file=e.target.files[0];e.target.value=''
 if(!file||!$('editor'))return
 const target=$('editor'),text=await file.text()
 if(!target.isConnected)return
 if(deck.active&&/\r?\n---\r?\n/.test(text)){
  if(confirm('检测到分页符，是否按页替换全部讲稿？'))deck.importScripts(text)
  return
 }
 target.value=text;target.dispatchEvent(new Event('input'))
}
$('prevLine').onclick=()=>voice.reader.skip(-1)
$('nextLine').onclick=()=>voice.reader.skip(1)
$('stopLine').onclick=voice.stop
elIntro.onclick=()=>{if(state.mode==='file'||state.mode==='script')voice.stop();else voice.play('intro')}
function clean(){
 close()
 const pure=document.body.classList.toggle('pure')
 if(!pure)toast('已恢复控制栏',1100)
}
$('clean').onclick=clean
const full=$('full')
if(!document.fullscreenEnabled&&!document.webkitFullscreenEnabled)full.hidden=true
full.onclick=async()=>{
 const doc=document,root=doc.documentElement
 try{
  if(doc.fullscreenElement||doc.webkitFullscreenElement)await (doc.exitFullscreen||doc.webkitExitFullscreen).call(doc)
  else await (root.requestFullscreen||root.webkitRequestFullscreen).call(root)
 }catch{toast('当前窗口不支持全屏，可使用纯净模式')}
}
function fullscreen(){
 const active=!!(document.fullscreenElement||document.webkitFullscreenElement)
 full.innerHTML=icon(active?'minimize':'maximize');full.title=active?'退出全屏':'全屏';full.setAttribute('aria-label',full.title)
}
document.addEventListener('fullscreenchange',fullscreen)
document.addEventListener('webkitfullscreenchange',fullscreen)
const points=new Map()
let moved=false
const distance=()=>{const [a,b]=[...points.values()];return Math.hypot(a.x-b.x,a.y-b.y)}
function look(e){
 const rect=canvas.getBoundingClientRect()
 stage.lookX=clamp(((e.clientX-rect.left)/rect.width-.5-stage.x)*2,-1)
 stage.lookY=clamp((.43+stage.y-(e.clientY-rect.top)/rect.height)*2,-1)
 stage.lookAt=performance.now()/1000
}
canvas.onpointerdown=e=>{
 if(!points.size)moved=!!menu
 close()
 canvas.setPointerCapture(e.pointerId)
 points.set(e.pointerId,{x:e.clientX,y:e.clientY})
 look(e)
}
canvas.onpointermove=e=>{
 const pos=points.get(e.pointerId)
 if(!pos){if(e.pointerType==='mouse')look(e);return}
 const dx=e.clientX-pos.x,dy=e.clientY-pos.y
 if(!moved&&points.size===1&&Math.hypot(dx,dy)<5)return
 moved=true
 const before=points.size===2?distance():0
 pos.x=e.clientX;pos.y=e.clientY
 if(points.size===2&&before>0)zoom(distance()/before)
 else if(points.size===1){
  stage.x=clamp(stage.x+dx/canvas.clientWidth,-.48,.48)
  stage.y=clamp(stage.y+dy/canvas.clientHeight,-.42,.48)
 }
}
canvas.onpointerup=e=>{
 points.delete(e.pointerId)
 if(!moved){
  if(document.body.classList.contains('pure')){if(state.waiting)voice.reader.pause();else clean()}
  else {perform(4);burst('✧')}
 }
}
canvas.onpointercancel=e=>points.delete(e.pointerId)
canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0012))}
document.onkeydown=e=>{
 if(e.key==='Escape'){
  if(menu)close()
  else if(document.body.classList.contains('pure'))clean()
  else voice.stop()
  return
 }
 if(e.repeat||e.metaKey||e.ctrlKey||e.altKey||e.target.matches('input,select,textarea'))return
 if(e.key.toLowerCase()==='h')clean()
 if(deck.active&&['ArrowLeft','ArrowRight','PageDown','PageUp'].includes(e.key)){e.preventDefault();deck.nav(['ArrowRight','PageDown'].includes(e.key)?1:-1)}
 if(/^Digit[1-9]$/.test(e.code)){
  const i=+e.code.slice(-1)
  if(e.shiftKey&&i<=6)perform(i)
  else baseMood=stage.expression=i-1
 }
 if(e.code==='Space'&&!menu){e.preventDefault();if(['intro','file'].includes(state.mode))voice.stop();else voice.speak()}
}
update()
window.addEventListener('pagehide',()=>{cam.stop();voice.stop()})
initActor(canvas,level).then(()=>$('loading').hidden=true).catch(err=>{
 console.error(err);$('loading').textContent='角色载入失败，请使用支持 WebGL 2 的浏览器并开启硬件加速后刷新。'
})
