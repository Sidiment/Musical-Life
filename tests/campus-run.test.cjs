'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
for(const file of ['music','voyage-music','stellar-music','campus-music','voyage-score','voyage-playtest','stellar-score','campus-chart','campus-run']){
  require('../src/'+file+'.js');
}
function advance(r,end){
  for(let t=r.now+.04;t<end;t+=.04)r.tick(t);
  r.tick(end);
}
const start=(r,bar)=>r.start+bar*4*r.span;
function change(r){
  assert.equal(r.buyBook(),true);
  const bar=r.pending.at;
  advance(r,start(r,bar)+.01);
  assert.equal(r.pending,null);
  return bar;
}
function firstBook(){
  const r=new CampusRun();
  r.tick(0);
  r.add(2000000);
  const bar=change(r);
  assert.equal(r.offer,false);
  advance(r,start(r,bar+1)-.08);
  assert.equal(r.offer,true);
  return r;
}
test('A precise or late strike replaces exactly one backing payment. Two keys together only earn backing',()=>{
  for(const [delay,other,gain,time,expected] of [
    [0,false,false,false,45],[.06,false,false,false,30],[.06,false,false,true,45],
    [.06,false,true,false,60],[0,true,true,true,4],[.15,false,false,false,4]
  ]){
    const r=new CampusRun();
    r.add(20000);
    if(gain)assert.ok(r.buy('gain'));
    if(time)assert.ok(r.buy('time'));
    const before=r.score;
    r.tap(0,delay);
    if(other)r.tap(1,delay+.01);
    r.tick(.22);
    assert.equal(r.score-before,expected+4);
    assert.equal(r.strikes,Number(expected>4));
  }
  const wrong=new CampusRun();
  wrong.tap(1,0);wrong.tap(0,.012);wrong.tick(.2);
  assert.equal(wrong.earned,8);
  assert.equal(wrong.strikes,0);
});

test('The shop keeps the streak while missing a note after protection expires breaks it',()=>{
  const r=new CampusRun();
  r.tap(0,0);r.tap(0,r.interval);r.tick(r.interval+.04);
  assert.equal(r.combo,2);
  r.shop(true);
  advance(r,4*r.interval);
  assert.equal(r.combo,2);
  r.shop(false);
  advance(r,r.coverUntil-.03);
  assert.equal(r.combo,2);
  advance(r,r.coverUntil+r.interval+.2);
  assert.equal(r.combo,0);
});

test('A new helper and later rehearsal repeat the same phrase without rewriting falling notes',()=>{
  const r=firstBook();
  const score=r.plan.music;
  const original=r.plan.index;
  const visible=r.visible.map(row=>row.notes.map(n=>[n.time,n.lane,n.midi,n.owner]));
  assert.ok(r.recruit());
  assert.equal(r.recruit(),false);
  assert.deepEqual(r.visible.map(row=>row.notes.map(n=>[n.time,n.lane,n.midi,n.owner])),visible);
  assert.equal(score.taps,20);
  for(const taps of [16,13]){
    const bar=r.reprise.at;
    advance(r,start(r,bar)+.01);
    assert.equal(r.plan.index,original);
    assert.equal(r.plan.music.taps,taps);
    assert.deepEqual(r.plan.music.cells.map(c=>c.indices),score.cells.map(c=>c.indices));
    if(taps===16)assert.ok(r.buy('level2'));
  }
});

test('Free tapping at the festival grants applause without counting as a scored phrase',()=>{
  const r=new CampusRun();
  advance(r,start(r,7)+.1);
  assert.equal(r.eventPhase,'encore');
  const before=r.applause;
  r.tap(0,r.now);r.tap(1,r.now+.06);
  assert.equal(r.applause-before,2*r.cheerValue);
  assert.equal(r.eventHits,2);
  assert.equal(r.points,0);
  assert.equal(r.best,0);
});

test('A skilled player can earn the invitation alone. Listening alone gives retries and no peak points',()=>{
  const r=firstBook();
  change(r);
  assert.equal(r.lv,0);
  assert.ok(r.buy('gain'));
  assert.ok(r.buy('combo'));
  const bar=change(r);
  advance(r,start(r,bar+8)+.01);
  assert.equal(r.ready,false);
  assert.equal(r.best,0);
  assert.deepEqual(r.plans.slice(bar,bar+8).map(p=>p.mode),
    ['normal','normal','normal','normal','peak','peak','rest','normal']);
  const peak=bar+12;
  for(let j=0;j<4;j++){
    const row=peak*4+j;
    advance(r,start(r,peak)+j*r.span-.06);
    for(const n of r.rows[row].hands)assert.ok(r.tap(n.lane,n.time));
  }
  advance(r,start(r,peak+1)+.04);
  assert.equal(r.best,(5+39*3)*810*2*1.5);
  assert.equal(r.qualified,true);
  assert.equal(r.ready,false);
  assert.equal(r.playedByBand,0);
  advance(r,start(r,peak+3)-.03);
  assert.equal(r.plan.mode,'rest');
  assert.equal(r.ready,false);
  advance(r,start(r,peak+3)+.03);
  assert.ok(r.ready);
});

