class GameError extends Error {}
const seats=[0,1,2,3],next=i=>(i+3)%4,s=c=>Math.floor(c/13),r=c=>c%13
const valid=(b,msg='Bu hamle artık geçerli değil.')=>{if(!b)throw new GameError(msg)}
function rules(g){
 const {table,broken,quad,H,P,T,B,last,W,D,N}=g
 // SHARED RULES
 return {winner,legal,tally}
}
function roomCode(){
 const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
 return Array.from(crypto.getRandomValues(new Uint8Array(8)),v=>chars[v%32]).join('')
}
function deal(g){
 const deck=Array.from({length:52},(_,i)=>i)
 const rolls=crypto.getRandomValues(new Uint32Array(52))
 for(let i=51;i;i--){const j=rolls[i]%(i+1);[deck[i],deck[j]]=[deck[j],deck[i]]}
 Object.assign(g,{phase:'bid',first:(4-g.round%4)%4,round:g.round+1,
 H:seats.map(i=>deck.slice(13*i,13*i+13).sort((a,b)=>a-b)),out:[],D:[null,null,null,null],
 W:[0,0,0,0],B:0,last:-1,T:-1,quad:0,broken:false,table:[],ready:[],bids:[],messages:[],pause:0})
 g.P=g.first
}
function settle(g){
 const cut=g.D.indexOf('Çiz')
 g.phase='result'
 g.add=[0,0]
 if(cut>=0)g.win=(cut+(g.W[cut]<11?1:0))%2
 else{
  g.add=rules(g).tally(g.W,true).add
  g.score=g.score.map((v,i)=>v+g.add[i])
  if(g.round===g.total)g.win=g.score[0]===g.score[1]?2:Number(g.score[1]>g.score[0])
 }
}
function play(g,c,now){
 valid(rules(g).legal().includes(c))
 g.H[g.P].splice(g.H[g.P].indexOf(c),1)
 g.table.push({p:g.P,c})
 if(s(c)===g.T)g.broken=true
 g.P=next(g.P)
 if(g.table.length===4){
  g.P=rules(g).winner().p
  g.W[g.P]++
  if(g.quad)g.quad--
  g.phase='won';g.until=now+2100
 }
}
function tick(g,now){
 if(g.phase!=='won'||now<g.until||now<g.pause)return false
 g.table=[]
 if(!g.H[0].length)settle(g)
 else{
  g.phase='play'
  if(g.quad)play(g,g.T*13+8+g.quad,now)
 }
 g.seq++
 return true
}
function move(g,i,a,v,now){
 valid(!(g.pause>now),'Biraz sessizlik…')
 if(a==='chat'){
  valid(!['lobby','result'].includes(g.phase)&&Number.isInteger(v)&&v>=0&&v<5)
  const prev=g.messages[i]
  valid(!prev||now-prev.at>450,'Biraz bekle.')
  const run=prev&&now-prev.at<=3200?prev.run+1:1
  g.messages[i]={v,at:now,run}
  if(run>=6){
   g.pause=now+7500;g.messages=[];g.visit=(g.visit??-1)+1
   if(g.phase==='won')g.until+=7500
  }
  return
 }
 if(g.phase==='lobby'){
  if(a==='start'){valid(i===g.host&&g.N.every(Boolean));deal(g)}
  else if(a==='leave'){
   g.N[i]=null;g.keys[i]=null
   if(g.host===i)g.host=g.N.findIndex(Boolean)
  }else valid(false)
 }else if(g.phase==='result'){
  valid(a==='ready'&&!g.ready.includes(i))
  g.ready.push(i)
  if(g.ready.length===4){
   if(g.win!=null){g.round=0;g.score=[0,0];delete g.win}
   deal(g)
  }
 }else if(g.phase==='declare'){
  valid(a==='declare'&&g.D[i]===null&&['','Almaz'].includes(v))
  valid(v!=='Almaz'||i!==g.last)
  g.D[i]=v
  if(!g.D.includes(null)){
   g.phase=[9,10,11,12].every(x=>g.H[g.last].includes(g.T*13+x))?'four':'play'
  }
 }else{
  valid(i===g.P,'Sıra sende değil.')
  if(g.phase==='bid'){
   valid((a==='bid'||a==='bidCut')&&Number.isInteger(v)&&(v===0||v>=5&&v>g.B&&v<=13))
   if(a==='bidCut'){
    valid(!g.D.includes('Çiz'),'El çiz zaten söylendi.')
    g.D[i]='Çiz'
   }
   g.bids.push([i,v])
   if(v){g.B=v;g.last=i}else g.out.push(i)
   if(g.out.length===4){g.last=g.first;g.B=4}
   if(v===13||g.last>=0&&g.out.length>=3){g.P=g.last;g.phase='trump'}
   else do{g.P=next(g.P)}while(g.out.includes(g.P))
  }else if(g.phase==='trump'){
   valid(a==='trump'&&seats.includes(v));g.T=v;g.phase='declare';g.D[i]??=''
  }else if(g.phase==='four'){
   valid(a==='four'&&[0,1].includes(v));g.phase='play'
   if(v){g.quad=4;g.broken=true;play(g,g.T*13+12,now)}
  }else{
   valid(g.phase==='play'&&a==='play');play(g,v,now)
  }
 }
 g.seq++
}
function view(g,i,now){
 const {keys,H,...pub}=g
 return {...pub,me:i,hand:H?.[i]||[],legal:g.phase==='play'&&i===g.P?rules(g).legal():[],now}
}
function join(g,key,name,seat){
 valid(g.phase==='lobby'&&g.N.includes(null),'Oda dolu veya oyun başlamış.')
 valid(typeof name==='string'&&/^[\p{L}\p{N} _-]{1,14}$/u.test(name)&&name.trim()===name,'Adın 1–14 harf veya rakam olmalı.')
 valid(!g.N.includes(name),'Bu isim masada kullanılıyor.')
 const i=seat==null?g.N.indexOf(null):seat
 valid(seats.includes(i)&&!g.N[i],'Koltuk dolu. Başka bir koltuk seç.')
 g.N[i]=name;g.keys[i]=key;g.seq++
 if(g.host<0)g.host=i
 return i
}
const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
async function api(req,db){
 const {action:a,value:v,code,key,name,seat,seq,round}=await req.json()
 const now=Date.now()
 valid(typeof key==='string'&&/^[a-f0-9]{64}$/.test(key),'Oturum geçersiz.')
 if(a==='create'){
  valid([3,5,7,9,11,13].includes(v),'El sayısı 3, 5, 7, 9, 11 veya 13 olmalı.')
  const g={code:roomCode(),phase:'lobby',host:0,keys:seats.map(()=>null),N:seats.map(()=>null),total:v,round:0,score:[0,0],seq:0}
  join(g,key,name,0)
  await db.batch([db.prepare('DELETE FROM rooms WHERE updated < ?').bind(now-86400000),
   db.prepare('INSERT INTO rooms VALUES (?,0,?,?)').bind(g.code,JSON.stringify(g),now)])
  return reply(view(g,0,now))
 }
 valid(typeof code==='string'&&/^[A-Z2-9]{8}$/.test(code),'8 karakterli oda kodunu gir.')
 for(let attempt=0;attempt<5;attempt++){
  const row=await db.prepare('SELECT * FROM rooms WHERE code=?').bind(code).first()
  valid(row&&now-row.updated<86400000,'Oda bulunamadı veya süresi doldu.')
  const g=JSON.parse(row.data)
  let i=g.keys.indexOf(key),dirty=false
  if(i<0&&a==='join'){i=join(g,key,name,seat);dirty=true}
  valid(i>=0,'Bu tarayıcıda koltuk bulunamadı.')
  if(tick(g,now))dirty=true
  if(!['poll','join'].includes(a)){
   if(!['chat','declare','ready','leave'].includes(a))valid(seq===g.seq,'Masa güncellendi. Tekrar dene.')
   else if(a!=='leave')valid(g.round===round,'Dağıtım değişti.')
   move(g,i,a,v,now);dirty=true
  }
  if(dirty){
   const result=await db.prepare('UPDATE rooms SET data=?, rev=rev+1, updated=? WHERE code=? AND rev=?').bind(JSON.stringify(g),now,code,row.rev).run()
   if(!result.meta.changes)continue
  }
  return reply(a==='leave'?{left:true}:view(g,i,now))
 }
 return reply({error:'Masa yoğun, tekrar dene.'},409)
}
export default {async fetch(req,env){
 const url=new URL(req.url)
 if(url.pathname==='/api/table'&&req.method==='POST'){
  if(!req.headers.get('content-type')?.startsWith('application/json')||Number(req.headers.get('content-length'))>3000)return reply({},400)
  try{return await api(req,env.DB)}catch(e){
   if(e instanceof GameError)return reply({error:e.message},400)
   return reply({error:'Sunucuya ulaşılamadı. Tekrar dene.'},503)
  }
 }
 const path=url.pathname==='/'?'/index.html':url.pathname
 if(!Object.hasOwn(files,path))return new Response('Not found',{status:404})
 return new Response(files[path],{headers:{'Content-Type':({'html':'text/html','js':'text/javascript','css':'text/css','svg':'image/svg+xml'})[path.split('.').pop()]+'; charset=utf-8','Cache-Control':'no-cache'}})
}}
