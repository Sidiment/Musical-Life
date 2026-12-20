'use strict';
// node analysis/band-pacing.cjs [--csv]
// Run the same charts and transactions as the tour. No DOM, audio or wall clock.
const {join}=require('node:path');
const {mkdirSync,writeFileSync}=require('node:fs');
require('../src/band-chart.js');
require('../src/band-run.js');
const {venues,roles}=BandRun;
const format=t=>Number.isFinite(t)?Math.floor(Math.round(t)/60)+'分'+String(Math.round(t)%60).padStart(2,'0')+'秒':'';
const positions={starLine:2,starTurn:3,starHalf:4,star:6};
function tour(seed,reverse=false,accuracy=.83,last=venues.length-1){
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  let state,clock=0;
  const rows=[];
  for(let at=0;at<=last;at++){
    const row={at,entry:clock,events:{}};
    let nextInput=0,gestureStart=0,points=0;
    function emit(kind,data){
      if(['join','master','upgrade'].includes(kind))
        row.events[roles[data.voice]+data.name]=clock+run.now;
      if(kind==='return')row.events['阿澈归队']=clock+run.now;
      if(kind==='leave')row.events['阿澈离队']=clock+run.now;
      if(kind==='trace'){
        points=0;gestureStart=run.now;nextInput=run.now+.5;
      }
    }
    const run=new BandRun({at,previous:state,emit});
    row.cost=run.initialCost;row.joinGoal=run.joinGoal;
    let purchaseAt=0,transition;
    // An ordinary hit is 65–105 ms late. Chords are tried per key,
    // slides must reach their destination and holds remain pressed.
    for(let tick=0;tick<=45000;tick++){
      const t=tick*.04;
      run.tick(t);
      if(at===11){
        // Unscored final piano, 48 bpm, breathe after each seven-note line.
        const i=run.lastPiano;
        if(t>=run.start+1.25*(i+Math.floor(i/7)))run.tap(0,t);
        if(run.finish!=null)break;
        continue;
      }
      if(run.accepted){state=run.snapshot();break}
      if(run.drawing){
        if(t>=nextInput){
          const count=positions[run.drawing];
          if(!count)throw Error('Unknown gesture '+run.drawing);
          run.starNode(points++);
          nextInput=gestureStart+.5+points*.54;
          if(points===count)run.traced();
        }
      }else if(run.plan?.improv&&!run.plan.over){
        // 5 attempts per second. The game itself caps each two-beat group.
        if(t>=nextInput){run.tap(0,t);nextInput=t+.2}
      }else if(run.hasKeys){
        for(const n of run.plan?.notes||[]){
          if(n.owner!=='hand'||n.judged||n.tried||t<n.time+.065)continue;
          n.tried=true;
          if(random()>=accuracy)continue;
          if(run.tap(n.lane,t)&&n.kind==='swipe')run.slide(n.lane,n.to,t);
        }
      }
      if(run.ready){
        transition=run.advance();
        if(transition){state=transition.previous;break}
      }else if(!run.empty&&t>=purchaseAt){
        // In the alternative order, save for the costliest next step.
        // Always welcome an available musician immediately in either route.
        const choices=run.choices;
        const item=choices.find(c=>c.join&&c.enabled)||
          choices.filter(c=>!c.join&&!c.gated).sort((a,b)=>reverse?b.cost-a.cost:a.cost-b.cost)[0];
        if(item?.enabled&&run.buy(item.voice))purchaseAt=t+.35;
      }
    }
    if(at<9?!transition:at<11?!run.accepted:run.finish==null)throw Error('Station stalled: '+run.venue.name);
    row.elapsed=run.now;row.exit=clock+=run.now;row.earned=run.earned;
    rows.push(row);
  }
  return rows;
}
function trials(reverse=false,count=30,accuracy=.83,last=venues.length-1){
  const results=Array.from({length:count},(_,i)=>tour((i+1)*1442,reverse,accuracy,last));
  return results[0].map((row,i)=>{
    const average=f=>results.reduce((total,t)=>total+f(t[i]),0)/count;
    const events={};
    for(const key in row.events)events[key]=average(r=>r.events[key]);
    return {...row,events,entry:average(r=>r.entry),exit:average(r=>r.exit),elapsed:average(r=>r.elapsed),earned:average(r=>r.earned)};
  });
}
function report(){
  const normal=trials(),other=trials(true);
  const rows=[['幕','地点','参考时长','低价优先用时','高价优先用时','低价优先累计时间','本站招募线','低价优先入队时间','低价优先关键事件','本站清单总价','每项价格（掌声）']];
  for(const r of normal){
    const v=venues[r.at];
    const items=BandRun.cards(r.at).flat().filter(c=>!c.join).map(c=>roles[c.voice]+'·'+c.name+' '+c.cost);
    const events=key=>Object.entries(r.events).filter(([name])=>key.test(name)).map(([name,t])=>name+' '+format(t)).join(' / ');
    rows.push([v.act+1,v.name,format(v.target),format(r.elapsed),format(other[r.at].elapsed),format(r.exit),
      Number.isFinite(r.joinGoal)?r.joinGoal:'',events(/加入/),events(/满级|离队|归队/),r.cost||'',items.join(' / ')]);
  }
  rows.push(['','全程至最后一音',format(venues.reduce((s,v)=>s+v.target,0)),format(normal.at(-1).exit),format(other.at(-1).exit),
    '','', '每种顺序各模拟 30 次','从开场累计，按 83% 命中机会估算，不含停留时间','','普通命中，无精准加成。招募和拆信按可用时立即操作。']);
  for(const row of rows)console.log(row.slice(1,-1).join('  '));
  if(process.argv.includes('--csv')){
    const dir=join(__dirname,'..','output');
    mkdirSync(dir,{recursive:true});
    const data=rows.map(row=>row.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n');
    writeFileSync(join(dir,'星奏旅人-六幕试玩数值.csv'),'\uFEFF'+data+'\r\n');
  }
}
if(require.main===module)report();
module.exports={tour,trials};
