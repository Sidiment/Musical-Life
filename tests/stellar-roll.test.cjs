'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
for(const file of ['music','voyage-music','stellar-music','voyage-score','voyage-playtest','stellar-score'])
  require('../src/'+file+'.js');

test('All skill cues, including a completely hands-free answer, render from the same chart',()=>{
  const labels=new Set(),types=new Set();
  const g=new Proxy({
    measureText:s=>({width:s.length*10}),createLinearGradient:()=>({addColorStop(){}}),
    fillText:s=>labels.add(s)
  },{get:(obj,k)=>obj[k]??(()=>{})});
  const canvas={clientWidth:390,clientHeight:661,getContext:()=>g};
  const shelf={style:{},children:[]};
  const ui={StellarScore,document:{getElementById:id=>id==='sheet'?canvas:shelf},
    devicePixelRatio:1,ResizeObserver:class{observe(){}},matchMedia:()=>({matches:false})};
  vm.runInNewContext(fs.readFileSync(require.resolve('../src/stellar-roll.js'),'utf8'),ui);
  for(const id of ['room','school','club','stage','tour','home']){
    const r=new StellarScore.Run({id,seed:34,fast:true});
    ui.StellarRoll.reset(r);
    if(r.chapter<4){r.lv=3;r.showcase=3;r.showUntil=4}
    for(let i=0;i<280;i++){
      r.tick(i*.17);
      ui.StellarRoll.frame(r);
      for(const row of r.visible)if(row?.type)types.add(row.type);
    }
  }
  for(const type of ['link','reply','gold','swipe','hold'])assert.ok(types.has(type),type);
  for(const title of ['接奏','重奏 ×3','扫弦','长按','金星'])assert.ok(labels.has(title),title);
});
