// Staff and musicians share a stage coordinate system. A note's x never changes.
globalThis.StellarRoll=(()=>{
  'use strict';
  const el=id=>document.getElementById(id),canvas=el('sheet'),g=canvas.getContext('2d');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const dark='#201532',gold='#ffd869',mint='#80f4d8',white='#fffdec';
  const {fmt}=StellarScore;
  const clamp=x=>Math.max(0,Math.min(1,x));
  const flash=[],earn=[],hit=[];
  let L=null,game=null;
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight,k=Math.min(2,devicePixelRatio||1);
    if(!w||!h)return;
    canvas.width=Math.round(w*k);canvas.height=Math.round(h*k);
    g.setTransform(k,0,0,k,0,0);g.lineJoin='round';g.lineCap='round';
    const r=game,order=r?.order||[0],n=order.length;
    const shelf=el('keys'),sw=Math.min(.94*w,n===1?356:n*162);
    shelf.style.maxWidth=sw+'px';
    const keys=Array.from(shelf.children),x=[];
    order.forEach((lane,i)=>x[lane]=w/2+((i+.5)/n-.5)*sw);
    const gap=sw/n,scale=Math.min(h*.0052,n===1?w/142:n===2?gap/110:gap/73);
    const unit=Math.max(.63,scale);
    const feet=h*(r?.home ? .81 : .766);
    const floor=Math.round(feet-55*unit-Math.min(h*.023,14));
    const top=Math.round(Math.min(floor*.37,Math.max(62,h*.145)));
    const span=floor-top,wide=Math.max(32,Math.min(gap*.76,Math.max(60,h*.137)));
    const guestScale=Math.min(1.09,Math.max(.63,1.56/unit));
    L={w,h,keys,x,unit,feet,floor,top,span,wide,gap,guestScale,
      guestX:n<=2?Math.min(w-49,x[n===1?0:1]+(n===1?49*unit:gap*.36)):w-Math.max(57,(w-sw)/2+gap*.08),
      guestY:h*(n<2?.82:.914)};
  }
  const ro=new ResizeObserver(resize);ro.observe(canvas);
  function reset(run){game=run;flash.length=earn.length=hit.length=0;resize()}
  function light(lane,t,value=0,manual=false){
    if(!manual&&hit[lane]>t-.12)return;
    flash[lane]={t,manual};if(manual)hit[lane]=t;
    if(value)earn[lane]={t,value,manual};
  }
  function line(x,y,x2,y2,width,col){
    g.strokeStyle=col;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke();
  }
  function dot(x,y,r,col){
    g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
  }
  function sparkle(x,y,r,col){
    g.fillStyle=col;g.fillRect(x-r,y-r*.18,2*r,.36*r);g.fillRect(x-r*.18,y-r,.36*r,2*r);
  }
  function star(x,y,r){
    g.beginPath();for(let i=0;i<10;i++){
      const a=i*Math.PI/5,t=i%2?r*.53:r;
      g.lineTo(x+Math.sin(a)*t,y-Math.cos(a)*t);
    }
    g.closePath();g.lineWidth=3;g.strokeStyle=dark;g.stroke();g.fillStyle='#ffab34';g.fill();
    sparkle(x,y,r*.57,white);
  }
  function note(x,y,r,n){
    const manual=n.owner==='hand';
    if(!manual){
      const color=n.owner==='friend'?mint:white;
      dot(x,y,r*.64,dark);dot(x,y,r*.47,color);dot(x,y,r*.2,n.covered?'#fff':'#46375b');
      return;
    }
    if(n.gold){star(x,y,r*1.4);return}
    const tint=n.type==='hold'?'#ffc9fc':gold;
    // Pixel eighth note, with its head centred on the actual onset.
    const s=r/10;
    g.save();g.translate(x,y);g.scale(s,s);
    g.beginPath();
    for(const [a,b] of [[-8,-5],[-5,-5],[-5,-7],[3,-7],[3,-17],[7,-17],[7,-15],[12,-15],[12,-12],[15,-12],[15,-6],[12,-6],[12,-9],[7,-9],[7,3],[4,3],[4,6],[-5,6],[-5,4],[-8,4]])g.lineTo(a,b);
    g.closePath();g.lineWidth=4;g.strokeStyle=dark;g.stroke();g.fillStyle=tint;g.fill();
    g.fillStyle='#ffffcf';g.fillRect(-5,-4,7,3);g.fillRect(3,-16,2,8);
    g.restore();
  }
  function label(x,y,t,color,size){
    g.font=size+'px Pixel,sans-serif';g.textAlign='center';g.textBaseline='middle';
    const width=g.measureText(t).width+12;
    x=Math.max(width/2+3,Math.min(L.w-width/2-3,x));
    g.fillStyle='#19142cee';g.beginPath();g.roundRect(x-width/2,y-size*.69,width,size*1.36,4);g.fill();
    g.fillStyle=color;g.fillText(t,x,y);
  }
  function frame(r){
    if(!L)return;
    const {x,w,h,floor,top,wide,span,keys}=L;
    g.clearRect(0,0,w,h);
    if(!r||r.finale||r.trace||r.done||Number.isFinite(r.lastAt))return;
    const now=r.now,rows=r.visible.filter(Boolean),b=r.beat;
    if(r.eventPhase==='encore'||r.eventPhase==='intro'&&r.eventBeat>=4||r.eventPhase==='outro'&&r.eventBeat<4){
      r.order.forEach((lane,i)=>{
        const key=keys[i];if(!key)return;
        key.classList.toggle('on',now-(hit[lane]??-5)<.14);
        key.classList.remove('lit','hold');
      });
      return;
    }
    const preview=Math.min(4,Math.max(2.5,span/68));
    const dy=span/preview,speed=dy/r.interval;
    const radius=Math.max(5.5,Math.min(13,wide*.23,dy*.197));
    const yAt=n=>floor+(now-n.time)*speed;
    const pulse=motion.matches?0:1-clamp((b-Math.floor(b))*3);
    const hot=[];
    const shade=g.createLinearGradient(0,top,0,floor+9);
    shade.addColorStop(0,'#120b2600');shade.addColorStop(.12,'#160e35aa');
    shade.addColorStop(.89,'#191339aa');shade.addColorStop(1,'#16112cdb');
    for(const [i,lane] of r.order.entries()){
      const mid=x[lane],l=mid-wide*.5;
      g.fillStyle=shade;g.fillRect(l,top,wide,span+8);
      for(const d of [-1,1])line(mid+d*wide/2,top+span*.12,mid+d*wide/2,floor,1,'#e0d6ff4d');
      for(let k=Math.ceil(b);k<=b+preview;k++){
        const y=floor-(k-b)*dy;
        line(l+2,y,l+wide-2,y,k%4===0?1.9:1,k%2===0?'#f1cfff4f':'#f1cfff30');
      }
      const f=flash[lane],power=f?1-clamp((now-f.t)/.32):0;
      const color=power&& !f.manual?mint:gold;
      line(l-3,floor,l+wide+3,floor,7+power*4,dark);
      line(l-3,floor,l+wide+3,floor,2+pulse*1.9+power*2,color);
      for(const d of [-1,1]){
        const sx=mid+d*(wide/2+2);
        sparkle(sx,floor,5+3*pulse,white);
        if(power&&!motion.matches){
          for(let a=0;a<3;a++){
            const q=1-power;
            sparkle(sx+d*q*(a*11-5),floor-(a*17+13)*q,power*5,color);
          }
        }
      }
      if(power)dot(mid,floor,power*18,'#ffedaf77');
      const pay=earn[lane];
      if(pay&&now-pay.t<.48){
        const t=clamp((now-pay.t)/.48),p=pay.manual;
        g.globalAlpha=1-t*t;
        label(mid,floor+20+t*14,'+'+fmt(pay.value),p?gold:mint,Math.min(p?19:15,wide*(pay.value>999?.205:.31)));
        g.globalAlpha=1;
      }
      const key=keys[i];
      if(key){
        key.classList.toggle('on',now-(hit[lane]??-5)<.14);
        key.classList.toggle('hold',r.activeHold?.lane===lane||r.sweep?.to===lane);
      }
    }
    g.save();g.beginPath();g.rect(0,top-9,w,span+26);g.clip();
    for(const cell of rows){
      for(const n of cell.hands){
        if(n.group.length<2)continue;
        const y1=Math.min(floor,yAt(n)),y2=yAt(n.group.at(-1)),cx=x[n.lane];
        if(y2>floor+5||y1<top)continue;
        const sustain=n.type==='hold',sweep=n.type==='swipe';
        const color=sustain?'#fcbdff':sweep?'#a0edff':'#fff3b5';
        line(cx,y1,cx,y2,sustain?11:4,dark);line(cx,y1,cx,y2,sustain?7:2,color);
        if(sweep&&(!n.hit||r.sweep===n)){
          const tx=x[n.to],d=Math.sign(tx-cx),cy=Math.min(floor-4,y1);
          for(const [size,tint] of [[7,dark],[3,color]]){
            line(cx,cy,tx,cy,size,tint);
            for(const i of [-1,1])line(tx,cy,tx-10*d,cy+i*7,size,tint);
          }
        }
      }
      for(const n of cell.notes){
        if(n.hit||n.skipped||n.final&&r.waiting)continue;
        const time=n.time-now,hand=n.owner==='hand';
        const y=hand&&-time<n.tolerance?Math.min(floor,yAt(n)):yAt(n);
        if(y<top-6||y>floor+5)continue;
        const cx=x[n.lane],ready=hand&&Math.abs(time)<=n.tolerance;
        if(ready){hot[n.lane]=true;dot(cx,y,radius*1.5,'#ffec9599')}
        const r1=n.duration<.3?Math.min(radius,dy*.13):radius;
        g.globalAlpha=clamp((y-top+10)/22)*(hand||n.owner==='link'?1:.83);
        note(cx,y,r1,n);g.globalAlpha=1;
      }
    }
    g.restore();
    if(r.waiting){
      const a=motion.matches?1:1+Math.cos(now*4)*.1;
      dot(x[0],floor,19*a,'#fcd05666');note(x[0],floor,13*a,{owner:'hand'});hot[0]=true;
    }
    r.order.forEach((lane,i)=>keys[i]?.classList.toggle('lit',!!hot[lane]));
    const cue=rows.find(c=>c.type&&c.when-now>0&&c.when-now<r.interval*preview);
    if(cue){
      const text=cue.type==='assist'?cue.lanes[cue.lead].length+' 音按 '+cue.hands.length+' 下':
        cue.type==='link'?'重奏 ×'+cue.hands[0].group.length:
        {hold:'长按',swipe:'扫弦',gold:'金星',reply:'接奏'}[cue.type];
      label(x[cue.lead],top-6,text,cue.type==='gold'?gold:mint,Math.max(11,Math.min(wide*.27,15)));
    }
  }
  return {frame,resize,reset,light,get layout(){return L}};
})();