// Isolate the first eight beats. Hit the same written phrase at every rank.
function excerpt(edition,lv,power=false){
  const rewards=[];
  const r=new CampusRun({emit:(kind,result)=>{if(kind==='reward')rewards.push(result)}});
  r.edition=edition;r.lv=lv;
  if(power)r.owned.add('double');
  r.rows=[];r.plans=[];r.nextBuild=0;r.build();
  const manual=[],written=[];
  for(let i=0;i<4;i++){
    advance(r,i*r.span-.04);
    const row=r.rows[i];
    for(const n of row.notes)if(!n.backing)written.push([n.time,n.midi]);
    for(const h of row.hands){
      manual.push([h.time,h.lane]);
      assert.equal(r.tap(h.lane,h.time),true);
    }
  }
  advance(r,start(r,1)-.05);
  const example=r.example(edition);
  assert.equal(r.strikes,example.taps);
  assert.equal(r.points,example.points);
  assert.equal(r.playedByBand,example.assists);
  assert.equal(r.helped,rewards.reduce((sum,hit)=>sum+hit.assist,0));
  assert.equal(r.points,rewards.reduce((sum,hit)=>sum+hit.total,0));
  // All notes not in a scored group still earn their basic backing value.
  const plain=r.rows.slice(0,4).flatMap(row=>row.notes).filter(n=>n.owner==='auto');
  assert.equal(r.earned,r.points+r.unit*plain.length);
  return {written,manual,taps:r.strikes,score:r.points,assisted:r.helped};
}
test('The shop forecasts match actual play. Upgrading the cello raises even perfect earnings on the same tune',()=>{
  const solo=excerpt(1,0),duet=excerpt(1,1);
  assert.deepEqual([solo.taps,solo.score,solo.assisted],[20,2700,0]);
  assert.deepEqual([duet.taps,duet.score,duet.assisted],[16,4320,2160]);
  for(let e=1;e<=3;e++){
    const original=excerpt(e,0);
    let prev=original;
    for(let lv=1;lv<=3;lv++){
      const next=excerpt(e,lv);
      assert.ok(next.score>prev.score);
      assert.ok(next.assisted>prev.assisted);
      assert.ok(next.taps<prev.taps);
      assert.deepEqual(next.written,original.written);
      for(const [time,lane] of next.manual)assert.equal(new Map(original.manual).get(time),lane);
      const power=excerpt(e,lv,true);
      assert.equal(power.score,next.score);
      assert.ok(power.taps<next.taps);
      assert.deepEqual(power.written,original.written);
      prev=next;
    }
  }
});
test('Ignoring a lead-in pays basic accompaniment only, even with a full band',()=>{
  const r=firstBook();
  assert.ok(r.recruit());assert.ok(r.buy('level2'));assert.ok(r.buy('level3'));
  advance(r,r.reprise.at*4*r.span+4*r.span-.06);
  assert.ok(r.plan.music.assists>0);
  assert.equal(r.helped,0);
  assert.equal(r.points,0);
  assert.equal(r.playedByBand,0);
  assert.ok(r.earned>2000000);
});
test('The march keeps a fast call and syncopated reply, with both keys needed even at maximum rank',()=>{
  for(const lane of [0,1]){
    const r=firstBook();
    assert.ok(r.recruit());
    for(const id of ['gain','time','combo','level2','level3','double'])assert.ok(r.buy(id));
    change(r);
    const bar=change(r);
    for(let j=0;j<8;j++){
      const row=4*(bar+4)+j;
      advance(r,row*r.span-.045);
      for(const h of r.rows[row].hands)if(h.lane===lane)r.tap(lane,h.time);
    }
    advance(r,start(r,bar+6)+.03);
    assert.deepEqual(r.plans.slice(bar+4,bar+6).map(p=>p.music.taps),[22,19]);
    assert.ok(r.best>0&&r.best<r.target);
    assert.equal(r.qualified,false);
  }
});
