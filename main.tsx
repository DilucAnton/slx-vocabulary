import {useEffect,useState,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {House,BookOpen,Layers,ChartNoAxesColumn,Plus,Settings2,X,Search,ChevronRight,ChevronDown,ArrowDownToLine,ArrowUpFromLine,ArrowLeftRight,PenLine,Check,Hand,Shuffle,Clock3,BookMarked,RotateCcw} from 'lucide-react'
import {type Word,type Data,status,norm,make,score,queue,parse,validate,storage,empty,day} from './model.ts'
import {Guide} from './Guide'
import {tourSeen} from './model.ts'
import './style.css'

const tabs=['Главная','Словарь','Обучение','Прогресс'],modes=['Вспомнить перевод','Вспомнить слово','Написать по памяти'],grades=['Не помню','С трудом вспомнил','Хорошо помню']
const date=(t:number)=>new Date(t).toLocaleDateString('ru',{day:'numeric',month:'short'})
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
 const [search,Q]=useState(''),[book,F]=useState(''),[sort,O]=useState('0'),[source,A]=useState(''),[mode,M]=useState(0),[session,J]=useState<string[]|null>(null)
 const [now,N]=useState(Date.now),[pick,P]=useState(''),[shown,R]=useState(false),[answer,U]=useState(''),[count,C]=useState(0)
 const dlg=useRef<HTMLDialogElement>(null),file=useRef<HTMLInputElement>(null),saving=useRef(false)
 const {words,history}=data,books=[...new Set(words.map(w=>w.book).filter(Boolean))].sort()
 const due=queue(words,now),train=words.filter(w=>!source||source===w.book)
 const w=words.find(x=>x.id===(session?session[0]:pick))||due[0]||words[0],m=session?mode:0
 const filtered=words.filter(x=>(!book||book===x.book)&&[x.en,x.ru].some(v=>norm(v).includes(norm(search)))).sort((a,b)=>[b.created-a.created,a.created-b.created,a.interval-b.interval||a.streak-b.streak,b.interval-a.interval||b.streak-a.streak][+sort])
 const reset=()=>{R(false);U('')}
 function choose(ws:Word[],skip=''){
 const t=Date.now(),q=queue(ws,t)
 const pool=ws.length>1?ws.filter(x=>x.id!==skip):ws
 N(t);P((q[0]||pool[Math.floor(Math.random()*pool.length)])?.id||'');reset()
 }
 function go(i:number){T(i);J(null);reset();if(!i)choose(words);window.scrollTo(0,0)}
 async function close(){if(sheet==='guide')await tourSeen(true).catch(()=>{});S('');err('');dlg.current?.close()}
 function form(x?:Word){E(x);B(false);err('');S('edit');if(!dlg.current?.open)dlg.current?.showModal();setTimeout(()=>dlg.current?.querySelector('input')?.focus(),20)}
 useEffect(()=>{
 Promise.all([storage(),tourSeen().catch(()=>true)]).then(([d,seen])=>{set(d);choose(d.words);readySet(true);if(!seen)S('guide')}).catch(()=>alert('Не удалось открыть хранилище. Проверьте доступ к данным сайта и обновите страницу.'))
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
 if(saving.current)return
 saving.current=true;lock(true)
 try{await storage(d,data);set(d);done()}catch{alert('Не удалось сохранить. Проверьте свободное место и обновите страницу, если словарь открыт в другой вкладке.')}
 finally{saving.current=false;lock(false)}
 }
 function submit(f:FormData){
 const v=(k:string)=>String(f.get(k)||'').trim()
 const fields={en:v('en'),ru:v('ru'),book:v('book'),note:v('note'),example:v('example')}
 let ws:Word[],message='Сохранено'
 if(bulk){
 const {added,bad,duplicates}=parse(v('lines'),fields.book,words)
 if(bad.length)return err('Проверьте строки '+bad.join(', ')+'. Нужен разделитель « — »')
 if(!added.length)return err('Нет новых слов для добавления')
 ws=[...words,...added];message='Добавлено '+added.length+(duplicates?' · Пропущено '+duplicates:'')
 }else{
 if(!fields.en||!fields.ru)return err('Заполните слово и перевод')
 if(words.some(x=>x.id!==edit?.id&&norm(x.en)===norm(fields.en)))return err('Это слово уже есть в словаре')
 ws=edit?words.map(x=>x.id===edit.id?{...x,...fields}:x):[...words,make(fields)]
 }
 save({...data,words:ws},()=>{close();choose(ws);msg(message);F('');Q('');A('')})
 }
 function remove(){
 if(!edit||!confirm('Удалить «'+edit.en+'» и историю его повторений?'))return
 const ws=words.filter(x=>x!==edit)
 save({...data,words:ws,history:history.filter(e=>e.id!==edit.id)},()=>{close();choose(ws);F('');A('');msg('Слово удалено')})
 }
 function rate(grade:number){
 const time=Date.now(),ws=words.map(x=>x===w?score(x,grade,time):x)
 save({...data,words:ws,history:[...history,{time,grade,mode:m,id:w.id}]},()=>{choose(ws,w.id);if(session)J(session.slice(1));window.scrollTo(0,0)})
 }
 function download(){
 const url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'})),a=document.createElement('a')
 a.href=url;a.download='SLX-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000)
 }
 async function restore(f:File){
 try{const d=validate(JSON.parse(await f.text()))
 if(confirm('В копии слов '+d.words.length+', ответов '+d.history.length+'. Заменить весь текущий словарь и прогресс?'))save(d,()=>{close();T(0);J(null);choose(d.words);F('');A('');Q('');msg('Словарь восстановлен')})
 }catch{err('Файл поврежден или создан в другом формате')}
 }
 const add=<button className="primary" onClick={()=>form()}><Plus/>Добавить слово</button>
 const blank=<section className="card blank"><Illustration/><h2>Первое слово</h2><p>Добавьте слово из книги,<br/>чтобы начать повторение</p></section>
 const select=(value:string,change:(s:string)=>void)=><label className="select"><BookOpen size={18}/><span>{value||'Все книги'}</span><ChevronDown size={16}/><select aria-label="Книга" value={value} onChange={e=>change(e.target.value)}><option value="">Все книги</option>{books.map(b=><option key={b}>{b}</option>)}</select></label>
 const correct=w&&norm(answer)===norm(w.en)
 const days=Array.from({length:7},(_,i)=>{const d=new Date(now);d.setDate(d.getDate()-6+i);return d})
 const bars=days.map(d=>history.filter(e=>new Date(e.time).toDateString()===d.toDateString()).length)
 if(!ready)return <main>Открываем словарь…</main>
 return <><main>
 <header><div className="brand"><img src="./mark.svg" width="57" alt="SLX"/>Vocabulary</div><button className="round" aria-label="Настройки" onClick={()=>S('settings')}><Settings2 size={20}/></button></header>
 <div className="headline"><h1>{session?'Тренировка':tab?tabs[tab]:'Сегодня'}</h1>{session?<button onClick={()=>go(2)}>Закончить</button>:tab===0?<small><Clock3 size={15}/>К повторению · {due.length}</small>:tab===1?<button className="round white" aria-label="Добавить слово" onClick={()=>form()}><Plus/></button>:null}</div>
 {session?.length===0?<><section className="card blank"><Check size={44}/><h2>Готово</h2><p>Пройдено карточек · {count}</p></section><button className="primary" onClick={()=>go(2)}>К тренировкам</button></>:tab===0||session?<>{!w?blank:<>
 <section key={w.id+':'+w.reviews} className={'card '+(!shown&&m!==2?'tap':'')} role={!shown&&m!==2?'button':undefined} tabIndex={!shown&&m!==2?0:undefined} onKeyDown={e=>{if(m!==2&&e.key==='Enter')R(true)}} onClick={()=>{if(m!==2)R(true)}}>
 <div className="top"><span>{session?count-session.length+1+' / '+count:w.due>now?'Вне расписания':status(w)}</span><span>{m?'RU → EN':'EN → RU'}</span></div>
 <div className="center"><h2 lang={m?'ru':'en'}>{m?w.ru:w.en}</h2>
 {shown&&<div className="solution">{m===2&&<small>{correct?'Верно':answer?'Ваш ответ · '+answer:'Ответ пропущен'}</small>}<h3>{m?w.en:w.ru}</h3>{w.example&&<p><i>{w.example}</i></p>}{w.note&&<p>{w.note}</p>}</div>}
 </div>
 {w.book&&<small><BookMarked size={16}/>{w.book}</small>}
 {!shown&&m!==2&&<small><Hand size={17}/>Коснитесь, чтобы увидеть ответ</small>}
 {m===2&&!shown&&<form onSubmit={e=>{e.preventDefault();R(true)}}><input lang="en" autoCapitalize="none" autoComplete="off" autoCorrect="off" spellCheck={false} placeholder="Ответ на английском" value={answer} onChange={e=>U(e.target.value)}/><button className="primary">{answer?'Проверить':'Показать ответ'}</button></form>}
 </section>
 {shown&&<div className="grades">{grades.map((g,i)=><button disabled={busy} key={g} onClick={()=>rate(i)}>{g}<small>{score(w,i).interval?date(score(w,i).due):'10 мин'}</small></button>)}</div>}
 </>}{!session&&(shown?<button className="quick" onClick={()=>form()}><Plus size={18}/>Добавить слово</button>:add)}</>:tab===1?<>
 <div className="search"><Search size={20}/><input type="search" placeholder="Поиск по словарю" value={search} onChange={e=>Q(e.target.value)}/></div>
 <div className="filters">{select(book,F)}<label className="select"><span>{['Сначала новые','Сначала старые','Сначала сложные','Сначала знакомые'][+sort]}</span><ChevronDown size={16}/><select aria-label="Сортировка" value={sort} onChange={e=>O(e.target.value)}>{['Сначала новые','Сначала старые','Сначала сложные','Сначала знакомые'].map((s,i)=><option value={i} key={s}>{s}</option>)}</select></label></div>
 {!words.length?<>{blank}{add}</>:!filtered.length?<p>Ничего не найдено</p>:<div>{filtered.map(x=><button key={x.id} className="entry" onClick={()=>form(x)}><div><b>{x.en}</b><p>{x.ru}</p></div><small>{status(x)}</small><ChevronRight size={17}/></button>)}</div>}
 </>:tab===2?<>
 <div className="panel">{modes.map((s,i)=>{const Icon=[BookOpen,ArrowLeftRight,PenLine][i];return <button key={s} className="entry" onClick={()=>M(i)}><Icon/><div>{s}<p>{['Английский → Русский','Русский → Английский','Ввод на английском'][i]}</p></div><span className={'radio '+(i===mode?'checked':'')}/></button>})}</div>
 <div className="filters">{select(source,A)}<small>Карточек · {train.length}</small></div>
 <p>Каждое слово встретится один раз. Оценки учитываются в расписании повторений.</p>
 <div style={{flex:1}}/>{train.length?<button className="primary" onClick={()=>{reset();J(shuffle(train));C(train.length);window.scrollTo(0,0)}}><Shuffle size={20}/>Начать тренировку</button>:add}
 </>:<>
 <div className="stats">{['Всего слов','Изучено','В процессе','К повторению'].map((s,i)=><div className="panel" key={s}><small>{s}</small><strong>{[words.length,words.filter(x=>status(x)==='Изучено').length,words.filter(x=>status(x)==='В процессе').length,due.length][i]}</strong></div>)}</div>
 <div className="panel chart"><b>Ответы за неделю</b><div className="bars">{bars.map((v,i)=><div key={i}>{v}<em style={{height:3+66*v/Math.max(1,...bars)}}/>{days[i].toLocaleDateString('ru',{weekday:'short'})}</div>)}</div></div>
 <b>История</b>{!history.length?<p>Здесь появятся результаты повторений</p>:<History data={data}/>}
 </>}
 </main>
 <nav>{[House,BookOpen,Layers,ChartNoAxesColumn].map((Icon,i)=><button key={i} className={tab===i?'active':''} onClick={()=>go(i)}><Icon size={23}/>{tabs[i]}</button>)}</nav>
 {toast&&<aside>{toast}</aside>}
 <dialog ref={dlg} onCancel={close} onClick={e=>{if(e.target===dlg.current)close()}}>
 <article>{sheet==='guide'||sheet==='install'?<Guide hasWords={!!words.length} installOnly={sheet==='install'} exit={()=>sheet==='install'?S('settings'):close()} finish={async()=>{await close();go(0);if(!words.length)form()}}/>:<><header><b>{sheet==='settings'?'Данные и настройки':edit?'Редактирование':'Добавить слово'}</b><button className="round" onClick={close} aria-label="Закрыть"><X size={20}/></button></header>
 {sheet==='settings'?<>
 <div className="panel"><button className="entry" onClick={()=>S('guide')}><BookOpen/>Как пользоваться SLX</button><button className="entry" onClick={()=>S('install')}><House/>Установка на iPhone</button></div>
 <p>{offline?'Готово к работе без интернета':'Офлайн-копия пока не готова'}</p>
 <div className="panel"><button className="entry" onClick={download}><ArrowDownToLine/>Экспорт в JSON</button><button className="entry" onClick={()=>file.current?.click()}><ArrowUpFromLine/>Импорт из JSON</button></div>
 <input hidden ref={file} type="file" accept=".json,application/json" onChange={e=>{const f=e.target.files?.[0];if(f)restore(f);e.target.value=''}}/>
 <p>Слова и история хранятся только в этом приложении на устройстве. Сохраняйте копию в «Файлы» перед переустановкой или очисткой данных.</p>
 <details><summary>Как устроены повторения</summary><p>Новые слова сразу попадают в очередь. После ошибки слово вернется через 10 минут. При уверенных ответах интервал растет от 1 до 6 дней и дальше по алгоритму SM-2 с поправкой на сложность. Изученными считаются слова с интервалом от 21 дня.</p></details>
 </>:sheet==='edit'&&<>
 {!edit&&<div className="switch">{['Одно слово','Списком'].map((s,i)=><button key={s} className={bulk===!!i?'on':''} onClick={()=>{B(!!i);err('')}}>{s}</button>)}</div>}
 <form key={edit?.id||String(bulk)} autoComplete="off" onSubmit={e=>{e.preventDefault();submit(new FormData(e.currentTarget))}}>
 {bulk?<textarea required name="lines" rows={6} placeholder={'Слово — перевод\nПо одной паре на строку'}/>:<><input lang="en" autoCorrect="off" autoCapitalize="none" required name="en" placeholder="Слово или выражение" defaultValue={edit?.en}/><input required name="ru" placeholder="Русский перевод" defaultValue={edit?.ru}/></>}
 <details open={bulk||!!edit}><summary>{bulk?'Книга для всего списка':'Пример, книга и заметка'}</summary>
 <input name="book" list="books" placeholder="Название книги" defaultValue={edit?.book}/><datalist id="books">{books.map(b=><option key={b}>{b}</option>)}</datalist>
 {!bulk&&<><textarea rows={2} name="example" placeholder="Пример употребления" defaultValue={edit?.example}/><textarea rows={2} name="note" placeholder="Личная заметка" defaultValue={edit?.note}/></>}</details>
 {edit&&<small>Повторение · {edit.due<=now?'сейчас':longDate(edit.due)}</small>}
 {error&&<p role="alert">{error}</p>}
 <button className="primary" disabled={busy}>{bulk?'Добавить список':'Сохранить'}</button>
 {edit&&<button type="button" className="danger" onClick={remove}>Удалить слово</button>}</form></>}
 {sheet==='settings'&&error&&<p role="alert">{error}</p>}</>}</article></dialog></>
}
function History({data}:{data:Data}){
 const [limit,L]=useState(20)
 const map=new Map(data.words.map(w=>[w.id,w.en]))
 return <div>{data.history.slice(-limit).reverse().map((e,i)=><div className="entry" key={i}><div>{map.get(e.id)}<p>{longDate(e.time)} · {['EN → RU','RU → EN','Письмо'][e.mode]}</p></div><small>{grades[e.grade]}</small></div>)}{limit<data.history.length&&<button className="quick" onClick={()=>L(limit+20)}>Показать еще</button>}</div>
}
createRoot(document.getElementById('root')!).render(<App/>)
