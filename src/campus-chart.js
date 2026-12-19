// Four two-beat figures per line. A score describes the sounding part once.
// The playable part can only select onsets in that part, never move or re-pitch them.
globalThis.CampusChart=(()=>{
  'use strict';
  // The budget is in difficulty points, not taps. A late entrance is more
  // exposed than a regular pair. Removing an attack can make a figure harder.
  const blocks={
    '-':{kind:'空拍',       pattern:'○',       difficulty:0,  down:[]},
    '1':{kind:'单音',       pattern:'●',       difficulty:1,  down:['-']},
    '2':{kind:'双音',       pattern:'●●',      difficulty:2,  down:['1','-']},
    '&':{kind:'反拍',       pattern:'○●',      difficulty:4,  down:['-']},
    '4':{kind:'四连音',     pattern:'●●●●',    difficulty:4,  down:['2','1','-']},
    'a':{kind:'后半加花',   pattern:'●○●●',    difficulty:6,  down:['2','.','1','-']},
    'b':{kind:'前半加花',   pattern:'●●○●',    difficulty:6,  down:['.','1','-']},
    '.':{kind:'附点',       pattern:'●○○●',    difficulty:5,  down:['1','-']},
    '3':{kind:'三连音',     pattern:'●●●',     difficulty:5,  down:['1','-']},
    't':{kind:'三连留空',   pattern:'●○●',     difficulty:7,  down:['1','-']},
    '6':{kind:'六连音',     pattern:'●●●●●●',  difficulty:10, down:['3','2','1','-']},
    // The faster scores subdivide the same two beats. Their reduced versions
    // are already in the basic vocabulary, on exactly the same time grid.
    '8':{kind:'八连音', pattern:'●●●●●●●●',     difficulty:15, down:['4','2','1','-']},
    's':{kind:'切分尾奏',pattern:'●○●●●○○●',     difficulty:11, down:['2','1','-']},
    'r':{kind:'三组短音',pattern:'●●○○●●○○●●○○', difficulty:16, down:['3','1','-']},
    'x':{kind:'十二连音',pattern:'●●●●●●●●●●●●', difficulty:24, down:['6','3','2','1','-']},
    '~':{kind:'延音',       pattern:'●',       difficulty:3,  down:['-']}
  };
  const sum=(xs,fn)=>xs.reduce((s,x)=>s+fn(x),0);
  const cost=id=>blocks[id].difficulty;
  const onsets=(id,grid)=>[...blocks[id].pattern].flatMap((dot,i,arr)=>dot==='●'?[i*grid/arr.length]:[]);

  // Columns are full score, approximate hand budget and phrase function.
  // The opening has 20 phrases. Each new book has 16. End sustains sit on
  // repeated pitches, in the same cycle as the campus scores in StellarMusic.
  const scores=[
    [ // 放学以后 · two ascending calls, answered by the lower register
      ['2222',8,'主歌'],['242~',9,'应答'],['2322',11,'主歌'],['222~',6,'间奏'],
      ['2422',10,'主歌'],['2&2~',11,'应答'],['a222',12,'主歌'],['22-~',6,'间奏'],
      ['2422',10,'副歌'],['2232',11,'应答'],['2a22',12,'副歌'],['22-~',7,'间奏'],
      ['2222',8,'主歌'],['242~',9,'应答'],['2322',11,'主歌'],['2-2~',7,'间奏'],
      ['2&42',12,'副歌'],['a222',12,'应答'],['2422',10,'副歌'],['212~',6,'尾奏']
    ],
    [ // 下课铃 · short bell answers against the 3+3+2 accents
      ['4826',31,'铃响'],['bs4~',24,'应答'],['6846',39,'追逐'],['2&4~',13,'间奏'],
      ['4s86',40,'铃响'],['6a4~',23,'应答'],['8664',39,'追逐'],['2.2~',12,'间奏'],
      ['68s4',40,'副歌'],['4b64',24,'应答'],['8468',44,'追逐'],['32-~',10,'间奏'],
      ['4826',31,'铃响'],['s6a4',31,'应答'],['68s6',46,'追逐'],['2-2~',7,'尾奏']
    ],
    [ // 晚自习 · triplet pairs, long bow strokes and short runs
      ['6868',50,'夜曲'],['r63~',34,'应答'],['6x6r',60,'急奏'],['2at~',18,'间奏'],
      ['r86r',57,'夜曲'],['t8r4',42,'应答'],['86x6',59,'急奏'],['3.4~',17,'间奏'],
      ['x636',49,'副歌'],['r8b6',47,'应答'],['668x',59,'急奏'],['32&~',14,'间奏'],
      ['68r8',56,'夜曲'],['r46t',37,'应答'],['8rx6',65,'急奏'],['23-~',10,'尾奏']
    ],
    [ // 运动会 · duple calls alternate with sixes, then pass between both hands
      ['8x8x',78,'列队'],['6s86',46,'应答'],['x8xr',79,'冲刺'],['46s~',28,'间奏'],
      ['x88x',78,'列队'],['8r86',56,'应答'],['8x68',64,'看台'],['64a~',23,'间奏'],
      ['xx68',73,'副歌'],['8rs8',57,'应答'],['8xx8',78,'冲刺'],['4r2~',25,'间奏'],
      ['x8x8',78,'列队'],['8r8r',62,'应答'],['6xx8',73,'看台'],['4a2~',15,'尾奏']
    ]
  ];
  const peaks=['4242','8686','8x8x','x8xx'].map(shape=>arrange(shape,undefined,'高潮'));
  const finish=arrange('xr8x',undefined,'冲线');
  const maxDifficulty=Math.max(...peaks.map(p=>p.rawDifficulty));

  // Search only hand-authored reductions. Among candidates in budget, prefer
  // keeping every call audible to the player over dropping a whole dense figure.
  function arrange(source,target=sum([...source],cost),section='主歌'){
    const ids=[...source];
    let best,loss=Infinity;
    function choose(i,hand,points,shape){
      if(i===ids.length){
        const score=Math.abs(target-points)*1000+shape;
        if(score<loss){best=hand;loss=score}
        return;
      }
      const id=ids[i];
      for(const code of [id,...blocks[id].down]){
        const reduction=cost(id)-cost(code);
        choose(i+1,hand+code,points+cost(code),shape+reduction*reduction+(code==='-'&&code!==id?14:0));
      }
    }
    choose(0,'',0,0);
    const cells=ids.map((id,i)=>{
      const code=best[i],grid=id==='~'?1:Math.max(2,blocks[id].pattern.length);
      // Offbeats and anticipations leave the melody's beat notes with the band.
      // Grids of size 3 use the first and last note as melody anchors.
      const anchors=grid===1?[0]:[0,grid===3?2:grid/2];
      const indices=[...new Set([...anchors,...onsets(id,grid)])].sort((a,b)=>a-b);
      return {id,code,grid,indices,hand:onsets(code,grid),hold:id==='~'};
    });
    return {cells,section,target,rawDifficulty:sum([...best],cost),fullDifficulty:sum(ids,cost)};
  }
  const lines=scores.map(book=>book.map(row=>arrange(...row)));


  function phrase(edition,bar,lv=0,power=false,mode='normal',offset=bar,selection){
    const book=lines[edition];
    const line=mode==='peak'?(edition===3&&offset%2?finish:peaks[edition]):book[bar%book.length];
    const cells=line.cells.map(c=>({...c,indices:c.indices.slice(),hand:c.hand.slice(),helper:[],double:[],
      kind:blocks[c.code].kind,difficulty:cost(c.code)}));
    // The optional playtest part changes only which written onsets are playable.
    if(selection)for(const [i,cell] of cells.entries()){
      const code=selection[i],hand=onsets(code,cell.grid);
      if(!hand.every(index=>cell.indices.includes(index)))throw Error('Unwritten note in '+selection);
      Object.assign(cell,{code,hand,kind:blocks[code].kind,difficulty:cost(code)});
    }
    const rawDifficulty=selection?sum(cells,c=>c.difficulty):line.rawDifficulty;
    function assign(cell,role,to){
      const hand=onsets(to,cell.grid);
      cell[role]=cell.hand.filter(index=>!hand.includes(index));
      cell.hand=hand;cell.code=to;cell.kind=blocks[to].kind;cell.difficulty=cost(to);
    }
    // Reserve the densest responses for 阿澈. Stable tie-breaking favours
    // positions 2 and 4. Personal doubling always works on a separate figure.
    const reserved=[1,3,2,0].map(i=>cells[i]).filter(c=>c.hand.length>=3)
      .sort((a,b)=>b.hand.length-a.hand.length).slice(0,3);
    if(mode==='rest'){
      for(const c of cells)Object.assign(c,{hand:[],kind:blocks['-'].kind,code:'-',difficulty:0});
    }else{
      for(const c of reserved.slice(0,lv))assign(c,'helper',blocks[c.code].down[0]);
      if(power){
        const c=[0,2,1,3].map(i=>cells[i]).find(c=>!reserved.includes(c)&&c.hand.length>=2);
        if(c)assign(c,'double',blocks[c.code].down[0]);
      }
    }
    return {...line,rawDifficulty,cells,section:mode==='rest'?'合奏':line.section,
      written:sum(cells,c=>c.indices.length),assists:sum(cells,c=>c.helper.length),links:sum(cells,c=>c.double.length),
      taps:sum(cells,c=>c.hand.length),difficulty:sum(cells,c=>c.difficulty)};
  }
  function sectionMode(edition,offset){
    if(edition!==3)return 'normal';
    const segment=offset%8;
    return segment===4||segment===5?'peak':segment===6?'rest':'normal';
  }
  // Written motifs, not random lane changes. One bit per subdivision.
  // Reprises keep the same fingering for all surviving hand notes.
  const turns=[
    ['0','0','0','0'],
    ['00001111','00011001','0011','000111'],
    ['00110011','0110','000111','001100110011'],
    ['00110110','010110100101','00110011','010101100110']
  ];
  function laneAt(edition,index,b,grid,i){
    const lead=(b+Math.floor(index/2))%2;
    if(!edition||grid<=2)return lead;
    // On the march, each key carries half the call, before and after the
    // rapid replies are handed off. Repeating one key drops half the phrase.
    if(edition===3&&(grid===8||grid===12)){
      const figures=grid===12?['001100110011','011010010110','010110011010','011001100110']:
        ['00110011','01101001','01011010','01100110'];
      return lead ^ Number(figures[(b+index)%4][i]);
    }
    const mask=turns[edition][(b+index)%4];
    return lead ^ Number(mask[Math.floor(i*mask.length/grid)]);
  }
  return {blocks,phrase,arrange,sectionMode,laneAt,maxDifficulty,lengths:lines.map(b=>b.length)};
})();
