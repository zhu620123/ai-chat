import {spoken} from './mandarin.mjs'
import {actions,expressions,cues,mood} from '../cues.mjs'
export const splitScript=text=>text.trim().split(/(?:\r?\n[ \t]*){2,}|(?:^|\r?\n)[ \t]*---[ \t]*(?=\r?\n|$)|【等回答】/).map(s=>s.trim()).filter(Boolean)
export function plan(script,natural=false){
 const limit=natural?40:72
 const parts=[]
 let tags=[]
 const add=(raw,pause)=>{
  let text=natural?spoken(raw):raw.trim()
  if(natural&&!/[\p{L}\p{N}]/u.test(text))text=''
  while(text){
   let end=text.length
   if(end>limit){
    const range=text.slice(0,limit)
    const best=[...range.matchAll(/[。！？!?；;]/gu)].pop()||[...range.matchAll(/[，、,:：\s]/gu)].pop()
    end=best&&best.index>12?best.index+1:limit
    if(/[\uD800-\uDBFF]/.test(text[end-1]))end--
   }
   const line=text.slice(0,end).trim()
   if(line){
    const continuation=text.length>end
    parts.push({text:natural&& !/[。？！!?，,；;：:… .]$/.test(line)?line+(continuation?'，':'。'):line,tags,pause:0})
   }
   text=text.slice(end).trimStart()
   tags=[]
  }
  if(pause){parts.push({text:'',tags,pause});tags=[]}
 }
 for(const [i,s] of script.split(new RegExp('【('+cues.join('|')+')】','g')).entries()){
  if(i%2){
   if(s==='停顿')add('',1)
   else if(s!=='等回答')tags.push(s)
  }else{
   const lines=s.split(/\r?\n/)
   lines.forEach((line,j)=>add(line,j<lines.length-1?.27:0))
  }
 }
 if(tags.length)add('',.85)
 return parts
}
export function movement(part,i){
 const t=part.tags.length?part.tags:mood(part.text,i)
 let expression=0,action=0
 for(const tag of t){
  if(expressions.includes(tag))expression=expressions.indexOf(tag)
  if(actions.includes(tag))action=actions.indexOf(tag)+1
  if(tag==='鼓掌'){expression=2;action=6}
  if(tag==='提问'){expression=6;action=5}
  if(tag==='看屏幕')action=7
 }
 return {expression,action}
}
export function nextIndex(lines,from,natural=false){
 const index=lines.findIndex((line,i)=>i>=from&&line.trim()&&plan(line,natural).some(p=>p.text))
 return index<0?lines.length:index
}
