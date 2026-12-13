export type Fields={en:string,ru:string,book:string,note:string,example:string}
export type Word=Fields & {id:string,created:number,due:number,interval:number,ease:number,streak:number,reviews:number}
export type EventRow={id:string,time:number,mode:number,grade:number}
export type Data={version:1,words:Word[],history:EventRow[]}
export const empty:Data={version:1,words:[],history:[]}
export const norm=(s:string)=>s.normalize('NFKC').trim().toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ')
export const make=(f:Fields):Word=>({...f,id:crypto.randomUUID(),created:Date.now(),due:0,interval:0,ease:2.5,streak:0,reviews:0})
export const status=(w:Word)=>!w.reviews?'Новое':w.interval>=21?'Изучено':'В процессе'
export const day=86400000
// SM-2 with qualities 1, 3 and 4 and a short relearning step
export function score(w:Word,g:number,now=Date.now()):Word{
 const reviews=w.reviews+1
 if(g===2 && w.due>now)return {...w,reviews}
 const streak=g?w.streak+1:0
 const ease=Math.max(1.3,w.ease-[.54,.14,0][g])
 let interval=!g?0:streak===1?1:streak===2?6:Math.min(3650,Math.round(w.interval*w.ease))
 if(g===1)interval=Math.max(1,Math.round(interval*.6))
 const due=now+(interval*day||600000)
 if(g===1 && w.due>now && w.due<due)return {...w,reviews,ease}
 return {...w,reviews,streak,interval,ease,due}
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
