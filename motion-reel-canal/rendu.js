// node rendu.js <variante 1-4> <dossier> <n° ouvrier> <nb ouvriers>   |   node rendu.js <variante> <dossier> t 1.2 3.4 ...
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');const [,,VA,D,a,...R]=process.argv;fs.mkdirSync(D,{recursive:true});const RA=path.join(__dirname,'..');
const TY={js:'text/javascript',html:'text/html',json:'application/json',png:'image/png',jpg:'image/jpeg',woff2:'font/woff2'};
const srv=http.createServer((q,s)=>{const f=path.join(RA,path.normalize(decodeURIComponent(q.url.split('?')[0])));if(!f.startsWith(RA)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){s.writeHead(404);return s.end()}s.writeHead(200,{'content-type':TY[f.split('.').pop()]||'application/octet-stream'});fs.createReadStream(f).pipe(s)}).listen(0,'127.0.0.1',async()=>{
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1080,height:1920}});
p.on('pageerror',e=>{console.log('ERR',e.stack.slice(0,400));process.exit(1)});p.on('console',m=>/error/i.test(m.type())&&console.log(m.text().slice(0,1500)));
await p.goto(`http://127.0.0.1:${srv.address().port}/motion-reel-canal/film.html?v=${VA}`);await p.waitForFunction('window.pret',null,{timeout:90000});const V=VA==='4';
const im=async(t,f)=>{await p.evaluate(t=>render(t),t);await p.screenshot(V?{path:f+'.tmp',type:'png'}:{path:f+'.tmp',type:'jpeg',quality:96});fs.renameSync(f+'.tmp',f)};
if(a==='t'){for(const t of R)await im(+t,`${D}/t${VA}_${(+t).toFixed(2).padStart(5,'0')}.jpg`)}
else{const N=Math.round(await p.evaluate('DUR')*60);// flou de mouvement (6 sous-images) quand ça va vite ; jamais sur fond vert, pour une incrustation nette
for(let i=+a;i<N;i+=+R[0]){const n=String(i).padStart(5,'0'),k=!V&&await p.evaluate(t=>flou(t),i/60)?6:1;for(let j=0;j<k;j++){const f=`${D}/${n}${k>1?'_'+j:''}.${V?'png':'jpg'}`;if(!fs.existsSync(f))await im(Math.max(0,i/60+(k>1?(j-2.5)/6*.5/60:0)),f)}}}
await b.close();srv.close()})
