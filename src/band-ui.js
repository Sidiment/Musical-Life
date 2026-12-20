(()=>{
  'use strict';
  const $=id=>document.getElementById(id);
  const {roles,instruments,venues}=BandRun;
  const accent=['#ffe497','#76edcf','#ffb487','#ffaaca','#bdb3ff'];
  const effects={连奏:'连奏',回声:'多连一音',和弦:'连奏加强',碎拍:'接碎拍',鼓花:'接鼓花',低音:'接反拍',跳进:'接跳音',扫弦:'滑奏',轮拨:'滑奏加强',和声:'接和弦',呼应:'接双音'};
  const codes=['KeyD','KeyF','KeyG','KeyH','KeyJ'];
  const short=BandRoll.short,clamp=x=>Math.min(1,Math.max(0,x));
  const set=(el,text)=>{if(el.textContent!==text)el.textContent=text};
  const buttons=(query,fn)=>document.querySelectorAll(query).forEach(el=>el.onclick=fn);
  const modal=$('panel'),shop=$('shop'),keys=$('keys'),arrival=$('arrival');
  const pointers=new Map(),down=new Map();
  let report=null,finalized=false,announced=false,inviteAt=Infinity,recordOrigin='';
  const finished=()=>r?.finish!=null||r?.ready||r?.accepted;
  function save(reason,close=false){
    if(!report||finalized)return;
    const outcome=finished()?'完成':reason;
    BandArchive.save(report.checkpoint(outcome));
    finalized=close;
  }
  $('mail').innerHTML=BandIcons.envelope();
  let r,audio,paused=false,changing=false,lock=0,signalEnd=0,shopId='',lineId='',failed=false;
  const trace=new StellarTrace($('trace'),i=>{if(!paused)r?.starNode(i)},()=>{if(!paused)r?.traced()});
  function picture(at){
    const name=venues[at].art;
    const src=({desert:'ruins',space:'room'})[name]||name;
    const url='url("'+(globalThis.BandArt?.[src]||'assets/'+src+'.webp')+'")';
    $('art').style.backgroundImage=url;
    $('wash').style.backgroundImage=url;
    $('art').style.transform='scale('+(at===3?1.36:at===11?1.08:1)+')';
    $('art').style.backgroundPosition='50% '+(at===3?'78%':at===11?'62%':'55%');
  }
  function signal(msg,seconds=2.1){
    const label=$('signal');label.hidden=!msg;set(label,msg);signalEnd=(r?.now||0)+seconds;
  }
  function setup(at,previous,cosmic=0){
    r=new BandRun({at,previous,time:audio.now(),emit,cosmic});
    report=new BandReport(r);finalized=announced=false;inviteAt=Infinity;
    arrival.hidden=true;shop.hidden=false;$('game').classList.remove('arrived');
    picture(at);paused=changing=false;shopId=lineId='';failed=false;
    $('game').className='';$('intro').hidden=$('home').hidden=true;
    $('end').hidden=$('last').hidden=$('quietPause').hidden=$('cadence').hidden=true;
    $('friend').hidden=$('trace').hidden=$('line').hidden=true;
    trace.stop();clearInput();BandStage.reset();BandRoll.clear();signal('');
    audio.star(5);audio.active(true);
    set($('place'),venues[at].name);set($('tune'),'♪ '+venues[at].title);
    if(at===9&&r.drawing)drawMode(r.drawing);
    r.tick(r.now);ui();$('shade').style.opacity=0;
  }
  // A fresh audio context prevents a skipped or retried scene's pre-scheduled
  // notes from leaking into the next one. Resume in the same pointer event.
  async function start(at=0,previous,cosmic=0){
    if(changing)return;
    save(previous?'重试':'切场',true);
    const token=++lock;
    changing=true;
    const before=audio;
    audio=new BandMusic();
    try{
      const ready=audio.resume();before?.close();await ready;
      if(token!==lock)return;
      modal.close();setup(at,previous,cosmic);
    }catch(err){
      changing=false;failed=true;console.error(err);modal.close();signal('轻点开始，打开声音',5);
    }
  }
  function move(next,black=false){
    if(!next||changing)return;
    save('完成',true);
    const token=++lock;
    changing=true;clearInput();
    const fade=audio.band?.gain;
    if(fade)fade.setTargetAtTime(0,audio.now(),black?.35:.16);
    $('shade').style.opacity=black?1:.9;
    setTimeout(()=>{
      if(token!==lock)return;
      if(fade)fade.setTargetAtTime(1,audio.now(),.16);
      setup(next.at,next.previous);
      if(document.hidden)openPage('pausePage');
    },black?2150:680);
  }
  function home(){
    save('退出',true);report=null;
    $('oldReports').hidden=BandArchive.count===0;
    lock++;modal.close();paused=false;changing=false;failed=false;
    r=null;audio?.close();audio=null;trace.stop();BandStage.reset();BandRoll.clear();picture(0);
    $('game').className='welcome';$('shade').style.opacity=0;
    for(const id of ['hud','legend','desk','last','quietPause','friend','signal','trace','end','line','cadence'])$(id).hidden=true;
    $('intro').hidden=$('home').hidden=false;clearInput();
  }
  function drawMode(kind){
    $('trace').hidden=false;$('desk').hidden=true;
    trace.start(kind);audio.star(0);
    signal(['从亮星出发，连到下一颗','转个弯，再接一颗星','顺着虚线，画出半颗星','连起五颗星，回到起点'][r.lesson],4);
  }
  function emit(type,a){
    report?.event(type,a);
    switch(type){
      case 'sound': audio.phrase(a);break;
      case 'hit':
        if(a.n.improv){
          const chord=audio.currentChord();audio.tone('chime',chord.mid[(a.n.lane+r.plan.bursts.reduce((x,y)=>x+y,0))%3],audio.now(),.12,.061,audio.fx);
        }else audio.hit(a.n);
        BandStage.strike(a.n.lane,r.now);
        BandRoll.earned(a.n,a.value,true,r.now);break;
      case 'catch':
        if(r.hasKeys)BandRoll.earned(a.n,a.value,false,r.now);break;
      case 'touch': audio.hit(a);BandStage.strike(a.lane,r.now);break;
      case 'offer': audio.cue('recruit');break;
      case 'join':
      case 'master':
      case 'upgrade':
        audio.cue(type==='join'?'recruit':type);
        BandStage.strike(a.voice,r.now);
        if(type==='master')BandStage.celebrate(a.voice,r.now);
        signal(type==='join'?roles[a.voice]+' 加入了　·　'+instruments[a.voice]:
          type==='master'?roles[a.voice]+' 满级　'+instruments[a.voice]+'掌声 ×3':
          roles[a.voice]+'　'+(a.level?effects[a.name]||a.name:'音价 +15%')+'　·　连击保留');
        break;
      case 'leave':signal('阿澈放下了贝斯',2.8);break;
      case 'return':signal('是那句熟悉的低音。',2.3);BandStage.strike(2,r.now);break;
      case 'invite':
        // Keep the chime separate from the last purchase. With the same row
        // occupied by the shop, a quick second tap mustn't spend the letter.
        inviteAt=Math.max(r.now+(r.now<signalEnd ? .72 : 0),r.departedAt+1.3);
        save('完成');break;
      case 'trace':drawMode(a);break;
      case 'point':audio.star(Math.min(5,a.i+1));BandStage.strike(Math.min(4,a.i),r.now);break;
      case 'traced':
        audio.star(5);signal('');
        if(a<4){trace.stop();$('trace').hidden=true}
        break;
      case 'curtain':move({at:10});break;
      case 'farewell':audio.farewell(a);BandStage.strike(a+1,r.now);break;
      case 'dark':move({at:11},true);break;
      case 'piano':
        audio.finaleNote(a);BandStage.strike(0,r.pianoAt);
        $('last').animate([{filter:'brightness(1.55)',translate:'0 3px'},{filter:'brightness(1)',translate:'0 0'}],260);
        break;
      case 'ending':save('完成',true);$('end').hidden=false;$('last').hidden=true;break;
    }
  }
  function clearInput(){
    pointers.clear();down.clear();
    for(const key of keys.children)key.classList.remove('pressed','held');
  }
  function buy(i){
    if(!r||paused||changing)return;
    r.tick(audio.now());
    if(r.buy(i))ui();
  }
  function keyboard(){
    const count=r.count,id=count+'/'+r.at+'/'+r.away;
    if(id===lineId)return;
    lineId=id;clearInput();keys.replaceChildren();
    for(let i=0;i<count;i++){
      const b=document.createElement('button');
      b.dataset.lane=i;b.style.setProperty('--accent',accent[i]);
      const left=r.away&&i===2;
      b.disabled=left;b.setAttribute('aria-label',roles[i]+' '+instruments[i]+' '+codes[i].slice(-1));
      b.innerHTML=(left?'<span>休止</span>':BandIcons.instrument(i)+'<span>'+instruments[i]+'</span><em>'+(count===1?'空格':codes[i].slice(-1))+'</em>');
      keys.append(b);
    }
  }
  // Only highlight playable notes. Multiple fingers can have a cue at once.
  function lightKeys(){
    if(!r?.hasKeys||!keys.children.length)return;
    const heads=[];
    for(const p of r.phrases)for(const n of p.notes){
      if(n.owner!=='hand'||n.safe||n.judged||heads[n.lane])continue;
      const d=n.time-r.now;
      if(n.holding||d<=.32&&d>=-.17)heads[n.lane]=n;
    }
    for(let i=0;i<keys.children.length;i++){
      const b=keys.children[i],n=heads[i];
      const phase=n?.holding?'held':!n?'':n.time-r.now<=Math.min(.172,r.seconds*.27)?'now':'next';
      if(b.dataset.cue!==phase)b.dataset.cue=phase;
      const symbol=!n?'':n.kind==='swipe'?(n.to>i?'▶':'◀'):n.kind==='hold'?'━':'✦';
      if(b.dataset.mark!==symbol)b.dataset.mark=symbol;
    }
  }
  function shops(){
    const count=r.count,id=count+'/'+r.at;
    if(id!==shopId){
      shopId=id;shop.replaceChildren();
      if(r.at<8)for(let i=0;i<count;i++){
        const b=document.createElement('button');
        b.dataset.voice=i;b.style.setProperty('--accent',accent[i]);
        b.innerHTML='<b>'+roles[i]+'</b><small></small><strong></strong><i></i>';
        b.onclick=()=>buy(i);shop.append(b);
      }
    }
    for(const [i,b] of Array.from(shop.children).entries()){
      const c=r.nextFor(i),gone=i===2&&r.away;
      const can=c?.enabled&&!gone,full=r.levels[i]===4;
      const label=gone?'暂别':c?c.gated?'先升夏禾':c.master?'掌声 ×3':c.level===0?'音价 ↑':effects[c.name]||c.name:full?'满级':'本站';
      const price=gone?'…':c?c.gated?'待解锁':can?'↑ '+short(c.cost):short(c.cost):full?'×3':'完成';
      b.disabled=!can;b.className=can?'ready':!c?'done':'';
      set(b.children[1],label);set(b.children[2],price);
      const scale=c?clamp(r.cash/c.cost):0;
      b.lastChild.style.width=(scale*100).toFixed(1)+'%';
      const info=roles[i]+' · '+(c?label+'　'+c.cost+' 掌声'+(c.missing?'　还差 '+c.missing:''):label+' '+price);
      if(b.title!==info){b.title=info;b.setAttribute('aria-label',info)}
    }
  }
  function ui(){
    if(!r)return;
    const playing=r.hasKeys,quiet=r.at>=10;
    $('hud').hidden=quiet;$('legend').hidden=!playing;
    $('desk').hidden=!playing;$('quietPause').hidden=!quiet||r.finish!==null;
    $('last').hidden=r.at!==11||r.finish!==null;
    $('cadence').hidden=!r.completedStar||r.coda<3||r.coda>=23;
    $('friend').hidden=!r.canJoin;
    if(r.canJoin)set($('friend').firstElementChild,'＋ '+roles[r.guest]+' 入队');
    if(r.now>signalEnd||r.canJoin)$('signal').hidden=true;
    if(quiet)return;
    const button=$('destination'),ready=r.ready&&r.now>=inviteAt;
    if(ready&&!announced){
      announced=true;audio.cue('invite');
      const actChange=r.venue.act!==venues[r.at+1].act;
      const label=actChange?'下一幕':'下一站';
      set($('nextVenue'),label+'　'+r.icon);
      $('game').classList.add('arrived');
      if(r.now>=signalEnd)signal('收到邀请函　·　'+r.icon,2.6);
    }
    arrival.hidden=!ready;shop.hidden=ready;
    button.disabled=!ready;button.classList.toggle('live',ready);
    const cosmos=r.at===9;
    const target=cosmos?(r.completedStar?'星际合奏':r.drawing?'指挥 · '+['连线','转向','半星','画星'][r.lesson]:'星光 '+Math.floor(100*r.progress)+'%'):
      ready?'已解锁　'+r.icon:r.at===8?'星际巡演　'+r.livePhrases+'/17':'下一站　'+r.icon;
    set($('dest'),target);button.lastElementChild.style.width=100*r.progress+'%';
    set($('cash'),short(r.at>=8?r.earned:r.cash));
    if(!playing){$('line').hidden=true;return}
    keyboard();if(!ready)shops();
    const p=r.plan||r.phrases[0];
    if(p){
      const manual=p.notes.filter(n=>n.owner==='hand').length;
      set($('numbers'),'原谱 '+p.notes.length+'　亲弹 '+manual);
    }
    const bar=r.plan,rest=bar?.solo;
    const auto=r.now<r.autoUntil;
    const soon=r.phrases.find(p=>p.time>r.now&&p.time-r.now<=r.seconds*2);
    const invite=r.choices.find(c=>c.join);
    const next=r.choices.filter(c=>!c.gated&&!c.join).sort((a,b)=>a.cost-b.cost)[0];
    const note=r.phrases.flatMap(p=>p.notes).find(n=>!n.judged&&!n.safe&&n.owner==='hand'&&n.time>r.now);
    set($('combo'),r.combo?'连击 '+r.combo:r.at===9?'指挥练习':'♪ '+r.venue.bpm);
    let hint='金音亲弹　白点连奏　青音代奏';
    if(ready)hint='本站完成　点邀请函出发';
    else if(bar?.improv)hint='即兴八拍　任意连点';
    else if(auto)hint='接奏中　连击保留';
    else if(r.canJoin)hint='点台下的乐手加入';
    else if(soon?.improv)hint='下一句　即兴连点';
    else if(soon?.solo)hint='下一句　可松手升级';
    else if(rest)hint=next?.enabled?'间奏　点亮起的名字升级':'间奏　可松手';
    else if((r.at===0&&r.beat<15)||!bar)hint='金音到线，点下琴键';
    else if(note?.kind==='hold')hint='粉色长尾　按住到尾端';
    else if(note?.kind==='swipe')hint='沿箭头滑到邻键';
    else if(!r.active&&r.now-r.start>3&&(!invite||r.beat%8<4))hint='轻声代奏中　亲弹掌声更多';
    else if(next?.enabled)hint='点亮起的名字升级';
    else if(r.at===8)hint='每句弹中一音，点亮邀请函';
    else if(cosmos)hint='跟着旋律，点亮星空';
    else if(r.beat%8>=4&&invite)hint='新伙伴还差 '+short(invite.missing)+' 掌声';
    else if(r.beat%8>=4&&next)hint=roles[next.voice]+'升级还差 '+short(next.missing);
    set($('hint'),hint);
    const line=$('line');
    line.hidden=true;
    if(!r.canJoin&&$('signal').hidden&&r.at===0&&r.beat<16){
      line.hidden=false;set(line,r.beat<7?'按准有掌声　漏拍不扣分':'可以松手，音乐会继续');
    }else if(!r.canJoin&&$('signal').hidden&&r.at===1&&r.beat<7){
      line.hidden=false;set(line,'金音连成一排时，同时按下');
    }
  }
  function press(lane,id){
    if(!r||paused||changing||!r.hasKeys||lane<0||lane>=r.count||r.away&&lane===2)return;
    const t=audio.now();
    let matched=false;
    for(const [other,v] of down)if(other!==id&&v!==lane&&r.slide(v,lane,t))matched=true;
    down.set(id,lane);
    keys.children[lane]?.classList.add('pressed');
    const accepted=matched||r.tap(lane,t);
    report.press(lane,t,accepted);
    const b=keys.children[lane];
    if(b){
      clearTimeout(b.flashTimer);
      b.classList.toggle('struck',accepted);
      if(accepted)b.flashTimer=setTimeout(()=>b.classList.remove('struck'),145);
    }
  }
  function release(id){
    if(!down.has(id))return;
    const lane=down.get(id);down.delete(id);
    if(!Array.from(down.values()).includes(lane)){
      keys.children[lane]?.classList.remove('pressed');
      if(r?.hasKeys&&!paused&&!changing)r.release(lane,audio.now());
    }
  }
  keys.onpointerdown=e=>{
    const b=e.target.closest('[data-lane]');if(!b||b.disabled||e.button!==0)return;
    e.preventDefault();keys.setPointerCapture(e.pointerId);
    const lane=+b.dataset.lane;pointers.set(e.pointerId,lane);press(lane,e.pointerId);
  };
  function slide(e){
    const from=pointers.get(e.pointerId);
    if(from==null||paused||changing||!r?.hasKeys)return;
    const b=keys.getBoundingClientRect(),to=Math.floor(r.count*(e.clientX-b.left)/b.width);
    if(to!==from&&to>=0&&to<r.count)r.slide(from,to,audio.now());
  }
  keys.onpointermove=slide;
  for(const event of ['pointerup','pointercancel','lostpointercapture'])keys.addEventListener(event,e=>{
    if(event==='pointerup')slide(e);
    pointers.delete(e.pointerId);release(e.pointerId);
  });
  function page(name){
    for(const section of modal.children)section.hidden=section.id!==name;
    if(!modal.open)modal.showModal();
    modal.scrollTop=0;
  }
  function openPage(name){
    if(changing)return;
    if(r&&!paused){
      if(!r.accepted)r.tick(audio.now());
      if(changing)return;
      save('进行中');
      paused=true;
      audio.ctx.suspend().catch(()=>{});
      trace.release();clearInput();
      for(const p of r.phrases)for(const n of p.notes)if(n.holding)n.safe=true;
      set($('chapter'),'第'+'一二三四五六'[r.venue.act]+'幕　·　'+r.venue.title);
      set($('pausedAt'),r.venue.name);
    }
    page(name);
  }
  async function resume(){
    modal.close();
    if(!paused||!r)return;
    await audio.resume();paused=false;
  }
  function pauseBack(){
    if(!$('records').hidden){
      if(recordOrigin==='pause')page('pausePage');
      else resume();
      return;
    }
    if(!r)modal.close();
    else if(!$('pausePage').hidden||!$('score').hidden)resume();
    else page('pausePage');
  }
  modal.addEventListener('cancel',e=>{e.preventDefault();pauseBack()});
  window.addEventListener('keydown',e=>{
    if(e.repeat||e.metaKey||e.altKey||e.ctrlKey||modal.open)return;
    if(e.code==='Escape'&&r){openPage('pausePage');return}
    if(!r||paused||changing)return;
    const space=e.code==='Space';
    if(!space&&!codes.includes(e.code))return;
    e.preventDefault();
    if(r.drawing){if(space)trace.step();return}
    if(r.at===11){if(space||e.code==='KeyD')r.tap(0,audio.now());return}
    press(space?0:codes.indexOf(e.code),e.code);
  });
  window.addEventListener('keyup',e=>release(e.code));
  window.addEventListener('blur',()=>{if(r&&down.size)openPage('pausePage')});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&r&&r.finish==null&&!paused)openPage('pausePage')});
  $('start').onclick=()=>start(0);
  $('friend').onclick=()=>buy(r.guest);
  $('last').onpointerdown=e=>{e.preventDefault();if(!paused&&!changing)r.tap(0,audio.now())};
  $('last').onclick=e=>{if(!e.detail&&!paused&&!changing)r.tap(0,audio.now())};
  $('destination').onclick=$('depart').onclick=()=>{if(!paused&&!changing&&announced)move(r.advance())};
  buttons('.reports',()=>{
    recordOrigin=modal.open?'pause':'direct';
    openPage('records');BandArchive.show();
  });
  window.addEventListener('pagehide',()=>save('离开'));
  $('cadence').onclick=()=>{if(r.completedStar){r.coda=23;$('cadence').hidden=true}};
  $('title').onclick=home;$('again').onclick=()=>start(0);
  $('retry').onclick=()=>start(r.at,r.incoming,r.selection);
  $('compare').onclick=()=>{
    const p=r.plan||r.phrases[0];if(!p)return;
    openPage('score');BandRoll.compare(r,p);
  };
  $('explain').onclick=()=>page('guide');
  buttons('.pause',()=>openPage('pausePage'));buttons('.back',pauseBack);
  buttons('.resume',resume);buttons('.select',()=>openPage('routes'));
  for(let i=0;i<=venues.length;i++){
    const b=document.createElement('button');
    const v=venues[i];
    b.innerHTML=v?'<b>'+'一二三四五六'[v.act]+'</b>'+v.name:'✦　直接试画星';
    b.dataset.at=i;b.onclick=()=>v?start(i):start(9,undefined,4);
    $('routeList').append(b);
  }
  let lastUI=0;
  function process(){
    if(!r||paused||changing||failed)return;
    const now=audio.now();r.tick(now);
    if(changing)return;
    audio.active(r.active||r.at>=10||!!r.drawing||r.completedStar||r.now-r.start<3||r.protecting&&r.now<r.autoUntil);
    for(const p of r.phrases)for(const n of p.notes)if(!n.struck&&n.time<=now+.03){
      BandStage.strike(n.lane,n.time);n.struck=true;
    }
  }
  function animate(ms){
    requestAnimationFrame(animate);
    if(paused||changing||document.hidden||failed)return;
    process();
    if(ms-lastUI>=60){ui();lastUI=ms}
    const age=!r||r.at===0?'child':r.at<5?'young':r.at>=10||r.completedStar?'old':'adult';
    const chapter=!r?0:r.at===11?6:r.at===10||!r.hasKeys?5:Math.min(3,r.venue.act);
    const layout=BandRoll.resize(r?.count||1,!r);
    const applause=r?.at===9?Math.min(120,42+r.earned/900000):r?.at===10?120:
      r?Math.round([0,6,18,28,45,66,79,89,102][r.at]+r.progress*(r.at===0?6:14)):0;
    BandSky.render(ms,r);
    BandStage.frame(ms,r?.now||0,{
      chapter,started:!!r,age,world:r?.venue.art||'room',layout:chapter>=5?null:layout,
      audience:applause,friends:r?r.count-1:0,absent:r?.away?[2]:[],offer:r?.canJoin,
      offerAt:r?.guestAt,arrival:r?.arrival??-100,beat:r?.beat??ms/800,key:r?.tier||0,
      farewell:r?.farewell||0
    });
    lightKeys();BandRoll.frame(r);if(trace.kind)trace.frame(ms);
  }
  home();
  if(new URLSearchParams(location.search).has('playtest'))openPage('routes');
  requestAnimationFrame(animate);setInterval(process,28);
})();
