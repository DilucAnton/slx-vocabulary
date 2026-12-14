import {useEffect,useState} from 'react'
import {another,type Lesson} from './context.ts'
import type {Word,AiMode} from './model.ts'

export const privacy='Для нового разбора Cloudflare Workers AI получит слово и перевод с этой карточки. Заметки, примеры и история останутся на устройстве.'
type Props={word:Word,mode:AiMode,miss:boolean,select:(m:AiMode)=>void,save:(l:Lesson)=>Promise<boolean>,close:()=>void}
export function LessonView({word,mode,miss,select,save,close}:Props){
 const [attempt,retry]=useState(0),[error,setError]=useState('')
 const lesson=word.lesson
 const [refresh,setRefresh]=useState(false)
 const ask=mode==='ask'&&(!lesson||refresh)
 const loading=(!lesson||refresh)&&!ask&&!error
 function request(){setError('');setRefresh(!!lesson);retry(n=>n+1)}
 useEffect(()=>{
  if((lesson&&!refresh)||ask)return
  const controller=new AbortController()
  let active=true
  const timer=setTimeout(()=>controller.abort(),30000)
  setError('')
  another(word,controller.signal).then(async result=>{
   if(!active)return
   const saved=await save(result)
   if(active&&!saved)setError('Не удалось сохранить разбор.')
  }).catch(e=>{
   if(active)setError(!navigator.onLine?'Для нового разбора нужен интернет.':e instanceof TypeError||controller.signal.aborted?'Нет ответа. Проверьте соединение.':e.message)
  }).finally(()=>{clearTimeout(timer);if(active)setRefresh(false)})
  return ()=>{active=false;clearTimeout(timer);controller.abort()}
 },[attempt,ask,word.id])
 return <div className="lesson">
  <div><h2 lang="en">{word.en}</h2><p>{word.ru}</p></div>
  {lesson&&!ask?<><div>{lesson.meaning}</div>
   <div className="sample"><div lang="en">{lesson.example}</div><p>{lesson.translation}</p></div>
   <div><small>Оттенок смысла</small>{lesson.contrast}</div>
   <div><small>Как запомнить</small>{lesson.memory}</div>
   <small>Разбор ИИ может содержать ошибки</small>
   {error&&<p role="alert">{error}</p>}
   <button className="alternate" disabled={loading} onClick={request}>{loading?'Ищу другой пример…':'Объяснить иначе'}</button>
  </>:ask?<><p>{privacy} Готовые разборы сохраняются и доступны офлайн.</p>
   <button className="primary" onClick={()=>select('auto')}>После «Не помню» и «С трудом»</button>
   <button onClick={()=>{select('manual');if(miss&&!refresh)close()}}>{miss?'Только по кнопке ⓘ':'Разобрать сейчас и далее по кнопке ⓘ'}</button>
  </>:error?<><p role="alert">{error}</p><button onClick={request}>Попробовать снова</button></>:<p role="status">Подбираю пример и объяснение…</p>}
  {!ask&&<footer><button className="primary" onClick={close}>{miss?'Продолжить':'К карточке'}</button></footer>}
 </div>
}
