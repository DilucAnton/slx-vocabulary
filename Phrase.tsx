import {useLayoutEffect,useEffect,useRef,useState} from 'react'
import {ChevronLeft,X,Plus,Check} from 'lucide-react'
import {type Word,norm} from './model.ts'
import {range,tokens,lookup,enter,extend,type Level,type Selection as Pick,type Fragment} from './phrase.ts'


export type LibraryProps={words:Word[],add:(en:string,ru:string,example:string)=>Promise<boolean>}
export function Interactive({text,pick}:{text:string,pick:(v:Pick)=>void}){
 const parts=tokens(text)
 if(!parts.length)return <>{text}</>
 return <>{parts.map(({start,end,label},index)=><span key={start}>{text.slice(parts[index-1]?.end??0,start)}<button type="button" className="term" lang="en" onClick={()=>pick({text,index})}>{label}</button></span>)}{text.slice(parts.at(-1)!.end)}</>
}
export function Phrase({selection,back,words,add}:LibraryProps&{selection:Pick,back:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null)
 const pieces=useRef<HTMLDivElement>(null)
 const [level,show]=useState(()=>enter(selection))
 const {text,index:anchor,last,previous}=level
 const list=tokens(text)
 const en=range(text,anchor,last)
 const exists=words.find(w=>norm(w.en)===norm(en))
 const [busy,lock]=useState(false)
 useLayoutEffect(()=>{const d=dialog.current!;d.showModal();return ()=>d.close()},[])
 useLayoutEffect(()=>{
  const d=dialog.current!,p=pieces.current!
  d.scrollTop=level.scroll??0
  if(level.piecesScroll!==undefined)p.scrollTop=level.piecesScroll
  else{
   const el=p.querySelector<HTMLElement>('[aria-pressed=true]')
   if(el)p.scrollTop+=el.getBoundingClientRect().top-p.getBoundingClientRect().top-44
  }
 },[previous])
 function up(){if(previous)show(previous);else back()}
 function open(next:Pick,result:Fragment,ru:string){
  if(busy)return
  show(enter(next,{...level,result,ru,scroll:dialog.current?.scrollTop,piecesScroll:pieces.current?.scrollTop}))
 }
 return <dialog className="phrase" ref={dialog} onCancel={e=>{e.preventDefault();e.stopPropagation();up()}} onClick={e=>{e.stopPropagation();if(e.target===dialog.current)up()}}>
  <article>
   <header><button aria-label="Назад" className="round" onClick={up}><ChevronLeft/></button><b>В контексте</b><button aria-label="Вернуться к разбору" className="round" onClick={back}><X size={20}/></button></header>
   <div ref={pieces} className="pieces">{list.map(({label},i)=><button key={i} lang="en" disabled={busy} aria-pressed={i>=Math.min(anchor,last)&&i<=Math.max(anchor,last)} onClick={()=>show(extend(level,i))}>{label}</button>)}</div>
   <small>{anchor===last?'Для фразы нажмите на последнее слово':'Нажмите на слово, чтобы начать новый выбор'}</small>
   {en?<Detail key={JSON.stringify([level.depth,text,anchor,last,!!level.result])} level={level} open={open} en={en} text={text} busy={busy} exists={exists} save={async ru=>{
    lock(true)
    try{await add(en,ru,text)}finally{lock(false)}
   }}/>:<p>Выберите фрагмент короче 100 знаков.</p>}
  </article>
 </dialog>
}
function Detail({level,open,en,text,exists,save,busy}:{level:Level,open:(next:Pick,result:Fragment,ru:string)=>void,en:string,text:string,exists?:Word,save:(ru:string)=>Promise<void>,busy:boolean}){
 const [result,set]=useState<Fragment|undefined>(level.result),[error,fail]=useState(''),[attempt,retry]=useState(0)
 const [ru,edit]=useState(level.ru??'')
 const rich=(value:string)=>result?<Interactive text={value} pick={next=>open(next,result,ru)}/>:value
 useEffect(()=>{
  if(level.result)return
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
   <div>{rich(result.meaning)}</div>
   <div className="sample"><div lang="en">{rich(result.example)}</div><p>{rich(result.translation)}</p><small className="hint">Нажмите на слово для нового разбора</small></div>
  </>:error?<><p role="alert">{error}</p><button className="alternate" onClick={()=>retry(attempt+1)}>Попробовать снова</button></>:<p role="status">Уточняю значение…</p>}
  {exists?<div className="inLibrary" role="status"><Check size={18}/>Уже в словаре</div>:result&&<button className="primary" disabled={busy||!ru.trim()} onClick={()=>save(ru.trim())}><Plus size={19}/>Добавить в словарь</button>}
 </>
}
