export type Fragment={gloss:string,meaning:string,example:string,translation:string}
export function tokens(text:string){
 return Array.from(text.matchAll(/[A-Za-z]+(?:['’‑–-][a-zA-Z]+)*/g),m=>({start:m.index!,end:m.index!+m[0].length,label:m[0]}))
}
export function range(text:string,anchor:number,end:number){
 const list=tokens(text)
 const a=list[Math.min(anchor,end)],b=list[Math.max(anchor,end)]
 const value=text.slice(a.start,b.end)
 return value.length<=100&&!/[^a-zA-Z'’‑– -]/.test(value)?value:''
}
export async function lookup(en:string,context:string,signal:AbortSignal):Promise<Fragment>{
 const res=await fetch('https://slx-context.antn210104.workers.dev/lookup',{
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({en:en.replaceAll('‑','-'),context:context.replaceAll('‑','-')}),signal,credentials:'omit',referrerPolicy:'no-referrer'
 })
 if(res.status===429)throw Error('Слишком много запросов. Попробуйте позже.')
 if(!res.ok)throw Error('Не удалось получить перевод.')
 const x=await res.json()
 if(!['gloss','meaning','example','translation'].every(k=>typeof x?.[k]==='string'&&x[k].trim()&&x[k].length<=650))throw Error('Получен неполный ответ.')
 return x
}
