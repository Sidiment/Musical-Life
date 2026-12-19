// Staff and musicians share a stage coordinate system. A note's x never changes.
globalThis.StellarRoll=(()=>{
  'use strict';
  const el=id=>document.getElementById(id),canvas=el('sheet'),g=canvas.getContext('2d');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const dark='#201532',gold='#ffd869',mint='#80f4d8',white='#fffdec';
  const {fmt}=StellarScore;
  const clamp=x=>Math.max(0,Math.min(1,x));
  const flash=[],earn=[],hit=[],introduced=new Set();
  let L=null,game=null,hint=null;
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
  function reset(run){
    game=run;flash.length=earn.length=hit.length=0;introduced.clear();hint=null;resize();
  }
  function light(lane,t,value=0,manual=false,quality='',assist=0){
    // Keep a played note's value visible through the background accompaniment.
    if(!manual&&(hit[lane]>t-(game?.campus ? .35 : .12)||game?.campus&&!value))return;
    flash[lane]={t,manual,quality};if(manual)hit[lane]=t;
    if(value)earn[lane]={t,value,manual,quality,assist};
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
  function diamond(x,y,r,color){
    g.fillStyle=color;
    g.beginPath();g.moveTo(x,y-r);g.lineTo(x+r,y);g.lineTo(x,y+r);g.lineTo(x-r,y);g.closePath();g.fill();
  }
  function note(x,y,r,n){
    const manual=n.owner==='hand';
    if(game?.campus&&!manual){
      if(n.owner==='partner'){
        diamond(x,y,r*.87,dark);diamond(x,y,r*.65,mint);
        diamond(x,y,r*.28,n.covered?white:'#205968');
      }else if(n.owner==='link'){
        dot(x,y,r*.69,dark);dot(x,y,r*.5,white);dot(x,y,r*.21,n.covered?'#ffcb59':'#46375b');
      }else{
        // A soft dash is never a target, even on a dense second part.
        line(x-r*.3,y,x+r*.3,y,Math.max(2,r*.26),'#c3c1e4');
      }
      return;
    }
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
  // Each rail has its own outside margin. Floating payoffs stay clear of both
  // the incoming note column and the musicians immediately below the line.
  function campusReward(mid,pay,now,radius,boosted){
    const {floor,wide,w}=L;
    const manual=pay.manual,precise=manual&&pay.quality==='perfect';
    const age=clamp((now-pay.t)/(manual ? .49 : .31));
    if(age===1)return;
    const left=mid<w/2,room=Math.min(mid,w-mid),pad=Math.max(radius*1.9,Math.min(wide*.53,room-60));
    const size=Math.min(manual?(precise?19:17):13,Math.max(11,room*.165));
    const text='+'+fmt(pay.value),icon=precise?size*.83:0;
    g.save();g.font=size+'px Pixel,sans-serif';g.textAlign='center';g.textBaseline='middle';
    const width=Math.min(room-pad-3,g.measureText(text).width+icon+12);
    const height=size*1.42,dir=left?-1:1;
    const x=mid+dir*(pad+width*.5),y=floor-16-(motion.matches?0:age*12);
    g.globalAlpha=(manual?1:.8)*(1-age*age);
    const tint=pay.assist||!manual?mint:precise?'#fff7b9':gold;
    g.beginPath();g.roundRect(x-width/2,y-height/2,width,height,4);
    g.fillStyle=pay.assist?'#153639fa':boosted&&manual?'#522242f5':'#19142cef';g.fill();
    if(precise){
      g.lineWidth=1.3;g.strokeStyle=pay.assist?mint:boosted?'#ffbf80':gold;g.stroke();
      star(x-width/2+5+icon/2,y,icon*.48);
    }
    g.fillStyle=tint;g.fillText(text,x+icon/2,y,width-icon-7);
    g.restore();
  }
  function campusCue(rows,now,preview,interval){
    const {x,wide,top}=L;
    // Teach a new hand-off once. Thereafter its colour and shape suffice.
    if(top<83)return;
    if(!hint||now-hint.at>interval*4){
      for(const row of rows){
        const block=row.block;
        if(!row.hands.length||!block?.hand.length||row.when<now+interval||row.when>now+preview*interval)continue;
        const helper=block.helper.length>0;
        const count=helper?block.helper.length:block.double.length;
        if(!count)continue;
        const key=(helper?'阿澈':'重奏')+' '+(block.hand.length+count)+'→'+block.hand.length;
        if(introduced.has(key))continue;
        introduced.add(key);hint={text:key,lane:row.lead,at:now,tint:helper?mint:white};break;
      }
    }
    if(hint&&now-hint.at<1.28)label(x[hint.lane],top-9,hint.text,hint.tint,Math.min(15,wide*.22));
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
    const hot=[],help=[];
    const upgraded=r.campus&&r.owned.has('gain'),boosted=r.campus&&r.multiplier>=2;
    if(r.campus)for(const row of rows){
      for(const n of row.notes){
        if(n.owner!=='partner'&&n.owner!=='link')continue;
        const age=now-n.time;
        if(age>=0&&age<.18)help[n.lane]={power:1-age/.18,color:n.owner==='partner'?mint:white};
      }
    }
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
      const f=flash[lane],relay=help[lane],power=relay?.power??(f?1-clamp((now-f.t)/.32):0);
      const perfect=r.campus&&!relay&&power&&f.quality==='perfect';
      const color=relay?.color||(perfect?'#fffcd1':power&&!f.manual?mint:boosted?'#ff9962':gold);
      if(r.campus&&power&&f?.manual&&!relay){
        const reach=perfect?55:33,light=g.createLinearGradient(0,floor-reach,0,floor);
        light.addColorStop(0,color+'00');light.addColorStop(1,color+'70');
        g.globalAlpha=power;g.fillStyle=light;g.fillRect(l,floor-reach,wide,reach);g.globalAlpha=1;
      }
      line(l-3,floor,l+wide+3,floor,7+power*4,dark);
      line(l-3,floor,l+wide+3,floor,2+pulse*1.9+power*2,color);
      for(const d of [-1,1]){
        const sx=mid+d*(wide/2+2);
        if(upgraded)diamond(sx,floor,7+2*pulse,boosted?'#ff8844':'#ed9927');
        sparkle(sx,floor,5+3*pulse,white);
        if(power&&!motion.matches){
          for(let a=0;a<(perfect?5:3);a++){
            const q=1-power;
            sparkle(sx+d*q*(a*11-5),floor-(a*17+13)*q,power*(perfect?6:5),color);
          }
        }
      }
      if(power)dot(mid,floor,power*18,'#ffedaf77');
      const pay=earn[lane];
      if(r.campus&&pay)campusReward(mid,pay,now,radius,boosted);
      else if(pay&&now-pay.t<.48){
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
        const color=r.campus?(n.group[1].owner==='partner'?mint:white):sustain?'#fcbdff':sweep?'#a0edff':'#fff3b5';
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
        if(n.hit||n.skipped||n.final&&r.waiting||r.campus&&(n.tried||n.backing))continue;
        const time=n.time-now,hand=n.owner==='hand';
        const y=hand&&-time<n.tolerance?Math.min(floor,yAt(n)):yAt(n);
        if(y<top-6||y>floor+5)continue;
        const cx=x[n.lane],ready=hand&&Math.abs(time)<=n.tolerance;
        if(ready){hot[n.lane]=true;dot(cx,y,radius*1.5,'#ffec9599')}
        const r1=n.duration<.3?Math.min(radius,dy*.13):radius;
        const opacity=r.campus?(hand||n.owner==='link'||n.owner==='partner'?1:.45):hand||n.owner==='link'?1:.83;
        g.globalAlpha=clamp((y-top+10)/22)*opacity;
        if(r.campus&&n.grid>=8){
          // At twelve subdivisions there is no space for flags. Keep a
          // gold keytop with its centre precisely on the playable instant.
          const half=dy/n.grid;
          if(hand){
            const rw=Math.round(Math.min(18,wide*.21)),rh=Math.max(2,Math.min(7,half*.77));
            const relay=n.group[1]?.owner==='partner';
            g.beginPath();g.roundRect(cx-rw-1,y-rh-1,2*rw+2,2*rh+2,3);
            g.fillStyle=dark;g.fill();
            g.fillStyle=relay?mint:'#ed8f40';g.fillRect(cx-rw,y-rh,2*rw,2*rh);
            g.fillStyle=gold;g.fillRect(cx-rw+3,y-rh,2*rw-6,rh*1.67);
            g.fillStyle='#fff8cd';g.fillRect(cx-rw+3,y-rh,2*rw-6,Math.min(rh,2.5));
          }else note(cx,y,Math.min(r1,half*1.22),n);
        }else note(cx,y,r1,n);
        g.globalAlpha=1;
      }
    }
    g.restore();
    if(r.waiting){
      const a=motion.matches?1:1+Math.cos(now*4)*.1;
      dot(x[0],floor,19*a,'#fcd05666');note(x[0],floor,13*a,{owner:'hand'});hot[0]=true;
    }
    r.order.forEach((lane,i)=>keys[i]?.classList.toggle('lit',!!hot[lane]));
    if(r.campus){campusCue(rows,now,preview,r.interval);return}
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
