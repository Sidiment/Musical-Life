'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const vm=require('node:vm'),fs=require('node:fs');
for(const name of ['music','voyage-music','stellar-music','campus-music','voyage-score','voyage-playtest','stellar-score','campus-chart','campus-run'])
  require('../src/'+name+'.js');

function surface(file='campus-roll',width=390,height=674){
  const ops=[];
  const g=new Proxy({
    measureText:t=>({width:t.length*10}),
    createLinearGradient:(...points)=>({points,addColorStop(...args){ops.push(['stop',...args])}})
  },{get:(ctx,key)=>ctx[key]??((...args)=>ops.push([key,...args])),
    set:(ctx,key,val)=>{ops.push(['set',key,val.points??val]);ctx[key]=val;return true}});
  const canvas={clientWidth:width,clientHeight:height,getContext:()=>g};
  const keys={style:{},children:[]};
  const ui={StellarScore,devicePixelRatio:1,ResizeObserver:class{observe(){}},
    document:{getElementById:id=>id==='sheet'?canvas:keys},matchMedia:()=>({matches:false})};
  vm.runInNewContext(fs.readFileSync(require.resolve('../src/'+file+'.js'),'utf8'),ui);
  return {roll:ui.StellarRoll,ops};
}

test('The comparison button keeps the original sheet drawing commands intact',()=>{
  const old=surface('stellar-roll'),next=surface();
  const run=new StellarScore.Run({seed:233,id:'school'});
  run.lv=3;run.showcase=3;
  for(const f of [old,next])f.roll.reset(run);
  for(const t of [0,2.1,4.3,8.35,12,17.4,26.3,34.2]){
    run.tick(t);
    for(const f of [old,next]){
      f.roll.light(1,t-.02,64,true);
      f.roll.light(0,t-.1,15);
      f.roll.frame(run);
    }
    assert.deepEqual(next.ops,old.ops);next.ops.length=old.ops.length=0;
  }
});

test('Partner and doubling have separate visual marks. A silent passage cannot announce an assist',()=>{
  const {roll,ops}=surface();
  const run=new CampusRun({seed:1});
  run.add(10000);run.buyBook();run.lv=2;run.owned.add('double');
  run.tick(8*run.interval+.4);
  roll.reset(run);roll.frame(run);
  assert.ok(ops.some(([op,txt])=>op==='fillText'&&txt==='阿澈 8→4'));
  assert.ok(ops.some(([op,prop,value])=>op==='set'&&prop==='fillStyle'&&value==='#80f4d8'));
  assert.ok(ops.some(([op])=>op==='arc'));
  ops.length=0;
  for(const cell of run.visible)cell.hands=[];
  roll.reset(run);roll.frame(run);
  assert.ok(!ops.some(([op])=>op==='fillText'));
});

test('Perfect-hit values stay beside their own note column and survive accompaniment',()=>{
  for(const [w,h] of [[320,435],[390,674],[844,292],[1280,720]]){
    const {roll,ops}=surface('campus-roll',w,h);
    const run=new CampusRun({seed:1});
    run.owned.add('gain');run.owned.add('combo');run.combo=7;
    run.tick(0);roll.reset(run);
    for(const lane of run.order){
      roll.light(lane,.02,1440,true,'perfect');
      roll.light(lane,.17,4);
    }
    run.tick(.18);roll.frame(run);
    const texts=ops.filter(([op])=>op==='fillText');
    assert.equal(texts.length,2);
    for(const [i,[,value,x,y,maxWidth]] of texts.entries()){
      assert.equal(value,'+1,440');
      assert.ok(maxWidth>0&&x-maxWidth/2>0&&x+maxWidth/2<w);
      assert.ok(y<roll.layout.floor);
      assert.ok(Math.abs(roll.layout.x[i]-x)>maxWidth/2+10);
    }
  }
});
