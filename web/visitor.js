const visitorLines=[
 'Beyler Kaygusuz geldi sessiz olun!',
 'Yoklama almaya geldiler',
 'Beyler belletmen geldi'
]
let visitorIndex=0
try{
 const saved=Number(localStorage.getItem('yz-visitor-index'))
 if(Number.isInteger(saved)&&saved>=0&&saved<visitorLines.length)visitorIndex=saved
}catch{}
function nextVisitorLine(){
 const line=visitorLines[visitorIndex]
 visitorIndex=(visitorIndex+1)%visitorLines.length
 try{localStorage.setItem('yz-visitor-index',String(visitorIndex))}catch{}
 return line
}
let quiet=false, deferredTurn=null, lastChatAt=-Infinity, chatRun=0
function countMessage(now=performance.now()){
 if(quiet)return false
 chatRun=now-lastChatAt<=3200?chatRun+1:1
 lastChatAt=now
 if(chatRun<6)return false
 chatRun=0
 return true
}
function runWhenReady(fn){
 if(quiet)deferredTurn=fn
 else fn()
}
function visit(line,duration=7500){
 if(quiet)return
 quiet=true
 clearReaction()
 speech.hidden=true
 app.inert=true
 const panel=app.querySelector('section')
 const temporary=!app.querySelector('.felt')
 if(temporary&&panel){
  panel.hidden=true
  panel.insertAdjacentHTML('beforebegin',tableSeats()+'</div>')
 }
 const felt=app.querySelector('.felt')
 if(felt){
  felt.querySelectorAll('.played').forEach((el,i)=>{
   const seat=felt.querySelectorAll('.seat')[table[i].p]
   el.style.setProperty('--hide-x',(seat.offsetLeft-el.offsetLeft)+'px')
   el.style.setProperty('--hide-y',(seat.offsetTop-el.offsetTop)+'px')
  })
  if(felt.getBoundingClientRect().top<0)felt.scrollIntoView({block:'center'})
 }
 app.classList.toggle('quick-hide',motionOn())
 app.classList.add('quiet-table')
 const note=document.createElement('div')
 note.className='visitor'
 note.setAttribute('role','alert')
 note.textContent=line||nextVisitorLine()
 document.body.append(note)
 doorSound()
 setTimeout(()=>{
  note.remove()
  app.classList.remove('quiet-table','quick-hide')
  if(temporary&&panel){felt.remove();panel.hidden=false}
  app.inert=false
  quiet=false
  const resume=deferredTurn
  deferredTurn=null
  if(resume)resume()
 },duration)
}
// Latch, swinging hinges and a soft wooden stop.
function doorTrack(ctx){
 const rate=ctx.sampleRate,b=ctx.createBuffer(1,Math.ceil(rate*1.62),rate),out=b.getChannelData(0)
 let phase=0,grain=0,seed=412
 for(let i=0;i<out.length;i++){
  const t=i/rate
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const noise=seed/2147483648-1
  grain+=.17*(noise-grain)
  const u=Math.max(0,t-.18)
  phase+=2*Math.PI*(430-205*u+23*Math.sin(12*u)+6*Math.sin(91*u)+grain*13)/rate
  const arc=Math.sin(Math.PI*Math.min(1,u/1.14))
  let v=arc*(.75+.19*Math.sin(45*u)+.06*Math.sin(136*u))*
   (.106*Math.sin(phase)+.053*Math.sin(phase*2.01)+.032*Math.sin(phase*3)+.09*grain)
  for(const hit of [0,.105,1.32]){
   const dt=t-hit
   if(dt<0||dt>.29)continue
   const wood=hit>1
   v+=Math.min(1,dt*800)*Math.exp(-dt*(wood?22:46))*
    ((wood?.25:.15)*Math.sin(2*Math.PI*dt*(wood?89:194))+.34*grain+
    (wood?.04:.17)*noise*Math.exp(-dt*85)+.07*Math.sin(2*Math.PI*dt*(wood?151:1190)))
  }
  out[i]=v
 }
 return b
}
function doorSound(){
 if(!dealSound&&!throwSound)return
 try{
  const Audio=window.AudioContext||window.webkitAudioContext
  const ctx=soundContext ||= new Audio()
  if(ctx.state==='suspended')ctx.resume().catch(()=>{})
  const src=ctx.createBufferSource()
  src.buffer=doorTrack(ctx)
  src.connect(ctx.destination)
  src.onended=()=>src.disconnect()
  src.start()
 }catch{}
}
