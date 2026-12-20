'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('../src/band-chart.js');
const {make,measure}=BandChart;
const hand=notes=>notes.filter(n=>n.owner==='hand');
const key=({lane,at})=>lane+'@'+at;
const full=[4,4,4,4,4];
const samples=[
  ['room',[0,-1,-1,-1,-1]],['room',[2,1,-1,-1,-1]],
  ['school',[2,1,-1,-1,-1]],['school',[3,4,2,-1,-1]],
  ['club',[3,4,2,-1,-1]],['community',[3,4,3,-1,-1]],
  ['community',[3,4,3,1,-1]],['stage',[3,4,4,2,-1]],
  ['world',[3,4,4,2,-1]],['world',[4,4,4,2,1]],['world',[4,4,-1,4,3]],
  ['world',full],['cosmos',full]
];
const series=(song,levels,variation=0,count=16)=>Array.from({length:count},(_,index)=>
  make({song,levels,index,variation,absence:song==='world'&&levels[2]<0}));
const sum=rows=>rows.reduce((total,row)=>total+row.length,0);

test('The attic starts with one attack, then two and four, with the tune still present',()=>{
  const rows=series('room',[0,-1,-1,-1,-1],0,3);
  assert.deepEqual(rows.map(row=>hand(row).length),[1,2,4]);
  for(const row of rows){
    assert.deepEqual(row.map(n=>n.at),[0,1,2,3,4,5,6]);
    assert.ok(row.every(n=>n.kind==='tap'&&n.lane===0&&n.owner!=='partner'));
  }
});

test('Eight-beat score is deterministic, covers all active keys and leaves room to finish gestures',()=>{
  for(const [song,levels] of samples){
    for(let variation=0;variation<(song==='cosmos'?3:4);variation++){
      const rows=series(song,levels,variation,32);
      assert.deepEqual(rows,series(song,levels,variation,32));
      for(const notes of rows){
        const hands=hand(notes);
        assert.deepEqual([...new Set(hands.map(n=>n.lane))].sort(),levels.flatMap((v,i)=>v>=0?[i]:[]));
        assert.equal(new Set(notes.map(key)).size,notes.length);
        const groups=new Map();
        for(const n of notes){
          assert.ok(n.at>=0&&n.at<8&&n.at+n.length<=8);
          assert.ok(levels[n.lane]>=0&&levels[n.to]>=0&&levels[n.helper]>=0);
          assert.ok(['hand','link','partner'].includes(n.owner));
          if(n.owner==='link')assert.ok(hands.some(p=>p.at===n.anchor&&p.lane===n.lane&&p.at<n.at));
          if(n.kind==='swipe')assert.equal(Math.abs(n.to-n.lane),1);
          if(n.kind==='tap')assert.equal(n.length,0);
          else assert.ok(n.length>0);
        }
        for(const [i,n] of hands.entries()){
          groups.set(n.at,1+(groups.get(n.at)||0));
          if(!i)continue;
          const prev=hands[i-1];
          assert.ok(n.at>=prev.at+prev.length);
          if(n.at!==prev.at)assert.ok(n.at-prev.at>=1/3-1e-8);
          else assert.equal(n.kind,'tap');
        }
        assert.ok(Math.max(...groups.values())<=2);
      }
    }
  }
});

test('Campus adds chords, club adds holds and guitar adds a sweep without dropping its plucks',()=>{
  const scenes=samples.slice(0,8).map(([song,levels])=>series(song,levels));
  const pair=rows=>rows.some(row=>hand(row).some((n,i,all)=>i&&all[i-1].at===n.at));
  assert.equal(pair(scenes[1]),false);
  assert.equal(pair(scenes[2]),true);
  assert.ok(scenes.slice(0,4).flat(2).every(n=>n.kind==='tap'));
  assert.ok(scenes[4].flat().some(n=>n.kind==='hold'));
  assert.ok(!scenes.slice(0,6).flat(2).some(n=>n.kind==='swipe'));
  for(const notes of scenes[6]){
    for(const swipe of notes.filter(n=>n.kind==='swipe')){
      const linked=notes.filter(n=>n.anchor===swipe.at&&n.lane===3);
      assert.ok(linked.length>=2);
    }
  }
  assert.ok(scenes[6].flat().some(n=>n.kind==='swipe'));
});

