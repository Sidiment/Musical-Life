'use strict';
(()=>{
  const $=id=>document.getElementById(id),root=$('life'),sheet=$('sheet');
  const {Run,fmt}=StellarScore,stage=VoyageStage,roll=StellarRoll;
  const pause=$('break'),lesson=$('lesson'),encore=new StellarEncore($('encore'));
  const trial=globalThis.CampusPanel;
  const write=(node,text)=>{if(node.textContent!==String(text))node.textContent=text};
  const show=(node,on)=>{if(node.hidden===!!on)node.hidden=!on};
  const goalScore=r=>fmt(r.target).replace('.00万','万');
  const keys=['D','F'],pips=Array.from({length:8},()=>document.createElement('i'));
  $('rhythm').append(...pips);
  $('view').src=globalThis.campusArt||'assets/school.webp';
  $('start').firstElementChild.innerHTML=instrumentIcon('piano');
  $('friend').querySelector('.tag').textContent='＋ 招募阿澈';
  $('place').firstElementChild.textContent='放学以后';
  for(const [i,name] of ['钢琴','小提琴'].entries()){
    const key=document.createElement('button');
    key.dataset.lane=i;key.className='ivory';
    key.setAttribute('aria-keyshortcuts',keys[i]);key.setAttribute('aria-label',name+' '+keys[i]);
    key.innerHTML=instrumentIcon(i?'violin':'piano')+'<span>'+name+'<small>'+keys[i]+'</small></span>';
    key.onclick=e=>{if(e.detail===0)press(i)};
    $('keys').append(key);
  }
  let game=null,audio=new StellarMusic(),starting=false,panel='',message='',until=-2,sig='',finished=false;
  function say(text,seconds=2.2){message=text;until=game.now+seconds}
  function emit(kind,n){
    const r=game,t=audio.now();
    if(r.quick&&kind==='phrase'){
      trial.cue(r,audio,say);
      return;
    }
    switch(kind){
      case 'beat':{
        const at=r.start+n*r.interval;
        audio.pulse(n,at,1);
        if(r.eventPhase==='intro'&&n%8===7)audio.fanfare(1,at);
        break;
      }
      case 'sound':{
        audio.note(n,n.time);
        if(r.campus){
          if(n.backing){if(n.partner&&n.main)stage.strike(2,n.time)}
          else stage.strike(n.owner==='partner'?2:n.lane,n.time);
        }else{
          stage.strike(n.owner==='friend'&&n.lane===1?2:n.lane,n.time);
          if(n.partner&&n.lane===1&&n.main)stage.strike(2,n.time);
        }
        break;
      }
      case 'hit':
        audio.accent(n,t);stage.strike(n.lane,t);
        if(r.campus&&r.combo===6&&r.multiplier===3)say('连击爆发 · 手弹与接奏 ×3',1.2);
        break;
      case 'reward':roll.light(n.head.lane,t,n.total,true,n.head.quality,n.assist);break;
      case 'auto':
        if(!r.campus||!n.hit)roll.light(n.lane,n.time,(n.owner==='hand'||!r.campus&&n.lane===r.focus?.lead)?n.value:0);
        break;
      case 'cheer':
        audio.tone('bell',60+(audio.root??48)%12+[0,audio.minor?3:4,7,12,7][(r.eventHits-1)%5],t,.115,.044);
        roll.light(n.lane,t,n.value,true);stage.strike(n.lane,t);break;
      case 'purchase':audio.cue('upgrade',t);say('已买下《'+n.name+'》',1.6);break;
      case 'edition':say('《'+n+'》'+(r.campus?'  ·  单音 ×3':''),1.8);break;
      case 'offer':audio.cue('invite',t);say(r.campus?'阿澈能接住快音 · 青音 ×4':'阿澈带着大提琴来了',3);break;
      case 'recruit':
        audio.cue('recruit',t);stage.strike(2,t);
        say(r.campus?'阿澈  「你起头，快的我来接！」':'阿澈  「听，重拍会亮起来。」',3);break;
      case 'upgrade':
        audio.cue('upgrade',t);
        say(n.id==='gain'&&r.campus?'手弹翻倍  ·  +'+fmt(r.manual):n.detail,2.3);break;
      case 'passed':audio.cue('invite',t);say('演出达标！',2);break;
      case 'phrase':{
        if(n==='rest'){
          if(r.campus&&!r.qualified){
            const best=Math.max(...[r.phrase-1,r.phrase-2].map(b=>r.phraseScores.get(b)||0));
            say('本轮 '+fmt(best)+' / '+goalScore(r)+' · 稍后再试',4);
          }else{audio.cue('invite',t);say('全员合奏 · 听一会儿',3.7)}
        }else if(r.campus&&r.plan.echo){
          say('再奏同一句  '+r.plan.echo.from+' → '+r.plan.music.taps+' 下',3.2);
        }else if(r.campus&&r.edition===3&&r.plan.offset%8===3){
          audio.cue('invite',t);say('接下来两句，任一句拿到 '+goalScore(r),4.6);
        }else if(!r.campus&&n==='peak')say('最后两句 · 全力演奏',1.9);
        break;
      }
    }
  }
  function closePanel(){
    if(lesson.open)lesson.close();
    if(game?.menu)game.shop(false);
    sig='';
  }
  function offers(r){
    if(panel==='goal')return [];
    if(panel==='score'){
      const b=r.nextBook;
      if(!b)return [];
      return [{...b,name:'购买《'+b.name+'》',detail:r.campus?
        '首句手弹 '+b.from+' → '+b.density+' 下':'每句 '+b.from+' → '+b.density+' 音 · ×'+b.factor}];
    }
    return r.items().filter(x=>x.partner===(panel==='band'));
  }
  function graph(r){
    const book=panel==='score'&&r.campus&&r.nextBook;
    show($('forecast'),!!book);
    const band=panel==='band'&&r.campus&&r.lv<3;
    show($('ceiling'),!!book||band);
    if(book||band){
      const from=book?book.fromPoints:r.example(r.edition).points;
      const to=book?book.toPoints:r.example(r.edition,0,r.lv+1).points;
      write($('ceiling').lastElementChild,fmt(from)+' → '+fmt(to));
    }
    if(!book)return;
    if(trial){trial.forecast(r,book.level);return}
    const bars=$('bars');bars.replaceChildren();
    let shared=false;
    for(let i=0;i<8;i++){
      const mode=CampusChart.sectionMode(book.level,i);
      const p=CampusChart.phrase(book.level,i,r.lv,r.owned.has('double'),mode);
      const col=document.createElement('span');
      col.innerHTML='<b>'+p.difficulty+'</b><i><em></em></i>';
      col.querySelector('i').style.height=p.rawDifficulty*78/CampusChart.maxDifficulty+'%';
      col.querySelector('em').style.height=p.difficulty*100/p.rawDifficulty+'%';
      col.title=p.section+' · 手弹 '+p.taps+' 下，难度 '+p.difficulty;
      bars.append(col);shared||=p.difficulty<p.rawDifficulty;
    }
    write($('legend'),shared?'金色手弹 · 青色分担':'每柱 8 拍');
  }
  function openPanel(kind){
    const r=game;
    if(!r||r.quick||lesson.open||pause.open||r.ready||starting)return;
    if(kind==='band'&&r.offer){r.recruit();paint();return}
    if(kind==='band'&&!r.lv)kind='goal';
    if(kind==='score'&&!r.nextBook)kind='goal';
    if(!r.campus&&isFinite(r.peakAt))return;
    panel=kind;
    r.shop(true);
    $('portrait').innerHTML=kind==='self'?instrumentIcon('piano'):kind==='band'?instrumentIcon('cello'):
      '<svg aria-hidden="true"><use href="#'+(kind==='goal'?'letterIcon':'bookIcon')+'"/></svg>';
    graph(r);
    write($('learn'),{self:'演奏技巧',band:'阿澈 · 大提琴',score:'升级乐谱',goal:'街角酒吧的邀约'}[kind]);
    $('options').replaceChildren();
    if(kind==='goal'){
      const steps=r.campus?['买下《下课铃》','买下《晚自习》','买下《运动会》','高潮任一句达到 '+goalScore(r)]:['邀请阿澈加入','学会全部技巧','熟练度达到 100%'];
      for(const label of steps){
        const el=document.createElement('div');el.className='objective';
        el.innerHTML='<span>'+label+'</span><b></b>';$('options').append(el);
      }
    }else for(const it of offers(r)){
      const btn=document.createElement('button');
      btn.dataset.up=it.id;
      btn.innerHTML='<span><strong></strong><small></small></span><span class="price"></span>';
      btn.onclick=()=>{
        r.tick(audio.now());
        if(!lesson.open||r.ready)return;
        if(it.id==='book'?r.buyBook():r.buy(it.id)){closePanel();paint()}
      };
      $('options').append(btn);
    }
    paintPanel(r);lesson.showModal();
  }
  function paintPanel(r){
    write($('money'),fmt(r.applause));
    write($('protected'),r.combo?'乐队代奏 · 保留 '+r.combo+' 连击':'乐队代奏 · 连击保留');
    let role='',detail='';
    if(panel==='goal'){
      role=r.campus?'校园音乐节 · 演出要求':'原版 · 演出要求';
      const states=r.campus?[
        ...[1,2,3].map(i=>[r.edition>=i,r.pending?.level===i?'换谱中':r.nextBook?.level===i?fmt(r.nextBook.price):'待解锁']),
        [r.qualified,fmt(r.best)]
      ]:[[r.lv>0,'待加入'],[r.owned.size===5,r.owned.size+' / 5'],[r.mastery===1,Math.floor(r.mastery*100)+'%']];
      for(const [i,row] of [...$('options').children].entries()){
        const [done,label]=states[i];
        row.classList.toggle('complete',done);write(row.lastChild,done?'已完成':label);
      }
      detail=!r.campus?'完成后演奏两句高潮，听一轮合奏。':r.qualified?
        '演出达标！合奏结束后，打开街角酒吧的来信。':!r.lv?
        (r.offer?'可以独自演奏。招募阿澈能分担快音，接奏每音得 4 倍掌声。':'《下课铃》第一句后，阿澈会来帮忙。每本新谱的单音收益变为 3 倍。'):
        '《运动会》有两句高潮，手弹和接奏都计分。没达标可以继续升级再试。';
    }else{
      const list=offers(r);
      if(panel==='self'){
        role='手弹 +'+fmt(r.manual)+'  ·  代奏 +'+fmt(r.unit);
        detail=r.campus?'一次按一个键。精准多得 50%，两键同按交给乐队。':'花掌声不会降低熟练度。';
      }else if(panel==='band'){
        role=r.campus?'已接奏 '+r.playedByBand+' 音 · +'+fmt(r.assistTotal):'金星 · Lv.'+r.lv;
        detail=r.campus?'弹准金音，相连的每个青音值 '+r.relay+' 倍。':'金星能为重拍带来更高的奖励。';
      }else{
        const b=r.nextBook;
        role='当前《'+r.title+'》';
        detail=r.campus&&b?'每音 +'+fmt(b.fromValue)+' → +'+fmt(b.toValue)+'  ·  '+
          ['','校铃切分','小调三连音','进行曲与鼓点'][b.level]:'主奏更密，收益提高。';
      }
      for(const [i,btn] of [...$('options').children].entries()){
        const it=list[i];if(!it){btn.disabled=true;continue}
        write(btn.querySelector('strong'),it.name);write(btn.querySelector('small'),it.detail);
        btn.dataset.done=!!it.done;
        btn.disabled=it.done||it.locked||it.price>r.applause||r.qualified;
        btn.style.setProperty('--progress',Math.min(1,r.applause/it.price));
        write(btn.lastElementChild,it.done?'已学会':it.locked?'待解锁':fmt(it.price));
      }
    }
    write($('role'),role);write($('example'),detail);
  }
  for(const [id,kind] of [['selfShop','self'],['bandShop','band'],['friend','band'],['scoreShop','score'],['growth','goal']]){
    const btn=$(id);
    btn.onpointerdown=()=>{if(game&&!btn.disabled)game.cover()};
    btn.onclick=()=>openPanel(kind);
  }
  $('closePanel').onclick=closePanel;
  lesson.oncancel=e=>{e.preventDefault();closePanel()};
  lesson.onclick=e=>{
    if(e.target!==lesson)return;
    const b=lesson.getBoundingClientRect();
    if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closePanel();
  };
  function tile(id,name,sub,fill,state){
    const btn=$(id);
    write(btn.querySelector('b'),name);write(btn.querySelector('small'),sub);
    btn.dataset.state=state;btn.disabled=state==='done'||state==='waiting';
    btn.style.setProperty('--fill',Math.max(0,Math.min(1,fill))*100+'%');
  }
  function shops(r){
    const end=r.campus?r.qualified:isFinite(r.peakAt);
    show($('friend'),r.offer&&r.now-r.guestAt>.52&&!r.eventPhase);
    show($('shops'),!end);show($('action'),end);
    if(end){
      const button=$('action');
      button.disabled=!r.ready;button.classList.toggle('available',r.ready);
      write(button,r.ready?'查看下一场邀请  ›':r.phrase>=r.restAt?'全员合奏':r.campus?'已达标 · 继续演奏':'压轴演出');
      return;
    }
    const price=(id,title,item,ready)=>{
      if(!item){tile(id,title,'已满级',1,'done');return}
      const diff=item.price-r.applause;
      tile(id,title,diff>0?'差 '+fmt(diff):ready,r.applause/item.price,diff>0?'saving':'ready');
    };
    const items=r.items(),hero=items.filter(it=>!it.partner),band=items.filter(it=>it.partner);
    const rank=arr=>arr.filter(x=>x.done).length+'/'+arr.length;
    const next=arr=>arr.filter(it=>!it.done&&!it.locked).sort((x,y)=>x.price-y.price)[0];
    price('selfShop','自己 '+rank(hero),next(hero),'升级技巧');
    if(r.lv)price('bandShop',r.campus?'阿澈 ×'+r.relay:'阿澈 '+rank(band),next(band),'升级伙伴');
    else if(r.offer)tile('bandShop','招募阿澈',r.campus?'接奏 ×4':'点击加入',1,'ready');
    else if(r.campus)tile('bandShop','大提琴',r.edition?'即将登台':'等下课铃',r.edition?(r.beat%8)/8:0,'locked');
    else tile('bandShop','伙伴',r.earned>=r.hireGoal?'正在赶来':'差 '+fmt(r.hireGoal-r.earned),r.earned/r.hireGoal,'waiting');
    const b=r.nextBook;
    if(r.pending)tile('scoreShop',r.pending.name,Math.max(1,Math.ceil(8*r.pending.at-r.beat))+' 拍后换谱',1,'waiting');
    else if(!b&&r.campus)tile('scoreShop','运动会','查看目标',1,'info');
    else price('scoreShop','乐谱 '+r.edition+'/3',b,r.campus?'买'+b?.name:'新谱 ×'+b?.factor);
  }
  function festival(r){
    const phase=r.eventPhase,left=8-Math.floor(r.eventBeat);
    const live=phase==='encore',intro=phase==='intro';
    const present=live||intro&&left<=4||phase==='outro'&&left>4;
    show($('festival'),present);root.classList.toggle('cheering',live);
    if(!present)return;
    write($('eventName'),r.eventName);
    write($('eventLine'),intro?'准备连点  '+left:live?'自由连点  '+r.eventHits:'全员合奏');
    write($('eventPrize'),intro?'任意琴键 · 不用跟拍':live?'每下 +'+fmt(r.cheerValue)+'   共 +'+fmt(r.eventEarned):
      r.eventHits?r.eventHits+' 下  ·  掌声 +'+fmt(r.eventEarned):'松开手，听乐队演奏');
    $('clock').firstElementChild.style.width=(live?left*12.5:intro?left*25:(left-4)*25)+'%';
  }
  function paint(){
    const r=game,t=r.now;
    trial?.live(r);
    const key=[r.index,r.combo,r.protected,r.lv,r.offer,r.applause,r.owned.size,r.edition,
      r.ready,r.menu,r.qualified,Math.floor(r.beat*2),message,t<until].join('/');
    if(sig===key)return;sig=key;
    if(lesson.open)paintPanel(r);
    write($('cash'),fmt(r.applause));write($('income'),'代奏 +'+r.unit+'  手弹 +'+r.manual);
    const p=r.plan;
    write($('place').firstElementChild,r.title);
    write($('part'),!r.campus?'原版校园':r.eventPhase?'音乐节':p?.mode==='rest'?'乐队合奏':p?
      (p.echo?'再奏':p.music.section)+' · '+p.music.taps+' 下':'校园');
    show($('duet'),r.campus&&r.lv>0&&!r.eventPhase&&!!p?.music.assists);
    if(r.campus)write($('duet'),r.helped?'阿澈 +'+fmt(r.helped):'阿澈接 '+(p?.music.assists||0)+' 音');
    const goal=r.campus?(r.qualified?'达标':r.edition===3?'最高':'邀约'):'熟练度';
    const steps=r.edition;
    write($('goalName'),goal);
    write($('percent'),r.campus?(r.edition===3?fmt(r.best):steps+'/4'):Math.floor(100*r.mastery)+'%');
    $('meter').firstElementChild.style.width=100*(r.campus&&r.edition<3?steps/4:r.mastery)+'%';
    root.classList.toggle('peak',!!r.playingPeak);
    root.classList.toggle('boost',!!r.campus&&r.multiplier===3);
    show($('combo'),r.combo>=2&&r.phrase<r.restAt);
    write($('combo'),r.combo+' 连击'+(r.protected?' · 保护':r.campus&&r.multiplier===3?' ×3':''));
    if(r.quick)trial.progress(r);
    else {shops(r);festival(r)}
    pips.forEach((pip,i)=>pip.classList.toggle('on',Math.floor(r.beat)%8===i));
    const flag=r.eventPhase==='intro'&&r.eventBeat<4?'校园音乐节 · 即将开始':r.eventPhase?'':r.playingPeak&&!r.quick?
      '高潮 '+(p.offset%8-3)+'/2 · '+fmt(r.points)+(r.qualified?'  达标':' / '+goalScore(r)):t<until?message:'';
    show($('flag'),!!flag);if(flag)write($('flag'),flag);
    show($('rhythm'),!flag&&!r.eventPhase);
  }
  async function begin(fresh,quick=false){
    if(starting)return;
    starting=true;
    const output=fresh?new CampusMusic():new StellarMusic();
    try{await output.resume()}catch{
      output.ctx?.close();write($('welcome').lastElementChild,'请点一下按钮开启声音');return;
    }finally{starting=false}
    if(pause.open)pause.close();closePanel();audio.ctx?.close();audio=output;
    const t=audio.now(),Engine=trial?CampusTrial.TrialRun:fresh?CampusRun:Run;
    game=new Engine({id:'school',fast:true,seed:233,start:t+2.35,emit,quick});
    stage.reset();encore.clear();finished=false;sig='';
    root.classList.add('running');root.classList.toggle('fresh',fresh);
    for(const id of ['welcome','sign','friend','flag','combo','festival'])show($(id),false);
    for(const id of ['deck','hud','selectScene'])show($(id),true);
    trial?.start(game);
    roll.reset(game);game.tick(t);
    say(quick?'金音到线时，按同侧琴键':fresh?'攒 560 掌声 · 买下《下课铃》':'原版对照 · 校园',4.3);paint();
  }
  function stop(won=false){
    if(!game||starting||pause.open||lesson.open)return;
    const r=game;
    finished=won;audio.ctx.suspend();
    pause.classList.toggle('won',won);
    write($('branch'),won?'校园音乐节 · 演出完成':r.campus?'校园音乐节 · 新版':'校园 · 原版对照');
    write($('pauseTitle'),won?'街角酒吧的来信':'暂停演奏');
    write($('recap'),won?'“我们为你们留了靠窗的位置。\n周五晚上，'+(r.lv?'带着大提琴来吧。':'来弹首曲子吧。')+'”\n\n'+
      (r.campus?'高潮最高 '+fmt(r.best)+(r.lv?'\n阿澈共接 '+r.playedByBand+' 音 · +'+fmt(r.assistTotal):''):'校园熟练度 100%')+'\n校园试玩到此结束':
      (r.campus?'弹准金音，阿澈接的青音得多倍掌声。\n白色重奏跟着前一个金音响起。':'保留线上快速选场的校园规则。')+'\n电脑按 D、F，手机点对应琴键。');
    show($('resume'),!won);
    write($('again'),won?'再奏一次':'重试本场  R');
    write($('switch'),r.campus?'体验原版对照':'体验新版校园');
    trial?.report(r,won);
    pause.showModal();pause.scrollTop=0;
  }
  function resume(){
    if(finished||!pause.open||starting)return;
    pause.close();if(!document.hidden)audio.resume();
  }
  $('start').onclick=()=>begin(true,!!trial);
  $('choose').onclick=()=>begin(!!trial);
  $('selectScene').onclick=()=>stop();
  $('action').onclick=()=>{if(game?.ready)stop(true)};
  $('resume').onclick=resume;
  $('again').onclick=()=>begin(!!game.campus,game.quick);
  $('switch').onclick=()=>trial?begin(true,!game.quick):begin(!game.campus);
  pause.oncancel=e=>{e.preventDefault();resume()};
  function press(lane,device='键盘'){
    if(starting||!game||lesson.open||pause.open||document.hidden)return;
    if(audio.ctx.state!=='running'){audio.resume();return}
    game.inputTypes?.add(device);
    game.tap(lane,audio.now());paint();
  }
  for(const el of [$('keys'),sheet]){
    el.addEventListener('pointerdown',e=>{
      if(!game||e.button!==0)return;
      const rect=el.getBoundingClientRect();
      e.preventDefault();press(Number(e.clientX>=rect.left+rect.width/2),e.pointerType==='touch'?'触屏':e.pointerType==='pen'?'触控笔':'鼠标');
    });
  }
  window.addEventListener('keydown',e=>{
    if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||starting||lesson.open)return;
    if(e.code==='KeyR'&&game){e.preventDefault();begin(!!game.campus,game.quick);return}
    if(e.code==='KeyI'&&game&&trial&&!pause.open){trial.toggle(game);return}
    if(e.code==='KeyP'&&game){e.preventDefault();pause.open?resume():stop();return}
    if(pause.open)return;
    if(!game&&e.code==='Space'&&document.activeElement===document.body){e.preventDefault();begin(true,!!trial);return}
    if(!game)return;
    const i=e.code==='Space'&&game.eventPhase==='encore'?0:keys.indexOf(e.code.slice(3));
    if(i>=0){e.preventDefault();press(i)}
  });
  window.addEventListener('resize',()=>roll.resize());
  document.addEventListener('visibilitychange',()=>{
    if(!game||pause.open)return;
    if(document.hidden){game.rec?.pause();audio.ctx.suspend()}else audio.resume();
  });
  function tick(){
    if(game&&!starting&&!document.hidden&&!pause.open){
      game.tick(audio.now());
      if(game.quick&&game.ready)stop(true);
    }
  }
  setInterval(tick,24);
  function frame(ms){
    if(!starting&&!pause.open&&!document.hidden){
      tick();const r=game;
      if(r)paint();
      stage.frame(ms,audio.now(),{chapter:1,started:!!r,age:'young',world:'school',layout:r?roll.layout:null,
        audience:r?.seats??21,friends:r?.friends??1,offer:r?.offer,offerAt:r?.guestAt,
        arrival:r?.arrival,beat:r?.beat??ms/715,key:1,farewell:0});
      encore.frame(ms,r,roll.layout);roll.frame(r);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
