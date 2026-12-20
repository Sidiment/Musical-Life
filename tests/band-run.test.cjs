'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('../src/band-chart.js');
require('../src/band-run.js');
const Run=globalThis.BandRun;

// All input goes through the engine clock. No timers, audio contexts,
// synthetic scores or hard-coded prices are needed for the playthrough.
function session(opts={}){
  const log=[];
  const run=new Run({...opts,emit:(kind,data)=>log.push({kind,data})});
  const events=kind=>log.filter(e=>e.kind===kind).map(e=>e.data);
  return {run,events,log};
}
function current(run){
  if(!run.plan)run.tick(run.start);
  return run.plan;
}
function phrase(run,play=true){
  const p=current(run);
  assert.ok(!p.over&&!run.accepted);
  if(play&&run.hasKeys&&!p.solo){
    for(const n of p.notes){
      if(n.owner!=='hand'||n.judged)continue;
      const t=Math.max(run.now,n.time);
      assert.ok(run.tap(n.lane,t),run.venue.name+' missed '+n.kind+' on lane '+n.lane+' beat '+n.at);
      if(n.kind==='swipe')assert.ok(run.slide(n.lane,n.to,t+n.length*p.beat*.7));
      if(n.kind==='hold')run.release(n.lane,n.end);
      assert.ok(n.success&&n.judged);
    }
  }
  run.tick(p.time+8*p.beat+.000001);
  assert.ok(p.over);
  return p;
}
function repeat(run,count,play=true){
  for(let i=0;i<count;i++)phrase(run,play);
}
function purchaseEnabled(run,reverse=false){
  let bought=0;
  while(!run.ready){
    const offers=run.choices.filter(c=>c.enabled);
    if(!offers.length)break;
    const c=reverse?offers.at(-1):offers[0];
    const {combo,total,cash,done}=run;
    assert.ok(run.buy(c.voice));
    assert.equal(run.done,done+1);
    assert.equal(run.combo,combo);
    assert.equal(run.total,total);
    assert.equal(run.cash,cash-c.cost);
    assert.ok(run.cash>=0);
    bought++;
    assert.ok(bought<=run.list.length);
  }
  return bought;
}

test('All hand, white-link and musician notes settle once. Only the capped voice earns triple',()=>{
  const {run:r,events}=session({at:4});
  const p=current(r);
  const players=new Set(p.notes.map(n=>n.owner));
  assert.deepEqual(players,new Set(['hand','partner','link']));
  for(const n of p.notes){
    const withoutCap={...p,levels:p.levels.map(v=>Math.min(3,v))};
    const base=r.amount(n,withoutCap,1);
    assert.equal(r.amount(n,p,1),base*(n.lane===1?3:1));
    if(n.owner!=='hand')assert.equal(r.hit(n,p,true),false);
  }
  const seen=new Set();
  phrase(r);
  const hit=events('hit'),caught=events('catch');
  let value=0;
  for(const event of [...hit,...caught]){
    assert.ok(!seen.has(event.n));seen.add(event.n);
    value+=event.value;
    assert.ok(event.n.judged);
    assert.equal(event.n.success===true,hit.includes(event));
    assert.equal(r.hit(event.n,p,true),false);
  }
  assert.ok(p.notes.every(n=>seen.has(n)));
  assert.equal(hit.length,p.notes.filter(n=>n.owner==='hand').length);
  assert.equal(r.total,value);
  r.tick(r.now);
  assert.equal(r.total,value);
});

