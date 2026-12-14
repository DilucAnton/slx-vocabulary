import {useEffect,useRef,useState} from 'react'
import {X,Plus,Check} from 'lucide-react'
import {type Word,norm} from './model.ts'
import {range,tokens,lookup,type Fragment} from './phrase.ts'

type Pick={text:string,index:number}
export type LibraryProps={words:Word[],add:(en:string,ru:string,example:string)=>Promise<boolean>}
export function Interactive({text,pick}:{text:string,pick:(v:Pick)=>void}){
 const parts=tokens(text)
 if(!parts.length)return <>{text}</>
 return <>{parts.map(({start,end,label},index)=><span key={start}>{text.slice(parts[index-1]?.end??0,start)}<button type="button" className="term" lang="en" onClick={()=>pick({text,index})}>{label}</button></span>)}{text.slice(parts.at(-1)!.end)}</>
}
export function Phrase({selection,back,words,add}:LibraryProps&{selection:Pick,back:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null)
 const {text,index}=selection
 const list=tokens(text)
 const [anchor,start]=useState(index),[last,finish]=useState(index)
 const en=range(text,anchor,last)
 const exists=words.find(w=>norm(w.en)===norm(en))
 const [busy,lock]=useState(false)
 useEffect(()=>{const d=dialog.current!;d.showModal();return ()=>d.close()},[])
 function choose(i:number){
  if(anchor!==last||!range(text,anchor,i))start(i)
  finish(i)
 }
 return <dialog className="phrase" ref={dialog} onCancel={e=>{e.stopPropagation();back()}} onClick={e=>{e.stopPropagation();if(e.target===dialog.current)back()}}>
  <article>
   <header><b>В контексте</b><button aria-label="Вернуться к разбору" className="round" onClick={back}><X size={20}/></button></header>
   <div className="pieces">{list.map(({label},i)=><button key={i} lang="en" disabled={busy} aria-pressed={i>=Math.min(anchor,last)&&i<=Math.max(anchor,last)} onClick={()=>choose(i)}>{label}</button>)}</div>
   <small>{anchor===last?'Для фразы нажмите на последнее слово':'Нажмите на слово, чтобы начать новый выбор'}</small>
   {en?<Detail key={en} en={en} text={text} busy={busy} exists={exists} save={async ru=>{
    lock(true)
    try{await add(en,ru,text)}finally{lock(false)}
   }}/>:<p>Выберите фрагмент короче 100 знаков.</p>}
  </article>
 </dialog>
}
function Detail({en,text,exists,save,busy}:{en:string,text:string,exists?:Word,save:(ru:string)=>Promise<void>,busy:boolean}){
 const [result,set]=useState<Fragment>(),[error,fail]=useState(''),[attempt,retry]=useState(0)
 const [ru,edit]=useState('')
 useEffect(()=>{
  const controller=new AbortController()
  let active=true
  fail('')
  const timer=setTimeout(async()=>{
   try{
    const x=await lookup(en,text,controller.signal)
    if(active){set(x);edit(x.gloss)}
   }catch(e){if(active)fail(!navigator.onLine?'Для перевода нужен интернет.':e instanceof TypeError||controller.signal.aborted?'Нет ответа. Попробуйте еще раз.':(e as Error).message)}
  },480)
  const deadline=setTimeout(()=>controller.abort(),25000)
  return ()=>{active=false;clearTimeout(timer);clearTimeout(deadline);controller.abort()}
 },[attempt])
 return <>
  <h2 lang="en">{en}</h2>
  {result?<><input aria-label="Перевод для словаря" value={ru} onChange={e=>edit(e.target.value)} readOnly={!!exists}/>
   <div>{result.meaning}</div>
   <div className="sample"><div lang="en">{result.example}</div><p>{result.translation}</p></div>
  </>:error?<><p role="alert">{error}</p><button className="alternate" onClick={()=>retry(attempt+1)}>Попробовать снова</button></>:<p role="status">Уточняю значение…</p>}
  {exists?<div className="inLibrary" role="status"><Check size={18}/>Уже в словаре</div>:result&&<button className="primary" disabled={busy||!ru.trim()} onClick={()=>save(ru.trim())}><Plus size={19}/>Добавить в словарь</button>}
 </>
}
