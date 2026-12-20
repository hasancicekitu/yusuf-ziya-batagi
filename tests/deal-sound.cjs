const fs=require('fs')
const source=fs.readFileSync(__dirname+'/../web/motion.js','utf8')
new Function('assert',source+';('+test.toString()+')()')(require('node:assert/strict'))
function test(){
 let starts=0,stops=0
 class AudioContext{
  state='running'
  sampleRate=48000
  createBuffer(n,size){const tracks=Array.from({length:n},()=>new Float32Array(size));return {getChannelData:i=>tracks[i]}}
  createBufferSource(){return {start(){starts++},stop(){stops++},connect(){},disconnect(){}}}
 }
 const ctx=new AudioContext()
 for(const hz of [44100,48000,96000]){
 ctx.sampleRate=hz
 for(const animated of [true,false]){
 const buf=paperTrack(ctx,3,animated)
 for(let ch of [0,1]){
 const samples=buf.getChannelData(ch)
 assert(samples.every(v=>Number.isFinite(v)&&Math.abs(v)<1))
 for(let i=0;i<(animated?52:4);i++){
 const offset=Math.round(hz*(animated?dealDelay(i):48*i)/1000)
 assert(samples.slice(offset,offset+hz*.04).some(v=>Math.abs(v)>.05))
 }
 }
 }}
 global.window={AudioContext}
 playDealSound(0,true);assert.equal(starts,1)
 stopDealSound();assert.equal(stops,1)
 setCardSounds(false);playDealSound(0,true);assert.equal(starts,1)
 setCardSounds(true);playDealSound(1,false);assert.equal(starts,2)
 setCardSounds(false);assert.equal(stops,2)
 console.log('deal sound OK')
}
