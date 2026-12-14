const fields=['meaning','example','translation','contrast','memory'] as const
export type Lesson=Record<typeof fields[number],string>
export function validLesson(x:unknown):x is Lesson{
 if(!x||typeof x!=='object')return false
 return fields.every(key=>{
  const value=(x as Lesson)[key]
  return typeof value==='string'&&value.trim().length>0&&value.length<=650
 })
}
export async function explain({en,ru}:{en:string,ru:string},signal:AbortSignal){
 const response=await fetch('https://slx-context.antn210104.workers.dev/explain',{
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({en,ru}),signal,credentials:'omit',referrerPolicy:'no-referrer'
 })
 if(response.status===429)throw Error('Лимит разборов исчерпан. Попробуйте позже.')
 if([400,413].includes(response.status))throw Error('Проверьте символы и длину записи. До 100 знаков на английском и 350 на русском.')
 if(!response.ok)throw Error('Сервис временно недоступен.')
 const lesson=await response.json()
 if(!validLesson(lesson))throw Error('Не удалось получить полный разбор.')
 return lesson
}
