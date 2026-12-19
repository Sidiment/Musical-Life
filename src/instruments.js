// Each line is one pixel row. Spaces are transparent. A one-pixel contour
// around the 22 × 22 drawing keeps the instruments readable on bright keys.
globalThis.instrumentIcon = (() => {
  const colors = {
    k: '#241733', d: '#463054', v: '#71618d', i: '#827fb5',
    l: '#b6c2e5', w: '#fff9e5', c: '#b7f6f6', t: '#47b1c4',
    r: '#7d3042', s: '#b54b38', a: '#f28540', o: '#ffb849',
    y: '#ffe37a', b: '#b77456'
  };

  const sprites = {
    piano: [
      ' aooooooooooooooooooa',
      'oyyyyyyyyyyyyyyyyyyyos',
      'oaasssssssssssssssssar',
      'askkkkkkkkkkkkkkkkkksr',
      'awkvwkvwwiwwkvwkvwkvws',
      'awkdwkdwwiwwkdwkdwkdws',
      'awkkwkkwwiwwkkwkkwkkws',
      'awkkwkkwwiwwkkwkkwkkws',
      'awkkwkkwwiwwkkwkkwkkws',
      'awwiwwiwwiwwiwwiwwiwws',
      'awwiwwiwwiwwiwwiwwiwws',
      'awwiwwiwwiwwiwwiwwiwws',
      'sllvllvllvllvllvllvlls',
      'rssssssssssssssssssssr',
      ' rrrrrrrrrrrrrrrrrrrr'
    ],
    violin: [
      '                   ao',
      '                r ays',
      '                 oas',
      '              r okr r',
      '               okr',
      '          aoa dkr r',
      '         oyyadkr',
      '        oyoaakrs',
      '        osakkryoa',
      '         akkrayoa',
      '    ooo aakkraasr',
      '   oyyosaasaasrr',
      '  aooskasyoss',
      ' oyyaksyoask',
      'oyooayowaks',
      'oyaskkooaaas',
      'oaakkrssaasr',
      'oakkrsaassr',
      'skkraaassr',
      ' rkassrrr',
      ' drsrr',
      'd'
    ],
    cello: [
      '        oa',
      '       oys',
      '     r oas r',
      '       akr         w',
      '     r akr r       b',
      '       kdk        wb',
      '     oakdks       bs',
      '    oyykdkaas    wb',
      '   oyoakdkaasr   bs',
      '   oyaakkkaasr  wb',
      '    saakkkasr   bs',
      '     oakkkas   wb',
      '    oasldlasr  bs',
      '  aoykalllaksswb',
      ' oyyaasyyysoaabs',
      ' oyaaskkkkkasrs',
      ' oyaaasdkdassr',
      ' saaaaskkksasr',
      '  ssaaskkksrr',
      '   rrrrddrrr',
      '        i',
      '        d'
    ],
    flute: [
      '                   cl',
      '                  wlit',
      '               lwltld',
      '               cwcid',
      '               wlit',
      '            iwltlv',
      '            wcwid',
      '            wlit',
      '         iwltcid',
      '         wcwiv',
      '         wllt',
      '      iwltcid',
      '      wcwiv',
      '      wllt',
      '     wllid',
      '    clliv',
      '  cwltiv',
      ' wkcciv',
      ' wwliv',
      'wltil',
      'clid',
      ' iv'
    ],
    harp: [
      '  oo',
      ' oyyao          aooy',
      'oywwyyooa      oyywoa',
      'oyyayyyyyooooyyoyyysa',
      ' asoaaooyyyyyyossasr',
      '  osa l laoaoas oa',
      '  yoa w l l l  oos',
      '  yoa l w l w oyar',
      '  yoa l l w l oyas',
      '  yoa w l l woyasr',
      '  yoa l w l oyasr',
      '  yoa l l w oyasr',
      '  yoa w l loyyas',
      '  yoa l w oyyasr',
      '  yoa l loyyaas',
      '  yoa w oyyyaar',
      '  yoa loyyaasr',
      '  yoa oyyassr',
      ' oyyoyyassrr',
      '  oooassrr',
      ' oyyyooaaao',
      ' aasssssssrr'
    ],
    clarinet: [
      '                    i',
      '                   lid',
      '                  ilk',
      '                 ivk',
      '                wlkk',
      '                vli',
      '             ivdkv',
      '            wwdkv',
      '            idlkw',
      '          widklv',
      '          lwdv',
      '         ivdkw',
      '       widlki',
      '       livdk',
      '      ivdkw',
      '    wilvki',
      '   iivklk',
      '  iivdkv',
      ' wlvddkv',
      '  wlvdkv',
      '   wldkv',
      '    wlki'
    ],
    sax: [
      '      oyyyo',
      '    oywwyyyy',
      ' ikvyaassoyo',
      'dkkvs     yos',
      '          yas        o',
      '         owas      oyw',
      '        wyos     oyyro',
      '        asoa   oyyrdro',
      '       oywas  oyrddkao',
      '      wyyoa  owrkkroyo',
      '      arosa  yyryyyyoa',
      '     oywya   owwyyyoa',
      '    iwyoas    ywyoas',
      '    aayoas    yyoas',
      '   oywyoa    oyyos',
      '   yyoaas    ywyoa',
      '  owyyoas   oyyyoa',
      '  ywwyyoaaoyyyyoas',
      '  oyyyyyyywwyyoas',
      '   ooyyyyyyyooas',
      '    saoooooaass',
      '     rssssssr'
    ],
    harmonica: [
      '   illlllllllllllllv',
      '  lwccccwwwwwwwwwwlii',
      ' lccwwwwwwwwllcccllliv',
      'lwwwwwwwwllllllllllllv',
      'llwiiwllllliillllilliv',
      'iiiiiiiiiiiiiiiiiiiiiv',
      'ryyyyyyyyyyyyyyyyyyyys',
      'akkykkykkykkykkykkykks',
      'akkokkokkokkokkokkokks',
      'roooooooooooooooooooos',
      'llwwwwwwlllllliiiiiiiv',
      ' ivvvviiiiiiivvvvvvvd'
    ],
    horn: [
      '                   o',
      '                 oya',
      '               oyyas',
      '             oyyyoas',
      '            oyyaooas',
      ' yo        oyyaasoas',
      ' aooyya   oyyaassras',
      ' yo   oa oyyassr  as',
      '      aoyyasrr     s',
      '    ooyyyyoa',
      '   oyyaassoyoa',
      '  oya  o o aoys',
      ' oya  yoyoy aoys',
      ' oya  assas  aos',
      ' yoa oyoyoy  aos',
      ' yoa yaaass  aos',
      ' oya oyyyyosaos',
      ' aoyaoaaassoys',
      '  aoyyaaaoyas',
      '   aoyyyyyaas',
      '    aaaaasss',
      '      rssr'
    ],
    bells: [
      '  cyw             wy',
      ' ywwyl           ywwy',
      ' oyyos           oyyos',
      '  oas            aoas',
      '    o            o',
      '     o          o',
      '      o        o',
      '       s      s',
      '  ww    s    s',
      '  cc ww  s  s',
      '  li cc ww s',
      ' sccsllsccswws',
      ' accaccallaccawwa',
      '  cc cc cc ll cc ww',
      '  cc cc cc cc ll cc',
      '  cc cc cc cc cc ll',
      '  cc cc cc cc cc ii',
      ' accaccaccallaiias',
      ' sllsllsllsiissr',
      '  cc cc ii',
      '  cc ii',
      '  ii'
    ],
    guitar: [
      '                  aoo',
      '                l ays',
      '               w oas l',
      '              l oas w',
      '               vrs l',
      '              vrd',
      '             lrd',
      '        aoo vrd',
      '       oyoovrd',
      '      ayoalrdas',
      '      oyoirdoyas',
      '     oooirdyoosr',
      '  aooyyrkkrooasr',
      ' oyyyoakkkkaasr',
      'oyyyooakkkksrr',
      'oyyoasorskrs',
      'oyoaksoooasr',
      'oyookkoyyaar',
      'oyaoakkyoasr',
      ' ayoookoasr',
      '  aoooaasr',
      '   sssrr'
    ],
    baton: [
      '                   ww',
      '                  wwli',
      '     y           wwli',
      '     y          wwli',
      '    ywy        wwli',
      '  yywwwyy     wwli',
      '    ywy      wwli',
      '     y      wwli',
      '     y     wwli',
      '          wwli',
      '         wwli',
      '        wwli',
      '       wwli      y',
      '     oywli       y',
      '    aayoa       ywy',
      '   oasry      yywwwyy',
      '  oasrr         ywy',
      ' yasrr           y',
      'oasrr            y',
      'yasr',
      ' as'
    ]
  };

  function draw(rows) {
    const pixels = Array.from({ length: 24 }, () => Array(24).fill(' '));
    const top = Math.floor((24 - rows.length) / 2);
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        if (row[x] === ' ') continue;
        const line = pixels[y + top];
        line[x + 1] = row[x];
        if (line[x] === ' ') line[x] = 'k';
        if (line[x + 2] === ' ') line[x + 2] = 'k';
        if (pixels[y + top - 1][x + 1] === ' ') pixels[y + top - 1][x + 1] = 'k';
        pixels[y + top + 1][x + 1] = 'k';
      }
    });

    // Group horizontal runs by color into paths, keeping the DOM small.
    const paths = {};
    pixels.forEach((line, y) => {
      for (let x = 0; x < 24;) {
        const color = line[x];
        const start = x++;
        while (line[x] === color) x++;
        if (color !== ' ') {
          paths[color] = (paths[color] || '') + `M${start} ${y}h${x - start}v1H${start}Z`;
        }
      }
    });
    const body = Object.entries(paths)
      .map(([color, path]) => `<path fill="${colors[color]}" d="${path}"/>`).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24" aria-hidden="true" shape-rendering="crispEdges">${body}</svg>`;
  }

  const icons = new Map(Object.entries(sprites).map(([id, rows]) => [id, draw(rows)]));
  return id => icons.get(id) || '';
})();
