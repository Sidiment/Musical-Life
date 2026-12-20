'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('../src/band-chart.js');
require('../src/band-run.js');
require('../src/band-report.js');

function session(at=0,opts={}){
  let report;
  const r=new BandRun({at,time:76,...opts,emit:(type,data)=>report.event(type,data)});
  report=new BandReport(r);
  function press(lane,t){
    const accepted=r.tap(lane,t);
    report.press(lane,t,accepted);
    return accepted;
  }
  return {r,report,press,snapshot:()=>report.checkpoint('试玩')};
}

test('Early taps stay with the note they actually hit across a phrase boundary',()=>{
  const {r,snapshot,press}=session();
  r.tick(r.start-.12);
  assert.ok(r.phrases.length);
  assert.equal(snapshot().rows.length,0);
  assert.ok(press(0,r.start-.08));
  const first=snapshot();
  assert.equal(first.seconds,2.37);
  assert.equal(first.hits,1);
  assert.equal(first.offsetMs,-80);
  assert.equal(first.rows[0].presses,1);
  assert.equal(first.rows[0].seconds,0);
  const next=r.start+8*r.seconds;
  r.tick(next-.2);
  assert.ok(press(0,next-.04));
  const a=snapshot();
  assert.equal(a.rows.length,2);
  assert.deepEqual(a.rows.map(row=>row.presses),[1,1]);
  assert.equal(a.id,first.id);
  assert.equal(a.hits,2);
  assert.equal(a.offsetMs,-60);
  assert.equal(a.precise,1);
  assert.equal(a.errorMs,60);
  assert.equal(a.rows[0].complete,false);
  r.tick(next+.1);
  assert.equal(snapshot().rows[0].complete,true);
  assert.equal(first.rows.length,1);
  assert.equal(first.rows[0].links,0);
  assert.ok(Object.isFrozen(first.rows[0].keys));
  assert.ok(Object.isFrozen(a.events));
  assert.notEqual(session().snapshot().id,a.id);
});

test('Protected and automatic notes, white links and rejected presses never inflate misses',()=>{
  const {r,snapshot,press}=session(4);
  assert.ok(press(0,r.start+.05));
  assert.ok(!press(0,r.start+.07));
  const p=r.plan;
  r.gain(r.nextFor(2).cost);assert.ok(r.buy(2));
  r.tick(p.time+8*p.beat+.01);
  const a=snapshot(),row=a.rows[0];
  assert.ok(row.protected>0&&row.links>0&&row.auto>0);
  assert.equal(a.misses,r.misses);
  assert.equal(a.hits,r.actions);
  assert.equal(a.accuracy,Math.round(1000*r.actions/(r.actions+r.misses))/10);
  assert.equal(row.presses,2);
  assert.equal(row.extra,1);
  assert.equal(row.hits+row.misses+row.protected,row.targets);
  assert.equal(row.notes,row.targets+row.auto+row.links);
  assert.equal(row.raw,p.budget.raw);
  assert.equal(row.hand,p.budget.hand);
  assert.equal(a.peak,1);
  assert.match(a.events[0],/阿澈.*满级/);
});

test('Judgement delay for a successful hold or swipe never skews onset timing',()=>{
  for(const [at,kind] of [[2,'hold'],[4,'swipe']]){
    const {r,press,snapshot}=session(at);
    r.tick(r.start);
    const n=r.plan.notes.find(n=>n.kind===kind);
    assert.ok(press(n.lane,n.time+.035));
    assert.equal(snapshot().hits,0);
    if(kind==='hold')r.release(n.lane,n.end);
    else assert.ok(r.slide(n.lane,n.to,n.time+.15));
    const a=snapshot();
    assert.equal(a[kind],1);
    assert.equal(a[kind+'Miss'],0);
    assert.equal(a.offsetMs,35);
    assert.equal(a.precise,1);
    assert.equal(a.keys[n.lane],1);
    assert.equal(a.hits,1);
  }
});

