// Each cell below lasts one beat. Digits are players in stage order. Within
// a cell the slots are equal, '-' rests, '+' a chord, '~' a held tone.
// '>' is a guitar roll. A swipe can lead its remaining two plucks.
globalThis.BandChart=(()=>{
  'use strict';
  const score={
    room:[
      '0 0 0 0 0 0 0 -',
      '0 0 00 0 0 0 0 -',
      '0 00 0 0 000 0 01 0',
      '0 - 0 - 1 - 0 -',
      '0 0 01 0 0 1 0 -',
      '0 1-0 0 -1 0 00 0 -',
      '00 0 101 0 01 01 000 0',
      '0 - 1 - 0 - 0 -'
    ],
    school:[
      '0 1 0 - 0+1 - 2 0',
      '0 12 0 1 0+1 - 2 0',
      '01 2 010 2 01 20 1 0+1',
      '0 - 2 - 1 - 0+1 -',
      '0+1 -1 02 1 0 2-1 0 -',
      '2 -1 02 -0 1 20 1 0',
      '01 21 010 2 0+1 12 020 1',
      '0+1 - 2 - 1 0 - -'
    ],
    club:[
      '~2 - 0 1 0 2 1 0',
      '0 12 ~2 - 02 1-2 0 1',
      '01 2-0 102 1 0+2 12 021 0+1',
      '~2 - 0 - 1 0 - -',
      '0 21 0--1 -2 ~2 - 0+1 0',
      '1 02 1-0 2 0 12 ~2 -',
      '021 1 20 12 0+1 21 012 0+2',
      '2 1 ~2 - 0 - 0 -'
    ],
    community:[
      '0 2 > - 1 0 2 0',
      '2 01 3-0 1 ~3 - 02 1',
      '01 21 032 1 0+3 21 > 0+3',
      '0 - 1 - 2 3 0 -',
      '2 13 > -0 1 20 0+3 -',
      '3 20 1-2 0 3 01 ~2 -',
      '021 31 02 > 1 2-0 132 0+3',
      '0+3 - 2 - 1 0 - -'
    ],
    stage:[
      '0 12 > -0 1 20 0+3 1',
      '2 03 1-2 03 ~3 - 12 0',
      '021 3 01 2-0 1+3 02 031 0+2',
      '0 - 1 2 ~3 - 0 -',
      '0+3 -1 20 > 2 1-0 13 0',
      '3 01 2--0 -1 0+3 21 > -',
      '01 230 12 0+3 210 31 > 0+2',
      '0+3 - 2 1 0 - 0 -'
    ],
    world:[
      '0+4 21 0 > 1 04 2-1 3',
      '4 01 32 1-0 ~4 - 13 0',
      '021 43 10 > 0+4 31 204 1+3',
      '0 2 ~4 - 1 3 0 -',
      '4 13 02 1+4 03 21 > 00',
      '0+4 -1 32 0--3 -1 24 ~3 -',
      '04 123 2+4 10 > 41 203 0+4',
      '4 - 1 2 0+3 - 0 -'
    ]
  };
  // The second pass answers the first rather than repeating its fingering.
  // Preserve the fourth and eighth phrase as breathing room in both passes.
  const reply={
    room:[
      '0 00 0 0 1 0 0 -',
      '0 1-0 0 1 0 0-0 0 -',
      '0 10 000 1 0 01 000 -',
      '0 1 - 0 - - 0 -',
      '0 1 0 -1 0 1-0 0 -',
      '0 01 0--1 -0 0 1 00 -',
      '10 01 000 01 10 0 100 -',
      '0 - 0 1 0 - 0 -'
    ],
    school:[
      '1 0 2 -1 0+1 - 0 2',
      '0+1 20 1 - 02 1 2 0',
      '01 02 1+0 21 0-1 2 010 1',
      '2 0 - 1 - - 0+1 -',
      '0 2--0 -1 2 0+1 2 0 -',
      '01 02 1-0 2 1 0 -1 0',
      '01 210 1 0+1 12 10 020 1',
      '2 - 0+1 - 0 1 0 -'
    ],
    club:[
      '2 -1 0 2 ~2 - 0 1',
      '0+1 2-1 0 12 0--1 -2 1 0',
      '01 2 021 1+0 21 10 2-1 0',
      '0 - ~2 - 1 - 0 -',
      '1 20 ~2 - 0+1 21 0 -',
      '2-0 1 02 -1 0 2 ~2 -',
      '21 0+1 2-1 02 120 1 02 0+1',
      '~2 - 1 0 - - 0 -'
    ],
    community:[
      '1 20 3 -0 > - 1 2',
      '0 3-1 02 1 2 01 ~3 -',
      '02 13 > 0+3 2-1 0 123 0',
      '1 - 0 2 ~3 - 0 -',
      '3-0 2 1 3 > 0 -1 0',
      '2 13 0+3 1 21 0 3-0 -',
      '01 231 0+3 2 13 > 012 0',
      '3 - 0+2 - 1 0 - -'
    ],
    stage:[
      '2 13 0-1 2 > 0 -1 0',
      '~3 - 01 2-0 1 3 02 1',
      '01 203 1+3 21 0-3 1 > 0+2',
      '1 - 0+3 - ~2 - 0 -',
      '0 3--2 -1 0+3 2 10 3 0',
      '3 12 0+2 -1 > 3 10 -',
      '13 021 2 0+3 21 30 012 0+2',
      '1 0+3 - 2 - 0 - -'
    ],
    world:[
      '2 4 01 3-2 1+4 30 > 0',
      '~4 - 00 31 2 1-3 4 0',
      '03 214 1+4 2 > 01 423 0',
      '0+4 - 1 3 2 - 0 -',
      '3 -1 > 2 04 31 0+4 1',
      '1 4 0-3 2 0 14 ~3 -',
      '1+4 03 210 4 > 20 143 0+3',
      '0 - 1 3 ~4 - 2 -'
    ]
  };
  // Each part keeps its own pulse. Subdivisions here are written notes,
  // independent of which musician the player has levelled up.
  const parts=[
    [],
    ['0 0 0 0 0 0 0 0','00 0 0 0 00 0 0 0','00 0 00 0 00 0 00 0','00 0 00 0 00 00 0 000'],
    ['0 -0 0 -0 0 - 0 -','0 -0 0 -0 0 0 0 -0','0 -0 0 -0 00 -0 0 0','0 -0 0 -0 0 0-0 00 -0'],
    ['0 -0 - 0 0 -0 - 0','0 -0 0 -0 0 -0 0 -0','00 -0 0 -0 00 -0 0 -0','0 000 -0 0 00 000 -0 0'],
    ['- - 0 - - 0 0 -','0 - 0 - -0 0 0 -','0 -0 0 0 0 -0 0 -','0 0-0 0 0 0 -0 00 -']
  ];
  const ode=[[0,1,2,3,4,5,6,7],[0,1,2,3,4,5.5,6]];
  const melody=[ode[0],ode[1],ode[0],ode[1],[0,1,2,3,4,5,5.5,6,7],[0,1,1.5,2,3,4,5,6],ode[0],ode[1]];
  const time=at=>Math.round(at*12);
  function make({song='room',variation=0,index=0,beat=.65,levels=[0,-1,-1,-1,-1],absence=false,solo=false}={}){
    const cosmic=song==='cosmos',venue=cosmic?'world':song,room=venue==='room';
    const v=cosmic?3:Math.min(3,Math.max(0,variation)),k=index%8;
    const active=i=>i===0||levels[i]>0&&!(absence&&i===2);
    const roster=[0,1,2,3,4].filter(i=>i===0||levels[i]>0||absence&&i===2);
    const lanes=roster.filter(active);
    const breath=k===3||k===7,peak=k===2||k===6;
    const shifts=cosmic?variation:0;
    const notes=[],written=new Map(),protectedKeys=new Set(),plucks=new Set(),chords=new Set();
    const held=[];
    function write(lane,tick,owner='partner',kind='tap',length=0,to=lane){
      if(!active(lane)||tick>=96)return;
      const key=lane*96+tick;
      if(written.has(key))return written.get(key);
      if(held.some(h=>lane===h.lane&&tick>h.from&&tick<h.until))return;
      const n={lane,at:tick/12,kind,length,owner,to,helper:owner==='partner'?lane:0};
      if(kind==='hold')held.push({lane,from:tick,until:tick+length*12});
      written.set(key,n);notes.push(n);return n;
    }
    const intro=room&&v===0&&lanes.length===1;
    const cycle=Math.floor(index/8);
    let row=(cycle%2?reply:score)[venue][k].split(' ');
    if(intro){
      if(index<3)row=['0 - - - - - - -','0 - - - 0 - - -','0 - 0 - 0 - 0 -'][index].split(' ');
      else row=['0 0 0 0 0 0 0 -','0 0 00 0 0 0 0 -','0 0 00 0 0 0 00 -','0 - 0 - 0 - 0 -',
        '0 0 0 - 0 0 0 -','0 0 00 0 0 0 0 -','0 0 00 0 00 0 0 -','0 - 0 - 0 - 0 -'][k].split(' ');
    }
    // The refrain returns with an answer or a pickup. Breath phrases keep
    // the same space even in the loudest arrangement.
    const adds=breath||intro?0:v+(peak?0:cycle%2);
    let left=adds;
    for(const offset of [1,5,2,4,6,0]){
      const b=(offset+cycle*2)%7;
      if(!left)break;
      if(!/^\d$/.test(row[b])||row[b-1]?.includes('--'))continue;
      const lane=roster[(b+index+v)%roster.length];
      row[b]+=lane;left--;
    }
    function play(lane,t,kind='tap',length=0,to=lane){
      if(absence&&lane===2)return;
      if(!active(lane))lane=0;
      const n=write(lane,t,'hand',kind,length,active(to)?to:lane);
      if(n&&!protectedKeys.has(lane))protectedKeys.add(lane);
      return n;
    }
    for(const [b,cell] of row.entries()){
      const t=b*12;
      if(cell[0]==='~'){play(+cell[1],t,'hold',1.4);continue}
      if(cell==='>'){
        if(!active(3)){play(0,t);continue}
        const to=active(2)?2:active(4)?4:1;
        const slide=levels[3]>=(k===0||k===4?1:venue==='world'?(k===2?3:4):2);
        const first=play(3,t,slide?'swipe':'tap',slide?.5:0,slide?to:3);
        plucks.add(first);
        for(const dt of [4,8]){
          if(slide){const n=write(3,t+dt,'link');n.anchor=first.at}
          else plucks.add(play(3,t+dt));
        }
        continue;
      }
      if(cell.includes('+')){
        chords.add(t);
        for(const digit of cell.split('+'))play(+digit,t);
        continue;
      }
      for(let j=0;j<cell.length;j++)if(cell[j]!=='-')play(+cell[j],t+j*12/cell.length);
    }
    // Pick up a missing instrument on a free downbeat, never by adding
    // another target to a double stop or underneath a held gesture.
    for(const lane of lanes){
      if(protectedKeys.has(lane))continue;
      for(const b of [4,2,6,1,5,3,7,0]){
        if(notes.some(n=>n.at<b+1&&n.at+n.length>b-.5))continue;
        play(lane,b*12);break;
      }
    }
    // Reduce a written figure in place. The downbeat of each instrument
    // stays playable. The alternate notes remain at their original times.
    const previous=new Map(),root=new Map();
    const sorted=notes.slice().sort((a,b)=>a.at-b.at);
    for(const n of sorted){
      const t=time(n.at),sub=t%12,prev=previous.get(n.lane);
      previous.set(n.lane,n);
      if(n.owner!=='hand')continue;
      const paired=chords.has(t);
      if(prev&&n.kind==='tap'&&!plucks.has(n)){
        const quick=n.at-prev.at<=.67,rank=1+(index+Math.floor(n.at)+n.lane)%4;
        // Keep most of each run's rhythm, handing off only its inside notes.
        const pickup=sub===4||sub===6&&(!peak||t%24===6);
        if(!paired&&quick&&levels[0]>=rank){
          n.owner='link';n.anchor=root.get(n.lane);
        }else if(pickup&&n.lane>0&&n.lane<3&&levels[n.lane]>=rank){
          n.owner='partner';n.helper=n.lane;
        }else if(n.lane===2&&paired&&levels[2]>=4){
          n.owner='partner';n.helper=2;
        }else if(n.lane===4&&(sub||paired)&&levels[4]>=rank){
          n.owner='partner';n.helper=4;
        }else if(shifts>0&&(sub||shifts>1&&t%24===12)){
          n.owner='partner';n.helper=n.lane;
        }
      }
      if(n.owner==='hand')root.set(n.lane,n.at);
    }
    // Fill the orchestra behind the playable figures.
    const theme=room?[0,1,2,3,4,5,6]:venue==='world'?melody[k]:ode[0];
    for(const pos of theme)write(0,time(pos));
    const density=breath?0:Math.min(3,v+Number(peak));
    for(const lane of lanes.slice(1)){
      const beats=parts[lane][density].split(' ');
      for(const [b,cell] of beats.entries())for(let j=0;j<cell.length;j++){
        if(cell[j]!=='-')write(lane,b*12+j*12/cell.length);
      }
    }
    notes.sort((a,b)=>a.at-b.at||a.lane-b.lane);
    let lastPiano;
    for(const n of notes){
      if(solo||shifts>=3){
        n.owner='partner';n.helper=n.lane;delete n.anchor;
      }else if(n.lane===0&&n.owner==='hand')lastPiano=n.at;
      else if(n.lane===0&&n.owner==='partner'&&!n.helper){
        if(lastPiano!==undefined){n.owner='link';n.anchor=lastPiano}
        else n.helper=lanes[1]||0;
      }
    }
    return notes;
  }
  // Familiar eight-beat difficulty, always in beat coordinates. No second
  // tempo multiplier. One simultaneous pair is a single onset plus 1.5.
  function difficulty(notes,beat){
    const groups=new Map(),last=[-Infinity,-Infinity];
    const width=1+Math.max(0,...notes.map(n=>n.lane));
    for(const n of notes){
      const t=time(n.at);
      if(!groups.has(t))groups.set(t,[]);
      groups.get(t).push(n);
    }
    let result=0,division=0;
    for(const [t,group] of [...groups].sort((a,b)=>a[0]-b[0])){
      result+=group.length+Math.floor(group.length/2)*.5;
      const next=t%12===0?0:t%4===0?3:2;
      if(next&&division&&next!==division)result++;
      if(next)division=next;
      if(t%12&&!groups.has(t-t%12))result+=.5;
      const used=new Set();
      for(const n of group){
        if(n.kind==='hold')result++;
        const thumb=width===1||n.lane<width/2?0:1;
        used.add(thumb);
      }
      for(const thumb of used){
        if((t-last[thumb])*beat<3-1e-8)result+=.5;
        last[thumb]=t;
      }
    }
    return result;
  }
  function measure(notes,beat=.65){
    const manual=notes.filter(n=>n.owner===undefined||n.owner==='hand');
    return {raw:difficulty(notes,beat),hand:difficulty(manual,beat)};
  }
  return {make,measure};
})();
