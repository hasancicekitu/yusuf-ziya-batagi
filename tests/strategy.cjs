const game=require('fs').readFileSync(__dirname+'/../web/game.js','utf8')
new Function('app','eq',game+';('+tests.toString()+')()')({},require('assert').deepStrictEqual)
function tests(){
 for(let trial=0;trial<10000;trial++){
  const hands=dealHands()
  eq(hands.every(h=>h.length===13 && h.some(c=>c%13>=9)),true)
  eq(new Set(hands.flat()).size,52)
 }
 for(let d=0;d<3;d++){
 start(7,d);eq(N,['Sen',['Ozan','Tuna','Talha'][d],'Utku',['Efe Diker','Mehmet Kulaç','Efdal Karaca'][d]]);eq(N.map((_,i)=>level(i)),[1,d,1,d])
 }
 score=[100,0];round=7;eq(pressure(3)>.9,true);eq(pressure(2)<-.9,true)
 T=1;P=3;historyPlays=[{p:1,c:5},{p:0,c:11},{p:3,c:10},{p:2,c:3}]
 let info=readPlays(3);eq(info.cap[2][0],10);eq(info.leads[0],1)
 last=2;eq(likelihood([[],[12],[],[]],info)>likelihood([[],[25],[],[]],info),true)
 // Lead a low spade to give the bidder a seventh trick, or cash the club ace.
 score=[0,0];round=1;W=[2,1,6,2];B=5;D=['','','',''];broken=true;quad=0;table=[]
 historyPlays=Array(44).fill(null)
 let hands=[[4,27],[5,28],[9,1],[3,38]]
 // Cashing the ace lets the bidder discard the dangerous spade.
 // Verify the overtrick outcome is rewarded independently of any name.
 eq(rollout(hands,3,3)>rollout(hands,3,38),true)
 const savedBid=bid
 const submitted=[],confirmButton={},dialog={querySelector:q=>q==='.gold'?confirmButton:{},showModal(){this.open=true},close(){this.open=false}}
 global.document={getElementById:id=>id==='confirm-bid'?dialog:null}
 mode='bid';B=0;P=0;D=['','','',''];bid=n=>submitted.push(n)
 chooseBid(6);eq(dialog.open,true);eq(submitted,[]);dialog.close();eq(submitted,[])
 chooseBid(7);confirmButton.onclick();eq(submitted,[7])
 bid=savedBid
 B=10;out=[false,false,false,false]
 eq(bidControls().includes('EL ÇİZ'),true)
 eq(bidControls().includes('chooseBid(10)'),false)
 chooseBid(11);eq(D[0],'');eq(mode,'bid');confirmButton.onclick()
 eq([D[0],B,P,mode],['Çiz',11,0,'trump'])
 delete global.document
 for(const n of [10,11,12,13]){
  W=[n,13-n,0,0];round=1;total=7;finish()
  eq(app.innerHTML.includes('Maçı kazandınız'),n>=11)
 }
 console.log('strategy ok')
}
