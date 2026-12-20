// The sky is drawn at the same scale as the players. The camera pulls back
// from a single blue world into the arms of a spiral galaxy.
globalThis.BandSky=(()=>{
  const canvas=document.getElementById('sky'),g=canvas.getContext('2d');
  const slow=matchMedia('(prefers-reduced-motion: reduce)');
  let w=0,h=0,prev=-100,nebula,earth,moon,rings,shown=false;
  const clamp=x=>Math.max(0,Math.min(1,x));
  const rand=k=>{const p=Math.sin(k*175.57+132.71)*41973.13;return p-Math.floor(p)};
  function cloud(x,y){
    const a=Math.floor(x),b=Math.floor(y),dx=x-a,dy=y-b;
    const i=a*711+b;
    return (rand(i)*(1-dx)+rand(i+711)*dx)*(1-dy)+(rand(i+1)*(1-dx)+rand(i+712)*dx)*dy;
  }
  function surface(n,m){
    const s=document.createElement('canvas');s.width=n;s.height=m;return s;
  }
  function planet(r,colors,sea){
    const s=surface(2*r+2,2*r+2),c=s.getContext('2d');
    for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
      const x=i/r,y=j/r,rho=x*x+y*y;if(rho>1)continue;
      const z=Math.sqrt(1-rho),nx=Math.atan2(x,z),ny=Math.asin(y);
      const brush=cloud(4*nx+1.6*ny,ny*6)+cloud(nx*11,ny*17)*.47+cloud(33*nx,ny*31)*.29;
      const light=(.32+x*.72-y*.81-z*.19)*.76;
      const wisps=cloud(nx*4+ny,ny*13+Math.sin(nx*2)*1.9)+.5*cloud(nx*8,ny*35);
      let col=colors[Math.floor(clamp(light*.64+brush*.24)*5)];
      if(sea&&brush>1.01)col=['#162451','#21386a','#285182','#287c95','#72d8be','#b7f7c8'][Math.floor(clamp(light+.35)*5)];
      if(sea&&wisps>1.035)col=['#262d66','#294678','#5168b4','#7d9ae9','#a6d3fe','#fff3f7'][Math.floor(clamp(light+.42)*5)];
      if(rho>.92&&light>.17)col=light>.63?'#fff7d6':colors[5];
      c.fillStyle=col;c.fillRect(r+i,r+j,1,1);
    }
    return s;
  }
  function paint(){
    nebula=surface(w,h);const c=nebula.getContext('2d');
    const bands=['#070c23','#0b1032','#0f1541','#191b51','#2c2363','#472f7a','#553f92','#814e9f','#a66bb2','#f59ac3','#fbcab5'];
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const X=x/w,Y=y/h;
      const lane=Y-.59+X*.33+.06*Math.cos(4.3*X);
      const brush=cloud(X*5,Y*7)*.65+cloud(X*12,Y*22)*.28+cloud(X*40,Y*58)*.18;
      const streak=Math.exp(-Math.abs(lane+brush*.2-.09)*9);
      const depth=clamp(.04+brush*.12+streak*(brush*1.26-.04)+Y*.19-.16*Math.max(0,Y-.6));
      c.fillStyle=bands[Math.floor(depth*10)];c.fillRect(x,y,1,1);
    }
    earth=planet(64,['#12173b','#17265c','#234683','#3573bf','#4aaff7','#c8faff'],true);
    moon=planet(22,['#312452','#62397d','#9d558f','#e28492','#ffb586','#fff1ba'],false);
    rings=planet(10,['#31204c','#45326a','#634a99','#9a6de0','#d898f1','#fff1cf'],false);
  }
  function halo(x,y,r,clr){
    const b=g.createRadialGradient(x,y,0,x,y,r);b.addColorStop(0,clr);b.addColorStop(1,clr.slice(0,7)+'00');
    g.fillStyle=b;g.fillRect(x-r,y-r,2*r,2*r);
  }
  function render(ms,r){
    if(!r||r.at<9||r.at>10){
      if(shown){g.clearRect(0,0,w,h);shown=false}
      return;
    }
    if(ms-prev<50)return;
    prev=ms;shown=true;
    const width=Math.max(130,Math.round(canvas.clientWidth/2.2)),height=Math.round(canvas.clientHeight/2.2);
    if(width!==w||height!==h){
      w=canvas.width=width;h=canvas.height=height;
      g.imageSmoothingEnabled=false;paint();
    }
    const goodbye=r.at===10,sun=goodbye?1-.21*r.farewell:clamp(.03+r.earned/2.4e8+r.starlight+.033*r.coda);
    const pull=goodbye?1:clamp(.12*sun+r.lesson*.13+r.coda/48);
    const t=slow.matches?0:ms/1000,cx=w*.5,cy=h*.39;
    g.globalAlpha=1;g.drawImage(nebula,0,0);
    halo(w*.81,h*.24,58,'#8045e28b');
    for(let i=0;i<440;i++){
      g.fillStyle=i%4?'#affafa':'#fff2b5';
      g.globalAlpha=.37+.31*Math.sin(i*3.83+t*.86);
      const x=Math.floor(w*rand(i)),y=Math.floor(h*rand(i+505));
      g.fillRect(x,y,1,1);
      if(i%43===0){g.fillRect(x-1,y,3,1);g.fillRect(x,y-1,1,3)}
    }
    const ex=Math.round(w*(.01+pull*.15)),ey=Math.round(h*(.69-pull*.46)),er=Math.round(w*(.4-.32*pull));
    g.globalAlpha=.93;halo(ex,ey,er*1.39,'#4faeffcd');g.drawImage(earth,ex-er,ey-er,er*2,er*2);
    const mx=Math.round(w*(.9-.11*pull)),my=Math.round(h*(.15+.47*pull)),mr=Math.round(w*(.07+.05*pull));
    halo(mx,my,mr*2,'#fe7576bb');g.drawImage(moon,mx-mr,my-mr,mr*2,mr*2);
    g.save();g.translate(mx,my);g.rotate(-.34);g.lineWidth=1.5;g.strokeStyle='#fedca4bf';g.beginPath();g.ellipse(0,0,mr*1.7,mr*.32,0,-.25,Math.PI+.25);g.stroke();g.restore();
    g.drawImage(rings,Math.round(.75*w),Math.round(h*.12),11,11);
    g.globalAlpha=.45+sun*.48;
    halo(cx,cy,w*(.12+.39*sun),'#a65afaad');halo(cx,cy,w*(.07+.088*sun),'#ffe6b490');
    for(let i=0;i<100+Math.round(1850*sun);i++){
      const f=rand(i+2222)**1.4,rad=(.018+f)*w*(.14+.62*sun);
      const a=f*9+(i%3)*2.0944+(rand(i)-.5)*(.73+.32*f)-t*.05;
      const x=rad*Math.cos(a),y=rad*Math.sin(a)*.55+(rand(i+880)-.5)*w*.053;
      g.globalAlpha=.57+.34*Math.sin(1.4*t+2*i);
      g.fillStyle=f<.14?'#fff8dd':['#ffb286','#fffacf','#9bdfff','#bdabff','#f3acdd'][i%5];
      const u=Math.round(cx+x*.92+y*.38),v=Math.round(cy+y*.92-x*.38);
      g.fillRect(u,v,1,1);
      if(i%72===0){g.fillRect(u-1,v,3,1);g.fillRect(u,v-1,1,3)}
    }
    g.globalAlpha=1;
    if(goodbye){g.fillStyle='rgba(5,6,29,'+r.farewell*.125+')';g.fillRect(0,0,w,h)}
  }
  return {render};
})();
