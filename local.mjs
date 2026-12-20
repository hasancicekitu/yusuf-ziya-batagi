import http from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import fs from 'node:fs'
import worker from './dist/server/index.js'
const db=new DatabaseSync(':memory:')
for(const file of fs.readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())db.exec(fs.readFileSync('drizzle/'+file,'utf8'))
const DB={prepare(sql){return {bind(...args){const q=db.prepare(sql);return {first:()=>q.get(...args),run:()=>({meta:q.run(...args)})}}}},batch:qs=>qs.map(q=>q.run())}
const port=Number(process.env.PORT||process.argv[process.argv.indexOf('--port')+1])||4173
http.createServer(async(req,res)=>{
 try{
 let body=''
 for await(const b of req)body+=b
 const response=await worker.fetch(new Request('http://localhost'+req.url,{method:req.method,headers:req.headers,body:body||undefined}),{DB})
 res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()))
 }catch{res.writeHead(500);res.end()}
}).listen(port,'127.0.0.1')
