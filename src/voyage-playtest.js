// A jump has the same score, menu prerequisites and chapter exits as a normal run.
// Only the choice of starting point and the fixed tour backdrops are special.
globalThis.VoyagePlaytest=(()=>{
  'use strict';
  const {Run,stations,tour}=Voyage;
  const destinations=stations.flatMap(([art,name],chapter)=>{
    const id=chapter===6?'home':chapter===4?'tour':art;
    const entry={id,art,name,chapter};
    if(chapter!==4)return [entry];
    return [{...entry,name:'巡演连播'},...tour.map(([art,name],stop)=>({id:art,art,name,chapter,stop}))];
  });
  class Trial extends Run{
    constructor(destination,start,emit){
      super(start,emit);
      const {chapter,stop}=destination;
      this.stop=stop;
      // Only grant skills that were compulsory to reach this scene.
      // Use each earlier recruitment threshold as the audience baseline.
      for(let ch=0;ch<chapter;ch++){
        for(const skill of this.items('hero'))this.skills[skill.type]=skill.level;
        this.audience=this.goal;
        this.friends=Math.min(ch+1,4);
        if(ch===5)this.friends=this.audience=0;
        this.enter(ch+1,start);
      }
    }
    get world(){
      if(this.chapter===4&&this.stop!=null)return tour[this.stop];
      return super.world;
    }
    parts(row){
      // Start at this stop's eight-beat phrase. Keep time, rewards and
      // invitation timing local so skipped measures pay nothing.
      return super.parts(row+(this.chapter===4&&this.stop!=null?4*this.stop:0));
    }
    get destination(){
      return destinations.find(d=>d.chapter===this.chapter&&(this.chapter!==4||d.stop===this.stop));
    }
  }
  return {Trial,destinations};
})();
