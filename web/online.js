let room=null, pollHandle, session=0, writing=false, fetching=false, roomKey='', collectingSeq=-1
function remember(k,v){try{if(v!==undefined)localStorage.setItem('yz-'+k,v);return localStorage.getItem('yz-'+k)||''}catch{return ''}}
function keyFor(code){
 let k=remember('key-'+code)
 if(!k)k=Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('')
 return k
}
function message(text){
 let el=document.getElementById('room-message')
 if(!el){el=document.createElement('div');el.id='room-message';el.setAttribute('role','status');document.body.append(el)}
 el.textContent=text
 clearTimeout(el.hide);el.hide=setTimeout(()=>el.textContent='',3600)
}
function openGuest(){
 const input=document.getElementById('guest-name')
 input.value=remember('nick')
 input.setCustomValidity('')
 input.oninput=()=>input.setCustomValidity('')
 document.getElementById('guest-profile').showModal()
}
function saveGuest(){
 const input=document.getElementById('guest-name')
 const name=input.value.trim().normalize('NFC')
 if(name&&!/^[\p{L}\p{N} _-]{1,14}$/u.test(name)){
  input.setCustomValidity('Harf, rakam, boşluk, kısa çizgi veya alt çizgi kullan.')
  input.reportValidity()
  return
 }
 if(remember('nick',name)!==name){
  input.setCustomValidity('Tarayıcı depolamaya izin vermedi. Adını odaya girerken yazabilirsin.')
  input.reportValidity()
  return
 }
 document.getElementById('guest-profile').close()
 message(name?'Misafir adın kaydedildi.':'Kayıtlı adın silindi.')
}
function desk(){
 const prev=remember('lastroom')
 show('<h2>Arkadaşlarla oyna</h2><p>Dört oyuncu · İki takım<br><span class="hint">1 ve 3 eş, 2 ve 4 eş. Her oyuncu kendi cihazından katılır.</span></p><section><label>Oyuncu adı<br><input id="nick" maxlength="14" placeholder="Adın" autocomplete="nickname"></label><hr><label>El sayısı <select id="rounds">'+handOptions()+'</select></label><br>'+btn('Oda kur',"enterRoom('create')",true)+'<hr><label>Oda kodu<br><input id="join-code" maxlength="8" placeholder="8 karakter" autocapitalize="characters"></label><br><label>Koltuk <select id="chair"><option value="">İlk boş koltuk</option><option value="0">1 · A takımı</option><option value="1">2 · B takımı</option><option value="2">3 · A takımı</option><option value="3">4 · B takımı</option></select></label><br>'+btn('Katıl',"enterRoom('join')")+'</section>'+(prev?btn('Masama dön',"enterRoom('poll')",true):'')+btn('Geri','home()'))
 const player=typeof currentPlayer!=='undefined'&&currentPlayer
 document.getElementById('nick').value=player?player.display_name:remember('nick')
 document.getElementById('nick').readOnly=!!player
 document.getElementById('join-code').value=prev
}
async function requestRoom(data){
 const resp=await fetch('/api/table',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(10000)})
 const g=await resp.json()
 if(!resp.ok)throw Error(g.error||'Bağlantı kurulamadı.')
 return g
}
async function enterRoom(action){
 if(writing)return
 const code=action==='create'?'':action==='poll'?remember('lastroom'):document.getElementById('join-code').value.trim().toUpperCase()
 const name=document.getElementById('nick').value.trim()
 if(action!=='poll'&&!name)return message('Önce adını yaz.')
 const seat=document.getElementById('chair').value
 const key=keyFor(code),id=++session
 writing=true
 prepareThrows()
 try{
  const g=await requestRoom({action,name,code,key,seat:seat===''?null:+seat,value:+document.getElementById('rounds').value})
  remember('key-'+g.code,key);remember('lastroom',g.code);if(action!=='poll'&&!currentPlayer)remember('nick',g.N[g.me])
  if(id!==session||!document.getElementById('nick'))return
  roomKey=key;collectingSeq=-1
  updateRoom(g)
  pollHandle=setInterval(pollRoom,900)
 }catch(e){message(e.message)}finally{writing=false}
}
function exitRoom(){
 if(quiet||writing)return
 if(room.phase==='lobby')return sendRoom('leave')
 disconnectRoom()
}
function disconnectRoom(){
 clearInterval(pollHandle);session++;room=null;roomKey='';clearTimeout(timer)
 N.splice(0,4,...soloNames(difficulty))
 home()
}
function payload(action,value){return {action,value,code:room.code,key:roomKey,seq:room.seq,round:room.round}}
async function pollRoom(){
 if(!room||writing||fetching||quiet||document.hidden)return
 fetching=true
 const id=session,prev=room
 try{
  const g=await requestRoom(payload('poll'))
  if(session===id&&!writing&&prev===room)updateRoom(g)
 }catch{if(session===id)message('Masa bağlantısı bekleniyor…')}
 finally{fetching=false}
}
async function sendRoom(action,value){
 if(!room||writing||quiet)return
 const id=session
 writing=true
 try{
  const g=await requestRoom(payload(action,value))
  if(id!==session)return
  if(g.left){remember('lastroom','');disconnectRoom()}
  else updateRoom(g)
 }catch(e){message(e.message)}
 finally{writing=false}
}
function netButton(label,action,value=0,gold=false){
 return btn(label,"sendRoom('"+action+"',"+JSON.stringify(value).replaceAll('"',"'")+")",gold)
}
function updateRoom(g){
 const prev=room
 room=g
 if(!prev||g.seq!==prev.seq)drawRoom(g,prev)
 if(g.pause>g.now&&!quiet){
  document.querySelectorAll('.net-phrase').forEach(e=>e.remove())
  visit(visitorLines[g.visit%3],g.pause-g.now)
  return
 }
 if(g.phase==='won'&&motionOn()&&collectingSeq!==g.seq){
  collectingSeq=g.seq
  setTimeout(()=>{
   if(room?.code===g.code&&room.seq===g.seq&&!quiet)collect(false)
  },Math.max(300,g.until-g.now-520))
 }
 if(!g.messages)return
 g.messages.forEach((msg,i)=>{
  if(!msg||g.now-msg.at>3400)return
  const p=(i+4-g.me)%4
  const seat=app.querySelectorAll('.felt .seat')[p]||app.querySelector('.hand-label')
  if(!seat)return
  const previous=seat.querySelector('[data-from="'+i+'"]')
  if(previous?.dataset.at===String(msg.at))return
  previous?.remove()
  const el=document.createElement('div')
  el.className='net-phrase '+(p?'bot-bubble':'speech')
  el.dataset.at=msg.at;el.dataset.from=i;el.dataset.seat=p
  el.textContent=(seat.classList.contains('hand-label')?g.N[i]+' · ':'')+phrases[msg.v]
  seat.append(el);setTimeout(()=>el.remove(),Math.max(1,3400-g.now+msg.at))
 })
}
function drawRoom(g,prev){
 const me=g.me,rel=i=>(i+4-me)%4,rot=list=>[0,1,2,3].map(j=>list[(me+j)%4])
 const leave=btn('Odadan ayrıl','exitRoom()')
 const head='<div class="room-head"><b>'+g.code+'</b></div>'
 if(g.phase==='lobby'){
  mode='lobby'
  show('<section><small>ÖZEL ODA · '+g.total+' EL</small><h2>'+g.code+'</h2>'+btn('Kodu kopyala','copyRoom()')+'<p>Arkadaşların aynı oyun bağlantısında bu kodla katılabilir.</p>'+[[0,2],[1,3]].map((pair,k)=>'<div class="team"><b>'+('AB'[k])+'</b>'+pair.map(j=>'<span>'+(j+1)+' · '+(g.N[j]||'Boş')+(j===me?' (sen)':'')+'</span>').join('')+'</div>').join('')+'<p>'+g.N.filter(Boolean).length+' / 4 oyuncu</p>'+(me===g.host&&g.N.every(Boolean)?netButton('Maçı başlat','start',0,true):'')+(me!==g.host?'<p>Oda sahibi '+g.N[g.host]+' başlatacak.</p>':'')+'</section>'+leave)
  return
 }
 const fresh=!prev||prev.phase==='lobby'||g.round!==prev.round||prev.phase==='result'&&g.phase==='bid'
 const newCard=!fresh&&g.table.length&&g.table.length===(prev.phase==='won'?1:prev.table.length+1)
 const lastCard=g.table.at(-1)
 const from=newCard&&prev.phase==='play'&&P===rel(lastCard.p)?originForCard(lastCard.c):null
 N.splice(0,4,...rot(g.N));N[0]='Sen'
 W=rot(g.W);D=rot(g.D);P=rel(g.P);B=g.B;T=g.T;last=g.last<0?-1:rel(g.last)
 H=[g.hand,[],[],[]];mode=g.phase;table=g.table.map(x=>({p:rel(x.p),c:x.c}))
 total=g.total;round=g.round;score=me%2?g.score.slice().reverse():g.score.slice()
 let html=head+'<div class="row"><b>Biz '+score[0]+'</b><small>↺ EL '+round+' / '+total+'</small>Rakip '+score[1]+'</div>'
 if(last>=0)html+='<div>İhale · '+N[last]+' <b>'+(B===11?'EL ÇİZ':B)+'</b>'+(T>=0?'　Koz '+S[T]:'')+'</div>'
 const wait='<p>'+N[P]+' oynuyor…</p>'
 if(mode==='result'){
  const end=g.win!=null
  const title=!end?'El sonucu':g.win===2?'Berabere':g.win===me%2?'Maçı kazandınız':'Rakip kazandı'
  const cut=D.indexOf('Çiz')
  const details=cut<0?tally().log:''
  show(html+'<section><h2>'+title+'</h2>'+N.map((n,j)=>'<p>'+n+' · '+W[j]+' el '+(D[j]||'')+'</p>').join('')+(cut>=0?'El çiz · '+N[cut]:'Biz +'+g.add[me%2]+'　Rakip +'+g.add[1-me%2])+details+'<p>'+g.ready.length+' / 4 hazır</p>'+(g.ready.includes(me)?'Diğerleri bekleniyor…':netButton(end?'Rövanş':'Sonraki ele hazırım','ready',0,true))+'</section>')
  return
 }
 if(mode==='play'||mode==='won'){
  html+=tableSeats()+table.map(({p,c})=>'<div class="played" style="left:'+ [50,33,50,67][p]+'%;top:'+ [65,50,35,50][p]+'%">'+card(c)+'</div>').join('')+'</div>'
  html+='<div class="turn-note">'+(mode==='won'?N[P]+' aldı':P?N[P]+' oynuyor…':'Sıra sende')+'</div>'
 }else{
  html+='<section><small>EŞİN · '+N[2]+'</small>'
  if(D.includes('Çiz')&&(mode==='trump'||mode==='bid'&&P))html+='<p>'+N[D.indexOf('Çiz')]+' · El çiz</p>'
  if(mode==='bid'){
   html+='<p>'+g.bids.slice(-4).map(([i,n])=>N[rel(i)]+' '+(n||'pas')).join(' · ')+'</p>'
   html+=P?wait:bidControls()
  }
  if(mode==='trump')html+=P?wait:'<h2>Kozunu seç</h2>'+Array.from(S,(s,i)=>netButton(s,'trump',i)).join('')
  if(mode==='declare'){
   html+='<p>'+D.map((d,i)=>d?N[i]+' · '+d:'').filter(Boolean).join(' · ')+'</p>'
   html+=D[0]!==null?'Diğer oyuncular bekleniyor…':'<h2>El almaz mı?</h2>'+netButton('Normal','declare','',true)+netButton('El almaz','declare','Almaz')

  }
  if(mode==='four')html+=P?wait:netButton('A K Q J aç','four',1,true)+netButton('Normal başla','four',0)
  html+='</section>'
 }
 show(html+'<div class="hint hand-label">Kartların · '+H[0].length+'</div>'+H[0].map((c,i)=>(i===7?'<br>':'')+card(c,g.legal.includes(c)).replace('put(',"sendRoom('play',")).join(''))
 if(newCard){playThrowSound(rel(lastCard.p));if(from)throwCard(from,rel(lastCard.p))}
 if(fresh&&mode==='bid'){
  playDealSound(P,false)
  if(motionOn())app.querySelectorAll('main > .card').forEach((el,i)=>el.animate([{opacity:0,transform:'translateY(-70px) rotate(-10deg)'},{opacity:1,transform:'none'}],{delay:i*35,duration:260,fill:'backwards'}))
 }
}
async function copyRoom(){
 try{await navigator.clipboard.writeText(room.code);message('Oda kodu kopyalandı.')}catch{message('Oda kodu · '+room.code)}
}
