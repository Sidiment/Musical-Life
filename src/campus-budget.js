// Eight-beat estimates for the campus playtest. These never affect game rewards.
globalThis.CampusBudget=(()=>{
  'use strict';
  const empty=()=>({base:0,fast:0,sync:0,change:0,coord:0,hold:0,novel:0,combo:0});
  const division=code=>'36xtr'.includes(code)?3:'248&ab.s'.includes(code)?2:0;

  function measure(cells,plan,interval,seen){
    const parts=empty();
    let pattern='',previous=0,lastLane=-1,lastTick=0;
    for(const [b,cell] of cells.entries()){
      // A ringing note requires one tap in this build. A held button, chords,
      // long jumps and simultaneous gestures remain zero until playable.
      const code=cell.code==='~'?'1':cell.code;
      pattern+=code;
      // Charge once for a displaced rhythm figure, never for ordinary fast subdivisions.
      if('&ab.tsr'.includes(code))parts.sync+=.5;
      const current=division(code);
      if(previous&&current&&previous!==current)parts.change++;
      previous=current;
      for(const i of cell.hand){
        const lane=CampusChart.laneAt(plan.edition,plan.index,b,cell.grid,i);
        // All two-beat campus grids divide 24. Integer ticks keep the exact
        // 250 ms boundary stable, even across figures with different grids.
        const tick=b*24+i*24/cell.grid;
        if(lane===lastLane&&(tick-lastTick)*interval<12*.25)parts.fast+=.5;
        parts.base++;
        lastLane=lane;lastTick=tick;
      }
    }
    if(parts.base&&!seen.has(pattern))parts.novel=1;
    const score=Object.values(parts).reduce((a,v)=>a+v,0);
    return {score,parts,pattern};
  }

  function evaluate(plan,interval,seen=new Set()){
    // Partial event phrases and full rests cannot be compared to an eight-beat chart.
    if(['intro','encore','outro','rest'].includes(plan.mode))
      return {raw:0,partner:0,hero:0,score:0,parts:empty(),pattern:'----'};
    const {edition,index,style,mode,offset,music}=plan;
    const actual=measure(music.cells,plan,interval,seen);
    let raw=actual.score,afterPartner=actual.score;
    if(music.assists||music.links){
      // Rebuild the original *playable* score. The complete written part
      // includes accompaniment that was never offered to the player.
      const original=CampusChart.phrase(edition,index,0,false,style||mode,offset);
      raw=measure(original.cells,plan,interval,seen).score;
      // 阿澈 has first pick. Restoring the separate doubling group leaves
      // the exact intermediate chart, including any changed rhythmic transitions.
      if(music.links){
        const beforeDouble=music.cells.map((cell,b)=>cell.double.length?original.cells[b]:cell);
        afterPartner=measure(beforeDouble,plan,interval,seen).score;
      }
    }
    // Compare all three states against the same playing history.
    if(actual.parts.base)seen.add(actual.pattern);
    return {raw,partner:raw-afterPartner,hero:afterPartner-actual.score,...actual};
  }
  return {evaluate};
})();