test('The whole band can play the first nine venues, keep upgrades and deliberately open each invitation',()=>{
  let launch={at:0};
  const arrivals=[],masters=[];
  let holds=0,chords=0,sweeps=0;
  for(let at=0;at<=8;at++){
    const {run:r,events}=session(launch);
    assert.equal(r.at,at);
    assert.deepEqual(r.levels,Run.initial(at).levels);
    assert.deepEqual(r.skills,Run.initial(at).skills);
    assert.equal(r.advance(),null);
    const incoming=r.snapshot();
    current(r);
    for(let i=0;i<600&&!r.ready;i++){
      purchaseEnabled(r,i%2===0);
      if(r.ready)break;
      const p=phrase(r),hands=p.notes.filter(n=>n.owner==='hand');
      holds+=hands.filter(n=>n.kind==='hold').length;
      sweeps+=hands.filter(n=>n.kind==='swipe').length;
      chords+=hands.filter((n,j)=>j&&n.at===hands[j-1].at).length;
      if(r.done<r.list.length)assert.equal(r.ready,false);
    }
    assert.ok(r.ready,r.venue.name+' never invited the band');
    assert.equal(r.empty,true);
    assert.equal(r.progress,1);
    assert.deepEqual(r.incoming,incoming);
    assert.deepEqual(events('invite'),[at+1]);
    arrivals.push(...events('join').map(c=>[at,c.voice]));
    masters.push(...events('master').map(c=>[at,c.voice]));
    const cash=r.cash;
    repeat(r,2,false);
    assert.ok(r.cash>cash&&r.ready&&!r.accepted);
    assert.deepEqual(events('invite'),[at+1]);
    const snapshot=r.snapshot();
    launch=r.advance();
    assert.equal(launch.at,at+1);
    assert.equal(r.advance(),null);
    const cross=Run.venues[at+1].act!==r.venue.act;
    assert.deepEqual(launch.previous,{...snapshot,cash:cross?0:snapshot.cash,earned:cross?0:snapshot.earned});
  }
  assert.deepEqual(arrivals,[[0,1],[1,2],[3,3],[5,4]]);
  assert.deepEqual(masters,[[1,1],[4,2],[5,0],[6,3],[7,4]]);
  assert.deepEqual(launch.previous.levels,[4,4,4,4,4]);
  assert.ok(holds>0&&chords>0&&sweeps>0);
});

test('Different purchase orders converge, saved earnings count towards recruitment and a retry starts clean',()=>{
  for(let at=0;at<=7;at++){
    const left=session({at}),right=session({at});
    for(const ctx of [left,right]){
      const {run:r,events}=ctx;
      const snapshot=r.snapshot();
      r.gain(r.initialCost);
      if(r.guest>=0){
        assert.ok(r.canJoin);
        assert.deepEqual(events('offer'),[r.guest]);
        assert.equal(r.levels[r.guest],-1);
      }
      assert.equal(r.ready,false);
      assert.equal(r.advance(),null);
      assert.equal(purchaseEnabled(r,ctx===right),r.list.length);
      assert.equal(r.cash,0);
      assert.ok(r.empty);
      assert.equal(r.ready,at!==7);
      assert.deepEqual(r.levels,Run.initial(at+1).levels);
      for(let lane=0;lane<5;lane++)assert.equal(r.buy(lane),false);
      const retry=new Run({at,previous:r.incoming});
      assert.deepEqual(retry.snapshot(),snapshot);
      assert.equal(retry.done,0);
    }
    assert.deepEqual(left.run.snapshot(),right.run.snapshot());
  }
  const {run:r,events}=session();
  r.gain(r.joinGoal-1);
  const first=r.choices.find(c=>!c.join&&c.enabled);
  assert.ok(first&&r.buy(first.voice));
  assert.equal(r.canJoin,false);
  r.gain(1);
  assert.ok(r.cash<r.joinGoal&&r.canJoin);
  assert.deepEqual(events('offer'),[r.guest]);
  assert.equal(r.buy(r.guest),true);
  assert.equal(events('join').length,1);
});

test('An upgrade protects the combo, including previously rendered notes, without rewriting the current bar',()=>{
  const {run:r}=session({at:1});
  const p=current(r);
  const first=p.notes.find(n=>n.owner==='hand');
  assert.ok(r.tap(first.lane,first.time));
  const combo=r.combo;
  assert.ok(combo>0);
  const before=p.notes.map(n=>[n.lane,n.time,n.owner,n.kind]);
  const cost=r.nextFor(1).cost;
  r.gain(cost);
  assert.ok(r.buy(1));
  assert.equal(r.combo,combo);
  assert.deepEqual(p.notes.map(n=>[n.lane,n.time,n.owner,n.kind]),before);
  assert.equal(p.levels[1]+1,r.levels[1]);
  const protectedNotes=p.notes.filter(n=>!n.judged&&n.owner==='hand'&&n.time<r.autoUntil);
  assert.ok(protectedNotes.length);
  assert.ok(protectedNotes.every(n=>n.safe));
  r.tick(r.autoUntil-.001);
  assert.equal(r.combo,combo);
  assert.equal(r.misses,0);
  assert.ok(r.protecting);
});

