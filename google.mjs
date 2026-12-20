const googleClient='173354357700-pg6sta0cms32h607lubllat7cri4nl2k.apps.googleusercontent.com'
const rsa={name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'}
let keySet,refreshAt=0
async function googleKeys(){
 if(Date.now()>=refreshAt){
  const res=await fetch('https://www.googleapis.com/oauth2/v3/certs',{signal:AbortSignal.timeout(6000)})
  if(!res.ok)throw Error('Google keys unavailable')
  const {keys}=await res.json()
  if(!Array.isArray(keys)||!keys.length)throw Error('Missing keys')
  keySet=keys
  const age=Number(res.headers.get('cache-control')?.match(/max-age=(\d+)/)?.[1]||300)
  refreshAt=Date.now()+1000*Math.min(age,3600)
 }
 return keySet
}
function decodePart(part){
 if(!/^[\w-]+$/.test(part))throw Error()
 return Uint8Array.from(atob(part.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))
}
async function googleIdentity(token){
 if(typeof token!=='string'||token.length>6000)return null
 const parts=token.split('.')
 if(parts.length!==3)return null
 const parse=p=>JSON.parse(new TextDecoder().decode(decodePart(p)))
 let header,claims,signature
 try{header=parse(parts[0]);claims=parse(parts[1]);signature=decodePart(parts[2])}catch{return null}
 const now=Date.now()/1000
 if(header?.alg!=='RS256'||typeof header.kid!=='string'||!header.kid||
    claims?.aud!==googleClient||(claims.azp!==undefined&&claims.azp!==googleClient)||
    !['accounts.google.com','https://accounts.google.com'].includes(claims.iss)||
    typeof claims.sub!=='string'||!claims.sub.trim()||claims.sub.length>255||
    !Number.isInteger(claims.exp)||claims.exp<=now||
    !Number.isInteger(claims.iat)||claims.iat>now+60||
    (claims.nbf!==undefined&&(!Number.isInteger(claims.nbf)||claims.nbf>now)))return null
 const jwk=(await googleKeys()).find(k=>k.kid===header.kid&&k.use==='sig'&&k.alg==='RS256'&&k.kty==='RSA')
 if(!jwk)return null
 const key=await crypto.subtle.importKey('jwk',jwk,rsa,false,['verify'])
 if(!await crypto.subtle.verify(rsa,key,signature,new TextEncoder().encode(parts[0]+'.'+parts[1])))return null
 return {issuer:'https://accounts.google.com',subject:claims.sub}
}
const sessionLifetime=30*86400
const hex=buf=>Array.from(new Uint8Array(buf),x=>x.toString(16).padStart(2,'0')).join('')
const fingerprint=async token=>hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token)))
async function sessionDigest(req){
 const token=req.headers.get('cookie')?.match(/(?:^|;\s*)__Host-yz=([a-f0-9]{64})(?:;|$)/)?.[1]
 return token?fingerprint(token):null
}
function profileReply(player,token){
 const headers={'Cache-Control':'private, no-store'}
 if(token!==undefined)headers['Set-Cookie']='__Host-yz='+token+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+(token?sessionLifetime:0)
 const {id,...profile}=player||{}
 return Response.json({player:player?profile:null},{headers})
}
async function restorePlayer(req,db){
 const hash=await sessionDigest(req)
 if(!hash)return null
 return db.prepare(playerQuery+' JOIN player_sessions t ON t.account_id=a.id WHERE t.digest=? AND t.expires_ms>?').bind(hash,Date.now()).first()
}
async function playerApi(req,db){
 if(req.method==='GET'){
  try{return profileReply(await restorePlayer(req,db))}catch{return reply({},503)}
 }
 if(req.method!=='POST'||req.headers.get('origin')!==new URL(req.url).origin||
    req.headers.get('content-type')!=='application/json')return reply({},403)
 try{
  const text=await req.text()
  if(text.length>7000)return reply({},413)
  const {credential,name,action}=JSON.parse(text)
  const old=await sessionDigest(req)
  if(action==='logout'){
   if(old)await db.prepare('DELETE FROM player_sessions WHERE digest=?').bind(old).run()
   return profileReply(null,'')
  }
  const verified=await googleIdentity(credential)
  if(!verified)return reply({error:'Google girişi doğrulanamadı. Tekrar giriş yap.'},401)
  const player=name===undefined?await findPlayer(db,verified):await registerPlayer(db,verified,name)
  if(!player)return reply({player:null})
  const token=hex(crypto.getRandomValues(new Uint8Array(32)))
  await db.batch([
   db.prepare('DELETE FROM player_sessions WHERE expires_ms<=? OR digest=?').bind(Date.now(),old),
   db.prepare('INSERT INTO player_sessions VALUES (?,?,?)').bind(await fingerprint(token),player.id,Date.now()+sessionLifetime*1000)
  ])
  return profileReply(player,token)
 }catch(e){
  if(e.message==='Username taken')return reply({error:'Bu kullanıcı adı alınmış.'},409)
  if(e.message==='Invalid username')return reply({error:'1–14 harf, rakam, alt çizgi veya kısa çizgi kullan.'},400)
  return reply({error:'Profil servisine şu an ulaşılamıyor.'},503)
 }
}
