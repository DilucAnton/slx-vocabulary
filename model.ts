import {validLesson,type Lesson} from './context.ts'
export type Fields={en:string,ru:string,book:string,note:string,example:string}
export type Word=Fields & {id:string,created:number,due:number,interval:number,ease:number,streak:number,reviews:number,stage?:number,favorite?:boolean,lesson?:Lesson}
export type EventRow={id:string,time:number,mode:number,grade:number}
export type Data={version:1,words:Word[],history:EventRow[]}
export const empty:Data={version:1,words:[],history:[]}
export const norm=(s:string)=>s.normalize('NFKC').trim().toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ')
export const make=(f:Fields):Word=>({...f,id:crypto.randomUUID(),created:Date.now(),due:0,interval:0,ease:2.5,streak:0,reviews:0})
export const status=(w:Word)=>!w.reviews?'Новое':w.interval>=30?'Выучено':'Изучаю'
export const day=86400000
const minute=60000
export const steps=[
 [5*minute,30*minute,day],
 [5*minute,day,3*day],
 [10*minute,2*day,7*day],
 [10*minute,3*day,14*day],
 [15*minute,7*day,30*day],
 [30*minute,14*day,60*day]
]
function stage(w:Word){
 if(w.lesson!==undefined&&!validLesson(w.lesson))throw Error()
 if(w.stage!==undefined)return w.stage
 // Infer the nearest step for 1.0 cards without rewriting their schedule.
 return [1,3,6,14,30].filter(n=>w.interval>=n).length
}
export function score(w:Word,g:number,now=Date.now()):Word{
 const i=stage(w),reviews=w.reviews+1
 const delay=steps[i][g],due=now+delay
 // Early practice cannot promote a word before its scheduled review.
 if(w.due>now && g>0 && (g===2||due>=w.due))return {...w,reviews}
 const next=g===0?0:g===1?Math.max(0,i-1):Math.min(5,i+1)
 return {...w,reviews,stage:next,streak:g?w.streak+1:0,interval:Math.floor(delay/day),
  due,ease:g===2?Math.min(2.5,w.ease+.1):Math.max(1.3,w.ease-(g===0?.35:.1))}
}
export function difficulty(history:EventRow[]){
 const summary=new Map<string,{n:number,points:number}>()
 for(let i=history.length-1;i>=0;i--){
  const e=history[i],r=summary.get(e.id)||{n:0,points:0}
  if(r.n>=5)continue
  r.n++;r.points+=2-e.grade;summary.set(e.id,r)
 }
 return (w:Word)=>{const r=summary.get(w.id);return r?r.points/r.n:0}
}
export const groups=['Все','Новые','Изучаю','Выучены','Сложные','Избранное']
export function belongs(w:Word,group:number,hard:(w:Word)=>number){
 return [true,!w.reviews,status(w)==='Изучаю',status(w)==='Выучено',hard(w)>=1,!!w.favorite][group]
}
export function order(by:number,hard:(w:Word)=>number){
 return (a:Word,b:Word)=>{
  if(by===1)return a.en.localeCompare(b.en,'en',{sensitivity:'base'})
  if(by===2||by===3)return Number(!a.reviews)-Number(!b.reviews)||(by===2?1:-1)*(hard(b)-hard(a)||a.interval-b.interval)
  return b.created-a.created
 }
}
export function rollback(d:Data,previous:Word):Data{
 if(d.history.at(-1)?.id!==previous.id)throw Error('Stale answer')
 const words=d.words.map(w=>w.id===previous.id?{...previous,en:w.en,ru:w.ru,example:w.example,note:w.note,favorite:w.favorite,lesson:w.lesson}:w)
 return {...d,words,history:d.history.slice(0,-1)}
}
export function queue(words:Word[],now=Date.now()){
 return words.filter(w=>w.due<=now).sort((a,b)=>Number(!a.reviews)-Number(!b.reviews)||a.ease-b.ease||a.due-b.due)
}
export function parse(s:string,book:string,words:Word[]){
 const seen=new Set(words.map(w=>norm(w.en))),added:Word[]=[],bad:number[]=[]
 let duplicates=0
 s.split('\n').forEach((line,i)=>{
 if(!line.trim())return
 const pair=line.match(/^(.+?)(?:[—–]|\s+-\s+|\t)(.+)$/)
 if(!pair||!pair[1].trim()||!pair[2].trim()){bad.push(i+1);return}
 const en=pair[1].trim()
 if(seen.has(norm(en))){duplicates++;return}
 seen.add(norm(en));added.push(make({en,ru:pair[2].trim(),book,note:'',example:''}))
 })
 return {added,bad,duplicates}
}
export function validate(data:Data){
 const ids=new Set(),names=new Set()
 const uint=(n:number)=>Number.isSafeInteger(n)&&n>=0&&n<8e15
 if(data?.version!==1||!Array.isArray(data.words)||!Array.isArray(data.history))throw Error()
 for(const w of data.words){
 if(![w.en,w.ru,w.book,w.example,w.note,w.id].every(x=>typeof x==='string')||!norm(w.en)||!norm(w.ru)||!w.id||ids.has(w.id)||names.has(norm(w.en))||![w.created,w.due,w.reviews,w.streak,w.interval].every(uint)||!Number.isFinite(w.ease)||w.ease<1.3||w.ease>2.5)throw Error()
 if(w.lesson!==undefined&&!validLesson(w.lesson))throw Error()
 if(w.stage!==undefined&&(!uint(w.stage)||w.stage>5))throw Error()
 if(w.favorite!==undefined&&typeof w.favorite!=='boolean')throw Error()
 ids.add(w.id);names.add(norm(w.en))
 }
 for(const e of data.history)if(!ids.has(e.id)||!uint(e.time)||![0,1,2].includes(e.grade)||![0,1,2].includes(e.mode))throw Error()
 return data
}
const open=()=>new Promise<IDBDatabase>((ok,no)=>{
 const r=indexedDB.open('SLXVocabulary',1)
 r.onupgradeneeded=()=>r.result.createObjectStore('library')
 r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)
})
export async function storage(next?:Data,previous?:Data){
 const db=await open()
 return new Promise<Data>((ok,no)=>{
 const tx=db.transaction('library',next?'readwrite':'readonly'),store=tx.objectStore('library'),get=store.get('data')
 get.onsuccess=()=>{if(next){
 if(previous&&JSON.stringify(get.result||empty)!==JSON.stringify(previous)){tx.abort();return}
 store.put(next,'data')
 }}
 tx.oncomplete=()=>{db.close();ok(next||get.result||empty)}
 tx.onabort=()=>{db.close();no(Error())}
 })
}

