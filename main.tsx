import {useEffect,useState,useRef,useMemo} from 'react'
import {createRoot} from 'react-dom/client'
import {aiMode,type AiMode} from './model.ts'
import {showAfterGrade} from './context.ts'
import {LessonView,privacy} from './LessonView'
import {Info,House,BookOpen,Layers,ChartNoAxesColumn,Plus,Settings2,X,Search,Star,ArrowDownWideNarrow,ChevronDown,ArrowDownToLine,ArrowUpFromLine,ArrowLeftRight,PenLine,Check,Hand,Shuffle,Clock3,RotateCcw} from 'lucide-react'
import {type Word,type Data,status,norm,make,score,queue,parse,validate,storage,empty,day} from './model.ts'
import {Guide} from './Guide'
import {Favorite,Row,Update} from './Controls'
import {tourSeen,reminder,difficulty,groups,belongs,order,rollback} from './model.ts'
import './style.css'

const tabs=['Главная','Словарь','Обучение','Прогресс'],modes=['Вспомнить перевод','Вспомнить слово','Написать по памяти'],grades=['Не помню','С трудом','Помню']
const sorts=['Сначала недавние','По алфавиту A–Z','Чаще забываю','Лучше помню']
const longDate=(t:number)=>new Date(t).toLocaleString('ru',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})
const shuffle=(ws:Word[])=>{const a=ws.map(w=>w.id);for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function Illustration(){
return <svg className="art" viewBox="0 0 240 162" fill="none" aria-hidden>
{[1,-1].map(s=><g key={s} transform={'translate(120 0) scale('+s+' 1)'}>{Array.from({length:18},(_,i)=><path key={i} d={`M0 128 Q30 ${78+2*i} ${53+i*2.7} ${60+3.1*i} L${78+i*1.6} ${17+4.4*i} Q28 ${27+3*i} 0 95Z`} stroke={i===0?'white':'#c6c7cb'} strokeOpacity={1-i*.034} strokeWidth=".8"/>)}</g>)}
{[[124,31,9],[99,52,4],[147,10,3]].map(([x,y,r])=><path key={x} fill="white" transform={`translate(${x} ${y}) scale(${r/10})`} d="M0 -14Q1 0 11 0Q1 1 0 14Q-1 1-11 0Q-1 0 0-14"/>)}
</svg>}
function App(){
 const [data,set]=useState<Data>(empty),[ready,readySet]=useState(false),[offline,off]=useState(false)
 const [tab,T]=useState(0),[sheet,S]=useState(''),[edit,E]=useState<Word>(),[bulk,B]=useState(false),[error,err]=useState(''),[toast,msg]=useState(''),[busy,lock]=useState(false)
 const [search,Q]=useState(''),[group,F]=useState(0),[sort,O]=useState(0),[source,A]=useState(0),[size,L]=useState(0),[mode,M]=useState(0),[session,J]=useState<string[]|null>(null)
 const [now,N]=useState(Date.now),[pick,P]=useState(''),[shown,R]=useState(false),[answer,U]=useState(''),[count,C]=useState(0)
 const dlg=useRef<HTMLDialogElement>(null),file=useRef<HTMLInputElement>(null),saving=useRef(false)
 const [last,remember]=useState<{word:Word,session:string[]|null,answer:string}|null>(null)
 const [backup,setBackup]=useState(Infinity)
 const {words,history}=data
 const [ai,setAi]=useState<AiMode>('manual'),[target,setTarget]=useState({id:'',miss:false})
 const focus=sheet==='lesson'?words.find(x=>x.id===target.id):undefined
 function selectAi(value:AiMode){setAi(value);void aiMode(value).catch(()=>alert('Не удалось сохранить выбор для следующего запуска.'))}
 function showLesson(id:string,miss=false){setTarget({id,miss});S('lesson')}
 const hard=useMemo(()=>difficulty(history),[history])
 const sets=useMemo(()=>groups.map((_,i)=>words.filter(w=>belongs(w,i,hard))),[words,hard])
 const due=queue(words,now),train=sets[source],amount=Math.min(size||train.length,train.length)
 const w=words.find(x=>x.id===(session?session[0]:pick))||due[0]||words[0],m=session?mode:0
 const filtered=useMemo(()=>sets[group].filter(x=>[x.en,x.ru].some(v=>norm(v).includes(norm(search)))).sort(order(sort,hard)),[sets,group,search,sort,hard])
 const difficult=sets[4].slice().sort(order(2,hard)).slice(0,5)
 const percent=words.length?Math.floor(100*sets[3].length/words.length):0
 function postpone(days:number){const until=Date.now()+days*day;setBackup(until);void reminder(until).catch(()=>{})}
 function toggle(x:Word){save({...data,words:words.map(v=>v.id===x.id?{...v,favorite:!v.favorite}:v)},()=>{})}
 function undo(){
  if(!last||busy)return
  save(rollback(data,last.word),()=>{J(last.session);P(last.word.id);U(last.answer);R(true);remember(null);N(Date.now());window.scrollTo(0,0)})
 }
 const reset=()=>{R(false);U('')}
 function choose(ws:Word[],skip=''){
 const t=Date.now(),q=queue(ws,t)
 const pool=ws.length>1?ws.filter(x=>x.id!==skip):ws
 N(t);P((q[0]||pool[Math.floor(Math.random()*pool.length)])?.id||'');reset()
 }
 function go(i:number){remember(null);T(i);J(null);reset();if(!i)choose(words);window.scrollTo(0,0)}
 async function close(){if(sheet==='guide')await tourSeen(true).catch(()=>{});S('');err('');dlg.current?.close()}
 function form(x?:Word){E(x);B(false);err('');S('edit');if(!dlg.current?.open)dlg.current?.showModal();setTimeout(()=>dlg.current?.querySelector('input')?.focus(),20)}
 useEffect(()=>{
 reminder().then(setBackup).catch(()=>{})
 Promise.all([storage(),tourSeen().catch(()=>true),aiMode().catch(()=>"manual" as const)]).then(([d,seen,pref])=>{setAi(pref);set(d);choose(d.words);readySet(true);if(!seen)S('guide')}).catch(()=>alert('Не удалось открыть хранилище. Проверьте доступ к данным сайта и обновите страницу.'))
 if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>off(true)).catch(()=>off(false))
 const tick=setInterval(()=>N(Date.now()),15000)
 function resize(){document.documentElement.style.setProperty('--vh',(visualViewport?.height||innerHeight)+'px')}
 resize();visualViewport?.addEventListener('resize',resize)
 return ()=>{clearInterval(tick);visualViewport?.removeEventListener('resize',resize)}
 },[])
 useEffect(()=>{
 function resume(){if(!document.hidden){N(Date.now());if(tab===0&&!sheet)choose(words)}}
 document.addEventListener('visibilitychange',resume);return ()=>document.removeEventListener('visibilitychange',resume)
 },[words,tab,sheet])
 useEffect(()=>{if(toast){const t=setTimeout(()=>msg(''),2200);return ()=>clearTimeout(t)}},[toast])
 useEffect(()=>{if(sheet&&!dlg.current?.open)dlg.current?.showModal();dlg.current?.scrollTo(0,0)},[sheet])
 async function save(d:Data,done:()=>void){
 if(saving.current)return false
 saving.current=true;lock(true)
 try{await storage(d,data);set(d);done();return true}catch{alert('Не удалось сохранить. Проверьте свободное место и обновите страницу, если словарь открыт в другой вкладке.');return false}
 finally{saving.current=false;lock(false)}
 }
 function submit(f:FormData){
 const v=(k:string)=>String(f.get(k)||'').trim()
 const fields={en:v('en'),ru:v('ru'),book:edit?.book||'',note:v('note'),example:v('example')}
 let ws:Word[],message='Сохранено'
 if(bulk){
 const {added,bad,duplicates}=parse(v('lines'),fields.book,words)
 if(bad.length)return err('Проверьте строки '+bad.join(', ')+'. Нужен разделитель « — »')
 if(!added.length)return err('Нет новых слов для добавления')
 ws=[...words,...added];message='Добавлено '+added.length+(duplicates?' · Пропущено '+duplicates:'')
 }else{
 if(!fields.en||!fields.ru)return err('Заполните слово и перевод')
 if(words.some(x=>x.id!==edit?.id&&norm(x.en)===norm(fields.en)))return err('Это слово уже есть в словаре')
 ws=edit?words.map(x=>x.id===edit.id?{...x,...fields,lesson:x.en===fields.en&&x.ru===fields.ru?x.lesson:undefined}:x):[...words,make(fields)]
 }
 save({...data,words:ws},()=>{close();msg(message);if(!edit){choose(ws);F(0);Q('')}})
 }
 function remove(target:Word){
 if(!confirm('Удалить «'+target.en+'» и историю его повторений?'))return
 const ws=words.filter(x=>x.id!==target.id)
 save({...data,words:ws,history:history.filter(e=>e.id!==target.id)},()=>{
 close();remember(null);if(session){J(session.filter(id=>id!==target.id));C(count-1)}
 choose(ws);msg('Слово удалено')})
 }
 function rate(grade:number){
 const time=Date.now(),ws=words.map(x=>x===w?score(x,grade,time):x)
 save({...data,words:ws,history:[...history,{time,grade,mode:m,id:w.id}]},()=>{remember({word:w,session,answer});choose(ws,w.id);if(session)J(session.slice(1));if(showAfterGrade(grade,ai))showLesson(w.id,true);window.scrollTo(0,0)})
 }
 function download(){
 const url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'})),a=document.createElement('a')
 a.href=url;a.download='SLX-'+new Date().toISOString().slice(0,10)+'.json';a.click();postpone(30);setTimeout(()=>URL.revokeObjectURL(url),60000)
 }
 async function restore(f:File){
 try{const d=validate(JSON.parse(await f.text()))
 if(confirm('В копии слов '+d.words.length+', ответов '+d.history.length+'. Заменить весь текущий словарь и прогресс?'))save(d,()=>{close();T(0);J(null);choose(d.words);F(0);A(0);remember(null);Q('');msg('Словарь восстановлен')})
 }catch{err('Файл поврежден или создан в другом формате')}
 }
 const add=<button className="primary" onClick={()=>form()}><Plus/>Добавить слово</button>
 const blank=<section className="card blank"><Illustration/><h2>Первое слово</h2><p>Добавьте слово и перевод,<br/>чтобы начать повторение</p></section>
 const undoButton=last&&<button className="undo" disabled={busy} onClick={undo} aria-label="Отменить последний ответ"><RotateCcw size={16}/>Отменить</button>
 const correct=w&&norm(answer)===norm(w.en)
 const days=Array.from({length:7},(_,i)=>{const d=new Date(now);d.setDate(d.getDate()-6+i);return d})
 const bars=days.map(d=>history.filter(e=>new Date(e.time).toDateString()===d.toDateString()).length)
 if(!ready)return <main>Открываем словарь…</main>
 return <><main>
 <header><div className="brand"><img src="./mark.svg" width="57" alt="SLX"/>Vocabulary</div><button className="round" aria-label="Настройки" onClick={()=>S('settings')}><Settings2 size={20}/></button></header>
 <div className="headline"><h1>{session?'Тренировка':tab?tabs[tab]:'Сегодня'}</h1>{session?<button onClick={()=>go(2)}>Закончить</button>:tab===0?<small><Clock3 size={15}/>К повторению · {due.length}</small>:tab===1?<button className="round white" aria-label="Добавить слово" onClick={()=>form()}><Plus/></button>:null}</div>
 {tab===0&&words.length>0&&backup<=now&&<div className="reminder"><button onClick={download}><ArrowDownToLine size={19}/>Сохранить копию словаря</button><button className="icon" aria-label="Напомнить через неделю" onClick={()=>postpone(7)}><X size={18}/></button></div>}
 {session?.length===0?<><section className="card blank"><Check size={44}/><h2>Готово</h2><p>Пройдено карточек · {count}</p>{undoButton}</section><button className="primary" onClick={()=>go(2)}>К тренировкам</button></>:tab===0||session?<>{!w?blank:<>
 <section key={w.id+':'+w.reviews} className="card study">
 <div className="top"><span>{session?count-session.length+1+' / '+count:w.due>now?'Дополнительно':status(w)}</span>
 <div className="tools">
 <button className="icon" aria-label="Разбор слова" onClick={()=>showLesson(w.id)}><Info size={20}/></button>
 <Favorite word={w} toggle={toggle}/><button className="icon" aria-label="Изменить слово" onClick={()=>form(w)}><PenLine size={19}/></button>
 </div></div>
 <div className="center"><h2 lang={m?'ru':'en'}>{m?w.ru:w.en}</h2>
 {shown&&<div className="solution">{m===2&&<small>{correct?'Верно':answer?'Ваш ответ · '+answer:'Ответ пропущен'}</small>}<h3>{m?w.en:w.ru}</h3>{w.example&&<p><i>{w.example}</i></p>}{w.note&&<p>{w.note}</p>}</div>}
 </div>
 {!shown&&m!==2&&<><small><Hand size={17}/>Коснитесь, чтобы увидеть ответ</small><button aria-label="Показать перевод" className="reveal" onClick={()=>R(true)}/></>}
 {m===2&&!shown&&<form onSubmit={e=>{e.preventDefault();R(true)}}><input lang="en" autoCapitalize="none" autoComplete="off" autoCorrect="off" spellCheck={false} placeholder="Ответ на английском" value={answer} onChange={e=>U(e.target.value)}/><button className="primary">{answer?'Проверить':'Показать ответ'}</button></form>}
 </section>
 {shown&&<div className="grades">{grades.map((g,i)=><button disabled={busy} key={g} onClick={()=>rate(i)}>{g}</button>)}</div>}
 </>}{last||shown?<div className="actions">{undoButton}{!session&&<button className="quick" onClick={()=>form()}><Plus size={18}/>Добавить слово</button>}</div>:!session&&add}</>:tab===1?<>
 <div className="search"><Search size={20}/><input type="search" placeholder="Поиск по словарю" value={search} onChange={e=>Q(e.target.value)}/>
 <button className="icon" aria-pressed={group===5} aria-label="Избранное" onClick={()=>F(group===5?0:5)}><Star size={19} fill={group===5?'currentColor':'none'}/></button>
 <label className="sort"><ArrowDownWideNarrow size={20}/><select aria-label="Сортировка" value={sort} onChange={e=>O(+e.target.value)}>{sorts.map((s,i)=><option value={i} key={s}>{s}</option>)}</select></label></div>
 <div className="segments">{groups.slice(0,4).map((s,i)=><button key={i} aria-pressed={group===i} onClick={()=>F(i)}>{s}<small>{sets[i].length}</small></button>)}</div>
 {(group===5||sort!==0)&&<small>{group===5?'Избранное · '+filtered.length+' · ':''}{sorts[sort]}</small>}
 {!words.length?<>{blank}{add}</>:!filtered.length?<p>{group===5&&!search?'Нажмите звезду рядом со словом, чтобы добавить его в избранное.':'Ничего не найдено'}</p>:<div>{filtered.map(x=><Row key={x.id} word={x} toggle={toggle} edit={()=>form(x)} remove={()=>remove(x)}/>)}</div>}
 </>:tab===2?<>
 <div className="panel">{modes.map((s,i)=>{const Icon=[BookOpen,ArrowLeftRight,PenLine][i];return <button key={s} className="entry" onClick={()=>M(i)}><Icon/><div>{s}<p>{['Английский → Русский','Русский → Английский','Ввод на английском'][i]}</p></div><span className={'radio '+(i===mode?'checked':'')}/></button>})}</div>
 <label className="select training"><span>{source?groups[source]:'Все слова'} · {train.length}</span><ChevronDown size={18}/><select aria-label="Группа слов" value={source} onChange={e=>A(+e.target.value)}>{groups.map((s,i)=><option value={i} key={s}>{i?s:'Все слова'} · {sets[i].length}</option>)}</select></label>
 <small>Количество карточек</small>
 <div className="segments">{[10,20,30,0].map(n=><button key={n} aria-pressed={size===n} onClick={()=>L(n)}>{n||'Все'}</button>)}</div>
 <p>{!train.length&&words.length?'В этой группе пока нет слов. Выберите другую группу.':size>train.length?'Доступно карточек · '+amount:'Каждое слово встретится один раз. Ответы влияют на расписание.'}</p>
 <div style={{flex:1}}/>{words.length?<button className="primary" disabled={!amount} onClick={()=>{reset();remember(null);J(shuffle(train).slice(0,amount));C(amount);window.scrollTo(0,0)}}><Shuffle size={20}/>Начать тренировку · {amount}</button>:add}
 </>:<>
 <div className="panel mastery"><div className="filters"><b>Выучено · {percent}%</b><small>К повторению · {due.length}</small></div><div><span style={{width:percent+'%'}}/></div></div>
 <div className="stats">{['Всего слов','Новые','Изучаю','Выучены'].map((s,i)=><div className="panel" key={s}><small>{s}</small><strong>{sets[i].length}</strong></div>)}</div>
 <div className="panel chart"><b>Ответы за неделю</b><div className="bars">{bars.map((v,i)=><div key={i}>{v}<em style={{height:3+66*v/Math.max(1,...bars)}}/>{days[i].toLocaleDateString('ru',{weekday:'short'})}</div>)}</div></div>
 <b>Самые сложные</b>
 {difficult.length?<div className="panel">{difficult.map(x=><button className="entry" key={x.id} onClick={()=>form(x)}><div>{x.en}<p>{x.ru}</p></div><PenLine size={16}/></button>)}</div>:<p>Здесь появятся слова, которые трудно вспомнить.</p>}
 <b>История</b>{!history.length?<p>Здесь появятся результаты повторений</p>:<History data={data}/>}
 </>}
 </main>
 <nav>{[House,BookOpen,Layers,ChartNoAxesColumn].map((Icon,i)=><button key={i} className={tab===i?'active':''} onClick={()=>go(i)}><Icon size={23}/>{tabs[i]}</button>)}</nav>
 {toast&&<aside>{toast}</aside>}
 <dialog ref={dlg} onCancel={close} onClick={e=>{if(e.target===dlg.current)close()}}>
 <article>{sheet==='guide'||sheet==='install'?<Guide hasWords={!!words.length} installOnly={sheet==='install'} exit={()=>sheet==='install'?S('settings'):close()} finish={async()=>{await close();go(0);if(!words.length)form()}}/>:<><header><b>{focus?'Разбор слова':sheet==='settings'?'Данные и настройки':edit?'Редактирование':'Добавить слово'}</b><button className="round" onClick={close} aria-label="Закрыть"><X size={20}/></button></header>
 {focus?<LessonView word={focus} miss={target.miss} close={close} words={words} add={async(en,ru,example)=>{
  if(words.some(x=>norm(x.en)===norm(en)))return false
  const made=make({en,ru,example,book:'',note:''})
  return save({...data,words:[...words,made]},()=>{})
 }}
 save={lesson=>save({...data,words:words.map(x=>x===focus?{...x,lesson}:x)},()=>{})}/>:sheet==='settings'?<>
 <div className="panel"><button className="entry" role="switch" aria-checked={ai==='auto'} onClick={()=>selectAi(ai==='auto'?'manual':'auto')}><Info/>Разбор после «Не помню» и «С трудом» <span>{ai==='auto'?'Вкл':'Выкл'}</span></button></div>
 <p>{privacy} Нажмите ⓘ на карточке для ручного разбора.</p>
 <div className="panel"><button className="entry" onClick={()=>S('guide')}><BookOpen/>Как пользоваться SLX</button><button className="entry" onClick={()=>S('install')}><House/>Установка на iPhone</button></div>
 <div className="panel"><div className="version">SLX Vocabulary · 1.3.1</div><Update/></div><p>{offline?'Готово к работе без интернета':'Офлайн-копия пока не готова'}</p>
 <div className="panel"><button className="entry" onClick={download}><ArrowDownToLine/>Экспорт в JSON</button><button className="entry" onClick={()=>file.current?.click()}><ArrowUpFromLine/>Импорт из JSON</button></div>
 <input hidden ref={file} type="file" accept=".json,application/json" onChange={e=>{const f=e.target.files?.[0];if(f)restore(f);e.target.value=''}}/>
 <p>Слова и история хранятся только в этом приложении на устройстве. Сохраняйте копию в «Файлы» перед переустановкой или очисткой данных.</p>
 <details><summary>Как устроены повторения</summary><p>Новые слова еще не оценивали. «Помню» по расписанию увеличивает интервал до 1, 3, 7, 14, 30 и 60 дней. «С трудом» дает от 30 минут до 14 дней. «Не помню» возвращает слово через 5–30 минут. Уверенный ответ раньше срока сохраняет дату. Статус «Выучено» начинается с 30 дней. Сложные слова определяются по последним пяти ответам. В эту группу попадают слова, у которых ответов «Не помню» не меньше, чем «Помню», включая слова только с оценками «С трудом».</p></details>
 </>:sheet==='edit'&&<>
 {!edit&&<div className="switch">{['Одно слово','Списком'].map((s,i)=><button key={s} className={bulk===!!i?'on':''} onClick={()=>{B(!!i);err('')}}>{s}</button>)}</div>}
 <form key={edit?.id||String(bulk)} autoComplete="off" onSubmit={e=>{e.preventDefault();submit(new FormData(e.currentTarget))}}>
 {bulk?<textarea required name="lines" rows={6} placeholder={'Слово — перевод\nПо одной паре на строку'}/>:<><input lang="en" spellCheck={false} autoCorrect="off" autoCapitalize="none" required name="en" placeholder="Слово или выражение" defaultValue={edit?.en}/><input required name="ru" placeholder="Русский перевод" defaultValue={edit?.ru}/></>}
 {!bulk&&<details><summary>Дополнительно</summary>
 <textarea rows={2} name="example" placeholder="Пример употребления" defaultValue={edit?.example}/><textarea rows={2} name="note" placeholder="Личная заметка" defaultValue={edit?.note}/></details>}
 {error&&<p role="alert">{error}</p>}
 <button className="primary" disabled={busy}>{bulk?'Добавить список':'Сохранить'}</button>
 {edit&&<button type="button" className="danger" onClick={()=>remove(edit)}>Удалить слово</button>}</form></>}
 {sheet==='settings'&&error&&<p role="alert">{error}</p>}</>}</article></dialog></>
}
function History({data}:{data:Data}){
 const [limit,L]=useState(20)
 const map=new Map(data.words.map(w=>[w.id,w.en]))
 return <div>{data.history.slice(-limit).reverse().map((e,i)=><div className="entry" key={i}><div>{map.get(e.id)}<p>{longDate(e.time)} · {['EN → RU','RU → EN','Письмо'][e.mode]}</p></div><small>{grades[e.grade]}</small></div>)}{limit<data.history.length&&<button className="quick" onClick={()=>L(limit+20)}>Показать еще</button>}</div>
}
createRoot(document.getElementById('root')!).render(<App/>)
