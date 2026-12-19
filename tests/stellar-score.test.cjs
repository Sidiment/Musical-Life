'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
for(const file of ['music','voyage-music','stellar-music','voyage-score','voyage-playtest','stellar-score'])
  require('../src/'+file+'.js');
const {Run,destinations,tour,gestures}=StellarScore;
const counts={arc:3,wave:5,triangle:4,star:6};
function create(id='room'){
  const events=[];
  const run=new Run({id,fast:true,seed:233,emit:(event,data)=>events.push({event,data})});
  return {run,of:name=>events.filter(e=>e.event===name).map(e=>e.data)};
}
function advance(run,end){
  for(let t=run.now+.1;t<end;t+=.1)run.tick(t);
  run.tick(end);
}
// Select a guaranteed skill demonstration, with identical pitches and timing.
function demo(id,level,cell=12){
  const result=create(id),r=result.run;
  r.lv=level;r.showcase=3;
  advance(r,cell*r.span-.05);
  return {...result,block:r.rows[cell]};
}
function trace(run){
  for(let i=0;i<counts[run.trace];i++)run.node(i);
  run.traced();
}

test('The same 16-note phrase takes 16, 10 or 8 touches and pays all 16 notes',()=>{
  const takes=[0,1,3].map(level=>{
    const {run:r,of}=demo('room',level),before=r.score;
    let presses=0;
    for(let i=12;i<16;i++)for(const n of r.rows[i].notes){
      if(n.owner==='hand'){assert.ok(r.tap(n.lane,n.time));presses++}
      else r.tick(n.time);
    }
    const notes=of('sound').filter(n=>n.row>=12).map(n=>[n.midi,n.time]);
    assert.equal(notes.length,16);
    assert.equal(r.combo,16);
    assert.equal(of('reward').reduce((sum,e)=>sum+e.total,0),r.score-before);
    return {presses,notes,paid:r.score-before};
  });
  assert.deepEqual(takes.map(t=>t.presses),[16,10,8]);
  for(const take of takes){
    assert.equal(take.paid,takes[0].paid);
    assert.deepEqual(take.notes,takes[0].notes);
  }
});

test('The first automatic note earns 1, the next touch earns 5 total, misses leave the tune intact',()=>{
  for(const offset of [-.1,0,.1,.25]){
    const {run:r,of}=create();
    r.tick(0);
    assert.equal(r.applause,1);
    const t=r.interval+offset,hit=offset<.2;
    advance(r,t);
    assert.equal(r.tap(0,t),hit);
    assert.equal(r.tap(0,t),false);
    advance(r,r.interval+.4);
    assert.equal(r.applause,hit?6:2);
    assert.equal(of('sound').length,2);
    assert.equal(r.combo,hit?1:0);
    assert.equal(of('reward').length,Number(hit));
  }
});

test('Purchases never erase mastery or modify the notes in view, including after recruitment',()=>{
  const {run:r,of}=create();
  assert.equal(r.recruit(),false);
  assert.equal(r.buy('gain'),false);
  advance(r,4*4*r.span+.1);
  r.add(r.target);r.check();
  assert.equal(of('offer').length,1);
  const initial=r.visible.flatMap(c=>c.notes);
  const snapshot=initial.map(n=>[n.time,n.owner,n.value,n.tolerance,n.group.length]);
  const before=r.mastery;
  assert.equal(r.buy('level2'),false);
  assert.ok(r.recruit());
  assert.equal(r.recruit(),false);
  assert.equal(r.buy('level3'),false);
  for(const item of r.items()){
    const cash=r.applause;
    assert.ok(r.buy(item.id));
    assert.equal(r.buy(item.id),false);
    assert.equal(r.applause,cash-item.price);
    assert.equal(r.mastery,before);
    assert.deepEqual(r.visible.flatMap(c=>c.notes).map(n=>[n.time,n.owner,n.value,n.tolerance,n.group.length]),snapshot);
  }
  assert.ok(initial.every(n=>r.visible.some(c=>c.notes.includes(n))));
  assert.equal(r.expand(),false);
  advance(r,r.showcase*4*r.span+.1);
  assert.equal(r.focus.mode,'demo');
  assert.ok(r.focus.notes.every(n=>n.value===r.base));
  assert.ok(r.focus.hands[0].tolerance>snapshot[0][3]);
  advance(r,(r.showUntil*4+2)*r.span+.1);
  assert.equal(r.focus.hands.length,0);
  assert.ok(r.focus.notes.every(n=>n.owner==='friend'));
});

