import test from 'node:test'
import assert from 'node:assert/strict'
import {splitScript,plan,nextIndex,movement} from '../src/host/segments.mjs'
test('Keep sentences within a segment until the presenter triggers the next one',()=>{
 const list=splitScript('第一句。第二句！\r\n下一行。\r\n\r\n【点头】下一段。\r\n---\r\n第三段【等回答】谢谢！')
 assert.equal(list.length,4)
 assert.equal(list[0],'第一句。第二句！\r\n下一行。')
 assert.equal(plan(list[0])[0].text,'第一句。第二句！')
 assert.equal(movement(plan(list[1])[0],0).action,2)
 assert.deepEqual(splitScript(list.join('\n---\n')),list)
})
test('Silent directions and pauses do not create extra clicks or spoken words',()=>{
 const data=plan('【惊讶】【眨眼】今天？【停顿】对！')
 assert.deepEqual(data.map(x=>x.text),['今天？','','对！'])
 assert.deepEqual(movement(data[0],0),{expression:3,action:4})
 assert.equal(data[1].pause,1)
 const lines=['【点头】','  ','第一段','下一段']
 assert.equal(nextIndex(lines,0),2)
 assert.equal(nextIndex(lines,3),3)
 assert.equal(nextIndex(lines,4),4)
})
test('Long continuous narration retains the entire text',()=>{
 const s='欢迎大家！'.repeat(111)+'结束。'
 assert.equal(plan(s).map(c=>c.text).join(''),s)
 assert.ok(plan(s).every(c=>c.text.length<=72))
})

import {spoken} from '../src/host/mandarin.mjs'
test('Host reads dates, numbers and presentation abbreviations aloud',()=>{
 assert.equal(spoken('2027年1月1日，19:05开场。'),'二零二七年一月一日，十九点零五分开场。')
 assert.equal(spoken('得票率 87.5%，共 12,090 票。'),'得票率 百分之八十七点五，共 一万二千零九十 票。')
 assert.equal(spoken('第１２页PPT，7:00，2027/01/01'),'第十二页批批提，七点整，二零二七年一月一日')
 assert.equal(spoken('10010，002，3-5'),'一万零一十，零零二，三到五')
})
test('Natural narration keeps cues silent and restores pauses and next click',()=>{
 const [first,second]=splitScript('【开心】第3位！【停顿】【看屏幕】大家好\n\n下一段')
 const parts=plan(first,true)
 assert.deepEqual(parts.map(p=>p.text),['第三位！','','大家好。'])
 assert.equal(parts[1].pause,1)
 assert.equal(movement(parts[2],2).action,7)
 assert.equal(nextIndex([first,'【点头】','！！！',second],1,true),3)
 assert.equal(plan(first)[0].text,'第3位！')
})
test('Natural speech bounds inference without dropping any words',()=>{
 const sentence='欢迎大家来到今天的分享。我们准备了一道问题，想听听你们的答案。'.repeat(12)+'最后请看第12页'
 const parts=plan(sentence,true)
 assert.ok(parts.every(p=>p.text.length<=41))
 const words=t=>t.replace(/[，。]/gu,'')
 assert.equal(words(parts.map(c=>c.text).join('')),words(spoken(sentence)))
})
