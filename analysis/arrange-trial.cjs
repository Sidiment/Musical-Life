// At build time search playable subsets of the existing campus melodies.
// Once chosen, a part is fixed for everyone. No skill adjusts to the player's accuracy.
'use strict';
require('../src/campus-chart.js');
require('../src/campus-budget.js');
const {phrase,blocks,lengths,sectionMode}=CampusChart;
const normal=[7,8,9,11];
const easy=['1-1~','11-~','-11~','1-1~'];
const profiles=[
  [7,7.5,10.5,3.5, 7,7.5,10.5,3.5, 8,8,10,3.5, 7,7,10,3.5, 8.5,8,10.5,3.5],
  [5,8,12,4, 8,8.5,12,4, 8.5,8,12,4, 8,9,12,4],
  [9,9,13.5,4.5, 9,10,13.5,4.5, 9.5,9,13.5,4.5, 10,10,13.5,4.5],
  [10.5,10,11,9, 16,16.5,0,8, 11,10.5,11.5,10, 16,16.5,0,5]
];
const suggested=[0,1,2,7];
const beat=60/84;
function compile(){
 const parts=[],seen=new Set();
 for(let e=0;e<4;e++){
  const sheet=[];
  for(let j=0;j<lengths[e];j++){
   const mode=sectionMode(e,j),target=profiles[e][j];
   if(mode==='rest'){sheet.push('----');continue}
   const source=phrase(e,j,0,false,mode);
   const options=source.cells.map((c,b)=>{
    if(c.id==='-'||c.id==='~')return [c.id];
    const ids=[c.id,...blocks[c.id].down];
    // On a quiet line leave the second half of the phrase to the band.
    if(target<=5&&!(e===1&&j===0))return [...new Set(['1',...(b>0?['-']:[]),...(ids.includes('2')?['2']:[])])];
    if(c.id==='&')return ['&'];
    if(e===1&&j===0&&b>0&&b<3)return [...ids.filter(k=>k!=='8')];
    // Thin individual runs into the familiar on/off-beat figures.
    if(['4','8'].includes(c.id))ids.push('a','b','.');
    if(['3','6','x'].includes(c.id))ids.push('t');
    return ids.filter(k=>k!=='-'&&k!=='x'&&(k!=='8'||mode==='peak'));
   });
   const evalPart=(codes,k)=>{
     const music=phrase(e,j,k%4,k>=4,mode,j,codes);
     const {score,pattern}=CampusBudget.evaluate({edition:e,index:j,mode,music},beat,new Set());
     return {score,pattern,taps:music.taps,music};
   };
   const bestRank=suggested[e];
   let best,lowest=Infinity;
   for(const a of options[0])for(const b of options[1])for(const c of options[2])for(const d of options[3]){
     const codes=a+b+c+d;
     const hit=evalPart(codes,bestRank),rush=target>normal[e]*1.25,breath=target<=normal[e]*.5;
     const known=seen.has(hit.pattern);
     const value=hit.score-(known?1:0);
     if(rush&&hit.score>normal[e]*1.5)continue;
     if(breath&&hit.score>normal[e]*.5)continue;
     const raw=bestRank?evalPart(codes,0):hit;
     // The incoming difficulty jump is playable even with the previous upgrades.
     const expect=breath?target:e===0?target:[0,12,15,20][e]+(rush?3:0);
     let loss=Math.abs(value-target)*6+Math.abs(raw.score-expect)*.82;
     if(bestRank&&!breath){
       const prior=evalPart(codes,e===1?0:e===2?1:3);
       const raise=e===3?2:3;
       loss+=Math.abs(prior.score-hit.score-raise)*.82;
       if(prior.score<=hit.score)loss+=4;
       if(e===3&&!hit.music.links)loss+=1.6;
       if(e===1&&j===0)loss+=Math.abs(raw.score-11)*1.5+Math.abs(hit.score-5)*2;
       if(!hit.music.assists)loss+=3;
     }
     if(known&&!breath)loss+=1.9;
     if(breath&&codes!==easy[j/4|0])loss+=.2;
     if(breath&&codes[3]!=='~')loss+=3;
     // Keep the bell syncopation and the minor waltz's triplet answers.
     if(e===1&&/[bs.a&]/.test(hit.pattern))loss-=1.45;
     if(j%4===1&&/[ab.t&]/.test(hit.pattern))loss-=3.5;
     if(e===2&&/[3t6]/.test(hit.pattern))loss-=1.3;
     if(rush&&/(4|6|3)/.test(hit.pattern))loss-=.8;
     if(j%4===0&&hit.pattern[0]==='1')loss+=.3;
     if(loss<lowest){best={codes,hit,raw};lowest=loss}
   }
   if(!best)throw Error('No compatible rhythm at '+[e,j]);
   seen.add(best.hit.pattern);sheet.push(best.codes);
  }
  parts.push(sheet);
 }
 return {parts,normal,profiles,prices:[560,24000,440000],goal:145000};
}
module.exports=compile;
if(require.main===module)console.log(compile());
