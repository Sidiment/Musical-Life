// Hand-drawn keycap sprites. Each character occupies a single pixel.
// Keep the labels on the host buttons so the drawings are silent to screen readers.
globalThis.BandIcons=(()=>{
  'use strict';
  const palette={
    '#':'#221633',s:'#4d365a',b:'#823942',c:'#bb5738',o:'#f08934',
    y:'#ffca47',l:'#fff796',w:'#fffdf1',a:'#c4cfeb',d:'#7886ae',
    t:'#135777',m:'#1fa4a5',g:'#63f1ce',h:'#c3fff1',
    r:'#ac225a',p:'#f5477d',f:'#ff9fbb',e:'#ffecd1',k:'#e6ac74',
    x:'#e12744',u:'#ff6253'
  };
  const piano=[
    '',
    ' ######################',
    ' #yolllllllllllllllloo#',
    '  #cbbbbbbbbbbbbbbbbc#',
    '  #bcccccccyyccccccbb#',
    '  #bcbbbbbwllybbbbcbb#',
    '  #bcccccccyyccccccbb#',
    '  #byyyyyyyyyyyyyyyob#',
    ' ######################',
    ' #c#ww#ww#ww#www#w#w#c#',
    ' #o#ww#ww#ww#www#w#w#b#',
    ' #c#ww#ww#ww#www#w#w#b#',
    ' #b#wwdwwdwwdwdwdwdw#s#',
    ' ######################',
    '  #oc#bccccccccccbsb#',
    '  #cb#bbbbbbbbbbbbbs#',
    '  #cb#############bs#',
    '  #by#   #y#y#   #ob#',
    '  ####   #####   ####'
  ];
  const drums=[
    '',
    '   ##              ##',
    '  #yl#            #ly#',
    '##yllly##      ##yllly##',
    '#yyyyyyo#      #oyyyyyy#',
    ' ###o###        ###o###',
    '   #d# ########## #d#',
    '   #a##wwww#wwwww##a#',
    '   #a##ggmt#gggmt##a#',
    '   #d##tm######tt##d#',
    ' #######ghhhhhhg#######',
    '#wwwww#gh#aaaa#hg#wwwww#',
    '#ggmm#g#awwwwwwa#g#mmgg#',
    '#tggt#g#wwwggwww#g#tggt#',
    '#tmmm#g#wwgmmgww#g#mmmt#',
    ' ####m#awwwggwwa#m####',
    '  #d##tm#aaaaaa#mt##d#',
    '  #a# #tmmmmmmmmt# #a#',
    ' #d#  ##tttttttt##  #d#',
    '## ## # ######## # ## ##'
  ];
  // The bass faces left, with a round amber body and a long dark neck.
  const bass=[
    ' #  #',
    '######',
    '#yloy#',
    '#oyooc#',
    '##cbo#d#',
    '  ####w##',
    '     #awa#  ##',
    '      #dw# #yo#',
    '       #aw##yyo# ###',
    '        #dw#yyllyyoo#',
    '      ###waawwwwwlyyo#',
    '     #yyoow#wwwwwwyyo#',
    '      #cyw#w#w##wwyyo#',
    '       #cww#w##awwooc#',
    '        #cwwwaadwyooc#',
    '         #yyowwwyyoc#',
    '          #ooyyyyooc#',
    '          #ccoooooc#',
    '           #bbccc##',
    '            #####'
  ];
  const guitar=[
    '                   ###',
    '                  #wf#',
    '                ##fp##',
    '                #pr#d#',
    '               #aw##',
    '              #dw##',
    '       ##    #aw##',
    '      #wf#  #dw##',
    '      #fp###aw##',
    '    ##prpp#dw##',
    '   #wfffwwaw#  ###',
    '  #wfpww#a#ww##pf#',
    ' #wfppw#w#wwffpr#',
    ' #fppwwww#ppprr#',
    ' #ppp#awaap####',
    ' #rppr#apr#',
    ' #rrppprr#',
    ' #frpprr#',
    ' #prrrr#',
    '  #####'
  ];
  const sax=[
    '     ######',
    '  ###lllyyo#',
    ' #sssyyoyly#',
    ' #######oly#',
    '       #oly#   #######',
    '      #ywyo#  #llwwwly#',
    '      #oyyo# #lyb###boy#',
    '     #w#yyo# #yo##s##oy#',
    '      #oyyo# #lyyyoyyy#',
    '     #w#yyo#  #olylyo#',
    '      #oyyo#   #olyo#',
    '     #w#yyo#   #olyo#',
    '      #oyyo#   #olyo#',
    '      #olyyo###oylyo#',
    '      #oyllyyyyylyoc#',
    '      #coyllllllyoc#',
    '       #cooyyyyyooc#',
    '        #bcooooocc#',
    '         ##bbbbb##',
    '           #####'
  ];
  const envelope=[
    '','',
    '  ####################',
    ' #wwwwwwwwwwwwwwwwwwww#',
    ' #kbweeeeeeeeeeeeeewbk#',
    ' #ekbweeeeeeeeeeeewbke#',
    ' #eekbweeeeeeeeeewbkee#',
    ' #eeekbweeeeeeeewbkeee#',
    ' #eeeekbw######wbkeeee#',
    ' #eeeeek#uuffxx#keeeee#',
    ' #eeeeek#ufllux#keeeee#',
    ' #eeeekb#uullyx#bkeeee#',
    ' #eeekb#kxuyyxx#kbkeee#',
    ' #eekbeex#xxxx#xeebkee#',
    ' #ekbeeexx####xxeeebke#',
    ' #kbeeee#x#ee#x#eeeebk#',
    ' #kkkkkkkkkkkkkkkkkkkk#',
    '  ####################'
  ];
  function sprite(rows){
    const pixels={};
    for(const [y,row] of rows.entries()){
      for(let x=0;x<row.length;){
        const color=row[x],start=x++;
        while(row[x]===color)x++;
        if(color!==' '){
          pixels[color]=(pixels[color]||'')+'M'+start+' '+y+'h'+(x-start)+'v1H'+start+'Z';
        }
      }
    }
    const paths=Object.entries(pixels).map(([color,d])=>'<path fill="'+palette[color]+'" d="'+d+'"/>');
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 21" shape-rendering="crispEdges" aria-hidden="true" focusable="false">'+paths.join('')+'</svg>';
  }
  const instruments=[piano,drums,bass,guitar,sax].map(sprite),letter=sprite(envelope);
  return {instrument:i=>instruments[i]||'',envelope:()=>letter};
})();
