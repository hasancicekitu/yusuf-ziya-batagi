const fs=require('fs')
const code=['motion','game'].map(file=>fs.readFileSync(__dirname+'/../web/'+file+'.js','utf8')).join('\n')
new Function('app','window','assert','setTimeout',code+';('+test.toString()+')()')({}, {}, require('node:assert/strict'),()=>{})
function test(){
 let starts=0
 window.AudioContext=class{
  sampleRate=48000
  state='running'
  createBuffer(n,size){let planes=Array.from({length:n},()=>new Float32Array(size));return {getChannelData:i=>planes[i]}}
  createBufferSource(){return {start(){starts++},connect(){},disconnect(){},playbackRate:{}}}
 }
 setCardSounds(false);start(7);assert.equal(starts,0);setCardSounds(true);prepareThrows()
 for(let b of flicks){
 let samples=b.getChannelData(0)
 assert.equal(samples.length,6000)
 assert(samples.some(x=>Math.abs(x)>.02))
 assert(samples.every(x=>Math.abs(x)<1))
 }
 T=0;B=5;P=last=0;mode='play';H=[[1],[2],[3],[4]]
 put(2);assert.equal(starts,0)
 put(1);put(4);put(3);assert.equal(starts,3)
 setCardSounds(false);put(2);assert.equal(starts,3)
}
