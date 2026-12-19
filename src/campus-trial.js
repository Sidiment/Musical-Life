// Loaded only in the standalone tester build. Both modes use one compiled score.
globalThis.CampusTrial=(()=>{
  'use strict';
  const {parts,profiles,normal}=CampusParts;
  const original=CampusChart;
  const sequence=[
    // Same accompaniment and keys for each before/after pair.
    [0,0,0],[0,1,0],[0,2,0],[0,3,0],
    [1,0,0],[1,0,1],[1,1,1],[1,2,1],[1,3,1],
    [2,0,1],[2,0,2],[2,1,2],[2,2,2],[2,3,2],
    [3,0,2],[3,0,3,true],[3,3,3,true],[3,4,3,true],[3,5,3,true],[3,15,3,true]
  ];
  const titles=['放学以后',...StellarMusic.editions[1]];
  function phrase(edition,index,lv=0,power=false,mode='normal',offset=index){
    const j=index%parts[edition].length;
    let pattern=parts[edition][j],target=profiles[edition][j];
    if(edition===3){
      // Replays advance the transport but preserve the original melody index.
      if(mode==='peak'){
        pattern=parts[3][4+offset%2];target=profiles[3][4+offset%2];
      }else if(original.sectionMode(3,j)!=='normal'){
        pattern=['2424','2323','2222'][j%8-4];target=normal[3];
      }
    }
    const music=original.phrase(edition,index,lv,power,mode,offset,pattern);
    music.target=mode==='rest'?0:target;
    return music;
  }
  globalThis.CampusChart={...original,phrase};
  const rate=(p,interval,seen)=>CampusBudget.evaluate(p,interval,seen);
  class TrialRun extends CampusRun{
    constructor({quick=false,...opts}={}){
      super(opts);
      this.quick=quick;
      this.idTag=Math.random().toString(36).slice(2,8).toUpperCase();
      this.inputTypes=new Set();
      if(quick){
        this.rows=[];this.plans=[];this.nextBuild=0;this.seen=new Set();
        this.nextEvent=Infinity;this.build();
      }
      this.rec=new CampusRecord(this);
    }
    get ready(){return this.quick?this.phrase>=sequence.length:super.ready}
    check(){if(!this.quick)super.check()}
    compose(bar){
      let p;
      if(this.quick){
        const [edition,index,lv,power=false]=sequence[bar]||[3,15,3,true];
        const mode=bar>=sequence.length?'rest':original.sectionMode(edition,index);
        const music=phrase(edition,index,lv,power,mode,index);
        const replay=[5,10,15].includes(bar);
        p=this.plans[bar]={bar,edition,index,offset:index,style:mode,mode,music,lv,power,echo:replay};
      }else{
        p=super.compose(bar);p.power=this.owned.has('double');
      }
      this.seen??=new Set();
      p.budget=rate(p,this.interval,this.seen);
      p.budget.target=(this.quick&&({4:10,9:12,14:13})[bar])||p.music.target;
      return p;
    }
    // Previews and the real notes share the exact same selection and scoring.
    forecast(edition){
      const seen=new Set(this.seen);
      return Array.from({length:8},(_,index)=>{
        const mode=original.sectionMode(edition,index),lv=this.lv,power=this.owned.has('double');
        const music=phrase(edition,index,lv,power,mode);
        return rate({edition,index,music,mode,offset:index},this.interval,seen);
      });
    }
    cell(i){
      const c=super.cell(i);this.rec?.cell(c);return c;
    }
    cover(){super.cover();this.rec?.cover()}
    tap(lane,now){
      this.rec.before(lane,now);
      const result=super.tap(lane,now);
      this.rec.after(lane,now);
      return result;
    }
    tick(now){
      if(this.quick){
        const bar=Math.max(0,Math.floor((now-this.start)/(8*this.interval)));
        const spec=sequence[bar];
        if(spec){
          this.edition=spec[0];
          if(this.lv===0&&spec[2])this.arrival=now;
          this.lv=spec[2];
          if(spec[3])this.owned.add('double');
        }
      }
      super.tick(now);
      this.rec.tick();
    }
  }
  return {TrialRun,sequence,titles};
})();
