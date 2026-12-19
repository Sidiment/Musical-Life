// One row of the score is one eight-beat line. A cell contains its chord
// and two melody pitches. Lower-case pitches are an octave higher, # is G♯.
// Both keys pass the *same tune* to one another, including on an offbeat.
globalThis.CampusMusic=(()=>{
  'use strict';
  const scores=[
    // 放学以后 · C major. A rising third opens out into a fifth.
    `CEG Ccc GBG eEE
     FFA aAc dAF GDD
     CEG Ccc GBd aAA
     dFA GdB CcG Ccc
     CEG eGB FAc Ccc
     dAd dfd GdB GGG
     aAc eBe Fcf Cee
     dAF FAc GdB GGG
     FAc Fff Cec aAA
     dAd dfd GBd GGG
     FAc Fff eeB aAc
     dAd GdB CcG Ccc
     aEA acA eGB eEE
     dFA ddd aec aAA
     FAc aee Gdd eBB
     dAd dfd GdB GGG
     CEG Ccc GdB aAA
     FAc Cec dAF GGG
     CEG Cce Ffc GdB
     Cce CcG CGE CCC`,
    // 下课铃 · D major. Two three-note chimes and a two-note answer.
    `Cec CGe GdB Ccc
     FAA FAc dAd GGG
     Cec CGe GdB aAA
     dAF GdB CcG Ccc
     Ffc FAf Cec CGG
     dAd dfd GdB Gdd
     aee acA eBe eBB
     FAc dAF GBD GGG
     CGG Cce Ffc Fff
     eBe aec dAF GGG
     CGe Ceg Ffc dAA
     dAd GdB CcG Ccc
     Cec CGe GdB aAA
     Ffc FAf CGc Cee
     dAd dfd GdB Gdd
     CEC CEG CcG Ccc`,
    // 晚自习 · E minor. The descending bass pauses on a major V. A
    // relative-major middle eight brings the melody up into the light.
    `aec GdB FAc EBB
     dAF CGE E#B aAA
     aec GdB FAc EBB
     dAF E#B aAc aAA
     aEA ace eBG eEE
     FFA dAd CGc CEE
     dFA FAc eBe eGG
     dAF dDF E#B E##
     Cce GdB FAc CGG
     dFA Fcf Cec Gdd
     aEc GdB FAc dAA
     dFD dFA EBE E##
     aec GdB FAc EBB
     aEc Cec dAd dff
     Ffc eBG dAF E##
     aAc eBE aEA aAA`,
    // 运动会 · B♭ major. Short repeated calls, high replies and a
    // dominant of the dominant before the final fanfare.
    `CGG Cce Gdd GBG
     FAc Cee dAd GGG
     CGG Cce Gdd GBG
     FFA GdB CcG Ccc
     Fcc Fcf Cee Cec
     aAc ddf Gdd GGB
     Ccc eBG FAc aAA
     dAd dAF GBD GGG
     Cce Cgg GdB eee
     aAc aee Ffc dAA
     FAc Fcf Cec aAA
     DAd DdA GdB GGG
     Cce Cgg GdB Cee
     Ffc Fcf Cee Ccc
     dAd dfd GdB GGG
     Cce Cgc CcG Ccc`
  ];
  const keys=[0,2,-5,-2];
  const roots={C:48,D:50,d:50,e:52,E:52,F:41,G:43,a:45};
  const notes={C:60,D:62,E:64,F:65,G:67,'#':68,A:69,B:71,c:72,d:74,e:76,f:77,g:79};
  const books=scores.map((score,ed)=>score.trim().split(/\s+/).map(([name,a,b])=>{
    const chord=roots[name]+keys[ed],minor=name===name.toLowerCase();
    const triad=[chord,chord+(minor?3:4),chord+7];
    const inner=triad.map(m=>51+(m-51+24)%12).sort((a,b)=>a-b);
    return {chord,minor,a:notes[a]+keys[ed],b:notes[b]+keys[ed],inner};
  }));
  const lookup=(ed,bar,i)=>books[ed][(bar*4+i)%books[ed].length];
  // Inner voices fill only the written subdivisions. Their register,
  // articulation and dynamics keep the longer tune audible over rapid runs.
  const figures=[
    [[1,2,0,1,2],[2,1,2,0,1]],
    [[2,0,1,2,1],[1,0,2,1,0]],
    [[0,1,2,1,0],[2,1,0,1,2]],
    [[1,0,1,2,0],[0,2,1,0,2]]
  ];
  function pitches(ed,bar,cell,grid){
    const {chord,minor,a,b,inner}=lookup(ed,bar,cell);
    const middle=Math.ceil(grid/2);
    const line=Array.from({length:grid},(_,i)=>{
      if(!i)return a;
      if(i===middle)return b;
      const half=Number(i>middle);
      const figure=figures[ed][(bar+cell+half)%2];
      return inner[figure[i-half*middle-1]]+(ed===2?0:12);
    });
    return {pitches:line,chord,minor};
  }

  // The sports march uses a snare made from a short, banded noise burst.
  // A deterministic buffer keeps the same attack on every replay.
  function snare(ctx){
    const rate=ctx.sampleRate,buf=ctx.createBuffer(1,Math.ceil(rate*.126),rate);
    const data=buf.getChannelData(0);
    let seed=42,previous=0;
    for(let i=0;i<data.length;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const noise=seed/0x80000000-1,t=i/rate;
      data[i]=(.42*(noise-previous)+.34*Math.sin(2*Math.PI*192*t))*Math.exp(-36*t)*Math.min(1,t*1200);
      previous=noise;
    }
    return buf;
  }
  return class CampusMusic extends StellarMusic{
    // Fingering is chosen by the chart. Either lane can state the tune.
    static pitches(edition,phraseIndex,cellIndex,grid,_leadLane){
      return pitches(edition,phraseIndex,cellIndex,grid);
    }
    async resume(){
      await super.resume();
      this.snare??=snare(this.ctx);
    }
    drum(buffer,t,rate,level){
      if(!buffer)return;
      const ctx=this.ctx,source=ctx.createBufferSource(),amp=ctx.createGain();
      source.buffer=buffer;source.playbackRate.value=rate;amp.gain.value=level;
      source.connect(amp);amp.connect(this.input);
      source.onended=()=>{source.disconnect();amp.disconnect()};
      source.start(Math.max(ctx.currentTime,t));
    }
    backing(n,t,cell){
      const ed=n.edition,i=n.row%4,bar=n.bookBar%(books[ed].length/4);
      const beat=n.duration;
      const beatInLine=i*2+n.index,down=n.index===0;
      const {chord:r,inner:[low,mid,high]}=cell;
      const rest=n.mode==='rest'||n.mode==='outro';
      const chorus=bar>=8&&bar<12,ending=i===3&&bar%4===3;
      const player=(id,m,offset,length,level)=>this.tone(id,m,t+offset*beat,length*beat,level);
      // The newcomer also changes the weight of the bass between his relays.
      if(down){
        const held=rest||ed===2||ending;
        const length=held ? 1.88 : ed===3 ? .67 : 1.27;
        if(n.partner)player('cello',r,0,length,held ? .073 : .082);
        else player(ed===1?'guitar':'piano',r,0,length,.11);
      }
      if(rest||ending){
        if(down)player('violin',mid,0,1.83,.035);
        if(!down)player('harp',high,0,.71,.062);
        return;
      }
      if(ed===0){
        if(down)player('piano',mid,.5,.42,.064);
        else {
          player('piano',high,0,.8,.072);
          if(chorus)player('violin',low,0,.93,.049);
        }
      }else if(ed===1){
        // Three, three, two eighths. A short strum leaves space for the bell.
        const step=beatInLine%4;
        if(step===0||step===1||step===3){
          const offset=step===1 ? .5 : 0;
          player('guitar',mid,offset,.32,.106);
          player('guitar',high,offset+.025,.28,.092);
          if(bar%4===0){
            // Answer the school bell on the same three accents as the strum.
            player('bell',high+12,offset,step===3 ? .79 : .46,.087);
          }
        }
        if(chorus&&!down)player('harp',low,.5,.38,.071);
      }else if(ed===2){
        // The left hand rocks in two groups of three. Thin the figure out
        // under the lead so its triplet subdivisions do not mask a response.
        const arpeggio=down?[low,mid,high]:[high,mid,low];
        for(let j=0;j<3;j++){
          if(j===0&&down)continue;
          player('harp',arpeggio[j],j/3,j===2 ? .33 : .46,j===0 ? .058 : .041);
        }
        if(down)player('violin',chorus?high:mid,0,1.91,chorus ? .066 : .046);
      }else{
        const peak=n.mode==='peak';
        if(down){
          this.drum(this.knock,t,.53,peak ? .39 : .30);
          player('ivory',r+12,.5,.39,.083);
        }else{
          this.drum(this.snare,t,1,peak ? .18 : .14);
          player('ivory',r+7,0,.44,.088);
          player('guitar',low,0,.49,.094);
          player('guitar',high,0,.51,.085);
          if(i%2)this.drum(this.snare,t+.5*beat,1.16,peak ? .093 : .057);
        }
      }
    }
    note(n,t){
      const {edition:ed,row,grid,index,midi}=n;
      const cell=lookup(ed,n.bookBar,row%4);
      this.root=n.chord;this.minor=n.minor;this.activeChapter=1;
      if(n.backing){this.backing(n,t,cell);return}
      const beat=n.duration*grid/2;
      const anchor=index===0||index===Math.ceil(grid/2);
      const soft=n.mode==='rest'||n.mode==='outro';
      const repeat=cell.a===cell.b&&ed!==3;
      const tied=repeat&&index===0;
      const length=grid===1||tied?1.87:Math.min(.98,(grid-index)*2/grid);
      const volume=(soft ? .83 : 1)*(midi>=78 ? .85 : 1)*(n.hit ? 1.045 : 1);
      if(n.owner==='partner'){
        // Keep the pitch class and put the reply in the cello's own register.
        this.tone('cello',midi-12,t,anchor?length*beat*.94:n.duration*.99,
          (anchor ? .152 : .112)*volume);
        if(anchor)this.tone('piano',midi,t,length*beat*.8,.09*volume);
      }else if(anchor){
        const violin=n.lane===1;
        const id=violin?'violin':ed===3?'ivory':'piano';
        const level=violin ? .12 : .209;
        const touch=grid===1||tied ? .99 : [.92,.64,.99,.7][ed];
        const emphasis=repeat&&index ? .35 : index ? .87 : 1;
        this.tone(id,midi,t,length*beat*touch,level*volume*emphasis);
        if(ed===1&&(!index||row%4===1||!repeat&&row%4===3)){
          this.tone('bell',midi,t,length*beat*.93,.096*volume);
        }else if(ed===3&&(n.mode==='peak'||n.bookBar%16>=8)){
          this.tone('ivory',midi-12,t,length*beat*.63,.076*volume);
        }
      }else{
        // Light, short answers preserve a clear distinction from the melody.
        const id=['piano','harp','harp','guitar'][ed];
        const level=[.081,.075,.068,.094][ed]*(grid>6 ? .8 : 1);
        this.tone(id,midi,t,n.duration*(ed===2 ? .97 : .8),level*volume);
      }
    }
    accent(n,t){
      // A late tap on a rapid run must not repeat an old pitch over the next chord.
      const left=n.time+n.duration-t;
      if(left<.052){this.drum(this.knock,t,1.64,.055);return}
      const bell=n.midi+(n.midi<66?12:0);
      this.tone('bell',bell,t,Math.min(.115,left),n.edition===2 ? .034 : .049);
    }
  };
})();