test('Idle hand misses and missed chord notes are visible separately from the team',()=>{
  const {r,snapshot}=session(4);
  r.tick(r.start+8*r.seconds+.001);
  const s=snapshot();
  assert.ok(s.idle>0&&s.chordMiss>0);
  assert.equal(s.misses,r.misses);
  assert.equal(s.idle,s.misses);
  assert.equal(s.hits,0);
  assert.equal(s.accuracy,0);
  assert.equal(s.offsetMs,null);
  assert.equal(s.lost.reduce((a,b)=>a+b),s.misses);
  assert.equal(s.presses,0);
  assert.equal(s.earned,s.rows.reduce((n,row)=>n+row.earned,0));
});

test('Improvisation and its following break cannot manufacture hits or lower accuracy',()=>{
  const {r,snapshot,press}=session(1);
  const t=r.start+14*8*r.seconds;
  r.tick(t+.01);
  assert.ok(r.plan.improv);
  assert.ok(press(0,t+.15));
  assert.ok(!press(0,t+.155));
  r.tick(t+r.seconds*16+.01);
  const s=snapshot(),improv=s.rows[14],rest=s.rows[15];
  assert.equal(improv.mode,'即兴');assert.equal(rest.mode,'间奏');
  assert.equal(improv.improv,1);assert.equal(improv.extra,1);
  assert.equal(improv.accuracy,null);assert.equal(rest.accuracy,null);
  assert.equal(s.hits,0);assert.equal(s.improv,1);
});

test('Invitation and post-invite time, estimated difficulty and events survive local storage and CSV escaping',()=>{
  const {r,report}=session(6);
  r.tick(r.start);r.gain(r.initialCost);
  for(const v of [3,4,4])assert.ok(r.buy(v));
  r.tick(r.start+4.5);
  const snapshot=report.checkpoint('已完成,"复演"');
  assert.equal(snapshot.invitedAt,2.45);
  assert.ok(snapshot.ready);
  const json=JSON.parse(JSON.stringify(snapshot));
  assert.deepEqual(json,snapshot);
  const csv=BandReport.csv([json,session(11).snapshot()]);
  assert.ok(csv.startsWith('\uFEFF"记录"'));
  assert.match(csv,/"已完成,""复演"""/);
  assert.match(csv,/"2.45","4.5"/);
  assert.match(csv,/阿澈离队/);
  assert.match(csv,/收到邀请/);
  assert.match(csv,/"八拍"/);
  assert.match(csv,/旧阁楼/);
  assert.ok(!/NaN|undefined|Infinity/.test(csv));
  assert.ok(!csv.includes(String(snapshot.when)));
  const rows=BandReport.csv([json]).slice(1).trim().split('\r\n');
  assert.equal(rows.length,2+json.rows.length);
  const count=line=>line.match(/"(?:[^"]|"")*"/g).length;
  for(const row of rows)assert.equal(count(row),count(rows[0]));
  assert.match(BandReport.csv([{...json,reason:'=2+2'}]),/"'=2\+2"/);
});

test('A star, a farewell and the last 42 notes do not appear as rhythm judgements',()=>{
  const sky=session(9,{cosmic:4});
  sky.r.tick(sky.r.start);
  for(let i=0;i<6;i++)sky.r.starNode(i);
  sky.r.traced();
  assert.equal(sky.snapshot().stars,6);
  assert.equal(sky.snapshot().accuracy,null);
  const bye=session(10);
  bye.r.tick(bye.r.start);
  assert.match(bye.snapshot().events[0],/星野告别/);
  assert.equal(bye.snapshot().rows.length,0);
  const end=session(11);
  for(let i=0;i<42;i++)assert.ok(end.press(0,end.r.entered+2+i*.5));
  end.r.tick(end.r.finish+30);
  const a=end.snapshot();
  assert.equal(a.seconds,22.5);
  assert.equal(a.presses,42);
  assert.equal(a.accuracy,null);
  assert.equal(a.hits,0);
  assert.ok(BandReport.csv([a]).includes('旧阁楼'));
});
