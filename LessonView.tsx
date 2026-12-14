import {useEffect,useState} from 'react'
import {explain,type Lesson} from './context.ts'
import type {Word,AiMode} from './model.ts'

export const privacy='Для нового разбора Cloudflare Workers AI получит слово и перевод с этой карточки. Заметки, примеры и история останутся на устройстве.'
type Props={word:Word,mode:AiMode,miss:boolean,select:(m:AiMode)=>void,save:(l:Lesson)=>void,close:()=>void}
export function LessonView({word,mode,miss,select,save,close}:Props){
 const [attempt,retry]=useState(0),[error,setError]=useState('')
 const lesson=word.lesson
 const ask=mode==='ask'&&!lesson
 useEffect(()=>{
  if(lesson||ask)return
  const controller=new AbortController()
  let active=true
  const timer=setTimeout(()=>controller.abort(),30000)
  setError('')
  explain(word,controller.signal).then(result=>{
   if(active)save(result)
  }).catch(e=>{
   if(active)setError(!navigator.onLine?'Для первого разбора нужен интернет.':e instanceof TypeError||controller.signal.aborted?'Нет ответа. Проверьте соединение.':e.message)
  }).finally(()=>clearTimeout(timer))
  return ()=>{active=false;clearTimeout(timer);controller.abort()}
 },[attempt,ask,lesson,word.id])
 return <div className="lesson">
  <div><h2 lang="en">{word.en}</h2><p>{word.ru}</p></div>
  {lesson?<><div>{lesson.meaning}</div>
   <div className="sample"><div lang="en">{lesson.example}</div><p>{lesson.translation}</p></div>
   <div><small>Оттенок смысла</small>{lesson.contrast}</div>
   <div><small>Как запомнить</small>{lesson.memory}</div>
   <small>Разбор ИИ может содержать ошибки</small>
  </>:ask?<><p>{privacy} Готовые разборы сохраняются и доступны офлайн.</p>
   <button className="primary" onClick={()=>select('auto')}>Разбирать после «Не помню»</button>
   <button onClick={()=>{select('manual');if(miss)close()}}>{miss?'Только по кнопке ⓘ':'Разобрать сейчас и далее по кнопке ⓘ'}</button>
  </>:error?<><p role="alert">{error}</p><button onClick={()=>retry(attempt+1)}>Попробовать снова</button></>:<p role="status">Подбираю пример и объяснение…</p>}
  {!ask&&<footer><button className="primary" onClick={close}>{miss?'Продолжить':'К карточке'}</button></footer>}
 </div>
}