test('Gold notes multiply base value. Their bonuses stack with a linked group and upgraded combo',()=>{
  for(const lv of [1,3]){
    const {run:r,block}=demo('school',lv);
    const n=block.hands[0];
    assert.ok(n.gold);
    assert.equal(n.value,r.base*(lv===3?3:2));
    assert.ok(r.tap(n.lane,n.time-.01));
    assert.equal(r.combo,1);
  }
  const attempt=boost=>{
    const {run:r,block}=demo('stage',3,15);
    if(boost){r.add(r.target);assert.ok(r.buy('combo'))}
    const n=block.hands[0];
    assert.equal(n.type,'link');
    assert.equal(n.group.length,3);
    assert.ok(n.gold);
    r.combo=7;
    const before=r.applause;
    assert.ok(r.tap(n.lane,n.time-.01));
    assert.equal(r.combo,10);
    const total=n.group.reduce((sum,p)=>sum+p.value+Math.round(p.value*4*r.multiplier*r.scale/p.base),0);
    assert.equal(r.applause-before,total);
    return total;
  };
  assert.ok(attempt(true)>attempt(false));
});

test('Swipe requires a timely neighboring destination, credits the whole flourish just once',()=>{
  for(const early of [true,false]){
    const {run:r,block,of}=demo('club',1,13);
    const n=block.hands[0];
    assert.equal(n.type,'swipe');
    assert.equal(Math.abs(r.order.indexOf(n.to)-r.order.indexOf(n.lane)),1);
    assert.ok(r.tap(n.lane,n.time));
    assert.equal(r.combo,1);
    assert.equal(r.slide(n.lane,n.time),false);
    const t=early?n.time+.08:n.until+.25;
    assert.equal(r.slide(n.to,t),early);
    assert.equal(r.slide(n.to,t),false);
    assert.equal(of('swept').length,Number(early));
    assert.equal(n.group.filter(p=>p.covered).length,early?n.group.length:1);
    assert.equal(r.combo,early?n.group.length:1);
  }
});

test('Sustain rewards only held onsets. Releasing early still pays and sounds every remaining note',()=>{
  const attempts=[];
  for(const release of [true,false]){
    const {run:r,block,of}=demo('stage',3,14);
    const n=block.hands[0],before=r.score;
    assert.equal(n.type,'hold');
    assert.ok(r.tap(n.lane,n.time));
    assert.equal(r.combo,1);
    advance(r,n.group[1].time);
    assert.equal(r.combo,2);
    if(release)r.release(n.lane);
    advance(r,n.until+.02);
    assert.equal(r.combo,release?2:n.group.length);
    assert.ok(n.group.every(p=>p.paid&&p.sounded));
    assert.equal(of('sound').filter(p=>n.group.includes(p)).length,n.group.length);
    attempts.push(r.score-before);
  }
  assert.ok(attempts[1]>attempts[0]);
});

test('A stage jump restores the band. Tour stops stay pinned and the continuous route visits all five',()=>{
  const timed=create('tour').run;
  assert.equal(destinations.length,12);
  for(const d of destinations){
    const {run:r}=create(d.id);
    assert.equal(r.destination.id,d.id);
    assert.equal(r.order.length,[1,2,3,4,5,5,1][r.chapter]);
    assert.equal(r.friends,r.home?0:Math.min(r.chapter,4));
    assert.equal(r.earned,0);
    assert.ok(r.items().every(o=>!o.done));
    if(d.stop==null)continue;
    advance(timed,d.stop*timed.stopBars*timed.span*4+.1);
    assert.equal(timed.world,tour[d.stop]);
    advance(r,r.stopBars*r.span*4+.1);
    assert.equal(r.world,tour[d.stop]);
  }
});

