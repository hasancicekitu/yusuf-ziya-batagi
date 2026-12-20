// Original 16-bar instrumental. Render once, wrapping tails into the loop.
function menuWav(){
 const rate=22050, length=rate*40, mix=new Float32Array(length)
 const cache=new Map(), tau=2*Math.PI, sin=Math.sin
 // Plucked string modes, with faster damping on the upper partials.
 function guitar(sample,f,lead){
  const position=lead?.19:.27
  function mode(hz,amp,decay){
   const r=Math.exp(-decay/rate), w=tau*hz/rate
   const a=2*r*Math.cos(w), b=r*r
   let prev=0, cur=amp*sin(w)
   for(let i=0;i<sample.length;i++){
    sample[i]+=cur
    const next=a*cur-b*prev
    prev=cur;cur=next
   }
  }
  for(let h=1;h<=16&&h*f<8500;h++){
   const hz=f*h*Math.sqrt(1+.000024*(h*h-1))
   const weight=sin(Math.PI*h*position)/(sin(Math.PI*position)*h**1.16)
   mode(hz,weight*.88,(lead?3.2:5.8)+.46*h+.21*h*h)
  }
  // Short soundboard resonances and the pick brushing the string.
  mode(105,.14,30);mode(202,.22,26);mode(396,.12,42)
  let last=0
  for(let i=0;i<sample.length;i++){
   const noise=Math.random()*2-1
   sample[i]=(sample[i]+.22*(noise-last)*Math.exp(-i/105))*Math.min(1,i/15,(sample.length-i)/550)
   last=noise
  }
 }
 function hit(step,kind,note,level){
  const key=kind+note
  if(!cache.has(key)){
   const f=440*2**((note-69)/12)
   const sample=new Float32Array(Math.floor(rate*({bass:.56,pick:1.25,chord:.74,dum:.35,tak:.16,hat:.09}[kind])))
   let prev=0
   if(kind==='pick'||kind==='chord')guitar(sample,f,kind==='pick')
   else for(let i=0;i<sample.length;i++){
    const t=i/rate, a=tau*f*t, noise=Math.random()*2-1
    let v
    switch(kind){
     case 'bass':v=(sin(a)+.34*sin(2*a))*Math.exp(-3*t);break
     case 'dum':v=sin(tau*69*t-7*Math.exp(-53*t))*Math.exp(-13*t);break
     case 'tak':v=(sin(tau*371*t)+.52*sin(tau*526*t)+noise*.52)*Math.exp(-32*t);break
     case 'hat':v=(noise-prev)*Math.exp(-46*t);prev=noise
    }
    sample[i]=v*Math.min(1,i/45,(sample.length-i)/490)
   }
   cache.set(key,sample)
  }
  const start=Math.round(step*length/256), sample=cache.get(key)
  for(let i=0;i<sample.length;i++)mix[(start+i)%length]+=level*sample[i]
 }
 const chords=[[38,57,62,65],[34,58,62,65],[43,55,58,62],[33,57,61,64],[41,57,60,65],[36,55,60,64]]
 const phrases=[
  [0,69,3,74,6,77,7,76,9,74,14,69],
  [1,70,4,74,7,72,10,70,12,69],
  [0,67,3,70,6,74,10,77,13,76,14,74],
  [0,73,5,69,9,64,12,67,14,69],
  [0,77,2,79,3,81,7,77,10,72],
  [2,76,5,74,8,72,11,67,14,70],
  [0,74,3,70,5,69,8,67,12,70,14,74],
  [0,76,4,73,7,69,11,73,12,74,14,76]
 ]
 ;[0,1,2,3,4,5,2,3,0,1,2,3,4,5,2,3].forEach((c,b)=>{
  const pos=b*16,[root,...triad]=chords[c]
  for(const s of [0,6,10])hit(pos+s,'bass',s===6?root+7:root,.24)
  for(const s of [2,7,11,14])triad.forEach((n,i)=>hit(pos+s+i*.075,'chord',n,.055))
  for(const s of [0,6,10])hit(pos+s,'dum',0,s?.18:.29)
  for(const s of [4,12, ...(b%4===3?[14,15]:[9])])hit(pos+s,'tak',0,s%4?.055:.13)
  for(let s=0;s<16;s+=2)hit(pos+s+.04,'hat',0,s%4?.062:.029)
  const line=b===15?[0,76,3,73,6,69,10,73,12,74]:phrases[b%8]
  if(b===8||b===9) return
  for(let j=0;j<line.length;j+=2){
   const time=pos+line[j], note=line[j+1]
   hit(time,'pick',note,j?.16:.19)
   hit(time+3,'pick',note,.032)
   if(b>=12&&j===2)hit(time+.65,'pick',note,.08)
  }
 })
 const wav=new ArrayBuffer(44+length*2), d=new DataView(wav)
 function tag(i,s){for(const ch of s)d.setUint8(i++,ch.charCodeAt(0))}
 tag(0,'RIFF');tag(8,'WAVEfmt ');tag(36,'data')
 for(const [i,n] of [[4,36+length*2],[16,16],[24,rate],[28,rate*2],[40,length*2]])d.setUint32(i,n,true)
 for(const [i,n] of [[20,1],[22,1],[32,2],[34,16]])d.setUint16(i,n,true)
 for(let i=0;i<length;i++)d.setInt16(44+2*i,30000*Math.tanh(mix[i]*1.3),true)
 return wav
}
let menuEnabled=true
try{menuEnabled=localStorage.getItem('yz-menu')!=='off'}catch{}
function musicButton(){
 return '<button type="button" aria-pressed="'+menuEnabled+'" onclick="toggleMusic(this)">Menü müziği · '+(menuEnabled?'Açık':'Kapalı')+'</button>'
}
function toggleMusic(button){
 menuEnabled=!menuEnabled
 try{localStorage.setItem('yz-menu',menuEnabled?'on':'off')}catch{}
 button.outerHTML=musicButton()
 syncMenuMusic(true)
}
