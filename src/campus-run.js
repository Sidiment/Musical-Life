// Campus experiment. The published game's transport, menu protection and passive playback
// are shared. Only the campus arrangement and the terms of the invitation change.
globalThis.CampusRun=(()=>{
  'use strict';
  const {Run,fmt}=StellarScore;
  const notePrices=[30,90,270,810],bookPrices=globalThis.CampusParts?.prices||[560,48000,880000];
  const relay=[0,4,5,6];
  const titles=['放学以后',...StellarMusic.editions[1]];
  const party=['intro','encore','outro'];
  const mark=globalThis.CampusParts?.goal||270000;
  class CampusRun extends Run{
    constructor(opts={}){
      super({...opts,id:'school',fast:true});
    }
    enter(ch,start){
      // The parent primes the preview in enter(). Finish initializing before doing so.
      this.initializing=true;
      super.enter(ch,start);
      this.campus=true;
      this.initializing=false;
      this.plans=[];this.reprise=null;
      this.eventStart=-Infinity;this.nextEvent=6;
      this.best=0;this.qualifyingBar=Infinity;this.candidate=null;
      this.target=mark;
      this.phraseScores=new Map();this.assistScores=new Map();this.assistTotal=0;this.perfects=0;this.strikes=0;this.playedByBand=0;
      this.build();
    }
    get title(){return titles[this.edition]}
    get unit(){return 4}
    get base(){return this.unit}
    get relay(){return relay[this.lv]}
    get offer(){return super.offer&&!this.qualified}
    get helped(){return this.assistScores.get(this.phrase)||0}
    get cheerValue(){return 20*(2**this.edition)}
    get multiplier(){return this.owned.has('combo')&&this.combo>=6?3:1}
    get touch(){return this.owned.has('gain')?2:1}
    get manual(){return notePrices[this.edition]*this.touch*this.multiplier}
    get perfectWindow(){return this.owned.has('time') ? .075 : .045}
    get tolerance(){return this.owned.has('time') ? .112 : .092}
    get plan(){return this.plans?.[this.phrase]}
    get playingPeak(){return this.plan?.mode==='peak'}
    get points(){return this.phraseScores.get(this.phrase)||0}
    get qualified(){return Number.isFinite(this.qualifyingBar)}
    get seats(){return Math.min(85,17+this.edition*11+this.lv*3+Math.floor(7*Math.log10(1+this.earned/1000)))}
    get mastery(){return Math.min(1,this.best/mark)}
    get ready(){return this.qualified&&this.phrase>this.restAt}
    // Equal basis for shop comparisons: every attack precise, no combo, no background.
    example(edition,index=0,lv=this.lv,power=this.owned.has('double'),mode='normal'){
      const p=CampusChart.phrase(edition,index,lv,power,mode);
      const unit=notePrices[edition]*this.touch*1.5;
      return {taps:p.taps,assists:p.assists,points:(p.taps+p.links+p.assists*relay[lv])*unit};
    }
    get nextBook(){
      const i=this.edition;
      if(i===3||this.pending)return null;
      const next=i+1,lv=this.lv,power=this.owned.has('double');
      const a=this.example(i,0,lv,power),b=this.example(next,0,lv,power);
      return {id:'book',name:titles[next],level:next,price:bookPrices[i],
        from:a.taps,density:b.taps,fromPoints:a.points,toPoints:b.points,factor:3**next,locked:false,
        fromValue:notePrices[i]*this.touch,toValue:notePrices[next]*this.touch};
    }
    get nextStart(){
      const next=Math.ceil(this.nextBuild/4);
      return Math.max(next,this.eventStart+3);
    }
    buyBook(){
      const book=this.nextBook;
      if(!book||book.locked||this.applause<book.price)return false;
      this.applause-=book.price;this.cover();this.reprise=null;
      this.pending={...book,at:this.nextStart};
      this.emit('purchase',this.pending);
      return true;
    }
    items(){
      const unit=notePrices[this.edition];
      const list=[
        ['gain','演奏力','手弹 '+fmt(unit)+' → '+fmt(2*unit)+' · 代奏不变',2200],
        ['time','节奏感','精准判定 ±45 → ±75 毫秒',11400],
        ['combo','连击爆发','连中 6 下，手弹和接奏都 ×3',84000],
        ['double','重奏','按下金音，带出后面的白点',236000],
        ['level2','合练','接 1 → 2 组 · 青音 ×4 → ×5',14500],
        ['level3','合奏','接 2 → 3 组 · 青音 ×5 → ×6',148000]
      ];
      return list.map(([id,name,detail,price],i)=>({id,name,detail,price,done:this.owned.has(id),
        partner:i>=4,locked:i>=4&&!this.lv||i===5&&this.lv<2}));
    }
    // Repeat the most recent hard passage with the same pitches, lanes and timing.
    // No note already in view is changed when a player buys an upgrade.
    repriseAfter(lv,power){
      if(this.pending||this.edition===3&&this.qualified)return null;
      const next=this.nextStart;
      let pick=null;
      for(let b=this.phrase;b>=Math.max(0,this.phrase-5);b--){
        const p=this.plans[b];
        if(!p||p.edition!==this.edition||p.mode!=='normal')continue;
        const sample=CampusChart.phrase(p.edition,p.index,lv,power,p.style);
        const reduction=p.music.taps-sample.taps;
        if(reduction>0&&(!pick||reduction>pick.reduction)){
          pick={edition:p.edition,at:next,index:p.index,style:p.style,from:p.music.taps,to:sample.taps,reduction};
        }
      }
      return pick;
    }
    recruit(){
      if(!this.offer||this.qualified)return false;
      this.reprise=this.repriseAfter(1,this.owned.has('double'));
      this.lv=1;this.arrival=this.now;this.cover();this.emit('recruit',1);return true;
    }
    buy(id){
      const item=this.items().find(x=>x.id===id);
      if(!item||item.done||item.locked||item.price>this.applause||this.qualified)return false;
      if(item.partner||id==='double'){
        const echo=this.repriseAfter(this.lv+Number(item.partner),id==='double'||this.owned.has('double'));
        if(echo)this.reprise=echo;
      }
      if(item.partner)this.lv++;
      this.applause-=item.price;this.owned.add(id);this.cover();
      if(id==='time'){
        for(const row of this.visible)for(const n of row.hands)if(!n.skipped)n.tolerance=this.tolerance;
      }
      this.emit('upgrade',item);return true;
    }
    check(){
      const first=this.plan;
      if(!this.qualified&&this.lv===0&&this.guestAt===null&&this.edition>=1&&first&&
        (this.edition>=2||this.phrase>this.bookStart||this.beat-8*this.bookStart>=7.5)){
        this.guestAt=this.now;this.emit('offer',1);
      }
    }
    mode(bar){return this.plans?.[bar]?.mode||'normal'}
    compose(bar){
      const newBook=this.pending&&bar>=this.pending.at;
      const edition=newBook?this.pending.level:this.edition;
      const offset=bar-(newBook?this.pending.at:this.bookStart);
      const echo=this.reprise?.at===bar&&this.reprise.edition===edition?this.reprise:null;
      const previous=this.plans[bar-1];
      const nextIndex=previous&&previous.edition===edition?previous.nextIndex:0;
      if(edition<3&&bar>=this.nextEvent&&offset>=2&&!this.menu&&!echo&&!this.pending&&
        (nextIndex%4===2||bar>=this.nextEvent+3)){
        this.eventStart=bar;this.nextEvent=bar+12;
      }
      // Two scored phrases, then one complete hands-off answer. Unsuccessful
      // attempts loop back into the next verse. Successful ones open the letter.
      const mode=this.qualified&&bar>=this.restAt?'rest':party[bar-this.eventStart]||
        CampusChart.sectionMode(edition,offset);
      const canEcho=mode==='normal'&&echo;
      const index=canEcho?echo.index:nextIndex;
      const style=canEcho?echo.style:mode==='peak'?'peak':mode==='rest'?'rest':'normal';
      const music=CampusChart.phrase(edition,index,this.lv,this.owned.has('double'),style,offset);
      this.plans[bar]={bar,edition,index,offset,style,mode,music,lv:this.lv,echo:canEcho,
        nextIndex:canEcho?nextIndex:nextIndex+1};
      return this.plans[bar];
    }
    cell(row){
      const bar=Math.floor(row/4),b=row%4;
      const p=this.plans[bar]||this.compose(bar);
      const {edition,index,mode}=p,block=p.music.cells[b];
      const resting=['encore','outro','rest'].includes(mode)||mode==='intro'&&b>=2;
      const when=this.start+row*this.span;
      const lead=CampusChart.laneAt(edition,index,b,block.grid,0);
      const lanes=[[],[]],notes=[],hands=[];
      const {pitches,chord,minor}=CampusMusic.pitches(edition,index,b,block.grid,lead);
      const note=(i,grid,lane,midi,owner,backing,main)=>{
        const dt=this.span/grid;
        const n={chapter:1,row,bookBar:index,grid,index:i,lane,midi,chord,minor,owner,edition,mode,backing,
          time:when+i*dt,main,duration:dt,tolerance:this.tolerance,hit:false,covered:false,paid:false,
          sounded:false,group:[],eventType:mode==='encore'?'encore':'',value:this.unit,base:this.unit,
          partner:p.lv?2:0,rate:owner==='partner'?relay[p.lv]:1};
        lanes[lane].push(n);notes.push(n);return n;
      };
      for(const [j,i] of block.indices.entries()){
        let owner='auto';
        if(!resting){
          if(block.hand.includes(i))owner='hand';
          else if(block.helper.includes(i))owner='partner';
          else if(block.double.includes(i))owner='link';
        }
        // The surviving gold notes never switch hands after an upgrade.
        // A relayed note shares the previous gold note's vertical stem.
        const linked=owner==='partner'||owner==='link';
        const lane=linked?hands.at(-1).lane:CampusChart.laneAt(edition,index,b,block.grid,i);
        const n=note(i,block.grid,lane,pitches[i],owner,false,j===0);
        if(owner==='hand'){n.group=[n];hands.push(n)}
        else if(linked)hands.at(-1).group.push(n);
      }
      for(let i=0;i<2;i++)note(i,2,1-lead,chord,'auto',true,i===0);
      for(const lane of lanes)lane.sort((a,b)=>a.time-b.time);
      const type=resting?'':block.helper.length?'assist':block.double.length?'link':'';
      notes.sort((a,b)=>a.time-b.time);
      return {row,when,mode,notes,lanes,hands,type,lead,block,edition};
    }
    build(){
      if(this.initializing)return;
      const to=Math.floor((this.now-this.start)/this.span+2.08);
      while(this.nextBuild<=to){
        const i=this.nextBuild++;
        this.rows[i]=this.cell(i);
      }
    }
    tick(now){
      // Resolve two keys pressed together as one gesture. The first key's
      // timestamp alone sets accuracy, so the rhythm itself is unchanged.
      if(this.candidate&&now-this.candidate.at>=.028){
        const hit=this.candidate;this.candidate=null;
        this.settle(hit.note);
      }
      super.tick(now);
    }
    tap(lane,now){
      this.tick(now);
      if(this.menu||this.done||!this.order.includes(lane))return false;
      if(this.eventPhase==='encore')return super.tap(lane,now);
      if(this.candidate){
        if(this.candidate.note.lane!==lane){
          this.candidate.note.hit=false;
          this.candidate=null;
        }
        return false;
      }
      // One attempt per written target, before looking at which key was
      // pressed. A wrong key earns the normal automatic value and nothing else.
      const n=this.visible.flatMap(c=>c.hands)
        .filter(h=>!h.tried&&!h.hit&&!h.skipped&&Math.abs(h.time-now)<=h.tolerance)
        .sort((a,b)=>Math.abs(a.time-now)-Math.abs(b.time-now))[0];
      if(!n)return false;
      n.tried=true;
      if(n.lane!==lane)return false;
      n.hit=true;
      n.quality=Math.abs(now-n.time)<=this.perfectWindow?'perfect':'good';
      this.candidate={note:n,at:now};
      return true;
    }
    settle(n){
      this.combo++;this.strikes++;
      const precise=n.quality==='perfect';
      if(precise)this.perfects++;
      const value=notePrices[n.edition]*this.touch*this.multiplier*(precise?1.5:1);
      let total=0,assist=0;
      for(const member of n.group){
        if(member.covered)continue;
        member.covered=true;
        const pay=value*member.rate;
        if(member.owner==='partner'){
          this.playedByBand++;
          assist+=pay;
        }
        this.add(pay-(member.paid?member.value:0));member.paid=true;total+=pay;
      }
      const bar=Math.floor(n.row/4);
      // Credit the phrase the note belongs to, even when tapped just before
      // its downbeat. Passive earnings and festival clicks never meet the goal.
      const points=(this.phraseScores.get(bar)||0)+total;
      this.phraseScores.set(bar,points);
      if(assist){
        this.assistScores.set(bar,(this.assistScores.get(bar)||0)+assist);
        this.assistTotal+=assist;
      }
      if(this.plans[bar].mode==='peak'){
        this.best=Math.max(this.best,points);
        if(!this.qualified&&points>=mark){
          this.qualifyingBar=bar;this.restAt=bar+(this.plans[bar].offset%8===4?2:1);
          this.emit('passed',points);
        }
      }
      this.emit('reward',{head:n,total,assist});this.emit('hit',n);
    }
  }
  return CampusRun;
})();
