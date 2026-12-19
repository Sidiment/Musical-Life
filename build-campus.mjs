// Keep the offline build separate unless explicitly packaging the campus Pages route.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createRequire} from 'node:module';
const file=p=>new URL(p,import.meta.url);
const read=p=>readFileSync(file(p),'utf8');
const embed=(mime,p)=>'data:'+mime+';base64,'+readFileSync(file(p),'base64');
const scripts=[];
const trial=process.argv.includes('--trial');
const pages=process.argv.includes('--pages');
if(pages&&!trial)throw Error('Use --trial --pages to publish the campus playtest.');
let template=read('campus.html');
if(trial){
  const compile=createRequire(import.meta.url)('./analysis/arrange-trial.cjs');
  const parts=compile();
  scripts.push('globalThis.CampusParts='+JSON.stringify(parts)+';');
  template=template.replace('<title>星奏旅人 · 校园合奏','<title>星奏旅人 · 校园试弹')
    .replace('</head>','<link rel="stylesheet" href="src/campus-panel.css">\n</head>')
    .replace('<script defer src="src/campus.js"></script>',
      ['campus-budget','campus-record','campus-trial','campus-report','campus-panel','campus']
        .map(name=>'<script defer src="src/'+name+'.js"></script>').join('\n'));
}
const html=template
  .replaceAll('assets/star.svg',embed('image/svg+xml','assets/star.svg'))
  .replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,href)=>'<style>'+read(href).replace('../assets/pixel.woff2',embed('font/woff2','assets/pixel.woff2'))+'</style>')
  .replace(/<script defer src="([^"]+)"><\/script>/g,(_,src)=>{scripts.push(read(src));return ''})
  .replace('</body>',()=>['<script>globalThis.campusArt='+JSON.stringify(embed('image/webp','assets/school.webp'))+'</script>',
    ...scripts.map(src=>'<script>\n'+src+'\n</script>'),'<!-- Font license\n'+read('assets/OFL.txt')+'\n-->','</body>'].join('\n'));
mkdirSync(file('output/'),{recursive:true});
writeFileSync(file(trial?'output/星奏旅人 · 校园试弹.html':'output/星奏旅人 · 校园合奏.html'),html);
if(pages){
  mkdirSync(file('docs/campus/'),{recursive:true});
  writeFileSync(file('docs/campus/index.html'),html);
}
