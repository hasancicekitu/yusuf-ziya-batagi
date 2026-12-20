import fs from 'node:fs'
const assets={}
for(const file of fs.readdirSync('web'))assets['/'+file]=fs.readFileSync('web/'+file,'utf8')
const src=assets['/game.js']
function extract(start,end){
 let a=src.indexOf(start),b=src.indexOf(end,a+1)
 if(a<0||b<0)throw Error(start)
 return src.slice(a,b)
}
const shared=extract('function winner(','function turnTimer(')+extract('function tally(','function finish(')
const worker=fs.readFileSync('worker.js','utf8').replace('// SHARED RULES',shared).replace('// SHARED DEAL',extract('function dealHands()','function deal()'))
fs.mkdirSync('dist/server',{recursive:true})
fs.mkdirSync('dist/.openai',{recursive:true})
fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json')
fs.writeFileSync('dist/server/index.js','const files='+JSON.stringify(assets)+';\n'+worker)
