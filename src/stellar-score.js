// One clock for the full written score and the playable version of each two-beat cell.
// Cells are assigned at the top of the track, once, four beats before they sound.
globalThis.StellarScore=(()=>{
  'use strict';
  const {stations,people,instruments,labels,tour}=Voyage;
  const {destinations}=VoyagePlaytest;
  const powers=['重奏','金星','扫弦','延音'];
  const rates=[[0,.35,.55,.72],[0,.27,.46,.66],[0,.36,.57,.78],[0,.4,.6,.8]];
  const gestures=['arc','wave','triangle','star'];
  const order=[[0],[0,1],[2,0,1],[2,0,1,3],[4,2,0,1,3]];
  const bpms=[80,84,88,92,96,82,72];
  const standard=[ [2,2,2,1],[2,3,3,2],[3,4,3,3],[4,3,4,4],[4,4,4,6] ];
  const rising=[ [2,6,2,6],[3,6,3,4],[4,6,4,4],[4,6,4,6],[6,4,6,6] ];
  // Two beats per cell. Each new book adds notes to the same four-cell grid.
  // In alternating phrases, exchange the calls or the responses.
  const books=[
    [[2,3,2,3],[2,6,2,3],[3,4,3,6],[3,6,4,6],[4,6,4,6]],
    [[2,4,2,6],[3,6,3,4],[3,6,4,6],[4,6,4,6],[4,6,6,6]],
    [[3,6,3,6],[4,6,4,6],[4,6,6,6],[6,6,4,6],[6,6,6,6]]
  ];
  const returns=[1,1.25,1.5,2],prices=[.04,.125,.19];
  const events=['窗边的掌声','校园音乐节','午夜即兴','全场安可','世界同奏'];
  const phases=['intro','encore','outro'];
  const numbers=[1,5,25,125,625,3125,0];
  const fastTargets=[315,730,1420,2610,5260],targets=[2070,6370,14600,27100,52500];
  const fmt=v=>v>=1e8?(v/1e8).toFixed(2)+'亿':v>=1e5?(v/1e4).toFixed(2)+'万':Math.round(v).toLocaleString('en-US');
  const rand=(seed,row,k)=>{
    let x=Math.imul(1+seed+Math.imul(row,123457)+k*7649,0x9e3779b1);
    x=Math.imul(x^(x>>>16),0x21f0aaad);x=Math.imul(x^(x>>>15),0x735a2d97);
    return ((x^(x>>>15))>>>0)/4294967296;
  };
  const clamp=x=>Math.min(1,Math.max(0,x));
  class Run{
    constructor({start=0,id='room',fast=false,seed=Math.floor(Math.random()*1e6),emit=()=>{}}={}){
      const dest=destinations.find(d=>d.id===id)||destinations[0];
      this.seed=seed;this.fast=fast;this.emit=emit;
      this.pinned=dest.stop;this.applause=0;this.score=0;
      this.enter(dest.chapter,start);
    }
    enter(ch,start){
      this.chapter=ch;this.start=start;this.now=start-2;
      this.interval=60/bpms[ch];this.span=this.interval*2;
      this.order=order[ch===6?0:Math.min(ch,4)];
      this.scale=numbers[ch];this.target=this.scale*((this.fast?fastTargets:targets)[ch]||1);this.earned=0;
      this.combo=0;this.owned=new Set();this.lv=0;this.guestAt=null;this.arrival=-20;
      this.restAt=Infinity;this.peakAt=Infinity;this.switchAt=Infinity;
      this.rows=[];this.pulse=-1;this.lastRow=-1;this.nextBuild=0;this.menu=false;
      this.coverUntil=-Infinity;
      this.edition=0;this.bookStart=0;this.pending=null;
      this.eventStart=[6,4,5,5,3][ch]??-Infinity;
      this.nextEvent=ch<5?this.eventStart+10:Infinity;
      this.eventHits=0;this.eventEarned=0;this.lastCheer=-Infinity;
      this.showcase=-1;this.showUntil=-1;this.activeHold=null;this.sweep=null;
      this.trace=null;this.figure=0;this.connected=0;this.finishedAt=Infinity;this.redrawAt=Infinity;
      this.lastNote=null;this.waiting=false;this.lastAt=Infinity;this.done=false;
      this.build();
    }
    get destination(){return destinations.find(d=>d.chapter===this.chapter&&(this.chapter!==4||d.stop===this.pinned))}
    get friends(){return this.chapter===6?0:Math.min(4,this.chapter+Number(this.lv>0))}
    get beat(){return (this.now-this.start)/this.interval}
    get index(){return Math.max(0,Math.floor(this.beat/2))}
    get phrase(){return Math.floor(this.index/4)}
    get stopBars(){return this.fast?3:12}
    stopAt(bar){return this.pinned??Math.floor(bar/this.stopBars)%5}
    get world(){return this.chapter===4?tour[this.stopAt(this.phrase)]:stations[this.chapter]}
    get mastery(){return this.target?clamp(this.earned/this.target):0}
    get offer(){return this.guestAt!==null&&!this.lv}
    get ready(){return this.phrase>=this.restAt+1&&this.switchAt===Infinity}
    get finale(){return this.chapter===5}
    get home(){return this.chapter===6}
    get farewell(){return Math.min(4,Math.max(0,Math.floor((this.now-this.finishedAt-2)/1.5)))}
    get base(){return this.scale*(1+this.chapter+Number(this.owned.has('gain')))}
    get unit(){return Math.round(this.base*returns[this.edition])}
    get manual(){return this.unit+Math.round(4*this.scale*this.multiplier*returns[this.edition])}
    get protected(){return this.menu||this.now<this.coverUntil}
    cover(){
      // Always leave at least two full beats to pick the rhythm up again.
      this.coverUntil=Math.max(this.coverUntil,this.start+(Math.ceil(this.beat)+2)*this.interval);
    }
    shop(open){
      if(!this.menu&&!open)return;
      this.menu=open;this.cover();
      this.activeHold=this.sweep=null;
    }
    get eventPhase(){return phases[this.phrase-this.eventStart]||''}
    get eventBeat(){return this.eventPhase?Math.max(0,this.beat-this.phrase*8):0}
    get eventName(){return events[this.chapter]}
    get cheerValue(){return this.unit*2}
    get title(){return this.edition?StellarMusic.editions[this.chapter][this.edition-1]:stations[this.chapter][2]}
    get nextBook(){
      const c=this.chapter,i=this.edition;
      if(c>=5||i>=prices.length||this.pending||isFinite(this.peakAt))return null;
      const sum=pattern=>pattern.reduce((a,b)=>a+b);
      return {id:'book',name:StellarMusic.editions[c][i],price:Math.ceil(this.target*prices[i]),
        factor:returns[i+1],from:sum(i?books[i-1][c]:standard[c]),density:sum(books[i][c]),level:i+1};
    }
    nextPhrase(){
      let at=Math.ceil(this.nextBuild/4);
      if(at>=this.eventStart&&at<this.eventStart+3)at=this.eventStart+3;
      while(gestures.includes(this.mode(at)))at++;
      return at;
    }
    buyBook(){
      const book=this.nextBook;
      if(!book||this.applause<book.price)return false;
      this.applause-=book.price;this.cover();
      // A new score can be heard under the festival too. Only the visible
      // notes are reserved. Don't defer the purchase for the entire event.
      this.pending={...book,at:Math.ceil(this.nextBuild/4)};
      this.emit('purchase',this.pending);return true;
    }
    get teamLevel(){
      return this.chapter===4?1+Number(this.owned.has('sync'))+Number(this.owned.has('echo')):this.lv;
    }
    get multiplier(){return 1+Math.min(4,Math.floor(this.combo/8))*(this.chapter*.1+Number(this.owned.has('combo'))+1)*.08}
    get tolerance(){return .14+.014*(this.chapter+Number(this.owned.has('time')))}
    rank(j){return this.chapter>j?3:this.chapter===j?this.lv:0}
    get hireGoal(){return Math.ceil(this.target*.16)}
    get seats(){return this.home?0:this.finale?120:Math.min(120,Math.round([0,17,38,62,90][this.chapter]+this.mastery*[17,21,24,28,30][this.chapter]))}
    items(){
      const c=this.chapter;
      if(c>4)return [];
      const self=[
        ['gain','单音收益','每音底分 '+fmt(Math.round(this.scale*(1+c)*returns[this.edition]))+' → '+fmt(Math.round(this.scale*(2+c)*returns[this.edition])),.08],
        ['combo','连击倍率','每连击 8 音，奖励再多 8%',.16],
        ['time','节奏感','合拍时间放宽 14 毫秒',.22]
      ];
      const chance=level=>Math.round((rates[c]?.[level]||0)*100)+'%';
      const helper=c===4?[
        ['sync','合奏默契','连星奖励翻倍',.15],['echo','星光回响','组合技完成后再得一轮掌声',.22]
      ]:[
        ['level2',powers[c]+' · 默契','触发率 '+chance(1)+' → '+chance(2),.15],
        ['level3',powers[c]+' · 精通', ['重奏触发率','金星奖励 3 倍','扫弦奖励翻倍','延音奖励翻倍'][c]+' '+chance(3),.22]
      ];
      return [...self,...helper].map(([id,name,detail,ratio],i)=>({
        id,name,detail,price:Math.round(this.target*ratio),done:this.owned.has(id),partner:i>=3,
        locked:i>=3&&c!==4&&!this.lv||i===4&&!this.owned.has(helper[0][0])
      }));
    }
    buy(id){
      const item=this.items().find(it=>it.id===id);
      if(!item||item.locked||item.done||this.applause<item.price)return false;
      this.applause-=item.price;this.owned.add(id);this.cover();
      if(item.partner&&this.chapter<4){
        this.lv++;this.demo();
      }
      this.emit('upgrade',item);this.check();return true;
    }
    // Never replace a phrase the player can already see.
    demo(){
      this.showcase=this.nextPhrase();
      if(this.showcase===this.eventStart-1)this.showcase=this.eventStart+3;
      this.showUntil=this.showcase+1;
    }
    recruit(){
      if(!this.offer)return false;
      this.lv=1;this.arrival=this.now;this.cover();this.demo();this.emit('recruit',this.chapter);return true;
    }
    add(value){
      if(this.chapter>=5)return;
      this.applause+=value;this.score+=value;this.earned+=value;
    }
    check(){
      if(this.chapter>=5)return;
      if(this.chapter<4&&this.guestAt===null&&this.earned>=this.hireGoal&&this.phrase>=(this.chapter===0?4:2)){
        this.guestAt=this.now;this.emit('offer',this.chapter);
      }
      if(this.mastery>=1&&this.owned.size===5&&!this.menu&&!this.pending&&!isFinite(this.peakAt)){
        const tourMin=this.chapter===4&&!Number.isInteger(this.pinned)?this.stopBars*5:0;
        this.peakAt=Math.max(Math.ceil(this.nextBuild/4),tourMin,this.showUntil+1,this.eventStart+3,this.bookStart+2);
        if(this.bookStart>=this.eventStart&&this.bookStart<=this.eventStart+2)
          this.peakAt=Math.max(this.peakAt,this.eventStart+5);
        // Give the band one full phrase to return from drawing to the keys.
        if(this.chapter===4&&gestures.includes(this.mode(this.peakAt-1)))this.peakAt++;
        this.restAt=this.peakAt+2;
      }
    }
    expand(){
      if(!this.ready)return false;
      this.switchAt=this.start+(this.index+1)*this.span;
      this.emit('expand');return true;
    }
    // Coordinate all hands per phrase before choosing which compatible skills can stack.
    mode(bar){
      const c=this.chapter;
      if(c>=5)return c===5?'conduct':'home';
      if(bar>=this.restAt)return 'rest';
      if(bar>=this.peakAt)return 'peak';
      if(phases[bar-this.eventStart])return phases[bar-this.eventStart];
      if(c===4&&(bar%5===1||bar%5===3&&rand(this.seed,bar,72)<.38))
        return gestures[(Math.floor(bar/5)+(bar%5===3?1:0))%3];
      if(bar===this.showcase)return 'demo';
      if(bar===this.showUntil&&this.lv)return 'reply';
      if(bar%8===7&&this.lv)return 'reply';
      return 'normal';
    }
    cell(row){
      const c=this.chapter,b=row%4,bar=Math.floor(row/4),mode=this.mode(bar);
      const upcoming=this.pending&&bar>=this.pending.at;
      const edition=upcoming?this.pending.level:this.edition;
      const writtenRow=row-4*(upcoming?this.pending.at:this.bookStart);
      const count=this.order.length,when=this.start+row*this.span;
      const tourRow=c===4?this.stopAt(bar)*16+(row%16)+80*Math.floor(bar/20):row;
      const lead=c===0||c===6?0:(this.order[(row+Math.floor(bar/2))%count]);
      const marked=mode==='demo',peak=mode==='peak',guest=mode==='reply'&&b>=2;
      // While the drawing covers the staff, the next cell is not readable.
      // Let the ensemble play that cell so the first gold note is still in flight.
      const pickup=c===4&&b===0&&gestures.includes(this.rows[row-1]?.mode);
      const resting=['rest','arc','wave','triangle','conduct','encore','outro'].includes(mode)||mode==='intro'&&b>=2||guest||pickup;
      const dense=peak||marked||bar%4===3||bar%4===2&&bar>3;
      let size=c<5?(dense?rising:standard)[c][b]:[2,2,2,1][b];
      if(c===0&&bar<2)size=b===3?1:2;
      if(c===0&&bar===2)size=[2,2,3,3][b];
      if(c>0&&c<5&&bar===0)size=[2,2,3,2][b];
      if(peak&&bar===this.peakAt+1&&c>0)size=[[2,6,2,6],[4,6,4,4],[4,6,4,6],[6,6,4,6],[6,6,6,6]][c][b];
      if(marked&&c===0)size=[2,6,2,6][b];
      if(edition){
        const part=Math.floor(writtenRow/4)%4,pattern=books[edition-1][c];
        const pos=(part===1&&b%2===1||part===2&&b%2===0)?(b+2)%4:b;
        size=pattern[pos];
        if(part===3||peak||marked)size=Math.max(size,rising[c][b]);
        if(peak&&bar===this.peakAt+1&&b!==0)size=6;
      }
      const proc=(j)=>this.rank(j)>0&&(marked&&j===c||rand(this.seed+c*53,row,j)<rates[j][this.rank(j)]);
      // Give changes of gesture different phrases. A high-value note can still
      // accompany any gesture. A demo spotlights the newly learned skill.
      const lastRun=c===4&&peak&&bar===this.peakAt+1;
      const slot=lastRun?0:marked?c:c<2?0:c===2?(bar%2?0:2):[2,3,0][bar%3];
      const swipe=slot===2&&!resting&&c<5&&b===1&&size>=3&&proc(2);
      const hold=slot===3&&!resting&&c<5&&b===2&&size>=3&&proc(3);
      // The band takes the two responses in a bought score. Its split is
      // decided before the first note appears, never in mid-flight.
      const assist=this.teamLevel>0&&!resting&&!swipe&&!hold&&b%2===1&&
        (edition&&size>=3||c===1&&size===6);
      const link=!assist&&(slot===0||marked)&&(c===0||b===(c<3?1:3))&&!resting&&c<5&&!swipe&&!hold&&size===6&&proc(0);
      const gold=!resting&&c<5&&(b===0||b===2||link)&&proc(1);
      const hands=[],notes=[],lanes=[];
      const type=swipe?'swipe':hold?'hold':assist?'assist':link?'link':gold?'gold':guest?'reply':'';
      for(let lane=0;lane<count;lane++){
        const n=lane===lead?size:[b===3?1:2,2,1,2,3][lane];
        const {pitches,chord,minor}=StellarMusic.pitches(c,c===4?tourRow:writtenRow,lane,n,edition);
        const voice=pitches.map((midi,i)=>{
          const direct=lane===lead&&!resting&&!(c===0&&bar===0&&i===0)&&
            !(c===0&&bar===0&&b>0&&i>0)&&!(c===0&&bar===1&&i>0);
          const owner=direct?'hand':c===6||lane===c&&!this.lv?'auto':'friend';
          const d=this.span/n;
          return {chapter:c,row,index:i,lane,owner,midi,chord,minor,edition,eventType:mode==='encore'?mode:'',time:when+i*d,duration:d,main:i===0,
            gold:lane===lead&&gold&&i===0,partner:c<4&&this.lv>0?c+1:0,hit:false,covered:false,paid:false,sounded:false,
            tolerance:Math.min(c===6 ? .23 : this.tolerance,d*.485),group:[],base:this.base};
        });
        lanes.push(voice);notes.push(...voice);
      }
      const focus=lanes[lead],divider=assist?[1,2,3,size][this.teamLevel]:link?(this.rank(0)===3?3:2):1;
      for(const [i,n] of focus.entries()){
        if(n.owner!=='hand')continue;
        if((hold||swipe)&&i||i%divider){
          n.owner='link';hands.at(-1).group.push(n);
        }else{
          n.group=[n];n.type=type;hands.push(n);
        }
      }
      const head=hands[0];
      if(hold||swipe){
        head.until=focus.at(-1).time;
        if(swipe){
          const col=this.order.indexOf(lead);
          head.to=this.order[col===count-1?col-1:col+1];
        }
      }
      for(const note of notes){
        const mult=note.gold?(this.rank(1)===3?3:2):1;
        note.rate=returns[edition]*mult;
        if((hold||swipe)&&note.lane===lead&&this.rank(swipe?2:3)===3)note.rate*=2;
        note.value=Math.round(note.base*note.rate);
      }
      notes.sort((a,b)=>a.time-b.time);
      return {row,when,mode,notes,lanes,hands,type,lead,pickup,edition};
    }
    build(){
      const to=Math.floor((this.now-this.start)/this.span+2.08);
      while(this.nextBuild<=to&&(!this.home||this.nextBuild<24)){
        const i=this.nextBuild++;
        const bar=i/4;
        if(i%4===0&&bar>=this.nextEvent&&bar+2<this.peakAt&&bar>this.showUntil&&bar!==this.showcase&&
           !this.menu&&!this.pending&&bar>this.bookStart+1&&(this.chapter!==4||bar%5===3)){
          this.eventStart=bar;
          this.nextEvent=bar+(this.chapter===4?10:9+(Math.floor(bar/3)%3));
        }
        this.rows[i]=this.cell(i);
      }
    }
    get focus(){return this.rows[this.index]}
    get visible(){return this.rows.slice(Math.max(0,this.index-1),this.nextBuild)}
    credit(group,head){
      if(this.home)return;
      let total=0;
      for(const n of group){
        if(n.covered)continue;
        n.covered=true;this.combo++;
        const bonus=Math.round(n.rate*4*this.multiplier*this.scale);
        this.add(bonus+(n.paid?0:n.value));n.paid=true;total+=n.value+bonus;
      }
      if(total)this.emit('reward',{head,total});
    }
    tap(lane,now){
      this.tick(now);
      if(this.done||this.menu||this.trace||this.finale)return false;
      if(this.eventPhase==='encore'){
        if(!this.order.includes(lane)||now-this.lastCheer<.045)return false;
        this.lastCheer=now;this.eventHits++;
        const value=this.cheerValue;
        this.eventEarned+=value;this.add(value);
        this.emit('cheer',{lane,value});this.check();return true;
      }
      if(this.waiting){
        if(lane!==0||isFinite(this.lastAt))return false;
        this.lastAt=now;this.waiting=false;
        this.lastNote.hit=true;this.emit('last',this.lastNote);return true;
      }
      if(this.sweep&&lane===this.sweep.to)return this.slide(lane,now);
      const n=this.visible.flatMap(r=>r.hands).filter(x=>x.lane===lane&&!x.hit&&!x.skipped&&!x.final&&Math.abs(x.time-now)<=x.tolerance)
        .sort((a,b)=>Math.abs(a.time-now)-Math.abs(b.time-now))[0];
      if(!n||this.home&&n.row===23)return false;
      n.hit=true;
      if(n.type==='hold')this.activeHold=n;
      if(n.type==='swipe')this.sweep=n;
      if(n===this.activeHold||n===this.sweep)this.credit([n],n);
      else this.credit(n.group,n);
      this.emit('hit',n);this.check();return true;
    }
    slide(lane,now){
      const n=this.sweep;
      if(!n||now>n.until+.2||lane!==n.to||this.menu)return false;
      this.credit(n.group.slice(1),n);this.sweep=null;
      this.emit('swept',n);this.check();return true;
    }
    release(lane){if(this.activeHold?.lane===lane)this.activeHold=null}
    node(i){
      if(!this.trace||this.done||this.traceDone||i!==this.connected||isFinite(this.finishedAt))return;
      this.connected=Math.max(this.connected,i+1);
      const value=this.base*(this.owned.has('sync')?12:6);
      this.add(value);this.emit('node',{i,kind:this.trace,value});
    }
    traced(){
      if(!this.trace||this.traceDone||this.connected!==({arc:3,wave:5,triangle:4,star:6})[this.trace])return;
      this.traceDone=true;
      if(this.finale){
        if(this.trace==='star')this.finishedAt=this.now;
        else this.redrawAt=this.now+1.8;
      }else{
        this.add(this.base*(this.owned.has('echo')?56:28));this.check();
      }
      this.emit('traced',this.trace);
    }
    gesture(kind){
      this.trace=kind;this.traceDone=false;this.connected=0;this.activeHold=this.sweep=null;
      this.emit('trace',kind);
    }
    tick(now){
      if(this.done)return;
      this.now=now;
      if(now>=this.switchAt){
        const at=this.switchAt;this.enter(this.chapter+1,at+2.15);this.now=now;this.emit('chapter',this.chapter);
      }
      if(this.finale){
        if(now>=this.finishedAt+12.8){
          this.enter(6,now+2.45);this.now=now;this.emit('chapter',6);
        }else if(!this.trace&&this.beat>=-1)this.gesture(gestures[0]);
        else if(now>=this.redrawAt){
          this.redrawAt=Infinity;this.gesture(gestures[++this.figure]);
        }
      }
      if(this.home&&now>=this.lastAt+4.7){this.done=true;this.emit('done');return}
      this.build();
      if(this.index!==this.lastRow){
        this.lastRow=this.index;
        if(this.pending&&this.phrase>=this.pending.at){
          this.edition=this.pending.level;this.bookStart=this.pending.at;
          this.pending=null;this.emit('edition',this.title);
        }
        if(this.eventPhase==='intro'&&this.index%4===0){
          this.eventHits=0;this.eventEarned=0;
        }
        if(this.chapter===4&&this.index%4===0){
          const kind=this.focus?.mode;
          if(gestures.includes(kind))this.gesture(kind);
          else if(this.trace)this.gesture(null);
        }
        if(this.index>5&&(!this.home||this.index<28))this.rows[this.index-5]=null;
        if(this.index%4===0)this.emit('phrase',this.focus?.mode);
      }
      if(this.sweep&&now>this.sweep.until+.2)this.sweep=null;
      if(this.activeHold&&now>this.activeHold.until+.2)this.activeHold=null;
      const beat=Math.floor(this.beat+.035/this.interval);
      if(beat>this.pulse&&this.chapter<5){
        this.pulse=beat;this.emit('beat',beat);
      }
      if(this.home&&this.index>24){
        if(!this.lastNote)this.lastNote=this.rows[23].notes[0];
        this.waiting=!isFinite(this.lastAt);return;
      }
      for(const cell of this.visible){
        if(!cell)continue;
        for(const n of cell.notes){
          if(n.time>now+.035)break;
          if(this.home&&n.row===23){
            this.lastNote=n;n.final=true;
            if(now>=n.time&&!isFinite(this.lastAt))this.waiting=true;
            continue;
          }
          if(!n.sounded){
            n.sounded=true;
            const active=this.finale&&this.trace==='star'&&!this.traceDone?this.connected:5-this.farewell;
            if(n.time>=now-.14&&(!this.finale||n.lane<active))this.emit('sound',n);
          }
          if(n.time>now)continue;
          if(this.activeHold&&!this.menu&&!n.covered&&this.activeHold.group.includes(n))
            this.credit([n],n);
          if(!n.paid){
            n.paid=true;this.add(n.value);if(this.menu)n.skipped=true;
            this.emit('auto',n);
          }
          if(n.owner==='hand'&&!n.skipped&&!n.hit&&now>n.time+n.tolerance){
            n.skipped=true;
            if(!this.menu&&n.time>=this.coverUntil)this.combo=0;
          }
        }
      }
      this.check();
    }
  }
  return {Run,powers,people,labels,instruments,stations,tour,destinations,rates,fmt,gestures};
})();
