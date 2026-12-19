'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('../src/music.js');
require('../src/voyage-music.js');
require('../src/stellar-music.js');

function capture(){
  const music=new StellarMusic(),notes=[];
  music.tone=(id,midi,t,duration,level)=>notes.push({id,midi,t,duration,level});
  return {music,notes};
}
function part(chapter,rows,edition=0){
  return Array.from({length:rows},(_,r)=>StellarMusic.pitches(chapter,r,0,r%4===3?1:2,edition).pitches).flat();
}

test('The final 42 notes exactly recall the six opening phrases at their original pitch',()=>{
  const a=[60,60,67,67,69,69,67],b=[65,65,64,64,62,62,60],c=[67,67,65,65,64,64,62];
  const expected=[...a,...b,...c,...c,...a,...b];
  assert.deepEqual(part(6,24),expected);
  assert.deepEqual(part(0,24),expected);
  assert.notDeepEqual(part(0,48).slice(42),expected);
});
test('Every edition keeps leads, ornaments and responses in its chord and on their beats',()=>{
  for(let ch=0;ch<7;ch++)for(let level=0;level<=(ch<5?3:0);level++)for(let row=0;row<162;row++){
    const lead=StellarMusic.pitches(ch,row,0,2,level);
    for(let lane=0;lane<5;lane++)for(const size of [1,2,3,4,6]){
      const {pitches,chord,minor}=StellarMusic.pitches(ch,row,lane,size,level);
      assert.equal(pitches.length,size);
      assert.equal(chord,lead.chord);
      assert.equal(minor,lead.minor);
      if(!lane){
        assert.equal(pitches[0],lead.pitches[0]);
        if(size%2===0)assert.equal(pitches[size/2],lead.pitches[1]);
      }
      for(const midi of pitches){
        assert.ok(Number.isInteger(midi)&&midi>=36&&midi<=88);
        assert.ok([0,minor?3:4,7].includes((midi-chord+24)%12),[ch,level,row,lane,size,midi].join('/'));
      }
    }
  }
});
test('Three named scores per chapter change the opening contour and progression, not just transposition',()=>{
  assert.equal(StellarMusic.editions.length,5);
  for(const [ch,names] of StellarMusic.editions.entries()){
    assert.equal(new Set(names).size,3);
    assert.ok(names.every(name=>/^[\p{Script=Han}]{2,5}$/u.test(name)));
    const motifs=new Set(),progressions=new Set();
    for(let level=0;level<=3;level++){
      const phrase=part(ch,4,level);
      motifs.add(phrase.map(m=>m-phrase[0]).join());
      progressions.add(Array.from({length:8},(_,r)=>StellarMusic.pitches(ch,r,0,1,level).chord).join());
    }
    assert.equal(motifs.size,4);
    assert.equal(progressions.size,4);
  }
});
test('The five stops in every tour score have distinct themes and different second passes',()=>{
  const themes=new Set();
  for(let level=0;level<=3;level++){
    const tour=part(4,160,level);
    for(let i=0;i<10;i++)themes.add(tour.slice(28*i,28*(i+1)).join(','));
  }
  assert.equal(themes.size,40);
});
test('The encore pickup follows the live minor harmony and ends before the next beat',()=>{
  const {music,notes}=capture();
  const lead=StellarMusic.pitches(1,0,0,2,2);
  assert.ok(lead.minor);
  const n={chapter:1,edition:2,lane:0,row:0,main:true,...lead,midi:lead.pitches[0],duration:.4};
  music.note(n,1);
  const count=notes.length;
  notes.length=0;
  music.fanfare(1,2);
  assert.ok(notes.length>=3);
  assert.ok(notes.every(note=>note.t>=2&&note.t+note.duration<=2.4));
  assert.deepEqual(new Set(notes.map(note=>(note.midi-lead.chord)%12)),new Set([0,3,7]));
  notes.length=0;
  music.note({...n,eventType:'encore'},3);
  assert.ok(notes.length>count&&notes.some(note=>note.id==='bell'));
  assert.ok(notes.every(note=>note.t===3&&[0,3,7].includes((note.midi-lead.chord)%12)));
});
test('No score purchase or encore can change the conductor and home sequences',()=>{
  for(const chapter of [5,6]){
    assert.deepEqual(part(chapter,48,3),part(chapter,48));
    const {music,notes}=capture();
    const lead=StellarMusic.pitches(chapter,0,0,2);
    const n={chapter,lane:0,row:0,main:true,...lead,midi:lead.pitches[0],duration:.6};
    music.note(n,1);
    const expected=notes.splice(0);
    music.fanfare(chapter,0);
    music.note({...n,edition:1,eventType:'encore'},1);
    assert.deepEqual(notes,expected);
  }
});
test('The companion plays the same written melody in a suitable register',()=>{
  const {music,notes}=capture();
  for(let i=0;i<4;i++){
    const cell=StellarMusic.pitches(i,0,i,1);
    music.note({chapter:i,lane:i,...cell,midi:cell.pitches[0],owner:'friend',duration:.75},i);
    assert.equal(notes[i].id,['violin','cello','guitar','harp'][i]);
    assert.equal((notes[i].midi+24-cell.pitches[0])%12,0);
  }
});
test('Drawing a constellation follows the current harmony, then home has piano alone',()=>{
  const {music,notes}=capture();
  music.note({chapter:5,row:0,lane:0,midi:69,main:true,chord:45,minor:true,duration:.6},1);
  for(let i=0;i<6;i++)music.star(i,'star',i/3+1);
  music.triumph(3);
  assert.ok(notes.length>=20);
  for(const n of notes){
    assert.ok(n.level>0&&n.duration>0&&n.t>=1);
    assert.ok([0,3,7].includes((n.midi-45)%12));
  }
  notes.length=0;
  const n={chapter:6,lane:0,midi:60,chord:48,minor:false,duration:1.5,main:true,owner:'hand'};
  music.note(n,7);music.accent(n,7);music.pulse(0,7,6);
  assert.deepEqual(notes.map(n=>n.id),['piano']);
  assert.equal(music.lastPiano,60);
});
test('The five distinct star vertices each invite one musician, even on a fast swipe',()=>{
  const {music,notes}=capture();
  for(let i=0;i<6;i++)music.star(i,'star',3);
  const voices=notes.filter(n=>n.id!=='bell');
  assert.deepEqual(voices.map(n=>n.id),['piano','violin','cello','guitar','harp','piano']);
  assert.ok(voices.every((n,i)=>i===0||n.t>voices[i-1].t));
  music.triumph(3);
  assert.ok(notes[12].t>voices[5].t);
});