// Interface preferences are separate from dictionary backups.
export async function tourSeen(mark=false){
 const db=await open()
 return new Promise<boolean>((resolve,reject)=>{
  const tx=db.transaction('library',mark?'readwrite':'readonly')
  const store=tx.objectStore('library')
  const request=mark?store.put(true,'tour-v1'):store.get('tour-v1')
  tx.oncomplete=()=>{db.close();resolve(mark||request.result===true)}
  tx.onabort=()=>{db.close();reject(tx.error)}
 })
}

export async function reminder(next?:number){
 const db=await open()
 return new Promise<number>((resolve,reject)=>{
  const tx=db.transaction('library','readwrite'),store=tx.objectStore('library'),r=store.get('backup-due')
  let due=0
  r.onsuccess=()=>{due=next??r.result??(Date.now()+30*day);if(due!==r.result)store.put(due,'backup-due')}
  tx.oncomplete=()=>{db.close();resolve(due)}
  tx.onabort=()=>{db.close();reject(tx.error)}
 })
}

export type AiMode='ask'|'auto'|'manual'
export async function aiMode(next?:AiMode){
 const db=await open()
 return new Promise<AiMode>((resolve,reject)=>{
  const tx=db.transaction('library',next?'readwrite':'readonly'),store=tx.objectStore('library')
  if(next)store.put(next,'ai-mode-v1')
  const r=store.get('ai-mode-v1')
  tx.oncomplete=()=>{db.close();resolve(r.result==='auto'||r.result==='manual'?r.result:'ask')}
  tx.onabort=()=>{db.close();reject(tx.error)}
 })
}