test('Short holds and wrong-way sweeps never claim successful performances',()=>{
  const {run:club}=session({at:2});
  const h=current(club).notes.find(n=>n.owner==='hand'&&n.kind==='hold');
  assert.ok(h&&club.tap(h.lane,h.time));
  club.release(h.lane,h.time+.05);
  club.tick(h.end+.2);
  assert.ok(h.judged&&!h.success);
  const {run:guitar}=session({at:4});
  const n=current(guitar).notes.find(n=>n.owner==='hand'&&n.kind==='swipe');
  assert.ok(n&&guitar.tap(n.lane,n.time));
  assert.equal(guitar.slide(n.lane,n.lane,n.time+.05),false);
  assert.ok(!n.judged);
  assert.ok(guitar.slide(n.lane,n.to,n.time+.1));
  assert.equal(guitar.slide(n.lane,n.to,n.time+.12),false);
  assert.equal(guitar.actions,1);
});

test('Immediate improvisation accepts every live key, rejects spam, caps each two-beat burst and returns to the score',()=>{
  const {run:r,events}=session({at:4});
  for(let i=0;!current(r).improv&&i<60;i++)phrase(r,false);
  const p=r.plan;
  assert.ok(p.improv&&p.solo);
  assert.ok(p.notes.every(n=>n.owner!=='hand'));
  const combo=r.combo;
  for(let b=0;b<4;b++){
    const t=p.time+b*2*p.beat+.01;
    for(let j=0;j<5;j++){
      assert.ok(r.tap(j%r.count,t+j*.085));
      assert.equal(r.tap(j%r.count,t+j*.085+.005),false);
    }
    assert.equal(r.tap(0,t+.55),false);
  }
  assert.deepEqual(p.bursts,[5,5,5,5]);
  assert.equal(events('hit').filter(hit=>hit.n.improv).length,20);
  assert.equal(r.combo,combo);
  r.tick(p.time+8*p.beat+.0001);
  assert.equal(r.plan.improv,false);
  assert.ok(r.plan.solo);
  phrase(r,false);
  assert.ok(r.plan.notes.some(n=>n.owner==='hand'));
});

test('Leaving the game alone earns less, never shops, never advances, and waits at the concert and the drawing lesson',()=>{
  const auto=session(),active=session();
  repeat(auto.run,28,false);
  repeat(active.run,28);
  assert.ok(auto.run.total>0&&auto.run.total<active.run.total);
  assert.equal(auto.run.done,0);
  assert.equal(auto.run.cash,auto.run.total);
  assert.equal(auto.run.combo,0);
  assert.equal(auto.run.ready,false);
  for(const at of [8,9]){
    const {run:r,events}=session({at});
    repeat(r,70,false);
    assert.equal(r.livePhrases,0);
    assert.equal(r.ready,false);
    assert.equal(r.accepted,false);
    assert.equal(r.drawing,null);
    assert.equal(events('trace').length,0);
  }
});

test('Forest checklist guarantees level 3. The missing bass does not create a ghost key or orphan any pending link',()=>{
  const {run:r,events}=session({at:6});
  r.gain(r.initialCost);
  r.tick(r.start+12*r.seconds);
  assert.ok(r.buy(4));
  assert.equal(r.nextFor(4).level,3);
  assert.ok(r.nextFor(4).gated);
  assert.equal(r.buy(4),false);
  assert.equal(r.away,false);
  assert.ok(r.buy(3));
  assert.ok(!r.nextFor(4).gated);
  assert.ok(r.buy(4));
  assert.equal(r.levels[4],3);
  assert.equal(r.levels[2],4);
  assert.equal(r.away,true);
  assert.deepEqual(events('leave'),[2]);
  assert.equal(r.advance(),null);
  const next=r.phrases.find(p=>!p.scheduled);
  assert.ok(next.absence);
  assert.ok(next.notes.every(n=>n.lane!==2&&n.to!==2));
  for(const n of next.notes.filter(n=>n.owner==='link')){
    assert.ok(next.notes.some(h=>h.owner==='hand'&&h.lane===n.lane&&h.at===n.anchor));
  }
  assert.equal(r.tap(2,r.now+.1),false);
  r.tick(r.now+2);
  assert.equal(r.advance().at,7);
});

