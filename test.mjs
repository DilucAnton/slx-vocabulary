import 'fake-indexeddb/auto'
import assert from 'node:assert/strict'
import {empty,storage,validate,parse,day,score,queue,status} from './model.ts'
assert.deepEqual(await storage(),empty)
const {added,bad,duplicates}=parse('book — книга\nBook — том\nwell-being – благополучие\nerror','Novel',[])
assert.deepEqual(bad,[4])
assert.equal(duplicates,1)
let [w,x]=added,t=1000
assert.equal(status(w),'Новое')
for(let n of [1,6,15,38]){
 w=score(w,2,t)
 assert.equal(w.due,t+n*day)
 assert.equal(score(w,2,t+55).due,w.due)
 assert.deepEqual(queue([w,x],t),[x])
 t=w.due
}
assert.equal(status(w),'Изучено')
let fail=score(w,0,t)
assert.equal(fail.due,t+600000)
assert.deepEqual(queue([x,fail],fail.due),[fail,x])
assert.equal(score(score(x,1,t),1,t+day).interval,4)
let d={version:1,words:[fail,x],history:[{time:t,id:w.id,mode:2,grade:0}]}
await storage(d,empty)
assert.deepEqual(await storage(),d)
await assert.rejects(storage(empty,empty))
let json=JSON.stringify(await storage())
await storage(empty,d)
await storage(validate(JSON.parse(json)),empty)
assert.deepEqual(await storage(),d)
assert.throws(()=>validate({...d,words:[x,x]}))
assert.throws(()=>validate({...d,version:2}))
console.log('SM-2, queue, batch, duplicate protection, IndexedDB and backup tests passed')
const {tourSeen}=await import('./model.ts')
assert.equal(await tourSeen(),false)
await tourSeen(true)
assert.equal(await tourSeen(),true)
assert.deepEqual(await storage(),d)
await storage(empty,d)
assert.equal(await tourSeen(),true)
console.log('Tour preference persists independently of words and progress')
