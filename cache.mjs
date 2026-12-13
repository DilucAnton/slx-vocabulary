import {readdirSync,writeFileSync,readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
let files=readdirSync('dist',{recursive:true,withFileTypes:true}).filter(x=>x.isFile()&&x.name!=='sw.js').map(x=>'./'+x.parentPath.slice(4).replace(/^\//,'')+(x.parentPath==='dist'?'':'/')+x.name)
const hash=createHash('sha256')
files.forEach(x=>hash.update(readFileSync('dist/'+x)))
writeFileSync('dist/sw.js',`
const prefix='slx-'+self.registration.scope+'-', key=prefix+'${hash.digest('hex').slice(0,16)}', files=${JSON.stringify(files)}
self.addEventListener('message',e=>{if(e.data==='ACTIVATE')e.waitUntil(self.skipWaiting())})
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(files.map(f=>new Request(f,{cache:'reload'}))))))
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==key)await caches.delete(k);await clients.claim()})()))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(e.request.method!=='GET'||!u.href.startsWith(self.registration.scope))return
 e.respondWith(caches.open(key).then(async c=>await c.match(e.request.mode==='navigate'?'./index.html':e.request,{ignoreSearch:true})||fetch(e.request)))
})`)
