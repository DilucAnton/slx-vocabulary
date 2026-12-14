import 'fake-indexeddb/auto'
import assert from 'node:assert/strict'
import {empty,storage,validate,parse,day,score,queue,status} from './model.ts'
assert.deepEqual(await storage(),empty)
const {added,bad,duplicates}=parse('book — книга\nBook — том\nwell-being – благополучие\nerror','Novel',[])
assert.deepEqual(bad,[4])
assert.equal(duplicates,1)
let [w,x]=added,t=1000
assert.equal(status(w),'Новое')
for(let n of [1,3,7,14,30,60]){
 w=score(w,2,t)
 assert.equal(w.due,t+n*day)
 assert.equal(score(w,2,t+55).due,w.due)
 assert.deepEqual(queue([w,x],t),[x])
 t=w.due
}
assert.equal(status(w),'Выучено')
let fail=score(w,0,t)
assert.equal(fail.due,t+1800000)
assert.deepEqual(queue([x,fail],fail.due),[fail,x])
assert.equal(score(score(x,1,t),1,t+day).interval,0)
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
console.log('Schedule, queue, batch, duplicate protection, IndexedDB and backup tests passed')
const {tourSeen}=await import('./model.ts')
assert.equal(await tourSeen(),false)
await tourSeen(true)
assert.equal(await tourSeen(),true)
assert.deepEqual(await storage(),d)
await storage(empty,d)
assert.equal(await tourSeen(),true)
console.log('Tour preference persists independently of words and progress')
const {difficulty,belongs,order,rollback,reminder}=await import('./model.ts')
const legacy={...x,reviews:4,interval:38,streak:4,due:t+day,book:'Novel'}
const backup={version:1,words:[legacy,{...fail,favorite:true}],history:d.history}
await storage(validate(JSON.parse(JSON.stringify(backup))),empty)
assert.deepEqual(await storage(),backup)
assert.equal(status(legacy),'Выучено')
assert.equal(score(legacy,2,t).due,legacy.due)
assert.equal(score(legacy,2,legacy.due).interval,60)
assert.equal(score(legacy,0,t).book,'Novel')
assert.equal(status(score(legacy,0,t)),'Изучаю')
assert.equal(status({...legacy,interval:29}),'Изучаю')
for(let i=0;i<6;i++){
 const y={...x,stage:i}
 assert.equal(score(y,0,t).due-t,[5,5,10,10,15,30][i]*60000)
 assert.equal(score(y,1,t).due-t,[1/48,1,2,3,7,14][i]*day)
 assert.equal(score(y,2,t).due-t,[1,3,7,14,30,60][i]*day)
}
const hard=difficulty(d.history)
assert.equal(belongs(fail,4,hard),true)
assert.equal(belongs({...x,favorite:true},5,hard),true)
assert.equal(belongs(x,1,hard),true)
assert.equal(belongs(legacy,3,hard),true)
assert.equal([legacy,fail].sort(order(2,hard))[0],fail)
assert.equal([legacy,fail].sort(order(3,hard))[0],legacy)
const old=rollback({...d,words:[{...fail,favorite:true,ru:'правка'},x]},w)
assert.equal(old.words[0].due,w.due)
assert.equal(old.words[0].favorite,true)
assert.equal(old.words[0].ru,'правка')
assert.equal(old.history.length,0)
assert.throws(()=>validate({...d,words:[{...fail,stage:6}]}))
await reminder(t)
assert.equal(await reminder(),t)
assert.deepEqual(await storage(),backup)
console.log('Version 1.0 import, stages, filters, favorites, undo and reminder passed')
import {aiMode} from './model.ts'
import {explain} from './context.ts'
import worker from './worker/context.mjs'
const lesson={meaning:'смысл',example:'An example',translation:'пример',memory:'образ',contrast:'сравнение'}
assert.equal(await aiMode(),'auto')
await aiMode('auto')
const cached={...d,words:[{...fail,lesson},x]}
await storage(validate(JSON.parse(JSON.stringify(cached))))
assert.equal(await aiMode(),'auto')
assert.deepEqual(rollback(await storage(),w).words[0].lesson,lesson)
assert.throws(()=>validate({...d,words:[{...fail,lesson:{}}]}))
await aiMode('manual')
assert.deepEqual(await storage(),cached)
const real=globalThis.fetch
let origin='https://dilucanton.github.io'
globalThis.fetch=async (url,options)=>{
 assert.deepEqual(JSON.parse(options.body),{en:w.en,ru:w.ru})
 return worker.fetch(new Request(url,{...options,headers:{...options.headers,Origin:origin,'Content-Length':String(Buffer.byteLength(options.body))}}),{AI:{run:async()=>({response:JSON.stringify(lesson)})}})
}
const askWord=()=>explain({...w,note:'private'},new AbortController().signal)
assert.deepEqual(await askWord(),lesson)
origin='https://example.org'
await assert.rejects(askWord())
globalThis.fetch=async()=>new Response(null,{status:429})
await assert.rejects(askWord(),/Лимит/)
globalThis.fetch=real
console.log('AI consent, privacy, backup, undo, origin and quota passed')
import {another,showAfterGrade} from './context.ts'
for(const mode of ['auto','manual']){
 assert.deepEqual([0,1,2].map(g=>showAfterGrade(g,mode)),[mode!=='manual',mode!=='manual',false])
}
const variant={...lesson,meaning:'новый смысл',example:'A different example',memory:'другой образ'}
let requests=0
const copy={...w,lesson}
const generate=()=>another(copy,new AbortController().signal)
globalThis.fetch=async()=>Response.json(++requests===1?lesson:variant)
assert.deepEqual(await generate(),variant)
assert.equal(requests,2)
globalThis.fetch=async()=>Response.json({...variant,memory:lesson.memory+'!'})
await assert.rejects(generate(),/повторил/)
globalThis.fetch=async()=>new Response(null,{status:429})
await assert.rejects(generate(),/Лимит/)
assert.deepEqual((await storage()).words[0].lesson,lesson)
globalThis.fetch=real
console.log('Hard and missed grades, manual mode, alternative and fallback passed')
import {tokens,range,lookup} from './phrase.ts'
const sentence="The company's appreciation was evident after the new product launch."
assert.equal(tokens(sentence)[1].label,"company's")
assert.equal(range(sentence,4,3),'was evident')
assert.equal(range(sentence,3,4),'was evident')
assert.equal(range('take on',0,1),'take on')
assert.equal(range('one, two',0,1),'')
assert.equal(range('buy-in',0,0),'buy-in')
assert.equal(await aiMode(),'manual')
const frag={gloss:'было заметно',meaning:'Прошедшее время',example:'His anger was evident.',translation:'Его гнев был заметен.'}
globalThis.fetch=async (url,options)=>{
 assert.deepEqual(JSON.parse(options.body),{en:'was evident',context:sentence})
 return worker.fetch(new Request(url,{...options,headers:{...options.headers,Origin:'https://dilucanton.github.io','Content-Length':String(Buffer.byteLength(options.body))}}),{AI:{run:async()=>({response:JSON.stringify(frag)})}})
}
assert.deepEqual(await lookup('was evident',sentence,new AbortController().signal),frag)
const assetWord={en:'appreciation',ru:'рост стоимости'}
const house=await another(assetWord,new AbortController().signal)
assert.match(house.example,/was evident/)
assert.notEqual((await another({...assetWord,lesson:house},new AbortController().signal)).example,house.example)
globalThis.fetch=real
console.log('Selection, context, translation, automatic defaults and manual preference passed')
import {enter,extend} from './phrase.ts'
const startLookup=enter({text:'The evidence favored the defendant.',index:4})
const nested=enter({text:'The defendant pleaded not guilty.',index:2},{...startLookup,result:frag,ru:'ответчик',scroll:30})
const plea={...extend(nested,4),ru:'не признал вину',result:frag}
assert.equal(range(plea.text,plea.index,plea.last),'pleaded not guilty')
let cursor=plea
for(let n=0;n<1000;n++)cursor=enter({text:'He pleaded guilty.',index:2},cursor)
for(let n=0;n<1000;n++)cursor=cursor.previous
assert.equal(cursor,plea)
assert.equal(cursor.ru,'не признал вину')
assert.equal(cursor.previous.ru,'ответчик')
assert.equal(cursor.previous.scroll,30)
assert.equal(cursor.previous.previous,undefined)
assert.equal(extend(plea,3).result,undefined)
assert.equal(extend(plea,3).previous,plea.previous)
console.log('Nested phrases, draft restoration and back navigation passed')
async function checkAI(en,ru,run){
 const body=JSON.stringify({en,ru})
 return worker.fetch(new Request('https://slx-context.antn210104.workers.dev/explain',{method:'POST',headers:{Origin:'https://dilucanton.github.io','Content-Type':'application/json','Content-Length':String(Buffer.byteLength(body)),'CF-Connecting-IP':'192.0.2.45'},body}),{AI:{run}})
}
let calls=0
const live=await checkAI('equity','собственный капитал',async()=>++calls===1?{response:'broken'}:{choices:[{message:{content:JSON.stringify(lesson)}}]})
assert.equal(calls,2)
assert.deepEqual(await live.json(),lesson)
const unavailable=async()=>({response:'broken'})
const local=await checkAI('equity','собственный капитал',unavailable)
assert.equal(local.headers.get('X-SLX-Source'),'local')
assert.match((await local.json()).meaning,/миллиона/)
assert.equal((await checkAI('equity','справедливость',unavailable)).status,502)
const direct=await checkAI('music','музыка',async()=>lesson)
assert.deepEqual(await direct.json(),lesson)
console.log('Schema, fallback and correct equity sense passed')
