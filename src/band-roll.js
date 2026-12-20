// The playable score and the unabridged score share one clock and one set
// of objects. A star, a diamond and a seed are distinguishable without hue.
globalThis.BandRoll=(()=>{
  const $=id=>document.getElementById(id),canvas=$('sheet'),g=canvas.getContext('2d');
  const gold='#ffdb70',ivory='#fffada',mint='#6df9d8',ink='#231634',pink='#ffaeed';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=x=>Math.max(0,Math.min(1,x));
  const round=Math.round;
  let L,cache=null,flashes=[],rewards=[];
  function resize(count=1,home=false){
    const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(devicePixelRatio||1,2);
    if(!w||!h)return;
    const key=[count,w,h,d,home].join(',');
    if(key===cache)return L;
    cache=key;canvas.width=round(w*d);canvas.height=round(h*d);
    g.setTransform(d,0,0,d,0,0);g.lineCap='round';g.lineJoin='round';
    const gap=(w-9)/count,x=Array.from({length:count},(_,i)=>4.5+gap*(i+.5));
    const unit=home?Math.min(h*.005,w/126):Math.max(.52,Math.min(h*.0045,(x[0]-3)/55,count===1?w/141:gap/79));
    const feet=h*(home?.681:.79),rewardSpace=Math.min(23,h*.045);
    const floor=round(feet-54*unit-rewardSpace-9);
    const top=Math.min(floor*.31,Math.max(46,h*.112)),span=floor-top;
    const size=Math.max(28,Math.min(64,gap*.72,h*.113));
    L={w,h,gap,x,unit,feet,top,floor,span,rewardSpace,size,guestX:w-47,guestY:h*.924,guestScale:Math.min(1.5,1.4/unit)};
    return L;
  }
  function clear(){cache=null;flashes=[];rewards=[];g.clearRect(0,0,canvas.width,canvas.height)}
  function stroke(x,y,X,Y,color,width){
    g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();
  }
  function tile(x,y,w,h,c,border){
    x=round(x-w/2);y=round(y-h/2);w=round(w);h=round(h);
    const cut=Math.max(2,round(Math.min(w,h)*.23));
    g.fillStyle=c;g.beginPath();
    g.moveTo(x+cut,y);g.lineTo(x+w-cut,y);g.lineTo(x+w,y+cut);g.lineTo(x+w,y+h-cut);
    g.lineTo(x+w-cut,y+h);g.lineTo(x+cut,y+h);g.lineTo(x,y+h-cut);g.lineTo(x,y+cut);g.closePath();g.fill();
    if(border){g.strokeStyle=border;g.lineWidth=1.7;g.stroke()}
  }
  function diamond(x,y,r,col){
    g.fillStyle=col;g.beginPath();g.moveTo(x,y-r);g.lineTo(x+r,y);g.lineTo(x,y+r);g.lineTo(x-r,y);g.fill();
  }
  function note(x,y,w,n){
    const a=n.kind==='hold',swipe=n.kind==='swipe',s=w*.34;
    tile(x,y+1,w,s+4,ink,ink);
    tile(x,y,w-2,s+2,a?pink:gold,ivory);
    if(swipe){
      const d=Math.sign(n.to-n.lane);
      stroke(x-d*7,y,x+d*7,y,ink,2.6);stroke(x+d*3,y-4,x+d*8,y,ink,2.5);stroke(x+d*3,y+4,x+d*8,y,ink,2.5);
    }else{
      const m=Math.max(2,w*.057);
      g.fillStyle='#5c3045';g.fillRect(round(x-m),round(y-2*m),round(2*m),round(4*m));g.fillRect(round(x-2*m),round(y-m),round(4*m),round(2*m));
    }
  }
  function short(v){
    return v>=1e8?(v/1e8).toFixed(2)+'亿':v>=1e4?(v/1e4).toFixed(v<1e5?2:1)+'万':String(v);
  }
  function earned(n,value,direct,t){
    if(!L)return;
    const color=direct?gold:n.owner==='link'?ivory:mint;
    flashes[n.lane]={t,direct,color};
    const recent=rewards.findLast?.(f=>f.lane===n.lane&&t-f.t<.145&&f.direct===direct);
    if(recent)recent.value+=value;
    else rewards.push({t,lane:n.lane,value,direct,color});
  }
  function frame(r){
    if(!L)return;
    const {w,h,x,gap,top,span,floor,size}=L;
    g.clearRect(0,0,w,h);if(!r?.hasKeys)return;
    const pulse=Math.max(0,1-((r.beat%1+1)%1)*3);
    const depth=Math.max(2.55,Math.min(4.3,span/58));
    const step=span/depth;
    const free=r.plan?.improv;
    const lane=Math.min(gap-5,size*1.5);
    const grd=g.createLinearGradient(0,top,0,floor);
    grd.addColorStop(0,'#150e2a00');grd.addColorStop(.14,'#17102e66');grd.addColorStop(.87,'#1c132f88');grd.addColorStop(1,'#19102fbb');
    for(const [i,cx] of x.entries()){
      if(i===2&&r.away)continue;
      g.fillStyle=grd;g.fillRect(cx-lane/2,top,lane,span);
      stroke(cx,top+12,cx,floor,'#ffefee46',1);
      for(let b=Math.max(0,Math.ceil(r.beat));b<=r.beat+depth;b++){
        const y=floor-step*(b-r.beat);
        stroke(cx-lane*.43,y,cx+lane*.43,y,b%4?'#fbe6f734':'#fff3d688',b%4?1:1.7);
      }
      const f=flashes[i],life=f?clamp(1-(r.now-f.t)/.295):0;
      const tone=free?pink:r.protecting?mint:gold;
      if(life){
        g.globalAlpha=life*.38;
        const halo=g.createLinearGradient(0,floor-43,0,floor);halo.addColorStop(0,f.color+'00');halo.addColorStop(1,f.color);
        g.fillStyle=halo;g.fillRect(cx-lane/2,floor-43,lane,46);g.globalAlpha=1;
      }
      tile(cx,floor,size*1.24,12+2*pulse,life>.5?f.color:'#31223f',tone);
      stroke(cx-size*.48,floor,cx+size*.48,floor,'#fffce5',2);
    }
    g.save();g.beginPath();g.rect(0,top-7,w,span+22);g.clip();
    const next=[];
    for(const p of r.phrases)for(const n of p.notes){
      if(n.judged||x[n.lane]==null||n.lane===2&&r.away)continue;
      const ahead=(n.time-r.now)/r.seconds;
      if(ahead>depth+.18)continue;
      const y=floor-step*Math.max(0,ahead);
      const hand=n.owner==='hand'&&(!n.safe||n.seen);
      if(hand)n.seen=true;
      if(hand)next.push({x:x[n.lane],y,n});
      else{
        const cx=x[n.lane],white=n.owner==='link';
        g.globalAlpha=clamp((y-top+10)/24)*.92;
        if(white){
          const root=floor-step*((p.time+n.anchor*r.seconds-r.now)/r.seconds);
          stroke(cx,y,cx,Math.min(root,floor),'#fff8d980',1.7);
          tile(cx,y,10,9,ivory,ink);
        }else{
          diamond(cx,y,7,ink);diamond(cx,y,5.5,mint);
        }
        g.globalAlpha=1;
      }
    }
    for(const [i,a] of next.entries()){
      const {x:cx,y,n}=a;
      const chord=next[i+1];
      if(chord&&n.time===chord.n.time&&chord.x!==cx){
        stroke(cx,y,chord.x,y,ink,5);stroke(cx,y,chord.x,y,gold,2);
      }
      if(n.kind==='hold'){
        const end=floor-step*Math.max(0,(n.end-r.now)/r.seconds);
        stroke(cx,y,cx,end,ink,19);stroke(cx,y,cx,end,pink,14);stroke(cx,y,cx,end,'#fff6dc',3);
        tile(cx,end,19,9,ivory,'#70274b');
      }
      if(n.kind==='swipe'){
        const target=x[n.to],ey=y-step*n.length;
        stroke(cx,y,target,ey,ink,9);stroke(cx,y,target,ey,gold,5);
        diamond(target,ey,8,gold);diamond(target,ey,4,ink);
      }
    }
    for(const a of next){g.globalAlpha=clamp((a.y-top+13)/18);if(a.n.safe){
      tile(a.x,a.y,size+7,size*.34+10,mint,ink);
      g.globalAlpha*=.76;
    }
    note(a.x,a.y,size,a.n)}
    g.restore();
    rewards=rewards.filter(f=>r.now-f.t<.56);
    for(const f of rewards){
      const dt=(r.now-f.t)/.56,cx=x[f.lane];if(!cx)continue;
      g.globalAlpha=Math.min(1,3*(1-dt))*(f.direct?1:.87);
      g.font=(f.direct?'bold ':'')+Math.min(f.direct?18:13,gap*.21)+'px Pixel, sans-serif';
      g.lineWidth=3;g.textAlign='center';g.strokeStyle='#26172e';g.fillStyle=f.color;
      const label='+'+short(f.value),y=floor+(f.direct?19:23)-(reduced.matches?0:11*dt);
      g.strokeText(label,cx,y);g.fillText(label,cx,y);
      if(!f.direct&&!reduced.matches&&dt<.6){
        const actor=BandStage.player(f.lane);
        if(actor)diamond(cx,floor+dt*1.6*(actor.y-actor.u*42-floor),3.4,mint);
      }
      g.globalAlpha=1;
    }
  }
  function compare(r,p){
    if(!p)return;
    const pair=$('pair');pair.replaceChildren();
    $('barName').textContent=r.venue.name+'　·　'+r.venue.title;
    const done=p.notes.filter(n=>n.owner==='hand');
    const auto=p.notes.filter(n=>n.owner==='partner').length;
    const links=p.notes.length-done.length-auto;
    const count=r.count,rows=BandRun.instruments;
    const details=[];
    for(let v=0;v<count;v++){
      const total=p.notes.filter(n=>n.owner==='partner'&&n.helper===v).length;
      if(total)details.push(BandRun.roles[v]+' '+total);
    }
    for(const raw of [true,false]){
      const head=document.createElement('div');
      head.innerHTML='<span>'+(raw?'完整原谱':'需要亲弹')+'</span><span>'+(raw?p.notes.length+' 音':done.length+' 次')+'　难度 '+(raw?p.budget.raw:p.budget.hand)+'</span>';
      const c=document.createElement('canvas'),ctx=c.getContext('2d');
      const w=360,h=24*count+21;
      c.width=w*2;c.height=h*2;c.style.aspectRatio=w+'/'+h;ctx.scale(2,2);ctx.font='13px Pixel,sans-serif';
      for(let b=0;b<8;b++){
        ctx.fillStyle=b%2?'#362c49':'#443451';ctx.fillRect(56+b*38,20,37,h-20);
        ctx.fillStyle='#dbd3ea';ctx.fillText(b+1,69+38*b,15);
      }
      for(let v=0;v<count;v++){
        ctx.fillStyle='#eee6d9';ctx.fillText(rows[v],0,36+v*24);
      }
      for(const n of p.notes){
        const key=n.owner==='hand';
        if(!raw&&!key)continue;
        const cx=60+n.at*38,y=31+n.lane*24;
        ctx.fillStyle=raw&&!key?n.owner==='link'?ivory:mint:gold;
        if(n.kind==='hold')ctx.fillRect(cx,y-2,n.length*38,4);
        if(n.kind==='swipe'){ctx.strokeStyle=gold;ctx.beginPath();ctx.moveTo(cx,y);ctx.lineTo(cx+n.length*38,31+n.to*24);ctx.stroke()}
        ctx.fillRect(cx-2.5,y-(key?6:4),5,key?12:8);
      }
      pair.append(head,c);
    }
    $('credit').textContent='金色亲弹 '+done.length+'　·　白色连奏 '+links+'　·　青色代奏 '+auto+(details.length?'\n'+details.join('　'):'');
  }
  return {frame,resize,clear,earned,compare,short};
})();
