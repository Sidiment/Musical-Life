// MusicEngine supplies the handheld piano, violin, chimes, envelopes and room.
// A note and an optional player accent are separate attacks on the audio clock.
globalThis.VoyageMusic=(()=>{
  'use strict';
  const strings={
    cello:[1,.47,.34,.21,.15,.10,.10,.044,.03,.008,.026],
    guitar:[1,.62,.10,.34,.17,.04,.06,.030,.012],
    harp:[1,.18,.31,.03,.08,.04,.025]
  };
  const pans={violin:.27,cello:-.19,guitar:.38,harp:-.39};
  const names=['piano','violin','cello','guitar','harp'];
  const levels=[.205,.114,.112,.079,.054];

  // A short rounded knock. Its sliding pitch leaves no held note to fight a chord.
  function makePulse(ctx){
    const rate=ctx.sampleRate;
    const buf=ctx.createBuffer(1,Math.ceil(.085*rate),rate);
    const pcm=buf.getChannelData(0);
    for(let i=0;i<pcm.length;i++){
      const t=i/rate;
      const phase=2*Math.PI*(122*t+2.7*(1-Math.exp(-58*t)));
      const body=Math.sin(phase)+.39*Math.sin(2*phase)+.15*Math.sin(5*phase);
      pcm[i]=body*.7*Math.min(1,700*t)*Math.exp(-60*t)*(1-t/.085);
    }
    return buf;
  }

  // Keep the written melody. Supply the two *other* notes of its triad,
  // voiced above a low melody and below a high melody.
  function voices(midi,root,minor){
    const third=minor?3:4;
    const degree=((midi-root)%12+12)%12;
    const triad=[0,third,7];
    if(!triad.includes(degree))return [];
    const up=midi<=62;
    return triad.filter(d=>d!==degree)
      .map(d=>midi+(up?(d-degree+12)%12:-((degree-d+12)%12)))
      .sort((a,b)=>up?a-b:b-a);
  }

  return class VoyageMusic extends MusicEngine {
    async resume(){
      await super.resume();
      if(this.channels)return;
      this.channels={};
      const ctx=this.ctx;
      this.knock=makePulse(ctx);
      for(const [name,partials] of Object.entries(strings)){
        const imaginary=Float32Array.of(0,...partials);
        this.waves[name]=ctx.createPeriodicWave(new Float32Array(imaginary.length),imaginary);
      }
      // Each instrument has a fixed seat. Both bowed instruments use the
      // parent's slower bow envelope, with a warmer spectrum for the cello.
      for(const [name,pan] of Object.entries(pans)){
        let input=this.input;
        if(ctx.createStereoPanner){
          input=ctx.createStereoPanner();
          input.pan.value=pan;
          input.connect(this.input);
        }
        this.channels[name]={ctx,input,waves:name==='cello'?{violin:this.waves.cello}:this.waves};
      }
    }
    tone(id,midi,t,length,volume){
      super.tone.call(this.channels?.[id]||this,id==='cello'?'violin':id,midi,t,length,volume);
    }
    note(n,t){
      const {midi,lane,chapter,chord,minor}=n;
      const length=Math.max(.07,n.duration);
      this.root=chord;this.minor=minor;
      if(chapter===6){
        this.lastPiano=midi;
        this.tone('piano',midi,t,length*.99,n.hit ? .198 : .173);
        return;
      }
      const reply=lane===chapter&&chapter<4&&n.owner==='friend';
      const performer=reply?lane+1:lane;
      const instrument=performer===0&&n.key>=2?'ivory':names[performer];
      const volume=reply&&lane===0 ? .159 : levels[performer];
      const transposition=reply?[0,-12,12,12][lane]:0;
      const emphasis=(n.main?1:.82)*(n.hit?1.07:1)*(chapter>=3 ? .91 : 1);
      const touch=n.owner==='friend' ? .92+.016*Math.min(n.friendLevel||0,5) : 1;
      this.tone(instrument,midi+transposition,t,length*(performer===3 ? .82 : .97),volume*emphasis*touch);
      if(lane!==0||!n.main||!n.key)return;
      const [a,b]=voices(midi,chord,minor);
      if(a===undefined)return;
      const level=chapter<2 ? .081 : .052;
      // Use block chords for the fast figures so a rolled chord never
      // competes with the six written attacks in two beats.
      if(n.key>=3&&length>=.6){
        const step=Math.min(length,1.5)/4;
        const top=midi+(midi<=62?12:-12);
        for(const [index,pitch] of [a,b,top].entries()){
          const offset=(index+1)*step;
          this.tone('ivory',pitch,t+offset,Math.min(step*1.47,length-offset),level*(1-.12*index));
        }
      }else{
        this.tone('piano',a,t,length*.84,level);
        if(n.key>=2)this.tone('piano',b,t,length*.79,level*.79);
      }
    }
    accent(n,t){
      // Even a late hit gets an immediate response, never a second lead note.
      this.tone('bell',n.midi+(n.midi>74?-12:12),t,Math.min(.16,n.duration*.56),
        n.chapter===6 ? .021 : n.lane===0 ? .049 : .034);
      for(const linked of n.group||[]){
        if(linked===n)continue;
        this.tone('bell',linked.midi+(linked.midi>74?-12:12),
          Math.max(t,linked.time),Math.min(.135,linked.duration*.5),.016);
      }
    }
    pulse(beatIndex,t,chapter){
      if(chapter===6)return;
      const ctx=this.ctx,source=ctx.createBufferSource(),amp=ctx.createGain();
      source.buffer=this.knock;
      source.playbackRate.value=beatIndex%2===0 ? .94 : 1.19;
      amp.gain.value=beatIndex%4===0 ? .083 : beatIndex%2===0 ? .062 : .045;
      source.connect(amp);amp.connect(this.input);
      source.onended=()=>{source.disconnect();amp.disconnect()};
      source.start(Math.max(ctx.currentTime,t));
    }
    cue(kind,t){
      const root=60+((this.root??48)%12);
      const third=this.minor?3:4;
      const phrase=kind==='recruit'?[0,7,third]:kind==='invite'?[0,third,7,12]:[third,7];
      const gap=kind==='invite' ? .12 : .082;
      phrase.forEach((d,i)=>this.tone('bell',root+d,t+gap*i,i===phrase.length-1 ? .36 : .14,i ? .045 : .039));
    }
    ending(t){
      // The last piano key melts into a soft, unmodulated monitor tone.
      const ctx=this.ctx,osc=ctx.createOscillator(),amp=ctx.createGain();
      const start=Math.max(ctx.currentTime,t);
      osc.type='sine';
      osc.frequency.value=440*2**(((this.lastPiano??60)+12-69)/12);
      amp.gain.setValueAtTime(0,start);
      amp.gain.linearRampToValueAtTime(.066,start+.62);
      amp.gain.setValueAtTime(.066,start+2.32);
      amp.gain.exponentialRampToValueAtTime(.0001,start+4);
      osc.connect(amp);amp.connect(this.input);
      osc.onended=()=>{osc.disconnect();amp.disconnect()};
      osc.start(start);osc.stop(start+4.01);
    }
  };
})();
