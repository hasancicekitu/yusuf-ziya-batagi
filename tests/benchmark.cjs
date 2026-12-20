// Run with node tests/benchmark.cjs. Opposing pairs swap seats on identical deals.
const game=require('fs').readFileSync(__dirname+'/../web/game.js','utf8')
new Function("app",game+";("+benchmark.toString()+")()")({})
function benchmark(){
let seed=12345;function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
let stats=[0,1].map(()=>({pts:0,bust:0,contract:0,made:0,steal:0,wins:0})),peak=0
function old(i){return Array.from(S,(_,t)=>H[i].reduce((a,c)=>a+(s(c)==t?.72:0)+(r(c)==12?1:r(c)==11?.55:r(c)==10?.2:0),0))}
for(let j=0;j<180;j++){
let deck=Array.from({length:52},(_,i)=>i)
for(let i=51;i;i--){let k=Math.floor(rand()*(i+1));[deck[i],deck[k]]=[deck[k],deck[i]]}
for(let side=0;side<2;side++){
let smart=i=>+(i%2==side)
H=N.map((_,i)=>deck.slice(i*13,i*13+13).sort((a,b)=>a-b));W=N.map(()=>0);D=N.map(()=>'');out=N.map(()=>false);P=j%4;B=0;last=-1;table=[];quad=0;broken=false;historyPlays=[]
while(!out.every((v,i)=>v||i===last)){
if(!out[P]){
let n=smart(P)?offer(P):Math.max(...old(P))>=Math.max(5,B+1)+1.3?Math.max(5,B+1):0
if(n){B=n;last=P}else out[P]=true}
P=nextSeat(P)
}
if(last<0){last=j%4;B=4}
P=last;let a=smart(P)?strength(P):old(P);T=a.indexOf(Math.max(...a))
for(let i=0;i<4;i++)D[i]=smart(i)?declaration(i):i!=last&&H[i].every(c=>s(c)!=T&&r(c)<11)?'Almaz':''
if(four()){quad=4;broken=true}
for(let k=0;k<52;k++){
let opts=legal().sort((a,b)=>r(a)-r(b)),low=D[P]=='Almaz'||P==last&&W[P]>=B
let t=performance.now(),c=smart(P)?chooseBot(24,rand):low?opts[0]:opts.at(-1)
peak=Math.max(peak,performance.now()-t)
if(!opts.includes(c))throw Error('invalid')
if(table.length===3&&winner().p===(P+2)%4&&winner().p===last&&W[last]<B&&winner([...table,{p:P,c}]).p===P&&opts.some(x=>winner([...table,{p:P,c:x}]).p!==P))stats[smart(P)].steal++
historyPlays.push({p:P,c});H[P].splice(H[P].indexOf(c),1);table.push({p:P,c});if(s(c)==T)broken=true
P=nextSeat(P);if(table.length==4){P=winner().p;W[P]++;table=[];if(quad)quad--}
}
let points=tally().add
for(let i=0;i<4;i++){
let st=stats[smart(i)],w=W[i]
if(i<2){st.pts+=points[i];if(points[i]>points[1-i])st.wins++}
if(i==last){st.contract++;if(w===B||w===B+1)st.made++;else st.bust++}
else if(D[i]?w>0:w===0||w>=B)st.bust++
}
}}
console.log(stats,peak)
}
