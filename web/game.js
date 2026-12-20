const partners=['Ozan','Tuna','Talha']
const opponents=['Efe Diker','Mehmet Kulaç','Efdal Karaca'],levels=['Kolay','Orta','Zor']
function soloNames(d){return ['Sen',partners[d],'Ece',opponents[d]]}
const N=soloNames(1),S='♠♥♣♦',R='2 3 4 5 6 7 8 9 10 J Q K A'.split(' '),s=c=>Math.floor(c/13),r=c=>c%13
let total,round,score,H,W,D,T,B,P,out,table,broken,mode,quad,tip,last,timer
const btn=(label,action,g=false)=>'<button class="'+(g?'gold':'')+'" onclick="'+action+'">'+label+'</button>'
function card(c,play=false){return '<button class="card '+(s(c)%2?'red':'')+'" '+(play?'onclick="put('+c+')"':mode==='play'&&H[0].includes(c)?'disabled':'tabindex="-1"')+'>'+R[r(c)]+'<i>'+S[s(c)]+'</i></button>'}
function syncMenuMusic(onHome){
 if(typeof document==='undefined')return
 const track=document.getElementById('menu-music')
 if(!track)return
 const play=()=>{if(!document.hidden&&track.paused)track.play().catch(()=>{})}
 const visibility=()=>document.hidden?track.pause():play()
 syncMenuMusic.cleanup?.()
 if(!onHome||!menuEnabled){track.pause();track.currentTime=0;return}
 if(!track.src)track.src=URL.createObjectURL(new Blob([menuWav()],{type:'audio/wav'}))
 track.loop=true
 track.volume=0.28
 document.addEventListener('visibilitychange',visibility)
 document.addEventListener('click',play,{capture:true})
 syncMenuMusic.cleanup=()=>{
  document.removeEventListener('visibilitychange',visibility)
  document.removeEventListener('click',play,{capture:true})
 }
 play()
}
function leaveMatch(){
 const online=typeof room!=='undefined'&&room
 const dialog=document.getElementById('confirm-exit')
 if(dialog.open)return
 dialog.querySelector('p').textContent=online?'Masama dön ile tekrar katılabilirsin. Sıra sana gelirse masa seni bekler.':'Bu maçtaki ilerlemen silinecek.'
 dialog.showModal()
}
function confirmExit(){
 const dialog=document.getElementById('confirm-exit')
 if(!dialog.open)return
 dialog.close()
 const online=typeof room!=='undefined'&&room
 if(typeof deferredTurn!=='undefined')deferredTurn=null
 clearTimeout(timer)
 if(typeof stopDealSound==='function')stopDealSound()
 if(typeof clearReaction==='function')clearReaction()
 if(online)disconnectRoom()
 else home()
}
function show(html,onHome=false){
 syncMenuMusic(onHome)
 const playing=!onHome&&mode!=='home'&&mode!=='lobby'
 const left=playing?btn('Oyunu terk et','leaveMatch()'):'<span></span>'
 const right=onHome?'<button aria-haspopup="dialog" onclick="openSettings()">⚙ Ayarlar</button>':btn('Kurallar','rules.showModal()')
 app.innerHTML='<header>'+left+'<span>♠　Yusuf Ziya Batağı</span>'+right+'</header>'+html
 if(typeof mountChat==='function')mountChat()
}
let difficulty=1
function level(i){return i%2?difficulty:1}
function pressure(i){
 if(!score||!total)return 0
 return Math.tanh((score[1-i%2]-score[i%2])/(45*Math.sqrt(total-round+1)))
}
const handCounts=[3,5,7,9,11,13]
function handOptions(){
 return handCounts.map(n=>'<option'+(n===7?' selected':'')+'>'+n+'</option>').join('')
}
function openSettings(){
 const panel=document.getElementById('menu-settings')
 const on=motionOn()
 panel.querySelector('.preferences').innerHTML=soundButton()+
  '<button aria-pressed="'+on+'" onclick="toggleAnimation(this)">Kart animasyonları · '+(on?'Açık':'Kapalı')+'</button>'+musicButton()
 panel.showModal()
}
function toggleAnimation(button){
 setMotion(!motionOn())
 const on=motionOn()
 button.setAttribute('aria-pressed',String(on))
 button.textContent='Kart animasyonları · '+(on?'Açık':'Kapalı')
}
function home(){mode='home';show('<div class="fan">'+card(23)+card(12)+card(50)+'</div><small>EŞLİ • İHALELİ</small><h1>Yusuf Ziya<br><b>Batağı</b></h1><p>'+btn('Arkadaşlarla oyna','desk()',true)+'</p><small>TEK OYUNCU</small><section><label for="difficulty">Rakip seviyesi</label><br><select id="difficulty">'+opponents.map((name,i)=>'<option value="'+i+'" '+(difficulty===i?'selected':'')+'>'+levels[i]+' · '+name+'</option>').join('')+'</select><p>Kaç el oynayalım?</p><select aria-label="El sayısı" id="count">'+handOptions()+'</select>'+btn('Maça başla →','start(+document.getElementById(\'count\').value,+document.getElementById(\'difficulty\').value)',true)+'</section>',true)}
function start(n,d=1){if(!handCounts.includes(n))return;if(typeof chatRun!=='undefined')chatRun=0;if(typeof prepareThrows==='function')prepareThrows();difficulty=d;N.splice(0,4,...soloNames(d));total=n;round=0;score=[0,0];deal()}
const nextSeat=i=>(i+3)%4, firstSeat=index=>(4-index%4)%4
// Reject the entire deal before exposing cards or advancing the round.
function dealHands(){
 const deck=Array.from({length:52},(_,i)=>i)
 const rolls=new Uint32Array(52)
 while(true){
  crypto.getRandomValues(rolls)
  for(let i=51;i;i--){
   const j=Math.floor(rolls[i]/4294967296*(i+1))
   ;[deck[i],deck[j]]=[deck[j],deck[i]]
  }
  const hands=[0,1,2,3].map(i=>deck.slice(13*i,13*i+13))
  if(hands.every(hand=>hand.some(c=>r(c)>=9)))
   return hands.map(hand=>hand.sort((a,b)=>a-b))
 }
}
function deal(){
if(typeof clearReaction==="function"){clearReaction();botCount=0;lastReaction=0}
historyPlays=[]
H=dealHands()
W=N.map(()=>0);D=N.map(()=>'');out=N.map(()=>false);P=firstSeat(round++);T=-1;B=0;last=-1;table=[];quad=0;broken=false;mode='bid';tip='';if(typeof beginDeal==='function')beginDeal();else auction()}
// Only public plays and the acting seat's hand are used to sample hidden cards.
let historyPlays=[]
function strength(i){
 const hand=H[i]
 return Array.from(S,(_,t)=>{
 let tr=hand.filter(c=>s(c)==t), n=tr.length
 let value=n*.64+Math.max(0,n-4)*.29
 for(let c of hand){
 let len=hand.filter(x=>s(x)==s(c)).length
 if(s(c)==t)value+=[.09,.18,.28,.36][r(c)-9]||0
 else value+=r(c)==12?.95:r(c)==11&&len>=2?.54:r(c)==10&&len>=3?.2:0
 }
 return value
 })
}
function offer(i){
 const target=Math.max(5,B+1),partner=last===(i+2)%4
 const margin=level(i)===0?.8:(partner?1.25:.12)-pressure(i)*(level(i)===2?.55:.32)
 return Math.max(...strength(i))>=target+margin?target:0
}
function canDrawLine(hand,suit){
 const count=hand.filter(c=>s(c)===suit).length
 return count>=10&&[12,11,10].every(v=>hand.includes(suit*13+v))&&
 count+hand.filter(c=>s(c)!==suit&&r(c)===12).length>=11
}
function declaration(i){
 const hand=H[i], tr=hand.filter(c=>s(c)==T)
 if(i!=last&&!tr.length&&hand.every(c=>r(c)<11)&&hand.filter(c=>r(c)>=9).length<=2)return 'Almaz'
 return ''
}
function policy(i,choices,trick,w){
 if(choices.length===1)return choices[0]
 const top=trick.length?winner(trick):null, mate=(i+2)%4
 const need=j=>D[j]=='Çiz'||(j===last?w[j]<B:!w[j]&&D[j]!='Almaz')
 const avoid=D[i]=='Almaz'||(D[i]!='Çiz'&&(i===last?w[i]>=B:w[i]>=B-1))
 let best=-Infinity,pick
 for(let c of choices){
 let power=r(c)+(s(c)==T?14:0)
 let wins=!top||winner([...trick,{p:i,c}]).p===i
 let v
 if(!top)v=avoid||D[mate]=='Çiz'? -power:r(c)+(s(c)==T?(i===last?1:-4):0)
 else if(wins)v=(avoid?-90:top.p===mate&&need(mate)?-70:need(i)?75:top.p===mate?-15:20)-power
 else v=avoid?power:-power
 if(v>best){best=v;pick=c}
 }
 return pick
}
// A player who followed below the high card could not hold a higher one.
// Leads and bids are weaker clues: weight plausible deals without ruling others out.
function readPlays(me){
 let cap=N.map(()=>[12,12,12,12]),mate=(me+2)%4,leads=[0,0,0,0]
 historyPlays.forEach(({p,c},j)=>{
 let suit=s(c)
 if(j%4===0){
 if(p===mate&&r(c)<11)leads[suit]++
 return
 }
 let lead=s(historyPlays[j-j%4].c)
 if(suit!==lead&&suit!==T)return
 let high=Math.max(-1,...historyPlays.slice(j-j%4,j).filter(x=>s(x.c)===suit).map(x=>r(x.c)))
 if(r(c)<high)cap[p][suit]=Math.min(cap[p][suit],high-1)
 })
 return {cap,leads,mate}
}
function likelihood(hands,info){
 let weight=1
 for(let c of hands[info.mate]){
 if(info.leads[s(c)])weight*=r(c)>=10?1.24:1.06
 }
 if(last!==P)for(let c of hands[last])if(s(c)===T)weight*=1.18
 return Math.min(5,weight)
}
function sampleDeal(me,own,random,info){
 let known=new Set([...own,...historyPlays.map(x=>x.c)])
 let pool=Array.from({length:52},(_,i)=>i).filter(c=>!known.has(c))
 let voids=N.map(()=>new Set()), sizes=N.map(()=>13)
 historyPlays.forEach(({p,c},j)=>{
 sizes[p]--
 let lead=s(historyPlays[j-j%4].c)
 if(s(c)!=lead){voids[p].add(lead);if(s(c)!=T)voids[p].add(T)}
 })
 let seats=[0,1,2,3].filter(i=>i!==me).sort((a,b)=>voids[b].size-voids[a].size)
 for(let attempt=0;attempt<6;attempt++){
 let hands=N.map(()=>[]),left=pool.slice()
 hands[me]=own
 for(let j=left.length-1;j;j--){let k=Math.floor(random()*(j+1));[left[j],left[k]]=[left[k],left[j]]}
 for(let i of seats)for(let j=left.length-1;j>=0&&hands[i].length<sizes[i];j--)
 if(!voids[i].has(s(left[j]))&&(!info||r(left[j])<=info.cap[i][s(left[j])]))hands[i].push(left.splice(j,1)[0])
 if(!left.length)return hands
 }
}
function rollout(hands,me,first){
 let h=hands.map(a=>a.slice()),w=W.slice(),trick=table.slice(),open=broken,i=me,forced=quad
 for(let j=historyPlays.length;j<52;j++){
 let c=j===historyPlays.length?first:policy(i,legal(h[i],trick,open,forced),trick,w)
 h[i].splice(h[i].indexOf(c),1);trick.push({p:i,c});if(s(c)==T)open=true
 if(trick.length==4){i=winner(trick).p;w[i]++;trick=[];if(forced)forced--}
 else i=nextSeat(i)
 }
 let cut=D.indexOf('Çiz')
 if(cut>=0)return ((cut%2===me%2)?1:-1)*((w[cut]>=11?200:-200)+w[cut])
 let a=tally(w,true).add
 let delta=a[me%2]-a[1-me%2]
 if(total&&round===total)return 1000*Math.sign(score[me%2]-score[1-me%2]+delta)+delta*.05
 let risk=pressure(me)
 let utility=delta+risk*Math.min(130,Math.abs(delta))*.45
 // A successful trap is useful only if the opponent actually crosses the limit.
 for(let j=1-me%2;j<4;j+=2){
 let limit=j===last?B+2:B
 if(W[j]<limit&&w[j]>=limit&&!D[j])utility+=level(me)===2?5:2
 }
 return utility
}
function chooseBot(samples=[0,5,36][level(P)],random=Math.random){
 let choices=legal(),me=P
 if(choices.length===1)return choices[0]
 if(!samples){
 let low=D[me]==='Almaz'||me===last&&W[me]>=B
 return choices.slice().sort((a,b)=>low?r(a)-r(b):r(b)-r(a))[0]
 }
 let info=readPlays(me)
 let fallback=policy(me,choices,table,W),values=choices.map(c=>c===fallback?2:0)
 for(let n=0;n<samples;n++){
 let hands=sampleDeal(me,H[me],random,info)
 if(!hands)continue
 let weight=likelihood(hands,info)
 choices.forEach((c,k)=>values[k]+=weight*rollout(hands,me,c))
 }
 return choices[values.indexOf(Math.max(...values))]
}
function bidControls(){
 const min=Math.max(5,B+1)
 const numbers=Array.from({length:14-min},(_,i)=>btn(min+i,'chooseBid('+(min+i)+')')).join('')
 const cut=D.indexOf('Çiz')
 const option=cut<0?'<p><label><input type="checkbox" id="cut-bid"> El çiz</label><br><span class="hint">En az 11 el alamazsan takımın maçı kaybeder.</span></p>':'<p>'+N[cut]+' · El çiz</p>'
 return '<h2>İhale sende</h2>'+option+numbers+btn('Pas','chooseBid(0)',true)
}
function chooseBid(n){
 if(mode!=='bid'||P!==0)return
 const cut=!!document.getElementById('cut-bid')?.checked
 const online=typeof room!=='undefined'&&room
 const submit=()=>{
  if(mode!=='bid'||P!==0)return
  if(online){
   if(online.code!==room?.code||online.seq!==room.seq)return
   return sendRoom(cut?'bidCut':'bid',n)
  }
  if(cut)D[0]='Çiz'
  bid(n)
 }
 if(!n&&!cut)return submit()
 const dialog=document.getElementById('confirm-bid')
 dialog.querySelector('h2').textContent=n?n+' el teklifini onaylıyor musun?':'Pas ve El çiz beyanını onaylıyor musun?'
 dialog.querySelector('p').textContent=cut||D[0]==='Çiz'?'El çiz · Tek başına en az 11 el alamazsan takımın maçı kaybeder.':''
 dialog.querySelector('.gold').onclick=()=>{dialog.close();submit()}
 dialog.showModal()
}
function bid(n){if(n){B=n;last=P}else out[P]=true
tip=N[P]+' · '+(n||'Pas')
P=nextSeat(P);auction()}
function auction(){
if(out.every(Boolean)){last=firstSeat(round-1);B=4}
if(B===13||out.every((v,i)=>v||i===last)){P=last;mode='trump';if(P){let a=strength(P);trump(a.indexOf(Math.max(...a)))}else render();return}
while(out[P])P=nextSeat(P)
if(P){
 const n=offer(P)
 if(n&&!D.includes('Çiz')){
  const points=strength(P),suit=points.indexOf(Math.max(...points))
  if(canDrawLine(H[P],suit))D[P]='Çiz'
 }
 bid(n)
}
else render()}
function trump(t){T=t;mode='declare';for(let i=1;i<4;i++){
if(!D[i])D[i]=declaration(i)}
if(last===0||D[0]==='Çiz')return announce(D[0])
render()}
function four(){return [12,11,10,9].every(v=>H[last].includes(T*13+v))}
function announce(d){if(d==='Çiz'&&D[0]!=='Çiz')return;D[0]=d;mode='play';tip='';if(four()){if(!last){mode='four';render();return}quad=4;broken=true}advance()}
function winner(trick=table){let value=c=>(s(c)==T?30:s(c)==s(trick[0].c)?15:0)+r(c);return trick.reduce((a,b)=>value(a.c)>value(b.c)?a:b)}
function legal(h=H[P],trick=table,opened=broken,forced=quad){
let f=t=>h.filter(c=>s(c)==t)
if(!trick.length){if(forced)return [T*13+8+forced];let a=h.filter(c=>s(c)!=T);return opened||!a.length?h:a}
let suit=s(trick[0].c)
if(!f(suit).length)suit=T
let options=f(suit)
if(!options.length)return h
let highest=Math.max(-1,...trick.filter(x=>s(x.c)===suit).map(x=>r(x.c)))
let higher=options.filter(c=>r(c)>highest)
return higher.length?higher:options}
function turnTimer(fn,ms){
 return setTimeout(()=>typeof runWhenReady==='function'?runWhenReady(fn):fn(),ms)
}
function put(c){
if(mode!='play'||!legal().includes(c))return
const from=typeof originForCard==="function"?originForCard(c):null,seat=P
historyPlays.push({p:P,c});H[P].splice(H[P].indexOf(c),1);table.push({p:P,c});if(s(c)==T)broken=true
P=nextSeat(P)
if(table.length===4){P=winner().p;W[P]++;if(quad)quad--;mode='won';render();if(typeof reactToTrick==='function')reactToTrick();timer=turnTimer(next,1250)}else advance()
if(typeof playThrowSound==='function')playThrowSound(seat)
if(from)throwCard(from,seat)}
function next(){if(mode!='won')return;clearTimeout(timer)
if(typeof motionOn==='function'&&motionOn())return collect()
finishTrick()}
function finishTrick(){table=[];if(!H[0].length)return finish();mode='play';advance()}
function advance(){render();if(P||quad&&!table.length){let choice=chooseBot();timer=turnTimer(()=>put(choice),420)}}
function bar(){return '<div class="row"><b>Biz '+score[0]+'</b><small>'+levels[difficulty]+' · ↺ EL '+round+' / '+total+'</small>Rakip '+score[1]+'</div>'}
function tableSeats(){return '<div class="felt">'+N.map((n,i)=>'<div class="seat '+(i==P?'active':'')+'" style="left:'+ [50,12,50,88][i]+'%;top:'+ [93,50,7,50][i]+'%">'+(i===3?n.replace(' ','<br>'):n)+' <b>'+W[i]+'</b>'+(D[i]?'<br>'+D[i]:'')+'</div>').join('')}
function render(){
let html=bar(),x='',playing=['play','won'].includes(mode)
if(last>=0)html+='<div>İhale · '+N[last]+(B===4?' (zorunlu)':'')+' <b>'+B+'</b>　'+(T<0?'':'Koz <b>'+S[T]+'</b>')+'</div>'
if(playing){
html+=tableSeats()+table.map(({p,c})=>'<div class="played" style="left:'+ [50,33,50,67][p]+'%;top:'+ [65,50,35,50][p]+'%">'+card(c)+'</div>').join('')+'</div>'
html+='<div class="turn-note">'+(mode=='won'?btn(N[P]+' aldı · Devam →','next()'):quad?'Dörtlü açılış · '+(P?'Kartlar oynanıyor':'Sıra sende'):P?N[P]+' oynuyor…':'Sıra sende')+'</div>'
}else{
if(mode=='bid')x=(tip?'<p class="hint">'+tip+'</p>':'')+bidControls()
if(mode=='trump')x='<h2>Kozunu seç</h2>'+Array.from(S,(v,i)=>btn(v,'trump('+i+')')).join('')
if(mode=='declare')x='<h2>El almaz mı?</h2>'+D.map((d,i)=>d?N[i]+' · '+d+'<br>':'').join('')+btn('Normal',"announce('')",true)+btn('El almaz',"announce('Almaz')")
if(mode=='four')x='<h2>Koz dörtlüsü</h2>'+btn('A K Q J aç','quad=4;broken=true;mode=\'play\';advance()',true)+btn('Normal başla','mode=\'play\';advance()')
html+='<section>'+x+'</section>'}
let ok=mode=='play'&&!P&&!(quad&&!table.length)?legal():[]
show(html+'<div class="hint hand-label">Kartların · '+H[0].length+'</div>'+H[0].map((c,i)=>((i==7)?'<br>':'')+card(c,ok.includes(c))).join(''))}
function tally(wins=W,silent=false){
let add=[0,0],log=''
function give(i,n,label){add[i%2]+=n;if(silent)return;log+='<div class="row">'+label+'<b>'+(i%2?'Rakip':'Biz')+' +'+n+'</b></div>'}
let diff=wins[last]-B,ok=diff==0||diff==1
give(last+(!ok?1:0),B*10+(ok?diff:0),N[last]+(ok?' · İhale tuttu':' · Battı ('+wins[last]+' el × 0)'))
wins.forEach((w,i)=>{
if(i===last)return
if(w){
 let bust=w>=B||D[i]=='Almaz'
 give(i,bust?0:w,N[i]+(bust?' · '+w+' el × 0':' · El'))
}
if(!D[i]&&w>=B)give(i+1,10*B,N[i]+' · İhale sınırı ('+w+' ≥ '+B+')')
if(D[i]=='Almaz')give(i+(w?1:0),10*B,N[i]+' · Almaz '+(w?'yattı':'tuttu'))
else if(!w)give(i+1,10*B,N[i]+' · Beyansız sıfır')})
return {add,log}}
function finish(){
mode='result';let c=D.indexOf('Çiz'),end=c>=0||round==total,log='',win
if(c>=0){win=(c+(W[c]>=11?0:1))%2;log=N[c]+' · El çiz · '+W[c]+' / 11'}
else{let a=tally();score=score.map((v,i)=>v+a.add[i]);log=a.log;win=score[0]==score[1]?2:score[0]>score[1]?0:1}
show(bar()+'<h2>'+(end?['Maçı kazandınız','Rakip kazandı','Berabere'][win]:'El sonucu')+'</h2><p>İhale · '+N[last]+' '+B+' '+S[T]+'</p>'+N.map((n,i)=>n+' '+W[i]).join(' · ')+'<section>'+log+'</section>'+(end?btn('Yeni maç','home()',true):btn('Sonraki el →','deal()',true)))}
home()
