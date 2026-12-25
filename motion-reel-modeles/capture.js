// Filme la vraie vitrine : node capture.js <index.html de la vitrine préparée>  ->  ecrans/
const {chromium}=require('playwright'),fs=require('fs');const src=process.argv[2],O=__dirname+'/ecrans/';
const open=async(b,o={})=>{const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,...o});p.on('pageerror',e=>console.log('ERR',e.message));await p.goto('file://'+src);await p.waitForTimeout(700);return p};
const J={type:'jpeg',quality:92};const n3=i=>String(i).padStart(3,'0');
(async()=>{const b=await chromium.launch();await Promise.all([
(async()=>{const p=await open(b);await p.evaluate(()=>{K.S.ok=0;K.S.h=1;K.setp(0);K.fanb()});
 for(let i=0;i<=40;i++){await p.evaluate(k=>{K.fan(k);const s=document.getElementById('sl');s.classList.remove('f');s.style.setProperty('--x',k*(s.clientWidth-68)+'px');s.style.setProperty('--k',k)},i/40);await p.screenshot({...J,path:O+'gate'+n3(i)+'.jpg'})}
 // dos et faces des cartes, seuls sur fond transparent
 const q=await open(b,{deviceScaleFactor:3});
 await q.evaluate(()=>{K.S.ok=0;K.S.h=1;K.setp(0);K.fanb()});
 const solo=async(f,w,h,name,a)=>{await q.evaluate(([f,w,h,a])=>{document.getElementById('solo')?.remove();const d=document.createElement('div');d.id='solo';d.style.cssText=`position:fixed;left:0;top:0;width:${w}px;height:${h}px;z-index:9999;font:17px/1.45 Figtree;color:#fff`;d.innerHTML=(new Function('a',f))(a);document.documentElement.append(d);document.body.style.visibility='hidden';document.documentElement.style.background=document.body.style.background='transparent';document.getElementById('amb').style.display='none'},[f,w,h,a]);await q.screenshot({path:O+name,omitBackground:true,clip:{x:0,y:0,width:w,height:h}})};
 for(let i=0;i<5;i++)await solo("const c=document.querySelectorAll('.cd')[a].cloneNode(true);c.style.cssText='position:absolute;left:0;top:0;margin:0;width:350px;height:522px;transform:none;opacity:1;box-shadow:none;visibility:visible';c.classList.add('tp');return c.outerHTML",350,522,'carte'+i+'.png',i);
 await solo("return '<div class=fc style=\"left:0;top:0;width:350px;height:522px;--rr:32px\"><div class=in3 style=\"transform-style:flat\"><div class=k style=\"transform:none;box-shadow:none;backface-visibility:visible\"><i></i></div></div></div>'",350,522,'dos.png');
 for(const i of [0,1,2,3,4]){await solo("return '<div style=\"width:300px;height:300px\">'+K.chip(a).replace('<svg ','<svg style=\"width:300px;height:300px;stroke:none\" ')+'</div>'",300,300,'jeton'+i+'.png',i);await solo("return '<div class=mc style=\"width:300px;height:300px;position:relative\">'+K.chip(a,'d').replace('<svg ','<svg style=\"width:300px;height:300px;stroke:none\" ')+'<i class=pq></i></div>'",300,300,'pile'+i+'.png',i)}
 await solo("return '<div style=\"width:300px;height:329px;background:var(--pe) center/contain no-repeat\"></div>'",300,329,'peche.png');
 for(const j of [0,1,2])await solo("const g=['40% 30%','62% 42%','48% 26%'][a],h=['60%','30%','66%'][a],r=[160,200,140][a];return `<div style=\"width:300px;height:400px;background-image:radial-gradient(45% 34% at ${g},#fff9,#fff0),radial-gradient(60% 40% at ${h} 72%,#0005,#0000),linear-gradient(${r}deg,#f0a3b6,#a83a5c)\"></div>`",300,400,'flou'+j+'.png',j);
})(),
(async()=>{const p=await open(b);await p.evaluate(()=>{document.getElementById("gate").remove();K.S.h=1});for(let i=0;i<=90;i++){await p.evaluate(x=>K.setp(x),i/30);await p.waitForTimeout(i%30==16?320:12);await p.screenshot({...J,path:O+'deck'+n3(i)+'.jpg'})}})(),
(async()=>{const p=await open(b);await p.evaluate(()=>{document.getElementById("gate").remove();K.S.h=1});await p.evaluate(()=>K.show(0));await p.waitForTimeout(1200);const m=await p.evaluate(()=>{const w=document.querySelector('#pf .wr');return Math.min(620,w.scrollHeight-w.clientHeight)});console.log('scroll',m);for(let i=0;i<=45;i++){await p.evaluate(y=>document.querySelector('#pf .wr').scrollTop=y,m*i/45);await p.screenshot({...J,path:O+'prof'+n3(i)+'.jpg'})}})(),
(async()=>{const p=await open(b);await p.evaluate(()=>{document.getElementById('gate').remove();location.hash='jetons'});await p.waitForTimeout(500);await p.evaluate(()=>{K.pack(1)});await p.waitForTimeout(900);const cdp=1;
 for(let i=0;i<60;i++){await p.screenshot({...J,path:O+'jet'+n3(i)+'.jpg'})}})()]);
await b.close()})()
