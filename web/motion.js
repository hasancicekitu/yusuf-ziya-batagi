// Positions are measured from the current layout, including narrow phones.
let motionChoice
try{motionChoice=localStorage.getItem('yz-motion')}catch{}
function setMotion(on){
 motionChoice=on?'on':'off'
 try{localStorage.setItem('yz-motion',motionChoice)}catch{}
}
function motionOn(){
 return typeof document!=='undefined' && typeof app.animate==='function' &&
 (motionChoice?motionChoice==='on':!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
}
const glide='cubic-bezier(.18,.72,.24,1)'
function center(el){
 const b=el.getBoundingClientRect()
 return [b.left+b.width/2,b.top+b.height/2]
}
function dealDelay(k){return 120+k*50}
function beginDeal(){
 playDealSound(P,motionOn())
 if(!motionOn())return auction()
 mode='dealing'
 show(bar()+'<div class="felt dealing">'+N.map((n,p)=>'<div class="seat" style="left:'+ [50,13,50,87][p]+'%;top:'+ [93,50,7,50][p]+'%">'+n.replace(' ','<br>')+'</div>').join('')+'<div class="pack" aria-hidden="true"></div></div><p role="status">Kartlar dağıtılıyor…</p>'+btn('Atla','endDeal()'))
 const pack=app.querySelector('.pack'),felt=pack.parentElement
 window.scrollTo(0,0)
 const dx=felt.clientWidth*.29,dy=felt.clientHeight*.29
 let p=P
 for(let k=0;k<52;k++,p=nextSeat(p)){
 const back=document.createElement('span'),j=Math.floor(k/4)-6
 back.className='back'
 pack.append(back)
 const side=p%2, x=[0,-dx,0,dx][p]+(side?0:j*6),y=[dy,0,-dy,0][p]+(side?j*4:0)
 back.animate([{transform:'rotate(-10deg)',opacity:0},{transform:'rotate(-8deg)',opacity:1,offset:.06},
 {transform:'translate('+x*.5+'px,'+(y*.5-9)+'px) scale(1.16) rotate('+(side*45+j)+'deg)',offset:.43},{transform:'translate('+x+'px,'+y+'px) rotate('+(side*90+j*3)+'deg)'}],
 {duration:360,delay:dealDelay(k),easing:glide,fill:'both'})
 }
 timer=setTimeout(endDeal,3350)
}
function endDeal(){
 if(mode!=='dealing')return
 stopDealSound()
 clearTimeout(timer)
 mode='bid'
 auction()
 if(motionOn())app.querySelectorAll('main > .card').forEach((el,i)=>el.animate([
 {transform:'perspective(450px) rotateY(85deg) translateY(-16px)',opacity:0},
 {transform:'none',opacity:1}],{duration:210,delay:i*18,fill:'backwards',easing:glide}))
}
function originForCard(c){
 if(!motionOn())return
 const el=P?app.querySelectorAll('.seat')[P]:app.querySelectorAll('main > .card')[H[0].indexOf(c)]
 return el&&center(el)
}
function throwCard(from,seat){
 if(!from)return
 const card=app.querySelector('.played:last-child .card')
 const [x,y]=center(card),dx=from[0]-x,dy=from[1]-y
 const angle=[-9,-18,8,18][seat]
 card.animate([
 {transform:'translate('+dx+'px,'+dy+'px) rotate('+angle+'deg) scale('+(seat?.58:1.24)+')',opacity:seat?0:1},
 {transform:'translate('+dx*.46+'px,'+(dy*.46-14)+'px) rotate('+angle*.55+'deg) scale(1.1)',opacity:1,offset:.42},
 {transform:'none',opacity:1}],{duration:285,easing:glide})
}
function collect(solo=true){
 if(solo)mode='collecting'
 const seat=app.querySelectorAll('.seat')[P], [x,y]=center(seat)
 const [cx,cy]=center(app.querySelector('.felt'))
 app.querySelectorAll('.played .card').forEach((el,i)=>{
 const [a,b]=center(el)
 el.animate([{transform:'none',opacity:1},
 {transform:'translate('+(cx-a+i*2)+'px,'+(cy-b)+'px) rotate('+(i*4-6)+'deg)',offset:.44,opacity:1},
 {transform:'translate('+(x-a)+'px,'+(y-b)+'px) scale(.28)',opacity:0}],
 {duration:430,delay:i*17,easing:'ease-in-out',fill:'forwards'})
 })
 seat.animate([{scale:1},{scale:1.1},{scale:1}],{delay:315,duration:230})
 if(solo)timer=turnTimer(finishTrick,540)
}

// A single audio buffer avoids timer jitter between consecutive card flicks.
let cardSounds=true, soundContext, playingDeal
try{
 const saved=localStorage.getItem('yz-card-sounds')
 cardSounds=saved===null
  ? ['yz-deal-sound','yz-throw-sound'].every(k=>localStorage.getItem(k)!=='off')
  : saved==='on'
}catch{}
function toggleCardSounds(button){
 setCardSounds(!cardSounds)
 button.setAttribute('aria-pressed',String(cardSounds))
 button.textContent=cardSounds?'Kart sesleri · Açık':'Kart sesleri · Kapalı'
}
function setCardSounds(enabled){
 cardSounds=enabled
 try{localStorage.setItem('yz-card-sounds',enabled?'on':'off')}catch{}
 if(!enabled)stopDealSound()
}
function soundButton(){
 return '<button type="button" aria-label="Kart sesleri" aria-pressed="'+cardSounds+'" onclick="toggleCardSounds(this)">Kart sesleri · '+(cardSounds?'Açık':'Kapalı')+'</button>'
}
function stopDealSound(){
 if(playingDeal){
  try{playingDeal.stop()}catch{}
  playingDeal=null
 }
}
function paperTrack(ctx,first,animated,single=false){
 const hz=ctx.sampleRate
 const buffer=ctx.createBuffer(2,Math.ceil(hz*(single?.125:animated?2.85:.31)),hz)
 const left=buffer.getChannelData(0),right=buffer.getChannelData(1)
 let seed=2019
 function noise(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1}
 for(let k=0;k<(single?1:animated?52:4);k++){
  const start=single?0:Math.round(hz*((animated?dealDelay(k):k*48)/1000))
  const pan=[0,-.24,0,.24][(first+52-k)%4]
  const volume=single?.21:.39+.055*noise()+(k%4===0?.045:0)
  const speed=1+noise()*.125
  let soft=0,body=0
  for(let j=0;j<hz*.114;j++){
   const t=j*speed/hz
   const sample=noise()
   soft+=.44*(sample-soft)
   body+=.12*(soft-body)
   const slide=(1-Math.exp(-600*t))*Math.exp(-55*t)
   const u=Math.max(0,t-.021)
   const snap=(1-Math.exp(-3600*u))*Math.exp(-165*u)
   const tap=Math.sin(6.283185*(340-800*u)*u)*Math.exp(-210*u)
   const v=volume*((soft-body)*(.7*slide+snap)+.35*tap+.35*body*slide)
   left[start+j]+=v*(1-pan)
   right[start+j]+=v*(1+pan)
  }
 }
 return buffer
}
function playDealSound(first,animated){
 stopDealSound()
 if(!cardSounds||typeof window==='undefined')return
 try{
  const Audio=window.AudioContext||window.webkitAudioContext
  if(!Audio)return
  const ctx=soundContext ||= new Audio()
  if(ctx.state!=='running')ctx.resume().catch(()=>{})
  const source=ctx.createBufferSource()
  source.buffer=paperTrack(ctx,first,animated)
  source.connect(ctx.destination)
  source.onended=()=>{source.disconnect();if(playingDeal===source)playingDeal=null}
  playingDeal=source
  source.start()
 }catch{stopDealSound()}
}

let flicks=[], flickIndex=0
function prepareThrows(){
 if(!cardSounds||typeof window==='undefined')return
 try{
  const Audio=window.AudioContext||window.webkitAudioContext
  if(!Audio)return
  const ctx=soundContext ||= new Audio()
  if(ctx.state==='suspended')ctx.resume().catch(()=>{})
  if(!flicks.length)flicks=[0,1,2,3].map(i=>paperTrack(ctx,i,false,true))
 }catch{}
}
function playThrowSound(seat){
 if(!cardSounds||!flicks.length)return
 try{
  const src=soundContext.createBufferSource()
  src.buffer=flicks[seat]
  if(src.playbackRate)src.playbackRate.value=[1.04,.97,1.09,1,.94][flickIndex++%5]
  src.connect(soundContext.destination)
  src.onended=()=>src.disconnect()
  src.start()
 }catch{}
}
