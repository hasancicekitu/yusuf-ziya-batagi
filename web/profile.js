let currentPlayer=null
const profilePanel=document.getElementById('account-panel')
const accountStatus=document.getElementById('account-status')
const signup=document.getElementById('choose-handle')
const googleBox=document.getElementById('google-button')
let googleLoaded=false, pendingProof='', profileRun=0
profilePanel.onclose=()=>{profileRun++;pendingProof='';signup.reset()}
function openAccount(){
 profileRun++
 profilePanel.showModal()
 accountStatus.textContent=''
 signup.hidden=true
 document.getElementById('as-guest').hidden=!!currentPlayer
 googleBox.hidden=!!currentPlayer
 document.getElementById('profile-info').hidden=!currentPlayer
 document.getElementById('login-note').hidden=!!currentPlayer
 if(currentPlayer){
  document.getElementById('my-name').textContent=currentPlayer.display_name
  const p=currentPlayer
  document.getElementById('monogram').textContent=p.display_name[0].toLocaleUpperCase('tr')
  document.getElementById('my-rating').textContent=p.elo+' ELO'
  const ratio=(wins,total)=>total?'%'+Math.round(wins*100/total):'—'
  const total=p.wins+p.draws+p.losses
  document.getElementById('results').innerHTML=[[p.wins,'Galibiyet'],[p.draws,'Beraberlik'],[p.losses,'Mağlubiyet']].map(([n,label])=>'<span><b>'+n+'</b>'+label+'</span>').join('')
  document.getElementById('career').innerHTML=[
   ['Puanlı maç',p.rated_matches],['En yüksek ELO',p.peak_elo],['Galibiyet oranı',ratio(p.wins,total)],
   ['En uzun galibiyet serisi',p.best_win_streak],['İhale başarı oranı',ratio(p.bids_won,p.bids)],
   ['El Çiz başarı oranı',ratio(p.cuts_won,p.cuts)],['El Almaz başarı oranı',ratio(p.nil_won,p.nil_calls)]
  ].map(([label,value])=>'<dt>'+label+'</dt><dd>'+value+'</dd>').join('')
  return
 }
 if(googleLoaded)return
 googleLoaded=true
 accountStatus.textContent='Google yükleniyor…'
 const script=document.createElement('script')
 script.src='https://accounts.google.com/gsi/client'
 script.onerror=()=>{
  googleLoaded=false
  accountStatus.textContent='Google yüklenemedi. Tekrar dene veya misafir olarak devam et.'
 }
 script.onload=()=>{
  if(!window.google?.accounts?.id)return script.onerror()
  accountStatus.textContent=''
  google.accounts.id.initialize({
   client_id:'173354357700-pg6sta0cms32h607lubllat7cri4nl2k.apps.googleusercontent.com',
   auto_select:false,ux_mode:'popup',
   callback:({credential})=>{if(profilePanel.open&&!currentPlayer)loadAccount(credential)}
  })
  google.accounts.id.renderButton(googleBox,{theme:'outline',size:'large',locale:'tr',shape:'pill'})
 }
 document.head.append(script)
}
async function loadAccount(credential,name){
 const run=++profileRun
 accountStatus.textContent='Profil kontrol ediliyor…'
 googleBox.hidden=true
 signup.querySelector('button').disabled=true
 try{
  const res=await fetch('/api/player',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({credential,name}),signal:AbortSignal.timeout(12000)})
  const data=await res.json()
  if(run!==profileRun)return
  if(!res.ok){
   if(res.status===401){signup.hidden=true;pendingProof=''}
   accountStatus.textContent=data.error||'Giriş yapılamadı.'
   googleBox.hidden=!signup.hidden
   return
  }
  if(!data.player){
   pendingProof=credential
   accountStatus.textContent='Hesabını oluşturmak için benzersiz bir ad seç.'
   signup.hidden=false
   signup.elements.handle.focus()
   return
  }
  currentPlayer=data.player
  profilePanel.close()
  document.getElementById('account-button').textContent='Profilim'
  message('Hoş geldin, '+currentPlayer.display_name)
  try{
   const check=await fetch('/api/player',{cache:'no-store',signal:AbortSignal.timeout(6000)})
   const saved=check.ok&&(await check.json()).player
   if(currentPlayer===data.player&&saved?.display_name!==currentPlayer.display_name)
    message('Profilin kaydedildi ancak bu cihazda oturum kalıcı olmayabilir.')
  }catch{message('Oturumun kalıcılığı kontrol edilemedi.')}
 }catch{
  if(run===profileRun){
   googleBox.hidden=!signup.hidden
   accountStatus.textContent='Bağlantı kurulamadı. Tekrar dene.'
  }
 }finally{if(run===profileRun)signup.querySelector('button').disabled=false}
}
signup.onsubmit=e=>{e.preventDefault();if(pendingProof)loadAccount(pendingProof,signup.elements.handle.value)}
async function signOutPlayer(){
 const button=document.getElementById('logout')
 button.disabled=true
 try{
  const res=await fetch('/api/player',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({action:'logout'}),signal:AbortSignal.timeout(10000)})
  if(!res.ok)throw Error()
  currentPlayer=null
  window.google?.accounts?.id?.disableAutoSelect()
  profilePanel.close()
  updateAccountButton()
 }catch{accountStatus.textContent='Çıkış yapılamadı. Bağlantını kontrol edip tekrar dene.'}
 finally{button.disabled=false}
}
function updateAccountButton(){
 const button=document.getElementById('account-button')
 if(button)button.textContent=currentPlayer?'Profilim':'Giriş yap'
}
async function restoreAccount(){
 if(profilePanel.open)return
 const run=++profileRun
 try{
  const res=await fetch('/api/player',{cache:'no-store',signal:AbortSignal.timeout(8000)})
  if(!res.ok)throw Error()
  const {player}=await res.json()
  if(run!==profileRun||profilePanel.open)return
  currentPlayer=player
  updateAccountButton()
  const nick=document.getElementById('nick')
  if(nick){
   if(player)nick.value=player.display_name
   else if(nick.readOnly)nick.value=remember('nick')
   nick.readOnly=!!player
  }
 }catch{if(run===profileRun)message('Oturum kontrol edilemedi. Bağlantını kontrol et.')}
}
window.addEventListener('pageshow',restoreAccount)
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&mode==='home')restoreAccount()})