test('Only the sax can advance the river valley. The bass returns on the next phrase and keeps the existing hand targets',()=>{
  const {run:r,events,log}=session({at:7});
  assert.ok(r.away);
  assert.ok(r.list.length&&r.list.every(c=>c.voice===4));
  r.tick(r.start+4*r.seconds);
  const incoming=r.phrases.find(p=>!p.scheduled);
  const targets=()=>incoming.notes.filter(n=>n.owner==='hand').map(n=>[n.time,n.lane,n.kind,n.to]);
  const keys=targets();
  assert.ok(!incoming.notes.some(n=>n.lane===2));
  assert.equal(r.tap(2,r.now+.01),false);
  r.gain(r.initialCost);
  purchaseEnabled(r);
  assert.equal(r.levels[4],4);
  assert.ok(r.empty&&!r.ready&&r.away);
  assert.equal(r.returnAt,incoming.index);
  assert.deepEqual(targets(),keys);
  assert.ok(incoming.notes.some(n=>n.lane===2&&n.owner==='partner'&&n.at===0));
  assert.equal(r.advance(),null);
  r.tick(incoming.time+.001);
  assert.equal(r.away,false);
  assert.equal(r.ready,false);
  assert.deepEqual(events('return'),[2]);
  assert.equal(r.levels[2],4);
  r.tick(incoming.time+8*r.seconds+.001);
  assert.deepEqual(events('invite'),[8]);
  assert.ok(log.findIndex(e=>e.kind==='return')<log.findIndex(e=>e.kind==='invite'));
  assert.equal(r.advance().at,8);
});

test('Star practice consumes real played phrases, each drawing waits for input, and the complete star leads to a hands-off finale',()=>{
  const {run:r,events}=session({at:9});
  const expected=['starLine','starTurn','starHalf','star'];
  assert.deepEqual(r.levels,[4,4,4,4,4]);
  r.traced();
  assert.equal(r.lesson,0);
  for(const [index,kind] of expected.entries()){
    for(let i=0;!r.drawing&&i<100;i++)phrase(r);
    assert.equal(r.drawing,kind);
    assert.equal(r.lesson,index);
    assert.equal(r.hasKeys,false);
    assert.equal(r.tap(0,r.now+.01),false);
    const count=r.livePhrases;
    repeat(r,3,false);
    assert.equal(r.livePhrases,count);
    assert.ok(r.plan.notes.every(n=>n.owner==='partner'));
    const light=r.starlight,balance=r.total;
    for(let j=0;j<[2,3,4,6][index];j++)r.starNode(j);
    assert.ok(r.starlight>light&&r.total>balance);
    r.traced();
    assert.equal(r.drawing,null);
    assert.equal(r.lesson,index+1);
    assert.equal(r.hasKeys,index<3);
  }
  assert.deepEqual(events('trace'),expected);
  assert.equal(r.completedStar,true);
  assert.equal(r.tap(0,r.now+.01),false);
  for(let i=0;!r.accepted&&i<80;i++)phrase(r,false);
  assert.ok(r.accepted);
  assert.equal(events('curtain').length,1);
  r.tick(r.now+30);
  assert.equal(events('curtain').length,1);
});

