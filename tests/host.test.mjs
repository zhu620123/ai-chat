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
