import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import worker from '../dist/server/index.js'
const clientSource=['game','online'].map(x=>fs.readFileSync('web/'+x+'.js','utf8')).join('\n')
const draw=new Function('app','motionOn','playDealSound',clientSource+';return g=>{drawRoom(g,null);return {html:app.innerHTML,P,N,H}}')({},()=>false,()=>{})
const db=new DatabaseSync(':memory:')
for(const file of fs.readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())db.exec(fs.readFileSync('drizzle/'+file,'utf8'))
const DB={prepare(sql){return {bind(...args){const q=db.prepare(sql);return {first:()=>q.get(...args),run:()=>({meta:q.run(...args)})}}}},batch:qs=>qs.map(q=>q.run())}
let now=Date.now(),code
Date.now=()=>now
async function call(i,action,value,g={},bad=false){
 const opts={name:'Oyuncu '+i,code,key:String(i).repeat(64),action,value,seq:g.seq,round:g.round}
 const res=await worker.fetch(new Request('https://test/api/table',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(opts)}),{DB})
 const data=await res.json()
 if(bad){assert.equal(res.status,400);return}
 assert.equal(res.status,200,JSON.stringify(data))
 assert(!('H' in data||'keys' in data))
 assert.equal(data.me,i)
 const rendered=draw(data)
 if(data.phase!=='lobby'){
 assert.equal(rendered.N[2],data.N[(i+2)%4])
 assert.equal(rendered.P,(data.P+4-i)%4)
 assert.deepEqual(rendered.H,[data.hand,[],[],[]])
 assert.equal((rendered.html.match(/sendRoom\('play'/g)||[]).length,data.legal.length)
 }
 return data
}
for(const n of [1,2,4,6,8,10,12,14,15,51,'7',null])await call(0,'create',n,{},true)
for(const n of [3,5,7,9,11,13])assert.equal((await call(0,'create',n)).total,n)
let g=await call(0,'create',7)
code=g.code
await call(0,'start',0,g,true)
for(let i=1;i<4;i++)g=await call(i,'join')
await call(4,'join',0,g,true)
g=await call(0,'start',0,g)
for(let j=1;j<=7;j++){
 let hands=await Promise.all([0,1,2,3].map(i=>call(i,'poll')))
 assert.ok(hands.every(h=>h.hand.length===13 && h.hand.some(c=>c%13>=9)))
 assert.equal(new Set(hands.flatMap(h=>h.hand)).size,52)
 assert.equal(g.P,(9-j)%4)
 if(j===1){
 for(let k=0;k<6;k++){now+=2300;g=await call(1,'chat',2,g)}
 assert(g.pause>now)
 await call(0,'bid',5,g,true)
 now+=7600
 }
 let first=g.P
 for(let k=0;k<4;k++)g=await call(g.P,'bid',j%2||k?0:5,g)
 assert.equal(g.B,j%2?4:5)
 assert.equal(g.P,first)
 g=await call(first,'trump',j%4,g)
 await call(first,'declare','Almaz',g,true)
 await call((first+1)%4,'declare','Çiz',g,true)
 await Promise.all([0,1,2,3].filter(i=>i!==first).map(i=>call(i,'declare',i===1&&first!==1?'Almaz':'',g)))
 g=await call(first,'poll')
 if(g.phase==='four')g=await call(first,'four',1,g)
 await call((g.P+1)%4,'play',5,g,true)
 await call(g.P,'play',52,g,true)
 for(let k=0;g.phase!=='result'&&k<70;k++){
 if(g.phase==='won'){now+=2200;g=await call(1,'poll');continue}
 g=await call(g.P,'poll')
 assert(g.legal.length>0)
 g=await call(g.P,'play',g.legal[0],g)
 }
 assert.equal(g.phase,'result');assert.equal(g.W.reduce((a,b)=>a+b),13)
 if(j<7)for(let i=0;i<4;i++)g=await call(i,'ready',0,g)
}
assert(g.win!=null)
console.log('Full match passed',g.score)
for(let i=0;i<4;i++)g=await call(i,'ready',0,g)
assert.equal(g.round,1);assert.deepEqual(g.score,[0,0])

for(const n of [11,12,13])await call(0,'bid',n,g,true)
await call(0,'bidCut',5,g,true)
g=await call(0,'bidCut',11,g)
assert.equal(g.phase,'trump')
assert.equal(g.P,0)
assert.equal(g.B,11)
assert.equal(g.D[0],'Çiz')
await call(3,'bidCut',11,g,true)
await call(3,'bid',0,g,true)
g=await call(0,'trump',1,g)
assert.equal(g.D[0],'Çiz')
for(const seat of [1,2,3])g=await call(seat,'declare','',g)
assert(['four','play'].includes(g.phase))

// Guest names stay local, including when switching back to the room form.
const storage=new Map()
const local={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}
const input={setCustomValidity(s){this.error=s},reportValidity(){}}
const dialog={showModal(){this.open=true},close(){this.open=false}}
const elements={'guest-profile':dialog,'guest-name':input,nick:{},'join-code':{}}
const page={getElementById:id=>elements[id]}
const guest=new Function('app','localStorage','document',clientSource+
 ';message=()=>{};return {openGuest,saveGuest,desk}')({},local,page)
guest.openGuest()
assert.equal(dialog.open,true)
input.value='Hasan!'
guest.saveGuest()
assert(input.error)
assert.equal(storage.size,0)
input.oninput()
input.value=' Çiçek_7 '
guest.saveGuest()
assert.equal(dialog.open,false)
guest.desk()
assert.equal(elements.nick.value,'Çiçek_7')
guest.openGuest()
assert.equal(input.value,'Çiçek_7')
input.value=''
guest.saveGuest()
guest.desk()
assert.equal(elements.nick.value,'')
assert.equal(db.prepare('SELECT COUNT(*) AS n FROM accounts').get().n,0)
console.log('Guest profile OK')
