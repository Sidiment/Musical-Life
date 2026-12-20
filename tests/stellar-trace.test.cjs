'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const vm=require('node:vm');
const {readFileSync}=require('node:fs');
const script=new vm.Script(readFileSync(require.resolve('../src/stellar-trace.js'),'utf8'));

function scene(){
  const events=[],nodes=[],ends=[];
  let resize,captured=null;
  const g=new Proxy({},{
    get:(t,p)=>Object.hasOwn(t,p)?t[p]:()=>({addColorStop(){}})
  });
  const canvas={
    clientWidth:390,clientHeight:844,
    style:{},getContext:()=>g,addEventListener:(key,fn)=>{events[key]=fn},
    hasPointerCapture:id=>captured===id,
    setPointerCapture:id=>captured=id,releasePointerCapture:()=>captured=null,
    getBoundingClientRect:()=>({left:7,top:4,width:canvas.clientWidth,height:canvas.clientHeight})
  };
  const context={window:{devicePixelRatio:2},ResizeObserver:class{
    constructor(fn){resize=fn}
    observe(){}
  }};
  script.runInNewContext(context);
  const trace=new context.StellarTrace(canvas,(n,k)=>nodes.push([n,k]),kind=>ends.push(kind));
  function send(event,p,id=1){
    events[event]({pointerId:id,clientX:p.x+7,clientY:p.y+4,button:0,preventDefault(){}});
  }
  function rotate(w,h){canvas.clientWidth=w;canvas.clientHeight=h;resize()}
  return {trace,nodes,ends,send,rotate};
}

test('Each gesture completes on the last star only and can be retried',()=>{
  const {trace,ends,nodes,send}=scene();
  for(const [kind,count] of Object.entries({arc:3,wave:5,triangle:4,star:6})){
    const prev=nodes.length;
    trace.start(kind);
    assert.equal(trace.points.length,count);
    assert.equal(trace.active,true);
    trace.frame(1);
    trace.points.forEach((p,i)=>{
      assert.equal(trace.index,i);
      send(i?'pointermove':'pointerdown',p);
      trace.frame(300+i*20);
      assert.deepEqual(nodes[i+prev],[i,kind]);
    });
    assert.equal(trace.index,count);
    assert.equal(trace.active,false);
    assert.equal(trace.step(),false);
    for(let i=0;i<140;i++)trace.frame(500+i*18);
  }
  assert.deepEqual(ends,['arc','wave','triangle','star']);
  trace.stop();trace.frame(5000);
  assert.equal(trace.active,false);
  assert.equal(trace.points.length,0);
});

test('Each new lesson extends the same star path and only the finale closes it',()=>{
  const {trace,ends,send}=scene();
  trace.start('star');
  const full=trace.points;
  for(const [kind,count] of [['starLine',2],['starTurn',3],['starHalf',4],['star',6]]){
    trace.start(kind);
    assert.equal(trace.closed,kind==='star');
    assert.deepEqual(trace.points,full.slice(0,count));
    trace.points.forEach((p,i)=>send(i?'pointermove':'pointerdown',p));
    assert.equal(trace.active,false);
    assert.equal(ends.at(-1),kind);
  }
});

test('Fast swipes hit skipped samples. Lifts, resize and other fingers leave progress intact',()=>{
  const {trace,ends,send,rotate}=scene();
  trace.start('wave');
  const [a,b,c]=trace.points;
  send('pointerdown',a);
  send('pointerdown',b,4);send('pointerup',b,4);
  assert.equal(trace.index,1);
  send('pointermove',{x:b.x+.48*(b.x-a.x),y:b.y+.48*(b.y-a.y)});
  assert.equal(trace.index,2);
  send('pointerup',c);
  assert.equal(trace.index,3);
  rotate(844,390);
  assert.equal(trace.index,3);
  assert.ok(trace.points.every(p=>p.y<390*.74&&p.x>15&&p.x<844-15));
  send('pointerdown',trace.points[3]);
  send('pointercancel',trace.points[4]);
  assert.equal(trace.index,4);
  trace.step();
  assert.deepEqual(ends,['wave']);
});

test('An interrupted gesture cannot fire callbacks in the next scene',()=>{
  const {trace,ends,send}=scene();
  trace.start('star');trace.step();trace.step();
  trace.stop();send('pointerdown',{x:0,y:0});
  trace.start('triangle');
  send('pointermove',trace.points[0]);
  assert.equal(trace.index,0);
  for(let i=0;i<6;i++)trace.step();
  assert.deepEqual(ends,['triangle']);
});
