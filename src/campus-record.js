// Per-phrase observations use the game's audio clock and settled hand notes.
// Nothing in this recorder changes note ownership or input judgement.
globalThis.CampusRecord=(()=>{
  'use strict';
  const epsilon=1e-8;
  class CampusRecord {
    constructor(run){
      this.run=run;
      this.rows=[];
      this.pending=new Map();
      this.attempts=new WeakMap();
      this.doubles=new WeakSet();
      this.windows=[];
      // CampusRun builds the initial preview inside its constructor.
      for(const cell of run.rows)if(cell)this.cell(cell);
    }
    cell(cell){
      const bar=Math.floor(cell.row/4),plan=this.run.plans[bar];
      if(plan.mode!=='normal'&&plan.mode!=='peak')return;
      let entry=this.pending.get(bar);
      if(!entry){
        const seconds=8*this.run.interval;
        const row={
          bar:bar+1,edition:plan.edition,index:plan.index+1,section:plan.music.section,
          mode:plan.mode,lv:plan.lv,power:!!plan.power,budget:plan.budget,
          taps:plan.music.taps,presses:0,extra:0,seconds,paused:false
        };
        entry={row,cells:[],end:this.run.start+(bar+1)*seconds};
        this.pending.set(bar,entry);
      }
      // The engine frees earlier cells before a phrase ends. Retain only
      // hand-note references until its final candidate has resolved.
      entry.cells[cell.row%4]=cell.hands;
    }
    before(){
      this.previous=this.run.candidate?.note;
    }
    after(lane,now){
      const r=this.run,previous=this.previous;
      this.previous=null;
      if(r.menu||r.done||!r.order.includes(lane)||r.eventPhase==='encore')return;
      // Use the target chosen by the engine, even when an early strike
      // crosses into the next phrase. A double press cancels one target.
      const target=r.visible.flatMap(c=>c.hands).find(n=>n.tried&&!this.attempts.has(n));
      const canceled=previous&&!previous.hit;
      if(target)this.attempts.set(target,Math.round((now-target.time)*1000));
      const note=target||(canceled&&previous);
      if(!note&&now<r.start)return;
      const bar=note?Math.floor(note.row/4):r.phrase;
      const entry=this.pending.get(bar);
      if(!entry)return;
      entry.row.presses++;
      if(canceled)this.doubles.add(previous);
      else if(!target)entry.row.extra++;
    }
    cover(){
      const r=this.run,last=this.windows.at(-1);
      // The open menu can last longer than the two-beat grace period.
      // A close event replaces its open end with the actual grace end.
      const end=r.menu?Infinity:r.coverUntil;
      if(last&&last.end>=r.now)last.end=end;
      else this.windows.push({start:r.now,end});
    }
    pause(){
      const entry=this.pending.get(this.run.phrase);
      if(entry&&this.run.now>=this.run.start)entry.row.paused=true;
    }
    snapshot(entry,finished){
      const r=this.run,row=entry.row;
      const offsets=[],details=[];
      const windows=new Set();
      let ignored=0,hit=0,perfect=0,miss=0,wrong=0,doubles=0;
      for(const hands of entry.cells)for(const n of hands){
        if(n.time>r.now&&!n.tried)continue;
        windows.add(Math.round(n.tolerance*1000));
        let result;
        if(this.windows.some(w=>n.time+epsilon>=w.start&&n.time+epsilon<w.end)){
          ignored++;result='保护';
        }else if(n.covered){
          hit++;
          if(n.quality==='perfect')perfect++;
          offsets.push(this.attempts.get(n));
          result=n.quality==='perfect'?'准':'中';
        }else if(n.tried&&!n.hit){
          wrong++;
          if(this.doubles.has(n))doubles++;
          result=this.doubles.has(n)?'双按':'错键';
        }else if(!n.hit&&(n.skipped||r.now>n.time+n.tolerance)){
          miss++;result='漏';
        }
        if(finished&&result)details.push({at:Math.round(1000*(n.time-entry.end+row.seconds)),
          lane:n.lane,result,delta:this.attempts.get(n)});
      }
      const interrupted=row.paused||ignored>0;
      return {...row,windowMs:[...windows].join('/'),ignored,hit,perfect,miss,wrong,doubles,offsets,details,
        points:r.phraseScores.get(row.bar-1)||0,interrupted,complete:finished&&!interrupted};
    }
    get current(){
      const entry=this.pending.get(this.run.phrase);
      return entry?this.snapshot(entry,false):null;
    }
    tick(){
      const r=this.run;
      for(const [bar,entry] of this.pending){
        if(r.now+epsilon<entry.end)break;
        if(r.candidate&&Math.floor(r.candidate.note.row/4)===bar)break;
        const row=this.snapshot(entry,true);
        if(row.hit+row.miss+row.wrong+row.ignored<row.taps)break;
        this.rows.push(row);
        this.pending.delete(bar);
        this.windows=this.windows.filter(w=>w.end>entry.end);
      }
    }
  }
  return CampusRecord;
})();
