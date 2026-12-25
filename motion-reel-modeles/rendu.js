// node rendu.js <dossier> <n° ouvrier> <nb ouvriers>          -> images jpg à 60 i/s
// node rendu.js <dossier> t 1.2 3.4 ...                        -> images d'essai
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');const [,,D,a,...R]=process.argv;fs.mkdirSync(D,{recursive:true});
const TY={js:'text/javascript',html:'text/html',json:'application/json',png:'image/png',jpg:'image/jpeg',woff2:'font/woff2'};
const srv=http.createServer((q,s)=>{const f=path.join(__dirname,path.normalize(decodeURIComponent(q.url.split('?')[0])));if(!f.startsWith(__dirname)||!fs.existsSync(f)){s.writeHead(404);return s.end()}s.writeHead(200,{'content-type':TY[f.split('.').pop()]||'application/octet-stream'});fs.createReadStream(f).pipe(s)}).listen(0,'127.0.0.1',async()=>{
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1080,height:1920}});
p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>/error/i.test(m.type())&&console.log(m.text().slice(0,900)));
await p.goto(`http://127.0.0.1:${srv.address().port}/film.html`);await p.waitForFunction('window.pret',null,{timeout:60000});
const im=async(t,f)=>{await p.evaluate(t=>render(t),t);await p.screenshot({path:f+'.tmp',type:'jpeg',quality:96});fs.renameSync(f+'.tmp',f)};
if(a==='t'){const t0=Date.now();for(const t of R)await im(+t,`${D}/t${(+t).toFixed(2).padStart(5,'0')}.jpg`);console.log('ms/image',(Date.now()-t0)/R.length)}
else{const N=Math.round(await p.evaluate('DUR')*60);// flou de mouvement : 6 sous-images pendant les vols de caméra et les grands gestes
const FL=[[7.9,8.9],[11.7,12.7],[21.8,23.8],[30.2,32.2],[39.9,42.0],[48.8,51.0]];
for(let i=+a;i<N;i+=+R[0]){const n=String(i).padStart(5,'0');const k=FL.some(([x,y])=>i/60>=x&&i/60<y)?6:1;for(let j=0;j<k;j++){const f=`${D}/${n}${k>1?'_'+j:''}.jpg`;if(!fs.existsSync(f))await im(i/60+(k>1?(j-2.5)/6*.5/60:0),f)}}}
await b.close();srv.close()})
