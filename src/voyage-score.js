// One immutable time grid drives the sounding score, the dice and rewards.
// The composer decides which onsets may be joined. Nothing searches for
// nearby notes at tap time and a scheduled note can never be paid twice.
globalThis.Voyage=(()=>{
  'use strict';
  const beat=.75, span=2*beat, look=2*span;
  const instruments=['piano','violin','cello','guitar','harp'];
  const labels=['钢琴','小提琴','大提琴','吉他','竖琴'];
  const people=['白露','阿澈','夏禾','星野'];
  const stations=[
    ['room','星光阁楼','小星星','child'],
    ['school','校园','放学以后','young'],
    ['club','街角酒吧','灯下的舞步','young'],
    ['stage','大舞台','远行的信','adult'],
    ['forest','世界巡演','星河组曲','adult'],
    ['hall','星际交响厅','群星的回信','old'],
    ['room','旧阁楼','小星星','old']
  ];
  const tour=[['forest','萤火森林'],['valley','霞光河谷'],['greece','爱琴海'],['ruins','吉萨星夜'],['glacier','极光冰川']];
  const letters=[
    ['校园音乐会','每天放学，我们都能听见阁楼里的琴声。\n这个周五，来学校的舞台上弹一曲吧。','校园音乐社'],
    ['街角的来信','有间小酒吧，正好缺一首开场曲。\n我给你们留了靠窗的位置。','蓝调酒馆'],
    ['第一次专场','那年坐在台阶上听你弹琴的孩子们，\n这次买下了第一排的票。','星光剧院'],
    ['世界巡演','从森林到冰川，五座露天舞台。\n带上老朋友们，一起出发吧。','巡演手记'],
    ['最后的邀请','阁楼的琴声，传得好远。\n今晚，请你为我们指挥。','星际交响乐团']
  ];
  // Two-beat cells. Every ornament is chosen from the local triad.
  const chords={C:[48,52,55],F:[41,45,48],G:[43,47,50],A:[45,48,52],D:[50,53,57],E:[52,55,59]};
  const A='C60,60 C67,67 F69,69 C67',B='F65,65 C64,64 G62,62 C60',C='C67,67 F65,65 C64,64 G62';
  const star=[A,B,C,C,A,B];
  const songs=[star,[
    'C64,67 G71,67 A69,72 E71,67','F69,65 C64,67 G62,59 C60',
    'A64,69 E67,71 F72,69 C67,64','D65,69 G71,67 C64,62 C60'
  ],[
    'A69,72 D74,69 G71,74 C72,67','F69,65 E64,67 D65,62 E64',
    'A72,69 D65,69 G67,71 C72,76','F77,72 E71,67 A64,67 A69'
  ],[
    'C67,72 G71,74 A76,72 F69,72','C76,79 G74,71 F72,69 G67',
    'A69,72 F77,76 C72,67 G71,74','D77,74 G71,67 C64,67 C72'
  ],[
    'C72,76 G74,71 A72,69 E67,64','F65,69 C67,72 D74,69 G71',
    'A72,76 E79,76 F77,72 C76,72','D74,77 G79,74 C76,67 C72',
    'F69,72 C76,79 G74,71 A72,76','D77,74 G71,67 C64,67 C72'
  ],star,star].map(rows=>rows.flatMap(row=>row.split(' ').map(s=>({name:s[0],mel:s.slice(1).split(',').map(Number)}))));
  // Melody notes outside a triad are passing tones, never harmonised as a tonic.
  const heroMenu=[
    [['depth',1,30,'双连奏','六个音只需按 3 下'],['depth',2,55,'三连奏','六个音只需按 2 下'],['gain',1,45,'表现力','手弹每音 +4 → +6'],['key',1,70,'和声','为主旋律添一层和声']],
    [['chord',1,64,'和弦','每句开头，钢琴带出小提琴'],['timing',1,90,'节奏感','放宽节拍判定'],['key',2,125,'和弦伴奏','钢琴奏出完整和弦']],
    [['gain',2,90,'表现力','每音手弹奖励再提高'],['key',3,148,'琶音','把和弦弹成流动的音阶']],
    [['chord',2,132,'合奏','第五拍，大提琴带出吉他'],['timing',2,165,'节奏感','宽松拍点更容易接住']],
    [['lead',1,215,'领奏','竖琴接奏 · 留下首个重音'],['lead',2,265,'齐奏','全团跟随你的钢琴起拍']]
  ];
  const friendMenu=[
    [2,36,'双音','接手两音的乐句'],[3,62,'应答','接三连音及六连音后半句'],
    [4,85,'独立演奏','接走整组六连音'],[5,115,'默契','独立演奏整个声部']
  ];
  const bars=i=>[5,4,4,4,6][i];
  const roundCost=i=>[1,4,16,64,256,1024,0][i];
  const player=(chapter)=>Math.min(4,chapter);
  const songFor=(chapter,row)=>songs[chapter][row%songs[chapter].length];
  const triad=(name,low)=>chords[name].map(n=>n+12*Math.ceil((low-n)/12)).sort((a,b)=>a-b);
  function pitches(cell,j,size,b){
    const {name,mel}=cell;
    const [x,y,z]=triad(name,[60,67,40,52,72][j]);
    const [root,third,fifth]=chords[name];
    const a=mel[0],d=mel[1]??a;
    const [turn,answer]=triad(name,a-4).filter(p=>p!==a)
      .sort((p,q)=>Math.abs(p-a)-Math.abs(q-a));
    if(!j){
      if(size===6)return [a,turn,answer,d,turn,d];
      if(size===3)return [a,turn,d];
      if(size===4)return [a,turn,d,answer];
      return mel.slice(0,size);
    }
    const voice=[
      [],[y,z,x,y,z,y],[root,fifth,third,root,fifth,root],
      [x,z,y,x,y,z],[x,y,z,x+12,z,y]
    ][j];
    if(j===1&&b%2)voice.reverse();
    if(j===1&&size<=2){
      return Array.from({length:size},(_,k)=>{
        const lead=mel[k]||mel[0];
        return [x,y,z,x+12].find(n=>n>lead+2&&n<=lead+9)??y;
      });
    }
    return voice.slice(0,size);
  }
  function shape(ch,row,lane,mel){
    const bar=Math.floor(row/4),b=row%4;
    if(ch===6)return mel.length;
    if(ch===0){
      if(bar===0)return mel.length;
      if(bar===1)return mel.length;
      if(bar===2&&b===3)return 3;
      if(bar>=3&&b===0)return 6;
      if(bar>=3&&b===2&&bar%2===0)return 4;
      return mel.length;
    }
    if(lane===0)return mel.length;
    if(lane===ch){
      return [[2,3,2,1],[6,2,3,1],[2,4,2,6],[6,2,4,3]][Math.min(3,bar)][b];
    }
    return [[0],[2,1,2,1],[1,1,1,1],[2,2,2,2],[4,3,4,3]][lane][b];
  }
  const tolerance=(count,timing)=>Math.min([.143,.177,.206][timing],span/count*.47);
  function assigned(size,index,lv){
    if(!lv)return false;
    if(lv>=5||lv>=4&&size>=4)return true;
    if(size===6)return lv>=3&&index>=3;
    if(size===4)return lv>=2&&index>=2;
    return size<=lv;
  }
  const asTrigger=(n)=>{n.owner='hand';n.group=[n]};
  function weave(lane,level,depth){
    let head=null;
    for(const [i,n] of lane.entries()){
      if(assigned(lane.length,i,level)){
        n.owner='friend';head=null;
      }else if(!head||head.group.length===1+depth){
        asTrigger(n);head=n;
      }else {
        n.owner='link';head.group.push(n);
      }
    }
  }
  function preview(size,lv,depth){
    const lane=Array.from({length:size},()=>({}));
    weave(lane,lv,depth);return lane.map(n=>n.owner);
  }
  function arrangement(ch,row,skills,lv){
    const b=row%4,cell=songFor(ch,row),solo=ch===6,conduct=ch===5;
    const lastLane=player(ch);
    const vanish=conduct?Math.min(4,Math.max(0,Math.floor((row-15)/2))):0;
    const lanes=[];
    for(let j=0;j<=(solo?0:lastLane);j++){
      const count=shape(ch,row,j,cell.mel);
      const midi=pitches(cell,j,count,b);
      if(conduct&&j>4-vanish){lanes.push([]);continue}
      const lane=midi.map((note,k)=>({
        lane:j,index:k,chapter:ch,row,midi:note,chord:chords[cell.name][0],minor:'ADE'.includes(cell.name),
        offset:k*span/midi.length,duration:span/midi.length,main:k===0,
        owner:'auto',key:solo?0:skills.key,friendLevel:lv,hit:false,
        tolerance:tolerance(midi.length,solo?2:skills.timing)
      }));
      if(solo)lane.forEach(asTrigger);
      else if(conduct||skills.lead===2){
        if(j===0&&b===0)asTrigger(lane[0]);else lane.forEach(n=>n.owner='auto');
      }else if(j===ch&&skills.lead!==1){
        // The opening phrase invites one touch per pair. Retain the real
        // repeated notes so the childhood tune is recognizable immediately.
        if(ch===0&&row<4){
          asTrigger(lane[0]);
        }else if(lv<5&&b===1&&lv>0){
          // Until independent play, this cue remains with the player.
          asTrigger(lane[0]);
          for(const n of lane.slice(1))n.owner='friend';
        }else weave(lane,lv,skills.depth);
      }
      else{
        lane.forEach(n=>n.owner='friend');
        if(j===b||j===4&&b===3)asTrigger(lane[0]);
      }
      lanes.push(lane);
    }
    // Only paired, scored downbeats may form a chord. No adjacency search.
    if(!solo&&!conduct){
      for(const [block,a,z,rank] of [[0,0,1,1],[2,2,3,2],[3,3,4,2]]){
        if(b!==block||skills.chord<rank)continue;
        const first=lanes[a]?.[0],second=lanes[z]?.[0];
        if(first?.owner==='hand'&&second?.owner==='hand'){
          first.group.push(...second.group);second.group=null;second.owner='chord';
        }
      }
    }
    if(conduct||skills.lead===2){
      const n=lanes[0][0];
      if(b===0)for(const line of lanes.slice(1))if(line[0]){
        n.group.push(line[0]);line[0].owner='chord';
      }
    }
    return lanes;
  }
  class Run{
    constructor(start,emit=()=>{}){
      this.emit=emit;this.applause=0;this.audience=0;this.friends=0;
      this.arrival=-10;this.score=0;
      this.skills={key:0,gain:0,depth:0,chord:0,timing:0,lead:0};
      this.enter(0,start);
    }
    enter(ch,start){
      this.chapter=ch;this.start=start;this.now=start-.9;this.menu=false;
      this.blocks=[];this.lastVisited=0;this.lv=0;this.offerAt=null;this.offer=false;this.readyAt=null;
      this.invited=false;this.done=false;this.lastRow=-1;this.pulse=-1;
      this.base=roundCost(ch);
      this.required=[19,14,16,18,0,0,0][ch]*this.base;
      this.goal=this.audience+this.required;this.queue=null;
      this.tail=ch===5||ch===6?24:Infinity;
      this.build(0);
    }
    get index(){return Math.max(0,Math.floor((this.now-this.start)/span))}
    get beat(){return (this.now-this.start)/beat}
    get world(){
      return this.chapter===4?tour[Math.floor(this.index/4)%5]:stations[this.chapter];
    }
    get farewell(){return this.chapter===5?Math.max(0,Math.min(4,Math.floor((this.index-15)/2))):0}
    get unit(){return 4+this.skills.gain*2}
    get count(){return this.chapter===6?1:Math.min(5,this.chapter+1)}
    get complete(){
      return this.chapter<5&&this.left('hero').length===0&&(this.chapter===4||this.lv===5);
    }
    get progress(){
      const list=this.items('hero').concat(this.items('friend'));
      return [list.filter(x=>x.done).length,list.length];
    }
    items(who){
      if(this.chapter>4)return [];
      if(who==='friend'){
        if(this.chapter===4)return [];
        return friendMenu.filter(([level])=>this.chapter===0||level%2===1).map(([level,cost,title,detail])=>({
          id:'friend'+level,title,detail,level,price:cost*this.base*(this.chapter===0?1:2),
          done:this.lv>=level,locked:!this.lv||this.lv<(this.chapter===0?level-1:level-2)
        }));
      }
      return heroMenu[this.chapter].map(([id,level,cost,title,detail])=>({
        id:id+level,type:id,title,detail,level,price:cost*this.base,
        done:this.skills[id]>=level,locked:this.skills[id]<level-1
      }));
    }
    left(who){return this.items(who).filter(it=>!it.done&&!it.locked)}
    parts(row){return arrangement(this.chapter,row,this.skills,this.lv)}
    build(from){
      const stop=Math.min(this.tail,this.index+7);
      for(let i=from;i<stop;i++){
        const time=this.start+i*span,lanes=this.parts(i);
        const notes=lanes.flat().sort((a,b)=>a.offset-b.offset);
        for(const n of notes){
          n.time=time+n.offset;n.passive=this.base*(n.owner==='friend'?3:1);
          n.extra=(n.group?.length||0)*this.base*this.unit;
        }
        this.blocks[i]={i,time,lanes,notes};
      }
    }
    change(){
      // Leave the nearest two beats unchanged, including notes already in flight.
      const first=Math.max(0,Math.ceil((this.now+span-this.start)/span));
      this.build(first);
      if(this.complete&&this.readyAt===null){
        this.readyAt=Math.max(bars(this.chapter)*4,Math.ceil(first/4)*4+4);
      }
    }
    buy(who,id){
      const item=this.left(who).find(a=>a.id===id);
      if(!item||item.price>this.applause||this.done)return false;
      this.applause-=item.price;
      if(who==='friend')this.lv=item.level;
      else this.skills[item.type]=item.level;
      this.change();this.emit('upgrade',item,this.now);return true;
    }
    recruit(){
      if(!this.offer||this.lv||this.chapter>=4)return false;
      this.offer=false;this.friends++;this.lv=1;this.arrival=this.now;
      this.change();this.emit('recruit',this.friends,this.now);return true;
    }
    earn(value){this.applause+=value;this.score+=value}
    listen(on){this.menu=on}
    next(){
      if(!this.invited||this.queue!==null)return false;
      this.invited=false;this.menu=false;
      this.queue=Math.ceil((this.now-this.start+.16)/span)*span+this.start;
      return true;
    }
    tap(lane,now){
      this.update(now);
      if(this.menu||this.done||this.queue!==null)return false;
      const targets=this.blocks.slice(Math.max(0,this.index-1),this.index+2)
        .flatMap(row=>row.lanes[lane]||[]).filter(n=>n.owner==='hand')
        .sort((a,b)=>Math.abs(a.time-now)-Math.abs(b.time-now));
      const n=targets[0];
      if(!n||n.hit||n.skipped||Math.abs(now-n.time)>n.tolerance)return false;
      n.hit=true;
      for(const m of n.group)m.covered=true;
      this.earn(n.extra);
      if(this.chapter<6)this.audience+=this.base;
      this.emit('hit',n,now);return true;
    }
    update(now){
      if(this.done)return;
      if(this.queue!==null&&now>=this.queue){
        const t=this.queue;this.enter(this.chapter+1,t+1.18);this.emit('chapter',this.chapter,t);
      }
      this.now=now;
      if(this.queue===null&&this.chapter===5&&this.beat>=48){
        const t=this.start+48*beat;this.enter(6,t+2.9);this.emit('chapter',6,t);
      }
      if(this.chapter===6&&this.beat>=52){
        this.done=true;this.emit('done',null,now);return;
      }
      const idx=this.index;
      if(idx!==this.lastRow){
        this.build(this.blocks.length);
        this.lastRow=idx;
        if(idx>=this.readyAt&&this.readyAt!==null&&!this.invited&&this.queue===null){
          this.invited=true;this.emit('invite',null,now);
        }
      }
      const until=Math.min(Math.floor((now-this.start+.036)/beat),this.tail*2-1);
      for(let b=this.pulse+1;b<=until;b++){
        const t=this.start+b*beat;
        if(this.queue!==null&&t>=this.queue)break;
        if(t>=now-.1)this.emit('pulse',b,t);
        this.pulse=b;
      }
      const from=this.lastVisited??0;
      for(let i=Math.min(from,idx);i<=idx+1&&i<this.blocks.length;i++){
        const row=this.blocks[i];
        if(!row)continue;
        for(const n of row.notes){
          if(n.time>now+.036||this.queue!==null&&n.time>=this.queue)break;
          if(!n.sounded){
            n.sounded=true;
            if(n.time>=now-.11)this.emit('play',n,n.time);
          }
          if(!n.paid&&now>=n.time){
            n.paid=true;
            if(this.menu)n.skipped=true;
            this.earn(n.passive);
            if(n.lane===0&&n.index===0&&this.chapter<6)this.audience+=this.base;
            this.emit('paid',n,n.time);
          }
        }
      }
      this.lastVisited=idx;
      if(this.chapter<4&&this.lv===0&&this.audience>=this.goal&&!this.offer){
        this.offer=true;this.offerAt=now;this.emit('offer',null,now);
      }
    }
  }
  return {Run,preview,arrangement,span,beat,look,stations,tour,people,instruments,labels,letters};
})();