test('World tour figures reserve a full phrase, accept optional play, and reward completion once',()=>{
  const take=upgraded=>{
    const {run:r,of}=create('tour');
    advance(r,4*r.span+.1);
    assert.equal(r.trace,'arc');
    assert.equal(r.focus.hands.length,0);
    assert.equal(r.tap(0,r.now),false);
    assert.equal(r.buy('echo'),false);
    if(upgraded){r.add(r.target);assert.ok(r.buy('sync'));assert.ok(r.buy('echo'))}
    const before=r.score;
    trace(r);r.traced();
    assert.equal(of('traced').length,1);
    const bonus=r.score-before;
    advance(r,8*r.span+.1);
    assert.equal(r.trace,null);
    assert.ok(r.focus.pickup);
    assert.equal(r.focus.hands.length,0);
    assert.ok(r.rows[9].hands.length);
    return bonus;
  };
  assert.equal(take(true),2*take(false));
});

test('Random skills only claim compatible notes. Stronger ranks preserve earlier activations',()=>{
  const effects=new Set();
  for(const id of ['room','school','club','stage','tour']){
    const {run:r}=create(id);
    for(let i=8;i<104;i++){
      let previous=false;
      for(const level of [1,2,3]){
        r.lv=level;
        const c=r.cell(i),claimed=new Set();
        if(c.type)effects.add(c.type);
        if(c.type==='link')assert.equal(c.lanes[c.lead].length,6);
        if(c.type==='swipe'||c.type==='hold')assert.equal(c.hands.length,1);
        for(const head of c.hands){
          assert.equal(head.group[0],head);
          for(const n of head.group){
            assert.equal(n.row,i);
            assert.equal(n.lane,head.lane);
            assert.ok(!claimed.has(n));
            claimed.add(n);
          }
        }
        for(const n of c.notes)assert.equal(claimed.has(n),['hand','link'].includes(n.owner));
        if(id==='tour')break;
        const triggered=[c.type==='link',c.notes.some(n=>n.gold),c.type==='swipe',c.type==='hold'][r.chapter];
        if(previous)assert.ok(triggered);
        previous=triggered;
      }
    }
  }
  for(const type of ['link','gold','swipe','hold'])assert.ok(effects.has(type));
});

test('Each peak resolves into an automatic phrase, then waits for an explicit stage expansion',()=>{
  const {run:r,of}=create();
  const peaks=new Set(),rests=new Set();
  for(let tick=0;tick<15000&&!r.finale;tick++){
    r.tick(tick/10);
    if(r.finale)break;
    if(r.offer)assert.ok(r.recruit());
    for(const item of r.items())if(!item.done&&!item.locked&&r.applause>=item.price)assert.ok(r.buy(item.id));
    if(r.focus.mode==='peak')peaks.add(r.chapter);
    if(r.focus.mode==='rest'){
      assert.ok(peaks.has(r.chapter));
      assert.equal(r.focus.hands.length,0);
      rests.add(r.chapter);
    }
    if(r.ready){
      assert.ok(rests.has(r.chapter));
      assert.equal(r.mastery,1);
      assert.equal(r.owned.size,5);
      assert.ok(r.expand());
      assert.equal(r.expand(),false);
    }
  }
  assert.equal(peaks.size,5);
  assert.equal(rests.size,5);
  assert.equal(of('recruit').length,4);
  assert.deepEqual(of('chapter'),[1,2,3,4,5]);
});

test('Conducting follows arc, wave, triangle and a closed five-point star. Farewells lead to one piano',()=>{
  const {run:r,of}=create('hall');
  r.tick(0);
  for(const kind of gestures){
    assert.equal(r.trace,kind);
    advance(r,r.now+5);
    assert.equal(r.trace,kind);
    assert.equal(r.tap(0,r.now),false);
    trace(r);
    assert.equal(r.connected,counts[kind]);
    assert.ok(r.traceDone);
    advance(r,r.now+1.9);
  }
  assert.deepEqual(of('traced'),['arc','wave','triangle','star']);
  for(let i=1;i<=4;i++){
    advance(r,r.finishedAt+2.1+i*1.5);
    assert.equal(r.farewell,i);
  }
  advance(r,r.finishedAt+13);
  assert.equal(r.home,true);
  assert.equal(r.friends,0);
  assert.deepEqual(r.order,[0]);
});

