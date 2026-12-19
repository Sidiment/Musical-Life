// Stage coordinates and the HTML touch targets share the same CSS pixel space.
globalThis.VoyageStage=(()=>{
  'use strict';
  const node=id=>document.getElementById(id);
  const canvas=node('stage'),screen=canvas.getContext('2d');
  const tile=document.createElement('canvas'),art=tile.getContext('2d');
  tile.width=120;tile.height=72;
  const players=Array(5).fill(null);
  const attacks=players.map(()=>[]),departures=Array(4).fill(null);
  const instruments=['violin','cello','guitar','harp'],looks=[3,2,4,1];
  const colors=['#ffe48b','#9affe0','#ffb788','#ffd0ea','#ffefaa'];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=x=>Math.min(1,Math.max(0,x));
  const ease=x=>clamp(x)**2*(3-2*clamp(x));
  const mix=(a,b,t)=>a+(b-a)*t;
  const round=Math.round,pi=Math.PI;
  let w=0,h=0,last=-100,lastChapter=-1,left=0,now=0;

  function resize(){
    w=canvas.clientWidth;h=canvas.clientHeight;
    const d=Math.min(2,window.devicePixelRatio||1);
    canvas.width=round(w*d);canvas.height=round(h*d);
    screen.setTransform(d,0,0,d,0,0);
    screen.imageSmoothingEnabled=false;
    last=-100;
  }
  resize();
  new ResizeObserver(resize).observe(canvas);
  function position(id,x,y,width,height){
    const button=node(id);
    if(!button)return;
    const rect=[round(x-width/2),round(y-height),round(width),round(height)];
    const key=rect.join(',');
    if(button.dataset.rect===key)return;
    button.dataset.rect=key;
    for(const [i,name] of ['left','top','width','height'].entries())button.style[name]=rect[i]+'px';
  }
  // The scheduler can announce a future note before the previous note has decayed.
  function strike(index,t){
    const queue=attacks[index];
    if(!queue||!Number.isFinite(t))return;
    queue.push(t);
    if(queue.length>6)queue.shift();
  }
  function power(index,span=.32){
    let amount=0;
    for(const t of attacks[index])if(t<=now)amount=Math.max(amount,1-(now-t)/span);
    return amount;
  }
  function flare(x,y,r,tint,alpha){
    if(alpha<=.01||r<=0)return;
    const glow=screen.createRadialGradient(x,y,0,x,y,r);
    glow.addColorStop(0,tint);glow.addColorStop(1,tint+'00');
    screen.globalAlpha=alpha;
    screen.fillStyle=glow;
    screen.fillRect(x-r,y-r,r*2,r*2);
    screen.globalAlpha=1;
  }
  function star(x,y,r,color,alpha=1){
    if(r<.4||alpha<=0)return;
    const cx=round(x),cy=round(y),s=round(r),p=Math.max(1,round(s*.34));
    screen.fillStyle=color;screen.globalAlpha=alpha;
    screen.fillRect(cx-s,cy,s*2+p,p);
    screen.fillRect(cx,cy-s,p,s*2+p);
    screen.globalAlpha=1;
  }
  // The organ rises above an open, star-filled orchestra pit. Light on the
  // circular dais echoes the conductor's beat, then settles as the band leaves.
  function starHall(time,twilight,pulse){
    const base=screen.createLinearGradient(0,h*.18,0,h);
    base.addColorStop(0,'#14133300');
    base.addColorStop(.21,'#28184c87');
    base.addColorStop(.45,'#161342');
    base.addColorStop(.60,'#343372');
    base.addColorStop(.74,'#30224e');
    base.addColorStop(1,'#0d0b28');
    screen.fillStyle=base;screen.fillRect(0,0,w,h);
    const size=Math.min(w,h*1.74);
    flare(w*.5,h*.60,.48*size,'#985bf5',.29*twilight);
    for(let i=0;i<130;i++){
      const k=(i*.618+.008*time)%1;
      const y=h*(.49+Math.sin(k*5.3+1.75)*.066+Math.sin(i*17.69)*Math.sin(i*3.61)*.11);
      star(k*w,y,i%11===0?1.8:.65,i%3===1?'#e3a3ff':'#94e9ff',(.32+.23*Math.sin(time*1.4+i))*twilight);
    }
    const y=h*.754;
    screen.beginPath();screen.ellipse(w*.5,y,size*.52,h*.112,0,0,pi*2);
    const floor=screen.createLinearGradient(0,h*.64,0,h*.86);
    floor.addColorStop(0,'#1c1545a0');floor.addColorStop(.42,'#745570cf');floor.addColorStop(1,'#24194e');
    screen.fillStyle=floor;screen.fill();
    for(const ring of [.54,.86,.96,1]){
      screen.beginPath();
      screen.ellipse(w*.5,y,size*.52*ring,h*.112*ring,0,0,pi*2);
      screen.lineWidth=ring===1?2:1;screen.strokeStyle=ring===1?'#fcc77c':'#ceb1ffb0';screen.stroke();
    }
    for(let i=0;i<20;i++){
      const angle=pi*i/10;
      star(w*.5+size*.473*Math.cos(angle),y+h*.102*Math.sin(angle),1.2+pulse*.8,'#fff6d7',.84);
    }
  }
  function sky(time,m,beat){
    const finale=m.chapter===5,home=m.chapter===6;
    const twilight=finale?1-(m.farewell||0)*.19:1;
    const specks=home?12:finale?108:m.chapter===4?54:22;
    const mint=m.world==='forest'||m.world==='glacier';
    const tint=mint?'#afffea':finale?'#f4daff':'#fff3b3';
    const pulse=reduced.matches?0:Math.pow(Math.max(0,Math.cos(beat*2*pi)),4);
    if(finale)starHall(time,twilight,pulse);
    for(let i=0;i<specks;i++){
      const a=i*97.43;
      const sx=((i*0.618+0.05)%1)*w+Math.sin(a+time*.48)*8;
      const sy=(.81-((i*.41831+time*(.009+(i%9)*.0017))%1)*.81)*h;
      const blink=(Math.sin(a+time*(1+i%4*.22))*.5+.5);
      const r=i%7===0?1+blink*2:0;
      const alpha=(.13+.62*blink)*twilight;
      if(r)star(sx,sy,r,tint,alpha);
      else{
        screen.globalAlpha=alpha;screen.fillStyle=tint;
        screen.fillRect(round(sx),round(sy),i%2+1,i%2+1);screen.globalAlpha=1;
      }
    }
    if(finale||m.chapter===3){
      screen.save();
      for(const d of [-1,1]){
        const start=w*.5+d*w*.43,shine=w*.5+d*w*(.22+.1*Math.sin(time*.7));
        const ray=screen.createLinearGradient(0,0,0,h*.82);
        ray.addColorStop(0,d===1?'#ffa7c4':'#97e0ff');
        ray.addColorStop(1,'#fff5b700');
        screen.globalAlpha=(.15+.055*pulse)*twilight;screen.fillStyle=ray;
        screen.beginPath();screen.moveTo(start-6,0);screen.lineTo(start+6,0);
        screen.lineTo(shine+w*.13,h*.82);screen.lineTo(shine-w*.13,h*.82);
        screen.closePath();screen.fill();
      }
      screen.restore();
    }
  }
  const ink='#201632';
  const pixel=(x,y,w,h,col)=>{art.fillStyle=col;art.fillRect(round(x),round(y),w,h)};
  function stroke(x,y,X,Y,width,col){
    const steps=Math.max(1,Math.ceil(Math.max(Math.abs(x-X),Math.abs(y-Y))));
    const a=Math.floor(width/2);
    for(let i=0;i<=steps;i++)pixel(mix(x,X,i/steps)-a,mix(y,Y,i/steps)-a,width,width,col);
  }
  function coat(age,time,press){
    if(age!=='young'&&age!=='adult')return;
    const lift=(Math.sin(time*2.5)>.3?-1:0)+(press>.65?1:0);
    const lean=press>.5?1:0;
    const dark=age==='adult'?'#272655':'#1a475b';
    pixel(34,34+lift,10,10,dark);
    pixel(34,33+lift,8,1,'#6195ac');
    pixel(35,34+lift,2,8,'#475182');
    pixel(37,35+lift,1,5,'#5d6da3');
    pixel(34,43,9,1,'#b67c41');
    pixel(43+lean,30+lift,2,2,'#db813f');
    pixel(44+lean,30+lift,1,1,'#fff7ad');
    if(age==='adult'){
      pixel(35+lean,22+lift,2,4,'#9d8294');
      pixel(34+lean,21+lift,2,3,'#cba89e');
      pixel(37+lean,24+lift,1,2,'#e7cabe');
      pixel(33+lean,24+lift,2,1,'#8c6d7c');
    }
  }
  const hair=[
    '       ##   ##     ',
    '    ###dc###ba##   ',
    '   #ddccdcbbccca#  ',
    '  #dccbcccbdcccca# ',
    ' #dcbbbcbbccbbcca# ',
    ' #cbbbcbbcbbbcbba# ',
    '#ccbbbcbbbbbccbbaa#',
    '#cbbbccbbbaccbbaba#',
    '#bbbcbbbbaabbbabaa#',
    ' #bbcbbcabbbabbaaa#',
    ' #babbbaabbaabaaa# ',
    ' #abaabbabaaabaa#  ',
    '  #aaabaabaaaba#   ',
    '   ##aaaaaaaba#    ',
    '     #########     '
  ];
  // The scarf, silhouette and copper hair match the attic pianist. His baton
  // follows the musical clock, with a more pronounced downstroke on a cue.
  function conductor(time,beat,old,press,rest){
    const easeBeat=Math.cos(beat*2*pi);
    const gesture=reduced.matches?0:rest?0:1;
    const lean=round(Math.sin(beat*pi)*1.4*gesture),bob=round(easeBeat*gesture);
    const jacket='#323561',trim='#666ba5',light='#fee69e';
    const shades=old?{a:'#776980',b:'#b5adb9',c:'#e4dce2',d:'#fffae5'}:
      {a:'#502137',b:'#893839',c:'#b95333',d:'#ed9164'};
    pixel(-22,-3,44,4,ink);pixel(-21,-2,42,2,'#96603f');pixel(-20,-2,40,1,light);
    pixel(-20,1,40,3,ink);pixel(-19,1,38,2,'#533353');pixel(-19,2,38,1,'#855361');
    for(const side of [-1,1]){
      const leg=side*5;
      pixel(leg-3,-20,7,17,ink);pixel(leg-2,-15,5,10,'#3d3253');
      pixel(leg-1,-15,1,10,'#564a6c');
      pixel(leg-4,-6,9,4,ink);pixel(leg-3,-5,7,1,'#77506a');
      stroke(side*4,-25,side*8,-13,7,ink);
      stroke(side*4,-25,side*8,-14,5,jacket);
      stroke(side*4,-25,side*9,-14,1,trim);
    }
    const bottom=-19,top=-35+bob;
    for(let i=0;i<14;i++){
      const l=round(lean*(1-i/14)),half=9-Math.floor(i/5);
      pixel(l-half,top+i,half*2,1,ink);pixel(l-half+1,top+i,half*2-2,1,jacket);
      pixel(l-half+2,top+i,1,1,trim);
    }
    pixel(-7,bottom-4,14,4,ink);pixel(-6,bottom-3,12,2,jacket);
    pixel(-6,bottom-3,12,1,'#b5794b');
    for(const side of [-1,1]){
      const sy=top+2,ex=lean+side*14,ey=top+5+round(2*easeBeat*gesture);
      const wx=lean+side*(19+round(Math.sin(beat*pi)*3*gesture));
      const wy=rest?-23:top-4+round(6*easeBeat*gesture+press*3+(side<0?3:0));
      for(const [width,col] of [[7,ink],[5,jacket],[2,trim]]){
        const dy=width===2?-1:0;
        stroke(lean+side*7,sy+dy,ex,ey+dy,width,col);
        stroke(ex,ey+dy,wx,wy+dy,width,col);
      }
      pixel(wx-2,wy+1,5,2,light);
      pixel(wx-2,wy-3,5,5,ink);pixel(wx-1,wy-2,3,3,'#ffc386');
      if(side>0){
        const tipX=wx+round(6+5*Math.sin(beat*2*pi)*gesture),tipY=wy-(rest?5:15);
        stroke(wx+1,wy-2,tipX,tipY,3,ink);
        stroke(wx+1,wy-2,tipX,tipY,1,'#fff8d4');
        pixel(tipX-2,tipY,5,1,'#fff5a8');pixel(tipX,tipY-2,1,5,'#fff5a8');
      }
    }
    for(let i=0;i<hair.length;i++)for(let x=0;x<hair[i].length;x++){
      const k=hair[i][x];
      if(k!==' ')pixel(x-9+lean,top-14+i,1,1,k==='#'?ink:shades[k]);
    }
    for(let i=0;i<22;i++){
      const y=top+1+Math.floor(i*.44)+round(Math.sin(time*2.8-i*.32)*1.8);
      pixel(-5-i+lean,y,1,6,ink);
      pixel(-5-i+lean,y+1,1,4,'#b43242');pixel(-5-i+lean,y+1,1,2,'#fa4c43');
    }
    pixel(lean-8,top-1,17,5,ink);pixel(lean-7,top,15,3,'#b43242');
    pixel(lean-7,top,15,2,'#ff5644');pixel(lean-6,top,11,1,'#ff9369');
  }
  function renderActor(p,opts,alpha){
    const {x,y,u,index}=p;
    const press=power(index);
    art.clearRect(0,0,tile.width,tile.height);art.save();
    if(index){
      art.translate(60,11);art.scale(p.facing,1);art.translate(-22,0);
      drawCompanion(art,{...opts,lane:index,look:looks[index-1],id:instruments[index-1],
        press:p.waving?0:press,waving:p.waving,costume:true});
    }else if(opts.conduct){
      art.translate(60,64);
      conductor(opts.time,opts.phase,opts.old,press,opts.rest);
    }else{
      drawPianist(art,{...opts,press});
      coat(opts.age,opts.time,press);
    }
    art.restore();
    screen.globalAlpha=alpha;
    screen.beginPath();
    screen.ellipse(x,y+u*.8,u*(index?18:opts.conduct?24:54),u*2.5,0,0,2*pi);
    screen.fillStyle='#160c2d88';screen.fill();
    screen.drawImage(tile,round(x-60*u),round(y-64*u),round(tile.width*u),round(tile.height*u));
    screen.globalAlpha=1;
  }
  function frame(ms,audioNow,m){
    if(!w||!h||!m||ms-last<30&&lastChapter===m.chapter)return;
    last=ms;now=audioNow;
    const off=reduced.matches;
    const time=off?0:ms*.001,beat=off?0:m.beat||0;
    const conduct=m.chapter===5,home=m.chapter===6;
    if(lastChapter!==m.chapter){
      if(m.chapter===0||home)for(const queue of attacks)queue.length=0;
      departures.fill(null);
      lastChapter=m.chapter;left=0;
    }
    if(conduct&&(m.farewell||0)>left){
      while(left<m.farewell&&left<4)departures[3-left++]=now;
    }
    const active=home?0:Math.min(4,m.friends||0);
    const offer=!!m.offer&&active<4&&!home;
    const elapsed=m.offerAt==null?Infinity:now-m.offerAt;
    // The ensemble shifts first. The guest can then approach the stage
    // without stepping on the pianist's upgrade touch target.
    const walk=offer?(off?1:ease(elapsed/.50)):0;
    const crossing=off?0:1-ease((elapsed-.22)/.96);
    const enter=active&&!off&&m.arrival!=null?ease((now-m.arrival)/.74):1;
    const count=active+walk;
    const wing=active%2===0?walk:1-walk;
    const layout=m.layout;
    const feet=layout?.feet??h*(home ? .82 : .768);
    const heightCap=Math.max(.84,Math.min((feet-74)/62,(feet-105)/51));
    const u=layout?.unit??Math.min(h*.0066,heightCap,(w-12)/(conduct?252:121+48*count));
    const x=layout?.x[0]??w*.5-(conduct?0:wing*24*u);
    const hero={index:0,x,y:conduct?feet+h*.027:feet,u:conduct?u*1.1:u};
    const opts={beat:Math.floor(beat),time,phase:beat,age:m.age,old:home||m.age==='old',
      conduct,rest:left===4,better:!home&&m.key>=2};
    const center=conduct?x:x-17*u;
    players[0]={x:center,y:hero.y,u:hero.u};
    position('hero',center,hero.y,Math.max(44,36*u),Math.max(44,54*u));
    const envelope=Math.max(48,Math.min(76,34*u));
    position('letter',conduct?x:x+27*u,hero.y-25*u+envelope*.32,envelope,envelope*.78);
    screen.clearRect(0,0,w,h);sky(time,m,beat);
    const objects=[];
    for(let i=0;i<4;i++){
      const index=i+1,coming=i===active&&offer;
      players[index]=null;
      if(i>=active&&!coming)continue;
      const leave=departures[i]===null?0:off?1:ease((now-departures[i])/.95);
      if(leave===1)continue;
      const side=i%2===0?1:-1;
      const outer=i<2?clamp(count-i-2):0;
      const scale=coming?walk:i===active-1?enter:1;
      const guest=layout&&index>=layout.x.length;
      const baseX=layout?(guest?layout.guestX:layout.x[index]):x+side*(conduct?54+46*outer:83+48*outer)*u;
      const baseY=guest?layout.guestY:feet-h*(conduct ? .06+outer*.007 : outer*.022);
      const road=coming||(!offer&&i===active-1)?crossing:0;
      const swing=off?0:Math.abs(Math.sin(pi*(road*5+scale*2+leave*5)))*2.2*u;
      const px=mix(mix(baseX+side*4*u*(1-scale),w*.5+side*.407*w,road),w*(.5+.34*side),leave);
      const py=mix(mix(baseY+u*5*(1-scale),h*.96,road),h*.96,leave)-swing;
      const pu=u*(1-.51*road-.4*leave)*(conduct ? .96 : 1)*(guest?layout.guestScale:1);
      const p={x:px,y:py,u:pu,index,facing:layout?(baseX>x?-1:1):-side,waving:coming||leave>0,
        alpha:(1-.45*road)*(1-leave),coming};
      players[index]=p;objects.push(p);
      if(coming||(!offer&&i===active-1)){
        const bx=coming?Math.max(47,Math.min(w-47,px)):px;
        position('friend',bx,py,Math.max(44,43*pu),Math.max(44,51*pu));
      }
    }
    for(const p of objects){
      const a=p.alpha*(p.coming ? .56 : .03+.41*power(p.index,.49));
      flare(p.x,p.y-p.u*28,p.u*45,colors[p.index],a);
    }
    flare(x,hero.y-29*u,55*u,colors[0],.08+power(0,.41)*.23);
    const room=objects.filter(p=>!p.coming&&p.y<=feet+u*2);
    for(const p of room)renderActor(p,opts,p.alpha);
    renderActor(hero,opts,1);
    if(!home){
      const fade=conduct?1-left*.22:1;
      screen.save();screen.globalAlpha=fade;
      ConcertCrowd.draw(screen,{w,h,t:ms*.001,beat,reduced:off,audience:Math.min(m.audience||0,120)});
      screen.restore();
    }
    for(const p of objects){
      if(!room.includes(p))renderActor(p,opts,p.alpha);
      const pulse=power(p.index,.45),a=p.alpha*(p.coming ? .85 : pulse);
      if(a>.05){
        const i=p.index;
        const dx=(p.facing*17+Math.sin(time*4+i)*3)*p.u;
        star(p.x+dx,p.y-(51+7*(1-pulse))*p.u,2*p.u,colors[i],a);
        star(p.x+dx+6*p.u,p.y-48*p.u,p.u,colors[i],a);
      }
    }
    if(!conduct&&!home&&m.started){
      star(x+5*u,feet-35*u,u*2,'#fff4a3',power(0));
    }
  }
  function reset(){
    for(const queue of attacks)queue.length=0;
    players.fill(null);departures.fill(null);
    last=-100;lastChapter=-1;left=0;
  }
  return {frame,strike,reset,player:index=>players[index]||null};
})();
