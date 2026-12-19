'use strict';
(()=>{
  const $=id=>document.getElementById(id);
  const {Run,destinations,powers,people,labels,instruments,stations,fmt}=StellarScore;
  const root=$('life'),stage=VoyageStage,roll=StellarRoll,picker=$('picker'),lesson=$('lesson');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const art=id=>globalThis.gameArtwork?.[id]||'assets/'+id+'.webp';
  const write=(el,text)=>{if(el.textContent!==String(text))el.textContent=text};
  const show=(el,on)=>{if(el.hidden===!!on)el.hidden=!on};
  const joinText=['六连音交给我，我们一起弹。','听，重拍会亮起来。','跟着我的手，扫过琴弦。','按住第一个音，听它走远。'];
  const figureNames={arc:'月弧',wave:'潮汐',triangle:'三重奏',star:'五颗星'};
  const held=new Map(),letters='DFGHJ';
  const pips=Array.from({length:8},()=>document.createElement('i'));
  $('rhythm').append(...pips);
  $('start').firstElementChild.innerHTML=instrumentIcon('piano');
  let game=null,audio=new StellarMusic(),starting=false,background='',tab='self',previous='',until=-10,notice='';
  const encore=new StellarEncore($('encore'));
  const trace=new StellarTrace($('trace'),i=>game.node(i),()=>game.traced());
  function announce(text,seconds=2.25){notice=text;until=game.now+seconds}
  function scene(id,animate=true){
    if(id==='room'&&$('scene').clientWidth>$('scene').clientHeight*1.19)id='attic';
    if(id===background)return;
    const img=$('view'),parent=$('backdrop'),was=background;
    parent.querySelector('.old')?.remove();
    if(was&&animate&&!reduced.matches){
      const copy=img.cloneNode();copy.removeAttribute('id');copy.className='old';
      copy.style.objectPosition=getComputedStyle(img).objectPosition;
      copy.style.transform=getComputedStyle(img).transform;
      parent.append(copy);
      copy.animate([{opacity:1,transform:copy.style.transform},{opacity:0,transform:'scale(.92)'}],
        {duration:1380,easing:'ease-in-out',fill:'forwards'}).onfinish=()=>copy.remove();
    }
    background=id;
    img.src=art(id);img.classList.toggle('space',id==='hall');
    const zoom=id==='hall'?1.65:1;
    img.style.transform='scale('+zoom+')';
    if(animate&&!reduced.matches)
      img.animate([{transform:'scale('+(zoom*1.31)+')'},{transform:'scale('+zoom+')'}],{duration:2150,easing:'cubic-bezier(.23,.63,.28,1)'});
  }
  scene('room',false);
  window.addEventListener('resize',()=>{scene(game?.world[0]||'room',false);roll.resize()});
  function resetInputs(){held.clear();if(game){game.sweep=null;game.activeHold=null}}
  function chapter(direct=false){
    const r=game,c=r.chapter;
    trace.stop();resetInputs();closeLesson();
    until=-1;previous='';encore.clear();root.classList.remove('cheering');
    show($('tip'),r.home);
    root.classList.add('running');root.classList.toggle('conduct',r.finale);root.classList.remove('tracing');
    root.classList.toggle('quiet',r.home);root.classList.remove('dark');
    show($('trace'),false);show($('constellation'),false);
    for(const id of ['flag','combo','friend','festival','rhythm'])show($(id),false);
    show($('hud'),c<5);
    $('scene').setAttribute('aria-label',r.world[1]);
    const shelf=$('keys');
    shelf.replaceChildren();
    shelf.classList.toggle('single',r.order.length===1);
    shelf.classList.toggle('many',r.order.length>=3);
    for(const [i,lane] of r.order.entries()){
      const btn=document.createElement('button'),key=r.order.length===1?'空格':letters[i];
      btn.className='ivory';btn.dataset.lane=lane;
      btn.innerHTML=instrumentIcon(instruments[lane])+'<span>'+labels[lane]+'<small>'+key+'</small></span>';
      btn.setAttribute('aria-label',labels[lane]+' '+key);
      btn.setAttribute('aria-keyshortcuts',r.order.length===1?'Space':key);
      btn.onclick=e=>{if(!e.detail)press(lane)};
      shelf.append(btn);
    }
    stage.reset();roll.reset(r);scene(r.world[0],!direct&&!r.home);
    if(!c)announce('金音落到金线时，轻点钢琴',6.8);
    if(c>0&&c<5)announce('新声部 · '+labels[c],3.8);
    if(r.home&&!direct&&!reduced.matches){
      $('blackout').animate([{opacity:1},{opacity:1,offset:.34},{opacity:0}],{duration:2370});
    }
  }
  function syncTrace(kind){
    trace.stop();resetInputs();
    const drawing=!!kind;
    root.classList.toggle('tracing',drawing);show($('trace'),drawing);show($('constellation'),drawing);
    if(!kind){previous='';return}
    closeLesson();
    write($('constellation').firstElementChild,(game.finale?'':'合奏 · ')+figureNames[kind]);
    write($('constellation').lastElementChild,'顺着亮星划过，也可逐颗点亮');
    trace.start(kind);
  }
  function emit(event,n){
    const r=game,t=audio.now();
    switch(event){
      case 'chapter':chapter();break;
      case 'sound':{
        audio.note(n,n.time);
        const voice=n.owner==='friend'&&n.lane===r.chapter&&r.chapter<4?r.chapter+1:n.lane;
        stage.strike(voice,n.time);
        if(n.partner&&n.main&&n.lane===n.chapter&&n.owner!=='friend')stage.strike(n.partner,n.time);
        break;
      }
      case 'beat':{
        const moment=r.start+n*r.interval;
        audio.pulse(n,moment,r.chapter);
        if(r.eventPhase==='intro'&&n%8===7)audio.fanfare(r.chapter,moment);
        break;
      }
      case 'cheer':{
        const rootNote=60+(audio.root??48)%12;
        audio.tone('bell',rootNote+[0,audio.minor?3:4,7,12,7][(r.eventHits-1)%5],t,.115,.044);
        roll.light(n.lane,t,n.value,true);stage.strike(n.lane,t);break;
      }
      case 'purchase':audio.cue('upgrade',t);announce('已买下《'+n.name+'》',1.7);break;
      case 'edition':announce('新谱  ·  '+n,2.1);break;
      case 'auto':{
        if(r.finale)return;
        const showPay=!r.home&&(n.lane===r.focus?.lead||n.owner==='hand');
        roll.light(n.lane,n.time,showPay?n.value:0);break;
      }
      case 'reward':roll.light(n.head.lane,t,n.total,true);break;
      case 'hit':
        audio.accent(n,t);stage.strike(n.lane,t);
        if(r.home)roll.light(n.lane,t,0,true);break;
      case 'swept':audio.accent(n.group.at(-1),t);stage.strike(n.to,t);roll.light(n.to,t,0,true);break;
      case 'offer':audio.cue('invite',t);announce(people[n]+'在台边招手',2.9);break;
      case 'recruit':
        audio.cue('recruit',t);announce(people[n]+'  '+joinText[n],3);
        stage.strike(n+1,t);break;
      case 'upgrade':
        audio.cue('upgrade',t);
        announce(n.partner?'新谱六连音按 '+(r.teamLevel===3?1:2)+' 下':n.detail,2.4);break;
      case 'phrase':
        if(n==='demo'&&r.bookStart!==r.phrase)announce(people[r.chapter]+'  ·  '+powers[r.chapter],1.7);
        if(n==='peak'&&r.phrase===r.peakAt)announce('最后两句 · 全力演奏',2);
        if(n==='rest'&&r.phrase===r.restAt){audio.cue('invite',t);announce('全员合奏 · 松开手听一会儿',3.6)}
        if(r.ready&&r.phrase===r.restAt+1)audio.cue('invite',t);
        break;
      case 'expand':audio.cue('invite',t);break;
      case 'trace':syncTrace(n);break;
      case 'node':{
        const {i,kind,value}=n;audio.star(i,kind,t);stage.strike(i%5,t);
        write($('constellation').lastElementChild,r.finale?(kind==='star'?['钢琴','小提琴','大提琴','吉他','竖琴','合奏'][i]:((i+1)+' / '+trace.points.length)):'掌声 +'+fmt(value));break;
      }
      case 'traced':
        audio.triumph(t);
        write($('constellation').lastElementChild,n==='star'?'全员合奏':r.finale?'合奏':'合奏  +'+fmt(r.base*(r.owned.has('echo')?56:28)));break;
      case 'last':
        audio.note(n,t);audio.ending(t);stage.strike(0,t);roll.light(0,t,0,true);break;
      case 'done':show($('ending'),true);show($('deck'),false);break;
    }
  }
  function closeLesson(){
    if(lesson.open)lesson.close();
    if(game?.menu)game.shop(false);
    previous='';
  }
  function shopList(r){
    if(tab==='score'){
      const b=r.nextBook;
      return b?[{...b,name:'购买《'+b.name+'》',detail:'每句 '+b.from+' → '+b.density+' 音 · ×'+b.factor}]:[];
    }
    const band=tab==='band';
    return r.items().filter(it=>it.partner===band).map((item,i)=>{
      if(!band)return item;
      const change=['3 → 2 下','2 → 1 下'][i];
      return {...item,detail:'六连音按 '+change+' · '+item.detail};
    });
  }
  function openLesson(which){
    const r=game;
    if(!r||r.chapter>4||picker.open||r.trace||lesson.open||r.done||isFinite(r.peakAt))return;
    const band=which==='band',book=which==='score',c=r.chapter;
    if(band&&r.offer){r.recruit();refresh();return}
    if(band&&c<4&&!r.lv)return;
    tab=which;
    const list=shopList(r);
    if(!list.some(it=>!it.done))return;
    r.shop(true);resetInputs();
    write($('learn'),book?'升级乐谱':band?(c===4?'合奏技巧':people[c]+' · '+powers[c]):'演奏技巧');
    $('portrait').innerHTML=book?'<svg aria-hidden="true"><use href="#bookIcon"/></svg>':
      instrumentIcon(band?(c===4?'baton':instruments[c+1]):'piano');
    $('options').replaceChildren();
    for(const item of list){
      const btn=document.createElement('button');
      btn.dataset.up=item.id;
      btn.onclick=()=>{
        if(!lesson.open)return;
        r.tick(audio.now());
        if(!lesson.open||!(book?r.buyBook():r.buy(item.id)))return;
        closeLesson();refresh();
      };
      btn.innerHTML='<span><strong>'+item.name+'</strong><small>'+item.detail+'</small></span><span class="price"></span>';
      $('options').append(btn);
    }
    write($('example'),book?'主奏更密，手弹和代奏都加分。':band?
      '伙伴分担新谱的第 2、4 组音。白点自动连奏，照常计分。':'花掌声不会降低熟练度。');
    paintLesson();lesson.showModal();
  }
  function paintLesson(){
    const r=game,c=r.chapter;
    write($('money'),fmt(r.applause));
    write($('protected'),r.combo?'乐队代奏 · 保留 '+r.combo+' 连击':'乐队代奏 · 连击保留');
    write($('role'),tab==='score'?'正在演奏《'+r.title+'》':tab==='band'?
      (c===4?'世界巡演':labels[c+1]+' · 触发率 '+Math.round(100*StellarScore.rates[c][r.lv])+'%'):
      '自动 +'+fmt(r.unit)+' · 连击 ×'+r.multiplier.toFixed(2));
    const list=shopList(r);
    Array.from($('options').children).forEach((btn,i)=>{
      const it=list[i];
      if(!it){btn.disabled=true;return}
      btn.dataset.done=!!it.done;
      write(btn.querySelector('small'),it.detail);
      btn.disabled=it.done||it.locked||it.price>r.applause;
      btn.style.setProperty('--progress',Math.min(1,r.applause/it.price));
      write(btn.lastElementChild,it.done?'已学会':it.locked?'待解锁':fmt(it.price));
    });
  }
  for(const [id,which] of [['selfShop','self'],['scoreShop','score'],['friend','band'],['bandShop','band']]){
    const btn=$(id);
    btn.onpointerdown=()=>{if(game&&!btn.disabled)game.cover()};
    btn.onclick=()=>openLesson(which);
  }
  $('closePanel').onclick=closeLesson;
  lesson.oncancel=e=>{e.preventDefault();closeLesson()};
  lesson.onclick=e=>{
    if(e.target!==lesson)return;
    const b=lesson.getBoundingClientRect();
    if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closeLesson();
  };
  $('action').onclick=()=>{if(game?.ready){game.expand();refresh()}};
  function tile(id,title,sub,fill,state){
    const btn=$(id);
    write(btn.querySelector('b'),title);
    write(btn.querySelector('small'),sub);
    btn.style.setProperty('--fill',Math.min(1,Math.max(0,fill))*100+'%');
    btn.disabled=state==='done'||state==='locked';
    btn.dataset.state=state;
  }
  function paintShops(r){
    const c=r.chapter,bar=r.phrase,offer=r.offer&&r.now-r.guestAt>.55;
    show($('friend'),offer&&!r.eventPhase);
    if(offer){
      write($('friend').querySelector('.tag'),'＋ 招募'+people[c]);
      $('friend').setAttribute('aria-label','招募'+people[c]);
    }
    const end=isFinite(r.peakAt);
    show($('shops'),!end);show($('action'),end);
    if(end){
      const btn=$('action');
      btn.disabled=!r.ready;btn.classList.toggle('available',r.ready);
      write(btn,isFinite(r.switchAt)?'舞台扩大中':r.ready?'扩大舞台  ›':
        bar>=r.restAt?'全员合奏':bar>=r.peakAt?'高潮  ·  '+(bar-r.peakAt+1)+' / 2':
        c===4&&bar<r.peakAt-1?'巡演 '+(r.stopAt(bar)+1)+' / 5':'准备合奏');
      return;
    }
    function price(id,title,it,ready){
      if(!it){tile(id,title,'已满级',1,'done');return}
      const diff=it.price-r.applause;
      tile(id,title,diff>0?'差 '+fmt(diff):ready,r.applause/it.price,diff>0?'saving':'ready');
    }
    const items=r.items(),self=items.slice(0,3),band=items.slice(3);
    const rank=list=>list.filter(x=>x.done).length+'/'+list.length;
    price('selfShop','自己 '+rank(self),self.find(o=>!o.done),'升级技巧');
    if(c<4&&!r.lv){
      const diff=r.hireGoal-r.earned;
      tile('bandShop',offer?'招募'+people[c]:'伙伴',offer?'点击加入':diff>0?'差 '+fmt(diff):'正在赶来',
        r.earned/r.hireGoal,offer?'ready':'locked');
    }else price('bandShop',(c===4?'合奏':people[c])+' '+rank(band),band.find(o=>!o.done),'升级伙伴');
    if(r.pending)tile('scoreShop',r.pending.name,Math.ceil(8*r.pending.at-r.beat)+' 拍后换谱',1,'locked');
    else price('scoreShop','乐谱 '+r.edition+'/3',r.nextBook,'新谱 ×'+r.nextBook?.factor);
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
  function refresh(){
    const r=game,t=r.now,c=r.chapter,bar=r.phrase;
    if(r.done)return;
    if(r.finale){
      if(t-r.finishedAt>2.6&&!$('trace').hidden){
        trace.stop();show($('trace'),false);show($('constellation'),false);
        root.classList.remove('tracing');
      }
      if(t-r.finishedAt>10.3)root.classList.add('dark');
      return;
    }
    if(r.home){
      write($('tip'),isFinite(r.lastAt)?'':r.waiting?'最后一个音，等你按下。':'');
      if(t-r.lastAt>2.3)root.classList.add('dark');
      return;
    }
    scene(r.world[0]);
    if(r.trace)return;
    const signature=[r.applause,r.index,r.combo,r.protected,r.offer,r.lv,r.owned.size,r.peakAt,r.ready,r.menu,
      Math.floor(r.beat*2),r.switchAt,t<until,notice,r.edition,r.eventHits].join('/');
    if(previous===signature)return;
    previous=signature;
    if(lesson.open)paintLesson();
    write($('cash'),fmt(r.applause));
    write($('income'),'自动 +'+r.unit+'  合拍 +'+r.manual);
    const place=r.world[1]+r.title;
    if($('place').dataset.place!==place){
      $('place').dataset.place=place;
      $('place').innerHTML=r.world[1]+'<small>'+r.title+'</small>';
    }
    const pct=Math.floor(r.mastery*100),learn=pct>=100&&r.owned.size<5;
    write($('goalName'),learn?'待升级':'熟练度');
    write($('percent'),learn?(5-r.owned.size)+' 项':pct+'%');
    $('meter').firstElementChild.style.width=pct+'%';
    show($('combo'),r.combo>=2&&bar<r.restAt);
    write($('combo'),r.combo+' 连击'+(r.protected?' · 保护':''));
    paintShops(r);festival(r);
    pips.forEach((pip,i)=>pip.classList.toggle('on',Math.floor(r.beat)%8===i));
    const message=r.eventPhase==='intro'&&r.eventBeat<4?r.eventName+' · 即将开始':r.eventPhase?'':t<until?notice:'';
    show($('flag'),!!message);if(message)write($('flag'),message);
    show($('rhythm'),!message&&!r.eventPhase);
  }
  function press(lane){
    if(!game||game.menu||game.done||starting||picker.open||document.hidden)return false;
    if(audio.ctx.state!=='running'){audio.resume();return false}
    if(game.trace)return trace.step();
    if(lane===undefined)return false;
    const result=game.tap(lane,audio.now());
    refresh();return result;
  }
  function laneAt(el,x){
    const r=game,box=el.getBoundingClientRect(),a=x-box.left;
    if(el===$('keys'))return r.order[Math.max(0,Math.min(r.order.length-1,Math.floor(a/box.width*r.order.length)))];
    const xs=roll.layout.x;
    return r.order.reduce((best,j)=>Math.abs(xs[j]-a)<Math.abs(xs[best]-a)?j:best,r.order[0]);
  }
  for(const surface of [$('keys'),$('sheet')]){
    surface.addEventListener('pointerdown',e=>{
      if(!game||game.trace||e.button!==0||game.finale)return;
      e.preventDefault();const lane=laneAt(surface,e.clientX);
      surface.setPointerCapture?.(e.pointerId);held.set(e.pointerId,lane);press(lane);
    });
    surface.addEventListener('pointermove',e=>{
      if(!game?.sweep||!held.has(e.pointerId))return;
      game.slide(laneAt(surface,e.clientX),audio.now());
    });
    for(const event of ['pointerup','pointercancel','lostpointercapture'])surface.addEventListener(event,e=>{
      game?.release(held.get(e.pointerId));held.delete(e.pointerId);
    });
  }
  function choose(){
    if(picker.open||starting)return;
    resetInputs();
    if(game&&!game.done)audio.ctx.suspend();
    show($('restart'),!!game);
    for(const btn of $('scenes').children)btn.setAttribute('aria-current',String(game?.destination?.id===btn.dataset.scene));
    picker.showModal();picker.scrollTop=0;
  }
  function back(){
    if(starting)return;
    picker.close();if(game&&!game.done&&!document.hidden)audio.resume();
  }
  picker.oncancel=e=>{e.preventDefault();back()};
  for(const d of destinations){
    const btn=document.createElement('button');btn.dataset.scene=d.id;
    for(const id of d.id==='tour'?['forest','greece','glacier']:[d.art]){
      const im=document.createElement('img');im.src=art(id);im.alt='';im.draggable=false;btn.append(im);
    }
    const badge=document.createElement('small');
    badge.textContent=d.chapter===6?'尾声':d.chapter===5?'指挥':d.id==='tour'?'五站':d.chapter===4?'单站':(d.chapter+1)+' 键';
    btn.append(d.name,badge);btn.onclick=()=>begin(d.id,true);$('scenes').append(btn);
  }
  async function begin(id,fast,seed){
    if(starting)return;
    starting=true;
    const output=new StellarMusic();
    try{await output.resume()}catch{
      output.ctx?.close();write(picker.open?$('pickInfo'):$('welcome').lastElementChild,'声音未开启，请再点一次');return;
    }finally{starting=false}
    if(picker.open)picker.close();
    audio.ctx?.close();audio=output;
    $('blackout').getAnimations().forEach(a=>a.cancel());
    for(const name of ['welcome','sign','ending'])show($(name),false);
    show($('deck'),true);show($('selectScene'),true);
    const now=audio.now();
    game=new Run({id,start:now+2.35,fast,emit,seed});
    chapter(true);game.tick(now);refresh();
  }
  $('start').onclick=$('replay').onclick=()=>begin('room',false);
  $('choose').onclick=$('selectScene').onclick=$('endScenes').onclick=choose;
  $('returnGame').onclick=back;
  function retry(){if(game)begin(game.destination.id,game.fast,game.seed)}
  $('restart').onclick=retry;
  addEventListener('keydown',e=>{
    if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||starting)return;
    if(lesson.open)return;
    if(e.code==='KeyP'){e.preventDefault();if(picker.open)back();else choose();return}
    if(e.code==='KeyR'&&game){e.preventDefault();retry();return}
    if(picker.open||lesson.open)return;
    if(!game||game.done){if(e.code==='Space'){e.preventDefault();begin('room',false)}return}
    const i=e.code==='Space'&&(game.order.length===1||game.trace||game.eventPhase==='encore')?0:letters.indexOf(e.code.replace(/^Key/,''));
    if(i<0||i>=game.order.length)return;
    e.preventDefault();const lane=game.order[i];held.set(e.code,lane);press(lane);
  });
  addEventListener('keyup',e=>{game?.release(held.get(e.code));held.delete(e.code)});
  addEventListener('blur',resetInputs);
  document.addEventListener('visibilitychange',()=>{
    if(!game||picker.open||game.done)return;
    if(document.hidden){resetInputs();audio.ctx.suspend()}else audio.resume();
  });
  function tick(){
    if(game&&!game.done&&!starting&&!document.hidden&&!picker.open)game.tick(audio.now());
  }
  setInterval(tick,24);
  function frame(ms){
    if(!starting&&(!picker.open||!game)){
      tick();const r=game,t=audio.now(),c=r?.chapter||0;
      if(!r?.done){
        if(r)refresh();
        stage.frame(ms,t,{chapter:c,started:!!r,age:stations[c][3],world:background,layout:r&&!r.finale?roll.layout:null,
          audience:r?.seats||0,friends:r?.friends||0,offer:r?.offer,offerAt:r?.guestAt,arrival:r?.arrival,
          beat:r?.beat??ms/750,key:c,farewell:r?.farewell||0});
        encore.frame(ms,r,roll.layout);roll.frame(r);if(!$('trace').hidden)trace.frame(ms);
      }
    }
    requestAnimationFrame(frame);
  }
  if(document.documentElement.hasAttribute('data-playtest')||new URLSearchParams(location.search).has('playtest'))choose();
  requestAnimationFrame(frame);
})();
