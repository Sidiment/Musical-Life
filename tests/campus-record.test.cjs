'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
for(const file of ['music','voyage-music','stellar-music','campus-music','voyage-score',
  'voyage-playtest','stellar-score','campus-chart','campus-run','campus-record']){
  require('../src/'+file+'.js');
}

class MeasuredRun extends CampusRun{
  constructor(){super();this.rec=new CampusRecord(this)}
  compose(bar){
    const p=super.compose(bar);
    p.budget={raw:12,hero:1,partner:2,score:9,parts:{base:8,novel:1},pattern:'sample'};
    p.power=this.owned.has('double');
    return p;
  }
  cell(row){
    const cell=super.cell(row);
    this.rec?.cell(cell);
    return cell;
  }
  tap(lane,now){
    this.rec.before(lane,now);
    const accepted=super.tap(lane,now);
    this.rec.after(lane,now);
    return accepted;
  }
  tick(t){super.tick(t);this.rec?.tick()}
  cover(){super.cover();this.rec?.cover()}
}
function advance(r,end){
  for(let t=r.now+.04;t<end;t+=.04)r.tick(t);
  r.tick(end);
}
function assertAccounted(row){
  assert.equal(row.hit+row.ignored+row.miss+row.wrong,row.taps);
  assert.equal(row.offsets.length,row.hit);
  assert.ok(row.offsets.every(Number.isFinite));
}
test('Boot preview and every earned hand note are counted after judgement, without adding backing points',()=>{
  const r=new MeasuredRun();
  assert.ok(r.rows.length>0);
  assert.equal(r.rec.current.taps,8);
  assert.equal(r.rec.current.budget,r.plans[0].budget);
  for(let i=0;i<8;i++){
    const t=i*r.interval;
    advance(r,t);
    assert.ok(r.tap(Math.floor(i/2)%2,t));
    assert.equal(r.rec.current.hit,i);
    r.tick(t+.03);
    assert.equal(r.rec.current.hit,i+1);
  }
  advance(r,8*r.interval);
  assert.equal(r.rec.rows.length,1);
  const row=r.rec.rows[0];
  assertAccounted(row);
  assert.deepEqual([row.taps,row.hit,row.perfect,row.presses,row.points],[8,8,8,8,8*45]);
  assert.equal(row.complete,true);
  assert.equal(row.interrupted,false);
  assert.deepEqual(row.offsets,Array(8).fill(0));
  assert.ok(row.points<r.earned);
  // The engine drops cells from its preview. Archived summaries remain stable.
  advance(r,16*r.interval+.01);
  assert.equal(r.rows[1],null);
  const idle=r.rec.rows[1];
  assert.equal(idle.miss,idle.taps);
  assert.equal(idle.presses,0);
  assertAccounted(idle);
});
test('A wrong lane and a canceled two-key chord are wrong targets, not two misses or hits',()=>{
  const r=new MeasuredRun(),b=r.interval;
  r.tap(1,0);
  r.tap(0,.012); // stray retry on a consumed target
  r.tap(0,b);
  r.tap(1,b+.017);
  r.tap(1,2*b+.063);
  r.tap(1,2*b+.074); // same-key accidental double tap
  advance(r,8*b+.01);
  const row=r.rec.rows[0];
  assertAccounted(row);
  assert.deepEqual([row.presses,row.wrong,row.doubles,row.extra,row.miss],[6,2,1,2,5]);
  assert.deepEqual([row.hit,row.perfect,row.points,row.offsets],[1,0,30,[63]]);
});
test('An early onset belongs to the written phrase, and a pending late tap stays out of misses',()=>{
  const r=new MeasuredRun(),b=r.interval;
  r.tap(0,-.3); // count-in only
  assert.ok(r.tap(0,-.072));
  advance(r,7*b+.09);
  assert.ok(r.tap(1,7*b+.09));
  r.tick(7*b+.1);
  assert.equal(r.rec.current.miss,6);
  advance(r,8*b-.06);
  assert.ok(r.tap(0,8*b-.06));
  advance(r,16*b);
  const [a,c]=r.rec.rows;
  assertAccounted(a);assertAccounted(c);
  assert.deepEqual([a.presses,a.offsets,c.presses,c.offsets],[2,[-72,90],1,[-60]]);
});
test('Only targets inside protection windows are removed, even during an extended open shop',()=>{
  const r=new MeasuredRun(),b=r.interval;
  r.tap(0,0);r.tick(.05);
  r.shop(true);
  advance(r,4.2*b);
  r.shop(false);
  assert.ok(r.tap(0,5*b)); // player can still tap during post-shop protection
  assert.ok(r.tap(1,6*b));
  r.tap(0,6*b+.01);
  assert.ok(r.tap(1,7*b)); // exact grace boundary belongs to open play
  advance(r,8*b+.02);
  const row=r.rec.rows[0];
  assertAccounted(row);
  assert.deepEqual([row.ignored,row.hit,row.perfect,row.presses,row.offsets],[6,2,2,5,[0,0]]);
  assert.equal(row.doubles,0);
  assert.equal(row.interrupted,true);
  assert.equal(row.complete,false);
  assert.equal(row.paused,false);
  r.rec.pause();
  advance(r,16*b+.02);
  assert.equal(r.rec.rows[1].paused,true);
  assert.equal(r.rec.rows[1].ignored,0);
  assert.equal(r.rec.rows[1].interrupted,true);
});
test('The recorder skips partial introductions, free tapping, full-band events and rest',()=>{
  const r=new MeasuredRun(),b=r.interval;
  advance(r,48*b+.01);
  assert.equal(r.rec.current,null);
  advance(r,56*b+.01);
  assert.equal(r.eventPhase,'encore');
  r.tap(0,r.now);r.tap(1,r.now+.08);
  advance(r,72*b+.01);
  assert.deepEqual(r.rec.rows.map(row=>row.bar),[1,2,3,4,5,6]);
  assert.equal(r.rec.current.bar,10);
  r.qualifyingBar=10;r.restAt=11;
  advance(r,96*b+.01);
  assert.equal(r.rec.current,null);
  assert.deepEqual(r.rec.rows.map(row=>row.bar),[1,2,3,4,5,6,10,11]);
  assert.ok(r.rec.rows.every(row=>row.presses===0));
});
test('The recorder waits across the phrase boundary for a late final candidate on a fast peak',()=>{
  class FastRun extends MeasuredRun{
    compose(bar){
      const p=super.compose(bar);
      p.edition=3;p.mode=bar?'rest':'peak';p.style=p.mode;
      p.music=CampusChart.phrase(3,bar,0,false,p.mode,0);
      return p;
    }
  }
  const r=new FastRun(),end=8*r.interval;
  r.owned.add('time');
  advance(r,end-.12);
  const last=r.rows[3].hands.at(-1);
  assert.ok(r.tap(last.lane,last.time+.109));
  r.tick(end+.003);
  assert.equal(r.rec.rows.length,0);
  r.tick(end+.04);
  assert.equal(r.rec.rows.length,1);
  const row=r.rec.rows[0];
  assertAccounted(row);
  assert.deepEqual([row.mode,row.edition,row.hit,row.offsets],['peak',3,1,[109]]);
});
test('Captured upgrades and budgets match the scheduled phrase, not later purchases',()=>{
  const r=new MeasuredRun(),b=r.interval;
  r.lv=2;r.owned.add('double');r.edition=1;
  advance(r,8*b+.02);
  r.lv=3;
  assert.deepEqual([r.rec.rows[0].power,r.rec.rows[0].lv,r.rec.rows[0].edition],[false,0,0]);
  assert.deepEqual([r.rec.current.power,r.rec.current.lv,r.rec.current.edition],[true,2,1]);
  assert.equal(r.rec.current.budget,r.plans[1].budget);
});