test('Upgrades simplify the same score. Each trained role removes work without adding attacks',()=>{
  for(const [song,start,finish] of [
    ['room',[0,-1,-1,-1,-1],[2,-1,-1,-1,-1]],
    ['school',[2,1,1,-1,-1],[3,4,2,-1,-1]],
    ['club',[3,4,2,-1,-1],[3,4,3,-1,-1]],
    ['community',[3,4,3,1,-1],[3,4,3,2,-1]],
    ['stage',[3,4,3,2,-1],[3,4,4,2,-1]],
    ['world',[3,4,4,2,1],full]
  ]){
    const levels=start.slice();
    for(let lane=0;lane<5;lane++)while(levels[lane]<finish[lane]){
      const next=levels.slice();next[lane]++;
      let saved=0;
      for(let v=0;v<4;v++){
        const before=series(song,levels,v),after=series(song,next,v);
        for(const [i,notes] of before.entries()){
          const oldHand=new Set(hand(notes).map(key));
          assert.deepEqual(after[i].map(key),notes.map(key));
          const current=hand(after[i]);
          assert.ok(current.every(n=>oldHand.has(key(n))));
          saved+=oldHand.size-current.length;
        }
      }
      assert.ok(saved>0,song+' role '+lane+' level '+next[lane]);
      levels[lane]++;
    }
  }
});

test('Late score grows behind the same keys and each sprint is followed by a quieter phrase',()=>{
  const voices=[3,4,4,2,-1];
  const rows=series('stage',voices,3);
  const counts=rows.map(row=>hand(row).length);
  assert.ok(sum(rows)/rows.length>35&&sum(rows)/rows.length<50);
  assert.ok(Math.max(...counts)>=14&&Math.max(...counts)<=18);
  for(const i of [2,6,10,14])assert.ok(counts[i+1]<=counts[i]/2);
  assert.ok(sum(rows)>sum(series('stage',voices,0)));
  assert.notDeepEqual(rows[0].map(key),rows[8].map(key));
});

test('The missing bass leaves a real gap at the same moments. It never shifts its burden to another key',()=>{
  for(let index=0;index<32;index++)for(let variation=0;variation<4;variation++){
    const args={song:'world',index,variation};
    const band=make({...args,levels:full});
    const absent=make({...args,levels:[4,4,-1,4,4],absence:true});
    const capture=n=>[key(n),n.owner,n.kind];
    assert.deepEqual(absent.map(capture),band.filter(n=>n.lane!==2).map(capture));
    assert.ok(absent.every(n=>n.to!==2&&n.helper!==2));
    assert.ok(band.some(n=>n.lane===2&&n.at===0));
  }
});

test('The same ensemble plays through interludes and conducting. All three teaching sections remain playable',()=>{
  const phases=[0,1,2,3].map(v=>series('cosmos',full,v));
  const targets=phases.map(rows=>sum(rows.map(hand)));
  assert.ok(targets[0]>targets[1]&&targets[1]>targets[2]&&targets[2]>0);
  assert.equal(targets[3],0);
  for(const rows of phases)assert.deepEqual(rows.map(r=>r.map(key)),phases[0].map(r=>r.map(key)));
  for(const [song,levels] of samples){
    const phrase=make({song,levels,index:2,solo:true});
    assert.ok(phrase.length&&phrase.every(n=>n.owner==='partner'));
    assert.equal(measure(phrase,.6).hand,0);
  }
});

test('Familiar rhythm weights count pair, timing, syncopation, division changes and holds exactly once',()=>{
  const tap=(at,lane=0)=>({at,lane,kind:'tap',owner:'hand'});
  const measureHand=(...notes)=>measure(notes,.5).hand;
  assert.equal(measureHand(tap(0)),1);
  assert.equal(measureHand(tap(0),tap(0,1)),2.5);
  assert.equal(measureHand(tap(0),tap(.5)),2);
  assert.equal(measureHand(tap(0),tap(1/3)),2.5);
  assert.equal(measureHand(tap(0),tap(1/3,1)),2);
  assert.equal(measureHand(tap(.5)),1.5);
  assert.equal(measureHand(tap(0),tap(.5),tap(1),tap(1+1/3,1)),5);
  assert.equal(measureHand({...tap(0),kind:'hold'}),2);
  assert.deepEqual(measure([tap(0),{...tap(1),owner:'partner'},{...tap(2),owner:'link'}],.5),{raw:3,hand:1});
});
