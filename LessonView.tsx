import {useEffect,useState} from 'react'
import {another,type Lesson} from './context.ts'
import {Interactive,Phrase,type LibraryProps} from './Phrase'
import type {Word} from './model.ts'

export const privacy='Для разбора Cloudflare Workers AI получает слово и перевод. При нажатии на английский текст отправляется выбранный фрагмент и блок разбора с ним. Личные заметки и история остаются на устройстве.'
type Props=LibraryProps&{word:Word,miss:boolean,save:(l:Lesson)=>Promise<boolean>,close:()=>void}
export function LessonView({word,words,miss,add,save,close}:Props){
 const [attempt,retry]=useState(0),[error,setError]=useState('')
 const lesson=word.lesson
 const [refresh,setRefresh]=useState(false)
 const [selection,pick]=useState<{text:string,index:number}>()
 const rich=(text:string)=>loading?text:<Interactive text={text} pick={pick}/>
 const loading=(!lesson||refresh)&&!error
 function request(){setError('');setRefresh(!!lesson);retry(n=>n+1)}
 useEffect(()=>{
  if((lesson&&!refresh))return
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
 },[attempt,word.id])
 return <div className="lesson">
  <div><h2 lang="en">{rich(word.en)}</h2><p>{rich(word.ru)}</p></div>
  {lesson?<><div>{rich(lesson.meaning)}</div>
   <div className="sample"><div lang="en">{rich(lesson.example)}</div><p>{rich(lesson.translation)}</p><small className="hint">Нажмите на английское слово для перевода</small></div>
   <div><small>Как употреблять</small>{rich(lesson.contrast)}</div>
   <div><small>Для запоминания</small>{rich(lesson.memory)}</div>
   <small>Разбор ИИ может содержать ошибки</small>
   {error&&<p role="alert">{error}</p>}
   <button className="alternate" disabled={loading} onClick={request}>{loading?'Ищу другой пример…':'Объяснить иначе'}</button>
  </>:error?<><p role="alert">{error}</p><button onClick={request}>Попробовать снова</button></>:<p role="status">Подбираю пример и объяснение…</p>}
  <footer><button className="primary" onClick={close}>{miss?'Продолжить':'К карточке'}</button></footer>
  {selection&&<Phrase words={words} add={add} selection={selection} back={()=>pick(undefined)}/>}
 </div>
}
