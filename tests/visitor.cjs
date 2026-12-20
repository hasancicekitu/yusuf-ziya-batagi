const code=require('fs').readFileSync(__dirname+'/../web/visitor.js','utf8')
new Function('eq',code+';('+verify.toString()+')()')(require('assert').deepStrictEqual)
function verify(){
 for(let k=0;k<6;k++)eq(countMessage(k*3000),k===5)
 for(let k=0;k<10;k++)eq(countMessage(20000+k*3500),false)
 quiet=true
 let runs=0
 runWhenReady(()=>runs++)
 eq(runs,0)
 deferredTurn();eq(runs,1)
 for(let rate of [44100,48000]){
 let samplesBuffer=new Float32Array(Math.ceil(rate*1.62));let samples=doorTrack({sampleRate:rate,createBuffer:(n,len)=>({getChannelData:()=>samplesBuffer})}).getChannelData()
 eq(samples.every(v=>Number.isFinite(v)&&Math.abs(v)<1),true)
 eq(samples.some(v=>Math.abs(v)>.1),true)
 }
}
const assert=require('node:assert/strict')
const data=new Map()
const storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}
const load=()=>new Function('localStorage',code+';return nextVisitorLine')(storage)
let next=load()
const lines=['Beyler Kaygusuz geldi sessiz olun!','Yoklama almaya geldiler','Beyler belletmen geldi']
for(let i=0;i<7;i++){
 if(i===2||i===4)next=load()
 assert.equal(next(),lines[i%3])
}
