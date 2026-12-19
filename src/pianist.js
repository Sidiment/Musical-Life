// Native 120 x 68 pixel performer. All animation snaps to the pixel grid.
(() => {
  const ink = '#21142e';
  const palette = {
    '#': ink,
    // Chestnut hair, walnut and leather
    a:'#412038', b:'#672b36', c:'#903c30', d:'#b7522f', e:'#e87937', f:'#ffb650',
    // Skin, sunlit linen
    q:'#bb5d50', s:'#ee9064', t:'#ffb87a', u:'#ffda9c', w:'#fff1c0', W:'#fffcee',
    // Scarlet scarf
    R:'#83213c', r:'#c52a3e', p:'#f44630', P:'#ff8151',
    // Blue shadows
    A:'#322344', B:'#50405a', C:'#7d697c', D:'#a79cb6', E:'#dbd5db', F:'#fff2d7',
    // Teal vest
    j:'#213454', k:'#28526a', l:'#287482', m:'#449d9d', n:'#77cfbb',
    // Brass
    g:'#a3502b', h:'#e58e39', y:'#ffcf61', Y:'#fff59e'
  };
  const snowy = {
    ...palette,
    a:'#50405a', b:'#80677a', c:'#a79cb6', d:'#dbd5db', e:'#fff2d7', f:'#fffcee'
  };
  const girlClothes = {
    ...palette, j:'#362656', k:'#493374', l:'#69539a', m:'#a379b1', n:'#f4afd3'
  };
  const starPiano = {
    ...palette,
    a:'#1b1844', b:'#29305f', c:'#48539f', d:'#728ad1', e:'#abccfa',
    f:'#fff2b0', g:'#9e562f', h:'#ed9b42', y:'#ffcf63', Y:'#fff6bf'
  };
  const sprite = (ctx, x, y, rows, colors = palette) => {
    for (let v = 0; v < rows.length; v++) {
      const row = rows[v];
      for (let u = 0; u < row.length;) {
        const start = u, color = row[u++];
        while (row[u] === color) u++;
        if (color === ' ') continue;
        ctx.fillStyle = colors[color];
        ctx.fillRect(x + start, y + v, u - start, 1);
      }
    }
  };

  const face = [
    '        #########',
    '      ##sttttttuu#',
    '     #sttttttttuuu#',
    '    #ssqssqqsssquuu#',
    '    #sttssstsstttuu#',
    '    #ssttttttttttuu#',
    '  ##sstttttttttttuu#',
    ' #ttsstttttttttttuu#',
    ' #sqsttttttttttttuw#',
    ' #ssqtttttsssuttttuw#',
    '  ###qsttsPPPstttuu#',
    '    #qsssttttttttub#',
    '    #qqsssttttttbb#',
    '    #ssqqqsssttuu#',
    '     ###qqq#####',
  ];
  const hair = [
    '            ##',
    '       ##  #fa# ##',
    '      #ef##fc#dfea#',
    '     ##eefecddcba##',
    '   ##efdddccddcdefe#',
    '  #feddcddcbbbccdeff#',
    ' #eccbcbbbcddcbbccdef#',
    ' #dbcdcccdedcccbaaccd##',
    '#fcbeddeeeccbbcddcbbded#',
    '#dcbcdccbccbabbcccbba##',
    ' #bccbbaccbaa##ab#ba##',
    ' #abbabbbbabc# ## ##',
    '#dbaabbabbcc#',
    ' #baacc#abb#',
    ' #aabca#aab#',
    '#cabbba##aa#',
    ' ##aaba# #a#',
    '  #bbaab# ##',
    ' #daaaba#',
    '  ##b#a#',
    '    # #'
  ];
  const girlHair = [
    '          ########',
    '       ###effffffe#',
    '     ##efeddcddddef#',
    '    #eedddcccccbddef#',
    '   #edccbbbcccccbbcdf#',
    '  #edbbccdedddddccbcde#',
    ' #edccddedddcccceecbce#',
    ' #dcceeedccbbbbccccbcd#',
    ' #ccedcbbbaabbbbcccbcd#',
    ' #bcccabbaaabcbb#abccc#',
    ' #bbbaabbbcbd#aa##abcb#',
    ' #abbabbbccd# ##  ##b#',
    ' #baabbbcdd#        #',
    ' #baaaccbb#',
    ' #aba#abbc#',
    '  #ab#aaac#',
    '  #aa##abc#',
    '  #ba# #ab#',
    ' #aba# #ba#',
    '  ###  #a#',
    '       ##'
  ];
  const ponytail = [
    '    #####',
    '  ##feedc#',
    ' #edccdcb#',
    '#edcbabbd#',
    '#dcbbaabc#',
    '#dbba#ba#',
    '#cbaa#ca#',
    '#cbb# #a#',
    '#bba#  #',
    '#aba#',
    '#aba#',
    '#abc#',
    '#abcb#',
    '#aabb#',
    ' #abb#',
    '  #ab# #',
    '   #abb#',
    '    ###'
  ];
  const ribbon = [
    '  ##',
    ' #Pp##',
    '#Pppr#',
    ' #prrr#',
    '  #Rry#',
    ' #prr#',
    '#PprR#',
    '#prR#',
    ' ###'
  ];
  const eye = [
    ' ###',
    ' #W#',
    ' #A#',
    ' #ba',
    '  c'
  ];
  const lashes = [
    '#aaa#',
    ' ##W#',
    ' #AB#',
    ' #bc#',
    '  cc'
  ];
  const glasses = [
    '    BBBB',
    '   B    B',
    'CCB     B',
    '   B    B',
    '   B    B',
    '    BBBB'
  ];
  function head(ctx, x, y, girl, old, time, portrait = false) {
    const tint = old ? snowy : palette;
    if (girl) {
      const swing = Math.round(Math.sin(time * 3));
      sprite(ctx, x - (portrait ? 3 : 4) + swing, y + 6, ponytail, tint);
    }
    sprite(ctx, x + 1, y + 6, face);
    sprite(ctx, x, y, girl ? girlHair : hair, tint);
    if (girl) sprite(ctx, x - (portrait ? 2 : 1), y + 5, ribbon);
    sprite(ctx, x + 6, y + 13, [' aa ', 'atuu', 'asqt', 'astt', ' atq']);
    if (girl) sprite(ctx, x + 8, y + 17, ['Y']);
    const shut = (time + 1.5) % 4.1 < 0.15 || (time + 1.8) % 8.2 < 0.1;
    if (shut) sprite(ctx, x + 15, y + 13, ['   #', '###']);
    else sprite(ctx, x + 15, y + 12, girl ? lashes : eye);
    if (old) sprite(ctx, x + 11, y + 11, glasses);
    if (!girl && Math.sin(time * 3.2) > 0.5) {
      sprite(ctx, x + 9, y, ['  ##', ' #ec#', ' edc'], tint);
    }
  }

  const scarf = [
    '   #########',
    ' ##Ppppppppr#####',
    '#pPprrpppppprrppp#',
    '#prrrRRrrrppppprr#',
    ' #rRRRrrrRRRrrrR#',
    '  ##########RRR#',
    '            ###'
  ];
  const vest = [
    '   ############',
    '  #kkklllllmny#',
    '  #kkllmmllmnyk#',
    '  #kllmlklllymk#',
    ' #kklllljkklmmy#',
    ' #jkklllkkkjlml#',
    ' #jjkkllkkkllyl#',
    ' #kjjjkkkjjklml#',
    ' #ljkjjkkkjklmy#',
    ' #mlklljkjkkllm#',
    '#lmkklmllmllmyy#',
    '#lkjkkllkkklllm#',
    '#kkjkkkllllmmlk#',
    ' #jkklllmmmlkjj#',
    '  ##kkkkkjjj###',
    '    ########'
  ];
  const trousers = [
    '   ##################',
    '  #ABBBBCCCCBBCDCCBBB##',
    ' #AABBBBCCBBBBBBBBBCCC#',
    ' #AAABBBBBBAAAAABBBBBC#',
    ' #BAAAAAAAAAA###ABBBBB#',
    ' #BAAAAAAAA##   #ABBBB#',
    '  #########     #AABB#',
    '                 #ABC#',
    '                 #AAB#',
    '                 #AAB#',
    '                #AABB#',
    '                ######'
  ];
  const skirt = [
    '   ##################',
    '  #kllllmmmlklmmnmlml##',
    ' #lkmlkklllkkllmnmlklm#',
    '#lkkmlkkklkkjklmmmlkkln#',
    '#kklmlljkkkljkkmlmllklm#',
    '#llkklykkklmlklllyklkkl#',
    ' #lykkyykkkmllkyykklykl#',
    '  #kyy##yyyllyy##yyy#yk#',
    '   ###  ###yy#  #DDE# #',
    '           ##   #DDE#',
    '                #DEF#',
    '                #DEF#',
    '                ####'
  ];
  const boot = [
    ' #######',
    '#cddedcb#',
    '#cbbaaab#',
    ' #bcdbb#',
    ' #byybb#',
    ' #bcbacd##',
    ' #bcbbcccc##',
    ' #bdccccddec#',
    ' #cbbbbbbbbb#',
    ' #aaaaaaaaaa#',
    '  ##########'
  ];
  const sleeve = [
    '   ####',
    '  #uuww#',
    ' #twwwFw#',
    ' #uwFFww#',
    ' #uwFFFw#',
    ' #twFFww#',
    ' #suwuwu##',
    ' #stwwuwuu#',
    ' #tsuuwtss#',
    '  #sssttqq#',
    '   #######'
  ];
  const hand = [
    '      ######',
    '    ##ttuuuu##',
    ' ###suttuutttt#',
    '#uuuutttst#s#s#',
    '#tuttsss## # #',
    ' #######'
  ];
  const lamp = [
    '      ##',
    '     #yg#',
    '   ##gyyg##',
    '  #yfYYyyfy#',
    ' #ywYYwwYyyf#',
    ' #yYYYYYYyyy#',
    '#yYYYYYwwYYyf#',
    '#hyhyyhyyhyyh#',
    ' ## ##wy## ##',
    '     #yh#',
    '    #yfhg#',
    '     #hg#',
    '   ##gyyg##',
    '  #ghfyhhgg#',
    '   ########'
  ];
  const score = [
    '    ######   #######',
    '   #wwwwwu###uwwwwuw#',
    '   #wFwwwwusuwwwwFFw#',
    '   #uCCCCCwswCCCCCFw#',
    '  #wFDADDFwswDDADDwu#',
    '  #wCCCCCFwswCDADDwu#',
    '  #wwACwCFwswACCCCwu#',
    ' #wFwwwwFwtswFwwwwuw#',
    ' #wCACCDFwtswCCACCuw#',
    ' #wCADCDwutswDDADDuw#',
    '#wFCDCDFwuswCCCDDFwu#',
    '#wwwwwwwwuswwwwwwwuu#',
    '#uuuuuuuuustuuuuuuus#',
    ' #ssssssqsstsssssss#'
  ];
  const pedal = [
    '   #yh#',
    '  #yhg#',
    ' #yyhg#',
    '#yYyh#',
    ' ####'
  ];
  const leg = [
    '#dedb#',
    '#ecbb#',
    ' #db#',
    '#eyhc#',
    ' #da#',
    ' #cb#',
    ' #cb#',
    ' #cb#',
    ' #db#',
    '#fhcb#',
    '#dbba#',
    ' ####'
  ];
  function furniture(ctx, beat, press, time, better) {
    const finish = better ? starPiano : palette;
    const block = (x, y, width, height, color) => {
      ctx.fillStyle = finish[color];
      ctx.fillRect(x, y, width, height);
    };
    // Tufted cushion on turned walnut legs.
    sprite(ctx, 29, 53, leg);
    sprite(ctx, 42, 53, leg);
    block(27, 49, 24, 5, '#');
    block(28, 48, 22, 4, '#');
    block(28, 50, 22, 2, 'R');
    block(29, 49, 20, 1, 'p');
    block(30, 50, 15, 1, 'r');
    block(28, 52, 22, 1, 'd');
    for (let x = 30; x < 50; x += 5) block(x, 52, 1, 1, 'y');

    // Front panel, music rack and the sunlit mouldings above.
    block(66, 16, 46, 46, '#');
    block(67, 18, 24, 43, 'b');
    block(68, 20, 21, 16, 'c');
    block(69, 21, 19, 12, 'g');
    block(70, 22, 17, 11, 'b');
    block(70, 46, 18, 14, 'g');
    block(71, 47, 16, 13, 'a');
    block(72, 49, 14, 10, 'b');
    block(74, 49, 1, 9, 'c');
    block(83, 49, 1, 9, 'c');
    block(67, 59, 22, 2, 'c');
    block(67, 59, 21, 1, 'd');
    block(64, 15, 50, 4, '#');
    block(65, 16, 48, 1, 'f');
    block(66, 17, 46, 1, 'd');
    block(68, 18, 21, 1, 'h');
    block(68, 19, 21, 1, 'a');
    block(91, 17, 21, 1, 'c');
    block(91, 18, 20, 1, 'b');
    block(91, 16, 20, 1, 'e');
    block(91, 19, 20, 42, 'a');
    block(93, 20, 17, 41, 'b');
    block(94, 21, 16, 38, 'g');
    block(95, 22, 14, 36, 'a');
    block(96, 24, 12, 33, 'b');
    block(97, 25, 10, 31, 'a');
    block(98, 26, 9, 30, 'b');
    block(97, 22, 10, 1, 'c');
    block(99, 28, 1, 15, 'c');
    block(105, 46, 1, 8, 'c');
    block(96, 58, 12, 1, 'd');
    block(90, 60, 20, 2, 'b');
    block(90, 60, 20, 1, 'd');
    block(89, 62, 22, 1, '#');
    if (better) {
      // A brass star in a blue lacquer panel, catching the lamplight.
      block(94, 21, 16, 38, 'h');
      block(95, 22, 14, 36, 'a');
      block(96, 23, 12, 34, 'b');
      block(97, 24, 10, 32, 'c');
      block(97, 26, 10, 28, 'b');
      block(96, 21, 12, 1, 'Y');
      block(94, 23, 1, 32, 'y');
      block(97, 58, 11, 1, 'y');
      sprite(ctx, 96, 33, [
        '      y',
        '     hYh',
        '     hYy',
        '    hYYyh',
        'yyyYYYWYyyhhh',
        ' hYYWWYYyyhh',
        '  hYYYyyyyh',
        '   hYYyyhh',
        '   hYyyhhh',
        '   hyyhghh',
        '  hyh   ghh',
        '  hh     hg',
        '  h       g'
      ], finish);
      for (const start of [25, 47]) {
        sprite(ctx, 98, start, ['    y', 'h   Y   h', '  hYYYh', '    y', '    h'], finish);
      }
      if (Math.sin(time * 4) > .6) {
        block(100, 35, 1, 5, 'W');
        block(99, 37, 3, 1, 'W');
      }
    } else sprite(ctx, 99, 35, [
      '   g',
      '   h',
      '  ghg',
      ' ghbyg',
      'ghbybhg',
      ' ghbhg',
      '  ghg',
      '   h',
      '   g'
    ]);
    sprite(ctx, 105, 61, ['#dhha#','#aba#',' #ha#',' ###']);
    sprite(ctx, 68, 58, pedal);
    sprite(ctx, 73, 58, pedal);
    // Resolve each key into a stepped perspective view.
    for (let row = 0; row < 6; row++) {
      const start = 66 - row;
      block(start - 1, 35 + row, 28, 1, '#');
      for (let k = 0; k < 8; k++) {
        block(start + 3 * k, 35 + row, 3, 1, row === 5 ? 'C' : 'D');
        block(start + 3 * k, 35 + row, 2, 1, row === 5 ? 'E' : 'w');
        if (row < 3 && k !== 2 && k !== 6) {
          block(start + 2 + 3 * k, 35 + row, 2, 1, row === 0 ? 'A' : '#');
        }
      }
    }
    if (press > .1) {
      const strike = 61 + (beat * 3 + 1) % 7 * 3;
      block(strike, 39, 2, 2, 'y');
      block(strike + 1, 38, 2, 1, 'Y');
    }
    block(58, 41, 32, 4, '#');
    block(59, 42, 29, 1, 'e');
    block(59, 43, 29, 1, 'c');
    block(65, 44, 18, 1, 'a');
    block(83, 41, 7, 20, '#');
    block(84, 42, 5, 18, 'b');
    block(84, 44, 1, 15, 'e');
    block(85, 46, 1, 12, 'c');
    block(82, 60, 9, 3, '#');
    block(83, 60, 7, 1, 'd');
    block(83, 61, 7, 1, 'b');
    sprite(ctx, 84, 62, ['#dhha#',' #ha#',' ###']);
    sprite(ctx, 82, 17, [
      '       #edca#',
      '       #hcba#',
      '       #edca#',
      '        #dcba#',
      '        #dcba#',
      '        #ecba#',
      '        #dcba#',
      '        #dcba#',
      '        #dcba#',
      '        #dcba#',
      '        #dcba#',
      '        #dcca#',
      '        #dbba#',
      '        #ecba#',
      '        #ecba#',
      '       #fhcba#',
      '      #ehcba#',
      '     #deccba#',
      '    #fyhcba#',
      '   #edcccba#',
      '  #edcccba#',
      ' #edcbbba#',
      '#fhfcbbaa#',
      '#edccba#',
      '#ecbbba#',
      ' #cbbba#',
      ' #ayhba#',
      '  #dhc#',
      '   ###'
    ], finish);
    block(65, 32, 25, 3, '#');
    block(66, 32, 23, 1, 'h');
    block(66, 33, 23, 1, 'c');
    if (better) {
      block(66, 17, 46, 1, 'y');
      block(68, 18, 43, 1, 'g');
      block(90, 19, 1, 13, 'y');
      block(59, 42, 25, 1, 'y');
      block(84, 45, 1, 14, 'h');
      block(83, 60, 7, 1, 'y');
      block(67, 59, 16, 1, 'y');
      block(90, 60, 20, 1, 'y');
      sprite(ctx, 71, 49, ['h   y   h',' h hyh h','  hyYyh',' h hyh h','h   y   h'], finish);
    }
    sprite(ctx, 67, 19, score);
    sprite(ctx, 95, 2, lamp);
    if (Math.sin(time * 6) < 0) block(98, 7, 3, 2, 'w');
  }

  const catHead = [
    '  ##       ##',
    ' #yw#     #yw#',
    ' #wpw#####wpw#',
    ' #wswFwwwwwsw#',
    ' #EwwwFFFFwww#',
    '#EwwwFFFFFFwww#',
    '#EwwFFFFFFFFFw#',
    '#EwwwFFFFFFFww#',
    ' #EwwFsFFFwwPw#',
    ' #DEwwwwwpwuw#',
    '  #DEwwwaauu#',
    '   #########'
  ];
  const catBody = [
    '    #DEEEEw#',
    '   #Drrppprr#',
    '   #ERRrRyyR#',
    '  #DEEEEFhYF#',
    '  #EwwwwFFww#',
    ' #DEwFFFFFFFw#',
    ' #EwFFFFFFwFw#',
    '#EwwwwFFFFEFw#',
    '#EwwwwwwFEEFw#',
    '#EEwEEFwECEFw#',
    '#DEEwwFwEDwFF#',
    ' #DEEwwFF#EwwF#',
    '  ############'
  ];
  function cat(ctx, time) {
    const swing = Math.sin(time * 3);
    const tip = Math.round(swing * 2);
    const tailX = 6 + Math.round(Math.cos(time * 3));
    sprite(ctx, tailX, 55 + tip, [' ##', '#Fw#', '#wE#', '#Ew#', '#DE#']);
    sprite(ctx, tailX, 58 + Math.min(0, tip), ['#DE#', '#Ew#', '#Dw#', '#DE#', '#DE#', ' #EE#']);
    sprite(ctx, 6, 60, [
      ' #Eww######',
      ' #DEwwwwFwww#',
      '  #DEEwwwFFw#',
      '   ###DEEEEE#',
      '      ######'
    ]);
    sprite(ctx, 11, 52, catBody);
    const bob = Math.round(Math.sin(time * 2.5) * .6);
    const y = 42 + Math.min(0, bob);
    sprite(ctx, 12, y, catHead);
    if ((time + .65) % 3.8 < .21) {
      sprite(ctx, 18, y + 6, ['  #  #', '##    #']);
    } else {
      sprite(ctx, 18, y + 5, [' ##  #', ' W#  #', ' aa  a']);
    }
  }

  function flyingScarf(ctx, x, y, time) {
    // Two tails catch the same breeze with a small phase offset.
    for (let tail = 1; tail >= 0; tail--) {
      const length = tail ? 21 : 28;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const ripple = Math.sin(t * 8.3 - time * 3.1 + tail * .95);
        const rise = Math.round((1 + 1.7 * t) * ripple + tail * t * 4.5);
        const bottom = i >= length - 3;
        const color = i === length - 1 ? '#' : tail ? 'r' : 'p';
        const stripe = ['#', tail ? 'r' : 'P', color, color, tail ? 'R' : 'r', '#'];
        if (bottom) stripe.splice(1, i - length + 4);
        sprite(ctx, x - i, y + rise, stripe);
      }
    }
  }

  function player(ctx, girl, old, time, press, beat) {
    const bounce = Math.round(press * 1.5);
    const breathe = Math.sin(2.5 * time) > .3 ? -1 : 0;
    const lift = breathe + (press > 0.65 ? 1 : 0);
    const lean = (press > .5 ? 1 : 0) + (old ? 1 : 0);
    const cloth = girl ? girlClothes : palette;
    flyingScarf(ctx, 36 + lean, 29 + lift, time);
    sprite(ctx, 52, 46, ['####', '#AB#', '#AB#', '#AB#', '#ABB#', '#ABB#']);
    sprite(ctx, 54, 51, boot);
    sprite(ctx, 33, 43, trousers);
    sprite(ctx, 49, 54, boot);
    if (girl) sprite(ctx, 32, 43, skirt, cloth);
    sprite(ctx, 46, 31 + lift, sleeve);
    sprite(ctx, 52, 34, ['########', 'wstttttt', 'uttttttt', 'tsttttss', 'qqsssss#', '#######']);
    sprite(ctx, 58 + beat % 2, 31 + (beat % 2 ? 0 : bounce), hand);
    sprite(ctx, 33, 31 + lift, vest, cloth);
    sprite(ctx, 43, 32 + lift, sleeve);
    sprite(ctx, 50 + beat % 2, 35 + (beat % 2 ? bounce : 0), hand);
    head(ctx, 32 + lean, 9 + lift, girl, old, time);
    sprite(ctx, 32 + lean, 28 + lift, scarf);
  }
  globalThis.drawPortrait = (ctx, girl) => {
    head(ctx, girl ? 3 : 2, 0, girl, false, 0, true);
    sprite(ctx, 3, 19, scarf);
  };
  globalThis.drawPianist = (ctx, {girl = false, old = false, time = 0, press = 0, beat = 0, better = false} = {}) => {
    furniture(ctx, beat, press, time, better);
    if (!old) cat(ctx, time);
    // The little bell from the cat's collar rests beside the sheet music.
    else sprite(ctx, 78, 10, ['  ######', ' #rrpppr#', '  #YYy##', '   #g#']);
    player(ctx, girl, old, time, press, beat);
  };
})();
