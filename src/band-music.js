// Each score is a set of eight-beat phrases. The falling chart can add colour
// and change the player responsible for an attack, but never rewrites the tune.
globalThis.BandMusic=(()=>{
  'use strict';
  const names={C:60,D:62,E:64,F:65,G:67,A:69,B:71,'#':68,c:72,d:74,e:76,f:77,g:79};
  const register=(pitch,low)=>low+(pitch-low+120)%12;
  function chord(key,shift=0){
    const root=names[key.toUpperCase()]+shift,minor=key===key.toLowerCase();
    const triad=[root,root+(minor?3:4),root+7];
    return {root,low:register(root,34),mid:triad.map(x=>register(x,51)).sort((a,b)=>a-b),triad};
  }
  // Chord letter followed by two melody notes. '-' holds the preceding pitch.
  function read(score,shift=0){
    return score.trim().split(/\n/).map(line=>{
      const parts=[],melody=[];
      for(const [key,a,b] of line.trim().split(/\s+/)){
        const harmony=chord(key,shift);
        for(const name of [a,b]){
          if(name!=='-')melody.push([parts.length,names[name]+shift]);
          parts.push(harmony);
        }
      }
      return {parts,melody};
    });
  }
  // Keep all six lines, including the repeat of the question in the middle.
  const room=read(`
    CCC CGG FAA CG-
    FFF CEE GDD CC-
    CGG FFF CEE GD-
    CGG FFF CEE GD-
    CCC CGG FAA CG-
    FFF CEE GDD CC-`);
  const lastSong=room.flatMap(line=>line.melody.map(([,pitch])=>pitch));
  const school=read(`
    CEG Ccc GBG eEE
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
    Cce CcG CGE CCC`);
  const club=read(`
    aEA acA dFA ddd
    GdB GGB CcG CEE
    FAc Fcf eeB aAA
    dAd dAF E#B EEE
    aAc aec dAd dff
    GdB GdB Cce Cgg
    Ffc eBG dFA EBB
    dAF E#B aAc aAA`);
  const community=read(`
    CGG CEG CcG CEE
    FAc FcA CGE CGG
    CGG CEG CcG CEE
    CEG CGe Cec Ccc
    Fcc FAc Ffc FAA
    CGG CEG CcG CEE
    GGB GdB FAc FAA
    CGE CEG Ccc GGG`,-3);
  const stage=read(`
    CGc Cec GdB GGG
    aAc aee Ffc FAA
    CEG CcG dAF dDD
    FAA FAc GdB GGG
    Cce CgG Gdd GBB
    aAc aee Ffc Ccc
    dAF FAc CcG eBE
    dFA GdB CcG Ccc
    aEc aAA eBG eEE
    FAA FAc GdB GGG
    dFA ddd aec aAA
    CGc GdB FAc Gdd
    Cee CgG GdB GGG
    aAc aee Ffc FAA
    dDF FAc eBG aAA
    FAc GdB CEG Ccc`,3);
  // A leading dash moves a response to the back half of a beat. The higher
  // line belongs to the piano when the sax takes the theme in space.
  const ode=[
    ['CCFGGFCG','E E F G G F E D','ccGGdcaB'],
    ['CaGCCGGG','C C D E E -D D -','e-d-cB-G'],
    ['CCFGGFCG','E E F G G F E D','cecfdbGe'],
    ['CaGCGCCC','C C D E D -C C -','eceGd-c-'],
    ['GGCadCCa','D D E C D EF G C','GGcAfdce'],
    ['dCCGCdGG','D EF E D C D g -','fcGdeFd-'],
    ['CCFGGFCG','E E F G G F E D','ccGGdcaB'],
    ['CaGCGCCC','C C D E D -C C -','ecBGd-c-']
  ].map(([keys,words,counter])=>{
    const parts=Array.from(keys,key=>chord(key)),melody=[];
    words.split(' ').forEach((word,i)=>[...word].forEach((symbol,j)=>{
      if(symbol!=='-')melody.push([i+j/2,symbol==='g'?55:names[symbol]]);
    }));
    // A short IV underneath the F pickups resolves to C on the next beat.
    const answer=melody.find(([b])=>b%1===.5);
    return {parts,melody,counter,pickup:answer?.[1]===65?answer[0]:-1,iv:chord('F')};
  });
  const scores={room,school,club,community,stage,world:ode,cosmos:ode};
  // Each goodbye is three written eight-beat phrases. Earlier melodies come
  // back in the opposite order as the players leave the stage.
  const farewells=[
    read(`CC- CC- CG- CG-
          FA- FC- Ce- GD-
          CC- CG- CC- C--`),
    [school[0],school[1],school[3]],
    read(`CGG CEG CcG CE-
          FAc FcA CGE CG-
          GGB GdB CC- C--`),
    [ode[2],ode[3],read('FF- FA- GG- GD-')[0]]
  ];
  const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
  const isBeat=t=>Math.abs(t-Math.round(t))<.001;
  const nearest=(h,p)=>h.triad.map(n=>register(n,p-6)).sort((a,b)=>Math.abs(p-a)-Math.abs(p-b))[0];

  // A single attack list for the full arrangement and every visible note.
  // At a coincident onset an accent strengthens the written line in place.
  function arrange({song,variation=0,index=0,levels,notes=[],solo=false,absence=false},bassEntry=false){
    const book=scores[song],part=index%book.length,pass=Math.floor(index/book.length);
    const line=book[part],v=clamp(variation,0,3);
    const sky=song==='cosmos',world=song==='world',home=song==='room',campus=song==='school';
    const blues=song==='community',swing=blues||song==='club',show=song==='stage';
    const valley=world&&(absence||v===2);
    const live=i=>i===0||levels[i]>0&&!(i===2&&absence);
    const attacks=Array.from({length:5},()=>new Map()),layers=[],bindings=[];
    const harmony=b=>line.pickup>=0&&b>=line.pickup&&b<line.pickup+.5
      ?line.iv:line.parts[clamp(Math.floor(b+.0001),0,7)];
    const key=b=>Math.round(b*96);
    const at=(lane,b)=>attacks[lane].get(key(b));
    const add=(lane,b,pitch,length,volume,lead=false)=>{
      if(!live(lane)||b>=8)return;
      const existing=at(lane,b);
      if(existing)return existing;
      const e={lane,b,pitch,length,volume,lead};
      attacks[lane].set(key(b),e);
      return e;
    };
    const layer=(lane,b,pitch,length,volume)=>{
      if(live(lane)&&b<8)layers.push({lane,b,pitch,length,volume});
    };
    const opening=home&&v===0&&index===0;
    const hush=solo||valley||part===book.length-1;
    const wave=(index+pass)%4;
    const signature=live(2)&&(bassEntry||(campus||world||sky)&&(part%4===0||part===2||part===6));

    // The tune remains present during idle passages. Alternate whole answers
    // between instruments, keeping the original rhythm and phrase endings.
    for(let i=0;i<line.melody.length;i++){
      const [b,pitch]=line.melody[i],step=(line.melody[i+1]?.[0]??8)-b;
      const sax=live(4)&&(sky||world&&(v===3||(v===1?b>=4:wave===1&&b<4)));
      const strings=live(3)&&!sax&&(swing&&wave===1||show&&part%4===2&&b>=4);
      const lane=sax?4:strings?3:0;
      const emphasis=b%4===0?1.09:b%2===0?1:.92;
      const level=(sax?.166:strings?.18:.204)*emphasis*(pitch>=78?.83:1);
      add(lane,b,pitch,step*(sax?.93:solo?.98:swing?.78:.91),level,true);
      if((show&&wave===0||sky&&v>=2)&&b%2===0)
        layer(0,b,pitch+(pitch<66?12:-12),step*.82,.044);
      if(sky&&v===3&&live(4)&&pitch>=60)
        layer(4,b,pitch-12,step*.88,.038);
    }

    // Left hand. Early on the child's melody stands alone, then open
    // fifths, broken chords, triplets and finally octave answers enter.
    for(let b=0;b<8;b+=2){
      const h=harmony(b),[lo,mid,hi]=h.mid;
      if(home){
        if(opening)continue;
        if(v||pass%2===1||b%4===0)layer(0,b,register(h.root,43),1.72,v?.084:.064);
        if(v===1){
          layer(0,b+1,mid,.86,.061);
          if(wave===1||wave===2)add(0,b+1.5,hi,.41,.060);
        }else if(v===2){
          add(0,b+2/3,mid,.52,.061);
          add(0,b+4/3,hi,.52,.067);
        }else if(v===3){
          layer(0,b,mid,.8,.054);
          add(0,b+.5,hi,.40,.059);
          if(b<6)add(0,b+1.5,wave%2?mid:lo,.42,.067);
          else add(0,7,register(h.root,60),.8,.069);
        }
      }else if(campus){
        if(!live(2))layer(0,b,register(h.root,43),1.35,.085);
        if(v>0||b%4===0)layer(0,b+1,mid,.64,.061);
        if(v===1)add(0,b+(b%4?1.5:.5),hi,.39,.063);
        if(v===2){add(0,b+2/3,lo,.5,.05);add(0,b+4/3,mid,.56,.055)}
        if(v===3&&!hush){
          add(0,b+.5,mid,.32,.066);add(0,b+1.5,hi,.37,.053);
        }
      }else if(sky&&live(4)){
        if(b===0&&(part===0||part===6)){
          // The child's C C G G returns over the same C major harmony.
          for(const [j,n] of [72,72,79,79].entries())add(0,j*.5,n,.45,.107);
          continue;
        }
        for(const i of [b,b+1]){
          const symbol=line.counter[i];
          if(symbol==='-')continue;
          const pitch=nearest(harmony(i),names[symbol]??names[symbol.toUpperCase()]+12);
          add(0,i,pitch,.84,v===3?.106:.086);
          if(v>=2&&!hush)add(0,i+.5,harmony(i+.5).mid[(i+wave)%3],.35,.048);
        }
      }else if(!hush){
        if(show||world&&v===1){
          add(0,b+.5,mid,.34,.057);add(0,b+1.5,harmony(b+1.5).mid[2],.37,.049);
        }else if(world&&v===0)layer(0,b,hi,.87,.049);
        else if(blues||world&&v===3)add(0,b+1+2/3,harmony(b+1+2/3).mid[1],.30,.049);
      }
    }

    // Four distinct attacks are the bassist's signature. In the opening
    // C-major bars the answer is C2, G2, C3, G2 in both school and the tour.
    // No other instrument replaces it at the river.
    if(live(2)){
      for(let b=0;b<8;b+=2){
        const h=harmony(b);
        if(signature&&b<4){
          const low=b===0?36:48;
          add(2,b,nearest(h,low),b===0?1.15:.83,bassEntry?.209:.174);
          add(2,b+1.5,nearest(harmony(b+1.5),43),.41,bassEntry?.188:.151);
        }else{
          add(2,b,h.low,hush?1.74:swing?.80:1.09,.142);
          if(!hush&&(v||swing||world||show||sky)){
            const beat=swing?1:wave===1||world&&v===0?1.5:1;
            const next=harmony(b+beat);
            add(2,b+beat,next.root===h.root?h.low+7:next.low,.84*(2-beat),.109);
          }
        }
      }
    }
    if(live(1)){
      for(let b=0;b<8;b++){
        const down=b%2===0;
        if(valley){
          if(b%4===0)add(1,b,'rim',.25,.048);
        }else if(home||hush){
          if(down)add(1,b,b%4?'rim':'kick',.32,.09);
          else if(!hush)add(1,b,'hat',.18,.038);
        }else{
          add(1,b,down?'kick':swing||world&&v===0?'rim':'snare',.32,down?.13:.088);
          if(swing||v>=2||world&&v===1||show)
            add(1,b+(swing?2/3:.5),'hat',.14,b%2?.037:.048);
        }
      }
    }
    if(live(3)){
      for(let b=0;b<8;b++){
        const h=harmony(b),[lo,mid,hi]=h.mid;
        if(hush){
          if(b%2===0)add(3,b,mid,1.51,.069);
          if(valley&&b%4===3)add(3,b+.5,harmony(b+.5).mid[2],.48,.059);
          continue;
        }
        if(swing){
          const delay=b%2===0?2/3:0;
          const e=add(3,b+delay,register(h.triad[1],52),.31,.085);
          if(!e.lead)layer(3,b+delay+.024,blues?register(h.root+10,49):hi,.31,.055);
        }else if(world&&v===0){
          const moment=b+(b%2?.5:0);
          if(b%4!==3)add(3,moment,register(harmony(moment).root+7,54),.47,.095);
        }else if(world&&v===1||sky&&v<=1){
          add(3,b,b%2?mid:lo,.63,.064);
          add(3,b+.5,harmony(b+.5).mid[2],.48,.055);
        }else{
          const offset=b%2?.5:0;
          const stack=harmony(b+offset).mid;
          const e=add(3,b+offset,stack[0],.4,.080);
          if(!e.lead)layer(3,b+offset+.031,stack[2],.40,.067);
          if((show||sky&&v===3)&&b%4===3)add(3,b,mid,.33,.070);
        }
      }
    }
    if(live(4)&&!sky){
      for(let b=0;b<8;b+=2){
        if(at(4,b))continue;
        const h=harmony(b);
        if(valley||b%4===2)add(4,b,register(h.mid[1],55),harmony(b+1)===h?1.65:.87,.072);
      }
    }
    // Four notes from the attic, answered softly above a compatible chord.
    if((campus||swing||show)&&part===0){
      const root=register(harmony(0).root,68);
      for(const [i,offset] of [0,0,7,7].entries())layer(0,i*.5,root+offset,.43,.047);
    }

    const density=clamp(28/Math.max(notes.length,1),.46,1);
    for(const n of notes){
      const lane=n.lane,b=n.at;
      if(!live(lane)||b>=8||b<0)continue;
      const h=harmony(b),whole=isBeat(b),held=n.kind==='hold',accent=n.owner==='hand';
      let e=at(lane,b);
      if(!e){
        const chordTone=h.mid[(Math.round(b*6)+index+lane)%3];
        const p=lane===1?(whole?'rim':'hat'):lane===2?(whole?h.low:h.low+7):
          lane===4?register(chordTone,58):chordTone;
        const vol=(lane===1?.059:lane===2?(signature&&b<4?.029:.088):.075)*(accent?1:.8)*density;
        e=add(lane,b,p,held?n.length:whole?.48:.28,vol);
      }else if(accent)e.volume*=1.085;
      if(held&&!e.lead&&lane!==1)e.length=Math.max(e.length,n.length);
      if(n.kind==='swipe'&&lane===3&&!e.lead){
        for(const [i,p] of h.mid.entries())if(p!==e.pitch)layer(3,b+.034*(i+1),p,.31,.052*density);
      }
      bindings.push([n,e]);
    }
    const events=[...layers];
    for(const [lane,list] of attacks.entries()){
      const ordered=[...list.values()].sort((a,b)=>a.b-b.b);
      for(const [i,e] of ordered.entries()){
        if(lane!==1&&!e.lead){
          // Keep a held note only while its pitch belongs to the next chord.
          let end=Math.min(8,e.b+e.length,ordered[i+1]?.b??8);
          for(let j=Math.floor(e.b*2)/2+.5;j<end;j+=.5){
            if(!harmony(j).triad.some(p=>(p-e.pitch)%12===0)){end=j;break}
          }
          e.length=end-e.b;
        }
        events.push(e);
      }
    }
    return {events,bindings,harmony};
  }

  // Rounded console waveforms. Their high harmonics have a built-in roll-off
  // so that the melody stays warm when the player's phone is playing quietly.
  const harmonics={
    piano:[1,.31,.34,.056,.113,.075,.041,.024,.028,.014,.017],
    bass:[1,.64,.18,.12,.105,.036,.022,.019,.018],
    guitar:[1,.56,.19,.072,.072,.16,.085,.017,.026,.042,.019,.014],
    sax:[1,.67,.46,.33,.26,.125,.054,.074,.076,.04,.025,.021],
    chime:[1,.085,.125,.062,.04,.027,.015]
  };
  const voices=['piano',null,'bass','guitar','sax'];
  function makeWaves(ctx){
    return Object.fromEntries(Object.entries(harmonics).map(([name,h])=>{
      // Small phase offsets round off the pulse peaks and keep the attack clear.
      const real=new Float32Array(h.length+1),imag=new Float32Array(h.length+1);
      h.forEach((amp,i)=>{
        real[i+1]=amp*Math.sin(.105*i*i);
        imag[i+1]=amp*Math.cos(.105*i*i);
      });
      return [name,ctx.createPeriodicWave(real,imag)];
    }));
  }
  // Generate the drummer's four one-shots once. No audio files or network.
  function kit(ctx){
    const samples={},rate=ctx.sampleRate,tau=2*Math.PI;
    let seed=719;
    for(const [id,duration] of Object.entries({kick:.315,rim:.12,snare:.206,hat:.084})){
      const buf=ctx.createBuffer(1,Math.ceil(rate*duration),rate),data=buf.getChannelData(0);
      let a=0,b=0,phase=0;
      for(let j=0;j<data.length;j++){
        const t=j/rate;
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const n=seed/2147483648-1;
        a+=(n-a)*.13;b+=(n-b)*.73;
        let x;
        if(id==='kick'){
          phase+=tau*(58+115*Math.exp(-54*t))/rate;
          x=(Math.sin(phase)+.25*Math.sin(2*phase))*Math.exp(-16*t)+n*.096*Math.exp(-210*t);
        }else if(id==='snare'){
          x=(b-a)*Math.exp(-22*t)+.45*Math.sin(tau*186*t)*Math.exp(-32*t);
        }else if(id==='rim'){
          x=(.56*Math.sin(tau*428*t)+.33*Math.sin(tau*716*t)+.32*(b-a))*Math.exp(-40*t);
        }else{
          x=(n-b+.14*Math.sin(tau*5874*t)+.13*Math.sin(tau*7394*t))*Math.exp(-64*t);
        }
        data[j]=x*Math.min(1,t*1800,(data.length-j)/96);
      }
      samples[id]=buf;
    }
    return samples;
  }
  function gain(ctx,output,amount=1){
    const node=ctx.createGain();node.gain.value=amount;node.connect(output);return node;
  }
  function ramp(param,value,t,tau){
    param.cancelScheduledValues(t);
    param.setTargetAtTime(value,t,tau);
  }
  return class BandMusic{
    constructor(){
      this.ctx=null;this.playing=true;this.count=5;
      this.bound=new WeakMap();this.history=[];
    }
    async resume(){
      if(!this.ctx||this.ctx.state==='closed'){
        const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
        this.ctx=new Audio({latencyHint:'interactive'});
        this.setup();
      }
      if(this.ctx.state!=='running')await this.ctx.resume();
    }
    now(){return this.ctx?.currentTime??0}
    async close(){
      const ctx=this.ctx;
      if(!ctx||ctx.state==='closed')return;
      await ctx.close();
    }
    setup(){
      const ctx=this.ctx;
      this.waves=makeWaves(ctx);this.kit=kit(ctx);
      const master=ctx.createDynamicsCompressor();
      master.threshold.value=-11;master.ratio.value=4;master.knee.value=6;
      master.attack.value=.004;master.release.value=.18;
      master.connect(ctx.destination);
      // Effects and the last solo piano have their own bus. Fading the band
      // doesn't mask the faint note the player plays in the empty room.
      this.fx=gain(ctx,master);
      const room=gain(ctx,master);
      for(const [delay,amount,pan] of [[.048,.091,-.65],[.086,.066,.64],[.139,.036,-.26]]){
        const echo=ctx.createDelay(.2),wet=ctx.createGain();
        echo.delayTime.value=delay;wet.gain.value=amount;
        room.connect(echo);echo.connect(wet);
        if(ctx.createStereoPanner){
          const side=ctx.createStereoPanner();side.pan.value=pan;
          wet.connect(side);side.connect(master);
        }else wet.connect(master);
      }
      this.band=gain(ctx,room);
      this.toneFilter=ctx.createBiquadFilter();
      this.toneFilter.type='lowpass';this.toneFilter.Q.value=.28;
      this.toneFilter.frequency.value=this.playing?7600:1700;
      this.toneFilter.connect(this.band);
      this.channels=[-.07,.07,0,.26,-.22].map(side=>{
        const pan=ctx.createStereoPanner?.();
        if(pan){pan.pan.value=side;pan.connect(this.toneFilter)}
        const output=pan||this.toneFilter;
        return {lead:gain(ctx,output),support:gain(ctx,output)};
      });
      this.updateMix();
    }
    updateMix(){
      if(!this.ctx||this.ctx.state==='closed')return;
      const t=this.now(),tau=this.playing?.044:.24;
      ramp(this.toneFilter.frequency,this.playing?7600:1700,t,tau);
      this.channels.forEach((ch,i)=>{
        const lit=i<this.count;
        ramp(ch.lead.gain,(lit?1:.71)*(this.playing?1:.43),t,tau);
        ramp(ch.support.gain,(lit?1:.20)*(this.playing?1:i===1?.064:.18),t,tau);
      });
    }
    active(on){
      if(this.playing===!!on)return;
      this.playing=!!on;this.updateMix();
    }
    star(count){
      const before=this.count;
      this.count=clamp(count,0,5);this.updateMix();
      if(this.ctx&&this.count>before){
        const h=this.currentChord(),n=this.count-1;
        this.tone('chime',register(h.triad[n%3],66)+12*Math.floor(n/3),this.now(),.23,.079,this.fx);
      }
    }
    tone(name,pitch,t,duration,volume,destination){
      const ctx=this.ctx;
      if(duration<=.01||volume<=.0001)return;
      const start=Math.max(t,ctx.currentTime),len=Math.max(.044,duration);
      const osc=ctx.createOscillator(),amp=gain(ctx,destination,0);
      if(name==='sine')osc.type='sine';else osc.setPeriodicWave(this.waves[name]);
      osc.frequency.value=440*2**((pitch-69)/12);
      const reed=name==='sax',bass=name==='bass',guitar=name==='guitar';
      const rise=Math.min(len*.21,reed?.038:guitar?.003:bass?.009:.005);
      const level=volume*(pitch>=78?.83:1),g=amp.gain;
      const end=start+len,release=Math.min(len*.48,reed?.086:bass?.068:guitar?.082:.154);
      g.setValueAtTime(0,start);
      g.linearRampToValueAtTime(level,start+rise);
      g.exponentialRampToValueAtTime(level*(reed?.84:bass?.74:.61),start+Math.min(len*.36,.13));
      g.exponentialRampToValueAtTime(level*(reed?.70:bass?.41:guitar?.125:.22),end-.008);
      g.exponentialRampToValueAtTime(.0001,end+release);
      if(reed){
        osc.detune.setValueAtTime(-12,start);
        osc.detune.linearRampToValueAtTime(0,start+.046);
        for(let i=0;.20+i*.092<len;i++){
          osc.detune.linearRampToValueAtTime(i%2?-7:7,start+.20+i*.092);
        }
      }
      osc.connect(amp);osc.start(start);osc.stop(end+release+.002);
      osc.onended=()=>{osc.disconnect();amp.disconnect()};
    }
    drum(id,t,volume,destination){
      const ctx=this.ctx,s=ctx.createBufferSource(),amp=gain(ctx,destination,volume);
      s.buffer=this.kit[id];s.connect(amp);s.start(Math.max(t,ctx.currentTime));
      s.onended=()=>{s.disconnect();amp.disconnect()};
    }
    phrase(options){
      const {time,beat,solo,absence,song,variation}=options;
      if(!this.ctx||this.ctx.state==='closed')return;
      const bass=options.levels[2]>0&&!absence;
      const plan=arrange(options,bass&&!this.bass);
      this.bass=bass;
      if(this.signingOff){
        this.signingOff=false;ramp(this.band.gain,1,this.now(),.05);
      }
      const record={time,beat,harmony:plan.harmony};
      this.history.push(record);
      if(this.history.length>3)this.history.shift();
      for(const [n,e] of plan.bindings)this.bound.set(n,{e,beat,when:time+beat*e.b});
      const gain=solo?.82:absence?.79:song==='cosmos'&&variation===3?1.10:1;
      for(const e of plan.events){
        const {lane,b,pitch,length,lead}=e,when=time+beat*b;
        if(when<this.now()-.072)continue;
        const out=this.channels[lane][lead?'lead':'support'];
        const vol=e.volume*gain;
        if(lane===1)this.drum(pitch,when,vol,out);
        else this.tone(voices[lane],pitch,when,length*beat,vol,out);
      }
    }
    currentChord(){
      const time=this.now(),p=this.history.slice().reverse().find(x=>x.time<=time+.018);
      return p?p.harmony((time-p.time)/p.beat):chord('C');
    }
    // A tap brightens the attack in the same key. A late hit shouldn't
    // sound the melody twice or sustain the old chord over the new one.
    hit(n){
      if(!this.ctx||this.ctx.state==='closed')return;
      const info=this.bound.get(n),now=this.now();
      if(!info||info.hit)return;
      info.hit=true;
      const {e,beat,when}=info;
      if(e.lane===1){
        this.drum(e.pitch==='kick'?'kick':'hat',now,.078,this.fx);
        return;
      }
      const end=when+beat*Math.min(e.length,.99-e.b%1),length=Math.min(.153,end-now);
      if(length<.042){
        this.tone('chime',this.currentChord().mid[2]+12,now,.048,.046,this.fx);
        return;
      }
      const pitch=e.pitch+(e.pitch<=66?12:0);
      this.tone(e.lane===2?'bass':e.lane===3?'guitar':'chime',pitch,now,length,.067,this.fx);
    }
    cue(kind){
      if(!this.ctx||this.ctx.state==='closed')return;
      const line={upgrade:[1,2],recruit:[0,2,3],invite:[2,3,4],master:[0,1,2,3,4]}[kind];
      if(!line)return;
      const t=this.now(),{triad}=this.currentChord(),root=register(triad[0],56);
      line.forEach((n,i)=>{
        const pitch=root+triad[n%3]-triad[0]+12*Math.floor(n/3);
        this.tone('chime',pitch,t+i*.067,i===line.length-1?.29:.132,.089,this.fx);
      });
    }
    farewell(remaining,beat=60/72){
      if(!this.ctx||this.ctx.state==='closed')return;
      const t=this.now();
      this.signingOff=true;
      ramp(this.band.gain,0,t,.12);
      const score=farewells[remaining];
      for(const [j,line] of score.entries()){
        const at=b=>t+(j*8+b)*beat;
        const fade=(.8+remaining*.065)*(1-j*.095);
        const play=(name,p,b,len,v)=>this.tone(name,p,at(b),len*beat,v*fade,this.fx);
        for(const [i,[b,p]] of line.melody.entries()){
          const length=(line.melody[i+1]?.[0]??8)-b;
          // First the departing instrument, then the piano answers alone.
          const voice=remaining===3&&j<2?'sax':remaining===2&&j===0?'guitar':'piano';
          play(voice,p,b,length*.94,.163);
        }
        for(let b=0;b<8;b+=2){
          const h=line.parts[b];
          if(remaining>=2||remaining===1&&j===0){
            play('bass',remaining===1&&b===2?48:h.low,b,1.17,.111);
            if(remaining===3&&b%4===0)play('guitar',h.mid[2],b+.5,.71,.065);
          }else play('piano',register(h.root,44),b,1.65,.077);
          if(remaining===1&&j===0&&b<4){
            // The familiar first four notes of the school response.
            play('bass',43,b+1.5,.40,.123);
          }
          if(remaining===0&&j===0&&b===0){
            this.drum('rim',at(1),.076,this.fx);
            this.drum('rim',at(1.5),.063,this.fx);
          }else if(remaining&&j<2)this.drum(b%4?'rim':'kick',at(b),.065*fade,this.fx);
          if(remaining||j<2)play('piano',h.mid[1],b+.043,1.57,.049);
        }
      }
    }
    finaleNote(index){
      if(!this.ctx||this.ctx.state==='closed'||!Number.isInteger(index)||index<0||index>=lastSong.length)return;
      const t=this.now(),last=index===lastSong.length-1;
      if(index===0){this.signingOff=true;ramp(this.band.gain,0,t,.06)}
      this.tone('piano',lastSong[index],t,last?1.91:index%7===6?1.18:.80,.178,this.fx);
      if(last){
        // The steady trace grows out of the fourth partial of the last C.
        const osc=this.ctx.createOscillator(),amp=gain(this.ctx,this.fx,0);
        osc.type='sine';osc.frequency.value=440*2**((lastSong[index]+24-69)/12);
        amp.gain.setValueAtTime(0,t);
        amp.gain.linearRampToValueAtTime(.032,t+.72);
        amp.gain.setValueAtTime(.032,t+1.87);
        amp.gain.exponentialRampToValueAtTime(.0001,t+3.38);
        osc.connect(amp);osc.start(t);osc.stop(t+3.4);
        osc.onended=()=>{osc.disconnect();amp.disconnect()};
      }
    }
  };
})();