test('The final home note waits for the player, rings once, and cannot earn applause',()=>{
  const {run:r,of}=create('home');
  advance(r,24*r.span+10);
  assert.equal(of('sound').length,41);
  assert.equal(r.waiting,true);
  assert.equal(r.done,false);
  assert.equal(r.tap(2,r.now),false);
  assert.equal(r.tap(0,r.now),true);
  assert.equal(r.tap(0,r.now),false);
  assert.equal(of('last').length,1);
  assert.equal(of('last')[0].midi,60);
  assert.equal(r.score,0);
  advance(r,r.now+6);
  assert.ok(r.done);
  assert.equal(of('done').length,1);
});

test('Shopping covers a note already paid inside its hit window and gives two beats to resume',()=>{
  for(const buy of ['gain','book','cancel','recruit']){
    const {run:r}=create('school');
    r.add(r.target);
    r.tap(0,0);r.tap(0,r.interval);
    advance(r,r.span+.022);
    assert.equal(r.combo,2);
    assert.ok(r.focus.hands[0].paid);
    if(buy==='recruit'){
      r.guestAt=r.now;
      assert.ok(r.recruit());
    }else{
      r.shop(true);
      const points=r.score;
      advance(r,r.now+7.35);
      assert.equal(r.combo,2);
      assert.ok(r.score>points);
      assert.equal(r.tap(0,r.now),false);
      if(buy==='gain')assert.ok(r.buy(buy));
      if(buy==='book')assert.ok(r.buyBook());
      r.shop(false);
    }
    assert.ok(r.coverUntil>=r.now+r.span-1e-7);
    advance(r,r.coverUntil-.01);
    assert.equal(r.combo,2);
    const first=r.visible.flatMap(x=>x.hands).find(n=>n.time>=r.coverUntil-1e-6);
    assert.ok(r.tap(first.lane,first.time));
    assert.ok(r.combo>2);
    advance(r,r.now+2*r.interval);
    assert.equal(r.combo,0);
  }
});

test('Three voluntary score purchases per venue switch on unheard phrases only, with higher density and returns',()=>{
  for(const id of ['room','school','club','stage','tour']){
    const {run:r,of}=create(id);
    advance(r,r.interval*2);
    assert.equal(r.buyBook(),false);
    r.add(3*r.target);
    for(let i=1;i<=3;i++){
      const b=r.nextBook,cash=r.applause;
      assert.equal(b.level,i);assert.ok(b.density>b.from);
      const old=r.visible.flatMap(c=>c.notes);
      const state=old.map(n=>[n.midi,n.time,n.value,n.owner,n.edition]);
      const expected=Math.ceil(r.nextBuild/4);
      const before=r.manual;
      assert.ok(r.buyBook());assert.equal(r.applause,cash-b.price);
      assert.equal(r.pending.at,expected);
      assert.equal(r.buyBook(),false);assert.equal(r.owned.size,0);
      advance(r,expected*4*r.span-.02);
      assert.deepEqual(old.map(n=>[n.midi,n.time,n.value,n.owner,n.edition]),state);
      assert.equal(r.edition,i-1);
      advance(r,expected*4*r.span+.02);
      assert.equal(r.edition,i);
      assert.equal(r.title,b.name);
      assert.equal(r.focus.edition,i);
      assert.ok(r.manual>before);
      assert.ok(r.focus.notes.every(n=>n.value>=r.unit));
    }
    assert.equal(of('edition').length,3);
    assert.equal(r.buyBook(),false);assert.equal(r.nextBook,null);
  }
});

