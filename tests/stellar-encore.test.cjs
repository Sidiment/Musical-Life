'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../src/stellar-encore.js'),'utf8');
const phone={w:390,h:662,feet:507};
const event={chapter:1,eventPhase:'encore',eventBeat:3,eventHits:0};

function stage(reduced=false){
  const ui={matchMedia:()=>({matches:reduced})};
  vm.runInNewContext(source,ui);
  const g={
    clears:0,pixels:[],
    clearRect(){this.clears++;this.pixels=[]},
    fillRect(...args){
      assert.ok(args.every(Number.isFinite));
      this.pixels.push([this.globalAlpha,String(this.fillStyle),...args]);
    },
    createLinearGradient:()=>({addColorStop(){}}),
    beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){}
  };
  const canvas={getContext:()=>g};
  return {show:new ui.StellarEncore(canvas),canvas,g};
}

test('Encore stays idle during normal play and clears when tracing, changing scene or retrying',()=>{
  const {show,canvas,g}=stage();
  show.frame(0,null,null);
  show.frame(1,{chapter:1,eventPhase:''},phone);
  assert.equal(g.clears,0);
  for(let chapter=0;chapter<5;chapter++){
    show.frame(10,{...event,chapter},phone);
    assert.ok(g.pixels.length>0);
    show.frame(20,{...event,chapter,trace:true},phone);
    assert.equal(g.pixels.length,0);
  }
  show.frame(21,event,phone);
  show.frame(22,event,{w:2560,h:1080,feet:827});
  assert.ok(canvas.width<=520);
  show.clear();
  assert.equal(g.pixels.length,0);
  show.frame(24,event,phone);
  show.frame(25,{chapter:5},phone);
  assert.equal(g.pixels.length,0);
});

test('School festival responds to taps, respects paused beats and keeps the low-motion scene still',()=>{
  const {show,g}=stage();
  show.frame(0,event,phone);
  const before=g.pixels.length;
  show.frame(1,{...event,eventHits:1},phone);
  assert.ok(g.pixels.length>before);
  const clears=g.clears;
  show.frame(5000,{...event,eventHits:1},phone);
  assert.equal(g.clears,clears);
  const low=stage(true);
  low.show.frame(100,event,phone);
  const still=low.g.pixels;
  low.show.frame(1000,{...event,eventBeat:6},phone);
  assert.deepEqual(low.g.pixels,still);
});
