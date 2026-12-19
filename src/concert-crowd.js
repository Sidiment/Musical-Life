// The audience faces the piano. A listener keeps their place while others
// arrive and leave, so each change in the count is visible on the floor.
globalThis.ConcertCrowd=(()=>{
  'use strict';
  const ink='#1d1332';
  const styles=[
    ['#752f4a','#de5369','#ffadb1','#9b509c','#f795c4'],
    ['#2a2756','#484187','#8a8bea','#317799','#71e2d4'],
    ['#873545','#e6693d','#ffbf5e','#244982','#709edc'],
    ['#4e326f','#8454bb','#d49de6','#c84c74','#ff958a'],
    ['#333563','#91a0cc','#fff7ce','#764771','#f1c665'],
    ['#4b203c','#914156','#ff9363','#156f79','#81dbaf']
  ];
  let capacity=120;
  let width,height,seats;
  const arrivals=[],departures=[];

  function layout(w,h){
    width=w;height=h;
    const floor=h*.19;
    const rows=Math.max(1,Math.round(Math.sqrt(capacity*floor/w)));
    const cols=Math.ceil(capacity/rows),dx=w/cols,dy=floor/rows;
    const size=Math.min(dx/14,dy/15);
    // First listeners take places on opposite sides of the piano.
    const free=Array.from({length:cols},(_,i)=>i),order=[];
    while(free.length){
      const place=(.34+order.length*.382)%1*cols-.5;
      const next=free.reduce((a,b)=>Math.abs(a-place)<Math.abs(b-place)?a:b);
      order.push(free.splice(free.indexOf(next),1)[0]);
    }
    seats=Array.from({length:capacity},(_,i)=>{
      const row=Math.floor(i/cols),column=order[i%cols];
      const offset=(row%2?.16:-.16)+.065*Math.sin(i*19);
      const u=size*(1-.08*row/rows);
      return {x:(column+.5+offset)*dx,y:h-(row+1)*dy+u*(2.7+Math.sin(i*11.4)*.83),u};
    });
  }

  function listener(c,x,y,u,i,clap=false){
    const [shade,hair,shine,coat,scarf]=styles[(i*13%37)%styles.length];
    function pixel(a,b,w,h,color){
      const X=Math.round(x+a*u),Y=Math.round(y+b*u);
      c.fillStyle=color;
      c.fillRect(X,Y,Math.max(1,Math.round(x+(a+w)*u)-X),Math.max(1,Math.round(y+(b+h)*u)-Y));
    }
    pixel(-6,9,12,9,ink);
    pixel(-5,10,10,7,coat);
    pixel(-3,11,6,6,shade);
    pixel(-2,11,4,5,coat);
    pixel(-4,10,8,2,scarf);
    pixel(-4,12,2,2,scarf);
    if(clap){
      for(const a of [-7,4]){
        pixel(a,6,3,8,ink);
        pixel(a+1,7,1,3,'#ffcb98');
        pixel(a+1,10,1,4,coat);
      }
    }
    pixel(-3,0,6,11,ink);
    pixel(-5,1,10,9,ink);
    pixel(-6,3,12,5,ink);
    pixel(-5,3,10,5,shade);
    pixel(-4,2,8,7,shade);
    pixel(-3,1,6,5,hair);
    pixel(-4,2,8,3,hair);
    pixel(-2,1,4,1,shine);
    pixel(-4,3,2,1,shine);
    if(i%4===1){
      pixel(-2,-1,4,3,ink);
      pixel(-1,-1,2,2,hair);
    }else if(i%4===2){
      pixel(-5,0,10,3,ink);
      pixel(-4,1,8,3,coat);
      pixel(-5,3,10,1,scarf);
    }else if(i%4===3){
      for(const a of [-7,4]){
        pixel(a,6,3,6,ink);
        pixel(a+1,7,1,4,hair);
        pixel(a,6,3,1,scarf);
      }
    }
  }

  function draw(c,{w,h,t,beat,audience,reduced}){
    if(!w||!h)return;
    if(audience>capacity){
      capacity=Math.ceil(audience/60)*60;
      layout(w,h);
    }else if(width!==w||height!==h)layout(w,h);
    const count=Math.min(capacity,Math.max(0,Math.floor(audience)));
    while(arrivals.length<count)arrivals.push(t);
    while(arrivals.length>count){
      arrivals.pop();
      if(!reduced)departures.push({i:arrivals.length,time:t});
    }
    if(reduced)departures.length=0;
    c.save();
    c.beginPath();c.rect(0,.81*h,w,.19*h);c.clip();
    for(let i=count-1;i>=0;i--){
      const {x,y,u}=seats[i];
      const slide=reduced?0:Math.min(1,Math.max(0,1-(t-arrivals[i])/.34))**2;
      const bob=reduced?0:Math.max(0,Math.cos((beat-.03*(i%5))*Math.PI*2))*u*1.45;
      listener(c,x+(x-w/2)*slide*.16,y+(h-y+u)*slide-bob,u,i,bob>.5*u&&i%3===0);
    }
    for(let j=departures.length-1;j>=0;j--){
      const {i,time}=departures[j],slide=(t-time)/.38;
      if(slide>=1){departures.splice(j,1);continue;}
      const {x,y,u}=seats[i];
      listener(c,x+(x-w/2)*slide*.14,y+(h-y+u)*slide**2,u,i);
    }
    c.restore();
  }
  return {draw};
})();
