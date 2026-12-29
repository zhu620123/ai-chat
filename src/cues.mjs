export const expressions=['自然','开心','星星眼','惊讶','生气','害羞','思考','认真','期待']
export const actions=['鞠躬','点头','摇头','眨眼','歪头','欢呼']
export const cues=[...expressions,...actions,'停顿','等回答','看屏幕','鼓掌','提问']
export function parseScript(script){
 const parts=[]
 let tags=[]
 function push(text=''){
  if(text||tags.length)parts.push({text,tags})
  tags=[]
 }
 const re=new RegExp('【('+cues.join('|')+')】','g')
 for(const [i,raw] of script.split(re).entries()){
  if(i%2){
   tags.push(raw)
   if(raw==='停顿'||raw==='等回答')push()
   continue
  }
  for(const line of raw.split(/\r?\n/)){
   for(let s of line.match(/[^。？！!?；;]+[。？！!?；;]*[”」』’"]?/gu)||[]){
    s=s.trim()
    while(s.length>33){
     const match=[...s.slice(0,33).matchAll(/[，、,：:\s]/g)].pop()
     let k=match&&match.index>9?match.index+1:32
     if(/[\uD800-\uDBFF]/.test(s[k-1]))k--
     push(s.slice(0,k).trim())
     s=s.slice(k).trim()
    }
    if(s)push(s)
   }
  }
 }
 push()
 return parts
}
export function mood(text,i){
 if(/感谢|谢谢|再见|结束语/.test(text))return ['开心','鞠躬']
 if(/大家好|欢迎|各位好/.test(text))return ['期待','点头']
 if(/[？?]|猜猜|有没有|想一想/.test(text))return ['思考','歪头']
 if(/恭喜|太棒|掌声|答对/.test(text))return ['星星眼','鼓掌']
 if(/注意|重点|特别|关键|总结/.test(text))return ['认真','点头']
 if(/没想到|居然|原来如此/.test(text))return ['惊讶','歪头']
 if(/请看|这张图|屏幕|这一页/.test(text))return ['自然','看屏幕']
 if(/[！!]/.test(text))return ['期待','眨眼']
 return i%3===2?['自然','点头']:['自然']
}
