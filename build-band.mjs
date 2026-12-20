import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const file=p=>new URL(p,import.meta.url);
const read=p=>readFileSync(file(p),'utf8');
const embed=(mime,p)=>'data:'+mime+';base64,'+readFileSync(file(p),'base64');
const backgrounds=['room','school','club','stage','ruins','forest','valley','greece'];
const art=Object.fromEntries(backgrounds.map(key=>[key,embed('image/webp','assets/'+key+'.webp')]));
const html=read('band.html')
  .replace('assets/star.svg',embed('image/svg+xml','assets/star.svg'))
  .replace(/<link rel="stylesheet" href="([^"]+)">/,(_,href)=>'<style>'+read(href).replace('../assets/pixel.woff2',embed('font/woff2','assets/pixel.woff2'))+'</style>')
  .replace('<body>',()=>'<body><script>globalThis.BandArt='+JSON.stringify(art)+'</script>')
  .replace(/<script src="([^"]+)"><\/script>/g,(_,src)=>'<script>\n'+read(src)+'\n</script>')
  .replace('</body>',()=>'<!-- Font license\n'+read('assets/OFL.txt')+'\n-->\n</body>');
mkdirSync(file('output'),{recursive:true});
writeFileSync(file('output/星奏旅人 · 六幕巡演.html'),html);
if(process.argv.includes('--pages')){
  mkdirSync(file('docs'),{recursive:true});
  writeFileSync(file('docs/index.html'),html);
}
