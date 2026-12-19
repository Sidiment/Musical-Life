'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
for(const file of ['music','voyage-music','stellar-music','campus-music','campus-chart']){
  require('../src/'+file+'.js');
}
const beat=60/84;
const inChord=(pitch,chord,minor)=>[0,minor?3:4,7].includes((pitch-chord+24)%12);
function capture(){
  const music=new CampusMusic(),tones=[];
  music.tone=(id,midi,t,duration,level)=>tones.push({id,midi,t,duration,level});
  return {music,tones};
}
function event(edition,bookBar,cell,grid,index,backing=false){
  const {chord,minor,pitches}=CampusMusic.pitches(edition,bookBar,cell,grid,0);
  const duration=beat*2/grid;
  return {edition,bookBar,row:bookBar*4+cell,grid,index,backing,chord,minor,
    time:index*duration,duration,mode:'normal',midi:backing?chord:pitches[index],
    lane:CampusChart.laneAt(edition,bookBar,cell,grid,index),owner:backing?'auto':'hand'};
}

test('The four campus themes change key, contour, harmony and accompaniment rhythm',()=>{
  const keys=new Set(),contours=new Set(),harmony=new Set(),rhythms=new Set();
  for(let ed=0;ed<4;ed++){
    const cells=Array.from({length:4},(_,i)=>CampusMusic.pitches(ed,0,i,2,0));
    const melody=cells.flatMap(c=>c.pitches);
    keys.add(cells[0].chord);
    contours.add(melody.map(m=>m-melody[0]).join());
    harmony.add(cells.map(c=>c.chord-cells[0].chord).join());
    const {music,tones}=capture();
    for(let i=0;i<8;i++)music.note(event(ed,0,Math.floor(i/2),2,i%2,true),i*beat);
    rhythms.add(tones.map(n=>(n.t/beat).toFixed(3)).join());
    assert.notDeepEqual(melody,Array.from({length:4},(_,i)=>CampusMusic.pitches(ed,8,i,2,0).pitches).flat());
  }
  for(const feature of [keys,contours,harmony,rhythms])assert.equal(feature.size,4);
});

test('Every attack stays in harmony. Subdivisions, repetitions and handovers preserve the written tune',()=>{
  for(const [ed,len] of CampusChart.lengths.entries())for(let bar=0;bar<len;bar++){
    for(const [cell,block] of CampusChart.phrase(ed,bar).cells.entries()){
      const lead=CampusMusic.pitches(ed,bar,cell,2,0);
      assert.deepEqual(lead,CampusMusic.pitches(ed,bar+len,cell,2,1));
      if(block.hold)assert.equal(lead.pitches[0],lead.pitches[1]);
      for(const grid of [1,2,3,4,6,8,12]){
        const {pitches,chord,minor}=CampusMusic.pitches(ed,bar,cell,grid,1);
        assert.equal(pitches.length,grid);
        assert.equal(chord,lead.chord);
        assert.equal(minor,lead.minor);
        assert.equal(pitches[0],lead.pitches[0]);
        if(grid>1)assert.equal(pitches[Math.ceil(grid/2)],lead.pitches[1]);
        for(const p of pitches)assert.ok(inChord(p,chord,minor));
      }
    }
  }
});

test('Bass, response and rapid attacks fit each two-beat cell, including during a peak',()=>{
  const {music,tones}=capture();
  for(const [ed,len] of CampusChart.lengths.entries())for(let bar=0;bar<len;bar++){
    for(const mode of ['normal','peak','rest']){
      const line=CampusChart.phrase(ed,bar,3,true,mode);
      for(const [cell,block] of line.cells.entries()){
        tones.length=0;
        const play=n=>music.note({...n,partner:2,mode},n.time);
        for(const i of block.indices){
          const n=event(ed,bar,cell,block.grid,i);
          if(block.helper.includes(i))n.owner='partner';
          const before=tones.length;
          play(n);
          const front=tones[before];
          assert.equal(front.t,n.time);
          if(n.owner==='partner'){
            assert.equal(front.id,'cello');
            assert.equal(front.midi,n.midi-12);
          }else assert.equal(front.midi,n.midi);
        }
        const bass=event(ed,bar,cell,2,0,true);
        play(bass);play(event(ed,bar,cell,2,1,true));
        for(const t of tones){
          assert.ok(Number.isInteger(t.midi)&&t.midi>=36&&t.midi<=86);
          assert.ok(inChord(t.midi,bass.chord,bass.minor));
          assert.ok(t.t>=0&&t.duration>0&&t.t+t.duration<=2*beat+.00001);
          assert.ok(t.level>0&&t.level<.24);
        }
      }
    }
  }
});
