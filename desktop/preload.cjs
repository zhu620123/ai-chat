const {contextBridge,ipcRenderer:ipc}=require('electron')
function on(key,fn){ipc.on(key,(_,value)=>fn(value))}
contextBridge.exposeInMainWorld('astra',{
 synth:(text,sid,rate)=>ipc.invoke('speech',{text,sid,rate}),
 float:size=>ipc.invoke('float',size),ready:()=>ipc.send('ready'),
 return:()=>ipc.send('return'), context:()=>ipc.send('context'),
 resize:d=>ipc.send('zoom',d), drag:start=>ipc.send('drag',start),
 action:a=>ipc.send('action',a),pose:data=>ipc.send('pose',data),
 onAction:fn=>on('action',fn),onPose:fn=>on('pose',fn),
 onSize:fn=>on('size',fn),onKeys:fn=>on('keys',fn)
})
