// The conductor's hand. The same nodes drive drawing, touch hits and keyboard steps.
globalThis.StellarTrace=(()=>{
  'use strict';
  const TAU=2*Math.PI;
  const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v));
  const mix=(a,b,u)=>a+(b-a)*u;
  const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
  const gold='#ffd66e',cream='#fffadb',mint='#89fce7';
  const marks=['#ffe278','#98ffe0','#ff9872','#ffadde','#ad9aff'];
  // Learn the actual route in order. Each rehearsal begins at the same star.
  const star=[0,2,4,1,3,0].map(n=>[Math.sin(n*TAU/5),-Math.cos(n*TAU/5)]);
  const shapes={
    arc:[[-1,.60],[0,-.72],[1,.60]],
    wave:[[-1,0],[-.5,-.64],[0,0],[.5,.64],[1,0]],
    triangle:[[-.93,.75],[0,-.90],[.93,.75],[-.93,.75]],
    starLine:star.slice(0,2),
    starTurn:star.slice(0,3),
    starHalf:star.slice(0,4),
    star
  };
  function pixelStar(g,x,y,r,color){
    const p=Math.max(1,Math.round(r*.27));
    const a=Math.round(x-p*.5),b=Math.round(y-p*.5),q=Math.ceil(r-p*.5);
    g.fillStyle=color;
    if(r<2){g.fillRect(a,b,p,p);return}
    g.fillRect(a-q,b,2*q+p,p);
    g.fillRect(a,b-q,p,2*q+p);
    if(r>=5)g.fillRect(a-p,b-p,p*3,p*3);
  }
  function glow(g,x,y,r,color){
    const f=g.createRadialGradient(x,y,0,x,y,r);
    f.addColorStop(0,color);f.addColorStop(1,color+'00');
    g.fillStyle=f;g.fillRect(x-r,y-r,r*2,r*2);
  }
  function ring(g,x,y,r,color,width=1){
    g.beginPath();g.arc(x,y,r,0,TAU);
    g.lineWidth=width;g.strokeStyle=color;g.stroke();
  }
  function beam(g,points,color,width){
    g.beginPath();
    for(const {x,y} of points)g.lineTo(x,y);
    g.lineWidth=width;g.strokeStyle=color;g.stroke();
  }
  // A fast swipe may have no sample inside a star. Take the segment up to its
  // closest point, then test only the remaining portion against the next star.
  function nearest(a,b,p){
    const x=b.x-a.x,y=b.y-a.y,d=x*x+y*y;
    const u=d?clamp(((p.x-a.x)*x+(p.y-a.y)*y)/d):0;
    return {x:a.x+x*u,y:a.y+y*u};
  }
  return class StellarTrace{
    constructor(canvas,onNode=()=>{},onDone=()=>{}){
      this.canvas=canvas;this.g=canvas.getContext('2d');
      this.onNode=onNode;this.onDone=onDone;
      this.pointer=null;this.points=[];this.index=0;this.active=false;
      this.kind=null;this.clock=0;
      this.reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
      canvas.style.touchAction='none';
      canvas.addEventListener('pointerdown',e=>{
        if(!this.active||this.pointer!==null||e.button!==0)return;
        e.preventDefault();
        this.pointer=e.pointerId;
        if(canvas.hasPointerCapture?.(e.pointerId)===false){
          try{canvas.setPointerCapture(e.pointerId)}catch{}
        }
        this.move(e);
      });
      canvas.addEventListener('pointermove',e=>{
        if(e.pointerId!==this.pointer)return;
        for(const sample of e.getCoalescedEvents?.()||[])this.move(sample);
        this.move(e);
      });
      for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{
        if(e.pointerId!==this.pointer)return;
        if(event==='pointerup')this.move(e);
        this.release();
      });
      // Assistive technology can send a click without a preceding pointer.
      canvas.addEventListener('click',e=>{if(e.detail===0)this.step()});
      this.observer=new ResizeObserver(()=>{if(this.kind)this.resize()});
      this.observer.observe(canvas);
    }
    release(){
      const id=this.pointer;
      this.pointer=null;this.tip=null;
      if(id!==null&&this.canvas.hasPointerCapture?.(id))this.canvas.releasePointerCapture(id);
    }
    start(kind){
      if(!Object.hasOwn(shapes,kind))throw new Error('Unknown constellation: '+kind);
      this.stop();this.kind=kind;this.active=true;
      this.bursts=[];this.trail=[];this.clock=0;this.last=null;this.guideAt=0;
      this.resize();this.frame();
    }
    stop(){
      this.release();this.active=false;this.kind=null;
      this.points=[];this.index=0;
      this.g.clearRect(0,0,this.canvas.width,this.canvas.height);
    }
    resize(){
      const c=this.canvas,w=c.clientWidth,h=c.clientHeight;
      if(!w||!h)return;
      const ratio=Math.min(2,window.devicePixelRatio||1);
      c.width=Math.round(w*ratio);c.height=Math.round(h*ratio);
      this.g.setTransform(ratio,0,0,ratio,0,0);
      this.g.lineCap='round';this.g.lineJoin='round';
      this.w=w;this.h=h;
      this.cx=w*.5;this.cy=h*.422;
      this.sy=Math.min(w*.372,h*.232);
      this.sx=Math.min(w*.375,h*(this.kind.startsWith('star') ? .257 : .44));
      this.scale=clamp(Math.min(w,h)/395,.71,1.44);
      this.points=shapes[this.kind].map(([x,y])=>({x:this.cx+x*this.sx,y:this.cy+y*this.sy}));
      const gap=Math.min(...this.points.slice(1).map((b,i)=>dist(this.points[i],b)));
      this.radius=clamp(44*this.scale,24,gap*.47);
      this.closed=['triangle','star'].includes(this.kind);
      this.trail=[];this.tip=null;
      this.lines=this.points.slice(1).map((b,i)=>{
        const a=this.points[i],s=Math.ceil(dist(a,b)/4);
        return Array.from({length:s+1},(_,k)=>{
          const u=k/s,x=mix(a.x,b.x,u);
          let y=mix(a.y,b.y,u);
          if(this.kind==='arc')y=this.cy+this.sy*(1.32*(i+u-1)**2-.72);
          if(this.kind==='wave')y=this.cy-this.sy*.64*Math.sin((i+u)*Math.PI/2);
          return {x,y};
        });
      });
      const sky=this.g.createLinearGradient(0,0,0,h*.84);
      for(const [s,col] of [[0,'#110e3399'],[.32,'#121035c2'],[.65,'#211644b0'],[.84,'#25154459'],[1,'#100b2700']])
        sky.addColorStop(s,col);
      this.sky=sky;
    }
    move(e){
      if(!this.active||this.pointer!==e.pointerId||!this.points.length)return;
      const box=this.canvas.getBoundingClientRect();
      if(!box.width||!box.height)return;
      const b={x:(e.clientX-box.left)*this.w/box.width,y:(e.clientY-box.top)*this.h/box.height,t:this.clock};
      let a=this.tip||b;
      if(!this.tip||dist(this.tip,b)>2){
        if(!this.tip)b.begin=true;
        this.trail.push(b);
        if(this.trail.length>56)this.trail.shift();
      }
      this.tip=b;
      while(this.active&&this.pointer===e.pointerId){
        const p=this.points[this.index],candidate=nearest(a,b,p);
        if(dist(candidate,p)>this.radius)break;
        this.step();a=candidate;
      }
    }
    step(){
      if(!this.active||!this.points.length)return false;
      const n=this.index++,kind=this.kind,last=this.index===this.points.length;
      this.guideAt=this.clock;
      this.bursts.push({at:this.clock,n});
      if(last){
        this.active=false;this.release();
        this.bursts.push({at:this.clock,n:-1});
      }
      this.onNode(n,kind);
      if(last)this.onDone(kind);
      return true;
    }
    frame(ms){
      if(!this.kind||!this.points.length)return;
      if(Number.isFinite(ms)){
        if(this.last!==null)this.clock+=clamp((ms-this.last)/1000,0,.1);
        this.last=ms;
      }
      const g=this.g,t=this.reduced?.matches?0:this.clock;
      const w=this.w,h=this.h,s=this.scale;
      g.clearRect(0,0,w,h);g.save();g.fillStyle=this.sky;
      g.fillRect(0,0,w,h*.84);
      g.globalAlpha=.26;glow(g,this.cx,this.cy,this.sx*1.45,'#8856ee');
      for(let i=1;i<=118;i++){
        const y=(i*.8191%1)*h*.74;
        g.globalAlpha=(.54+.31*Math.cos(i*7.91+t*2.4))*clamp((h*.74-y)/(h*.16));
        pixelStar(g,(i*.61803%1)*w,y,i%11?1:3.2*s,i%3?'#b5b8ff':'#fff3cf');
      }
      if(this.kind==='star'){
        const r=Math.min(this.sx,this.sy);
        g.globalAlpha=.3;ring(g,this.cx,this.cy,r*1.13,'#b3a7f9');
        ring(g,this.cx,this.cy,r*1.20,'#c1abed');
        for(let i=0;i<40;i++){
          const u=TAU*i/40+t*.015;
          g.globalAlpha=i%5 ? .48 : .8;
          pixelStar(g,this.cx+r*1.13*Math.sin(u),this.cy-r*1.13*Math.cos(u),i%5?1.8:4*s,'#ffdd94');
        }
      }
      g.globalAlpha=1;
      this.paths(g,t,s);
      this.stars(g,t,s);
      if(!this.reduced?.matches)this.effects(g,s);
      g.restore();
    }
    paths(g,t,s){
      const first=this.index===0,next=Math.max(0,this.index-1);
      for(const [i,line] of this.lines.entries()){
        const done=i<next,guide=i===next;
        if(done)continue;
        beam(g,line,'#180d397a',6*s);
        g.setLineDash([2*s,8*s]);
        beam(g,line,guide?gold:'#cad4ffbc',guide?3*s:2.1*s);
        g.setLineDash([]);
      }
      for(const line of this.lines.slice(0,next)){
        beam(g,line,'#6832677d',13*s);beam(g,line,'#fac05475',7*s);
        beam(g,line,gold,3.4*s);beam(g,line,cream,1.5*s);
      }
      if(!this.active)return;
      const path=this.lines[next];
      // Guide the hand *towards* the first unlit star, then along the score.
      const phase=this.reduced?.matches ? .52 : ((t-this.guideAt)*.9)%1;
      const f=first ? .55*(1-phase) : .10+.8*phase;
      const k=Math.round(f*(path.length-1)),dir=first?-1:1;
      const p=path[k],a=path[clamp(k-dir*2,0,path.length-1)],b=path[clamp(k+dir*2,0,path.length-1)];
      const angle=Math.atan2(b.y-a.y,b.x-a.x);
      g.save();g.translate(p.x,p.y);g.rotate(angle);
      g.globalAlpha=.8;glow(g,0,0,s*19,'#ffc445');
      const arrow=[{x:-6*s,y:-6*s},{x:0,y:0},{x:-6*s,y:6*s}];
      beam(g,arrow,'#803755',6*s);beam(g,arrow,'#fff4b6',3.4*s);
      g.restore();
    }
    stars(g,t,s){
      const count=this.points.length-(this.closed?1:0);
      for(let i=0;i<count;i++){
        const {x,y}=this.points[i],active=this.active&&this.index%count===i;
        const lit=i<this.index,accent=active||!this.active;
        const color=accent?gold:lit?mint:'#aca9ee';
        const pulse=.5+.5*Math.cos(t*TAU*1.15),r=(active?17:lit?12:10)*s;
        g.globalAlpha=accent ? .88 : lit ? .75 : .6;
        glow(g,x,y,r*(accent?3.8:3.2),color);
        g.globalAlpha=1;
        if(active){
          g.globalAlpha=.5+.4*pulse;
          ring(g,x,y,(25+5*pulse)*s,gold,1.4*s);
          g.globalAlpha=1;
          for(let k=0;k<4;k++){
            const a=TAU*(k+.5)/4;
            pixelStar(g,x+(26+5*pulse)*s*Math.cos(a),y+(26+5*pulse)*s*Math.sin(a),3.2*s,cream);
          }
        }
        g.fillStyle=accent?'#844038':lit?'#23425a':'#211c49';
        g.beginPath();g.arc(x,y,r,0,TAU);g.fill();
        ring(g,x,y,r,color,2*s);
        if(accent||lit){
          pixelStar(g,x,y,r*(1.24+.12*pulse),color);
          pixelStar(g,x,y,r*.68,cream);
        }else pixelStar(g,x,y,r*.63,'#ddd6ff');
      }
    }
    effects(g,s){
      const now=this.clock;
      this.trail=this.trail.filter(p=>now-p.t<.36);
      for(let i=1;i<this.trail.length;i++){
        const p=this.trail[i];
        if(p.begin)continue;
        g.globalAlpha=1-(now-p.t)/.36;
        beam(g,[this.trail[i-1],p],'#a78aff97',s*8);
        beam(g,[this.trail[i-1],p],cream,s*2.4);
      }
      if(this.tip){
        glow(g,this.tip.x,this.tip.y,24*s,gold);
        pixelStar(g,this.tip.x,this.tip.y,10*s,cream);
      }
      const star=this.kind==='star';
      this.bursts=this.bursts.filter(({at,n})=>now-at<(n===-1?2:.84));
      for(const {at,n} of this.bursts){
        const end=n===-1;
        const {x,y}=end?{x:this.cx,y:this.cy}:this.points[n];
        const age=(now-at)/(end?2:.84),fade=(1-age)**2;
        const reach=end?this.sy*(star?1.47:1.12):64*s;
        const energy=1-(1-age)**3;
        const color=end?gold:marks[n%5];
        g.globalAlpha=fade;
        glow(g,x,y,reach*(1-.64*age),color);
        ring(g,x,y,reach*energy,color,1+s*2*fade);
        if(end){
          const r=reach*(.7+.22*energy);
          for(let k=0;k<28;k++){
            const a=TAU*k/28+.26*age;
            const p=(k%2 ? .68 : 1)*r;
            const ray=g.createLinearGradient(x,y,x+p*Math.cos(a),y+p*Math.sin(a));
            ray.addColorStop(0,cream);ray.addColorStop(1,gold+'00');
            g.fillStyle=ray;g.beginPath();g.moveTo(x,y);
            for(const v of [a-.035,a+.035])g.lineTo(x+p*Math.cos(v),y+p*Math.sin(v));
            g.fill();
          }
          pixelStar(g,x,y,38*s*fade,cream);
        }
        const qty=end?(star?110:65):22;
        for(let j=0;j<qty;j++){
          const a=TAU*.618*j+n*1.16;
          const d=reach*energy*(.49+(j*.293%1)*.8);
          g.globalAlpha=1-age*age;
          pixelStar(g,x+Math.cos(a)*d,y+Math.sin(a)*d+age*age*24*s,(j%4+1.5)*s*(1-.7*age),
            j%2?cream:end?marks[j%5]:color);
        }
      }
    }
  };
})();
