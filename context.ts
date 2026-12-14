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

export function showAfterGrade(grade:number,mode:'auto'|'manual'){
 return mode!=='manual'&&(grade===0||grade===1)
}

const comparable=(s:string)=>s.toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
export async function another(word:{en:string,ru:string,lesson?:Lesson},signal:AbortSignal){
 const old=word.lesson
 if(word.en.trim().toLowerCase()==='appreciation'&&/рост стоимости|рост цены|повышение стоимости/i.test(word.ru)&&old?.example!==asset.example&&old?.example!==home.example)return home
 if(old?.example===home.example&&word.en.trim().toLowerCase()==='appreciation')return asset
 for(let i=0;i<2;i++){
  signal.throwIfAborted()
  const next=await explain(word,signal)
  if(!old||(['meaning','example','memory'] as const).every(k=>comparable(old[k])!==comparable(next[k])))return next
 }
 throw Error('ИИ повторил предыдущий вариант. Попробуйте позже.')
}

const asset:Lesson={
 meaning:'Ты купил акцию за 100 долларов. Сейчас ее можно продать за 130. Эти 30 долларов прироста и называют appreciation, даже если акция все еще у тебя.',
 example:'The stock saw 30% appreciation in a year.',
 translation:'За год акция подорожала на 30%.',
 contrast:'Capital appreciation означает рост стоимости актива. Дивиденды считают отдельно.',
 memory:'Квартира подорожала, пока ты сдавал ее в аренду. Что здесь называют appreciation, арендную плату или разницу в цене?'
}
const home:Lesson={
 meaning:'После открытия метро за твою квартиру предлагают 12 миллионов вместо 10. Пока ты в ней живешь, она уже стала дороже на 2 миллиона.',
 example:'Home price appreciation was evident near the new station.',
 translation:'Рядом с новой станцией жилье заметно подорожало.',
 contrast:'В сочетании home price appreciation речь идет о ценах на жилье. В show appreciation то же слово означает благодарность.',
 memory:'Вчера за картину предлагали 500 долларов, сегодня уже 700. Как по-английски назвать этот прирост?'
}
