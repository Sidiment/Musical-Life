// A run is measured by purchases, performed phrases and completed gestures.
// Absolute times are used by the musical transport, never by the story.
globalThis.BandRun=(()=>{
  'use strict';
  const roles=['主角','白露','阿澈','夏禾','星野'],instruments=['钢琴','鼓','贝斯','吉他','萨克斯'];
  const venues=[
    ['星光阁楼','room','小星星',0,76,14,240],
    ['放学校园','school','放学以后',1,84,74,360],
    ['街角酒吧','club','灯下的舞步',2,88,265,180],
    ['社区舞台','community','蓝调巷',2,92,470,180],
    ['大舞台','stage','远行的信',2,100,860,180],
    ['沙漠日落','world','欢乐颂',3,100,2300,180],
    ['萤火森林','world','欢乐颂',3,104,3600,180],
    ['霞光河谷','world','欢乐颂',3,94,5300,270],
    ['爱琴海','world','欢乐颂',3,104,8000,90],
    ['星际巡演','cosmos','欢乐颂 · 星海变奏',4,96,12500,360],
    ['谢幕','farewell','',5,72,0,90],
    ['旧阁楼','end','小星星',5,60,0,90]
  ].map(([name,song,title,act,bpm,base,target],i)=>({name,song,title,act,bpm,base,target,
    art:['room','school','club','stage','stage','desert','forest','valley','greece','space','space','room'][i]}));
  // Every column is a musician's own ladder. Only the order inside a column
  // is fixed. Choices on different columns converge to the same repertoire.
  const lists=[
    [[[1,'连奏'],[2,'回声'],[0,'触键']],[[1,'加入'],[0,'轻鼓']]],
    [[[3,'和弦'],[0,'力度']],[[2,'碎拍'],[3,'鼓花'],[4,'满级']],[[1,'加入'],[2,'低音']]],
    [[[0,'延音']],[[0,'爵士鼓']],[[3,'跳进']]],
    [[[0,'旋律']],[[0,'律动']],[[0,'切分']],[[1,'加入'],[2,'扫弦']]],
    [[[0,'强奏']],[[0,'重拍']],[[4,'满级']],[[0,'拨弦']]],
    [[[4,'满级']],[],[],[[3,'轮拨']],[[1,'加入'],[2,'和声']]],
    [[],[],[],[[4,'满级']],[[0,'长音'],[3,'呼应']]],
    [[],[],[],[],[[0,'独奏'],[4,'满级']]]
  ];
  // Monetary tuning is separate from chart difficulty and audio tempo.
  const costs=[
    [[1320,2500,4000],[0,2600]],
    [[13000,33200],[14600,16500,50600],[0,171000]],
    [[231000],[283000],[399000]],
    [[398000],[488000],[676000],[0,501000]],
    [[1415000],[1254000],[640000],[1990000]],
    [[3235000],[],[],[2720000],[0,2880000]],
    [[],[],[],[9960000],[7410000,13800000]],
    [[],[],[],[],[27900000,52800000]]
  ];
  const recruit=[.43,.117,null,0,null,0];
  const thresholds=[10,20,30,40];
  const starSizes=[2,3,4,6];
  const gestures=['starLine','starTurn','starHalf','star'];
  const incomeSteps=[1,1.35,1.8,2.35];
  function cards(at){
    return (lists[at]||[]).map((queue,i)=>queue.map(([level,name],j)=>({id:i+'-'+j,voice:i,level,name,
      cost:costs[at][i][j],join:level===1&&i>0,master:level===4})));
  }
  function initial(at){
    const levels=[0,-1,-1,-1,-1],skills=[0,0,0,0,0];
    for(let k=0;k<at;k++)for(const item of cards(k).flat()){
      if(item.level)levels[item.voice]=item.level;
      skills[item.voice]++;
    }
    return {levels,skills,cash:0,total:0,combo:0,earned:0};
  }
  class Run{
    constructor({at=0,previous,time=0,emit=()=>{},cosmic=0}={}){
      const state=previous||initial(at);
      this.at=at;this.venue=venues[at];this.emit=emit;this.entered=time;this.now=time;
      this.levels=state.levels.slice();this.skills=state.skills.slice();
      this.cash=state.cash;this.total=state.total;this.combo=state.combo;
      this.actEarned=state.earned;
      this.incoming=this.snapshot();this.earned=0;
      this.queues=cards(at);this.list=this.queues.flat();this.done=0;
      this.initialCost=this.list.reduce((s,x)=>s+x.cost,0);
      this.joinGoal=recruit[at]==null?Infinity:Math.floor(this.initialCost*recruit[at]);
      this.guest=this.list.find(x=>x.join)?.voice??-1;
      this.guestAt=null;this.arrival=-100;
      this.seconds=60/this.venue.bpm;
      this.start=time+2.45;this.endTime=this.start;this.next=0;
      this.plan=null;this.phrases=[];this.autoUntil=-1;this.lastInput=-100;
      this.ready=false;this.accepted=false;this.away=at===7;this.returnAt=null;
      this.actions=0;this.departedAt=-100;this.misses=0;this.livePhrases=0;this.lastBeat=-1;
      this.cosmic=cosmic;this.lesson=0;this.drawing=null;
      this.completedStar=false;this.traceCount=0;this.coda=0;
      this.farewell=0;this.lastPiano=0;this.finish=null;this.starlight=0;
      this.selection=cosmic;
      if(this.at===9&&cosmic){this.livePhrases=thresholds[cosmic-1];this.lesson=cosmic-1;this.drawing=gestures[cosmic-1]}
    }
    snapshot(){return {levels:this.levels.slice(),skills:this.skills.slice(),cash:this.cash,total:this.total,combo:this.combo,earned:this.actEarned}}
    get hasKeys(){return this.at<10&&!this.drawing&&!this.completedStar}
    get count(){return this.levels.filter(x=>x>=0).length}
    get beat(){return (this.now-this.start)/this.seconds}
    get canJoin(){return this.guest>=0&&this.levels[this.guest]===-1&&this.earned>=this.joinGoal}
    get empty(){return this.done===this.list.length}
    get progress(){
      if(this.ready)return 1;
      if(this.at===8)return Math.min(1,this.livePhrases/17);
      if(this.at===9)return this.completedStar?(40+this.coda)/64:Math.min(40,this.livePhrases)/64;
      const bought=this.initialCost-this.queues.flat().reduce((s,x)=>s+x.cost,0);
      return Math.min(.995,(bought+this.cash)/Math.max(1,this.initialCost));
    }
    get tier(){
      if(this.at===9)return this.completedStar?3:Math.min(2,this.lesson);
      if(this.venue.song==='world')return this.at-5;
      return this.progress<.14?0:this.progress<.34?1:this.progress<.64?2:3;
    }
    get unit(){return Math.round(this.venue.base*incomeSteps[this.tier])}
    get protecting(){return this.now<this.autoUntil||!!this.plan?.solo}
    get active(){return this.now-this.lastInput<=this.seconds*4}
    get icon(){return venues[this.at+1]?.name||''}
    nextFor(v){
      const item=this.queues[v]?.[0];if(!item)return null;
      const missing=item.join?Math.max(0,this.joinGoal-this.earned):Math.max(0,item.cost-this.cash);
      const gated=this.at===6&&item.level===3&&this.done!==this.list.length-1;
      return {...item,missing,gated,enabled:!gated&&!missing&&!this.accepted&&(!item.join||this.canJoin)};
    }
    get choices(){return this.queues.map((_,v)=>this.nextFor(v)).filter(Boolean)}
    offer(){
      if(this.canJoin&&this.guestAt===null){this.guestAt=this.now;this.emit('offer',this.guest)}
    }
    protect(){
      // At least four beats, ending on a strong pulse. Covers held notes too.
      this.autoUntil=Math.max(this.autoUntil,this.start+(Math.ceil(this.beat/2)*2+4)*this.seconds);
      for(const p of this.phrases)for(const n of p.notes)if(n.owner==='hand'&&!n.judged&&n.time<this.autoUntil)n.safe=true;
    }
    buy(v){
      const c=this.nextFor(v);if(!c?.enabled)return false;
      this.queues[v].shift();this.done++;this.cash-=c.cost;
      if(c.level)this.levels[v]=c.level;
      this.skills[v]++;
      this.protect();
      if(c.join)this.arrival=this.now;
      this.emit(c.join?'join':c.master?'master':'upgrade',c);
      if(this.empty){
        if(this.at===6){
          for(const p of this.phrases)if(!p.scheduled){
            p.absence=true;p.levels[2]=-1;p.notes=p.notes.filter(n=>n.lane!==2);
            for(const n of p.notes)if(n.to===2)Object.assign(n,{kind:'tap',to:n.lane,length:0,end:n.time});
            p.budget=BandChart.measure(p.notes,p.beat);
          }
          this.away=true;this.departedAt=this.now;this.emit('leave',2)}
        if(this.at===7){
          // The incoming phrase may already be on screen. Restore only the
          // missing bass backing there, leaving all visible targets untouched.
          const upcoming=this.phrases.find(p=>!p.scheduled);
          this.returnAt=upcoming?.index??this.next;
          if(upcoming){
            upcoming.absence=false;upcoming.levels[2]=this.levels[2];
            const add=BandChart.make(upcoming).filter(n=>n.lane===2).map(n=>({...n,owner:'partner',helper:2,
              time:upcoming.time+n.at*upcoming.beat,end:upcoming.time+(n.at+n.length)*upcoming.beat}));
            upcoming.notes.push(...add);upcoming.notes.sort((a,b)=>a.time-b.time);
            upcoming.budget=BandChart.measure(upcoming.notes,upcoming.beat);
          }
        }
        else this.invite();
      }
      return true;
    }
    invite(){if(this.ready)return;this.ready=true;this.emit('invite',this.at+1)}
    advance(){
      if(!this.ready||this.accepted||this.now-this.departedAt<1.3)return null;
      this.accepted=true;
      const s=this.snapshot();
      if(this.venue.act!==venues[this.at+1].act){s.cash=0;s.earned=0}
      return {at:this.at+1,previous:s};
    }
    phrase(){
      const index=this.next++,beat=this.seconds,time=this.endTime;
      this.endTime+=8*beat;
      const absence=this.away&&(this.returnAt==null||index<this.returnAt);
      const levels=this.levels.slice();
      if(absence)levels[2]=-1;
      const improv=this.at<8&&index%24===14;
      const solo=improv||!!this.drawing||this.completedStar||index%8===7;
      const p={song:this.venue.song,variation:this.tier,index,beat,time,levels,absence,solo,improv,bursts:[0,0,0,0],unit:this.unit,skills:this.skills.slice(),played:false};
      const notes=BandChart.make(p).map(n=>({...n,time:time+n.at*beat,end:time+(n.at+n.length)*beat,
        safe:n.owner==='hand'&&time+n.at*beat<this.autoUntil}));
      p.notes=notes;p.budget=BandChart.measure(notes,beat);
      this.phrases.push(p);
    }
    gain(amount){this.cash+=amount;this.total+=amount;this.earned+=amount;this.actEarned+=amount;this.offer()}
    amount(n,p,weight){
      const v=n.lane;
      return Math.max(1,Math.round(p.unit*(1+p.skills[v]*.15)*weight))*(p.levels[v]===4?3:1);
    }
    hit(n,p,precise=false){
      if(n.judged||n.owner!=='hand')return false;
      n.judged=true;n.success=true;n.holding=false;
      this.actions++;this.lastInput=this.now;p.played=true;
      this.combo++;
      const bonus=1+Math.min(.25,Math.floor(this.combo/10)*.05);
      const value=this.amount(n,p,(precise?1.25:1)*bonus);
      this.gain(value);this.emit('hit',{n,value,precise});
      return true;
    }
    tap(lane,t=this.now){
      if(this.at===11)return lane===0&&this.piano(t);
      if(lane<0||lane>=this.count||(this.away&&lane===2))return false;
      if(!this.hasKeys||this.accepted)return false;
      this.tick(t);
      if(!this.hasKeys)return false;
      const bar=this.plan;
      if(bar?.improv&&!bar.over&&!(this.away&&lane===2)&&lane<this.count){
        const b=Math.floor((t-bar.time)/(2*bar.beat));
        if(b<0||b>=4||bar.bursts[b]>=5||t-(bar.lastFree??-100)<.07)return false;
        bar.lastFree=t;bar.bursts[b]++;
        const n={lane,kind:'tap',time:t,improv:true};
        this.gain(this.amount(n,bar,.85));this.lastInput=t;bar.played=true;
        this.emit('hit',{n,value:this.amount(n,bar,.85),precise:false});return true;
      }
      const win=Math.min(.172,this.seconds*.27);
      let pick=null,distance=Infinity;
      for(const p of this.phrases)for(const n of p.notes){
        if(n.judged||n.owner!=='hand'||n.holding||n.lane!==lane)continue;
        const d=Math.abs(t-n.time);
        if(d<=win&&d<distance){pick={n,p};distance=d}
      }
      if(!pick)return false;
      const {n,p}=pick;
      if(n.kind==='tap')return this.hit(n,p,distance<=.056);
      n.holding=true;n.pressAt=t;n.precise=distance<=.056;
      p.played=true;this.lastInput=t;this.emit('touch',n);return true;
    }
    slide(from,to,t=this.now){
      this.tick(t);
      for(const p of this.phrases)for(const n of p.notes)if(n.lane===from&&n.holding&&!n.judged&&n.kind==='swipe'&&n.to===to)
        return this.hit(n,p,n.precise);
      return false;
    }
    release(lane,t=this.now){
      this.tick(t);
      for(const p of this.phrases)for(const n of p.notes)if(n.holding&&!n.judged&&n.lane===lane){
        if(n.kind==='hold'&&t>=n.end-.17)this.hit(n,p,n.precise);
        else n.holding=false;
      }
    }
    settle(p,n){
      if(n.judged)return;
      const manual=n.owner==='hand';
      if(manual&&n.holding&&n.kind==='hold'&&this.now>=n.end){this.hit(n,p,n.precise);return}
      const due=n.holding?Math.max(n.end,n.time+.38):n.time+.18;
      if(this.now<(manual?due:n.time))return;
      n.judged=true;
      const protectedNote=this.away&&n.lane===2||n.safe||p.solo||!!this.drawing||this.completedStar;
      const auto=!manual||protectedNote;
      if(!auto){
        this.misses++;
        // Small timing errors and deliberate rests never erase a long streak.
        if(this.active&&this.now>=this.autoUntil&&this.lastMiss!==p.index){
          this.lastMiss=p.index;this.combo=Math.max(0,this.combo-1);
        }
      }
      const full=auto&&(this.active||n.safe);
      const value=this.amount(n,p,full?(n.owner==='link'?.84:.66):.065);
      this.gain(value);this.emit('catch',{n,value,full});
    }
    beginPhrase(p){
      this.plan=p;
      if(this.returnAt===p.index){
        this.away=false;this.emit('return',2);
      }
      if(this.at===7&&this.returnAt!==null&&p.index>this.returnAt&&!this.ready)this.invite();
      this.emit('phrase',p);
    }
    endPhrase(p){
      if(this.at===8&&p.played&&++this.livePhrases>=17)this.invite();
      if(this.at!==9)return;
      if(this.completedStar){
        this.coda++;
        if(this.coda>=24){this.accepted=true;this.emit('curtain')}
      }else if(!this.drawing&&p.played){
        this.livePhrases++;
        if(this.livePhrases>=thresholds[this.lesson]){
          this.drawing=gestures[this.lesson];this.emit('trace',this.drawing);
        }
      }
    }
    starNode(i){
      if(!this.drawing||i!==this.traceCount||i>=starSizes[this.lesson])return;
      this.traceCount++;
      const value=this.unit*5;this.gain(value);this.starlight+=.02;
      this.lastInput=this.now;this.emit('point',{i,value});
    }
    traced(){
      if(!this.drawing||this.traceCount!==starSizes[this.lesson])return;
      this.traceCount=0;
      this.drawing=null;this.lesson++;
      if(this.lesson===4)this.completedStar=true;
      this.protect();this.emit('traced',this.lesson);
    }
    piano(t){
      if(this.finish!=null||t-(this.pianoAt??-10)<.115)return false;
      this.pianoAt=t;
      this.emit('piano',this.lastPiano++);
      if(this.lastPiano===42){this.finish=t;this.emit('ending')}
      return true;
    }
    tick(time){
      if(this.accepted)return;
      this.now=time;
      if(this.at===11)return;
      if(this.at===10){
        // Four written solo goodbyes, 24 beats apiece.
        if(this.farewell<4&&time>=this.start+this.farewell*24*this.seconds){
          this.farewell++;this.emit('farewell',4-this.farewell);
        }
        if(this.beat>=96){this.accepted=true;this.emit('dark')}
        return;
      }
      this.offer();
      while(this.endTime<=time+4.4*this.seconds)this.phrase();
      for(const p of this.phrases){
        if(!p.scheduled&&p.time<=time+.17){p.scheduled=true;this.emit('sound',p)}
        if(!p.started&&p.time<=time){p.started=true;this.beginPhrase(p)}
        if(p.started&&!p.over){
          for(const n of p.notes)this.settle(p,n);
          if(time>=p.time+8*p.beat){
            p.over=true;this.endPhrase(p);
            if(this.accepted)break;
          }
        }
      }
      this.phrases=this.phrases.filter(p=>p.time+8*p.beat+1>time);
    }
  }
  return Object.assign(Run,{venues,roles,instruments,initial,cards,costs});
})();
