// Standalone offline builds share all charts and controls.
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
const file=p=>new URL(p,import.meta.url);
const read=p=>readFileSync(file(p),'utf8');
const embed=(mime,p)=>'data:'+mime+';base64,'+readFileSync(file(p),'base64');
const art={};
for(const id of ['room','attic','school','club','stage','forest','valley','greece','ruins','glacier','hall']){
  art[id]=embed('image/webp','assets/'+id+'.webp');
}
const scripts=[];
const html=read('stellar.html')
  .replaceAll('assets/star.svg',embed('image/svg+xml','assets/star.svg'))
  .replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,href)=>'<style>'+read(href).replace('../assets/pixel.woff2',embed('font/woff2','assets/pixel.woff2'))+'</style>')
  .replace(/<script defer src="([^"]+)"><\/script>/g,(_,src)=>{scripts.push(read(src));return ''})
  .replace('</body>',()=>['<script>globalThis.gameArtwork='+JSON.stringify(art)+'</script>',
    ...scripts.map(src=>'<script>\n'+src+'\n</script>'),'<!-- Font license\n'+read('assets/OFL.txt')+'\n-->','</body>'].join('\n'));
// GitHub Pages serves this same offline build. The ?playtest link opens the picker.
mkdirSync(file('docs/five/'),{recursive:true});
writeFileSync(file('docs/five/index.html'),html);
writeFileSync(file('星奏旅人 · 五颗星.html'),html);
writeFileSync(file('星奏旅人 · Playtest.html'),html.replace('<html lang="zh-CN">','<html lang="zh-CN" data-playtest>').replace('<title>星奏旅人 · 五颗星</title>','<title>星奏旅人 · 五颗星 Playtest</title>'));
