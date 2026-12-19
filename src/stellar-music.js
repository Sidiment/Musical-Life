// Two beats per cell. First letter is the chord (lowercase means minor),
// next two are the lead notes. C is middle C and c starts the next octave.
// Music and gestures share the same grid. Changing who plays never changes
// the harmony, number of sounding notes or time of the next attack.
globalThis.StellarMusic=(()=>{
  'use strict';
  const cradle=`
    CCC CGG FAA CGG    FFF CEE GDD CCC
    CGG FFF CEE GDD    CGG FFF CEE GDD
    CCC CGG FAA CGG    FFF CEE GDD CCC`;
  const charts=[
    // Attic. First quotation, then a question and answer in the same key.
    cradle+`
    CCE CGE FAC CEE    dDF dAA GBD GGG
    aEA ace Gdd CcG    FAc dAF GBD CCC
    CEG CcG FAA aEE    dFA Fcc GdB CGG
    aAc eBG FAc dAA    CGE GDB CGE CCC
    CCC CGG FAA CGG    dFF aEE GDD CCC
    CEG eGB aAc eBB    FAc CcG dAF GGG
    CcG FAc aEc GdB    FAc dAF GDD CCC`,
    // Campus. Two ascending calls, answered in the lower register.
    `CEG Ccc GBG eEE    FAA FAc CcG GDD
     dDF dAA Fcc GBB    CGE dFD GDG CCC
     CEG Ccc GdB aAA    dFA Fcc GdB CGG
     aAc eBG FAc dAA    CGE FFA GDB Ccc
     FAc Cee aec CGG    dAF dDF GGB Gdd
     eGe eBG aEc aAA    FAc dAF GDB CGG
     CEG CcG FAA CEE    dDF dAF GBD GGG
     FAc aec GdB aAA    FFA CcG GDB CCC
     aAc Cee Gdd Ccc    dAF FAc GdB CGG
     FAc Fff Cec aAA    GdB GGG CEG Ccc`,
    // Club. Descending minor bass, broken thirds and walking responses.
    `aEA acA eBG eEE    dFA dAF aEA aAA
     dAF FAc CGE CGG    dDF aEA eGE aAA
     aEc aec GdB GGG    FAA FAc eBG eEE
     dFA dAF CEG eBG    FAc eGE aEA aAA
     CEG CcG GBD GGG    FAA FAc eBG aAA
     dAF dDA FAc CcG    dFD eEG eBE aAA
     aAc aec GdG GBB    FAc FfA eGE eBB
     aEc aAE dFA dDD    FAc GdB eGE aAA
     dFA dAF aEA aAA    FAc CcG dAF eEE
     aEc GdB FAA eGG    dFA dDF eEG aAA`,
    // Stage. A broad major refrain, a darker bridge and its reprise.
    `CGc Cec GdB GGG    aAc aee Ffc FAA
     CEG CcG dAF dDD    FAA FAc GdB GGG
     Cce CgG Gdd GBB    aAc aee Ffc Ccc
     dAF FAc CcG eBE    dFA GdB CcG Ccc
     aEc aAA eBG eEE    FAA FAc GdB GGG
     dFA ddd aec aAA    CGc GdB FAc Gdd
     Cee CgG GdB GGG    aAc aee Ffc FAA
     dDF FAc eBG aAA    FAc GdB CEG Ccc
     Fcf FAc CGc Cee    ddf dAF GGB Gdd
     aec GdB FAc dAA    CGE dFD GBD Ccc`,
    // Tour. Four eight-beat phrases per stop. A second pass keeps the
    // destination fixed and supplies a new response to each opening theme.
    `aEA acA CGE Ccc    FAc dAF GBD GGG
     aEc aec eBG eEE    FAc dAF GDB CCC
     FAA Fcf Cee CcG    dDF dAA GdB GGG
     FAc Cee aec CGG    dFA GdB CEG Ccc
     CEG CcG GdB GGG    aAc aec GdG GBB
     FAc FfA CGE Ccc    dAF GBD CcG CCC
     aAA aEc dAF dDD    eEG eBB aAc aAA
     dFA dAF FAc eGG    dDF eBE aEA aAA
     Cce Cgg eBG eEE    FAc Ffc aec aAA
     ddf dAA Cec CGG    FAc GdB CEG Ccc
     dFA dAF aEA aAA    CGE CEG GBD GGG
     FAc CcG eBG aAA    dFA dFD GDB CCC
     FAc Fff CcG CGE    dFA ddf GdB GGG
     aEc aec FAc dAA    CGE FFA GDB Ccc
     CcG CEG GBD GGG    FAc Ffc CGE Ccc
     aec aAA eBG eEE    dFA FAc GdB Ccc
     aAc aAE dFA dAA    Fcf FAc eBG eEE
     dAF FAc aec aAA    dDF eGE aEA aAA
     CcG FAc aEc GdB    dFA ddf Cee CGG
     Fcf FAc CcG dAA    FAc GdB CEG Ccc`,
    // Conductor. The opening childhood intervals return an octave higher.
    `Ccc Cgg FAA Cgg    Fff Cee Gdd Ccc
     aec aAA FAc Fff    Cee CcG GdB GGG
     Cce Cgg Gdd GBB    FAc Ffc aec aAA
     dFA ddf Cee CcG    FAc GdB CEG Ccc
     CcG FAc aec GdB    Fcf Cee GdB Ccc
     CEG Cce Gdd aAA    FAc dAF GDB CCC`,
    cradle
  ];
  // One score per purchase. Each group of four cells is one eight-beat
  // phrase. The two notes in a cell stay on the beats as density increases.
  const editions=[
    // A paper plane rising in thirds, raindrops in minor, a brighter chase.
    [
      ['纸飞机',`
       CCE CEG FAA FAc    CcG CEG dAF GDD
       CCE CEG aAc aee    ddf dAA GdB CGG
       FAC FAA CGE CCE    dDF dFA GGB Gdd
       FAc Fcf Cec CcG    dAF GDB CEG CCC
       aEA aAc eBe eBB    dAd ddf Fcf Cee
       Fcf Cec GdB aAc    dAF GBD CGE CCC`],
      ['雨打窗',`
       aAc aAE eGE eEE    dAF dFD eEG eBB
       aAc aAE dAF dDD    FAA eGE aEA aAA
       dAd dAF CGE CGG    FAc FAc eBG eEE
       aEc aec GdB GGG    FAA dAF eEG eBB
       aAc aAE dAF dFD    CEG CGE GDD GGG
       FAc dAF eGE aEA    dFA eGE aAA aAA`],
      ['追星光',`
       CGc CcG GGB GdB    FAc Cce Gdd GGG
       CGc CcG aAc aec    dAd dfd GdB Ccc
       Fcf Ffc eBe eeB    dAd ddA CGE CGG
       FAc aec GBd GGG    dFA dAd GdB Ccc
       Cce CgG aAc Cee    Ffc GdB CcG CGG
       FAc Fcf Cec aAc    ddf GdB CcG Ccc`]
    ],
    // Campus. The bell repeats falling intervals, the study theme answers
    // down a minor scale, and the sports march insists on repeated fifths.
    [
      ['下课铃',`
       Ffc Ffc Cec Cec    GdB GGB aAc CGG
       Ffc Ffc Cec Cec    dAd GdB CcG Ccc
       FAA FAc CGE CGG    dDF dFA GGB Gdd
       aec aAc eBG eEE    dFA GBD CGE CCC
       CGc Cee Fcf Fff    Cec eBG dAF GGG
       CGc Cee aec aAA    dFA dAd GdB CGG
       Ffc Ffc Cec Cec    GdB FAc GdB aAA
       dAF dDF FAc Fcf    Cec GdB CcG Ccc`],
      ['晚自习',`
       aec eBG dAF aEE    dFD CEG eBG aAA
       aec eBG dAF aEE    dFA FAc eBE aAA
       dDF FAA CGE CEE    dAF dFD eEG eBB
       aAc eBG dFA ddd    Fcf eBG aEA aAA
       FAc Cec GBd CGG    dAF CGE GBD GGG
       aEA aAc eBe eGB    FAc dAF eGE eEE
       aec eBG dAF aEE    FFA dAd CcG eBB
       aAc eBG dAF dDD    FFA eGE aEA aAA`],
      ['运动会',`
       CGG CGc Gdd GdB    aAc Cee GdB CGG
       CGG CGc Fff Ffc    dAd GdB CcG Ccc
       dDD dDA Fcc FcA    CGG CGe Gdd GdG
       aAA aAe Fff Fcf    Cec GdB FAc GGG
       Cce Cgc eBe eGB    aAc aec dAd dfd
       GGB Gdd Cec Ccc    Fcf Ffc GGB Gdd
       CGG CGc Gdd GdB    aAc Cee Ffc ddd
       Cce Cgg Ffc dAd    GdB GGG CEG Ccc`]
    ],
    // Club. Repeated riffs, a low call and answer, a climbing dance.
    [
      ['蓝调巷',`
       dFA dAA CGE CGG    FFA dAF aEA aAA
       dFA dAA CGE CGG    FAc eBG aEA aAA
       FAc FcA CEG CGE    FAc FcA eGB eBG
       dAF dFA aEE aAc    dAd dAF eGB eEE
       dFA dAA Cec CcG    FAc GdB CGE CGG
       dFA FAc eBG eEE    dDF eGE aAE aAA`],
      ['夜雨',`
       eGE eEG aAE aEE    dFD dDF CEG CEE
       eGE eGB aAc aAA    dAF dDD eEG eEE
       FFA Fcc eBG eBB    aAc aec GdB GGG
       dAF dAd Cec CcG    FAc dAF eGE eEE
       aEA aAE eGE eEE    dDF dAF CGE CCC
       FFA dAd aAc eBB    dAF eGE aEA aAA`],
      ['午夜舞会',`
       aAc aec dAd dfd    GdB GGB CGc Cee
       Fcf Ffc eBe eBG    dAF eGB aAc aAA
       dFA dAd GBD GGB    CEG CGc FAc FAc
       eGB eBe aec aAA    dAF dAd eBG eEE
       aAc aec dAd dfd    GdB GGB Cce Cgg
       Ffc dAd Cec aAc    dAF eGE aAc aAA`]
    ],
    // Stage. A high answering phrase, a solo lament and a fan-shaped rise.
    [
      ['开场灯',`
       FAc Fcf Cee CcG    dFA dAd GdB GGG
       FAc Fcf Cee Ceg    GdB dAd CcG Ccc
       aEA aAc eBe eBB    FAc Ffc dAd ddd
       CGc Cec GdB aAA    dAF dFA GGB Gdd
       FAc Fcf Cee CcG    dFA Fcf eBe aAA
       Fcf Ffc Cec dAd    GdB CGE CGc Ccc`],
      ['月下独白',`
       dAd dAF aEA aAA    FAc dAF eGE eEE
       dAd dAF aEc aAA    dFA eGB aAc aAA
       aec eBG FAc FAA    dAF CGE GDD GGG
       FAc Cee ddf dAA    aAc eBG eGE eEE
       dAd dAF aEA aAA    Fcf Cec GdB aAA
       FAc dAd aec aAA    dAF eGE aEA aAA`],
      ['花火',`
       CEG Cce Cgg Ceg    Ffc dAd GdB GGG
       dFA ddf Fff Fcf    Cec GdB CcG Ccc
       aAc aee ege eBB    Fcf Fff Cec CcG
       dAd dfd CGc Cee    Ffc GdB GGB Gdd
       CEG Cce Cgg Ceg    Ffc aAc ddf Gdd
       Cce Cgg Fff Ffc    GdB GGG CGc Ccc`]
    ],
    // Each tour book keeps the five stops in their original order, with a
    // different return passage for each location in the second half.
    [
      ['逐风',`
       dDF dFA aAc aAA    FAc dAF GGB GGG
       dDF dFA FAc Fcf    Cee GdB CcG Ccc
       FAc Cee GdG GBB    FAc Cee ddf dAA
       GGB Gdd eBe aAA    dFA FAc GdB CGG
       CGc CcG Fcf Ffc    CGc CcG aAc aec
       dAd dAF GGB Gdd    Fcf Cec GdB Ccc
       eEG eBG dAF dDD    aEA aAc eBG eEE
       dDF dAd aec aAA    dAF eGE aEA aAA
       Cce Cgg Ceg Ccc    ddf dAA GdB GGG
       Fcf Ffc Cee aAc    dAd GdB CcG Ccc

       dDF dAA FAc dAd    aec aAA GGB GGG
       FFA Fcf Cee CcG    dDF GBD CEG CCC
       FAc Cee GdB Gdd    Cec CcG dFA dAd
       aAc aec GdB GGG    FFA dAd GdB Ccc
       CGc CcG Fcf Ffc    Cce Cec GdB GGG
       dFA dAd aec aAc    Fcf GdB CGc Ccc
       eGB eBe ddf dAA    aAc aec eBG eEE
       FAc dAF aEA aAA    dFA eBG aAc aAA
       Cce Cgg ege eBB    dAd dfd Fcf Cee
       Fcf Ffc Cec GdB    dAd GdB CGc Ccc`],
      ['万里星河',`
       aec aAc eBG eEE    dAF dDF eGE eEE
       aec eBG FAc dAA    dFA eGB aAE aAA
       dAd dfd Cee Ccc    FAc dAF GDB GGG
       dAd dAF CGE CGG    dFA GdB CGc Ccc
       Ffc aec GdB CGG    dAF dAd CcG CEE
       FAc Ffc aec aAA    dAd GdB CcG Ccc
       aAE aEA dAF dDD    eGE eGB aAc aAA
       dFA dAF aEc aAA    FFA eGE aEA aAA
       Cgg Cec ddf ddd    aec aAA eBG eEE
       FAc Fcf Cec dAd    FAc GdB CcG Ccc

       aec aAc eBe eBG    dAF dFA eGB eEE
       FAc dAd aec aAc    dAF eGE aEA aAA
       dAd dfd Cee Ceg    Ffc dAd GdB GGG
       dAF dDD CEG CGG    FAc GdB CcG Ccc
       Ffc aec GdB eBB    aAc aec GdB CGG
       FFA dAd CGc Cee    Fcf GdB CcG Ccc
       aAE aEA dAd dAF    eEG eBE aEA aAA
       dFA FAc aec eBB    dAF eGB aAc aAA
       Cgg Cec GdB Gdd    aec aAc eBG eBB
       Fcf Ffc Cee dAA    dAd GdB CEG Ccc`],
      ['极光礼赞',`
       FAA FAc ddf dAA    CGc Cee GdB GGG
       FAA FAc Fcf Fff    Cec dAd GdB Ccc
       CGG CGc Cee Cgg    Ffc FAc GGB Gdd
       aAc aec Fcf Fff    Cee GdB CcG Ccc
       dFA dAd GdB GGG    CEG CGc Fcf FAA
       dFA FAc Cce Cgg    Ffc GdB CcG Ccc
       aAc aee ddf dAA    eGB eBe aec aAA
       FAc Fff Cee CcG    dAF eGB aAc aAA
       Ccg Ceg Cgc Cee    Fcf Ffc GdB GGG
       dAd ddf Cee Cgg    Ffc GdB CGc Ccc

       FAA FAc ddf dAA    CGc Cee aec Gdd
       FAc Fcf Cee Cgg    Ffc dAd GdB Ccc
       CGG CGc Cee Cgg    ege eBG aAc aee
       Fcf Ffc dAd GdB    CEG CGc Cee Ccc
       dFA dAd GdB GGG    Cce Cgg Ffc FAc
       aAc aee ddf ddd    GdB GGG CGc Ccc
       aAc aee ddf dAA    Fcf Ffc eBG eEE
       dFA dAd aec aAc    FAc eGB aAc aAA
       Ccg Ceg Cgc Cee    Fcf Fff dAd Gdd
       Cce Cgg Fff Ffc    dAd GdB CGc Ccc`]
    ]
  ];
  const pitch={C:60,D:62,E:64,F:65,G:67,A:69,B:71,c:72,d:74,e:76,f:77,g:79};
  const roots={C:48,d:50,e:52,F:41,G:43,a:45};
  const shifts=[0,2,-2,3,0,0,0];
  const parse=(chart,ch)=>chart.trim().split(/\s+/).map(([name,a,b])=>{
    const shift=shifts[ch],chord=roots[name]+shift,minor=name===name.toLowerCase();
    const triad=[chord,chord+(minor?3:4),chord+7];
    const within=bottom=>triad.map(t=>bottom+((t-bottom)%12+12)%12).sort((i,j)=>i-j);
    return {chord,minor,a:pitch[a]+shift,b:pitch[b]+shift,
      strings:within(64),bass:triad,guitar:within(51),harp:within(70)};
  });
  const score=charts.map((chart,ch)=>[
    parse(chart,ch),...(editions[ch]||[]).map(([,book])=>parse(book,ch))
  ]);
  const titles=Object.freeze(editions.map(books=>Object.freeze(books.map(([title])=>title))));
  // Keep the two melody notes on the two beats even inside rapid figures.
  function melody({a,b,strings},size,reverse){
    if(size===1)return [a];
    if(size===2)return [a,b];
    function neighbours(m){
      const other=strings.map(p=>m+(p-m+18)%12-6).filter(p=>p!==m).sort((x,y)=>x-y);
      if(reverse)other.reverse();
      return other;
    }
    const [lo,hi]=neighbours(a),[u,v]=neighbours(b);
    if(size===3)return [a,lo===b?hi:lo,b];
    if(size===4)return [a,lo===b?hi:lo,b,v];
    return [a,lo,hi,b,v,u];
  }
  function line(cell,row,lane,size,reverse){
    if(lane===0)return melody(cell,size,reverse);
    if(lane===1){
      // Use a close answering voice rather than doubling the melody.
      const voice=note=>cell.strings.filter(p=>(p-note)%12!==0)
        .sort((p,q)=>Math.abs(p-note)-Math.abs(q-note))[0];
      const a=voice(cell.a),b=voice(cell.b);
      const c=cell.strings.find(p=>p!==a&&p!==b);
      return (size<=2?[a,b]:size===3?[a,c,b]:size===4?[a,c,b,c]:[a,c,a,b,c,b]).slice(0,size);
    }
    if(lane===2){
      const [root,third,fifth]=cell.bass;
      return (reverse?[root,third,fifth,root+12,fifth,third]:[root,fifth,root+12,fifth,third,fifth]).slice(0,size);
    }
    if(lane===3){
      const [x,y,z]=cell.guitar;
      return (row%2?[z,y,x,y,z,y]:[x,z,y,z,x,y]).slice(0,size);
    }
    const [x,y,z]=cell.harp;
    return (reverse?[z,y,x,y,z,x+12]:[x,y,z,x+12,z,y]).slice(0,size);
  }
  const voices=['piano','violin','cello','guitar','harp'];
  const levels=[.192,.092,.097,.066,.044];
  return class StellarMusic extends VoyageMusic{
    static get editions(){return titles}
    static pitches(chapter,row,lane,size,level=0){
      const chart=score[chapter][level]||score[chapter][0],cell=chart[row%chart.length];
      const reverse=(Math.floor(row/4)+Math.floor(row/chart.length))%2===1;
      return {pitches:line(cell,row,lane,size,reverse),chord:cell.chord,minor:cell.minor};
    }
    fanfare(chapter,t){
      if(chapter>=5)return;
      // The pickup falls within one beat of the *outgoing* harmony.
      const current=this.activeChapter===chapter,opening=score[chapter][0][0];
      const root=60+(current?this.root:opening.chord)%12;
      const minor=current?this.minor:opening.minor;
      [0,minor?3:4,7,12].forEach((step,i)=>{
        this.tone(i===3?'bell':'harp',root+step,t+i*.068,i===3 ? .19:.115,.056+i*.007);
      });
    }
    note(n,t){
      if(n.chapter===6){super.note(n,t);return}
      const {chapter:ch,lane,midi,duration:d,chord,minor}=n;
      this.root=chord;this.minor=minor;this.activeChapter=ch;
      const relay=ch<4&&lane===ch&&n.owner==='friend';
      const seat=lane+Number(relay);
      const instrument=seat===0&&ch>=2?'ivory':voices[seat];
      const key=midi+(relay?[0,-12,12,12][lane]:0);
      // Accentuate the written melody, with air between rapidly repeated notes.
      const book=ch<5?n.edition:0;
      const touch=book===1 ? .78:book===3&&!n.main ? .8:1;
      const length=d*[.96,.97,.94,.72,.90][seat]*touch;
      const level=relay&&lane===0 ? .146:levels[seat];
      const attack=(n.main?1:book===2 ? .71:.83)*(n.hit?1.055:1)*(key>=78 ? .81:1);
      this.tone(instrument,key,t,Math.max(.07,length),level*attack);
      // On the beats left to the player, the new arrival answers quietly
      // on a different chord tone. This keeps the attic a genuine duet.
      if(n.partner&&lane===ch&&n.main&&!relay){
        const partnerNote=chord+((midi-chord)%12===0?7:0)+[12,0,12,24][ch];
        this.tone(voices[n.partner],partnerNote,t,Math.min(d*2,1.04),.057);
      }
      if(lane!==0||!n.main)return;
      if(ch<5&&n.eventType==='encore'){
        // Mark the four two-beat accents without adding playable attacks.
        this.tone('bell',midi+(midi<=74?12:0),t,Math.min(.24,d),.062);
        this.tone('piano',chord+12,t,Math.min(.3,d),.05);
      }else if(ch===1&&book===1&&n.row%4<2){
        this.tone('bell',midi,t,Math.min(.33,d),.052);
      }
      // The piano's left hand covers the empty bass seat until the cello arrives.
      if(ch<2&&(ch!==0||n.row>=4)){
        this.tone('piano',chord,t,Math.min(.84,d*1.5),.063);
        if(n.row%4===3&&d>=.5)this.tone('piano',chord+7,t,Math.min(.6,d),.042);
      }
      if(ch===5){
        this.tone('violin',chord+12,t,Math.min(d*1.5,1.15),.043);
        if(n.row%4===0)this.tone('bell',chord+31,t,.43,.031);
      }
    }
    accent(n,t){
      if(n.chapter===6)return;  // the last room has just the piano
      const midi=n.midi+(n.midi>74?-12:12);
      this.tone('bell',midi,t,Math.min(.135,n.duration*.6),n.lane===0 ? .041:.03);
    }
    star(index,kind,t){
      const root=60+(this.root??48)%12;
      const third=this.minor?3:4;
      const step=[0,third,7,12,third+12,19][index%6];
      // Very quick swipes can hit several nodes on one animation frame.
      // Let each star speak in turn rather than stacking identical attacks.
      const at=Math.max(t,(this.lastStar??-1)+.045);
      this.lastStar=at;
      const seat=kind==='star'?index%5:4;
      const tone=root+step+[0,0,-24,-12,-12][seat];
      this.tone(voices[seat],tone,at,.46,.079);
      this.tone('bell',root+step,at+.021,.34,.049);
    }
    triumph(t){
      t=Math.max(t,(this.lastStar??-1)+.06);
      const root=60+(this.root??48)%12,third=this.minor?3:4;
      this.tone('cello',root-12,t,1.82,.081);
      this.tone('violin',root+7,t+.035,1.68,.062);
      [0,third,7,12,third+12,19,24].forEach((p,i)=>{
        this.tone(i<4?'harp':'bell',root+p,t+i*.078,1.4-i*.108,.071-i*.006);
      });
    }
  };
})();
