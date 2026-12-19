// The report is built locally from closed phrases. Empty cells mean no sample.
globalThis.CampusReport=(()=>{
  'use strict';
  const round=x=>Math.round(100*x)/100;
  const mean=xs=>xs.length?round(xs.reduce((a,b)=>a+b,0)/xs.length):null;
  function summarize(rows){
    const sum=k=>rows.reduce((n,row)=>n+row[k],0);
    const hit=sum('hit'),miss=sum('miss'),wrong=sum('wrong'),valid=hit+miss+wrong;
    const timings=rows.flatMap(r=>r.offsets);
    return {hit,miss,wrong,valid,perfect:sum('perfect'),extra:sum('extra'),ignored:sum('ignored'),
      accuracy:valid?round(100*hit/valid):null,offset:mean(timings),error:mean(timings.map(Math.abs)),
      clean:rows.filter(r=>r.complete).length,points:sum('points')};
  }
  const header=['规则版本','场次','模式','状态','输入方式','全程序号','曲目','谱内句号','段落','再奏','阿澈等级','重奏',
    '每分钟拍数','节奏型编码','参考预算','无助力难度','阿澈减免','主角减免','手弹难度','基础落点','同键快按','反拍切分','节奏转换','协调','持续控制','首次组合','组合加成',
    '应按含保护','保护排除','有效应按','实际按下含空按和保护','每秒实际按下','命中','其中精准','错键','其中双键','漏拍','空按','命中率百分数',
    '命中平均偏差毫秒负早正晚','命中平均绝对偏差毫秒','命中偏差毫秒序列','手弹及接奏掌声','暂停或切后台','适合校准','判定窗正负毫秒',
    '手弹落点毫秒序列','应按琴键序列','逐音结果含偏差毫秒','本句无按键'];
  function csv(run,done){
    const mode=run.quick?'固定20句':'校园合奏',input=[...run.inputTypes].join('、')||'无输入';
    const lines=run.rec.rows.map(r=>{
      const b=r.budget,p=b.parts,m=summarize([r]),plan=run.plans[r.bar-1];
      const label=r.index<=CampusChart.lengths[r.edition]?r.index:(r.index-1)%CampusChart.lengths[r.edition]+1;
      return ['v0.2','S'+run.idTag,mode,done?'已完成':'中途',input,r.bar,CampusTrial.titles[r.edition],label,r.section,plan.echo?'是':'否',r.lv,r.power?'开':'关',
        round(60/run.interval),'谱 '+b.pattern,b.target,b.raw,b.partner,b.hero,b.score,p.base,p.fast,p.sync,p.change,p.coord,p.hold,p.novel,p.combo,
        r.taps,r.ignored,m.valid,r.presses,round(r.presses/r.seconds),r.hit,r.perfect,r.wrong,r.doubles,r.miss,r.extra,m.accuracy,
        m.offset,m.error,r.offsets.length?'['+r.offsets.join(' ')+']':'',r.points,r.paused?'是':'否',r.complete&&r.presses?'是':'否',r.windowMs??'',
        '['+r.details.map(n=>n.at).join(' ')+']',r.details.map(n=>'左右'[n.lane]).join(''),
        r.details.map(n=>n.result+(n.delta===undefined?'':n.delta>0?'+'+n.delta:n.delta)).join(' '),r.presses?'否':'是'];
    });
    const escape=v=>'"'+String(v??'').replaceAll('"','""')+'"';
    return '\uFEFF'+[header,...lines].map(line=>line.map(escape).join(',')).join('\r\n')+'\r\n';
  }
  return {summarize,csv};
})();
