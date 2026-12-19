// The attic arrangement runs on the same Web Audio clock as the falling notes.
globalThis.MusicEngine=(()=>{
  'use strict';
  // One 32-step, four-bit wavetable per instrument, in the spirit of a
  // handheld console. The browser band-limits the harmonics as pitch rises.
  const triangle = x => 1 - 4 * Math.abs((x % 1) - .5);
  const pulse = (x, width) => (x % 1 < width ? 1 : -1);
  const shapes = {
    piano: x => .56 * triangle(x) - .31 * pulse(x + .25, .5) + .13 * triangle(2*x),
    ivory: x => .35 * triangle(x) - .44 * pulse(x + .25, .5) + .21 * triangle(2*x),
    violin: x => .42 * (2*x - 1) - .34 * pulse(x, .25) + .24 * triangle(x),
    bell: x => .73 * triangle(x) + .17 * triangle(3*x) - .10 * pulse(x, .125),
  };
  function chipWave(context, shape) {
    const real = new Float32Array(49), imaginary = new Float32Array(49);
    for (let k = 1; k < real.length; k++) {
      const phase = Math.PI * k / 32;
      // Keep the console wave shape but roll off the most piercing partials.
      const scale = Math.sin(phase) / phase / 16 / (1+(k/6)**2);
      for (let i = 0; i < 32; i++) {
        const point = Math.round(shape(i / 32) * 7) / 7;
        const angle = (2 * i + 1) * phase;
        real[k] += scale * point * Math.cos(angle);
        imaginary[k] += scale * point * Math.sin(angle);
      }
    }
    return context.createPeriodicWave(real, imaginary);
  }

  // Each voicing is bass, fifth, third, kept below the lead. The second
  // voice follows the actual melody, including both halves of Twinkle.
  const voicings={48:[48,55,52],53:[53,48,57],55:[43,50,47]};
  // At high C the response moves below the lead. C belongs to both C and F,
  // so the neighbouring note depends on the chord, not just the melody.
  const above={0:4,4:3,7:5},below={0:-5,4:-4,7:-3};
  function harmony({midi,chord}){
    const interval=(midi-chord+12)%12;
    return midi+(midi<72?above:below)[interval];
  }
  // The two accented notes of a run still carry a full beat of accompaniment.
  const leadSpan=n=>n.run&&!n.extra?n.span/3:n.span;
  function room(ctx){
    const input=ctx.createGain();
    input.connect(ctx.destination);
    // Two short, quiet reflections. No feedback or sustained effects loops.
    for(const [seconds,volume,side] of [[.047,.095,-.62],[.113,.068,.6]]){
      const delay=ctx.createDelay(.15),wet=ctx.createGain();
      delay.delayTime.value=seconds;wet.gain.value=volume;
      input.connect(delay);delay.connect(wet);
      if(ctx.createStereoPanner){
        const pan=ctx.createStereoPanner();
        pan.pan.value=side;wet.connect(pan);pan.connect(ctx.destination);
      }else wet.connect(ctx.destination);
    }
    return input;
  }

  return class MusicEngine{
    async resume(){
      if(!this.ctx){
        const Context=window.AudioContext||window.webkitAudioContext;
        this.ctx=new Context({latencyHint:'interactive'});
        this.input=room(this.ctx);
        this.waves=Object.fromEntries(Object.entries(shapes).map(([id,shape])=>[id,chipWave(this.ctx,shape)]));
      }
      if(this.ctx.state!=='running')await this.ctx.resume();
    }
    now(){return this.ctx?.currentTime??0;}
    tone(id,midi,start,duration,level){
      const ctx=this.ctx,osc=ctx.createOscillator(),amp=ctx.createGain();
      const bow=id==='violin',attack=bow ? Math.min(.036,duration*.09) : .005;
      const t=Math.max(ctx.currentTime,start);
      osc.setPeriodicWave(this.waves[id]);
      osc.frequency.value=440*2**((midi-69)/12);
      if(bow&&duration>.4){
        osc.detune.setValueAtTime(0,t+.13);
        for(let i=0;.2+i*.083<duration-.09;i++)
          osc.detune.linearRampToValueAtTime(i%2 ? -6 : 6,t+.2+i*.083);
      }
      const g=amp.gain;
      g.value=0;
      g.setValueAtTime(0,t);
      g.linearRampToValueAtTime(level,t+attack);
      g.exponentialRampToValueAtTime(level*(bow ? .77 : .56),t+Math.min(.14,duration*.54));
      g.exponentialRampToValueAtTime(level*(bow ? .59 : .15),t+duration*.79);
      g.exponentialRampToValueAtTime(.0001,t+duration);
      osc.connect(amp);amp.connect(this.input);
      osc.onended=()=>{osc.disconnect();amp.disconnect();};
      osc.start(t);osc.stop(t+duration+.001);
    }
    wide(n,time){
      // An automatic onset and a late tap may refer to separate snapshots
      // of the same beat. The second voice should only enter once.
      const at=n.time??time;
      if(!n.wide||n.tutti||this.wideAt===at)return;
      this.wideAt=at;
      const id=n.joined&&n.owner!=='partner' ? 'violin' : n.better ? 'ivory' : 'piano';
      const length=Math.max(.09,leadSpan(n)*.78-Math.max(0,time-at));
      this.tone(id,harmony(n),time,length,n.beat===7||n.extra ? .035 : .062);
    }
    accent(note,time){
      // A late successful tap brightens the attack without replaying the tune.
      const level=note.linked ? .027 : note.run ? .039 : .061;
      this.tone('bell',note.midi+12,time,note.run ? .115 : .17,level);
      this.wide(note,time);
    }
    play(n,time){
      const {midi,beat,span,tutti,joined,better}=n;
      const piano=better?'ivory':'piano';
      const violin=n.owner==='partner'&&!tutti;
      const even=beat%2===0;
      const [bass,fifth,third]=voicings[n.chord];
      const upper=harmony(n);
      // Keep all ornaments locked to the metrical grid, even if a player
      // anticipates a note. Release before a change of harmony.
      const grid=n.time??time;
      const voice=(id,key,offset,beats,level)=>{
        const start=Math.max(time,grid+offset*span);
        const duration=grid+(offset+beats)*span-start;
        if(duration>=.08)this.tone(id,key,start,duration,level);
      };
      // Let the seventh beat ring through the eighth. The last tap creates
      // a softer echo of the same pitch instead of a second accented ending.
      const strength=n.extra ? .72 : beat===7 ? .52 : beat%4===0 ? 1.08 : even ? 1 : .90;
      const duration=beat===6 ? 1.61 : beat===7 ? .64 : even ? .98 : .90;
      const level=violin ? .154 : n.hit ? .235 : .188;
      this.tone(violin?'violin':piano,midi,time,
        Math.max(.09,duration*leadSpan(n)-Math.max(0,time-grid)),strength*level);
      if(n.hit||n.linked)this.accent(n,time);
      else this.wide(n,time);

      // Keep the bass on its usual grid and leave the thirds of a beat clear.
      if(n.extra)return;
      if(even)voice(piano,bass,0,1.72,joined ? .094 : .072);
      // Reverse the broken chord for the answering phrase in the bridge.
      if(!n.run&&(joined||better)){
        const rising=n.phrase===3;
        voice(piano,even!==rising ? fifth : third,.5,.45,joined ? .061 : .042);
      }
      if(tutti){
        if(even)voice('violin',upper,0,1.91,n.run ? .065 : .10);
        if(!n.run)voice('bell',even?third+12:fifth+12,.25,.49,.039);
      }
      if(n.resonance&&even){
        const colour=third+12===upper||third+12===midi ? fifth+12 : third+12;
        voice('violin',colour,0,1.75,.052);
      }
      if(n.skill&&beat===7){
        voice('violin',upper,.25,.32,.077);
        voice('violin',midi,.6,.39,.069);
      }
    }
  };
})();
