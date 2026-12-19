'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
globalThis.CampusParts=require('../analysis/arrange-trial.cjs')();
const before=CampusChart;
for(const mod of ['music','voyage-music','stellar-music','campus-music','voyage-score','voyage-playtest','stellar-score','campus-run','campus-record','campus-trial','campus-report'])require('../src/'+mod+'.js');
const {TrialRun}=CampusTrial;
function play(r,end,keys=()=>true){
  for(let t=r.now+.03;t<end;t+=.03){
    r.tick(t);
    for(const row of r.visible)for(const n of row.hands){
      if(n.time<=t&&!n.hit&&!n.tried&&!n.skipped&&keys(n))r.tap(n.lane,t);
    }
  }
  r.tick(end);
}
test('Compiled score preserves all original onsets, serves every rank, and never creates a new gold note on upgrade',()=>{
  let cases=0;
  for(const [e,length] of CampusChart.lengths.entries()){
    for(let i=0;i<length;i++){
      for(const mode of e===3?['normal','peak','rest']:['normal']){
        const ref=before.phrase(e,i,0,false,mode);
        for(const power of [false,true]){
          let last=null;
          for(let lv=0;lv<=3;lv++){
            const p=CampusChart.phrase(e,i,lv,power,mode);
            const m=CampusBudget.evaluate({music:p,edition:e,index:i,mode},60/84);
            assert.equal(m.parts.base,p.taps);
            assert.equal(m.raw-m.hero-m.partner,m.score);
            p.cells.forEach((c,b)=>{
              assert.deepEqual(c.indices,ref.cells[b].indices);
              assert.ok(c.hand.every(j=>c.indices.includes(j)));
              if(last)assert.ok(c.hand.every(j=>last.cells[b].hand.includes(j)));
              assert.ok([...c.helper,...c.double].every(j=>c.hand.some(k=>k<j)));
            });
            last=p;cases++;
          }
        }
      }
    }
  }
  assert.ok(cases>=544);
});
test('Two-minute trial reaches the report with or without a player and isolates three identical-melody pairs',()=>{
  const scores=[];
  for(const hit of [true,false]){
    const r=new TrialRun({quick:true,start:3});play(r,r.start+160*r.interval+.01,()=>hit);
    assert.equal(r.ready,true);assert.equal(r.rec.rows.length,20);
    for(const row of r.rec.rows){
      assert.equal(row.hit,hit?row.taps:0);
      assert.equal(row.miss,hit?0:row.taps);
      assert.equal(row.ignored,0);
      assert.equal(row.details.length,row.taps);
      assert.ok(row.budget.score<=1.5*CampusParts.normal[row.edition]);
    }
    for(const i of [4,9,14]){
      const a=r.plans[i],b=r.plans[i+1];
      assert.equal(a.index,b.index);assert.equal(a.edition,b.edition);
      assert.deepEqual(a.music.cells.map(c=>c.indices),b.music.cells.map(c=>c.indices));
      assert.ok(a.budget.score>b.budget.score);
      assert.ok(a.music.taps>b.music.taps);
    }
    const m=CampusReport.summarize(r.rec.rows);
    assert.equal(m.accuracy,hit?100:0);
    const data=CampusReport.csv(r,true);
    const lines=data.trim().split('\r\n');
    assert.equal(lines.length,21);
    assert.ok(lines.every(line=>line.split(',').length===lines[0].split(',').length));
    const curve=r.rec.rows.map(row=>row.budget.score);scores.push(curve);
    assert.deepEqual(curve.slice(4,6),[10,5]);
    assert.ok(curve[19]<=5.5);
    assert.ok(curve[17]>=14&&curve[18]>=14);
  }
  assert.deepEqual(scores[0],scores[1]);
});
test('The campus shop preview leaves the selected score and initial timing alone',()=>{
  const r=new TrialRun(),seen=[...r.seen];
  assert.deepEqual(r.forecast(1),r.forecast(1));assert.deepEqual([...r.seen],seen);
  assert.ok(r.forecast(1)[0].score===10);
  play(r,12);
  const frozen=r.plans.map(p=>p.budget);
  assert.ok(r.buyBook());
  play(r,r.start+8*r.interval*(r.pending.at+1));
  assert.ok(r.offer&&r.recruit());
  assert.deepEqual(r.plans.slice(0,frozen.length).map(p=>p.budget),frozen);
  assert.ok(r.reprise);
});
test('A soloist and a full band can each qualify for the invitation without earning points through menus',()=>{
  for(const recruit of [true,false]){
    const r=new TrialRun();
    r.add(2000000);play(r,1);
    for(const id of ['gain','combo','time','double'])assert.ok(r.buy(id));
    for(let e=0;e<3;e++){
      assert.ok(r.buyBook());
      play(r,r.start+8*r.interval*(r.pending.at+1)+.01);
      if(recruit&&!e){assert.ok(r.recruit());assert.ok(r.buy('level2'));assert.ok(r.buy('level3'))}
    }
    play(r,r.start+8*r.interval*(r.bookStart+9));
    assert.ok(r.ready);assert.ok(r.best>=r.target);
    assert.equal(r.lv,recruit?3:0);
    assert.ok(r.rec.rows.some(row=>row.ignored));
    assert.ok(r.rec.rows.filter(row=>row.mode==='peak').length>=2);
  }
});
