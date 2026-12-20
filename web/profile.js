let currentPlayer=null
const profilePanel=document.getElementById('account-panel')
const accountStatus=document.getElementById('account-status')
const signup=document.getElementById('choose-handle')
const googleBox=document.getElementById('google-button')
let googleLoaded=false, pendingProof='', profileRun=0
profilePanel.onclose=()=>{profileRun++;pendingProof='';signup.reset()}
function openAccount(){
 profilePanel.showModal()
 accountStatus.textContent=''
 signup.hidden=true
 document.getElementById('as-guest').hidden=!!currentPlayer
 googleBox.hidden=!!currentPlayer
 document.getElementById('profile-info').hidden=!currentPlayer
 if(currentPlayer){
  document.getElementById('my-name').textContent=currentPlayer.display_name
  document.getElementById('my-rating').textContent=currentPlayer.elo+' ELO · '+currentPlayer.rated_matches+' puanlı maç'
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
 }catch{
  if(run===profileRun){
   googleBox.hidden=!signup.hidden
   accountStatus.textContent='Bağlantı kurulamadı. Tekrar dene.'
  }
 }finally{if(run===profileRun)signup.querySelector('button').disabled=false}
}
signup.onsubmit=e=>{e.preventDefault();if(pendingProof)loadAccount(pendingProof,signup.elements.handle.value)}
function signOutPlayer(){
 currentPlayer=null
 window.google?.accounts?.id?.disableAutoSelect()
 profilePanel.close()
 document.getElementById('account-button').textContent='Giriş yap'
}
