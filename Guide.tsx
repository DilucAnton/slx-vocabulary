import {useState} from 'react'
import {ArrowRight,ChevronLeft,Share,SquarePlus,Check,Smartphone,Copy,Layers,PenLine,BookOpen,Hand,X} from 'lucide-react'

const installed=window.matchMedia('(display-mode: standalone)').matches ||
 (navigator as Navigator & {standalone?:boolean}).standalone===true

function Installation({hasWords,back}:{hasWords:boolean,back:()=>void}){
 const [copied,copy]=useState(false)
 const url=new URL('./',location.href).href
 async function copyAddress(){
  try{await navigator.clipboard.writeText(url);copy(true)}
  catch{prompt('Скопируйте ссылку для Safari',url)}
 }
 return <div className="instructions">
  <img src="./180.png" alt="SLX" width="72" height="72"/>
  <h2>{installed?'Уже установлено':'На экран «Домой»'}</h2>
  {installed?<p>Вы открыли SLX с домашнего экрана. В настройках можно проверить готовность к работе без интернета.</p>:<>
   <p>{hasWords?'Сначала экспортируйте словарь в настройках. После установки откройте SLX с иконки и импортируйте файл.':'Установите SLX до добавления слов. У Safari и приложения отдельные словари.'}</p>
   <ol>
    <li><Share/><div>Откройте эту страницу в Safari и нажмите «Поделиться». Если кнопки нет, откройте меню «…».</div></li>
    <li><SquarePlus/><div>Прокрутите меню вниз и выберите «На экран Домой».</div></li>
    <li><Check/><div>Включите «Открыть как веб-приложение», если есть такой переключатель. Нажмите «Добавить».</div></li>
    <li><Smartphone/><div>Запустите SLX с домашнего экрана. В первый раз понадобится интернет.</div></li>
   </ol>
   <button className="quick" onClick={copyAddress}>{copied?<Check size={18}/>:<Copy size={18}/>}{copied?'Ссылка скопирована':'Скопировать ссылку для Safari'}</button>
  </>}
  <button className="primary" onClick={back}>Назад</button>
 </div>
}

type Props={hasWords:boolean,installOnly:boolean,exit:()=>void,finish:()=>void}
export function Guide({hasWords,installOnly,exit,finish}:Props){
 const [step,setStep]=useState(0),[install,show]=useState(installOnly),[flip,reveal]=useState(false)
 function move(n:number){setStep(n);reveal(false)}
 return <div className="guide">
  <header>
   {step>0&&!install?<button onClick={()=>move(step-1)}><ChevronLeft size={18}/>Назад</button>:<div className="brand"><img src="./mark.svg" width="48" alt="SLX"/>Vocabulary</div>}
   {install?<button aria-label="Закрыть" className="round" onClick={exit}><X size={19}/></button>:<button className="skip" onClick={exit}>Пропустить</button>}
  </header>
  {install?<Installation hasWords={hasWords} back={()=>installOnly?exit():show(false)}/>:<>
   <div className="slides" key={step}>
    {step===0?<><div className="preview paper">
      <small><BookOpen size={16}/>Пример</small>
      <i>“It is a truth universally <u>acknowledged</u>…”</i>
      <span>acknowledged <ArrowRight size={16}/> признанный</span>
    </div>
    <h2>Ваш словарь</h2>
    <p>Введите английское слово и свой перевод. Можно сохранить пример и заметку. Для нескольких слов выберите «Списком».</p></>:step===1?<><button className="preview demo" onClick={()=>reveal(!flip)} aria-pressed={flip}>
     <small>Пример карточки</small><strong>to glance</strong>
     {flip?<span>бросить взгляд</span>:<small><Hand size={17}/>Коснитесь для проверки</small>}
    </button>
    <h2>Сначала вспомните</h2><p>Коснитесь карточки, чтобы увидеть перевод. После «Не помню» и «С трудом» SLX отправит слово и перевод в Cloudflare Workers AI для разбора. Авторазбор можно отключить в настройках.</p></>:<>
    <div className="preview lessons"><span><BookOpen/>Слово → перевод</span><span><Layers/>Перевод → слово</span><span><PenLine/>Письмо по памяти</span></div>
    <h2>Выберите тренировку</h2>
    <p>В «Обучении» выберите режим, группу слов и число карточек. В «Прогрессе» смотрите историю ответов.</p>
    <p>Словарь хранится на этом устройстве. Для резервной копии выберите «Экспорт в JSON» в настройках.</p></>}
   </div>
   <div className="dots" aria-label={`Шаг ${step+1} из 3`}>{[0,1,2].map(n=><span key={n} className={n===step?'current':''}/>)}</div>
   <button className="primary" onClick={()=>step<2?move(step+1):finish()}>{step<2?'Далее':hasWords?'К повторению':'Добавить первое слово'}<ArrowRight size={19}/></button>
   {!installed&&<button className="quick" onClick={()=>show(true)}><SquarePlus size={19}/>Как установить на iPhone</button>}
  </>}
 </div>
}
