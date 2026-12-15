import {readFile,writeFile} from 'node:fs/promises';
import {Script} from 'node:vm';
const dist=new URL('./dist/',import.meta.url);
const read=(name,encoding)=>readFile(new URL(name,dist),encoding);
const html=await read('index.html','utf8');
const cssFiles=Array.from(html.matchAll(/<link rel="stylesheet" href="\.\/([\w.-]+)">/g),m=>m[1]);
const css=(await Promise.all(cssFiles.map(f=>read(f,'utf8')))).join('\n');
const artwork=[...new Set(Array.from(css.matchAll(/url\(['"]?\.\/([\w.-]+)/g),m=>m[1]))];
const assets=await Promise.all(artwork.map(name=>read(name)));
const mime={woff2:'font/woff2',jpeg:'image/jpeg',jpg:'image/jpeg',png:'image/png',webp:'image/webp'};
const styles=artwork.reduce((source,name,i)=>source.replaceAll('./'+name,'data:'+mime[name.split('.').at(-1)]+';base64,'+assets[i].toString('base64')),css);
const modules=await Promise.all(['schedule','economy','goals','abilities','dots','scenarios','politics','committee','watch','press','inaugural','newspaper','game','verdict','score','ranking','career','lobby','quick','share','ui'].map(name=>read(name+'.mjs','utf8')));
const js=modules.map(source=>source.replace(/^import .*;\r?\n/gm,'').replace(/^export /gm,'')).join('\n');
new Script(js);
const page=html.replace(/<link rel="stylesheet" href="\.\/[\w.-]+">\s*/g,'')
 .replace('</head>',()=>'<style>'+styles+'</style></head>')
 .replace('<script type="module" src="./ui.mjs"></script>','')
 .replace('</body>',()=>'<script>'+js.replaceAll('</script','<\\/script')+'</script></body>');
await writeFile(new URL('./play.html',import.meta.url),page);
