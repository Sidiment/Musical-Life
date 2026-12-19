// Behind the band. Everything uses musical time, so a paused performance holds its pose.
globalThis.StellarEncore=(()=>{
  'use strict';
  const palettes=[
    ['#31214f','#ffdb84','#ffab74','#fff1bf'],
    ['#201951','#ffd068','#ff7299','#65edd8'],
    ['#281139','#ffb559','#ef608f','#ffc98a'],
    ['#20134e','#fff391','#a285ff','#ff879c'],
    ['#122853','#88fff0','#7acaff','#db9cff']
  ];
  const {round,sin,cos,PI}=Math;
  const clamp=t=>Math.max(0,Math.min(1,t));
  const ease=t=>clamp(t)**2*(3-2*clamp(t));
  function garland(g,w,h,time,p,lit){
    const n=Math.max(6,round(w/17));
    const cord=x=>round(h*(.102+.079*sin(PI*x/w)**2)+sin(time*.83+5*x/w));
    g.fillStyle='#472539';
    for(let x=0;x<w;x++)g.fillRect(x,cord(x),1,2);
    for(let i=0;i<n;i++){
      const x=round(w*(i+.5)/n),y=cord(x)+1;
      // A two-tone pennant between each pair of lamps.
      for(let j=0;j<5;j++){
        g.fillStyle='#572449';
        g.fillRect(x-5+j,y+2*j+2,11-2*j,2);
        g.fillStyle=p[1+i%3];
        g.fillRect(x-5+j,y+2*j,11-2*j,2);
        g.fillStyle='#fff7c875';
        g.fillRect(x-5+j,y+2*j,1,2);
      }
      const a=round(w*i/n),b=cord(a)+2;
      g.fillStyle=lit?'#ffce5855':'#ffce5825';g.fillRect(a-4,b-2,9,9);
      g.fillStyle='#ffb245';g.fillRect(a-2,b,5,5);
      g.fillStyle=lit?'#ffffdf':'#ffdf84';g.fillRect(a-1,b,3,4);
    }
  }
  function burst(g,x,y,r,age,color){
    const alpha=g.globalAlpha;
    g.globalAlpha=alpha*(1-ease((age-.5)*2));
    for(let i=0;i<24;i++){
      const a=i*PI/12,dist=(1-(1-age)**3)*r*(i%2?1:.67);
      const u=sin(a)*dist,v=cos(a)*dist;
      g.fillStyle=color;
      g.fillRect(round(x+.83*u),round(y+.83*v),1,1);
      g.fillRect(round(x+u),round(y+v),2,2);
      g.fillStyle='#ffffcd';g.fillRect(round(x+u),round(y+v),1,1);
    }
    g.globalAlpha=alpha;
  }
  return class StellarEncore{
    constructor(canvas){
      this.canvas=canvas;
      this.g=canvas.getContext('2d');
      this.reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
      this.clear();
    }
    clear(){
      if(this.active)this.g.clearRect(0,0,this.canvas.width,this.canvas.height);
      this.active=false;this.jets=[];this.hits=0;this.time=-1;
    }
    frame(ms,run,layout){
      const phase=run?.eventPhase,p=palettes[run?.chapter];
      if(!phase||!p||!layout?.w||!layout.h||run.trace){
        if(this.active)this.clear();
        return;
      }
      const {canvas,g}=this,c=run.chapter,live=phase==='encore';
      const t=(live?8:phase==='outro'?16:0)+run.eventBeat,hits=run.eventHits||0;
      const reduced=this.reduced?.matches;
      if(t<this.time||this.chapter!==c||hits<this.hits)this.clear();
      // Low-resolution buffer for crisp square pixels, even on high-DPI phones.
      const k=Math.max(1.5,Math.min(layout.w,layout.h)/200,layout.w/520);
      const w=round(layout.w/k),h=round(layout.h/k),feet=layout.feet/k;
      const resize=canvas.width!==w||canvas.height!==h;
      if(!resize&&this.active&&hits===this.hits&&t===this.time)return;
      if(resize){canvas.width=w;canvas.height=h}
      else g.clearRect(0,0,w,h);
      if(live&&hits>this.hits&&!reduced){
        this.jets.push({born:t,index:hits});
        if(this.jets.length>6)this.jets.shift();
      }
      this.active=true;this.chapter=c;this.hits=hits;this.time=t;
      const time=reduced?10:t;
      const alpha=ease(t/3)*ease((24-t)/5);
      const power=ease((t-6)/2)*ease((20-t)/4);
      g.globalAlpha=alpha;
      const sky=g.createLinearGradient(0,0,0,feet);
      sky.addColorStop(0,p[0]+(c===1?'ef':'98'));
      sky.addColorStop(.57,p[0]+(c===1?'ab':'55'));
      sky.addColorStop(1,p[2]+'20');
      g.fillStyle=sky;g.fillRect(0,0,w,feet);
      // A warm shaft of window light, concert spots or a curtain of polar light.
      const lights=[1,2,2,4,0][c];
      for(let i=0;i<lights;i++){
        const side=i%2?1:-1;
        const x=w*(.5+side*(i<2?.46:.26));
        const to=w*(c===0?.5:.5+side*(.16+.12*sin(time*.65+(i<2?0:PI)))),r=w*(.12+.1*power);
        const beam=g.createLinearGradient(0,0,0,feet);
        const tint=p[side>0?1:2];
        beam.addColorStop(0,tint+(c===0?'00':'8c'));
        beam.addColorStop(.7,tint+'22');beam.addColorStop(1,tint+'50');
        g.fillStyle=beam;g.beginPath();g.moveTo(x,0);g.lineTo(to-r,feet);
        g.lineTo(to+r,feet);g.closePath();g.fill();
      }
      if(c===4){
        const aurora=g.createLinearGradient(0,0,0,h*.41);
        aurora.addColorStop(0,p[3]+'00');aurora.addColorStop(.57,p[2]+'5c');
        aurora.addColorStop(1,p[1]+'a8');g.fillStyle=aurora;
        for(let x=0;x<w;x+=2){
          const y=h*(.26+.086*sin(x/w*7+time*.45)+.026*sin(x/w*14-time*.34));
          g.fillRect(x,0,2,round(y+sin(x)*3));
        }
      }
      if(c===1)garland(g,w,h,time,p,power>.5);
      const size=Math.min(w,h);
      if(c===1||c===3||c===4){
        g.globalAlpha=alpha*power;
        for(let i=0;i<3;i++){
          const age=(time/2.6+i/3)%1;
          burst(g,w*[.16,.84,.5][i],h*(i===2?.255:.36)+age*age*size*.05,
            size*(.11+.045*clamp(hits/16)),age,p[i+1]);
        }
      }
      g.globalAlpha=alpha*(.52+power*.43);
      for(let i=0;i<Math.min(100,w*.32);i++){
        const x=round(w*((i*.618)%1)+sin(time*.8+i)*6),y=round(feet*((i*.37+time*(.032+.006*(i%5)))%1));
        g.fillStyle=p[1+i%3];
        if(c===1||c===3)g.fillRect(x,y,1+round(1+sin(i+time*2)),2);
        else{
          g.fillRect(x,y,1,1);
          if(i%4===0){g.fillRect(x-1,y,3,1);g.fillRect(x,y-1,1,3)}
        }
      }
      // Each tap throws a small spray from alternating wings, away from the keys.
      for(const jet of this.jets){
        const age=t-jet.born;
        if(age>=1.6)continue;
        g.globalAlpha=1-ease(age/1.6);
        const side=jet.index%2;
        for(let j=0;j<9;j++){
          const x=size*(.035+age*.024*j),y=feet-size*age*(.5+.06*sin(j*4+jet.index)-.21*age);
          g.fillStyle=p[1+j%3];
          g.fillRect(round(side?w-x:x),round(y),2,3);
        }
      }
      g.globalAlpha=1;
    }
  };
})();
