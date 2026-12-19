'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
for(const file of ['music','voyage-music','stellar-music','campus-music','voyage-score','voyage-playtest','stellar-score','campus-chart','campus-run','campus-budget']){
  require('../src/'+file+'.js');
}
const {evaluate}=CampusBudget;
function figure(codes,edition=0,index=0){
  return {edition,index,mode:'normal',music:CampusChart.arrange(codes)};
}

test('Each actual rhythm is new only once, irrespective of pitch or ringing notes',()=>{
  const seen=new Set();
  const line=figure('2&4~');
  const result=evaluate(line,.5,seen);
  assert.deepEqual(result,{raw:9.5,hero:0,partner:0,score:9.5,pattern:'2&41',
    parts:{base:8,fast:0,sync:.5,change:0,coord:0,hold:0,novel:1,combo:0}});
  assert.equal(evaluate(figure('2&41',2),.5,seen).score,8.5);
  assert.equal(evaluate(line,.5).score,9.5);
  assert.equal(evaluate(figure('343~'),.5,seen).parts.change,2);
  assert.equal(evaluate(figure('3-43'),.5,seen).parts.change,1);
  assert.deepEqual([...seen],['2&41','3431','3-43']);
});

test('Only successive taps on the same key under 250ms add speed points',()=>{
  const same=figure('4---');
  assert.equal(evaluate(same,.5).parts.fast,0);
  assert.equal(evaluate(same,.499).parts.fast,1.5);
  // On a fast march this motif runs left, right, left, right.
  const alternating=figure('4---',3,0);
  assert.deepEqual([0,1,2,3].map(i=>CampusChart.laneAt(3,0,0,4,i)),[0,1,0,1]);
  assert.equal(evaluate(alternating,.3).parts.fast,0);
  assert.equal(evaluate(alternating,.3).score,evaluate(alternating,.8).score);
});

test('Assistance comparisons share one history snapshot and keep counterfactuals out',()=>{
  const plan={edition:1,index:0,mode:'normal',music:CampusChart.phrase(1,0,2,true)};
  const seen=new Set(['4826']);
  const before=structuredClone(plan);
  const r=evaluate(plan,60/84,seen);
  assert.deepEqual([r.raw,r.partner,r.hero,r.score],[25.5,10.5,2,13]);
  assert.deepEqual([...seen],['4826','4413']);
  assert.deepEqual(plan,before);
  assert.equal(evaluate(plan,60/84,seen).score,12);
});

test('Temporary event sections and automatic replies cannot affect familiarity',()=>{
  const seen=new Set();
  for(const mode of ['intro','encore','outro','rest']){
    const r=evaluate({...figure('4&3s'),mode},.4,seen);
    assert.equal(r.score,0);
    assert.equal(r.parts.novel,0);
  }
  assert.equal(seen.size,0);
});

test('All 544 campus configurations reproduce the hands and disjoint reductions of the original score',()=>{
  let samples=0;
  for(const [edition,length] of CampusChart.lengths.entries()){
    for(let lv=0;lv<=3;lv++)for(const power of [false,true]){
      const run=new CampusRun();
      run.edition=edition;run.lv=lv;run.plans=[];run.nextEvent=Infinity;
      if(power)run.owned.add('double');
      const seen=new Set();
      for(let bar=0;bar<length;bar++){
        const cells=Array.from({length:4},(_,b)=>run.cell(bar*4+b));
        const hands=cells.flatMap(c=>c.hands);
        const p=run.plans[bar];
        const compare=level=>evaluate({...p,music:CampusChart.phrase(edition,p.index,level,false,p.style,p.offset)},run.interval,new Set(seen));
        const solo=compare(0),partner=compare(lv);
        const m=evaluate(p,run.interval,seen);
        assert.equal(m.raw,solo.score);
        assert.equal(m.partner,solo.score-partner.score);
        assert.equal(m.hero,partner.score-m.score);
        assert.equal(m.raw-m.score,m.partner+m.hero);
        assert.equal(m.score,Object.values(m.parts).reduce((a,b)=>a+b,0));
        assert.equal(m.parts.base,hands.length);
        const rapid=hands.filter((h,i)=>i&&h.lane===hands[i-1].lane&&h.time-hands[i-1].time<.25);
        assert.equal(m.parts.fast,rapid.length*.5);
        samples++;
      }
    }
  }
  assert.equal(samples,544);
});

test('Sport finals keep their own rush pattern even with a shifted chart index',()=>{
  const p={edition:3,index:4,offset:5,style:'peak',mode:'peak',music:CampusChart.phrase(3,4,3,true,'peak',5)};
  const r=evaluate(p,60/84);
  assert.equal(r.raw,evaluate({...p,music:CampusChart.phrase(3,4,0,false,'peak',5)},60/84).score);
  assert.equal(r.pattern,'6346');
});
