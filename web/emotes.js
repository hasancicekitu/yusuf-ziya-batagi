const phrases=['Assektir!','Beyler el sıkıntı','Kamyoncu musun bilader??','Elçize kaldık','!!??!!**%&&??!!*']
const chat=document.createElement('div')
chat.className='quick-chat'
chat.innerHTML='<button class="chat-toggle" aria-label="İfade gönder" aria-controls="phrases" aria-expanded="false"><svg width="26" height="26" viewBox="0 0 28 28" aria-hidden="true"><path d="M7 3h14a5 5 0 0 1 5 5v9a5 5 0 0 1-5 5h-7l-7 5v-5a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5" fill="#103b35"/><path d="M8 13h.1m5.9 0h.1m5.9 0h.1" stroke="#ffdf98" stroke-width="3.4" stroke-linecap="round"/></svg></button><div id="phrases" hidden></div>'
const trigger=chat.firstElementChild, menu=chat.lastElementChild
const speech=document.createElement('div')
speech.className='speech'
speech.setAttribute('role','status')
speech.hidden=true
let speechTimer
function toggleChat(open){
 menu.hidden=!open
 trigger.setAttribute('aria-expanded',String(open))
}
function say(index){
 if(!chat.isConnected||!phrases[index])return
 toggleChat(false)
 clearTimeout(speechTimer)
 if(typeof room!=='undefined'&&room)return sendRoom('chat',index)
 if(countMessage()){visit();return}
 speech.textContent=phrases[index]
 speech.hidden=false
 speechTimer=setTimeout(()=>speech.hidden=true,3400)
}
phrases.forEach((phrase,i)=>{
 const b=document.createElement('button')
 b.textContent=phrase
 b.onclick=()=>say(i)
 menu.append(b)
})
trigger.onclick=()=>toggleChat(menu.hidden)
document.addEventListener('pointerdown',e=>{if(!chat.contains(e.target))toggleChat(false)})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!menu.hidden){toggleChat(false);trigger.focus()}
})
function mountChat(){
 mountReaction()
 const bar=app.querySelector('.hand-label')
 if(!bar){toggleChat(false);speech.hidden=true;clearTimeout(speechTimer);return}
 bar.append(chat)
 const seat=app.querySelector('.felt .seat')
 ;(seat||bar).append(speech)
}

const botBubble=document.createElement('div')
botBubble.className='bot-bubble'
botBubble.setAttribute('role','status')
let speaker=0,botTimer,botCount=0,lastReaction=0
function clearReaction(){
 clearTimeout(botTimer)
 botBubble.remove()
 speaker=0
}
function mountReaction(){
 if(!speaker)return
 const seat=app.querySelectorAll('.felt .seat')[speaker]
 if(seat)seat.append(botBubble)
 else clearReaction()
}
function reactToTrick(){
 const trick=W.reduce((a,b)=>a+b,0)
 const demo=round===1&&trick===1
 if(speaker||trick>11||botCount>=2||(!demo&&(trick-lastReaction<4||Math.random()>.14)))return
 const pick=list=>list[Math.floor(Math.random()*list.length)]
 const bots=demo?[3,1]:[1,2,3]
 const busted=P&&bots.includes(P)&&(D[P]==='Almaz'||W[P]===(P===last?B+2:B))
 const cut=table.some(x=>s(x.c)===T)&&s(table[0].c)!==T
 speaker=busted?P:pick(bots.filter(i=>i!==P))
 const behind=score[1-speaker%2]-score[speaker%2]>80
 const phrase=busted?pick([0,4]):behind&&round>=total-1?3:cut?pick([0,2,4]):pick([0,1,2])
 botBubble.textContent=phrases[phrase]
 botBubble.dataset.seat=speaker
 botBubble.setAttribute('aria-label',N[speaker]+' · '+phrases[phrase])
 botCount++
 lastReaction=trick
 mountReaction()
 botTimer=setTimeout(clearReaction,4000)
}
