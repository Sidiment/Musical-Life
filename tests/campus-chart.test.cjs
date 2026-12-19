'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
for(const file of ['music','voyage-music','stellar-music','campus-music','campus-chart'])require('../src/'+file+'.js');
const {blocks,phrase,arrange,lengths}=CampusChart;
const book=(edition,lv=0,power=false)=>Array.from({length:lengths[edition]},(_,bar)=>phrase(edition,bar,lv,power));
const total=(a,key)=>a.reduce((s,c)=>s+c[key],0);
const average=(a,key)=>total(a,key)/a.length;

test('The twelve basic figures and four extended runs score rhythm. Budget reductions preserve actual onsets',()=>{
  const played=new Set(lengths.flatMap((_,e)=>book(e).flatMap(p=>p.cells.map(c=>c.code))));
  assert.equal(played.size,16);
  assert.deepEqual(played,new Set(Object.keys(blocks)));
  assert.deepEqual(['-','1','2','&','4','a','b','.','3','t','6','~'].map(k=>blocks[k].difficulty),
    [0,1,2,4,4,6,6,5,5,7,10,3]);
  for(const [id,b] of Object.entries(blocks)){
    const full=arrange(id.repeat(4));
    assert.equal(full.rawDifficulty,4*b.difficulty);
    for(const code of b.down){
      assert.ok(blocks[code].difficulty<b.difficulty);
      const c=arrange(id+id+id+id,blocks[code].difficulty*4).cells[0];
      assert.equal(c.code,code);
      assert.ok(c.hand.every(n=>full.cells[0].hand.includes(n)));
    }
  }
  assert.ok(!blocks[2].down.includes('&'));
  assert.ok(!blocks[3].down.includes('t'));
  assert.ok(!blocks[4].down.includes('b'));
  const chant='2&36';
  const versions=[3,5,9,13,21].map(target=>arrange(chant,target));
  for(const p of versions){
    assert.equal(p.rawDifficulty,p.target);
    assert.deepEqual(p.cells.map(c=>c.indices),versions[0].cells.map(c=>c.indices));
  }
});

test('Every full campus part retains both melody pitches, including rests in the playable part',()=>{
  for(let edition=0;edition<4;edition++)for(let bar=0;bar<lengths[edition]*2;bar++){
    const line=phrase(edition,bar);
    assert.equal(line.written,line.cells.reduce((a,c)=>a+c.indices.length,0));
    for(const [i,c] of line.cells.entries()){
      const anchors=CampusMusic.pitches(edition,bar,i,2,0).pitches;
      const voice=CampusMusic.pitches(edition,bar,i,c.grid,0).pitches;
      assert.equal(voice[0],anchors[0]);
      assert.ok(c.indices.includes(0));
      if(c.hold)assert.equal(anchors[0],anchors[1]);
      else {
        const second=c.grid===3?2:c.grid/2;
        assert.ok(c.indices.includes(second));
        assert.equal(voice[second],anchors[1]);
      }
      assert.ok(c.hand.every(i=>c.indices.includes(i)));
      assert.ok(c.indices.every(i=>Number.isInteger(i)&&i>=0&&i<c.grid));
      assert.deepEqual(c.indices,[...new Set(c.indices)].sort((a,b)=>a-b));
    }
  }
});

test('Each book raises the opening, average pressure and climax while leaving a breath every four phrases',()=>{
  assert.deepEqual(lengths,[20,16,16,16]);
  assert.deepEqual(lengths.map((_,e)=>phrase(e,0).taps),[8,20,28,40]);
  assert.deepEqual(lengths.map((_,e)=>phrase(e,0).difficulty),[8,31,50,78]);
  assert.deepEqual(book(1).slice(0,4).map(p=>p.taps),[20,13,24,8]);
  for(let lv=0;lv<=3;lv++)for(const power of [false,true]){
    for(const key of ['difficulty','taps']){
      let prev=0,peak=0;
      for(let e=0;e<4;e++){
        const lines=book(e,lv,power);
        const current=average(lines,key);
        const climax=phrase(e,0,lv,power,'peak')[key];
        assert.ok(current>prev&&climax>peak);
        prev=current;peak=climax;
        for(let b=3;b<lines.length;b+=4){
          assert.ok(['尾奏','间奏'].includes(lines[b].section));
          const high=Math.max(...lines.slice(b-3,b).map(p=>p[key]));
          assert.ok(lines[b][key]<high,[lv,power,e,b,key].join(' '));
        }
      }
    }
  }
});

test('Recruitment splits at most one figure. Skills lighten the same written music without double claims',()=>{
  assert.deepEqual([0,1,2,3].map(lv=>phrase(1,0,lv).taps),[20,16,13,11]);
  assert.deepEqual([0,1,2,3].map(lv=>phrase(2,0,lv).taps),[28,24,20,17]);
  assert.deepEqual([0,1,2,3].map(lv=>phrase(3,0,lv).taps),[40,34,28,24]);
  for(const mode of ['normal','peak'])for(let e=0;e<4;e++)for(let b=0;b<lengths[e];b++){
    const original=phrase(e,b,0,false,mode);
    assert.equal(original.rawDifficulty,original.difficulty);
    for(const power of [false,true]){
      let previous=original;
      for(let lv=0;lv<=3;lv++){
        const p=phrase(e,b,lv,power,mode),without=phrase(e,b,lv,false,mode);
        assert.ok(p.difficulty<=Math.min(previous.difficulty,without.difficulty));
        assert.ok(p.taps<=Math.min(previous.taps,without.taps));
        assert.equal(p.written,original.written);
        assert.equal(p.rawDifficulty,original.difficulty);
        assert.ok(p.cells.filter(c=>c.helper.length).length<=lv);
        assert.equal(p.assists,p.cells.flatMap(c=>c.helper).length);
        assert.ok(p.cells.filter(c=>c.double.length).length<=Number(power));
        for(const [i,c] of p.cells.entries()){
          const old=original.cells[i];
          assert.equal(c.grid,old.grid);
          assert.deepEqual(c.indices,old.indices);
          assert.deepEqual([...c.hand,...c.helper,...c.double].sort((a,b)=>a-b),old.hand);
          assert.equal(c.helper.length*c.double.length,0);
          assert.ok([...c.helper,...c.double].every(n=>c.hand.some(h=>h<n)));
        }
        previous=p;
      }
    }
  }
  const free=phrase(3,0,3,true,'rest');
  assert.equal(free.taps,0);
  assert.equal(free.difficulty,0);
  assert.equal(free.written,phrase(3,0).written);
  assert.deepEqual(free.cells.flatMap(c=>c.double.concat(c.helper)),[]);
});
