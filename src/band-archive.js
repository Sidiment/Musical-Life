// Keep each attempt separate. Storage is optional, exports work offline too.
globalThis.BandArchive=(()=>{
  const prefix='ml-tour-v1:',memory=new Map(),limit=48;
  let persistent=true;
  function scan(){
    try{
      for(let i=0;i<localStorage.length;i++){
        const k=localStorage.key(i);
        if(!k?.startsWith(prefix))continue;
        try{
          const row=JSON.parse(localStorage.getItem(k));
          if(row&&typeof row.id==='string'&&k===prefix+row.id&&Number.isFinite(row.when)&&BandRun.venues[row.at])
            memory.set(row.id,row);
        }catch{}
      }
    }catch{persistent=false}
  }
  function sorted(){return [...memory.values()].sort((a,b)=>b.when-a.when)}
  function save(row){
    memory.set(row.id,row);
    for(const old of sorted().slice(limit)){
      memory.delete(old.id);
      try{localStorage.removeItem(prefix+old.id)}catch{persistent=false}
    }
    try{
      localStorage.setItem(prefix+row.id,JSON.stringify(row));persistent=true;
    }catch{persistent=false}
  }
  const $=id=>document.getElementById(id);
  const pad=n=>String(n).padStart(2,'0');
  const date=when=>{const d=new Date(when);return pad(d.getMonth()+1)+'-'+pad(d.getDate())+' '+pad(d.getHours())+':'+pad(d.getMinutes())};
  function download(records){
    if(!records.length)return;
    const one=records.length===1,first=records[0];
    const title=one?BandRun.venues[first.at].name:'全部'+records.length+'场';
    const stamp=date(first.when).replace(/[: ]/g,'-')+'-'+pad(new Date(first.when).getSeconds());
    const name='星奏旅人-'+title+'-'+stamp+'.csv';
    const status=$('saveStatus');
    try{
      const blob=new Blob([BandReport.csv(records)],{type:'text/csv;charset=utf-8;'});
      const href=URL.createObjectURL(blob),a=document.createElement('a');
      a.href=href;a.download=name;
      $('records').appendChild(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(href),60000);
      status.textContent='已生成 '+title+' CSV，若浏览器打开预览，可用分享菜单存到文件。';
    }catch{status.textContent='导出失败，请在手机浏览器中重试。'}
  }
  function show(){
    const list=$('recordList'),rows=sorted();
    list.replaceChildren();
    $('saveStatus').textContent='';
    $('recordInfo').textContent=persistent?'最近 '+limit+' 场仅存本机。命中率按手弹音计算，CSV 含逐句数据。':'当前浏览器无法保留记录，请在关闭页面前导出。';
    $('allCsv').disabled=!rows.length;
    $('allCsv').onclick=()=>download(rows);
    for(const row of rows){
      const b=document.createElement('button'),info=document.createElement('span');
      const v=BandRun.venues[row.at];
      const head=document.createElement('b'),sub=document.createElement('small'),action=document.createElement('strong');
      head.textContent=v.name+' · '+row.reason;
      const seconds=Math.floor(row.seconds);
      const mark=row.accuracy==null?'':('　命中 '+row.accuracy+'%');
      sub.textContent=date(row.when)+'　'+Math.floor(seconds/60)+':'+pad(seconds%60)+mark;
      action.textContent='导出';
      info.append(head,sub);b.append(info,action);b.onclick=()=>download([row]);
      list.append(b);
    }
    list.scrollTop=0;
  }
  scan();
  return {save,show,get count(){return memory.size}};
})();
