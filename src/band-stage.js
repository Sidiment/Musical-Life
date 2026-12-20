// Stage coordinates and the HTML touch targets share the same CSS pixel space.
globalThis.BandStage=(()=>{
  'use strict';
  const node=id=>document.getElementById(id);
  const canvas=node('stage'),screen=canvas.getContext('2d');
  const tile=document.createElement('canvas'),art=tile.getContext('2d');
  tile.width=120;tile.height=72;
  const players=Array(5).fill(null);
  const attacks=players.map(()=>[]),away=Array(5).fill(false),journey=players.map(()=>null);
  const colors=['#ffe48b','#9affe0','#ffb788','#ffd0ea','#ffefaa'];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=x=>Math.min(1,Math.max(0,x));
  const ease=x=>clamp(x)**2*(3-2*clamp(x));
  const mix=(a,b,t)=>a+(b-a)*t;
  const round=Math.round,pi=Math.PI;
  let w=0,h=0,last=-100,lastChapter=-1,now=0;
  let solo=null;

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
  // This flourish follows the audio clock without putting extra notes in the score.
  function celebrate(index,t){
    if(!attacks[index]||!Number.isFinite(t))return;
    solo={index,start:t};
  }
  const award=[
    '     w',
    '    wyw           yyyy',
    '    wyw              yy',
    'wwwwyyywwww y   y    yy',
    ' oyyyyyyyo   y y   yyy',
    '  oyyyyyo     y      yy',
    '   yyoyy     y y     yy',
    '  yyyooyy   y   y yyyy',
    '  yoo ooy',
    '  o     o'
  ];
  function flourish(p,layout,age,off){
    const {x,y,u,facing}=p;
    const alpha=off?1:ease(age/.12)*ease((2.1-age)/.34);
    const size=Math.max(1.3,Math.min(2.2,u*1.4));
    const width=round(25*size),height=round(12*size);
    // Tuck the star beside the player's hair, below the hit line and its score.
    const left=round(Math.max(1,Math.min(w-width-1,x+facing*(width*.5+7*u)-width*.5)));
    const top=round(Math.max((layout?.floor||0)+(layout?.rewardSpace||0)+10,
      y-47*u-height-(off?2:2+3*ease(age/.22))));
    if(!off){
      for(let i=0;i<6;i++){
        const t=(age*.94+i*.38)%1;
        const dx=(i%2?1:-1)*(16+5*Math.sin(i*7+t*pi))*u;
        const k=alpha*Math.sin(t*pi);
        star(x+dx,y-(14+29*t)*u,(1.3+k)*u,i%3?'#ffdf72':'#fffadd',k);
      }
    }
    // All actors have been composited. Reuse the sprite scratchpad for the badge.
    art.clearRect(0,0,25,12);
    for(const outline of [true,false]){
      award.forEach((row,j)=>{
        for(let i=0;i<row.length;i++){
          const c=row[i];
          if(c===' ')continue;
          if(outline)pixel(i,j,3,3,ink);
          else pixel(i+1,j+1,1,1,c==='w'?'#fffbd3':c==='o'?'#f78d33':i>10?'#fff3ac':'#ffcf39');
        }
      });
    }
    screen.globalAlpha=alpha;
    screen.drawImage(tile,0,0,25,12,left,top,width,height);
    screen.globalAlpha=1;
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
  // m.world is the background asset stem. Leave the landscapes visible.
  function sky(time,m,beat){
    const finale=m.chapter===5,home=m.chapter===6;
    const world=m.world||'';
    const cosmic=finale||/^space/.test(world);
    const twilight=finale?1-(m.farewell||0)*.19:1;
    const specks=home?10:cosmic?102:m.chapter===3?55:20;
    const tint=world==='forest'||world==='valley'?'#adffdf':cosmic?'#ffe3fd':world==='desert'?'#ffcd88':'#fff0ac';
    for(let i=0;i<specks;i++){
      const a=i*97.43;
      const sx=((i*.618+.05)%1)*w+Math.sin(a+time*.48)*8;
      const sy=(.81-((i*.41831+time*(.009+i%9*.0017))%1)*.81)*h;
      const blink=(Math.sin(a+time*(1+i%4*.22))*.5+.5);
      const alpha=(.13+.62*blink)*twilight;
      if(i%(cosmic?4:7)===0)star(sx,sy,1+blink*2,tint,alpha);
      else{
        screen.globalAlpha=alpha;screen.fillStyle=tint;
        screen.fillRect(round(sx),round(sy),i%2+1,i%2+1);screen.globalAlpha=1;
      }
    }
    if(finale){
      const pulse=reduced.matches?0:Math.pow(Math.max(0,Math.cos(beat*2*pi)),4);
      const size=Math.min(w,h*1.68),y=h*.754;
      for(const r of [.93,1]){
        screen.beginPath();
        screen.ellipse(w*.5,y,size*.48*r,h*.094*r,0,0,pi*2);
        screen.lineWidth=r===1?2:1;screen.strokeStyle=r===1?'#ffef99ac':'#ddd1ffc0';screen.stroke();
        if(r===1){screen.fillStyle='#2314316b';screen.fill()}
      }
      for(let i=0;i<20;i++){
        const angle=pi*i/10;
        star(w*.5+size*.474*Math.cos(angle),y+h*.094*Math.sin(angle),1.2+pulse*.8,'#fff6d7',.84);
      }
    }
  }
  // A single painted set per location, behind the musicians and audience.
  // From dark to light: apron, shadow, deck, grain, trim, lamplight.
  const finishes={
    room:  ['#190f2c','#321735','#59243c','#813c43','#c2714a','#ffcb7d'],
    school:['#2a263c','#513442','#a46150','#cc8960','#eda970','#ffe3a0'],
    club:  ['#170f28','#40152b','#702237','#aa4447','#e78954','#ffd07b'],
    stage: ['#130e2b','#2c1845','#492354','#823d77','#d977a1','#ffdda2'],
    desert:['#251533','#52213c','#873c4f','#bb5d59','#ee9656','#ffe6a1'],
    forest:['#0b182d','#12303e','#184553','#336863','#71b585','#e3ffa6'],
    valley:['#191933','#3d2845','#69405b','#975766','#e39173','#ffe69f'],
    greece:['#101836','#192e53','#32507b','#587aa0','#87c6d3','#fff5b1'],
    space: ['#100e2b','#211943','#3e2b68','#6c4a9d','#cb9fee','#fff0ae']
  };
  const deck=document.createElement('canvas'),boards=deck.getContext('2d');
  deck.width=233;deck.height=80;
  let mounted='';
  function paintDeck(venue){
    mounted=venue;
    const c=finishes[venue]||finishes.stage;
    const wood=venue==='room'||venue==='school';
    const box=(x,y,a,b,col,alpha=1)=>{
      boards.globalAlpha=alpha;
      boards.fillStyle=c[col];
      boards.fillRect(round(x),round(y),a,b);
    };
    box(0,0,233,80,0);
    // Stagger plank ends, widen towards the lip and catch the backlight.
    let top=1;
    for(let i=0;i<5;i++){
      const step=32+i*6,d=3+i;
      for(let k=-5;k<=5;k++){
        const x=116+k*step-(i%2?8:27);
        box(x,top,step-1,d-1,2);
        box(x,top,step-1,1,3,.74);
        box(x,top+d-1,step,1,1,.8);
        box(x+1,top+1,step-3,d-2,3,((k+5+i*2)%3)*.09);
        for(let j=0;j<d-1;j++){
          const n=Math.abs((k*23+j*41+i*7)%(step-12));
          box(x+2+n,top+j,3+n%8,1,j%2?1:4,.2);
        }
      }
      top+=d;
    }
    // Warm pool on the boards in the attic. Beyond the campus, footlights
    // cast short bands of reflected light on the polished touring stage.
    const lamps=wood?[41,177]:[12,64,116,168,220];
    for(const x of lamps)for(let i=0;i<24;i++){
      const r=wood?30-i*.5:9-i*.2;
      box(x-r,1+i,round(r*2),1,5,(wood?.11:.17)*(1-i/28));
    }
    box(0,1,233,1,4,.6);
    box(0,26,233,1,4);box(0,27,233,2,2);box(0,29,233,1,1);
    box(0,32,233,1,2);box(0,68,233,2,2);box(0,70,233,1,3);
    // Recessed woodwork under the stage, with polished inset borders.
    for(let x=-16;x<233;x+=53){
      box(x,33,52,34,1);
      box(x+3,36,46,28,2,.64);box(x+4,37,44,26,0);
      box(x+5,39,42,24,1,.74);box(x+6,63,40,1,3,.48);
      for(let y=40;y<63;y+=4)box(x+5,y,42,2,0,.17);
      box(x,34,1,32,3,.46);box(x+51,34,1,32,0,.7);
    }
    // Brass filigree echoes the star on the case of the upgraded piano.
    for(const x of [10,63,116,169,222]){
      for(const side of [-1,1])for(let i=4;i<24;i++){
        const y=42+round(10*(1-((i-4)/20)**2));
        box(x+side*i,y,1,1,3,.8);box(x+side*i,y+1,1,1,0);
        if(i%7===4)box(x+side*i,y-2,1,1,4,.8);
      }
      for(let i=-7;i<=7;i++){
        const r=round((1-Math.abs(i)/7)**2*6);
        box(x-r,47+i,2*r+1,1,3);
        if(Math.abs(i)<5)box(x-i%2,47+i,1,1,4);
      }
      box(x-1,46,3,3,4);box(x,47,1,1,5);
    }
    if(!wood)for(const x of lamps){
      box(x-5,25,11,5,0);box(x-4,24,9,1,1);
      box(x-4,25,9,3,3);box(x-3,25,7,2,4);box(x-2,25,5,1,5);
      box(x-3,30,7,1,4,.52);
    }
    boards.globalAlpha=1;
  }
  function platform(venue,feet){
    if(mounted!==venue)paintDeck(venue);
    const y=round(feet-h*.024);
    screen.drawImage(deck,0,y,w,h-y);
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

  const colorsBase={
    '#':ink,h:'#9f4850',s:'#ea8865',f:'#ffc18c',w:'#ffe4b5',p:'#fb7772',
    R:'#843336',O:'#e0692c',Y:'#ffad32',W:'#ffe677',X:'#fff9d9',
    T:'#143853',U:'#166479',V:'#209eaa',E:'#54edd2',F:'#bfffee',
    d:'#442643',v:'#615686',b:'#8588b7',l:'#c5d5eb',i:'#fff3dd'
  };
  const palettes=[
    // A–D hair, j–n fabric. Each player has a different head silhouette.
    {A:'#59406c',B:'#9581ce',C:'#d3cdfc',D:'#fffafd',j:'#34244f',k:'#673790',m:'#cb64bd',n:'#ffcfec'},
    {A:'#152239',B:'#293f6d',C:'#4d75a7',D:'#93d6dd',j:'#10314b',k:'#154d6c',m:'#2389a4',n:'#81e7d5',
      h:'#702c38',s:'#ac5035',f:'#df8853',w:'#ffbd76'},
    {A:'#9c3542',B:'#e26b32',C:'#ffb043',D:'#ffe887',j:'#5e2447',k:'#ba3864',m:'#fb6190',n:'#ffc2d7'},
    {A:'#34193f',B:'#602644',C:'#af3f52',D:'#ed805b',j:'#192540',k:'#303c66',m:'#58699d',n:'#bad5ed',
      h:'#862f38',s:'#b55342',f:'#ed8c60',w:'#ffc380'}
  ].map(c=>({...colorsBase,...c}));
  function sprite(x,y,rows,c=colorsBase){
    for(let j=0;j<rows.length;j++){
      const row=rows[j];
      for(let i=0;i<row.length;){
        const key=row[i],start=i++;
        while(row[i]===key)i++;
        if(key!==' ')pixel(x+start,y+j,i-start,1,c[key]);
      }
    }
  }
  const face=[
    '    ############',
    '  ##ssfffffffffw#',
    ' #shsffffffwwwww#',
    ' #shsffffwwwwwwww#',
    ' #hsffffwwwwwwwww#',
    '#sfffwwwwwwwwwwww#',
    '#shswfwwwwwwwwwww#',
    ' #ssffwwwwwwwwwww#',
    '  ##sffwwwwwwwww#',
    '   #hspfwwwwwwww#',
    '    #hsfffffwwww#',
    '    ##hsssfffff#',
    '      ###hhhh##',
    '         ####'
  ];
  const hairstyles=[
    ['          #####','      ####CCDDD##','    ##CCDDDCBDDDC#','   #BCDDDCBCDDDDDC#',
     '  #BCDCCCBCBCDDDDDC#','  #BCBBBBCDDCBDCCC#',' #ABCCCCCDBCBBCCCB#',' #ACCBBCDBCBCBB#BB#',
     ' #ABBCBCBBCBB##  ##','  #ABBBBBCAB#','  #AABCBBAA#','  #AABBCBA#','   #AABCB#','   #AABB#','    #AAB#','     ###'],
    ['        ##    ###','   ##  #BD####DC#  ##','   #B##BCDCCDDCC###B#','  #BCCDCBCDDCCCCCBBB#',
     '  #CCDCCBCCBBDDCCBB#',' #BBCBBCDCCBBBCCCCC##',' #BCCCBCCBBCCBBBCBB#',' #ABCABBBCCAABBBA##',
     '#AABBBAABCBAA#BAA#',' #ABABBAACBA#  ##',' #AAAABABAB#',' #AABABAAAB#','  #ABAAA##AB#','  #AAA##  ##','   ###'],
    ['        #######','      ##CCDDDDD###','    ##CCCCCDDDDDDC#','  ##BCCCDDDCBCDCDDC#','  #BCCCDDDCCBCBCDDD#',
     ' #BCDCCCCBBCBBBBCCC#',' #ABBCCBCCCBDCBABCC#',' #ABBBCBBCBCCBB##BB#',' #AABBCBBBCBB#   #B#',
     '  #ABBBBACAA#      #','  #AABCBACB#','   #ABBB#AB#','    #AAA# B#','     ###'],
    ['     ######   ####','   ##CDDCCC###BDDC#','  #CDDDDCBCDDDDCCC#',' #BCDCCBBCDCCDBCBC#',
     '#BBCCBBBBBCBCCCCCB#','#BCBBCCBBBCBCBBCBB#',' #CCBBCCBBBBABBBB#',' #BBBCBBCCCBAB##B#',
     '  #BAABBCBABB#  #B#','  #ABBAACBBA#    #','  #AABBCABB#','  #AABABABA#','   #ABA#BA#','    ### ##']
  ];
  function head(index,c,dx,dy,press,time){
    art.save();art.translate(dx,dy);
    sprite(-9,8,face,c);
    sprite(-12,2,hairstyles[index-1],c);
    const shut=press>.89||(time+.83*index)%3.7<.095;
    if(shut){
      pixel(4,14,3,1,ink);pixel(3,13,1,1,ink);
    }else{
      pixel(4,12,2,4,ink);pixel(5,13,1,1,c.X);pixel(4,15,1,1,c.B);
      pixel(3,11,4,1,c.A);
    }
    pixel(1,16,3,1,c.p);pixel(6,18,2,1,ink);
    if(index===1){
      sprite(-13,9,[' ##',' #EE#','#VFFV#','#UVEV#','#TUVU#',' #TT#','  ##'],c);
      sprite(-8,7,[' W ','WXW',' Y '],c);
    }else if(index===2){
      sprite(-6,16,[' #',' W',' Y'],c);
      sprite(-10,6,['#EE#',' #VVV#','  #TTT#'],c);
    }else if(index===3){
      sprite(-12,7,['#mmm#',' #mnm#',' #mkn#',' #kj#',' #k#'],c);
      pixel(-6,16,1,2,c.X);
    }else{
      sprite(-13,0,['    ############','   #nmmmmmmmmmmk#','   #mmkkkkkjjjkk#',
        '  #mmkkkkkkkkkkk#','  #kYYYWWWWWWYYY#','  #kOOOOOOOOOOOO#',
        ' ##kkkkmmmmmmmmmm##','#nmmmmmmmmmmmmmmmmnk#',' ###################'],c);
      sprite(-11,1,['  E',' EV','EVE','EV','V'],c);
    }
    art.restore();
  }
  function arm(c,x,y,elbow,ey,u,v){
    for(const [s,col] of [[6,ink],[4,c.k],[2,c.m]]){
      stroke(x,y,elbow,ey,s,col);stroke(elbow,ey,u,v,s,col);
    }
  }
  const fingers=[' ### ','#wwf#','#fffs#','#hss#',' ##'];
  const boot=['#######','#kjjjj#','#nmmkk##','#mmmmkkk#','#iiiiiii#','#########'];
  function body(index,c,time,press,bob,stride){
    const shift=index===1?4:0;
    if(index===3){
      const fly=round(Math.sin(time*3));
      sprite(-19+fly,3,['    ######','  ##CCCDDC##',' #BCDDDDCCC#','#BCDDCCCBCB#',
        '#BBCB###BB#',' #CB#  ###',' #BCB#',' #BB#',' #AC#','  #CB#','  #BC#','  #BC#',' #BBC#',' #CBC#',
        '#ABBC#','#ABCB#','#ABBC#',' #BC#',' #A#','  #'],c);
    }
    if(index===1){
      for(const x of [-15,5]){
        sprite(x,4,['  ####',' #CDDD#','#BDDDCC#','#BCDDCB#','#ABCBB#',' #ABBB#','  ####'],c);
        sprite(x,11,['#UEEE#','#TVV#',' #VT#','  #V#'],c);
      }
    }
    for(const side of [-1,1]){
      const x=side*5,end=side*((index===3?9:6)+round(stride*5));
      const lift=round(Math.max(0,side*stride)*3);
      stroke(x,34,end,49-lift,8,ink);
      stroke(x,34,end,48-lift,6,c.j);
      stroke(x+1,34,end+1,47-lift,2,c.k);
      sprite(end-3,47-lift,boot,c);
    }
    const y=20+bob+shift;
    sprite(-9,y,[
      '   ######hh####','  #nmmk#sf#kmmn#',' #nmmmk#ff#kmmmn#',' #mmmmk#ww#kmmmm#',
      ' #mkkmk#ii#kmkkm#','  #kkmk#ll#kmkk#','  #kkmk#ii#kmkk#','  #jkmk#ll#kmkj#',
      '  #jkmk#ii#mkjk#','  #jkkm#ii#mkjk#','  #jkkm#ll#mkjk#','  #jkkm#ii#mkjk#',
      '  #kkkk#ii#kkkk#','  #YYYYY##YYYYY#',' #kjjkkj##jkkjjk#',' ###############'],c);
    if(index===2)sprite(-8,y,['#RROOOOYYYYY#',' #ROOOOYYOO#','   #ROOOOR#','    ######'],c);
    if(index===4)sprite(-3,y+2,['#p# #p#','#OkYkO#','#p# #p#'],c);
    head(index,c,round(press),bob+shift,press,time);
  }

  // Project the sticks between alternate drum heads, with a springy cymbal.
  function kit(c,beat,bob,press){
    for(const side of [-1,1]){
      const x=side*21,y=(side>0?20:26)+round(press*1.5);
      stroke(x,y-3,x,49,3,ink);stroke(x,y-3,x,49,1,c.l);
      for(const dir of [-1,1]){
        stroke(x,43,x+dir*5,51,3,ink);stroke(x,43,x+dir*5,51,1,c.b);
      }
      sprite(x-8,y-2,['       ##','     ##WW##','  ###WWWWYY###',' #YYYYWWWWYYYY#','#WWWWYYYYYYYYYO#',' ##OOOOOOOOOO##','   ##########']);
      if(side<0)sprite(x-7,y+5,['#WWYYYYYYYYOO#',' #OOOOOOOOOO#','  ##########']);
      const strike=side*Math.cos(beat*pi)>=0?press:0;
      const hand=26+bob+round(strike*4);
      arm(c,side*5,29+bob,side*11,31,side*13,hand);
      const tipX=side*(side<0?6:18),tipY=side<0?14+round(strike*18):12+round(strike*8);
      stroke(side*13,hand+1,tipX,tipY,3,ink);
      stroke(side*13,hand+1,tipX,tipY,1,c.w);pixel(tipX-1,tipY,2,2,c.X);
      sprite(side*13-2,hand-2,fingers,c);
      sprite(side*14-7,34+round(strike),[
        '  ############',' #illlllllllli#','#illbbbbbbbblli#','#Xiiiiiiiiiiiil#','#vvllbbbbbblbbv#',
        '#TEVVTUUUUUETUU#','#UEVVVUUUUUETUT#','#UEVVVUUTUUETUT#','#UFiVVVUUTUFbUT#',
        '#TEVVEVUUUUVTUT#','#TEVVTUUUUTVTUT#','#TEVVTUUUUTVTUT#','#bllllbbbbbbbbv#',' ##############']);
    }
    sprite(-12,30,[
      '        #########','     ###lliiiilll###','    #blXXXEEEEEEEllb#',
      '   #lXEVVUUUUUUVVVVEl#','  #lXEVUTTTTTTTTUUUVEl#',' #lXEVUT#########TTUVEb#',
      ' #lEVT##iiiiiiiii##TUVl#','#bEVT#iillliiiiiiil#TUVb#','#lEVT#illiillliiiil#TUUb#',
      '#lEU#illliiiVliiiiil#UVb#','#lEU#illliiVEViiiiil#UVb#','#lEU#illiVVEEEVViiil#UVb#',
      '#lEU#illiiUEEEUiiiil#UVb#','#lEU#illliVUiUViiiil#UVb#','#bVU#illliiiiiiiiiil#UVv#',
      '#bVUT#llllliiiiiill#TUvv#',' #lVUT#lllbbllllll#TUUb#',' #vVUTT##bbbbbbb##TTUlb#',
      '  #bVUTTT#######TTTTUv#','   #bVVUUUTTTTTTUUUUb#','   ##bbVVVVUUUUUUVbb##',
      '  #b####bllllllll####b#',' ##     #########    ##']);
    sprite(-7,28,[' ############','#iXXXXXXXXXXi#','#llbbbbbbbbbl#','#EEVVVVVVVUUT#','#UEVVVVVUUUUT#','#UEVVVVVUUUUT#','#lbbbbbbbbbbl#',' ############']);
  }
  const bass=[
    '    ####             ###','  ##nmmm##        ###mn#',' #nnmnommm########nmmmj#',
    '#nmmooomnnmmmmmmnnmmjj#','#mommmmmnnnnnnnnnnmj##','#ommmmmnXXXXXXnnmmj#','#jmmmmnXX##XXXXXXnn#',
    '#jmm###XX##XX##XXXn#','#kmk#ii#X##XX##XXXn##','#kmm#ll#X##XX##XXXnmm#','#kmm###XX##XX##XXnnmmj#',
    '#kmmmnXXX##XXXXnnmkkj#','#jkkmmnXXXXXXnnmmjj##',' #jkkkmnnnnnmmkj#  #','  #jkkkmmmmmmkj#',
    '   #jjkkkkkkkj#','    ##########'];
  const guitar=[
    '                 ###','    ####       ##mn#','  ##nimm##    #nmnn#',' #niinmmmn####nmnn#',
    '#innnmmmninnnnmnm#','#nmmmmmniiiiiinnn#','#mmkkmniii#iiiiiim#','#kmkkmnii##ii##iinn#',
    '#km###ni###ii##iiinm#','#km#il#ii##ii##iinmmk#','#km###iii##ii##inmmk#','#kmmmmniiiiiiinmmkj#',
    '#jkkmmmniiiinnmmkj#',' #jkkmmmmnnmmkkj#','  #jkkkmmmkkkj##','   #jjkkkkkjj#','    #########'];
  function strings(c,isBass,bob,press,time){
    const finish=isBass?{...c,j:'#6d2337',k:'#c34329',m:'#f57726',n:'#ffbb39',o:'#ffe47b'}:c;
    const tail=isBass?-16:-14,x=isBass?28:23,base=35+bob;
    const y=(isBass?10:23)+bob+round(press*2);
    stroke(-6,24+bob,6,base,4,ink);stroke(-6,24+bob,6,base,2,c.O);
    const fret=round((isBass?12:10)+2*Math.cos(time*3));
    const fy=round(mix(base,y,(fret-2)/(x-2)));
    arm(c,6,24+bob,11,33+bob,fret,fy+1);
    sprite(tail,base-9,isBass?bass:guitar,finish);
    stroke(1,base,x,y,6,ink);stroke(1,base,x,y,4,c.d);
    stroke(1,base-2,x,y-2,1,c.Y);
    for(let i=4;i<x;i+=3){
      const j=round(mix(base,y,(i-1)/(x-1)));
      pixel(i,j-1,1,3,c.b);
    }
    stroke(tail+4,base+1,x,y,1,c.X);
    stroke(tail+5,base+3,x,y+2,1,c.b);
    sprite(x-3,y-5,['   #  ##','   l##n#',' ##mnmm#','#nmmnj#','#mnj##l#','#jj#l #',' ## #'],finish);
    sprite(fret-2,fy-1,fingers,c);
    const yy=base-2+round(press*(isBass?3:6));
    arm(c,-7,24+bob,-12,27+bob,-7,yy);
    sprite(-9,yy-2,fingers,c);
    pixel(-5,yy+1,1,2,c.W);
  }
  function sax(c,press,bob){
    const lift=round(press*2);
    stroke(-6,22+bob,3,33+bob,2,ink);
    arm(c,6,24+bob,9,32+bob,14,28+bob);
    art.save();art.translate(6,bob);
    stroke(1,18,6,19,3,ink);
    sprite(4,17,[
      '  ###','##WWW##','#OYYYWW#',' ###OYY#','    #OWY#','    #YWY#','   #OYWY#',
      '  ##YYWO#',' #X#YWWO#','  ##OYYO#',' #XYWWYO#',' ##OYYYO#',' #XYWWYO#',
      ' ##OYYYO#',' #XYWWYO#',' ##OYYYO#',' #XYWWYO#',' ##OYYYO#','  #OWWYO#',
      '  #OWWYO#     ####','  #OWWYO#   ##WYOR#','  #OWWYYO###YWYYOR#','  #OYWYYYYYYYOOOR#',
      '   #OYWWWWYYOOOR#','    #OOYYYYOOOR#','     #ROOOOOOR#','      ########']);
    sprite(15,24-lift,[
      '   ########','  #WWXXXXWW#',' #WYORRRROYW#','#WYRR###RROY#','#YRR#####RRY#',
      '#WYRR##RROY#','#YWWYYYYWWY#',' #YWWWWWWY#','  #YOYWWYO#','  #ROYWWYO#','  #ROYWWYO#',
      '  #ROYWWYO#','  #ROYWWYO#',' ##ROYWWYO#',' #OOYYWYO#','#YYWWWYOO#','#OOYYYYO#','#OOOOOO#',
      ' ######']);
    sprite(7,23+lift,fingers,c);art.restore();
    arm(c,-5,26+bob,-6,33+bob,12,34+bob-lift);
    sprite(10,32+bob-lift,fingers,c);
  }
  function musician(index,press,phase,time,stride){
    const c=palettes[index-1],bob=round(press)+(Math.sin(time*2.8+index)>.8?-1:0);
    body(index,c,time,press,bob,stride);
    if(index===1)kit(c,phase,bob,press);
    else if(index===4)sax(c,press,bob);
    else strings(c,index===2,bob,press,time);
  }

  function renderActor(p,opts){
    const {x,y,u,index,alpha}=p;
    const press=opts.off?0:p.accent??power(index);
    art.clearRect(0,0,tile.width,tile.height);art.save();
    if(index){
      art.translate(60,11);art.scale(p.facing,1);
      musician(index,press,opts.phase,opts.time,p.stride);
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
    screen.ellipse(x,y+u*.8,u*(index===1?24:index?18:opts.conduct?24:54),u*2.5,0,0,2*pi);
    screen.fillStyle='#160c2d88';screen.fill();
    screen.drawImage(tile,round(x-60*u),round(y-64*u),round(tile.width*u),round(tile.height*u));
    screen.globalAlpha=1;
  }
  // Departure and return use the same path in reverse. An empty lane is
  // never compacted, so the bassist can walk back to his own spot.
  function absence(i,gone,off){
    const trip=journey[i];
    let t=trip?mix(trip.from,Number(away[i]),ease((now-trip.at)/1.28)):Number(away[i]);
    if(gone!==away[i]){
      away[i]=gone;
      journey[i]={from:t,at:now};
    }
    return off?Number(gone):t;
  }
  function frame(ms,audioNow,m){
    if(!w||!h||!m||ms-last<30&&lastChapter===m.chapter)return;
    last=ms;now=audioNow;
    if(solo&&now>=solo.start+2.1)solo=null;
    const off=reduced.matches,time=off?0:ms*.001,beat=off?0:m.beat||0;
    const conduct=m.chapter===5,home=m.chapter===6;
    if(lastChapter!==m.chapter){
      if(home||m.chapter===0)for(const queue of attacks)queue.length=0;
      away.fill(false);journey.fill(null);
      for(const i of m.absent||[])away[i]=true;
      lastChapter=m.chapter;
    }
    const active=home?0:conduct?4:Math.min(4,m.friends||0);
    const offer=!!m.offer&&active<4&&!home&&!conduct;
    const elapsed=m.offerAt==null?Infinity:now-m.offerAt;
    const walk=offer?(off?1:ease(elapsed/.52)):0;
    const join=m.arrival==null||off?1:ease((now-m.arrival)/.72);
    const layout=conduct?null:m.layout;
    const feet=m.started===false?h*.741:layout?.feet??h*(home ? .82 : .768);
    const gap=layout?.gap??(layout?.x?.length>1?Math.abs(layout.x[1]-layout.x[0]):w/(active+1));
    const hallUnit=Math.min(h*.0066,(w-12)/254);
    const field=layout?.unit??Math.min(h*.0066,(w-12)/(121+57*active));
    const x=home||conduct?w*.5:layout?.x[0]??w*.5;
    const u=conduct?hallUnit:Math.min(field,(Math.min(w-x,x)-2)/54);
    const opts={beat:Math.floor(beat),time,phase:beat,age:m.age,old:home||m.age==='old',off,
      conduct,rest:(m.farewell||0)===4,better:!home&&m.key>=2};
    const hero={index:0,x,y:conduct?feet+h*.027:feet,u:conduct?u*1.1:u,facing:1,alpha:1};
    players[0]=hero;
    position('hero',x-17*u,hero.y,Math.max(44,36*u),Math.max(44,54*u));
    const envelope=Math.max(48,Math.min(76,34*u));
    position('letter',conduct?x:x+27*u,hero.y-25*u+envelope*.32,envelope,envelope*.78);
    screen.clearRect(0,0,w,h);sky(time,m,beat);
    if(m.started&&!home&&!conduct)platform(m.world||'room',feet);
    const objects=[hero];
    for(let i=1;i<=4;i++){
      const coming=i===active+1&&offer;
      players[i]=null;
      if(i>active&&!coming)continue;
      const gone=!!m.absent?.includes(i)||conduct&&i>4-(m.farewell||0);
      const leave=absence(i,gone,off);
      if(leave>=1)continue;
      const side=i%2===1?1:-1;
      const stageX=layout?.x[i]??x+side*(i<3?50:96)*u;
      const stageY=conduct?feet-h*(i>2 ? .054 : .039):feet;
      const seat=conduct?hallUnit*.94:Math.max(.55,Math.min(gap/61,field*1.35,
        layout?.floor?(feet-layout.floor-(layout.rewardSpace||0)-7)/54:field));
      const guestX=layout?.guestX??w*.84,guestY=layout?.guestY??h*.905;
      const front=coming?1:i===active&&layout&&m.arrival!=null?1-join:0;
      const road=coming?1-walk:leave;
      const exit=stageX>w*.5?w*.97:w*.03;
      const px=mix(mix(stageX,guestX,front),coming?guestX:exit,road*road);
      const stride=off||i===1?0:Math.sin(pi*(road*6+front*4));
      const step=Math.abs(stride)*1.8*seat;
      const py=mix(mix(stageY,guestY,front),h*.975,road*(2-road))-step;
      const pu=mix(seat,Math.min(1.65,field*(layout?.guestScale||1)),front)*(1-.48*road);
      const p={x:px,y:py,u:pu,index:i,facing:conduct?-side:-1,alpha:1-ease((road-.58)/.42),coming,stride};
      objects.push(p);players[i]=p;
      if(coming)position('friend',Math.max(46,Math.min(w-46,px)),py,Math.max(44,50*pu),Math.max(44,54*pu));
    }
    for(const p of objects){
      const a=p.alpha*(p.coming ? .48 : .055+.37*power(p.index,.45));
      flare(p.x,p.y-p.u*27,p.u*42,colors[p.index],a);
      if(!off&&p.index===solo?.index&&now>=solo.start){
        const age=now-solo.start;
        if(age<1.2)p.accent=(1-Math.cos(age*5*pi))*.5;
        flare(p.x,p.y-p.u*27,p.u*38,'#ffc64b',(.28+.24*(p.accent||0))*ease((2.1-age)/.6));
      }
    }
    const front=p=>p.coming||p.y>feet+p.u*3&&!conduct;
    for(const p of objects)if(!front(p))renderActor(p,opts);
    if(!home){
      screen.save();screen.globalAlpha=conduct?1-(m.farewell||0)*.22:1;
      ConcertCrowd.draw(screen,{w,h,t:ms*.001,beat,reduced:off,audience:Math.min(m.audience||0,120)});
      screen.restore();
    }
    for(const p of objects){
      if(front(p))renderActor(p,opts);
      const pulse=power(p.index,.45),a=p.alpha*(p.coming ? .85 : pulse);
      if(a>.05){
        const dx=(p.facing*18+Math.sin(time*4+p.index)*3)*p.u;
        star(p.x+dx,p.y-(44+6*(1-pulse))*p.u,2*p.u,colors[p.index],a);
        star(p.x+dx+6*p.u,p.y-46*p.u,p.u,colors[p.index],a);
      }
    }
    if(solo&&now>=solo.start&&players[solo.index])flourish(players[solo.index],layout,now-solo.start,off);
  }
  function reset(){
    solo=null;
    for(const queue of attacks)queue.length=0;
    players.fill(null);away.fill(false);journey.fill(null);
    last=-100;lastChapter=-1;
  }
  return {frame,strike,celebrate,reset,player:index=>players[index]||null};
})();
