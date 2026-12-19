// Only the offline test build loads this controller. No network or account required.
globalThis.CampusPanel=(()=>{
  'use strict';
  const $=id=>document.getElementById(id);
  const {summarize,csv}=CampusReport,{titles,sequence}=CampusTrial;
  const write=(id,value)=>{const el=$(id);if(el.textContent!==value)el.textContent=value};
  const add=(parent,html)=>$(parent).insertAdjacentHTML('beforeend',html);
  const rate=n=>n===null?'—':Math.round(n)+'%';
  const ms=n=>n===null?'—':Math.round(n)+' ms';
  const compact=n=>Math.round(n*10)/10;
  const signed=n=>n===0?'0':n<0?'＋'+(-n):'−'+n;
  const life=$('life'),pause=$('break');
  let game,monitor=false,currentStamp=-Infinity,chosen=-1;
  life.classList.add('tester');
  $('start').lastChild.nodeValue='20 句试弹';
  write('choose','校园合奏');
  $('welcome').lastElementChild.innerHTML='<span>约 2 分钟 · 自动换曲和升级</span><span>自由招募与升级</span>';
  add('welcome','<div id="localNote">金音到线时按同侧琴键 · 电脑用 D / F<br>本次记录仅保留在本页，结束或暂停时可导出</div>');
  $('selectScene').setAttribute('aria-label','暂停与查看试玩记录');
  add('strip','<div id="quickGuide" hidden><span><i></i>自己弹</span><span><i></i>阿澈接</span><span><i></i>重奏</span></div>');
  $('deck').insertAdjacentHTML('afterbegin','<div id="inspect" hidden><div id="loadLine"></div><div id="hitLine"></div></div>');
  $('resume').insertAdjacentHTML('afterend',`
    <section id="report">
      <div id="overviewStats">
        <div><strong id="accuracy"></strong><small>命中率</small></div>
        <div><strong id="landed"></strong><small>命中 / 应按</small></div>
        <div><strong id="timing"></strong><small>平均绝对偏差</small></div>
      </div>
      <div id="missLine"></div>
      <div id="sendRow">
        <button type="button" id="saveCsv">导出 CSV</button>
        <button type="button" id="sendCsv" hidden>分享文件</button>
        <button type="button" id="copyCsv">复制数据</button>
      </div>
      <div id="sendHint" role="status"></div>
      <textarea id="copyBox" readonly aria-label="逐句数据，选中后复制" hidden></textarea>
      <div id="review">
        <div class="plotHead"><span id="historyName"></span><span>原谱 <b>手弹</b><small>有错漏</small></span></div>
        <div id="history" aria-label="最近的难度变化"></div>
        <label for="inspectPhrase" class="sr">选择要查看的八拍乐句</label>
        <select id="inspectPhrase"></select>
        <div id="inspectHelp"></div>
        <div id="partList"></div>
        <div id="performed"></div>
      </div>
      <label id="debugChoice"><input type="checkbox" id="debugCheck">演奏时显示难度明细 <kbd>I</kbd></label>
    </section>`);
  function start(r){
    game=r;currentStamp=-Infinity;
    life.classList.toggle('fixed',r.quick);
    $('growth').disabled=r.quick;
    $('growth').setAttribute('aria-label',r.quick?'试弹进度':'查看邀约要求');
    $('growth').querySelector('svg').hidden=r.quick;
    $('quickGuide').hidden=!r.quick;
    $('inspect').hidden=!monitor;
    $('sendHint').textContent='';$('copyBox').hidden=true;$('copyBox').value='';
    $('again').textContent='再来一次';
  }
  function cue(r,audio,say){
    const i=r.phrase;
    if(i===5||i===10||i===15){
      audio.cue(i===5?'recruit':'upgrade',audio.now());
      say(i===5?'阿澈加入 · 六连音交给我一半':i===10?'阿澈合练 · 再弹一次':'合奏与重奏 · 再弹一次',2.2);
    }else if(i===17)say('最后两句冲刺',1.8);
    else if(i===19)say('收尾',1.3);
  }
  function progress(r){
    $('shops').hidden=true;$('friend').hidden=true;$('action').hidden=true;
    write('goalName','试弹');
    write('percent',Math.min(20,r.phrase+1)+' / 20');
    $('meter').firstElementChild.style.width=(Math.min(1,Math.max(0,r.beat/160))*100)+'%';
    if(r.plan?.mode!=='rest')write('part',r.plan.music.section+' · '+r.plan.music.taps+' 下');
    if(r.lv){
      $('duet').hidden=false;
      write('duet',r.lv===1?'阿澈加入':r.lv===2?'阿澈合练':'合奏 ＋ 重奏');
    }
  }
  function toggle(r){
    monitor=!monitor;$('debugCheck').checked=monitor;
    $('inspect').hidden=!monitor;currentStamp=-Infinity;
    live(r);
  }
  $('debugCheck').onchange=()=>toggle(game);
  function equation(b){
    return '原谱 '+b.raw+'　阿澈 '+signed(b.partner)+'　重奏 '+signed(b.hero)+'　→ 手弹 '+b.score;
  }
  function live(r){
    if(!monitor||r.now-currentStamp<.09)return;
    currentStamp=r.now;
    const row=r.rec.current;
    if(!row){write('loadLine','合奏或音乐节 · 跳过统计');write('hitLine','');return}
    const p=row.budget.parts;
    const elapsed=Math.min(row.seconds,Math.max(0,r.now-r.start-(row.bar-1)*row.seconds));
    write('loadLine',equation(row.budget));
    write('hitLine','落点 '+p.base+'　快按 '+p.fast+'　切分 '+p.sync+'　换型 '+p.change+'　初见 '+p.novel+'　'+(elapsed<.5?'—':compact(row.presses/elapsed))+' 次/秒');
  }
  function forecast(r,level){
    const bars=$('bars'),data=r.forecast(level);
    const scale=Math.max(...data.map(b=>b.raw),1);
    bars.replaceChildren();
    for(const b of data){
      const col=document.createElement('span');
      col.innerHTML='<b></b><i><em></em></i>';
      col.firstChild.textContent=b.score||'休';
      col.querySelector('i').style.height=(b.raw*72/scale)+'%';
      col.querySelector('em').style.height=(b.raw?100*b.score/b.raw:0)+'%';
      col.title=equation(b);bars.append(col);
    }
    write('legend','金色手弹 · 青色接奏');
  }
  function inspect(index){
    const row=game.rec.rows[index];
    if(!row)return;
    chosen=index;
    $('inspectPhrase').value=String(index);
    for(const button of $('history').children)button.setAttribute('aria-pressed',String(Number(button.dataset.row)===chosen));
    const {parts:p}=row.budget;
    write('inspectHelp',equation(row.budget));
    write('partList','落点 '+p.base+'　快按 '+p.fast+'　切分 '+p.sync+'　换型 '+p.change+'　初见 '+p.novel);
    const m=summarize([row]);
    const bias=m.offset===null?'无命中':Math.abs(m.offset)<.5?'正好合拍':(m.offset<0?'平均早 ':'平均晚 ')+ms(Math.abs(m.offset));
    write('performed','命中 '+m.hit+'/'+m.valid+'　漏 '+m.miss+'　错 '+m.wrong+'　'+bias+'　'+compact(row.presses/row.seconds)+' 次/秒'+
      (row.ignored?'　保护 '+row.ignored+' 音':'')+(row.paused?'　有暂停':''));
  }
  $('inspectPhrase').onchange=e=>inspect(Number(e.target.value));
  function draw(rows,quick){
    const list=$('history'),picker=$('inspectPhrase');
    list.replaceChildren();picker.replaceChildren();
    const start=Math.max(0,rows.length-(quick?20:16));
    const max=Math.max(1,...rows.slice(start).map(r=>Math.max(r.budget.raw,r.budget.score)));
    write('historyName',start?'最近 16 句 · 难度分':'逐句难度 · '+rows.length+' 句');
    for(const [i,row] of rows.entries()){
      const b=row.budget;
      const tag='第 '+row.bar+' 句 · '+titles[row.edition]+' · '+row.section+'　'+b.score+' 分';
      picker.add(new Option(tag, String(i)));
      if(i<start)continue;
      const btn=document.createElement('button');
      btn.type='button';btn.dataset.row=i;
      btn.setAttribute('aria-label',tag+'，原谱 '+b.raw+' 分，错漏 '+(row.wrong+row.miss));
      btn.innerHTML='<i></i><em></em>'+((row.wrong+row.miss)?'<span></span>':'');
      btn.querySelector('i').style.height=100*b.raw/max+'%';
      btn.querySelector('em').style.height=100*b.score/max+'%';
      btn.onclick=()=>inspect(i);list.append(btn);
    }
    // Open the most useful comparison first. The selector also covers older phrases.
    let focus=rows.length-1,errors=0;
    for(let i=start;i<rows.length;i++){
      const row=rows[i],count=row.wrong+row.miss;
      if(count>errors&&row.presses&&row.complete){focus=i;errors=count}
    }
    inspect(focus);
  }
  function report(r,done){
    if(!done)r.rec.pause();
    const rows=r.rec.rows,m=summarize(rows);
    write('branch',(r.quick?'固定试弹':'校园合奏')+' · '+rows.length+' 句');
    write('pauseTitle',done?(r.quick?'试弹完成':'街角酒吧的来信'):'暂停演奏');
    if(!done||r.quick)$('recap').textContent='';
    write('switch',r.quick?'去玩校园合奏':'改玩 20 句试弹');
    write('again',done?'再奏一次':'从头重试');
    write('accuracy',rate(m.accuracy));write('landed',m.hit+' / '+m.valid);
    write('timing',ms(m.error));
    write('missLine',rows.length?'精准 '+m.perfect+'　漏拍 '+m.miss+'　错键 '+m.wrong+'　空按 '+m.extra+(m.ignored?'　保护 '+m.ignored:''):'弹完第一个 8 拍，就会有记录');
    $('overviewStats').hidden=$('sendRow').hidden=$('review').hidden=!rows.length;
    $('debugChoice').hidden=done;
    $('copyBox').hidden=true;
    if(rows.length)draw(rows,r.quick);
    write('sendHint',rows.length?(done?'请把文件发回邀请人':'仅导出已弹完的乐句')+' · 重试、切换或关闭后清空':'');
    if(!rows.length)return;
    const text=csv(r,done),name='星奏旅人-'+(r.quick?'试弹':'合奏')+'-'+r.idTag+'-'+rows.length+'句.csv';
    const file=new File([text],name,{type:'text/csv;charset=utf-8'});
    let share=false;
    try{share=!!navigator.canShare?.({files:[file]})}catch{}
    $('sendCsv').hidden=!share;
    $('sendCsv').onclick=async()=>{
      try{await navigator.share({files:[file],title:'星奏旅人 · 试玩记录'})}
      catch(e){if(e.name!=='AbortError')write('sendHint','当前浏览器无法分享，请导出或复制数据')}
    };
    $('saveCsv').onclick=()=>{
      const a=document.createElement('a'),url=URL.createObjectURL(file);
      a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),60000);
      write('sendHint','请把 CSV 发回给邀请人。若没有下载，请点「复制数据」。');
    };
    $('copyCsv').onclick=async()=>{
      const data=text.slice(1);
      try{
        await navigator.clipboard.writeText(data);
        write('sendHint','已复制 '+rows.length+' 句数据，可直接粘贴给邀请人');
      }catch{
        const box=$('copyBox');box.hidden=false;box.value=data;box.focus();box.select();
        write('sendHint','请复制下方选中的文字');
      }
    };
  }
  return {start,progress,cue,toggle,live,report,forecast};
})();