test('Campus six-note responses take 6, 3, 2, then 1 touch. All six count and sound once',()=>{
  const runs=[0,1,2,3].map(level=>{
    const {run:r,of}=create('school');
    r.lv=level;r.add(r.target);r.buyBook();
    const row=4*r.pending.at+1;
    advance(r,row*r.span-.05);
    const cell=r.rows[row],lane=cell.lead;
    const part=cell.lanes[lane];
    assert.equal(part.length,6);
    const points=r.score;
    for(const p of part){
      if(p.owner==='hand')assert.ok(r.tap(p.lane,p.time));
      else r.tick(p.time);
    }
    assert.equal(r.combo,6);
    const heard=of('sound').filter(n=>n.row===row&&n.lane===lane);
    assert.deepEqual(heard,part);
    assert.ok(part.every(n=>n.paid&&n.covered));
    return {hands:cell.hands.length,notes:heard.map(n=>[n.time,n.midi]),earned:r.score-points};
  });
  assert.deepEqual(runs.map(x=>x.hands),[6,3,2,1]);
  for(const run of runs){
    assert.deepEqual(run.notes,runs[0].notes);
    assert.equal(run.earned,runs[0].earned);
  }
});

test('Festival accepts free taps for eight beats, keeps the combo, then previews the way back',()=>{
  const {run:r,of}=create('school');
  advance(r,32.05*r.interval);
  assert.equal(r.eventPhase,'intro');
  advance(r,38*r.interval);
  r.combo=13;
  advance(r,40.1*r.interval);
  assert.equal(r.eventPhase,'encore');
  assert.equal(r.focus.hands.length,0);
  const before=r.score;
  for(let i=0;i<10;i++){
    const t=(40.1+i*.41)*r.interval;
    advance(r,t);
    const paid=r.score;
    assert.ok(r.tap(i%2,t));
    assert.equal(r.tap(i%2,t),false);
    assert.equal(r.score-paid,r.cheerValue);
  }
  assert.equal(r.eventHits,10);
  assert.equal(r.eventEarned,r.cheerValue*10);
  assert.ok(r.score>before+r.eventEarned);
  assert.equal(of('cheer').length,10);
  advance(r,49*r.interval);
  assert.equal(r.eventPhase,'outro');
  assert.equal(r.tap(0,r.now),false);
  advance(r,53*r.interval);
  assert.equal(r.combo,13);
  assert.ok(r.visible.some(c=>c.hands.length&&c.when>r.now));
  advance(r,56.01*r.interval);
  assert.equal(r.eventPhase,'');
  assert.equal(r.combo,13);
  advance(r,14*8*r.interval+.02);
  assert.equal(r.eventPhase,'intro');
  assert.equal(r.eventHits,0);
});

test('Buying a score before the festival does not wait through the festival or cancel it',()=>{
  const {run:r}=create('school');
  advance(r,26*r.interval);
  r.add(r.target);
  assert.ok(r.buyBook());
  assert.equal(r.pending.at,4);
  advance(r,32*r.interval+.02);
  assert.equal(r.edition,1);
  assert.equal(r.eventPhase,'intro');
  advance(r,40*r.interval+.02);
  assert.ok(r.focus.notes.every(n=>n.edition===1&&n.eventType==='encore'));
  assert.ok(r.buyBook());
  advance(r,48*r.interval+.02);
  assert.equal(r.edition,2);
  assert.equal(r.eventPhase,'outro');
});

test('Tours never ask for a figure during an encore. No festival or paid score in the last two scenes',()=>{
  for(const id of ['tour','greece']){
    const {run:r}=create(id);
    const active=new Set();
    for(let i=0;i<26*8;i++){
      advance(r,(i+.1)*r.interval);
      if(!r.eventPhase)continue;
      assert.equal(r.trace,null);
      assert.equal(r.focus.mode,r.eventPhase);
      active.add(r.eventStart);
    }
    assert.equal(active.size,3);
  }
  for(const id of ['hall','home']){
    const {run:r}=create(id);
    assert.equal(r.nextBook,null);
    advance(r,85);
    assert.equal(r.eventPhase,'');
  }
});
