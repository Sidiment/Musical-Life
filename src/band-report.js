// One recorder per visit to a venue. Only BandRun decides whether a note was
// played, missed or handed off. Preview notes never count as attempted notes.
globalThis.BandReport=(()=>{
  'use strict';
  const round=n=>Math.round(n*1000)/1000;
  const percent=(hits,misses)=>hits+misses?Math.round(1000*hits/(hits+misses))/10:null;
  const average=(sum,n)=>n?Math.round(10*sum/n)/10:null;
  const lanes=()=>[0,0,0,0,0];
  const role=i=>BandRun.roles[i];
  const counts=()=>({
    hits:0,misses:0,precise:0,idle:0,protected:0,auto:0,links:0,
    presses:0,extra:0,improv:0,stars:0,hold:0,holdMiss:0,swipe:0,swipeMiss:0,
    chord:0,chordMiss:0,bias:0,error:0,earned:0,peak:0,keys:lanes(),lost:lanes()
  });
  const summarize=s=>({
    ...s,keys:Object.freeze(s.keys.slice()),lost:Object.freeze(s.lost.slice()),
    accuracy:percent(s.hits,s.misses),offsetMs:average(s.bias,s.hits),errorMs:average(s.error,s.hits)
  });
  const phraseMode=(p,r)=>p.improv?'即兴':r.completedStar?'指挥':r.drawing?'画星':p.solo?'间奏':'演奏';
  const quote=x=>{
    const value=typeof x==='string'&&/^[\s]*[=+@-]/.test(x)?"'"+x:x;
    return '"'+String(value??'').replaceAll('"','""')+'"';
  };
  let serial=0;
  class Report{
    constructor(run){
      this.run=run;
      this.id='S'+Math.random().toString(36).slice(2,10)+'-'+(++serial);
      this.when=Date.now();
      this.total=counts();this.total.peak=run.combo;
      this.rows=new Map();
      this.judged=new WeakSet();
      this.misses=run.misses;
      this.lastPress=-Infinity;
      this.events=[];
      this.invitedAt=null;
    }
    // Notes within the early timing window can belong to a phrase whose
    // 'phrase' event hasn't fired yet. Match the actual note by identity.
    row(p){
      if(!p)return null;
      if(!this.rows.has(p.index)){
        const hand=p.notes.filter(n=>n.owner==='hand');
        this.rows.set(p.index,{...counts(),i:p.index+1,start:round(p.time-this.run.entered),
          mode:phraseMode(p,this.run),variation:p.variation+1,peak:this.run.combo,
          raw:p.budget.raw,hand:p.budget.hand,notes:p.notes.length,targets:hand.length,
          arrangement:p.levels.join('/'),length:8*p.beat});
      }
      return this.rows.get(p.index);
    }
    apply(row,update){
      update(this.total);
      if(row)update(row);
    }
    press(lane,t,accepted){
      if(this.run.at>=10||lane<0||lane>=5)return;
      this.lastPress=t;
      const recent=this.recent;
      this.recent=null;
      const row=accepted&&recent?.time===t?recent.row:this.row(this.run.plan);
      this.apply(row,s=>{
        s.presses++;s.keys[lane]++;
        if(!accepted)s.extra++;
      });
    }
    event(type,data){
      const r=this.run;
      const seconds=round(r.now-r.entered);
      const mark=label=>this.events.push(seconds+'秒 '+label);
      switch(type){
        case 'phrase':this.row(data);break;
        case 'touch':
        case 'hit':
        case 'catch':{
          const n=type==='touch'?data:data.n;
          if(this.judged.has(n))return;
          const p=n.improv?r.plan:r.phrases.find(p=>p.notes.includes(n));
          const row=this.row(p);
          if(type!=='catch')this.recent={time:r.now,row};
          if(type==='touch')return;
          this.judged.add(n);
          // The miss counter increments immediately before a real miss is
          // emitted. This also handles protected hand notes during a return,
          // upgrade, gesture or interlude without duplicating gameplay rules.
          const hit=type==='hit',miss=r.misses>this.misses;
          this.misses=r.misses;
          const offset=Math.round(((n.pressAt??r.now)-n.time)*1000);
          const chord=n.owner==='hand'&&p?.notes.some(v=>v!==n&&v.owner==='hand'&&v.at===n.at);
          this.apply(row,s=>{
            s.earned+=data.value;s.peak=Math.max(s.peak,r.combo);
            if(n.improv){s.improv++;return}
            if(n.owner==='link'){s.links++;return}
            if(n.owner==='partner'){s.auto++;return}
            if(!hit&&!miss){s.protected++;return}
            if(hit){
              s.hits++;s.bias+=offset;s.error+=Math.abs(offset);
              if(data.precise)s.precise++;
            }else{
              s.misses++;s.lost[n.lane]++;
              if(!r.active&&r.now-this.lastPress>4*r.seconds)s.idle++;
            }
            if(n.kind==='hold'){s.hold++;if(miss)s.holdMiss++}
            if(n.kind==='swipe'){s.swipe++;if(miss)s.swipeMiss++}
            if(chord){s.chord++;if(miss)s.chordMiss++}
          });
          break;
        }
        case 'point':
          this.apply(this.row(r.plan),s=>{s.stars++;s.earned+=data.value});break;
        case 'piano':
          this.total.presses++;this.total.keys[0]++;break;
        case 'offer':mark(role(data)+'到场');break;
        case 'join':case 'master':case 'upgrade':
          mark(role(data.voice)+'·'+data.name+(data.cost?'（'+data.cost+'）':''));break;
        case 'leave':mark(role(data)+'离队');break;
        case 'return':mark(role(data)+'归队');break;
        case 'invite':this.invitedAt=seconds;mark('收到邀请');break;
        case 'traced':mark(['连线','转向','半星','画星'][data-1]+'完成');break;
        case 'farewell':mark(role(data+1)+'告别');break;
      }
    }
    checkpoint(reason='进行中'){
      const r=this.run;
      // The final piano can be played without waiting for another tick.
      const seconds=round(Math.max(0,(r.finish??Math.max(r.now,r.pianoAt??r.now))-r.entered));
      const rows=[...this.rows.values()].map(row=>{
        const elapsed=round(Math.min(row.length,Math.max(0,seconds-row.start)));
        return Object.freeze({...summarize(row),seconds:elapsed,complete:elapsed>=round(row.length)});
      });
      return Object.freeze({
        ...summarize(this.total),id:this.id,when:this.when,reason,seconds,
        at:r.at,act:r.venue.act+1,name:r.venue.name,title:r.venue.title,bpm:r.venue.bpm,
        earned:r.earned,invitedAt:this.invitedAt,ready:r.ready,levels:r.levels.join('/'),
        events:Object.freeze(this.events.slice()),rows:Object.freeze(rows)
      });
    }
    static csv(attempts){
      const lines=[['记录','场次','幕','场地','曲目','每分钟拍数','状态','句号','类型','编曲档',
        '开始秒','时长秒','收到邀请秒','邀请后停留秒','声部等级（主角/白露/阿澈/夏禾/星野）',
        '原谱难度','手弹难度','全句音符数','全句手弹数含保护','已判手弹数','命中','其中精准','漏拍','其中四拍未操作',
        '命中率百分数','命中平均偏差毫秒（负早正晚）','平均绝对偏差毫秒','琴键按下','其中无效按下',
        '五键按下（从左到右）','五键漏拍（从左到右）','升级等保护接奏','乐队代奏','白点连奏',
        '长按判定','长按漏拍','滑奏判定','滑奏漏拍','同按判定音数','同按漏音','即兴得分次数','点亮星点',
        '最高连击','新增掌声','事件（本站秒数）']];
      for(const a of attempts){
        const add=(s,summary)=>{
          const ready=summary?a.invitedAt:null;
          lines.push([summary?'本站':'八拍',a.id,a.act,a.name,a.title,a.bpm,summary?a.reason:s.complete?'整句':'部分',
            s.i,s.mode,s.variation,s.start??0,s.seconds,ready,ready==null?null:round(Math.max(0,a.seconds-ready)),
            summary?a.levels:s.arrangement,s.raw,s.hand,s.notes,s.targets,s.hits+s.misses,s.hits,s.precise,s.misses,s.idle,
            s.accuracy,s.offsetMs,s.errorMs,s.presses,s.extra,'['+s.keys.join(' ')+']','['+s.lost.join(' ')+']',
            s.protected,s.auto,s.links,s.hold,s.holdMiss,s.swipe,s.swipeMiss,s.chord,s.chordMiss,s.improv,s.stars,
            s.peak,s.earned,summary?a.events.join(' / '):'']);
        };
        add(a,true);
        for(const row of a.rows)add(row,false);
      }
      return '\uFEFF'+lines.map(row=>row.map(quote).join(',')).join('\r\n')+'\r\n';
    }
  }
  return Report;
})();
