import {useRef,useState} from 'react'
import {Star,Volume2,RefreshCw,Trash2} from 'lucide-react'
import type {Word} from './model'

export function Favorite({word,toggle}:{word:Word,toggle:(word:Word)=>void}){
 return <button className="icon" aria-label={word.favorite?'Убрать из избранного':'В избранное'} aria-pressed={!!word.favorite} onClick={()=>toggle(word)}><Star size={20} fill={word.favorite?'currentColor':'none'}/></button>
}
export function Voice({word,notify}:{word:Word,notify:(s:string)=>void}){
 function speak(){
  const fail=()=>notify('Английский голос недоступен на устройстве')
  try{
   const speech=window.speechSynthesis
   const voice=speech.getVoices().filter(v=>v.localService&&/^en[-_]/i.test(v.lang)).sort((a,b)=>Number(b.lang==='en-US')-Number(a.lang==='en-US'))[0]
   if(!voice&&speech.getVoices().length)return fail()
   const u=new SpeechSynthesisUtterance(word.en)
   if(voice)u.voice=voice
   u.lang=voice?.lang||'en-US';u.rate=.88
   u.onerror=e=>{if(!['interrupted','canceled'].includes(e.error))fail()}
   speech.cancel();speech.speak(u)
  }catch{fail()}
 }
 return <button className="icon" aria-label="Произнести слово" onClick={speak}><Volume2 size={21}/></button>
}
export function Row({word,toggle,remove,edit}:{word:Word,toggle:(w:Word)=>void,remove:()=>void,edit:()=>void}){
 const [open,setOpen]=useState(false),start=useRef([0,0]),swiped=useRef(false)
 return <div className={'row'+(open?' revealed':'')}>
 <button className="trash" tabIndex={open?0:-1} aria-hidden={!open} disabled={!open} onClick={()=>{setOpen(false);remove()}}><Trash2 size={18}/>Удалить</button>
 <div className="slide" onTouchStart={e=>{const t=e.touches[0];start.current=[t.clientX,t.clientY];swiped.current=false}}
 onTouchEnd={e=>{const t=e.changedTouches[0],dx=t.clientX-start.current[0],dy=t.clientY-start.current[1]
 if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.5){setOpen(dx<0);swiped.current=true}}}
 onClickCapture={e=>{if(swiped.current||open){e.stopPropagation();if(!swiped.current)setOpen(false);swiped.current=false}}}>
 <button className="entry" onClick={edit}><div><b>{word.en}</b><p>{word.ru}</p></div></button>
 <Favorite word={word} toggle={toggle}/></div></div>
}

export function Update(){
 const [info,set]=useState(''),[busy,lock]=useState(false)
 async function check(){
  lock(true);set('Проверяем…')
  try{
   const reg=await navigator.serviceWorker.getRegistration()
   if(!reg||!navigator.onLine)throw Error()
   await reg.update()
   const worker=reg.installing
   if(worker)await new Promise<void>((ok,no)=>{
    const watch=()=>{if(worker.state==='redundant')no();else if(['installed','activating','activated'].includes(worker.state))ok()}
    worker.addEventListener('statechange',watch);watch()
   })
   const waiting=reg.waiting
   if(!waiting){set('Установлена последняя версия');return}
   set('Доступно обновление')
   if(!confirm('Перезапустить SLX для обновления? Текущая тренировка завершится.'))return
   navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true})
   waiting.postMessage('ACTIVATE')
  }catch{set('Не удалось проверить. Проверьте подключение к интернету.')}
  finally{lock(false)}
 }
 return <div><button className="entry" disabled={busy} onClick={check}><RefreshCw size={19}/>Проверить обновления</button>{info&&<p role="status">{info}</p>}</div>
}
