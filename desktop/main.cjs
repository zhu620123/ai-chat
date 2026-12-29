const {app,BrowserWindow,globalShortcut,screen,Menu,ipcMain,utilityProcess,session}=require('electron')
const path=require('node:path')
app.setName('Astra Host')
app.commandLine.appendSwitch('autoplay-policy','no-user-gesture-required')
app.commandLine.appendSwitch('disable-renderer-backgrounding')
if(!app.requestSingleInstanceLock())app.quit()
let desk,avatar,engine,job=0,drag,watcher,overlayReady=false,size=400,pass=false
const jobs=new Map()
const keys={'F8':'next','F7':'replay','F9':'pause','F10':'return'}
const prefs={preload:path.join(__dirname,'preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false,backgroundThrottling:false}
const send=(window,k,value)=>{if(window&&!window.isDestroyed())window.webContents.send(k,value)}
const command=a=>a==='return'?restore():send(desk,'action',a)
const bound=(n,min,max)=>Math.min(max,Math.max(min,n))
function requestVoice({text,sid,rate}){
 if(typeof text!=='string'||text.length>256||![3,12,24,31].includes(sid)||!Number.isFinite(rate)||rate<.7||rate>1.4)throw Error('Invalid input')
 if(!engine){
  engine=utilityProcess.fork(path.join(__dirname,'tts.cjs'),[],{cwd:path.join(__dirname,'kokoro'),serviceName:'Astra Speech'})
  engine.on('message',r=>{
   const pending=jobs.get(r.id)
   if(pending){jobs.delete(r.id);pending(r)}
  })
  engine.on('exit',()=>{
   for(const resolve of jobs.values())resolve({error:'Speech process stopped'})
   jobs.clear();engine=null
  })
 }
 return new Promise(resolve=>{
  const id=++job
  jobs.set(id,resolve)
  engine.postMessage({id,text,sid,rate})
 })
}
function lock(w){
 w.webContents.setWindowOpenHandler(()=>({action:'deny'}))
 w.webContents.on('will-navigate',e=>e.preventDefault())
}
function geometry(area,h,x,y){
 const height=Math.round(bound(h,190,Math.min(850,area.height*.94,area.width/1.16)))
 const width=Math.round(height*1.16)
 return {width,height,x:Math.round(bound(x??area.x+area.width-width-12,area.x,area.x+area.width-width)),
 y:Math.round(bound(y??area.y+area.height-height,area.y,area.y+area.height-height))}
}
function resize(delta){
 if(!avatar||!Number.isFinite(delta))return
 const b=avatar.getBounds()
 const area=screen.getDisplayMatching(b).workArea
 const g=geometry(area,b.height+delta,b.x-delta*.58,b.y-delta)
 size=g.height
 avatar.setBounds(g)
 send(desk,'size',size)
}
function track(){
 if(!avatar?.isVisible())return
 const p=screen.getCursorScreenPoint(),b=avatar.getBounds()
 if(drag){
  if(Math.hypot(p.x-b.x-drag.x,p.y-b.y-drag.y)<4)return
  const g=geometry(screen.getDisplayNearestPoint(p).workArea,b.height,p.x-drag.x,p.y-drag.y)
  if(b.x!==g.x||b.y!==g.y)avatar.setPosition(g.x,g.y)
  return
 }
 // Let clicks through to the presentation in the clear upper corners.
 const x=Math.abs((p.x-b.x)/b.width-.5),y=(p.y-b.y)/b.height
 const transparent=y<.03||(y<.46&&x>.24+y*.18)||(y<.75&&x>.30+(y-.45)*.60)
 if(pass!==transparent){pass=transparent;avatar.setIgnoreMouseEvents(pass,{forward:true})}
}
function restore(){
 if(!desk||desk.isDestroyed())return
 globalShortcut.unregisterAll()
 clearInterval(watcher)
 drag=null
 if(avatar&&!avatar.isDestroyed())avatar.hide()
 desk.show();desk.focus()
 send(desk,'action','restored')
}
function start(){
 if(!overlayReady)return
 const unavailable=[]
 for(const [k,val] of Object.entries(keys)){
  if(!globalShortcut.register(k,()=>command(val)))unavailable.push(k)
 }
 send(desk,'keys',unavailable)
 pass=false
 avatar.setIgnoreMouseEvents(false)
 avatar.setAlwaysOnTop(true,'screen-saver')
 avatar.setVisibleOnAllWorkspaces(true,{visibleOnFullScreen:true})
 avatar.showInactive()
 clearInterval(watcher)
 watcher=setInterval(track,35)
 send(desk,'action','started')
 desk.hide()
}
function showOverlay(h){
 if(!Number.isFinite(h))return
 const area=screen.getDisplayMatching(desk.getBounds()).workArea
 const prior=avatar?.getBounds()
 const g=geometry(prior?screen.getDisplayMatching(prior).workArea:area,h,prior?.x,prior?.y)
 size=g.height
 if(avatar){avatar.setBounds(g);start();return}
 avatar=new BrowserWindow({...g,frame:false,transparent:true,backgroundColor:'#00000000',hasShadow:false,
  resizable:false,show:false,focusable:false,skipTaskbar:true,alwaysOnTop:true,fullscreenable:false,
  webPreferences:prefs})
 lock(avatar)
 avatar.on('closed',()=>{avatar=null;overlayReady=false;restore()})
 avatar.webContents.on('render-process-gone',()=>avatar?.destroy())
 avatar.loadFile('host.html',{query:{overlay:'1'}})
}
function context(){
 if(!avatar)return
 const entries=[['下一段','F8','next'],['重播刚才一段','F7','replay'],['暂停 / 继续','F9','pause'],['停止本段','','stop'],['回到第一段','','reset']]
 const items=entries.map(([label,key,cmd])=>({label:label+(key?'     '+key:''),click:()=>command(cmd)}))
 items.push({type:'separator'},{label:'放大',click:()=>resize(36)},{label:'缩小',click:()=>resize(-36)},
 {label:'返回台本     F10',click:restore},{label:'退出星澜',click:()=>app.quit()})
 Menu.buildFromTemplate(items).popup({window:avatar})
}
ipcMain.handle('speech',(e,input)=>{if(e.sender===desk.webContents)return requestVoice(input)})
ipcMain.handle('float',(e,h)=>{if(e.sender===desk.webContents)showOverlay(h)})
ipcMain.on('ready',e=>{if(e.sender===avatar?.webContents){overlayReady=true;start()}})
ipcMain.on('return',restore)
ipcMain.on('action',(e,a)=>{if(e.sender!==avatar?.webContents)return; if(a==='overlayError'){avatar.destroy();send(desk,'action',a)}else if(['next','pause','replay'].includes(a))command(a)})
ipcMain.on('pose',(e,p)=>{if(e.sender===desk.webContents&&avatar?.isVisible())send(avatar,'pose',p)})
ipcMain.on('context',context)
ipcMain.on('zoom',(e,d)=>resize(d))
ipcMain.on('drag',(e,on)=>{
 if(!avatar||!on){drag=null;return}
 const pt=screen.getCursorScreenPoint(),b=avatar.getBounds()
 drag={x:pt.x-b.x,y:pt.y-b.y}
})
app.on('second-instance',restore)
app.on('before-quit',()=>{globalShortcut.unregisterAll();clearInterval(watcher);engine?.kill()})
app.on('window-all-closed',()=>app.quit())
app.whenReady().then(()=>{
 session.defaultSession.setPermissionRequestHandler((_,__,allow)=>allow(false))
 Menu.setApplicationMenu(null)
 desk=new BrowserWindow({width:1170,height:825,minWidth:850,minHeight:600,backgroundColor:'#f4f5fa',webPreferences:prefs})
 lock(desk)
 desk.on('closed',()=>{desk=null;avatar?.destroy()})
 desk.loadFile('host.html')
})
