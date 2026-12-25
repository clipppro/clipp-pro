import {T,$,V,PI,cl,sg,mix,out,inn,res,mv,ss,E,X,M,Z,rnd,LOGO,r,S,cam,tex,toile,uP,peche} from './commun.js';
const VAR=+new URLSearchParams(location.search).get('v')||1;window.DUR=[0,12.8,12.2][VAR];const G=$('c').getContext('2d'),W=1080,H=1920;
const FR='#e8124f',CL='#ff5c86',NO='#17040c',BO='#4a0b24',OR='#ffd08a';
// ---------- dessin
const police=(s,w=600,f='Fig')=>`${f==='Play'?'italic ':''}${w} ${s}px ${f}`;
const avec=(f)=>{G.save();f();G.restore()};
const larg=(s,sz,w,f,ls=-.03)=>{G.save();G.font=police(sz,w,f);G.letterSpacing=ls*sz+'px';const m=G.measureText(s).width;G.restore();return m};
const ecrit=(s,x,y,sz,o={})=>avec(()=>{G.font=police(sz,o.w??600,o.f);G.letterSpacing=(o.ls??-.03)*sz+'px';G.textAlign=o.a??'left';G.textBaseline='alphabetic';G.globalAlpha*=o.al??1;if(o.b>.3)G.filter=`blur(${o.b}px)`;G.fillStyle=o.c??'#fff';G.fillText(s,x,y)});
const deg=(y0,y1,...c)=>{const g=G.createLinearGradient(0,y0,0,y1);c.forEach((k,i)=>g.addColorStop(i/(c.length-1),k));return g};
const degX=(x0,x1,...c)=>{const g=G.createLinearGradient(x0,0,x1,0);c.forEach((k,i)=>g.addColorStop(i/(c.length-1),k));return g};
const rr=(x,y,w,h,q)=>{G.beginPath();G.roundRect(x,y,Math.max(0,w),Math.max(0,h),Math.max(0,Math.min(q,w/2,h/2)))};
// phrase : lignes de mots [texte, couleur?] centrées, chaque mot monte en fondu
const phrase=(t,a,L,cx,y,sz,o={})=>{let n=0;L.forEach((l,j)=>{const sp=sz*.25,w=l.map(m=>larg(m[0],sz,o.w??650));let x=cx-(w.reduce((p,q)=>p+q,0)+sp*(l.length-1))/2;l.forEach((m,i)=>{const p=E(t,a+n*(o.d??.085),.5);if(p>0)ecrit(m[0],x,y+j*sz*1.16+(1-p)*sz*.42,sz,{w:o.w??650,c:m[1]??o.c??NO,al:cl(p*1.3),b:(1-p)*8});x+=w[i]+sp;n++})})};
const teinte=(c,p)=>{const x=toile(LOGO.width,LOGO.height).canvas,g=x.getContext('2d');g.drawImage(LOGO,0,0);g.globalCompositeOperation='source-in';const X=LOGO.width*.795;g.save();g.beginPath();g.rect(0,0,X,x.height);g.clip();g.fillStyle=c;g.fillRect(0,0,x.width,x.height);g.restore();return x};
const teinteL=(c,p0,p1)=>{const w=LOGO.width,h=LOGO.height,x=document.createElement('canvas');x.width=w;x.height=h;const g=x.getContext('2d');g.drawImage(LOGO,0,0);g.globalCompositeOperation='source-atop';g.fillStyle=c;g.fillRect(0,0,w*.795,h);const d=g.createLinearGradient(0,0,0,h);d.addColorStop(0,p0);d.addColorStop(1,p1);g.fillStyle=d;g.fillRect(w*.795,0,w,h);return x};
const logoB=teinteL('#fff','#fff0dc','#ffd2b0'),logoF=teinteL(BO,'#ff8a5c',FR);
const logo=(im,cx,cy,w,al=1)=>avec(()=>{G.globalAlpha*=al;const h=w*im.height/im.width;G.drawImage(im,cx-w/2,cy-h/2,w,h)});
const pecheIc=(c0,c1)=>{const w=LOGO.width,x=document.createElement('canvas');x.width=x.height=LOGO.height;const g=x.getContext('2d');g.drawImage(LOGO,-(w-LOGO.height*.965),0);g.globalCompositeOperation='destination-out';g.beginPath();g.moveTo(0,190);g.lineTo(26,190);g.lineTo(26,276);g.lineTo(0,276);g.fill();g.globalCompositeOperation='source-atop';const d=g.createLinearGradient(0,0,0,x.height);d.addColorStop(0,c0);d.addColorStop(1,c1);g.fillStyle=d;g.fillRect(0,0,x.width,x.height);return x};
// ---------- fonds et volumes : rendus en 3D puis posés dans l'image
const cq=new T.OrthographicCamera(-1,1,1,-1,0,1);
const fond=(frag,u)=>{const s=new T.Scene,m=new T.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,transparent:true,blending:0,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 u;'+frag});const q=new T.Mesh(new T.PlaneGeometry(2,2),m);q.frustumCulled=false;s.add(q);return()=>{r.render(s,cq);G.drawImage(r.domElement,0,0)}};
const volume=()=>{r.render(S,cam);G.drawImage(r.domElement,0,0)};
const PU=1920/5.895,wx=x=>(x-540)/PU,wy=y=>(960-y)/PU;
const NOI='vec2 h2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h2(i).x,h2(i+vec2(1,0)).x,f.x),mix(h2(i+vec2(0,1)).x,h2(i+vec2(1,1)).x,f.x),f.y);}';
const clair=()=>{const g=G.createRadialGradient(540,900,300,540,900,1250);g.addColorStop(0,'#fff');g.addColorStop(.38,'#fff');g.addColorStop(.75,'#f1dde2');g.addColorStop(1,'#cfaab5');G.fillStyle=g;G.fillRect(0,0,W,H)};
const pilule=(cx,cy,w,h,q,c,o={})=>avec(()=>{G.translate(cx,cy);G.rotate(o.r??0);if(o.s!==0){G.shadowColor=o.sc??'rgba(120,8,45,.28)';G.shadowBlur=50;G.shadowOffsetY=24}rr(-w/2,-h/2,w,h,q);G.fillStyle=c==='F'?deg(-h/2,h/2,'#d20a45','#ff4d78'):c==='N'?deg(-h/2,h/2,'#3a0a1e','#1a040d'):c;G.fill();G.shadowColor='transparent';if(o.f){G.clip();o.f()}});
const duo=(a,b,sz,y,p=1,q=1,c='#fff')=>{const wa=larg(a,sz,450),wb=larg(b,sz,750),sp=sz*.25,x=-(wa+wb+sp)/2;ecrit(a,x,y+(1-p)*sz*.8,sz,{w:450,al:p,c});ecrit(b,x+wa+sp,y+(1-q)*sz*.8,sz,{w:750,al:q,c})};
let scene;
// ================= 1. d'après le modèle « carte » =================
if(VAR===1){
const carte=toile(1040,650);{const x=carte,g=x.createLinearGradient(0,0,300,650);g.addColorStop(0,'#c4003e');g.addColorStop(.55,'#f0245c');g.addColorStop(1,'#ff6a8c');x.fillStyle=g;x.fillRect(0,0,1040,650);const l=x.createRadialGradient(820,-60,0,820,-60,760);l.addColorStop(0,'rgba(255,210,180,.42)');l.addColorStop(1,'rgba(255,210,180,0)');x.fillStyle=l;x.fillRect(0,0,1040,650)}
const puce=x=>{x.beginPath();x.roundRect(0,0,150,118,24);const g=x.createLinearGradient(0,0,150,118);g.addColorStop(0,'#fff1cf');g.addColorStop(.5,'#ffcf86');g.addColorStop(1,'#e9a24e');x.fillStyle=g;x.fill();x.strokeStyle='rgba(120,50,10,.45)';x.lineWidth=4;x.beginPath();x.moveTo(0,40);x.lineTo(48,40);x.lineTo(48,78);x.lineTo(0,78);x.moveTo(150,40);x.lineTo(102,40);x.lineTo(102,78);x.lineTo(150,78);x.moveTo(48,59);x.lineTo(102,59);x.stroke()};
const carteP=toile(1040,650);carteP.drawImage(carte.canvas,0,0);carteP.save();carteP.translate(80,250);puce(carteP);carteP.restore();carteP.drawImage(logoB,560,470,400,400*276/1174);carteP.t.needsUpdate=true;
const uS={t:{value:0},cy:{value:1},ap:{value:0},ca:{value:0},ct:{value:carteP.t},rz:{value:0},fl:{value:1}};
const scenePl=fond(`uniform float t,cy,ap,ca,rz,fl;uniform sampler2D ct;float bx(vec2 p,vec2 b,float q){vec2 d=abs(p)-b+q;return length(max(d,0.))+min(max(d.x,d.y),0.)-q;}
void main(){vec2 p=(u-.5)*vec2(1.125,2.)*.364;vec3 o=vec3(0.,2.05,7.4),f=normalize(vec3(0.,.98,0.)-o),x=vec3(1.,0.,0.),y=cross(x,f);vec3 d=normalize(f+p.x*x+p.y*y);
vec3 C=vec3(0.);float A=0.;vec3 gl=vec3(0.);
float a1=-.10,a2=.16*sin(t*.9+.5),cz=cos(rz),sz=sin(rz);vec3 cu=normalize(vec3(cos(a2),0.,-sin(a2))),cn=normalize(vec3(sin(a2),sin(a1)*-1.,cos(a2))),cv=cross(cn,cu);vec3 U=cu*cz+cv*sz,Vv=cv*cz-cu*sz;vec3 cc=vec3(0.,cy,0.);float tc=dot(cc-o,cn)/dot(d,cn);vec3 hc=o+d*tc-cc;vec2 q=vec2(dot(hc,U),dot(hc,Vv));vec2 cs=vec2(.80,.50);float sc=bx(q,cs,.075);float mc=smoothstep(.004,-.004,sc)*ca;vec3 Cc=texture2D(ct,q/cs*.5+.5).rgb;Cc+=vec3(1.,.55,.6)*.55*smoothstep(-.022,0.,sc)*smoothstep(-.5,.5,-q.y+q.x*.3);Cc*=mix(1.,.86+.14*smoothstep(-.55,.4,q.y),.8);mc*=smoothstep(-.55,.1,q.y+ (ca*2.4-1.3));
for(int i=0;i<3;i++){float fi=float(i);float yy=.30-.19*fi;float tp=(yy-o.y)/d.y;if(tp<0.)continue;if(tc<tp||i==0&&tc<tp){float w=mc*(1.-A);C+=Cc*w;A+=w;mc=0.;}
vec3 h=o+d*tp;vec2 b=vec2(.84+.17*fi,.66+.22*fi);float s=bx(h.xz,b,.20),k=smoothstep(0.,1.,ap*1.8-(2.-fi)*.35);float aa=.004+.0015*tp;float m=smoothstep(aa,-aa,s)*k;float an=atan(h.z,h.x);float hd=pow(.5+.5*cos(an-t*2.6+fi*1.1),5.);
vec3 F=i==0?mix(vec3(.62,.0,.20),vec3(1.,.20,.40),smoothstep(-.9,.9,h.z)):i==1?mix(vec3(.24,.0,.09),vec3(.50,.02,.17),smoothstep(-1.,1.,h.z)):mix(vec3(.10,.0,.045),vec3(.24,.01,.09),smoothstep(-1.,1.,h.z));if(i==0){F+=vec3(.5,.12,.16)*exp(-dot(h.xz,h.xz)*2.2)*ca;}
float ed=exp(-abs(s)*(i==0?34.:46.));F+=mix(vec3(1.,.15,.38),vec3(1.,.90,.84),hd)*ed*(i==0?(.55+1.5*hd):(.22+.55*hd));float w=m*(1.-A);C+=F*w;A+=w;gl+=(1.-A)*k*mix(vec3(1.,.08,.30),vec3(1.,.70,.62),hd)*exp(-max(s,0.)*(i==0?7.:10.))*(i==0?.50+.7*hd:.12+.20*hd)*step(0.,s);}
{float w=mc*(1.-A);C+=Cc*w;A+=w;}
vec3 B=vec3(.045,.004,.018)*(1.-.6*abs(u.y-.5)*2.)+vec3(.55,.02,.16)*pow(max(0.,1.-length((u-vec2(.5,1.04))*vec2(1.,1.5))),3.)*ap*.8+vec3(.55,.03,.16)*exp(-length((u-vec2(.5,.50))*vec2(1.7,2.3))*3.2)*ap*.55;
C=C+B*(1.-A)+gl;gl_FragColor=vec4(C*fl,1.);}`,uS);
peche.visible=true;
const CX=540,CY=900;const pts=[[-960,-150],[-720,-330],[-430,-270],[-200,-60],[60,110],[330,360],[590,600],[830,680],[1020,590],[1110,450]],cur=new T.CatmullRomCurve3(pts.map(p=>V(p[0],p[1],0)),false,'catmullrom',.5).getSpacedPoints(300);
const trace=(P,a,b,lw,c,fuse)=>{const n=P.length-1,i0=cl(a)*n,i1=cl(b)*n;if(i1-i0<.5)return;const at=k=>{const i=Math.min(n-1,k|0),f=k-i;return[mix(P[i].x,P[i+1].x,f),mix(P[i].y,P[i+1].y,f)]};avec(()=>{G.strokeStyle=c;G.fillStyle=c;G.lineCap=G.lineJoin='round';if(!fuse){G.lineWidth=lw;G.beginPath();G.moveTo(...at(i0));for(let k=Math.ceil(i0);k<i1;k++)G.lineTo(...at(k));G.lineTo(...at(i1));G.stroke()}else{const N=90,A=[],B=[];for(let k=0;k<=N;k++){const u=k/N,[x,y]=at(mix(i0,i1,u)),[x2,y2]=at(Math.min(i1,mix(i0,i1,u)+.4)),[x1,y1]=at(Math.max(i0,mix(i0,i1,u)-.4)),l=Math.hypot(x2-x1,y2-y1)||1,w=lw/2*Math.pow(Math.sin(PI*cl(u,.001,.999)),.6);A.push([x-(y2-y1)/l*w,y+(x2-x1)/l*w]);B.unshift([x+(y2-y1)/l*w,y-(x2-x1)/l*w])}G.beginPath();[...A,...B].forEach((p,i)=>i?G.lineTo(...p):G.moveTo(...p));G.fill()}})};
const arc=new T.CatmullRomCurve3([[-60,860],[90,590],[370,410],[690,410],[930,560],[1050,740]].map(p=>V(p[0],p[1],0)),false,'catmullrom',.5).getSpacedPoints(200);
const T1=2.30,TP=4.25,T3=5.85,T4=7.75,T5=10.15;
scene=t=>{
if(t<T1){const fa=inn(sg(t,1.88,T1));uS.t.value=t;uS.ap.value=ss(sg(t,0,.75));uS.ca.value=ss(sg(t,.18,.80));uS.cy.value=mix(.80,1.20,E(t,.18,.9))+.030*Math.sin(t*2.4)+.10*Math.sin(PI*sg(t,1.72,1.98))-3.4*fa;uS.rz.value=mix(.10,.045,E(t,.2,.9))+.10*fa;scenePl();
const o=1;phrase(t,.55,[[['Ton'],['accès']],[['au'],['canal',deg(450,610,'#ff7d9d','#e8124f')]]],540,400,132,{c:'#fff',w:560,d:.08});return}
if(t<T4){clair();
// caméra : panoramique vers la phrase
const pan=mv(sg(t,TP,TP+.72)),k1=E(t,T1,.42);
if(t<T3+.9){const ox=-1180*pan;avec(()=>{G.translate(ox,0);
const l0=mv(sg(t,3.62,TP+.75)),l1=ss(sg(t,TP+.42,TP+1.15));avec(()=>{G.translate(CX,CY);trace(cur,l1,l0,20,FR)});
if(t<TP+.8){const q=mv(sg(t,2.62,3.05)),w=mix(690,680,q)-60*Math.sin(PI*q),h=mix(431,680,q),y=mix(-420,CY,k1);
avec(()=>{G.translate(CX,y);const sq=1+.05*Math.sin(PI*sg(t,T1+.12,T1+.5));G.shadowColor='rgba(110,5,40,.35)';G.shadowBlur=70;G.shadowOffsetY=36;rr(-w/2,-h/2*sq,w,h*sq,mix(46,64,q));G.fillStyle='#8a0c35';G.fill();G.shadowColor='transparent';G.clip();G.drawImage(carte.canvas,-w/2,-h/2-10,w,h+20);G.globalAlpha=q;G.fillStyle=deg(-h/2,h/2,'#16030b','#2b0615','#5c0c2b');G.fillRect(-w/2-2,-h/2-20,w+4,h+40);G.globalAlpha=1;
if(q<1){const e=inn(cl(q*1.7));avec(()=>{G.translate(-w/2+53-260*e,-50);G.scale(.66,.66);puce(G)});logo(logoB,w/2-155+430*e,150,265)}
if(t>2.95){const a=E(t,2.98,.45),b=E(t,3.08,.45),c=E(t,3.18,.45),x=-w/2+58;const g=E(t,3.02,.85);
uP.w.value=t;peche.position.set(wx(CX+ox+130),wy(CY+mix(620,215,g)),0);peche.scale.setScalar(.72);peche.rotation.set(.10,mix(-2.2,.85,g)+.12*(t-3),-.16);r.render(S,cam);avec(()=>{G.translate(-CX-ox,-CY);G.setTransform(1,0,0,1,0,0);G.drawImage(r.domElement,0,0)});
ecrit('1 clic',x,-190+(1-a)*50,150,{w:760,al:a});ecrit('pour',x+4,-100+(1-b)*40,66,{w:460,al:b});ecrit('entrer',x+4+larg('pour ',66,460),-100+(1-c)*40,66,{w:760,al:c,c:CL})}});}});
// phrase 1, puis la caméra bascule
const k=mv(sg(t,T3,T3+.75));avec(()=>{G.translate(540+1180*(1-pan)-90*k,900+1250*k);G.rotate(-.24*k);G.scale(1+.55*k,1+.55*k);if(k>.02)G.filter=`blur(${10*k}px)`;const f=G.filter;G.translate(-540,-900);
if(t>TP+.25&&k<1){const F=f;phrase(t,TP+.40,[[['Découvre']],[['le'],['côté']],[['pimenté.',FR]]],540,800,176,{w:680,d:.10})}})}
if(t>T3+.2){const k=E(t,T3+.2,1.0),z=1+.02*(t-T3);avec(()=>{G.translate(540,960);G.rotate(.13*(1-k));G.scale(mix(.74,1,k)*z,mix(.74,1,k)*z);G.translate(-540,-960+mix(-240,0,k));
trace(arc,ss(sg(t,T3+1.15,T3+1.75)),mv(sg(t,T3+.35,T3+1.05)),15,FR,true);
phrase(t,T3+.28,[[['Avec'],['#ReeL,',FR]],[['la'],['tension']],[['monte.',FR]]],540,880,156,{w:680,d:.105})})}
return}
if(t<T5){clair();const a=E(t,T4,.4),o=mv(sg(t,8.12,8.46)),SZ=112;const y0=940;
const n1=Z(t,8.86,.5),n2=Z(t,9.18,.5),f=inn(sg(t,9.88,T5)),dy=30*E(t,8.86,.6)+46*E(t,9.18,.6);const by=y0+dy*(1-f)*1.6;
if(o<1)ecrit('Toujours.',540,y0+38+(1-a)*40,SZ*1.12,{w:680,c:NO,a:'center',al:a});
if(n2>0)pilule(540,by-mix(0,366,n2)*(1-f),700,190,54,'N',{r:.055*n2*(1-f),f:()=>duo('Reste','un peu',SZ*.92,34,E(t,9.24,.4),E(t,9.32,.4))});
if(n1>0)pilule(540,by-mix(0,186,n1)*(1-f),700,190,54,'N',{r:-.075*n1*(1-f)+.03*n2*(1-f),f:()=>duo('Viens','voir',SZ*.92,34,E(t,8.92,.4),E(t,9.0,.4))});
if(o>0){const s=1+.04*Math.sin(PI*sg(t,8.86,9.1))+.04*Math.sin(PI*sg(t,9.18,9.42));pilule(540,by,mix(60,740,o)*s,mix(26,204,o)*s,58,'F',{s:o>.5?1:0,f:()=>{const q=sg(t,8.56,8.74);if(q<1)ecrit('Toujours.',0,38-inn(q)*170,SZ*1.12,{w:680,a:'center'});if(t>8.62)duo('Ose','entrer',SZ,38,E(t,8.72,.4),E(t,8.80,.4))}})}
return}
// final : la couleur envahit l'écran, le logo sort de derrière le bouton
{const e=E(t,T5-.02,.38);clair();avec(()=>{G.beginPath();G.arc(540,940,40+1500*e,0,7);G.clip();const g=G.createLinearGradient(0,0,250,H);g.addColorStop(0,'#a80036');g.addColorStop(.5,'#e8124f');g.addColorStop(1,'#ff6d8a');G.fillStyle=g;G.fillRect(0,0,W,H);const l=G.createRadialGradient(540,760,0,540,760,900);l.addColorStop(0,'rgba(255,190,170,.30)');l.addColorStop(1,'rgba(255,190,170,0)');G.fillStyle=l;G.fillRect(0,0,W,H);
const q=res(sg(t,10.62,11.15)),z=1+.012*(t-T5),py=mix(940,1080,q);G.translate(540,900);G.scale(z,z);G.translate(-540,-900);
if(q>0)avec(()=>{G.beginPath();G.rect(0,0,W,py-60);G.clip();logo(logoB,540,mix(1010,790,q),mix(640,850,q),cl(q*3))});
const s=mix(1.06,1,E(t,T5,.5));pilule(540,py,mix(740,790,q)*s,204*s,mix(58,102,q),'#fff',{sc:'rgba(80,0,25,.35)',f:()=>{const x=ss(sg(t,11.5,12.2));phrase(t,T5-.12,[[['Rejoins'],['le'],['canal']]],0,34,98,{w:760,c:FR,d:.07});if(x>0&&x<1){G.globalAlpha=.5*Math.sin(PI*x);G.fillStyle=degX(-700+1400*x-90,-700+1400*x+90,'rgba(255,150,175,0)','rgba(255,150,175,.8)','rgba(255,150,175,0)');G.fillRect(-420,-110,840,220)}}})})}};
window.flou=t=>[[.1,.5],[1.7,3.95],[TP,TP+1.2],[T3,T3+1.3],[T4,8.1],[8.12,11.2]].some(([a,b])=>t>=a&&t<=b)}
// ================= 2. d'après le modèle « appli » =================
if(VAR===2){
const T2=2.45,T3=5.0,D3=1.15,T4=T3+3*D3;
const uA={t:{value:0},y:{value:0},a:{value:1}};const portail=fond(NOI+`uniform float t,y,a;float bx(vec2 p,vec2 b,float q){vec2 d=abs(p)-b+q;return length(max(d,0.))+min(max(d.x,d.y),0.)-q;}
void main(){vec2 p=(u-.5)*vec2(1.125,2.);p.y-=y;vec3 C=vec3(.022,.002,.010);
vec2 q=p+vec2(.10*sin(t*1.1+p.y*3.),.0);float sm=n(q*2.6+vec2(0.,-t*.5))*.6+n(q*5.+vec2(t*.3,-t*.8))*.4;C+=vec3(.75,.02,.24)*pow(sm,2.)*1.5*exp(-length((p-vec2(0.,.62))*vec2(2.1,1.7))*1.9)*a;
vec2 g=p-vec2(0.,-.98);g.x*=1.+.30*(g.y+.2);float s=bx(g,vec2(.40,.66),.17);float in_=smoothstep(.004,-.004,s);
float e=length((p-vec2(0.,-1.22))/vec2(.62,.62));float rg=e-1.;
C=mix(C,vec3(.16,.0,.055),in_*a);C+=in_*a*(vec3(.95,.04,.20)*smoothstep(.55,1.25,e)*(1.-smoothstep(1.,1.9,e))*1.0+vec3(.75,.80,.62)*exp(-abs(rg)*13.)*1.05+vec3(.9,.16,.24)*exp(-abs(rg)*4.5)*.8);C*=1.-in_*a*.55*(1.-smoothstep(.78,.98,e));
C+=a*(vec3(1.,.74,.66)*exp(-abs(s)*130.)+vec3(1.,.10,.34)*exp(-abs(s)*20.)*.75+vec3(.8,.03,.22)*exp(-max(s,0.)*5.)*.26);gl_FragColor=vec4(C,1.);}`,uA);
const uB={t:{value:0},m:{value:0}};const pastel=fond(NOI+`uniform float t,m;void main(){vec2 p=(u-.5)*vec2(1.125,2.);
vec3 A=vec3(1.,.93,.88),B=vec3(1.,.66,.72),D=vec3(.91,.10,.33),O_=vec3(1.,.62,.45);vec3 C;if(m<.5){float r1=length(p-vec2(.78+.05*sin(t*.8),.95+.05*cos(t*.7)))-.92-.05*sin(t+p.y*3.),r2=length(p-vec2(-.75,-1.0-.05*sin(t*.6)))-1.0-.04*sin(t*1.2+p.x*4.);C=mix(B,A,smoothstep(-.9,.9,p.x*-.5-p.y*.5+.35*sin(t*.5+p.x*2.)));C=mix(C,mix(D,vec3(1.,.40,.50),smoothstep(-.75,0.,r1)),smoothstep(.012,-.012,r1)*.92);C=mix(C,mix(O_,vec3(1.,.55,.60),smoothstep(-.8,0.,r2)),smoothstep(.02,-.02,r2)*.75);C+=vec3(1.,.90,.82)*(exp(-abs(r1)*42.)*.55+exp(-abs(r1)*9.)*.16+exp(-abs(r2)*36.)*.40+exp(-abs(r2)*8.)*.12);}
else{C=mix(vec3(1.,.80,.80),vec3(1.,.90,.86),smoothstep(-.8,.9,p.y+p.x*.5));C=mix(C,vec3(1.,.68,.73),smoothstep(.2,1.3,length(p-vec2(-.2,-.1)))*.75);float w=p.y+.62-.16*sin(p.x*3.4+t*1.1)-.05*sin(p.x*7.-t);C=mix(C,vec3(1.,.72,.62),smoothstep(.0,-.7,w)*.6);C+=vec3(1.,.96,.88)*(exp(-abs(w)*16.)*.42+exp(-abs(w)*5.)*.22);}
gl_FragColor=vec4(min(C,1.),1.);}`,uB);
const uD={t:{value:0},k:{value:0}};const sombre=fond(NOI+`uniform float t,k;void main(){vec2 p=(u-.5)*vec2(1.125,2.);float a=t*.35+k*.9;p=mat2(cos(a*.25),-sin(a*.25),sin(a*.25),cos(a*.25))*p;vec2 q=p+.22*vec2(sin(p.y*2.4+t*.9),cos(p.x*2.6-t*.7));float c=length(q-vec2(.10,-.62))-.86;float b=exp(-c*c*17.);float d=exp(-pow(length(q-vec2(-.75,.95))-.35,2.)*9.)*.5;vec3 C=vec3(.024,.003,.012)+vec3(.86,.03,.27)*b*(.55+.6*n(q*1.7+t*.4))+vec3(1.,.36,.22)*pow(b,3.)*.28+vec3(.40,.02,.16)*d;gl_FragColor=vec4(C,1.);}`,uD);
// ---- objets 3D
const mat=(c,e)=>new T.MeshPhysicalMaterial({color:c,roughness:.36,clearcoat:.8,clearcoatRoughness:.25,sheen:.8,sheenColor:new T.Color(0xffb0c0),emissive:e,emissiveIntensity:.5});
const clef=new T.Group;{const m=mat(0xff4a78,0x6a0828),add=(g,x,y,rz=0)=>{const q=new T.Mesh(g,m);q.position.set(x,y,0);q.rotation.z=rz;clef.add(q)};add(new T.TorusGeometry(.44,.17,40,90),-.62,0);add(new T.CapsuleGeometry(.135,1.15,14,36),.42,0,PI/2);add(new T.CapsuleGeometry(.10,.26,12,28),.70,-.24);add(new T.CapsuleGeometry(.10,.18,12,28),.98,-.20);S.add(clef)}
const piment=new T.Group;{const c=new T.CatmullRomCurve3([[-.95,.42],[-.62,.44],[-.15,.28],[.32,-.02],[.74,-.20],[1.12,-.12]].map(p=>V(p[0],p[1],0))),N=120,R=40,P=[],I=[];for(let i=0;i<=N;i++){const u=i/N,p=c.getPointAt(u),q=c.getTangentAt(u),n=V(-q.y,q.x,0),R0=.30*Math.pow(Math.min(1,u/.10+.12),.5)*Math.pow(1-u,.62)*(1-.10*Math.sin(u*9))+.004;for(let j=0;j<=R;j++){const a=j/R*2*PI,w=R0*(1+.045*Math.cos(a*3+u*2));P.push(p.x+n.x*Math.cos(a)*w,p.y+n.y*Math.cos(a)*w,Math.sin(a)*w)}}for(let i=0;i<N;i++)for(let j=0;j<R;j++){const a=i*(R+1)+j;I.push(a,a+1,a+R+1,a+1,a+R+2,a+R+1)}const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();const m=mat(0xd8001c,0x700008);m.side=2;m.roughness=.25;m.sheen=0;m.emissiveIntensity=.9;m.clearcoat=1;m.clearcoatRoughness=.08;piment.add(new T.Mesh(g,m));const mt=new T.MeshPhysicalMaterial({color:0xffc870,metalness:1,roughness:.24,emissive:0x5a3208,emissiveIntensity:.5});const k=new T.Mesh(new T.SphereGeometry(.215,32,20,0,2*PI,0,PI*.55),mt);k.position.set(-.93,.42,0);k.rotation.z=PI/2-.05;k.scale.set(1,.7,1);piment.add(k);const tg=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[-1.02,.42],[-1.2,.46],[-1.32,.62]].map(p=>V(p[0],p[1],0))),20,.06,14),mt);piment.add(tg);const b=new T.Mesh(new T.SphereGeometry(.062,16,12),mt);b.position.set(-1.32,.62,0);piment.add(b);S.add(piment)}
// ---- téléphone
const PW=478,PH=1000,EW=446,EH=968,PY=940;const tel=new T.Group,ecr=toile(EW*2,EH*2);ecr.t.colorSpace='srgb';{const rrS=(w,h,q)=>{const s=new T.Shape,x=-w/2,y=-h/2;s.moveTo(x+q,y);s.lineTo(x+w-q,y);s.absarc(x+w-q,y+q,q,-PI/2,0);s.lineTo(x+w,y+h-q);s.absarc(x+w-q,y+h-q,q,0,PI/2);s.lineTo(x+q,y+h);s.absarc(x+q,y+h-q,q,PI/2,PI);s.lineTo(x,y+q);s.absarc(x+q,y+q,q,PI,1.5*PI);return s};
const w=PW/PU,h=PH/PU,g=new T.ExtrudeGeometry(rrS(w-.05,h-.05,.215),{depth:.10,bevelEnabled:true,bevelSize:.025,bevelThickness:.025,bevelSegments:6,curveSegments:24});g.translate(0,0,-.05);tel.add(new T.Mesh(g,new T.MeshPhysicalMaterial({color:0x5a1a30,metalness:1,roughness:.24})));
const e=new T.ShapeGeometry(rrS(EW/PU,EH/PU,.19),24),p=e.attributes.position,uv=e.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/(EW/PU)+.5,p.getY(i)/(EH/PU)+.5);const q=new T.Mesh(e,new T.MeshBasicMaterial({map:ecr.t,toneMapped:false}));q.position.z=.0765;tel.add(q);
const ar=new T.Mesh(new T.ShapeGeometry(rrS(w-.06,h-.06,.2),24),new T.MeshPhysicalMaterial({color:0xe8124f,roughness:.35,metalness:.3}));ar.rotation.y=PI;ar.position.z=-.0765;tel.add(ar);S.add(tel)}
const ic=pecheIc('#ff9a6a','#e8124f'),icB=pecheIc('#fff','#ffe0d0');
const satin=(x,w,h,a,b,c)=>{const g=x.createLinearGradient(0,0,w,h);[a,b,c,b,a].forEach((k,i)=>g.addColorStop(i/4,k));x.fillStyle=g;x.fillRect(0,0,w,h)};
const oeil=(x,cx,cy,s)=>{x.save();x.translate(cx,cy);x.scale(s,s);x.fillStyle='rgba(255,255,255,.22)';x.beginPath();x.arc(0,0,42,0,7);x.fill();x.strokeStyle='#fff';x.lineWidth=5;x.beginPath();x.moveTo(-25,0);x.quadraticCurveTo(0,-26,25,0);x.quadraticCurveTo(0,26,-25,0);x.closePath();x.stroke();x.fillStyle='#fff';x.beginPath();x.arc(0,0,8,0,7);x.fill();x.restore()};
// cartes : [largeur, hauteur, dessin, place dans l'écran (centre), position dehors, échelle, angle]
const CA=[[198,236,x=>{satin(x,198,236,'#5a0a2a','#e8124f','#ff86a0');oeil(x,99,118,1)},[-103,-22],[905,470],1.45,.13],[198,236,x=>{satin(x,198,236,'#ff9a6a','#ffc9a0','#ff5c86');oeil(x,99,118,1)},[103,-22],[185,1440],1.45,-.12],
[404,92,x=>{x.fillStyle='#fff';x.fillRect(0,0,404,92);x.fillStyle=FR;x.beginPath();x.arc(48,46,28,0,7);x.fill();x.fillStyle='#fff';x.beginPath();x.moveTo(41,33);x.lineTo(41,59);x.lineTo(62,46);x.fill();for(let i=0;i<30;i++){const h=10+44*Math.abs(Math.sin(i*1.7)*Math.cos(i*.6+.5));x.fillStyle=i<11?FR:'#f3b6c4';x.beginPath();x.roundRect(96+i*9.6,46-h/2,5,h,2.5);x.fill()}},[0,-198],[235,420],1.02,-.10],
[404,92,x=>{x.fillStyle='#fff';x.fillRect(0,0,404,92);x.fillStyle=BO;x.beginPath();x.roundRect(18,16,60,60,17);x.fill();x.drawImage(icB,27,24,43,43);x.font='750 27px Fig';x.fillStyle=NO;x.fillText('#ReeL',94,42);x.font='500 24px Fig';x.fillStyle='#8a5a68';x.fillText('Tu viens ?',94,72);x.fillStyle=FR;x.beginPath();x.arc(374,46,8,0,7);x.fill()},[0,158],[850,1400],1.02,.09],
[404,84,x=>{const g=x.createLinearGradient(0,0,0,84);g.addColorStop(0,'#d20a45');g.addColorStop(1,'#ff4d78');x.fillStyle=g;x.fillRect(0,0,404,84);x.font='750 34px Fig';x.fillStyle='#fff';x.textAlign='center';x.fillText('Rejoindre',202,54)},[0,262],[560,1650],1.15,-.05]];
CA.forEach((c,i)=>{c[3][1]+=34;const x=toile(c[0]*2,c[1]*2);x.scale(2,2);x.beginPath();x.roundRect(0,0,c[0],c[1],i<2?24:i===4?42:26);x.clip();c[2](x);c.im=x.canvas;c.q=i<2?24:i===4?42:26;c.t0=T2+.78+i*.17});
const DV=.42;const ecran=t=>{const x=ecr;x.save();x.setTransform(2,0,0,2,0,0);x.fillStyle='#fff1ee';x.fillRect(0,0,EW,EH);const g=x.createLinearGradient(0,0,EW,215);g.addColorStop(0,'#5a0a2a');g.addColorStop(.6,'#e8124f');g.addColorStop(1,'#ff7d8f');x.fillStyle=g;x.fillRect(0,0,EW,214);x.drawImage(logoB,83,88,280,280*276/1174);x.fillStyle='#12030a';x.beginPath();x.roundRect(EW/2-58,20,116,32,16);x.fill();
CA.forEach(c=>{x.strokeStyle='rgba(74,11,36,.10)';x.setLineDash([9,9]);x.lineWidth=2.5;x.beginPath();x.roundRect(EW/2+c[3][0]-c[0]/2,EH/2+c[3][1]-c[1]/2,c[0],c[1],c.q);if(t<c.t0+DV)x.stroke();x.setLineDash([]);if(t>=c.t0+DV){const s=1+.05*Math.sin(PI*sg(t,c.t0+DV,c.t0+DV+.22));x.save();x.translate(EW/2+c[3][0],EH/2+c[3][1]);x.scale(s,s);x.shadowColor='rgba(110,8,45,.14)';x.shadowBlur=22;x.shadowOffsetY=8;x.drawImage(c.im,-c[0]/2,-c[1]/2,c[0],c[1]);x.restore()}});
x.fillStyle='rgba(20,3,10,.85)';x.beginPath();x.roundRect(EW/2-70,EH-20,140,6,3);x.fill();x.restore();x.t.needsUpdate=true};
const fleche=(x,y,s,ro,c='#fff')=>avec(()=>{G.translate(x,y);G.rotate(ro);G.scale(s,s);G.shadowColor='rgba(255,60,110,.6)';G.shadowBlur=26;G.beginPath();G.moveTo(0,0);G.lineTo(20,54);G.lineTo(2,44);G.lineTo(-16,54);G.closePath();G.lineJoin='round';G.lineWidth=7;G.strokeStyle=G.fillStyle=c;G.stroke();G.fill()});
const etoile=(x,y,s,al)=>avec(()=>{G.globalAlpha=al;G.translate(x,y);G.scale(s,s);G.fillStyle='#ffe9d2';G.shadowColor='#ff6a8c';G.shadowBlur=18;G.beginPath();for(let i=0;i<4;i++){G.quadraticCurveTo(0,0,Math.cos(i*PI/2)*20,Math.sin(i*PI/2)*20)}G.quadraticCurveTo(0,0,20,0);G.fill()});
const ET=Array.from({length:16},(_,i)=>[(i*.618+.1)%1,i%2?.2:.8,(i*.37)%1,(i*.53+.2)%1]);
const lettres=(s,sz,w=900)=>{const o=[];let x=0;for(let i=0;i<s.length;i++){o.push([s[i],larg(s.slice(0,i),sz,w,undefined,-.045)])}o.w=larg(s,sz,w,undefined,-.045);return o};
const L3=[['TON','ACCÈS',0,clef],['TES','ENVIES',1,piment],['LE','CANAL',0,peche]].map(q=>[lettres(q[0],236),lettres(q[1],236),q[2],q[3]]);
scene=t=>{clef.visible=piment.visible=peche.visible=tel.visible=false;
if(t<T2+.22){const so=inn(sg(t,T2-.12,T2+.22)),a=1-ss(sg(t,T2-.35,T2+.05));uA.t.value=t;uA.a.value=ss(sg(t,.05,.45))*a;uA.y.value=mix(-.65,0,E(t,.05,.85))-.25*so;portail();
avec(()=>{const z=mix(1.10,1,E(t,.0,1.1))*(1-.45*so);G.translate(540,860);G.scale(z,z);G.translate(-540,-860);G.globalAlpha=1-so*.6;const SZ=150,o=res(sg(t,1.22,1.62)),y1=mix(820,744,o),y2=mix(980,1108,o);
const li=(m,y,d)=>{const sp=SZ*.24,w=m.map(k=>larg(k,SZ,900,undefined,-.045));let x=540-(w.reduce((p,q)=>p+q)+sp*(m.length-1))/2;m.forEach((k,i)=>{const p=E(t,.06+d+i*.075,.62);ecrit(k,x+(1-p)*1150,y,SZ,{w:900,ls:-.045,al:cl(p*4)});x+=w[i]+sp})};li(['UN','CANAL'],y1,0);li(['POUR','TOI'],y2,.10);
const b=mv(sg(t,1.26,1.66)),bw=930,bh=176;if(b>0){avec(()=>{G.beginPath();G.rect(540-bw/2-30,760,(bw+60)*b,230);G.clip();G.shadowColor='rgba(255,120,90,.55)';G.shadowBlur=46;rr(540-bw/2,790,bw,bh,20);G.fillStyle=degX(75,1005,'#ffe2b8','#ffb27a','#ff7d8f');G.fill();G.shadowColor='transparent';G.strokeStyle='#fff3e0';G.lineWidth=6;rr(540-bw/2+3,793,bw-6,bh-6,18);G.stroke();ecrit('TRÈS PIMENTÉ',540,790+bh/2+44,126,{w:900,ls:-.045,a:'center',c:'#8a0632'})});
ET.forEach((e,i)=>{const t0=1.32+.35*e[0],l=sg(t,t0,t0+.75+.4*e[3]);if(l>0&&l<1){const x=80+920*e[0],up=e[1]<.5,y=(up?640:1130)+(e[2]-.5)*170+(up?-1:1)*60*out(l);etoile(x,y,(.6+1.5*e[3])*Math.sin(PI*l),Math.sin(PI*l))}})}
// curseur : il arrive, contourne, puis tire la sélection
const c1=E(t,.12,.7),c2=mv(sg(t,.78,1.14)),cx=mix(mix(1250,880,c1),110,c2)+mix(0,900,b),cy=mix(mix(1750,1015,c1),950,c2)+110*Math.sin(PI*c2)-6*Math.sin(PI*b)+ (b>0?20*b:0);fleche(cx,cy,1.25,mix(-.35,.10,c2)-.45*b-.5*Math.sin(PI*c2)*.4,b>.98?'#ffb3c4':'#fff')});
if(so<1&&t<T2)return;const q=ss(sg(t,T2,T2+.22));G.globalAlpha=q;uB.t.value=t;uB.m.value=0;pastel();G.globalAlpha=1;if(t<T2+.02)return}
if(t<T3){if(t>=T2+.22){uB.t.value=t;uB.m.value=0;pastel()}
const a=E(t,T2+.02,.75),sr=sg(t,T3-.55,T3),v=inn(sr);ecran(t);tel.visible=true;tel.position.set(.55*v,wy(PY)+.10*Math.sin((t-T2)*1.6)*0-.2*v,mix(-7,0,a)+0*v);tel.rotation.set(mix(-1.15,0,a)+.35*v,mix(.5,0,a)+4.3*v,mix(.12,0,a)-.75*v);tel.scale.setScalar(1-.45*v);
G.globalAlpha=cl(a*5);avec(()=>{G.shadowColor='rgba(90,5,35,.38)';G.shadowBlur=90;G.shadowOffsetY=50;volume()});G.globalAlpha=1;
CA.forEach((c,i)=>{if(t>=c.t0+DV)return;const e=E(t,T2+.16+i*.05,.65),k=mv(sg(t,c.t0,c.t0+DV)),dx=c[4][0]-540,dy=c[4][1]-PY,f=1+1.5*(1-e);const x=mix(540+dx*f,540+c[3][0],k),y=mix(PY+dy*f+8*Math.sin(t*2+i*2),PY+c[3][1],k)-120*Math.sin(PI*k),s=mix(c[5]*mix(1.5,1,e),1,k);avec(()=>{G.globalAlpha=cl(e*3);G.translate(x,y);G.rotate(c[6]*(1-k)*mix(2.4,1,e)-.22*Math.sin(PI*k)*Math.sign(dx||1));G.scale(s,s);G.shadowColor=`rgba(110,8,45,${.30*(1-k)+.05})`;G.shadowBlur=50;G.shadowOffsetY=26;G.drawImage(c.im,-c[0]/2,-c[1]/2,c[0],c[1])})});return}
if(t<T4){uD.t.value=t;uD.k.value=E(t,T3,.8)+E(t,T3+D3,.8)+E(t,T3+2*D3,.8);sombre();const so=inn(sg(t,T4-.20,T4));
avec(()=>{G.translate(540,960);G.scale(1-.55*so,1-.55*so);G.translate(-540,-960);G.globalAlpha=1-so*.5;
L3.forEach(([A,B,inv,ob],i)=>{const t0=T3+i*D3,u=t-t0,fin=i<2?D3:9;if(u<-.02||u>fin+.12)return;const y1=880,y2=1100,n=A.length+B.length;
const des=(L,x0,y,dir,d0)=>L.forEach(([c,x],j)=>{const d=d0+(dir>0?L.length-1-j:j)*.045,p=E(u,d,.5),q=i<2?X(u,fin-.16+(dir>0?L.length-1-j:j)*.018,.2):0;ecrit(c,x0+x-dir*(1-p)*420+dir*q*380,y,236,{w:900,al:cl(p*2.2)*(1-q)})});
const xa=inv?985-A.w:95,xb=inv?95:985-B.w;const p=E(u,.02,.75),q=i<2?X(u,fin-.18,.24):0;
const ox=inv?330:(i===2?690:800),oy=i===2?760:800;ob.visible=true;ob.position.set(wx(ox+(inv?-1:1)*(1-p)*300),wy(oy)+.02*Math.sin(u*3),0);ob.scale.setScalar((i===2?.62:i===1?.66:.57)*mix(.25,1,p)*(1-.9*q));const f=i===2?.62:0;ob.rotation.set(mix(1.2,i===2?.1:.28,p),mix(-5.2,f+(i===2?0:-.35),p)+.16*u+q*2.2,(i===0?-.10:i===1?.05:-.12)+(1-p)*.6);if(i===2)uP.w.value=t;
des(A,xa,y1,-1,0);des(B,xb,y2,1,.05);avec(()=>{volume()});ob.visible=false})});if(so<=0)return}
if(t>=T4-.20){const a=ss(sg(t,T4-.14,T4+.10));G.globalAlpha=a;uB.t.value=t;uB.m.value=1;pastel();G.globalAlpha=1;const p=E(t,T4-.12,.65),TS=T4+1.05,q=mv(sg(t,TS,TS+.42)),SZ=170,z=mix(1.55,1,p)*(1+.012*(t-T4)),my=948;
if(q<1)avec(()=>{G.translate(540,my);G.scale(z,z);G.translate(-540,-my);G.globalAlpha=a;if(p<.97)G.filter=`blur(${(1-p)*22}px)`;const f=G.filter;const li=(s,y,h,dy)=>{avec(()=>{G.filter='none';G.beginPath();G.rect(0,h[0],W,h[1]-h[0]);G.clip();if(p<.97)G.filter=f;G.font=police(SZ,900);G.letterSpacing=-.045*SZ+'px';G.textAlign='center';G.fillStyle=deg(760,1140,'#c2003f','#6a0a2c');G.fillText(s,536,y+dy)})};li('TOUT DANS',916,[0,my-205*q],-50*q);li('UN CANAL',1094,[my+205*q,H],50*q)});
if(q>0){const e=E(t,TS+.40,.55),zz=1+.010*(t-TS),ly=mix(my,870,e);avec(()=>{G.translate(540,my);G.scale(zz,zz);G.translate(-540,-my);avec(()=>{G.beginPath();G.rect(0,ly-150*q,W,300*q);G.clip();logo(logoF,540,ly,mix(780,860,out(q)))});
const b=res(sg(t,TS+.42,TS+.95));if(b>0){const x=ss(sg(t,TS+1.3,TS+2.0));pilule(540,1120,790*mix(.2,1,b),200*mix(.4,1,b),100,'F',{f:()=>{phrase(t,TS+.46,[[['Rejoins'],['le'],['canal']]],0,34,98,{w:760,c:'#fff',d:.07});if(x>0&&x<1){G.globalAlpha=.55*Math.sin(PI*x);G.fillStyle=degX(-700+1400*x-90,-700+1400*x+90,'rgba(255,230,220,0)','rgba(255,230,220,.8)','rgba(255,230,220,0)');G.fillRect(-420,-110,840,220)}}})}})}}};
window.flou=t=>t<1.8||(t>T2-.15&&t<T2+2.0)||(t>T3-.55&&t<T4+.6)||(t>T4+1.0&&t<T4+2.1)}
window.render=async t=>{G.setTransform(1,0,0,1,0,0);G.globalAlpha=1;G.filter='none';G.clearRect(0,0,W,H);scene(t)};window.pret=1;
