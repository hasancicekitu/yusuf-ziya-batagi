import {findPlayer,registerPlayer} from '../accounts.mjs'
import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const db=new DatabaseSync(':memory:')
db.exec('PRAGMA foreign_keys=ON')
db.exec(fs.readFileSync('drizzle/0000_rooms.sql','utf8'))
db.exec("INSERT INTO rooms VALUES ('TESTROOM',1,'{}',1)")
db.exec(fs.readFileSync('drizzle/0001_players.sql','utf8'))
assert.equal(db.prepare('SELECT rev FROM rooms').get().rev,1)
for(const id of ['p1','p2']){
 db.prepare('INSERT INTO accounts VALUES (?,1)').run(id)
 db.prepare("INSERT INTO account_identities VALUES ('test',?,?)").run(id,id)
 db.prepare("INSERT INTO player_profiles VALUES (?, 'Ece', NULL, 1)").run(id)
 for(const table of ['player_stats','player_ratings']){
  db.prepare('INSERT INTO '+table+'(account_id) VALUES (?)').run(id)
 }
}
assert.throws(()=>db.exec("INSERT INTO account_identities VALUES ('test','p1','p2')"),/UNIQUE/)
assert.throws(()=>db.exec("INSERT INTO player_stats(account_id) VALUES ('missing')"),/FOREIGN KEY/)
assert.throws(()=>db.exec("UPDATE player_stats SET cuts_won=1"),/CHECK/)
assert.throws(()=>db.exec("UPDATE player_profiles SET display_name=''"),/CHECK/)
db.exec('DELETE FROM rooms')
const rows=db.prepare('SELECT * FROM player_profiles JOIN player_stats USING(account_id) JOIN player_ratings USING(account_id)').all()
assert.equal(rows.length,2)
for(const p of rows){
 assert.equal(p.elo,1000)
 assert.equal(p.peak_elo,1000)
 assert.equal(p.wins+p.losses+p.draws+p.rated_matches,0)
}
db.exec("DELETE FROM accounts WHERE id='p1'")
for(const table of ['account_identities','player_profiles','player_stats','player_ratings']){
 assert.deepEqual(db.prepare('SELECT account_id FROM '+table).all().map(x=>x.account_id),['p2'])
}
db.exec(fs.readFileSync('drizzle/0002_handles.sql','utf8'))
const DB={
 prepare(sql){return {bind(...args){const stmt=db.prepare(sql);return {first:()=>stmt.get(...args),run:()=>stmt.run(...args)}}}},
 batch(commands){
  db.exec('BEGIN')
  try{commands.forEach(c=>c.run());db.exec('COMMIT')}
  catch(e){db.exec('ROLLBACK');throw e}
 }
}
const google={issuer:'https://accounts.google.com',subject:'test-user'}
const apple={issuer:'https://appleid.apple.com',subject:'test-user'}
assert.equal(await findPlayer(DB,google),undefined)
const p=await registerPlayer(DB,google,'ÇİÇEK')
assert.equal(p.elo,1000)
assert.deepEqual(await registerPlayer(DB,google,'second'),p)
await assert.rejects(registerPlayer(DB,apple,'çiçek'),/Username taken/)
assert.equal(await findPlayer(DB,apple),undefined)
assert.equal(db.prepare('SELECT COUNT(*) AS n FROM accounts').get().n,2)
await assert.rejects(registerPlayer(DB,{issuer:'guest',subject:'test-user'},'test'),/Invalid identity/)
await assert.rejects(registerPlayer(DB,apple,'<script>'),/Invalid username/)
const other=await registerPlayer(DB,apple,'Ece')
assert.notEqual(p.id,other.id)
db.prepare('DELETE FROM accounts WHERE id=?').run(p.id)
assert.equal(db.prepare('SELECT COUNT(*) AS n FROM player_handles').get().n,1)
db.close()
console.log('Player schema and verified identity mapping OK')
