// Internal only. The caller must verify the provider token before calling.
// Never pass browser-supplied claims, guest names or seat keys as identities.
function identity({issuer,subject}){
 if(!['https://accounts.google.com','https://appleid.apple.com'].includes(issuer)||
    typeof subject!=='string'||!subject.trim()||subject.length>255)throw Error('Invalid identity')
 return [issuer,subject]
}
export async function findPlayer(db,verified){
 return db.prepare(playerQuery+` JOIN account_identities i ON i.account_id=a.id WHERE i.issuer=? AND i.subject=?`).bind(...identity(verified)).first()
}
const playerQuery=`SELECT a.id, p.display_name, p.avatar_key, r.elo, r.peak_elo,
  r.rated_matches, s.wins, s.losses, s.draws, s.win_streak, s.best_win_streak,
  s.bids, s.bids_won, s.cuts, s.cuts_won, s.nil_calls, s.nil_won
  FROM accounts a
  JOIN player_profiles p ON p.account_id=a.id
  JOIN player_ratings r ON r.account_id=a.id
  JOIN player_stats s ON s.account_id=a.id`
export async function registerPlayer(db,verified,chosenName){
 const existing=await findPlayer(db,verified)
 if(existing)return existing
 const name=typeof chosenName==='string'?chosenName.trim().normalize('NFC'):''
 if(!/^[a-zA-Z0-9çÇğĞıİöÖşŞüÜ_-]{1,14}$/u.test(name))throw Error('Invalid username')
 const normalized=name.replace(/[ıİ]/g,'i').toLowerCase()
 const id=crypto.randomUUID(), now=Date.now()
 const q=(sql,...args)=>db.prepare(sql).bind(...args)
 try{
  await db.batch([
   q('INSERT INTO accounts(id,created_at_ms) VALUES (?,?)',id,now),
   q('INSERT INTO account_identities(issuer,subject,account_id) VALUES (?,?,?)',...identity(verified),id),
   q('INSERT INTO player_handles(normalized_name,account_id) VALUES (?,?)',normalized,id),
   q('INSERT INTO player_profiles(account_id,display_name,updated_at_ms) VALUES (?,?,?)',id,name,now),
   q('INSERT INTO player_stats(account_id) VALUES (?)',id),
   q('INSERT INTO player_ratings(account_id) VALUES (?)',id)
  ])
 }catch(error){
  const concurrent=await findPlayer(db,verified)
  if(concurrent)return concurrent
  if(await q('SELECT 1 FROM player_handles WHERE normalized_name=?',normalized).first())throw Error('Username taken')
  throw error
 }
 return findPlayer(db,verified)
}
