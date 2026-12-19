// Companion sprites at 1:1 resolution. All poses face right. The scene can
// flip the canvas when a player stands on the other side of the piano.
globalThis.drawCompanion = (() => {
  const inks = {
    '#':'#20152f', d:'#3f2848', v:'#675985', b:'#968bb8', l:'#c2cae3', w:'#fff6d3',
    r:'#7b343b', s:'#b45235', a:'#ef843b', o:'#ffb544', y:'#ffe271', W:'#fffaba',
    h:'#935059', p:'#ee946b', f:'#ffcb8e', i:'#ffe4ae', P:'#fb7a64',
    A:'#472844', B:'#944336', C:'#d56535', D:'#ffaf42',
    t:'#173656', u:'#106978', g:'#28ac9c', e:'#69e3bd'
  };
  // A–D are hair shadows through highlights; j–m are the outfit colors.
  const palettes = [
    {A:'#994741',B:'#d8703c',C:'#ffbb41',D:'#ffe782',j:'#183354',k:'#156579',m:'#2db4aa',n:'#8bffd7'},
    {A:'#51213c',B:'#943937',C:'#dc6235',D:'#ffb24c',j:'#242847',k:'#304672',m:'#4676a1',n:'#89cdcb',
      h:'#712f3c',p:'#ae5535',f:'#dc8752',i:'#ffbc73',P:'#db6143'},
    {A:'#211535',B:'#352657',C:'#50438a',D:'#9d7ec8',j:'#38234c',k:'#654092',m:'#ab69ca',n:'#fdb6eb'},
    {A:'#472339',B:'#79373a',C:'#b9533d',D:'#e78345',j:'#26364b',k:'#216554',m:'#42ad6f',n:'#9eed74'}
  ].map(p => ({...inks, ...p}));

  // Separate outfits keep touring musicians identifiable, even when
  // two players in the same ensemble share a pose.
  const costumes = {
    harmonica:{A:'#71253e',B:'#be405d',C:'#fb7180',D:'#ffac8b',j:'#461f45',k:'#873659',m:'#c9475a',n:'#ffb879',
      g:'#fa755e',u:'#ba444c',e:'#ffbf7d',t:'#532137'},
    cello:{A:'#192338',B:'#253c56',C:'#386282',D:'#7498ad',j:'#32192c',k:'#6d2440',m:'#9d3553',n:'#f4bf84'},
    guitar:{A:'#311536',B:'#5c325f',C:'#a35d77',D:'#eb9293',j:'#402641',k:'#754251',m:'#bd6545',n:'#ffbc53'},
    horn:{A:'#362e51',B:'#615684',C:'#beb8e5',D:'#fff8e8',j:'#1c1d44',k:'#343878',m:'#635eb8',n:'#a3c6ff',
      t:'#3a2c5a',u:'#685eaa',g:'#999ad7',e:'#f8ecf4'},
    harp:{A:'#3a2750',B:'#724360',C:'#ec91aa',D:'#ffc798',j:'#622746',k:'#9f3753',m:'#e56c72',n:'#ffe3a0'}
  };
  const face = [
    '     ###########',
    '   ##BBBBBBBBBCC##',
    '  #BBBBBBBBBBCCCC#',
    ' #ABBBBBBBBBCCCCCC#',
    ' #ABBBBBBBCCCCCCCC#',
    '#ABBBBBBBCCCBBBCCC#',
    '#ABBBBBBBCCBBppBCB#',
    '#AABAABBBCCBpfippB#',
    '#AAAAABBBABpfiihii#',
    ' #AAApfABApfiiiiiif#',
    ' #AAAphfAipfiiiiiif#',
    '  #AAppfAifffiiiiif#',
    '  #AAApfAifPpfiiiii#',
    '   #AAAhppfffffffii#',
    '   ##A#hppffffffrh#',
    '      ##hppffffff#',
    '        ###ppppp#',
    '           #####'
  ];
  const hair = [
    [
      '       ##########',
      '    ###CCCCCCCCDD##',
      '  ##BCCCCCDDDCCDDDC#',
      ' #BBCCCCDDWDDDDDCDC#',
      ' #BCCCCDCDCCDDCCCCC#',
      '#BBCCCCCBCDCBBCCDB#',
      '#BCCCDCCBCBCp #CBC#',
      '#ABCCCBCBCBp   #CB#',
      '#ABBCCBBCBpp    ##',
      '#AABBBCBCB',
      ' #ABB BBCB',
      ' #AAB  BCB',
      '  #AB  BC#',
      '  #AA# AC#',
      '   #A# AB#',
      '      #BB#',
      '       ##'
    ],[
      '       ######  ###',
      '   ## #CCCCCC##CC#',
      '  #CC#CBCCCCCDCCCD#',
      ' #BCCCCCBCDCDDDCDDC#',
      ' #BBCDCBCCBCBCCCCC#',
      ' #BBCCBBCBCCCBCCBC#',
      '#AABBBBBBBCBBABBB#',
      '#ABBBCBBBBAA# pp#',
      '#ABBBBBCBB#   BBBB',
      '#AABBBABBA   #   ',
      ' #AAB  BA#',
      ' #AAB  AAB',
      '  #AA  ABB',
      '  #AA#ABBBp BBBBCB#',
      '   #A#ABCCBBBAABB#',
      '      #ABBCCCCBBCB#',
      '       #ABBBCBCBB#',
      '       #AABBBBBB#',
      '        ##AABBB#',
      '          #####'
    ],[
      '       #########',
      '     ##CCBCCCDDC##',
      '   ##BCCDCBCCCDDCC#',
      '  #BCDDCDBBCCCBCDCC#',
      ' #BCCCCCBCBBCCCBCCC#',
      '#BBCBCBBCBBBCCBBBCB#',
      '#ABCBBBBBBCBBCBABBB#',
      '#ABBBBBBBCBCBBp  #B#',
      '#AABBBBBBCBBp    ##',
      '#AAABBABBCB',
      '#AAAB  BBCB',
      ' #AAB  ABB#',
      ' #AAA  ABB#',
      ' #AAA  ABC#',
      '  #AA#  BB#',
      '   #A#  BC#',
      '   ### #BB#',
      '        #B#',
      '         #'
    ],[
      '      ##########',
      '    ##BBBBBBBBCC##',
      '   #BBCCBCCCCCCCC#',
      '  #ABBCBCCCDDCCCCB#',
      ' #ABBCBBCCCBCCDCDCB#',
      ' #ABBBCBCCBBBCBCCCB#',
      '#ABBCCBBBCB BCB CCB#',
      '#ABACBBBBAp pBp pB#',
      ' #ABABBBBp   p   #',
      ' #AABABBBp',
      ' #AAA  BA',
      '  #AB  B#',
      '  #AA  A#',
      '   #AA##',
      '   ##A#'
    ]
  ];
  const hat = [
    '          ##########',
    '        ##aooyyyWWyy##',
    '       #aoyyyWyyyyyyyo#',
    '      #aoyoyyyyyyoyyyyo#',
    '      #aooyoyoyooyyoyyo#',
    '     #saoooyoyooyooooyoo#',
    '     #tullloooooooooooaa#',
    '     #tuugggggggggggggut#',
    '  ###arrrttuuuuuuuuttrra###',
    ' #aoooooyyyyyyyyyyyyyyyyooy##',
    '#oyyyyyyWWWWWWWWWWWWWWWWWWyyy#',
    ' #sarrraaaaaaaaaaaaoooaaarrr#',
    '  ##############   #########'
  ];
  const skirt = [
    '    ##########',
    '   #jkmnnnmmmm#',
    '   #jkkmmnnmkm#',
    '  #jjkmkmmmkkmn#',
    '  #jkkmkmnmmkmm#',
    ' #jjkmkkmnmmkkmn#',
    ' #jkkmkkmnmmmkmm#',
    '#jjkmkkkmnnmmkkmn#',
    '#jkkmkkmmnnmmmkmn#',
    '#jkmkkkmmnnmmmkkmn#',
    '#jkmkmmnmmmmmmmkmn#',
    '#jkkkmkkmkmmmmmnmn#',
    '#rrsooyyyyyyyyyoos#',
    ' #bvllwwwllwlwllb#',
    '  ###############'
  ];
  const cello = [
    '       ##',
    '     ##os#',
    '    #sooa#',
    '    #soar#',
    '    ##rd#',
    '   #osrdo#',
    '    ##rd#',
    '    #odds#',
    '     #dd#',
    '     #dd#',
    '     #dd#',
    '   ###dd####',
    '  #sooddoyoa#',
    ' #aoyoddoyyys#',
    ' #soasddoaoys#',
    ' #saosddoaoos#',
    '  #asrddoaros#',
    '   #ssddoos##',
    '   #asadyoas#',
    '  #arawwwayar#',
    ' #os#ooooyo#as#',
    '#sosraoooyoraas#',
    '#aoyaodd#doooys#',
    '#aoyoad##doooys#',
    '#soooas##saaoas#',
    '#raaaas##sasssr#',
    ' #sssrr##rrrsr#',
    '  #rrdd##dddr#',
    '   ##########',
    '       #v#',
    '       #l#',
    '        #'
  ];
  const guitar = [
    '          ####',
    '         #sooa#',
    '     ####aoyyo#',
    '  ###ooosoyyyo#',
    ' #saoyyyyoaaso#',
    '#soyyyyyaddoao#',
    '#soyyyyo###das#',
    '#aoyyooo###oa#',
    '#aoy#dooaadoa#',
    '#roy#dooooyyos#',
    '#soodoaaaoyyos#',
    ' #aooooasaaoas#',
    ' #sassssr#ssr#',
    '  #rrrrr#####',
    '   #####'
  ];
  const horn = [
    '             ####',
    '           ##oyyo#',
    '         ##ooyyyo#',
    '      ###oyyyyyoa#',
    '     #oyyyooaaros#',
    '    #oyyoaarrd#aa#',
    '    #yyoar#   #ss#',
    '    #yoas#     ##',
    '    #aos#',
    '   ##yoa####',
    '  #ooyyyyoyo#',
    ' #oyasososayo#',
    '#oy##yo#yo##yo#',
    '#yo##oo#oo##oy#',
    '#yo#oaaooaa#oy#',
    '#yo#oa##yoa#oy#',
    '#oy#ooyyaoa#yo#',
    ' #oysoooaaayo#',
    '  #oyyyyyyyo#',
    '   #saoooas#',
    '    #######'
  ];
  const sax = [
    '     ######',
    '    #yWWyoo#',
    '   #yoaasyyo#',
    '###oa### #yo#',
    '#vba#    #yo#',
    ' ###    #yyo#',
    '        #oas#',
    '       #yWyo#',
    '       #oass#     ##',
    '      #oyWas#   ##yo#',
    '      #ryos#  ##yyra#',
    '      #yWos# #yyr#ro#',
    '     #oyras##yWr#ros#',
    '    #dwyos# #yyroyos#',
    '    #wsoas# #oyyyoa#',
    '    #slyos#  #Wyoas#',
    '    #wsoas#  #yoas#',
    '   #sslyos#  #yoas#',
    '   #Wsoas#  #yyoas#',
    '   #oyoas#  #Wyoas#',
    '   #Wyoas###yyoas#',
    '   #yyooaaayyyoas#',
    '   #oyyyyWWyyoas#',
    '    #sooyyyooas#',
    '     #saaaaass#',
    '      ########'
  ];
  const harmonica = [
    '  ###########',
    ' #wWWWwllllbb#',
    '#lwwllbbvvvvb#',
    '#o#o#o#o#o#os#',
    '#ywyyyyoooaas#',
    ' #rssssssssr#',
    '  ##########'
  ];
  return function drawCompanion(ctx, {lane, look=lane, costume=false, id, time=0, beat=0, press=0, waving=false}) {
    // A returning player keeps their outfit even if the score moves them to a new lane.
    const palette = costume&&costumes[id]?{...palettes[look-1],...costumes[id]}:palettes[look-1];
    if (!palette) return;
    function paint(x,y,c,w=1,h=1) {
      ctx.fillStyle = palette[c];
      ctx.fillRect(x,y,w,h);
    }
    function sprite(x,y,rows) {
      for (let j=0;j<rows.length;j++) {
        const row=rows[j];
        for (let i=0;i<row.length;) {
          const c=row[i], start=i++;
          while(row[i]===c) i++;
          if(c!==' ') paint(x+start,y+j,c,i-start);
        }
      }
    }
    function line(x,y,endX,endY,c,width=1) {
      const length=Math.max(Math.abs(endX-x),Math.abs(endY-y),1);
      for(let i=0;i<=length;i++) {
        paint(x+Math.round((endX-x)*i/length),y+Math.round((endY-y)*i/length),c,width,width);
      }
    }
    function rod(x,y,X,Y,c='y',shade='s') {
      line(x-1,y-1,X-1,Y-1,'#',3);
      line(x,y,X,Y,c);
      line(x,y+1,X,Y+1,shade);
    }
    function arm(x,y,X,Y,u,v) {
      for (const [offset,color,w] of [[-3,'#',6],[-2,'j',4],[-2,'m',3],[-2,'n',1]]) {
        line(x+offset,y+offset,X+offset,Y+offset,color,w);
        line(X+offset,Y+offset,u+offset,v+offset,color,w);
      }
    }
    function hand(x,y) {
      sprite(x-2,y-2,[' ### ','#iif#','#ffp#','#ph#',' ##']);
    }
    const phase = time*2.8 + lane*1.41;
    const nod = +(Math.sin(phase)>0.76) + +(press>.6);
    const bob = Math.min(1,nod);
    const swing = Math.round(press*4), down = beat%2;
    const blink = (time+lane*.81)%3.4<.15 || press>.85;
    const female = look===1 || look===3;
    // Hair behind the shoulders. Legs stay grounded during attacks.
    if (female) {
      const flutter=+(Math.sin(phase+.9)>0);
      sprite(3-flutter,14+bob,[
        '     #########',
        '    #BBCCBBBAA#',
        '   #BCCBBBBBAA#',
        '   #BCBBBCBBAA#',
        '   #BBBCCBBAA#',
        '    #BACBBBAA#',
        '    #BBBCCBAA#',
        '    #BCBCCBAA#',
        '   #BBCBBAAA#',
        '   #BCBBBAAA#',
        '   #BCBBCAAA#',
        '   #BBBBCAAA#',
        '  #ABBBCBAAA#',
        '  #ABBCBBAAA#',
        '  #ABCBBBAAA#',
        ' #ABCCBBBAAA#',
        ' #ABBBCBBAAA#',
        '#ABBBACBBAAA#',
        '#BBAAABCBAA#',
        '#BA#AABBAA#',
        ' ## #BAAA#',
        '     ####'
      ]);
    }
    for (const x of [11,22]) {
      sprite(x,34,[
        '######',
        '#jkkmk#',
        '#jkkmk#',
        '#jkkmk#',
        '#jkkmk#',
        '#jjkmk#',
        '#jjjkk#',
        '#jjjkk#',
        '#jjjkk#',
        '#jjjkk#',
        '#jjjkk#',
        '#jdvbb#',
        '#jdvbl#',
        '#rrsss#',
        '#saaos#',
        '#rrrsr#',
        '#rrrss##',
        '#rsrahyo#',
        '#rrrraas#',
        '#########'
      ]);
    }
    if (female) sprite(9,34,skirt);
    else sprite(10,33,[
      ' ##############',
      '#jkkkmmkmmmkmkm#',
      '#jkkmkkkmkkmmkm#',
      '#jjkkkkjkjkmmkm#',
      '#jjkkkjj#jkkkmm#',
      '#jkkkjj##jkmmnm#',
      '#jkkjj#  #jkmmn#',
      '#jkjj#   #jkkmm#',
      '#jkj#     #jjkk#',
      ' ###       ####'
    ]);
    const y=24+bob;
    sprite(10,y,[
      '  ###########',
      ' #jkmkphfffom#',
      '#jkmkmklwwonmm#',
      '#jkmkkmbllommn#',
      '#jkmkkmmlwokmn#',
      '#jkkkkmmkwmkmn#',
      '#jjkkkmmkmnkmn#',
      '#jjjkkmkkkmkmm#',
      ' #jkkkmkkmnnm#',
      ' #jjkkkkommkm#',
      ' #drssrryyoar#',
      ' #drsrroWWoar#'
    ]);
    // Rear hand and forearm precede the face and instrument.
    const h = 22+bob;
    switch(id) {
      case 'flute': arm(22,h+6,31,h+8,36,h+2); break;
      case 'violin':
        if (waving) {
          // The free arm pivots at the elbow. Fingers lean into the wave.
          const sway=Math.sin(time*7.6);
          const x=35+Math.round(3*sway), y=h-4+Math.round(sway*sway);
          arm(22,h+6,31,h+3,x,y);
          const lean=Math.round(sway);
          sprite(x-4+lean,y-8,[
            '    #',
            '  ##i##',
            ' #i#i#i#',
            ' #ifi#f#',
            '##iffif#',
            '#iffffp#',
            ' #fffp#',
            '  #pph#',
            '   #p#'
          ]);
          if (lean) {
            line(x-2,y-10,x-3,y-11,'y');
            line(x+2,y-10,x+3,y-11,'w');
          }
        } else arm(22,h+6,29,h+9,34,h+4);
        break;
      case 'guitar': arm(22,h+6,30,h+11,34,h+6); break;
      case 'cello': arm(22,h+6,28,h+10,32,h+6); break;
      case 'harp': arm(22,h+6,28,h+12,33,h+9); break;
      case 'bells': arm(22,h+6,29,h+10,32,h+9); break;
      case 'horn': arm(22,h+6,31,h+13,35,h+10); break;
      case 'clarinet': arm(22,h+6,28,h+13,34,h+13); break;
      case 'sax': arm(22,h+6,27,h+15,32,h+12); break;
      case 'harmonica': arm(22,h+6,29,h+8,33,h+2); break;
    }
    sprite(7,8+bob,face);
    sprite(7,8+bob,hair[look-1]);
    if(blink) {
      paint(21,h-3,'#',3);
      paint(20,h-4,'r');
    } else {
      paint(21,h-4,'#',2,3);
      paint(22,h-4,'w');
      paint(21,h-2,'d');
      paint(20,h-6,'r',3);
    }
    if(costume&&id==='harp'){
      sprite(6,7+bob,['  ##   ##',' #yW# #yy#',' #oyy#yy#','#rroyyyo#',' ##oyooy#','   #o#','#y# #','#oyy#',' ##']);
    }else if(costume&&id==='horn'){
      sprite(5,5+bob,['   ############','  #lllwwwWWWwlb#',' #bblllllllbbbbb#','#vjkkkkkkkkjjjjjj#','#vjjjyjjjjjjyyyjjj##','  #djyjyjjjyyyyyyyyy#','   ###yy############']);
    }else if(costume&&id==='harmonica'){
      sprite(6,6+bob,['    ###',' ## #WW#','#wp#Wyy#','#woyyyw#',' #Wyy#y#','  #y# o','   o  y']);
    }else if(look===1) {
      sprite(2,2+bob,hat);
      sprite(5,11+bob,[' #  #','#gg#e#','#uneg#',' #gt#',' #eu#','#gu#',' ##']);
    } else if(look===2) {
      sprite(6,7+bob,['     ###','   ##CC#','  #BBC#',' #BBC#','#BABB#','#ABB#',' #BB#']);
      sprite(9,26+bob,['##         #','#saooosssrss#','#raooyyyyoss#',' #rraaaaaas#',' #sosrrrr##','#aos# ###','#sa#',' ##']);
    } else if(look===3) {
      sprite(3,5+bob,[
        '    ######',
        '  ##BCCCDC#',
        ' #BCCCDDCCB#',
        '#BCCCBCCBBBA#',
        '#CCBBCCBBBBB#',
        '#BBBCCBBBBA#',
        '#BBBBBBBAA#',
        ' #AAAAAAA#',
        '  #######'
      ]);
      sprite(6,11+bob,['  #yy#','#o#Wyo#','#yWoyo#',' #oyWyo#',' #yo#y#','  #o##','   y','   o','  #y#','  #W#','   #']);
    } else {
      sprite(4,3+bob,[
        '         #####',
        '       ##ngggg###',
        '      #mngggggggm#',
        '     #unggggggugug#',
        '   ##ugggggggguugug#',
        '  #uggggggguguuuuuu#',
        ' #uggggguuuuttttttt###',
        ' #uguuuttuuggmmnnnnggm#',
        ' #uttttuuggmmmnnnnnnnnm#',
        '  ##tuuuggmmm##########',
        '    #######'
      ]);
      sprite(7,4+bob,[' #',' #o#',' #oy#','  #oy#','  #oy#','   #a#','    #a#','     #']);
    }

    // The attack is sampled from the same envelope that drives the keys.
    // Motion is integer-pixel so the accents stay sharp at every game scale.
    switch (id) {
      case 'flute': {
        const a=h-Math.round(press*2);
        rod(23,h,41,a,'w','v');
        for(let x=25;x<=41;x+=4) paint(x,h-1-Math.round(press*(x-23)/9),'l',1,3);
        hand(36,a+1);
        arm(14,h+6,19,h+10,27,h+3);
        hand(28,h+1-+(swing>2));
        break;
      }
      case 'violin': {
        if (waving) {
          // Bow and violin held together at rest in the near hand.
          rod(20,h+9,6,h+26,'w','r');
          sprite(16,h+5,[
            '   ###',
            '  #oay#',
            '  #sor#',
            '   #d#',
            '   #d#',
            '   #d#',
            '   #d#',
            '   #d#',
            '   #d#',
            ' ##odoy#',
            '#soydooa#',
            '#aoydyos#',
            ' #oadas#',
            ' #sowos#',
            '#ooyyyoa#',
            '#oyodoyo#',
            '#oaodoas#',
            ' #ssdss#',
            '  #####'
          ]);
          arm(13,h+6,11,h+11,18,h+12);
          hand(19,h+12);
          break;
        }
        rod(25,h+4,40,h+1,'o','d');
        sprite(37,h-2,[' ###','#ooa#','#sas#',' #r#']);
        sprite(17,h+1,['  ###  ###',' #oyo##oyo#','#oyoyyyoyos#','#oaaddddddd#','#saoorroyos#',' #osr##sos#','  ##   ##']);
        hand(34,h+3);
        const x=15+swing, v=h+12-swing;
        arm(14,h+6,13,h+11,x,v);
        rod(x-1,v+1,x+14,v-15,'w','r');
        hand(x,v);
        break;
      }
      case 'guitar': {
        sprite(10,h+7,guitar);
        rod(21,h+13,40,h,'a','s');
        line(22,h+12,40,h,'y');
        sprite(36,h-2,['  ###',' #aos#','#oas#',' ##']);
        hand(33,h+6);
        arm(13,h+5,10,h+10,16,h+9+swing);
        hand(17,h+9+swing);
        break;
      }
      case 'cello': {
        sprite(21,22,cello);
        hand(31,27+bob);
        const x=13+swing;
        arm(14,h+6,13,37,x,40);
        rod(x,40,x+24,38,'w','r');
        hand(x,40);
        break;
      }
      case 'harp': {
        for(let i=0;i<5;i++) {
          const x=23+i*3;
          paint(x,h+5,'y',1,3+i*3);
          paint(x+1,h+5,'r',1,3+i*3);
        }
        rod(19,h+3,37,h+21,'o','r');
        rod(18,h+4,36,h+22,'y','a');
        rod(38,h+4,38,h+21,'o','r');
        paint(39,h+4,'a',1,17);
        sprite(16,h-1,[
          ' ###                 ###',
          '#oyo##             ##oyo#',
          '#oyyyo##      #####oyyyo#',
          ' #asoyyy######yyyyyyosa#',
          '  ##aaooyyyyyyyoooaar##',
          '    ##saaaaaaaaarr##',
          '      ###########'
        ]);
        hand(34,h+10-down);
        arm(13,h+6,17,h+13,24+swing,h+10);
        hand(25+swing,h+10);
        sprite(31,h+20,['  #ooyyyyo#',' #ooyyyyyyo#','#raaaooooaar#','  #########']);
        break;
      }
      case 'bells': {
        const z=h+5+(down?swing:0);
        hand(32,h+9);
        rod(32,h+9,39,z);
        sprite(37,z-2,[' ###','#wly#','#lyo#',' ###']);
        arm(14,h+6,17,h+12,21,h+10);
        hand(21,h+10);
        const v=h+6+(down?0:swing);
        rod(22,h+10,27,v);
        sprite(25,v-2,[' ###','#wly#','#lyo#',' ###']);
        rod(21,39,35,51,'b','v');
        rod(33,39,19,51,'b','v');
        paint(13,34,'#',28,8);
        paint(14,39,'a',26,2);
        for(let i=0;i<8;i++) {
          paint(15+i*3,35,'v',2,5-(i>>2));
          paint(15+i*3,35,'l',2,4-(i>>2));
          paint(15+i*3,35,'w',2,1);
          if(i!==2&&i!==6) paint(16+i*3,34,'b',2,2);
        }
        break;
      }
      case 'horn':
        rod(25,h,30,h+6);
        sprite(23,h+1,horn);
        hand(35,h+14);
        arm(14,h+6,17,h+13,24,h+12);
        hand(25,h+11+ +(press>.6));
        break;
      case 'clarinet':
        line(24,h,38,h+18,'#',3);
        line(25,h,39,h+18,'v');
        for(let i=0;i<4;i++) paint(28+i*3,h+3+i*4,'l',2);
        sprite(35,h+15,['    ##','   #yo#','  #ydv##',' #ydvvb#','#ydvvb#',' #vbv#',' ####']);
        hand(35,h+13);
        arm(14,h+6,19,h+12,27,h+7);
        hand(28,h+6+ +(press>.6));
        break;
      case 'sax': {
        const lift=+(swing>1);
        line(19,h+3,28,h+9,'d',2);
        sprite(23+lift,h-4,sax);
        hand(32+lift,h+12-(down?lift:0));
        arm(14,h+6,18,h+13,28+lift,h+7);
        hand(29+lift,h+6+(down?0:lift));
        if(swing>2)paint(40,h+6,'W',2);
        break;
      }
      case 'harmonica': {
        const slide=down?-(swing>>1):swing>>1;
        sprite(21+slide,h-2,harmonica);
        hand(34+slide,h+2);
        arm(14,h+6,15,h+11,21+slide,h+3);
        hand(21+slide,h+2);
        break;
      }
    }
  };
})();
