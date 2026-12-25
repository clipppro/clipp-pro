import * as T from 'three';
const $=i=>document.getElementById(i),V=(x,y,z)=>new T.Vector3(x,y,z),PI=Math.PI;
window.DUR=56;
// ---------- courbes
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),sg=(t,a,b)=>cl((t-a)/(b-a)),mix=(a,b,k)=>a+(b-a)*k;
const bez=(x1,y1,x2,y2)=>x=>{if(x<=0)return 0;if(x>=1)return 1;let a=0,b=1,m;for(let i=0;i<22;i++){m=(a+b)/2;const u=1-m;3*u*u*m*x1+3*u*m*m*x2+m*m*m<x?a=m:b=m}const u=1-m;return 3*u*u*m*y1+3*u*m*m*y2+m*m*m};
const out=bez(.16,1,.3,1),inn=bez(.55,0,1,.45),res=bez(.34,1.4,.64,1),mv=bez(.65,0,.35,1),ss=x=>x*x*(3-2*x);
const E=(t,a,d)=>out(sg(t,a,a+d)),X=(t,a,d)=>inn(sg(t,a,a+d)),M=(t,a,d)=>mv(sg(t,a,a+d)),Z=(t,a,d)=>res(sg(t,a,a+d));
// interpolation monotone : la caméra ne s'arrête jamais net et ne dépasse jamais
const pchip=(K,n)=>{const x=K.map(k=>k[0]),N=x.length,m=[];for(let c=0;c<n;c++){const y=K.map(k=>k[1][c]),d=[];for(let i=0;i<N-1;i++)d.push((y[i+1]-y[i])/(x[i+1]-x[i]));const g=[d[0]];for(let i=1;i<N-1;i++){if(d[i-1]*d[i]<=0)g.push(0);else{const h0=x[i]-x[i-1],h1=x[i+1]-x[i],a=2*h1+h0,b=h1+2*h0;g.push((a+b)/(a/d[i-1]+b/d[i]))}}g.push(0);m.push([y,g])}
return t=>{t=cl(t,x[0],x[N-1]);let i=0;while(i<N-2&&t>x[i+1])i++;const h=x[i+1]-x[i],u=(t-x[i])/h,u2=u*u,u3=u2*u;return m.map(([y,g])=>(2*u3-3*u2+1)*y[i]+(u3-2*u2+u)*h*g[i]+(3*u2-2*u3)*y[i+1]+(u3-u2)*h*g[i+1])}};
let sd=7;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
// ---------- images
const IM={};const im=async n=>IM[n]??=await new Promise((r,j)=>{const i=new Image;i.onload=()=>r(i);i.onerror=()=>j(Error(n));i.src='ecrans/'+n});
const n3=i=>String(Math.round(i)).padStart(3,'0');
await Promise.all([...[0,1,2,3,4].flatMap(i=>[`carte${i}.png`,`jeton${i}.png`,`pile${i}.png`]),'dos.png','peche.png','flou0.png','flou1.png','flou2.png','logo-net.png'].map(im));
await Promise.all([document.fonts.load('700 40px Fig'),document.fonts.load('italic 600 40px Play')]);
const mots=await (await fetch('voix/mots.json')).json(),W=(i,k)=>mots[i].mots[k][1];
// ---------- moteur
const r=new T.WebGLRenderer({canvas:$('c'),antialias:true,preserveDrawingBuffer:true});r.setSize(1080,1920,false);r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.05;
const S=new T.Scene(),cam=new T.PerspectiveCamera(30,1080/1920,.1,120);
{// studio de lumière : bordeaux, grandes boîtes blanches et or, pour les reflets
const e=new T.Scene();const box=(c,i,w,h,x,y,z)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);e.add(m)};
e.add(new T.Mesh(new T.SphereGeometry(30,24,16),new T.MeshBasicMaterial({color:0x4a1530,side:1})));
box('#fff',9,3,16,-11,4,7);box('#ffd98a',9,14,3,2,13,3);box('#ff7aa8',4,2,14,13,0,2);box('#ffd98a',5,1,12,7,2,11);box('#fff',3,10,1.2,0,-9,9);
S.environment=new T.PMREMGenerator(r).fromScene(e,.03).texture}
const key=new T.DirectionalLight(0xfff0d8,1.3);key.position.set(-3,6,8);S.add(key);
// fond bordeaux vivant
const bgU={t:{value:0},l:{value:0},o:{value:0},p:{value:new T.Vector2}};
const bg=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:bgU,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,.999,1.);}',fragmentShader:`varying vec2 u;uniform float t,l,o;uniform vec2 p;
// satin : de longs plis souples, éclairés de côté
float H(vec2 q){float a=q.x*1.15+q.y*.62,b=q.y*1.05-q.x*.5;a+=.55*sin(b*1.25+t*.13)+.22*sin(b*2.7-a*.8+t*.10);b+=.35*sin(a*1.1-t*.09);return sin(a*2.3+.7*sin(b*1.6+t*.07))*.62+sin(a*4.7+b*1.3+1.2*sin(b*.9))*.20+sin(b*2.1-a*.6)*.25;}
void main(){vec2 q=vec2((u.x-.5)*.5625,u.y-.5),w=q*3.1+p*vec2(.34,.34);float e=.012,h=H(w);vec3 N=normalize(vec3((h-H(w+vec2(e,0.)))/e*.42,(h-H(w+vec2(0.,e)))/e*.42,1.));
vec3 L1=normalize(vec3(-.55,.62,.62)),L2=normalize(vec3(.8,-.25,.45));float d=max(dot(N,L1),0.),k=pow(max(dot(N,normalize(L1+vec3(0.,0.,1.))),0.),16.),k2=pow(max(dot(N,normalize(L2+vec3(0.,0.,1.))),0.),22.);
vec3 a=vec3(.227,.071,.157),b=vec3(.541,.173,.314);vec3 s=mix(a*.42,b*.82,smoothstep(.12,.98,d))+vec3(.62,.24,.36)*k*.40+vec3(1.,.66,.42)*k2*.16;
float g=1.-smoothstep(0.,.80,length((q-vec2(.05*sin(t*.23),.13))*vec2(1.2,.92)));vec3 f=mix(a*.62,b*.96,g);
vec3 c=mix(f,s*(.45+.95*g),.60);float gl=1.-smoothstep(0.,.62,length((q-vec2(0.,.12))*vec2(1.1,1.)));vec3 G=mix(vec3(.17,.05,.07),vec3(.70,.43,.17),smoothstep(.25,1.,d)*(.30+.62*gl))+vec3(1.,.80,.48)*k*.30*(.4+.6*gl);c=mix(c,G,o*.88);
gl_FragColor=vec4(c*l,1.);}`}));bg.frustumCulled=false;bg.renderOrder=-10;S.add(bg);
// ---------- matières
const tex=(i,mip=true)=>{const t=new T.Texture(i);t.anisotropy=8;t.generateMipmaps=mip;t.minFilter=mip?T.LinearMipmapLinearFilter:T.LinearFilter;t.needsUpdate=true;return t};
const surf=(map,w,h,rad,o={})=>new T.ShaderMaterial({transparent:true,side:o.side??0,depthWrite:o.dw??true,polygonOffset:!!o.po,polygonOffsetFactor:-2,polygonOffsetUnits:-2,uniforms:{m:{value:map},s:{value:new T.Vector2(w,h)},r:{value:rad},a:{value:1},l:{value:1},g:{value:o.g??1},b:{value:o.b??0}},vertexShader:'varying vec2 u;varying vec3 n,p;void main(){u=uv;n=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
fragmentShader:`varying vec2 u;varying vec3 n,p;uniform sampler2D m;uniform vec2 s;uniform float r,a,l,g,b;
void main(){vec2 q=abs((u-.5)*s)-s*.5+r;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-r;float w=max(fwidth(d),1e-4);float k=1.-smoothstep(-w,w*.2,d);vec4 c=texture2D(m,u);
vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;vec3 v=normalize(p-cameraPosition),R=reflect(v,N);float e=R.x*1.15+R.y*.75;
float h=smoothstep(.10,.16,e)*(1.-smoothstep(.34,.42,e))*.085+smoothstep(.47,.49,e)*(1.-smoothstep(.53,.56,e))*.10+pow(1.-abs(dot(N,v)),3.)*.35;
vec3 C=c.rgb*l+vec3(1.,.93,.88)*h*g*max(l,.25);float ed=exp(-abs(d+.012)*90.)*b;C+=vec3(1.,.82,.5)*ed*(.55+.45*sin(e*6.));float A=max(c.a,ed*.9)*k*a;if(A<.004)discard;gl_FragColor=vec4(C,A);}`});
const plan=(map,w,h,rad,o)=>new T.Mesh(new T.PlaneGeometry(w,h),surf(map,w,h,rad,o));
const rr=(w,h,q)=>{const s=new T.Shape(),x=-w/2,y=-h/2;s.moveTo(x+q,y);s.lineTo(x+w-q,y);s.absarc(x+w-q,y+q,q,-PI/2,0);s.lineTo(x+w,y+h-q);s.absarc(x+w-q,y+h-q,q,0,PI/2);s.lineTo(x+q,y+h);s.absarc(x+q,y+h-q,q,PI/2,PI);s.lineTo(x,y+q);s.absarc(x+q,y+q,q,PI,1.5*PI);return s};
const dalle=(w,h,q,d,bv,mat)=>{const g=new T.ExtrudeGeometry(rr(w-2*bv,h-2*bv,Math.max(q-bv,.02)),{depth:d-2*bv,bevelEnabled:true,bevelSize:bv,bevelThickness:bv,bevelSegments:4,curveSegments:14});g.translate(0,0,-d/2+bv);return new T.Mesh(g,mat)};
const mMet=new T.MeshStandardMaterial({color:0xd99a86,metalness:1,roughness:.22}),mNoir=new T.MeshStandardMaterial({color:0x14060d,metalness:.4,roughness:.25}),mOr=new T.MeshStandardMaterial({color:0xffc565,metalness:1,roughness:.28,emissive:0x6a3c0a,emissiveIntensity:.9});
const PW=1.95,PH=PW*844/390;
const tel=(map)=>{const g=new T.Group;g.add(dalle(PW+.17,PH+.17,.38,.2,.05,mMet));const f=dalle(PW+.09,PH+.09,.335,.02,.008,mNoir);f.position.z=.096;g.add(f);const e=plan(map,PW,PH,.29,{po:1});e.position.z=.112;g.add(e);g.e=e;
[[-1,.9,.36],[-1,.4,.36],[1,.7,.6]].forEach(([s,y,h])=>{const b=dalle(.05,h,.02,.07,.01,mMet);b.position.set(s*(PW/2+.09),y,0);g.add(b)});S.add(g);return g};
const toile=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.t=tex(c);return x};
// panneau de verre dessiné, texte net
const Q=330;const verre=(w,h,rad,dess,o={})=>{const x=toile(Math.round(w*Q),Math.round(h*Q)),W=x.canvas.width,H=x.canvas.height;x.scale(Q,Q);const g=x.createLinearGradient(0,0,w,h);(o.c??['#ffffff4d','#7a2a4bd9','#4a1a33e6']).forEach((c,i,a)=>g.addColorStop(i/(a.length-1),c));x.fillStyle=g;x.fillRect(0,0,w,h);const g2=x.createRadialGradient(w*.15,0,0,w*.15,0,w*.8);g2.addColorStop(0,'#ffffff40');g2.addColorStop(1,'#ffffff00');x.fillStyle=g2;x.fillRect(0,0,w,h);dess?.(x,w,h);x.t.needsUpdate=true;const m=plan(x.t,w,h,rad,{dw:false,b:o.b??.8,side:2});m.x=x;return m};
const txt=(x,s,X,Y,sz,o={})=>{x.save();x.font=`${o.i?'italic ':''}${o.w??700} ${sz*100}px ${o.f??'Fig'}`;x.scale(.01,.01);x.letterSpacing=(o.ls??-.02)*sz*100+'px';x.textAlign=o.a??'left';x.fillStyle=o.c??'#fff';x.fillText(s,X*100,Y*100);x.restore()};
const pill=(x,X,Y,w,h,c,q)=>{x.beginPath();x.roundRect(X,Y,w,h,q??h/2);x.fillStyle=c;x.fill()};
const orG=(x,X,Y,w,h)=>{const g=x.createLinearGradient(X,Y,X+w,Y+h);g.addColorStop(0,'#fff0c4');g.addColorStop(.5,'#FFD98A');g.addColorStop(1,'#e9a945');return g};
// ---------- jetons : les vrais dessins de la vitrine, en volume
const CL=[['#f6ecdd','#c22a56'],['#cf1f4f','#fff1e2'],['#6c30ba','#ffe0a0'],['#0f7a5a','#fff1e2'],['#1c1417','#f2b632']];
const jeton=(i,R)=>{const c=toile(512,16);for(let k=0;k<8;k++){c.fillStyle=CL[i][0];c.fillRect(k*64,0,64,16);c.fillStyle=CL[i][1];c.fillRect(k*64+20,0,24,16)}c.t.colorSpace='srgb';const f=n=>{const t=tex(IM[n]);t.colorSpace='srgb';return new T.MeshPhysicalMaterial({map:t,metalness:.08,roughness:.62,clearcoat:.12,clearcoatRoughness:.3,envMapIntensity:.42,transparent:true,alphaTest:.5})};
const g=new T.Group,m=new T.Mesh(new T.CylinderGeometry(R,R,R*.2,64,1,true),new T.MeshPhysicalMaterial({map:c.t,metalness:.2,roughness:.35,clearcoat:1}));m.rotation.x=PI/2;g.add(m);const d=new T.CircleGeometry(R*1.003,64),a=new T.Mesh(d,f(`jeton${i}.png`)),b=new T.Mesh(d,f(`pile${i}.png`));a.position.z=R*.1;b.position.z=-R*.1;b.rotation.y=PI;g.add(a,b);S.add(g);return g};
// pièces d'or simples
const NP=70,pieces=new T.InstancedMesh(new T.LatheGeometry([[0,-.010],[.082,-.010],[.090,-.017],[.108,-.017],[.114,-.010],[.114,.010],[.108,.017],[.090,.017],[.082,.010],[.040,.010],[.034,.015],[0,.015]].map(p=>new T.Vector2(p[0]*1.15,p[1]*1.15)),44),new T.MeshStandardMaterial({color:0xffcf78,metalness:1,roughness:.24,flatShading:false,emissive:0x8a5512,emissiveIntensity:.75}),NP);pieces.frustumCulled=false;S.add(pieces);const PI0=Array.from({length:NP},()=>[rnd(),rnd(),rnd(),rnd(),rnd()]);
// ---------- gouttes d'eau
const mEau=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{l:{value:1}},vertexShader:'varying vec3 n,p;void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);p=w.xyz;n=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}',
fragmentShader:'varying vec3 n,p;uniform float l;void main(){vec3 N=normalize(n),v=normalize(cameraPosition-p);float f=pow(1.-max(dot(N,v),0.),2.2);vec3 h=normalize(v+normalize(vec3(-.5,.75,.6)));float s=pow(max(dot(N,h),0.),90.);float k=smoothstep(.2,.9,dot(N,normalize(vec3(.45,-.7,.35))));vec3 c=mix(vec3(1.,.84,.88),vec3(1.,.95,.88),k)+vec3(s);float a=clamp(f*.50+k*.42+s*1.3,0.,1.);gl_FragColor=vec4(c*mix(.5,1.,l),a*min(l*1.2,1.));}'});
const gouttes=(n,parent)=>{const m=new T.InstancedMesh(new T.SphereGeometry(1,20,14),mEau,n);m.frustumCulled=false;m.renderOrder=5;(parent??S).add(m);return m};
const O=new T.Object3D,pose=(m,i,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0)=>{O.position.set(x,y,z);O.rotation.set(rx,ry,rz);O.scale.set(sx,sy??sx,sz??sx);O.updateMatrix();m.setMatrixAt(i,O.matrix)};
// ---------- poussière d'or
{const n=620,p=new Float32Array(n*3),q=new Float32Array(n*2);for(let i=0;i<n;i++){p[i*3]=mix(-9,17,rnd());p[i*3+1]=mix(-22,7,rnd());p[i*3+2]=mix(-7,5,rnd());q[i*2]=.3+rnd()**3*1.6;q[i*2+1]=rnd()*6.28}const g=new T.BufferGeometry;g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('q',new T.BufferAttribute(q,2));
const m=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:2,uniforms:bgU,vertexShader:'attribute vec2 q;uniform float t;varying float k;void main(){vec3 p=position;p.x+=sin(t*.3+q.y)*.35;p.y+=mod(t*.12+q.y,2.)-1.;vec4 v=modelViewMatrix*vec4(p,1.);k=(.45+.55*sin(t*1.3+q.y*3.))*smoothstep(0.,3.,-v.z);gl_PointSize=min(q.x*160./-v.z,46.);gl_Position=projectionMatrix*v;}',fragmentShader:'varying float k;uniform float l;void main(){float r=length(gl_PointCoord-.5)*2.;float a=(1.-smoothstep(.55,1.,r))*.5+exp(-r*r*9.)*.7;gl_FragColor=vec4(vec3(1.,.80,.50)*a*k*.42*l,1.);}'}));m.frustumCulled=false;m.renderOrder=4;S.add(m)}
const lueur=(w,c='255,217,138')=>{const x=toile(256,256),g=x.createRadialGradient(128,128,0,128,128,128);g.addColorStop(0,`rgba(${c},1)`);g.addColorStop(.25,`rgba(${c},.42)`);g.addColorStop(.6,`rgba(${c},.09)`);g.addColorStop(1,`rgba(${c},0)`);x.fillStyle=g;x.fillRect(0,0,256,256);const s=new T.Sprite(new T.SpriteMaterial({map:x.t,blending:2,depthWrite:false,transparent:true,toneMapped:false}));s.scale.set(w,w,1);S.add(s);return s};
// ---------- le fil d'or qui relie toutes les scènes
const FIL=[[3.4,-3.4,-3.2,1],[4.5,-1.5,-2.2,1.2],[5.8,1.6,-1.2,.7],[7.2,1.5,1.4,-1],[8.6,-1.5,1.9,-1],[10.4,-1.8,.2,1],[12.5,-.4,-1.9,1.4],[14.6,1.7,-.9,.6],[16.6,1.6,1.8,-1.2],[18.6,-1.7,1.7,-1],[21,-2,-1.2,.4],[22.6,.6,-2.6,1],[23.6,4.2,-2.6,.6],[24.8,6.4,-2.6,.6],[26,7.5,-1.4,.4],[27.6,8.9,-.4,-.4],[29.4,9.6,1.7,-.6],[30.6,10.6,-1,-.6],[31.6,10.4,-5.4,.4],[33,7,-7.6,-.6],[35,8.9,-9,1],[37.5,10.5,-10.4,-.4],[39.6,8.2,-11.3,.7],[41,3.6,-11.4,.8],[42.4,-.4,-11.9,.7],[44.6,1.9,-10.4,-.5],[46.6,-.9,-8.7,-.6],[48.6,-1.9,-11.4,.6],[49.8,.8,-13.4,.2],[50.8,2.3,-14.8,-.2],[51.6,2.35,-16.5,.1],[52.3,1.5,-17.0,.45],[53.4,.4,-16.98,.5],[54.4,-.6,-16.98,.5],[56.5,-1.3,-17.0,.5]];
const dF=t=>t<22.8?[0,0]:t<30.5?[-3.4,0]:t<40.5?[-3.4,2.6]:t<49.5?[0,2.2]:[0,3.6];FIL.forEach(p=>{const d=dF(p[0]);p[1]+=d[0];p[2]+=d[1]});FIL[22][1]=1.4;
const cF=new T.CatmullRomCurve3(FIL.map(p=>V(p[1],p[2],p[3])),false,'centripetal');cF.getPointAt=u=>cF.getPoint(u);cF.getTangentAt=u=>cF.getTangent(u);
const tete=t=>{let i=0;while(i<FIL.length-2&&t>FIL[i+1][0])i++;return cl((i+cl((t-FIL[i][0])/(FIL[i+1][0]-FIL[i][0])))/(FIL.length-1))};
const uF={h:{value:0}};const fil=new T.Mesh(new T.TubeGeometry(cF,1700,.014,6),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:2,uniforms:uF,vertexShader:'varying float u;void main(){u=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float u;uniform float h;void main(){float d=h-u;if(d<0.)discard;float a=.95*exp(-d*24.)+.9*exp(-d*300.);gl_FragColor=vec4(vec3(1.,.80,.45)*a*1.25,1.);}'}));S.add(fil);
const bout=lueur(.55);
// ---------- objets des scènes
const ecr=toile(780,1688),P1=tel(ecr.t);
const gP1=gouttes(46,P1),G1=Array.from({length:46},()=>{const b=rnd();return[mix(-.92,.92,rnd()),mix(-2.05,2.05,rnd()),.012+.036*b*b*b,rnd(),rnd()]});
const cartes=[1,0,4].map(i=>{const g=new T.Group,w=1.5,h=w*522/350,a=plan(tex(IM[`carte${i}.png`]),w,h,.137),b=plan(tex(IM['dos.png']),w,h,.137);b.rotation.y=PI;b.position.z=-.012;const m=dalle(w+.012,h+.012,.14,.02,.006,mOr);m.position.z=-.006;g.add(m,a,b);a.position.z=.006;b.position.z=-.018;S.add(g);return g});
const etiq=(s,w)=>verre(w,.36,.18,(x,W,H)=>{pill(x,.13,.115,.13,.13,orG(x,.1,.1,.2,.2));txt(x,s,.35,.235,.165)});
const tags=[etiq('Ta photo',1.12),etiq('Ta phrase',1.2),etiq('Tes offres',1.24)];
// la demande
let doigtRO;const dem=verre(3.0,2.05,.24,(x,w,h)=>{pill(x,.2,.2,.46,.46,'#c22a56',.15);x.drawImage(IM['peche.png'],.29,.265,.28,.307);txt(x,'Telegram',.8,.385,.145,{c:'#f3d9e3',w:600});txt(x,'Nouvelle demande',.8,.62,.225);
pill(x,.2,.84,w-.4,.52,'#ffffff1f',.14);txt(x,'Vidéo personnalisée',.34,1.06,.165);txt(x,'Avec son prénom',.34,1.255,.13,{c:'#f3d9e3',w:500});txt(x,'15 €',w-.34,1.165,.22,{a:'right',c:'#FFD98A'})},{c:['#b0647ff5','#6d2746f2','#431730f7'],b:1});S.add(dem);dem.renderOrder=10;doigtRO=13;
const btn=(s,w,or)=>{const m=verre(w,.42,.14,(x,W,H)=>{if(or){x.fillStyle=orG(x,0,0,W,H);x.fillRect(0,0,W,H)}txt(x,s,W/2,.27,.17,{a:'center',c:or?'#3a0f24':'#fff'})},{b:or?.3:.7});return m};
const bA=btn('Accepter',1.25,1),bR=btn('Refuser',1.25,0),bOK=verre(2.6,.42,.14,(x,W,H)=>{x.fillStyle=orG(x,0,0,W,H);x.fillRect(0,0,W,H);x.strokeStyle='#3a0f24';x.lineWidth=.035;x.lineCap=x.lineJoin='round';x.beginPath();x.moveTo(.46,.215);x.lineTo(.53,.285);x.lineTo(.66,.145);x.stroke();txt(x,'Demande acceptée',W/2+.14,.27,.17,{a:'center',c:'#3a0f24'})},{b:.3});
dem.add(bA,bR,bOK);[bA,bR].forEach(b=>b.renderOrder=11);bOK.renderOrder=12;bA.position.set(-.68,-.77,.05);bR.position.set(.68,-.77,.05);bOK.position.set(0,-.77,.07);
const doigt=lueur(.6,'255,255,255');doigt.renderOrder=13;
const J=[jeton(1,.42),jeton(0,.34),jeton(4,.36),jeton(1,.3),jeton(2,.3)];
// envoi privé
const sombre=(f)=>{const x=toile(390,844);const g=x.createLinearGradient(0,0,0,844);g.addColorStop(0,'#8a2c50');g.addColorStop(1,'#3a1228');x.fillStyle=g;x.fillRect(0,0,390,844);f(x);return x};
const pech=(x,X,Y,w,a=1)=>{x.globalAlpha=a;x.drawImage(IM['peche.png'],X-w/2,Y-w*.548,w,w*1.097);x.globalAlpha=1};
const eT=sombre(x=>pech(x,195,400,150)),eC=sombre(x=>pech(x,195,400,150));const PT=tel(eT.t),PC=tel(eC.t);
const flou=(k)=>{const x=toile(480,640);const dr=(cad)=>{x.clearRect(0,0,480,640);x.drawImage(IM[`flou${k}.png`],0,0,480,640);x.fillStyle='#1b061030';x.fillRect(0,0,480,640);x.strokeStyle='#fff';x.lineWidth=11;x.lineCap='round';x.beginPath();x.roundRect(190,300,100,78,18);x.stroke();x.beginPath();x.arc(240,300-6,30,PI,0);x.stroke()};dr();const m=plan(x.t,1.2,1.6,.13,{side:2,b:.9});S.add(m);return m};
const photo=flou(0);
const orbe=new T.Group;{const v=new T.Mesh(new T.SphereGeometry(.62,48,32),mEau.clone());v.material.vertexShader=mEau.vertexShader.replaceAll('*instanceMatrix','').replace('*mat3(instanceMatrix)','');v.renderOrder=6;const p=plan(tex(IM['peche.png']),.56,.614,.01,{g:0});orbe.add(p,v);const a=new T.Mesh(new T.TorusGeometry(.8,.012,10,120),mOr),b=new T.Mesh(new T.TorusGeometry(.92,.008,10,120),mOr);orbe.add(a,b);orbe.a=a;orbe.b=b;orbe.p=p;S.add(orbe)}
const lOrbe=lueur(3.2);
const tMask=verre(1.95,.4,.2,(x,w,h)=>{x.strokeStyle='#FFD98A';x.lineWidth=.03;x.lineCap='round';x.beginPath();x.moveTo(.18,.2);x.quadraticCurveTo(.29,.09,.4,.2);x.quadraticCurveTo(.29,.31,.18,.2);x.moveTo(.2,.31);x.lineTo(.38,.09);x.stroke();txt(x,'Ton compte masqué',.52,.258,.148)});S.add(tMask);
const tToi=etiq('Toi',.66),tCli=etiq('Client',.86);S.add(tToi,tCli);tags.forEach(t=>S.add(t));
const gF=gouttes(70),GF=Array.from({length:70},()=>[rnd(),rnd(),rnd(),rnd(),rnd()]);
// tarifs : cartes or
const tarif=(ic,n,p,part)=>{const g=new T.Group,w=3.05,h=1.0;const m=verre(w,h,.2,(x)=>{const q=x.createLinearGradient(0,0,w,h);q.addColorStop(0,'#ffe9b4');q.addColorStop(.45,'#ffd98a');q.addColorStop(1,'#dc9c3e');x.fillStyle=q;x.fillRect(0,0,w,h);const z=x.createRadialGradient(w*.1,0,0,w*.1,0,w*.7);z.addColorStop(0,'#ffffff40');z.addColorStop(1,'#ffffff00');x.fillStyle=z;x.fillRect(0,0,w,h);
txt(x,n,.98,.4,n.length>8?.182:.215,{c:'#4a1230'});txt(x,p,.98,.76,.33,{c:'#4a1230',ls:-.03});pill(x,w-1.02,.16,.86,.68,'#4a1230',.15);txt(x,'ta part',w-.59,.385,.135,{a:'center',c:'#ffe3ab',w:600});txt(x,part,w-.59,.68,.228,{a:'center',c:'#fff',ls:-.03})},{b:.5});m.material.depthWrite=true;m.material.uniforms.g.value=.55;const d=dalle(w,h,.2,.07,.03,mOr);d.position.z=-.045;g.add(d,m);const j=jeton(ic,.36);S.remove(j);j.position.set(-1.0,0,.14);g.add(j);g.j=j;g.m=m;S.add(g);return g};
const TA=[tarif(0,'Photo','6 €','1,80 €'),tarif(1,'Vidéo','15 €','4,50 €'),tarif(4,'Cam 15 min','55 €','16,50 €')];
const tVir=verre(2.75,.46,.23,(x,w,h)=>{for(let i=0;i<7;i++)pill(x,.22+i*.115,.185,.085,.09,i==6?'#FFD98A':'#ffffff55',.03);txt(x,'Virée chaque semaine',1.12,.293,.155)});S.add(tVir);
const pod=new T.Group;[1.9,1.5,1.1].forEach((q,i)=>{const m=new T.Mesh(new T.CylinderGeometry(q,q,.16,96),new T.MeshPhysicalMaterial({color:0x5a1a36,metalness:.3,roughness:.25,clearcoat:1}));m.position.y=i*.18;const o=new T.Mesh(new T.TorusGeometry(q,.012,8,160),new T.MeshBasicMaterial({color:new T.Color(1.6,1.15,.55),toneMapped:false}));o.rotation.x=PI/2;o.position.y=i*.18+.08;pod.add(m,o)});S.add(pod);
// montage
const tl=toile(1056,640),TLw=3.2,TLh=1.94,pTL=plan(tl.t,TLw,TLh,.2,{dw:false,b:.8});S.add(pTL);
const COL=[['#f0a3b6','#a83a5c'],['#f3b893','#a84c38'],['#cfa9d6','#6b3d78'],['#ffd98a','#c98a35']];
const clipCol=(x,k,X,Y,w,h,q)=>{x.save();x.beginPath();x.roundRect(X,Y,w,h,q);x.clip();const g=x.createLinearGradient(X,Y,X+w*.4,Y+h);g.addColorStop(0,COL[k][0]);g.addColorStop(1,COL[k][1]);x.fillStyle=g;x.fillRect(X,Y,w,h);const z=x.createRadialGradient(X+w*.4,Y+h*.2,0,X+w*.4,Y+h*.2,Math.max(w,h)*.6);z.addColorStop(0,'#ffffff70');z.addColorStop(1,'#ffffff00');x.fillStyle=z;x.fillRect(X,Y,w,h);x.restore()};
const CS=[[40,214],[264,246],[520,190],[720,296]];const dTL=(t)=>{const x=tl;x.clearRect(0,0,1056,640);const g=x.createLinearGradient(0,0,1056,640);g.addColorStop(0,'#a8587ae0');g.addColorStop(1,'#3a1228ec');x.fillStyle=g;x.fillRect(0,0,1056,640);
for(let i=0;i<=20;i++){x.fillStyle=i%5?'#ffffff50':'#ffffffa8';x.fillRect(40+i*48.8,40,3,i%5?14:26)}
CS.forEach(([X,w],k)=>{const a=E(t,40.9+k*.16,.6),dy=(1-a)*-190;if(a<=0)return;x.globalAlpha=cl(a*1.6);clipCol(x,k,X,96+dy,w-10,196,22);pech(x,X+w/2-5,200+dy,84,.75*cl(a*1.6));x.globalAlpha=1});
const b=E(t,41.5,.9);[[40,300,'#ffffff3d'],[352,250,'#FFD98A'],[614,402,'#ffffff3d']].forEach(([X,w,c],i)=>{const q=E(t,41.5+i*.1,.5);x.beginPath();x.roundRect(X,322,(w-10)*q,66,18);x.fillStyle=c;x.fill()});
x.beginPath();x.roundRect(40,418,976,176,22);x.fillStyle='#1b061066';x.fill();x.fillStyle='#FFD98A';for(let i=0;i<78;i++){const q=cl((b*92-i)/14);const h=(18+118*Math.abs(Math.sin(i*.42)*Math.sin(i*.13+1)*.8+.2*Math.sin(i*1.9)))*q;x.globalAlpha=.9;x.beginPath();x.roundRect(58+i*12.2,506-h/2,6.4,h,3);x.fill()}x.globalAlpha=1;x.t.needsUpdate=true};
const tP=new T.Group;tP.add(new T.Mesh(new T.BoxGeometry(.018,1.9,.018),new T.MeshBasicMaterial({color:new T.Color(1.5,1.2,.7),toneMapped:false})));const lP=lueur(.7);S.add(tP);
const ph4=[0,1,2,3].map(k=>{const x=sombre(x=>pech(x,195,400,110,.35));const p=tel(x.t);p.x=x;p.k=k;p.on=-1;return p});
const vol=[0,1,2,3].map(k=>{const x=toile(390,844);clipCol(x,k,0,0,390,844,0);pech(x,195,400,150,.85);const m=plan(x.t,1,1,.12,{side:2,b:.7});S.add(m);m.x=x;return m});
const dTel=(p,k,a,t)=>{const x=p.x;if(a<=0&&p.on===0)return;p.on=a<=0?0:1;const g=x.createLinearGradient(0,0,0,844);g.addColorStop(0,'#8a2c50');g.addColorStop(1,'#3a1228');x.fillStyle=g;x.fillRect(0,0,390,844);pech(x,195,400,110,.35);if(a>0){x.globalAlpha=a;x.save();clipCol(x,k,0,0,390,844,0);x.restore();pech(x,195,390+Math.sin(t*2+k)*8,170,.92*a);x.globalAlpha=a*.95;x.fillStyle='#ffffff55';x.fillRect(30,790,330,8);x.fillStyle='#fff';x.fillRect(30,790,330*((t*.22+k*.2)%1),8);x.globalAlpha=1}x.t.needsUpdate=true};
// logo en relief
const LG=new T.Group;{const L0=IM['logo-net.png'],w=L0.width,h=L0.height,f=toile(w,h);f.drawImage(L0,0,0);const LW=2.75,LH=LW*h/w;for(let i=0;i<11;i++){const fr=i===10;const m=new T.Mesh(new T.PlaneGeometry(LW,LH),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{m:{value:f.t},a:{value:0},c:{value:new T.Color(...(fr?[1,1,1]:[.62+.035*i,.36+.03*i,.12+.02*i]))},s:{value:-1},f:{value:fr?1:0}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform sampler2D m;uniform float a,s,f;uniform vec3 c;void main(){float k=texture2D(m,u).a;float A=f>.5?k:smoothstep(.25,.7,k);float q=u.x+u.y*.25-s;float b=exp(-q*q*70.);vec3 C=c+(f>.5?vec3(0.):vec3(.6,.4,.15)*b);if(f>.5)C=mix(C,vec3(1.,.86,.56),b*.9);gl_FragColor=vec4(C,A*a);}'}));m.position.z=-.012*(10-i);m.renderOrder=20+i;LG.add(m)}LG.h=LH;S.add(LG)}
const lLogo=lueur(6.5),lLogo2=lueur(3.4,'255,240,210');
const anneaux=[1.72,2.0].map(q=>{const m=new T.Mesh(new T.TorusGeometry(q,.009,8,200),new T.MeshBasicMaterial({color:new T.Color(1.3,.95,.5),toneMapped:false,transparent:true}));S.add(m);return m});
// ---------- les stations du voyage, rapprochées pour que deux scènes se croisent à l'écran
const DA=V(-3.4,0,0),DB=V(-3.4,2.6,0),DC=V(0,2.2,0),DD=V(0,3.6,0),gA=new T.Group,gB=new T.Group,gC=new T.Group,gD=new T.Group;[[gA,DA],[gB,DB],[gC,DC],[gD,DD]].forEach(([g,d])=>{g.position.copy(d);S.add(g)});
gA.add(PT,PC,photo,orbe,lOrbe,tMask,tToi,tCli);gB.add(...TA,pod,tVir);gC.add(pTL,tP,lP,...ph4,...vol);gD.add(LG,lLogo,lLogo2,...anneaux);
// ---------- caméra
const cv=(d,x,y,z)=>[d.x+x,d.y+y,z,d.x+x*.0+(d===DA||d===DB?8.05:.0),d.y+y,0];
const K0=(t,x,y,z,ly=y)=>[t,[x,y,z,.03,ly,0]],Ks=(t,d,cx,x,ly,z,dy=.25)=>[t,[d.x+cx+x,d.y+ly+dy,z,d.x+cx,d.y+ly,0]];
const CAM=pchip([K0(0,0,.25,7.4,.12),K0(1.7,.15,.1,8.8,-.1),K0(3.2,-.35,-.35,12.4,-.5),K0(4.6,-.3,-.35,13.0,-.5),K0(6.0,.7,-.05,14.5,-.25),K0(8.4,.3,.05,14.6,-.25),K0(11.4,-.5,0,14.4,-.27),K0(13.3,-.6,-.3,12.7,-.5),K0(15.4,.5,-.3,12.6,-.5),K0(17.6,.45,-.1,13.2,-.45),K0(21.7,-.35,-.1,13.0,-.45),
Ks(23.7,DA,8.05,.3,-1.1,13.0),Ks(27.2,DA,8.05,.5,-1.1,12.4),Ks(30.3,DA,8.05,-.4,-1.1,12.5),Ks(32.0,DB,8.05,.4,-8.95,13.2),Ks(34,DB,8.05,-.4,-9.05,12.9),Ks(37,DB,8.05,.6,-9.05,12.7),Ks(40,DB,8.05,0,-9.05,12.8),Ks(42.0,DC,.05,.2,-10.6,13),Ks(45.6,DC,.05,.55,-10.6,12.5),Ks(48.8,DC,.05,-.4,-10.6,12.7),Ks(50.7,DD,.05,.2,-17.25,13.2),Ks(52.4,DD,.05,.45,-17.3,12.4),Ks(57,DD,.05,-.25,-17.3,11.8)],6);
// ---------- écran du téléphone principal : séquences réelles de la vitrine
const plein=async(n,a=1,sx=0,k=1)=>{const i=await im(n);ecr.globalAlpha=a;const w=780*k,h=1688*k;ecr.drawImage(i,390-w/2+sx,844-h/2,w,h);ecr.globalAlpha=1};
const ecran=async t=>{ecr.globalAlpha=1;ecr.fillStyle='#120409';ecr.fillRect(0,0,780,1688);
if(t<5){const a=E(t,.35,1.1);const g=ecr.createRadialGradient(390,760,0,390,760,900);g.addColorStop(0,`rgba(196,72,111,${a*.95})`);g.addColorStop(1,`rgba(58,18,40,${a})`);ecr.fillStyle=g;ecr.fillRect(0,0,780,1688);const q=E(t,.45,1.2),w=mix(230,330,q)*(1+.02*Math.sin(t*2.4)),o=X(t,2.1,.45);ecr.globalAlpha=q*(1-o);ecr.shadowColor='#ffd98a';ecr.shadowBlur=60;ecr.drawImage(IM['peche.png'],390-w/2,740-w*.55-o*260,w*(1),w*1.097);ecr.shadowBlur=0;ecr.globalAlpha=1;
 const b=E(t,2.25,.6);if(b>0)await plein('gate'+n3(40*M(t,2.7,1.35))+'.jpg',b)}
const d=E(t,4.35,.5);if(t>=4.35&&t<12.9){let p=0;for(const a of [5.35,6.35,7.25])p+=M(t,a,.75);await plein('deck'+n3(30*p)+'.jpg',d,0,mix(1.06,1,d))}
if(t>=12.2){const e=E(t,12.2,.55);if(e<1&&t<13)await plein('deck090.jpg',1);const s=M(t,13.1,1.5);ecr.save();ecr.translate(0,(1-e)*1688);if(t<15.6)await plein('prof'+n3(45*s)+'.jpg',1);ecr.restore();const j=E(t,15.0,.5);if(j>0){ecr.save();ecr.translate((1-j)*780,0);await plein('jet'+n3((t*30)%60|0)+'.jpg',1);ecr.restore()}}
ecr.t.needsUpdate=true};
// ---------- textes
const TI=[];const titre=(a,b,h,top)=>{const d=document.createElement('div');d.className='ti';if(top)d.style.top=top+'px';d.innerHTML=h.map(l=>l.map(([w,o])=>`<span class="${o?'or':''}">${w}</span>`).join(' ')).join('<br>');$('tt').append(d);TI.push({d,a,b,s:[...d.querySelectorAll('span')]})};
titre(5.8,12.2,[[['Ta'],['vitrine',1]]]);titre(24.1,30.3,[[['Envoi'],['privé',1]]]);titre(31.6,37.9,[[['30 %',1],['pour toi']]]);titre(42.0,48.45,[[['On'],["t'accompagne",1]],[['ailleurs'],['aussi']]],180);
{const d=document.createElement('div');d.className='fi';d.innerHTML=['Majeures uniquement.','Identité vérifiée.','Contrat à lire avant de décider.'].map(x=>`<div><span>${x}</span></div>`).join('');$('tt').append(d);window.FI=[...d.querySelectorAll('span')]}
// sous-titres : petits groupes, le mot dit passe en or
const GR=[];mots.forEach(p=>{let g=[],n=0;p.mots.forEach((m,i)=>{g.push(m);n+=m[0].length+1;const r=p.mots.length-1-i;if(((n>=20||/[,]$/.test(m[0])&&n>9)&&r>1&&!/^(\d+|on|et|ta|tes|le|de|sur|à|au|sans|d'autres|toi|chaque)$/i.test(m[0]))||r===0){GR.push(g);g=[];n=0}})});
GR.forEach((g,i)=>{g.a=g[0][1]-.06;g.b=Math.min(g[g.length-1][2]+.45,GR[i+1]?GR[i+1][0][1]-.06:99)});window.GR=GR;let gc=-1;
const sousT=t=>{const i=GR.findIndex(g=>t>=g.a&&t<g.b);if(i!==gc){gc=i;$('st').innerHTML=i<0?'':'<div>'+GR[i].map(m=>`<span>${m[0].replace('%','%')}</span>`).join('')+'</div>'}if(i<0)return;const g=GR[i],k=E(t,g.a,.22);$('st').firstChild.style.cssText=`opacity:${k};transform:translateY(${(1-k)*18}px)`;[...$('st').querySelectorAll('span')].forEach((s,j)=>{const on=t>=g[j][1]-.03,h=on&&t<g[j][2]+.03,z=Z(t,g[j][1]-.03,.25);s.style.color=h?'#FFD98A':'#fff';s.style.opacity=on?1:.55;s.style.transform=h?`scale(${1+.05*z})`:''})};
const vis=(o,b)=>{o.visible=b;return b};const op=(m,a)=>{m.material.uniforms.a.value=a};
const arc=(a,b,h,k)=>V(mix(a.x,b.x,k)+h.x*4*k*(1-k),mix(a.y,b.y,k)+h.y*4*k*(1-k),mix(a.z,b.z,k)+h.z*4*k*(1-k));
// ================= RENDU =================
window.render=async t=>{
bgU.t.value=t;const L=mix(.0,1,ss(sg(t,.9,4.4)));bgU.l.value=L;bgU.o.value=M(t,50,1.6);S.environmentIntensity=mix(.10,1,ss(sg(t,.2,3.2)));key.intensity=1.3*L;mEau.uniforms.l.value=.25+.75*L;
$('no').style.opacity=1-ss(sg(t,0,.45));$('vo').style.opacity=.75*L;
const c=CAM(t);cam.position.set(c[0]+.10*Math.sin(t*.5),c[1]+.07*Math.sin(t*.37+1),c[2]);cam.up.set(.012*Math.sin(t*.4),1,0).normalize();cam.lookAt(c[3],c[4],c[5]);bgU.p.value.set(c[0],c[1]);
// fil
uF.h.value=tete(t);const hp=cF.getPoint(uF.h.value);bout.position.copy(hp);bout.material.opacity=t>3.4?.95:0;fil.visible=t>3.4;
// ---- téléphone principal (scènes 1 à 3)
if(vis(P1,t<24.4)){await ecran(t);const a=E(t,0,2.6),s2=M(t,8.0,1.0)-M(t,11.7,.9),s3=M(t,16.55,1.0);P1.position.set(0,.15+.05*Math.sin(t*1.1)-s2*.15+s3*.35,-s2*2.4-s3*2.6);
P1.rotation.set(mix(-.55,-.04,a)+.03*Math.sin(t*.8)-s2*.10-s3*.12,mix(.75,.0,a)+.20*Math.sin((t-1)*.62)*(1-s2*.6),mix(-.16,0,a)+.02*Math.sin(t*.5));
P1.e.material.uniforms.l.value=mix(1,.55,Math.max(s2,s3));P1.e.material.uniforms.g.value=mix(.5,1,L);
G1.forEach((g,i)=>{const dl=g[3]>.8?((t*.10*(.5+g[4]))%1)*1.2:0;let y=g[1]-dl;if(y<-2.1)y+=4.2;pose(gP1,i,g[0],y,.114,g[2],g[2]*(1+g[4]*.35),g[2]*.55)});gP1.instanceMatrix.needsUpdate=true}
// ---- scène 2 : les cartes sortent de l'écran
cartes.forEach((g,i)=>{const a=7.95+i*.08,k=E(t,a,1.0),b=M(t,11.75+(2-i)*.05,.8);if(!vis(g,t>a&&t<12.6))return;const s=i-1,q=k*(1-b);g.position.set(s*1.02*q,.55+q*(i===1?.12:.0)+.04*Math.sin(t*1.4+i),mix(-2.0,i===1?1.35:.35,q));
const fl=i===1?PI*(1-M(t,8.75,.95)):0;g.rotation.set(-.03+.04*Math.sin(t+i),fl-s*.30*q+.07*Math.sin(t*.9+i*2),-s*.13*q);g.scale.setScalar(mix(.95,i===1?1.13:.9,q)*(1-b*.12))});
{const at=[W(3,0),W(3,2),W(3,4)],P=[[-.98,1.25,1.75],[.95,-.30,1.8],[-.9,-.86,1.85]];tags.forEach((m,i)=>{const k=Z(t,at[i]-.05,.4),o=X(t,11.6+i*.04,.25);if(!vis(m,k>0&&o<1))return;m.position.set(P[i][0],P[i][1]+.03*Math.sin(t*1.7+i)-(1-k)*.2,P[i][2]);m.rotation.set(0,.10*Math.sin(t*.8+i),0);m.scale.setScalar(mix(.6,1,k));op(m,cl(k*2)*(1-o))})}
// ---- scène 3 : il paie (jetons), puis la demande arrive
J.forEach((j,i)=>{const a=W(4,3)-.45+i*.08,k=sg(t,a,a+1.25);if(!vis(j,k>0&&k<1))return;const s=[1.0,-1,.8,-.86,.95][i];j.position.set(s*1.35*out(k)+.1*Math.sin(t+i),-.1+2.1*Math.sin(PI*Math.min(1,k*1.02))*(.7+.1*i)-1.2*k*k,mix(.3,2.1,out(k)));j.rotation.set(.25,t*4.2+i*1.3,.2*s);j.scale.setScalar(Z(k,0,.22)*(1-X(k,.8,.2)))});
{const a=W(4,9)-.42,k=out(sg(t,a,a+.75)),o=mv(sg(t,22.3,23.2));if(vis(dem,k>0&&o<1)){dem.position.set(-.08,mix(3.4,.55,k)+.05*Math.sin(t*1.2)-o*.4,mix(-1,1.0,k)+o*1.2);dem.rotation.set(mix(-.9,-.02,k)+.025*Math.sin(t*.9),.14*Math.sin(t*.7+.5)+o*.9,mix(.12,0,k));dem.scale.setScalar(1-o*.55);op(dem,cl(k*2)*(1-X(t,22.6,.5)));
const pA=Math.sin(PI*sg(t,W(5,1),W(5,1)+.55)),pR=Math.sin(PI*sg(t,W(5,4),W(5,4)+.6)),tap=20.95,ap=Math.sin(PI*sg(t,tap-.08,tap+.2)),ok=Z(t,tap+.12,.45);const bo=E(t,a+.55,.4),fi=1-X(t,22.6,.5);
bA.scale.setScalar((1+.09*pA-.07*ap)*mix(.8,1,bo));bR.scale.setScalar((1+.09*pR)*mix(.8,1,bo)*(1-.12*ok));op(bA,bo*(1-cl(ok*3))*fi);op(bR,bo*(1-cl(ok*2))*fi);bA.material.uniforms.l.value=1+.12*pA;bR.material.uniforms.b.value=.7+1.4*pR;bR.material.uniforms.l.value=1+.5*pR;vis(bOK,ok>0);bOK.scale.set(mix(.5,1,ok),1,1);op(bOK,cl(ok*2)*fi);
const dv=sg(t,20.3,21.4);vis(doigt,dv>0&&dv<1);doigt.position.set(mix(.6,-.68,mv(sg(t,20.25,20.88))),mix(-.9,-.24,mv(sg(t,20.25,20.88))),1.35);doigt.material.opacity=.75*Math.sin(PI*dv)**.5;doigt.scale.setScalar(.5+1.5*E(t,tap,.45)*(t>tap?1:0));if(t>tap)doigt.material.opacity*=1-E(t,tap,.4)}else doigt.visible=false}
// ---- scène 4 : envoi privé, centre (8,-.5)
const v4=t>22&&t<32.2;[PT,PC,photo,orbe,lOrbe,tMask,tToi,tCli].forEach(o=>o.visible=v4);
if(v4){const e=E(t,22.3,1.4),x=M(t,30.3,1.4);PT.position.set(7.15-.3*(1-e),-1.42+.05*Math.sin(t*1.1)+x*.6,-.6);PT.rotation.set(-.12,.42+.06*Math.sin(t*.7),.10);PT.scale.setScalar(.51);PC.position.set(8.98+.3*(1-e),-.22+.05*Math.sin(t*1.1+2)+x*.6,-.6);PC.rotation.set(-.05,-.40+.06*Math.sin(t*.7+1),-.08);PC.scale.setScalar(.51);
orbe.position.set(8.05,-.72+.05*Math.sin(t*1.3)+x*.6,.35);const oe=Z(t,23.5,.6);orbe.scale.setScalar(.82*mix(.4,1,oe)*(1+.09*Math.sin(PI*sg(t,26.7,27.4))));orbe.a.rotation.set(1.2+.2*Math.sin(t*.8),t*.7,0);orbe.b.rotation.set(1.0,-t*.55,.6);orbe.p.lookAt(cam.position);lOrbe.position.copy(orbe.position);lOrbe.position.z=-.3;lOrbe.material.opacity=.20+.55*Math.sin(PI*sg(t,26.5,27.9));
const A=V(7.15,-1.38,.1),B=orbe.position.clone().add(V(0,0,.1)),C=V(8.98,-.22,-.42),k1=mv(sg(t,24.7,26.9)),k2=mv(sg(t,27.0,28.7)),p=k2>0?arc(B,C,V(.05,.35,.7),k2):arc(A,B,V(-.12,.3,1.0),k1);photo.position.copy(p);const ap=Z(t,24.0,.55),in1=Math.sin(PI*k1),pet=1-.62*sg(k1,.72,1)*(1-sg(k2,0,.3));photo.scale.setScalar(mix(.45,.86,Math.max(in1,Math.sin(PI*k2)*.9))*ap*pet*(k2>0?mix(1,1.0,k2):1)+.001);photo.rotation.set(-.1+.2*in1,.42*(1-k1)+k1*PI*2*ss(k1)-.40*k2+(k2>0&&k2<1?ss(k2)*0:0),.1*(1-k1)-.08*k2);photo.material.uniforms.a.value=x>.6?1-(x-.6)*2.5:1;
const r2=E(t,28.6,.5);PC.e.material.uniforms.l.value=1+.35*Math.sin(PI*sg(t,28.5,29.3));
const tg=(m,a,x0,y0,z0)=>{const k=Z(t,a,.45);vis(m,k>0&&x<.9);m.position.set(x0,y0+x*.6+.02*Math.sin(t*1.5+a)-(1-k)*.15,z0);m.scale.setScalar(mix(.7,1,k)*.9);op(m,cl(k*2)*(1-cl(x*2)))};tg(tToi,24.0,7.1,-2.17+.6+.0-.02+.02+.62*0,.55);tToi.position.x=7.02;tToi.position.y=-.06+x*.6;tg(tCli,24.3,8.9,-1.55,.3);tg(tMask,W(8,3),7.42,-2.05,.9)}
// gouttes en suspension (scènes 4 et 7)
if(vis(gF,t>22&&t<57)){gF.position.copy(t<40?DA:DD);const y0=t<40?-.8:-17.1,x0=t<40?8.05:.05,al=t<40?E(t,22.6,1.4)*(1-X(t,30.6,.9)):E(t,50.0,1.6);GF.forEach((g,i)=>{const s=(.016+.075*g[3]**3.2)*al;pose(gF,i,x0+mix(-2.5,2.5,g[0])+.12*Math.sin(t*.6+i),y0+mix(-3.4,3.2,g[1])+.12*Math.sin(t*.5+g[4]*6),mix(-1.6,2.6,g[2]),s,s*(1+.06*Math.sin(t*2+i)),s)});gF.instanceMatrix.needsUpdate=true}
// ---- scène 5 : tarifs, centre (8,-8.4)
const v5=t>30.4&&t<42;[...TA,pod,tVir].forEach(o=>o.visible=v5);
if(v5){const x=M(t,40.0,1.2);TA.forEach((g,i)=>{const a=30.95+i*.34,k=E(t,a,1.15);vis(g,k>0);const y=-7.80-i*1.09;g.position.set(8.0+Math.sin(t*.8+i)*.03-x*.6*i,mix(y-1.5,y,k)+.035*Math.sin(t*1.2+i*1.4),mix(-2,.3,k)+.12*i-x*2);g.rotation.set(mix(-1.2,-.05,k)+.03*Math.sin(t+i),.16*Math.sin(t*.7+i*.5)+x*.8,0);g.scale.setScalar(1);const f=Math.sin(PI*sg(t,34.6+i*.42,35.3+i*.42));g.m.material.uniforms.l.value=1+.06*f;g.j.rotation.y=.35*Math.sin(t*1.1+i)+PI*2*M(t,a+.5,1.3)+PI*2*M(t,36.4+i*.18,1.2);g.position.z+=.18*f});
pod.position.set(8.05,-12.85+E(t,30.6,1.2)*.75-x*1.5,-.6);pod.rotation.y=t*.2;const k=Z(t,W(10,9)-.1,.5);vis(tVir,k>0);tVir.position.set(8.0,-6.62-(1-k)*.15+.02*Math.sin(t*1.6),.75);tVir.scale.setScalar(mix(.7,1.12,k));op(tVir,cl(k*2)*(1-cl(x*2)))}
if(vis(pieces,t>31.2&&t<56.5)){const f=t>45;pieces.position.copy(f?DD:DB);PI0.forEach((g,i)=>{if(!f){const a=31.4+g[0]*7.4,k=sg(t,a,a+2.6);const s=k>0&&k<1?1:0;pose(pieces,i,8.05+(g[1]<.5?-1:1)*mix(1.35,2.5,Math.abs(g[1]-.5)*2),mix(-4.6,-12.4,k*k*.55+k*.45),mix(-2.4,1.5,g[2]),s*(.7+.6*g[3]),undefined,undefined,t*(2+3*g[4])+i,0,t*(1+2*g[3])+i)}else{const k=E(t,50.2+g[0]*.5,2.2),an=g[1]*6.28+t*.12*(g[4]>.5?1:-1),q=mix(.3,2.0+1.1*g[2],k);const yy=((g[2]-(t-50)*.035*(1+g[4]))%1+1)%1;pose(pieces,i,.05+(g[1]<.5?-1:1)*mix(3.2,1.32+.95*g[0],k),mix(-20.4,-13.4,yy),mix(-1.4,1.0,g[3]),t>50.2?k*(.5+.6*g[3]):.0001,undefined,undefined,t*(1+g[4])+i,0,t*.8+i)}});pieces.instanceMatrix.needsUpdate=true}
// ---- scène 6 : montage, centre (0,-10.4)
const v6=t>39.9&&t<51.2;[pTL,tP,lP,...ph4,...vol].forEach(o=>o.visible=v6);
if(v6){const e=E(t,40.0,1.3),x=M(t,49.1,1.2);dTL(t);const up=M(t,44.6,.9);pTL.position.set(0,mix(-10.35,-11.3,up)-(1-e)*.8+.03*Math.sin(t),mix(.6,.35,up)-x*3);pTL.rotation.set(mix(-.55,-.22,e)+.03*Math.sin(t*.8)-.12*up,.16*Math.sin(t*.6)+x*.5,0);pTL.scale.setScalar(mix(.96,.80,up)*(1-x*.3));op(pTL,cl(e*1.5)*(1-x));pTL.updateMatrixWorld();
const u=(.06+.88*(((t-42.4)*.17)%1+1)%1);const loc=(o,v)=>o.localToWorld(v).sub(DC),pp=loc(pTL,V((mix(.04,.96,cl((t-42.2)*.13))-.5)*TLw,0,.05));tP.position.copy(pp);tP.rotation.copy(pTL.rotation);tP.scale.setScalar(pTL.scale.x*E(t,42.2,.5));lP.position.copy(loc(pTL,V((mix(.04,.96,cl((t-42.2)*.13))-.5)*TLw,.93,.06)));lP.material.opacity=.7*E(t,42.2,.5)*(1-x);if(x>.5)tP.visible=false;
ph4.forEach((p,k)=>{const a=44.4+k*.12,q=E(t,a,1.0),s=k-1.5;vis(p,q>0);p.position.set(s*.84,mix(-12,-9.52,q)-Math.abs(s)*.10+.04*Math.sin(t*1.2+k),mix(-3,-.35,q)-Math.abs(s)*.12-x*(1+k));p.rotation.set(-.06,-s*.16+.08*Math.sin(t*.8+k)+x*.8,-s*.035);p.scale.setScalar(.375*(1-x*.4));const on=E(t,46.55+k*.28,.35);dTel(p,k,on,t);p.e.material.uniforms.l.value=1+.14*Math.sin(PI*sg(t,46.5+k*.28,47.2+k*.28));
const m=vol[k],f=sg(t,45.5+k*.28,46.65+k*.28);if(!vis(m,f>0&&f<1))return;const [X,w]=CS[k],A=loc(pTL,V(((X+w/2-5)/1056-.5)*TLw,(.5-194/640)*TLh,.06)),B=loc((p.updateMatrixWorld(),p),V(0,0,.14)),h=mv(f);const P=arc(A,B,V(-s*.15,.25,.75),h);m.position.copy(P);m.rotation.set(mix(pTL.rotation.x,p.rotation.x,h),mix(0,p.rotation.y,h)+Math.sin(PI*h)*.5*(s>0?1:-1),0);const sw=(w-10)/1056*TLw*pTL.scale.x,sh=196/640*TLh*pTL.scale.x;m.scale.set(mix(sw,PW*.375,h),mix(sh,PH*.375,h),1);m.material.uniforms.s.value.set(m.scale.x,m.scale.y);m.material.uniforms.r.value=.09})}
// ---- scène 7 : le logo, centre (0,-16.3)
const v7=t>49.2;[LG,lLogo,lLogo2].forEach(o=>o.visible=v7);anneaux.forEach(o=>o.visible=false);
if(v7){const k=E(t,49.45,1.75);LG.position.set(mix(1.1,0,k),mix(-15.2,-16.3,k)+.03*Math.sin(t*1.1),mix(7.2,.5,k));LG.rotation.set(mix(-.5,0,k)+.03*Math.sin(t*.7),mix(1.5,0,k)+.15*Math.sin((t-50)*.75),mix(-.35,0,k));LG.children.forEach((m,i)=>{m.material.uniforms.a.value=cl((k-.1)*3);m.material.uniforms.s.value=mix(-.3,1.7,sg(t,51.4,52.8))+(t>53.4?mix(-2,0,1)*0+(sg(t,53.6,55.2)>0?mix(-2,0,sg(t,53.6,55.2)):-2)*1:0)});
lLogo.position.set(0,-16.3,-1.6);lLogo.material.opacity=.20*k*(1+.12*Math.sin(t*1.6));lLogo2.position.set(0,-16.3,-1.2);lLogo2.material.opacity=.45*Math.sin(PI*sg(t,50.4,52.2));anneaux.forEach((m,i)=>{const q=E(t,50.6+i*.2,1.6);m.position.set(0,-16.3,-1);m.scale.setScalar(mix(.2,1,q));m.rotation.set(1.36+.07*Math.sin(t*.5+i),(i?-1:1)*t*.0+(i?-.22:.22),(i?-1:1)*(.12+.05*Math.sin(t*.4)));m.material.opacity=q*.8})}
// ---- textes
TI.forEach(({d,a,b,s})=>{const on=t>=a&&t<b+.5;d.style.display=on?'':'none';if(on)s.forEach((e,i)=>{const k=E(t,a+i*.09,.55),o=X(t,b+i*.03,.35);e.style.opacity=k*(1-o);e.style.transform=`translateY(${(1-k)*64-o*46}px) rotate(${(1-k)*4}deg)`;e.style.filter=k<1||o>0?`blur(${(1-k)*10+o*8}px)`:''})});
FI.forEach((e,i)=>{const k=E(t,51.5+i*.42,.6);e.style.opacity=k;e.style.transform=`translateY(${(1-k)*40}px)`;e.style.color=i==0?'#FFD98A':'#fff'});
sousT(t);
r.render(S,cam)};
window.pret=1;