test('Farewells withdraw the four musicians in reverse order. The attic waits for 42 deliberate notes before its single ending',()=>{
  const {run:stage,events:farewells}=session({at:10});
  assert.ok(!stage.hasKeys);
  for(let i=0;i<240&&!stage.accepted;i++)stage.tick(stage.start+i*stage.seconds);
  assert.deepEqual(farewells('farewell'),[3,2,1,0]);
  assert.equal(farewells('dark').length,1);
  assert.equal(stage.accepted,true);
  const {run:attic,events}=session({at:11,previous:stage.snapshot()});
  attic.tick(200);
  const saved=attic.snapshot();
  assert.equal(attic.lastPiano,0);
  assert.equal(attic.tap(1,201),false);
  for(let i=0;i<42;i++){
    assert.equal(attic.tap(0,202+i*.4),true);
    assert.equal(attic.tap(0,202+i*.4+.015),false);
    assert.equal(events('ending').length,Number(i===41));
  }
  assert.equal(attic.tap(0,240),false);
  assert.deepEqual(events('piano'),Array.from({length:42},(_,i)=>i));
  assert.deepEqual(attic.snapshot(),saved);
  assert.equal(events('ending').length,1);
});

test('The bassist cannot be left with an outstanding purchase before the departure',()=>{
  const {run:stage}=session({at:4});
  stage.gain(stage.initialCost);
  for(const v of [0,1,3])assert.ok(stage.buy(v));
  assert.equal(stage.advance(),null);
  assert.equal(stage.levels[2],3);
  assert.ok(stage.buy(2));
  let r=new Run(stage.advance());
  for(const at of [5,6]){
    assert.equal(r.at,at);
    assert.equal(r.levels[2],4);
    assert.equal(r.nextFor(2),null);
    r.gain(r.initialCost);purchaseEnabled(r,true);
    r.tick(r.now+1.5);
    r=new Run(r.advance());
  }
  assert.ok(r.away&&r.at===7);
  assert.deepEqual(r.choices.map(c=>c.voice),[4]);
});

test('Buying midway through a white run pays each attack once and returns control on a strong beat',()=>{
  const {run:r,events}=session({at:4});
  const p=current(r);
  const lead=p.notes.find(n=>n.at===0&&n.owner==='hand');
  r.tap(lead.lane,lead.time);
  r.tick(p.time+1.15*p.beat);
  const before=r.combo,topUp=r.nextFor(2).cost;
  r.gain(topUp);
  const links=p.notes.filter(n=>n.owner==='link'&&n.time>r.now);
  assert.ok(links.length>=3&&r.buy(2));
  const beat=(r.autoUntil-r.start)/p.beat;
  assert.ok(Math.abs(beat-Math.round(beat/2)*2)<1e-6);
  for(const n of links.filter(n=>n.time<r.autoUntil)){
    r.tick(n.time);r.tick(n.time+.01);
    assert.equal(events('catch').filter(e=>e.n===n).length,1);
    assert.equal(r.combo,before);
  }
  r.tick(p.time+8*p.beat+.01);
  const payments=[...events('catch'),...events('hit')].filter(e=>p.notes.includes(e.n));
  assert.equal(payments.length,p.notes.length);
  assert.equal(new Set(payments.map(e=>e.n)).size,p.notes.length);
});

test('Leaving a hold to buy an upgrade protects the streak without awarding a fictitious manual hit',()=>{
  const {run:r,events}=session({at:2});
  const p=current(r),n=p.notes.find(n=>n.kind==='hold');
  assert.ok(r.tap(n.lane,n.time));
  r.gain(r.nextFor(0).cost);
  assert.ok(r.buy(0));
  r.release(n.lane,n.time+.05);r.tick(n.end+.5);
  assert.ok(n.safe&&n.judged&&!n.success);
  assert.equal(r.misses,0);
  assert.equal(events('catch').filter(e=>e.n===n).length,1);
});

test('Skipping or repeating a star, tapping an old upgrade or an obsolete key cannot advance the coda',()=>{
  const {run:r}=session({at:9,cosmic:4});
  r.starNode(0);const score=r.total;
  r.starNode(0);r.starNode(2);r.traced();
  assert.equal(r.total,score);assert.equal(r.drawing,'star');
  for(let v=0;v<5;v++){assert.ok(!r.buy(v));assert.ok(!r.tap(v,1))}
  for(let j=1;j<=5;j++)r.starNode(j);
  r.traced();
  assert.ok(r.completedStar&&r.total>score);
  const {run:end}=session({at:11,previous:r.snapshot()});
  for(let v=1;v<5;v++)assert.equal(end.tap(v,4),false);
  assert.ok(end.tap(0,4));assert.equal(end.lastPiano,1);
  assert.equal(end.total,r.total);
});
