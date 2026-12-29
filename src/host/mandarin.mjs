// ZipVoice's Chinese lexicon has no digits. Expand quantities before choosing
// synthesis boundaries, leaving the saved script and expression cues intact.
const digits='零一二三四五六七八九'
const spell=value=>Array.from(value,n=>digits[n]).join('')
function number(s,leading=true){
 if(s.length>8||s.startsWith('0'))return spell(s)
 if(s.length>4){
  const low=Number(s.slice(-4))
  return number(s.slice(0,-4))+'万'+(low?(low<1000?'零':'')+number(String(low),false):'')
 }
 let result='',zero=false
 for(let i=0;i<s.length;i++){
  const power=s.length-i-1
  if(s[i]==='0'){zero=true;continue}
  if(zero)result+='零'
  if(!(leading&&!i&&power===1&&s[i]==='1'))result+=digits[s[i]]
  result+=['','十','百','千'][power]
  zero=false
 }
 return result
}
const letters='诶 比 西 迪 伊 艾弗 吉 艾尺 爱 杰 开 艾尔 艾姆 恩 欧 批 丘 阿尔 艾斯 提 优 维 达不溜 艾克斯 歪 贼德'.split(' ')
export function spoken(text){
 return text.replace(/[０-９Ａ-Ｚａ-ｚ％]/gu,c=>c.normalize('NFKC'))
  .replace(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/g,(_,y,m,d)=>spell(y)+'年'+number(String(+m))+'月'+number(String(+d))+'日')
  .replace(/(\d{4})年/g,(_,y)=>spell(y)+'年')
  .replace(/(\d{1,2})[:：]([0-5]\d)(?!\d)/g,(_,h,m)=>number(String(+h))+'点'+(+m?number(m)+'分':'整'))
  .replace(/(\d)\s*[-~～—至]\s*(?=\d)/g,'$1到')
  .replace(/(\d),(?=\d{3}(?:\D|$))/g,'$1')
  .replace(/(-?)(\d+)(?:\.(\d+))?([%]?)/g,(_,neg,n,d,p)=>(neg?'负':'')+(p?'百分之':'')+number(n)+(d?'点'+spell(d):''))
  .replace(/[a-z]/gi,c=>letters[c.toUpperCase().charCodeAt(0)-65])
  .replace(/[“”‘’《》「」]/gu,'')
  .replace(/[（()）—\n]/gu,'，').replace(/\s+/g,' ').trim()
}
export const HOST=31
