import * as T from 'three';
const $=i=>document.getElementById(i),V=(x,y,z)=>new T.Vector3(x,y,z),PI=Math.PI;

// ---------- courbes
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),sg=(t,a,b)=>cl((t-a)/(b-a)),mix=(a,b,k)=>a+(b-a)*k;
const bez=(x1,y1,x2,y2)=>x=>{if(x<=0)return 0;if(x>=1)return 1;let a=0,b=1,m;for(let i=0;i<22;i++){m=(a+b)/2;const u=1-m;3*u*u*m*x1+3*u*m*m*x2+m*m*m<x?a=m:b=m}const u=1-m;return 3*u*u*m*y1+3*u*m*m*y2+m*m*m};
const out=bez(.16,1,.3,1),inn=bez(.55,0,1,.45),res=bez(.34,1.4,.64,1),mv=bez(.65,0,.35,1),ss=x=>x*x*(3-2*x);
const E=(t,a,d)=>out(sg(t,a,a+d)),X=(t,a,d)=>inn(sg(t,a,a+d)),M=(t,a,d)=>mv(sg(t,a,a+d)),Z=(t,a,d)=>res(sg(t,a,a+d));
let sd=7;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
const LOGO=new Image;LOGO.src='/motion-reel-modeles/ecrans/logo-net.png';await LOGO.decode();await Promise.all(['900 90px Fig','500 90px Fig','italic 600 90px Play'].map(f=>document.fonts.load(f)));
const r=new T.WebGLRenderer({canvas:$('d'),antialias:true,alpha:true,preserveDrawingBuffer:true});r.setSize(1080,1920,false);r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.05;r.setClearColor(0,0);
const S=new T.Scene(),cam=new T.PerspectiveCamera(30,1080/1920,.1,120);cam.position.z=11;
{// studio de lumière : bordeaux, grandes boîtes blanches et or, pour les reflets
const e=new T.Scene();const box=(c,i,w,h,x,y,z)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);e.add(m)};
e.add(new T.Mesh(new T.SphereGeometry(30,24,16),new T.MeshBasicMaterial({color:0x4a1530,side:1})));
box('#fff',9,3,16,-11,4,7);box('#ffd98a',9,14,3,2,13,3);box('#ff7aa8',4,2,14,13,0,2);box('#ffd98a',5,1,12,7,2,11);box('#fff',3,10,1.2,0,-9,9);box('#ffcf95',1.7,16,5.5,0,2.2,13);box('#ff9a6a',.7,16,3,0,-3.5,13);
S.environment=new T.PMREMGenerator(r).fromScene(e,.03).texture}
const tex=(i,mip=true)=>{const t=new T.Texture(i);t.anisotropy=8;t.generateMipmaps=mip;t.minFilter=mip?T.LinearMipmapLinearFilter:T.LinearFilter;t.needsUpdate=true;return t};
const toile=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.t=tex(c);return x};
const uP={h:{value:1.4},w:{value:0},n:{value:new T.Matrix3}};const pecheF=d=>{let {x,y,z}=d;const rho=Math.hypot(x,z),cx=.10*Math.sin(y*2.2+.4),sz=ss(sg(z,-.15,.45));let k=1-.17*Math.exp(-(((x-cx)/.115)**2))*sz*ss(sg(y,-1.05,-.5));const bas=ss(sg(-y,.1,1));
return V(x*k*(1.04-.16*bas),y*k*.96-.17*bas*Math.exp(-((rho/.42)**2))-(y>0?.34*Math.exp(-((rho/.30)**2)):0),z*k*(.96-.12*bas))};
const peche=new T.Group;{const g=new T.SphereGeometry(1,220,160),P=g.attributes.position,N=g.attributes.normal,C=new Float32Array(P.count*3),d=V(0,0,0),e=.004,a=new T.Color(0xe0103f),b=new T.Color(0xff6f62),c=new T.Color;for(let i=0;i<P.count;i++){d.fromBufferAttribute(P,i).normalize();const u=Math.abs(d.y)<.99?V(0,1,0).cross(d).normalize():V(1,0,0).cross(d).normalize(),w=d.clone().cross(u),p=pecheF(d);
const du=pecheF(d.clone().addScaledVector(u,e).normalize()).sub(pecheF(d.clone().addScaledVector(u,-e).normalize())),dw=pecheF(d.clone().addScaledVector(w,e).normalize()).sub(pecheF(d.clone().addScaledVector(w,-e).normalize())),n=du.cross(dw).normalize();P.setXYZ(i,p.x,p.y,p.z);N.setXYZ(i,n.x,n.y,n.z);c.copy(a).lerp(b,ss(cl(.5+.55*d.y-.35*d.x)));C.set([c.r,c.g,c.b],i*3)}
g.setAttribute('color',new T.BufferAttribute(C,3));const m=new T.MeshPhysicalMaterial({vertexColors:true,roughness:.34,clearcoat:1,clearcoatRoughness:.12,sheen:.15,sheenColor:new T.Color(0xff8090),sheenRoughness:.5,emissive:0x5a0c26,emissiveIntensity:.55});
m.onBeforeCompile=q=>{q.uniforms.hO=uP.h;q.uniforms.wO=uP.w;q.uniforms.nMat=uP.n;q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;');
q.fragmentShader=q.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vO;uniform float hO,wO;float nap(vec3 p){float a=atan(p.z,p.x);float c=.13*sin(a*3.+wO*.4)+.10*sin(a*5.+1.7)+.07*sin(a*9.+wO*.3+.6);c+=.26*pow(.5+.5*sin(a*4.+.9),6.)*-1.;return p.y-(hO+c);}uniform mat3 nMat;float hau(vec3 p){float n=nap(p);return .05*smoothstep(-.01,.13,n)*(2.-smoothstep(-.01,.13,n))*.5+.008*sin(p.y*7.+p.x*5.+wO*.8)*smoothstep(0.,.25,n);}`)
.replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nfloat nO=nap(vO),mO=smoothstep(-.010,.012,nO);diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.45*smoothstep(-.14,0.,nO)),vec3(1.,.74,.32),mO);metalnessFactor=mix(metalnessFactor,1.,mO);roughnessFactor=mix(roughnessFactor,.17,mO);')
.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
{vec3 q=normalize(vO);const vec2 e=vec2(.004,0.);float h0=hau(vO);vec3 g=vec3(hau(vO+e.xyy)-h0,hau(vO+e.yxy)-h0,hau(vO+e.yyx)-h0)/e.x;g=normalize(nMat*vec3(1.,0.,0.))*g.x+normalize(nMat*vec3(0.,1.,0.))*g.y+normalize(nMat*vec3(0.,0.,1.))*g.z;g-=normal*dot(g,normal);normal=normalize(normal-g*.8);}`).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance=mix(totalEmissiveRadiance,vec3(.30,.145,.03),mO);')};
const mp=new T.Mesh(g,m);mp.onBeforeRender=(a,b,c)=>uP.n.value.getNormalMatrix(new T.Matrix4().multiplyMatrices(c.matrixWorldInverse,mp.matrixWorld));peche.add(mp);
const mF=new T.MeshPhysicalMaterial({color:0xffc870,metalness:1,roughness:.2,side:2,emissive:0x5a3208,emissiveIntensity:.5});
const feuille=(L,w,rz,ry)=>{const f=new T.PlaneGeometry(1,1,36,14),p=f.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i)+.5,v=p.getY(i)*2,l=w*Math.sin(PI*Math.pow(u,.72))**.85*(1-.12*u);p.setXYZ(i,L*u,l*v+L*.30*Math.sin(u*2.0),.16*Math.abs(v)*l+.10*Math.sin(u*PI))}f.computeVertexNormals();const q=new T.Mesh(f,mF);q.position.set(0,.60,.02);q.rotation.set(0,ry,rz);return q};
peche.add(feuille(1.05,.23,.42,.25),feuille(.86,.20,2.35,-.2));const tg=new T.Mesh(new T.CylinderGeometry(.035,.05,.34,14),mF);tg.position.set(0,.70,0);tg.rotation.z=-.1;peche.add(tg);S.add(peche)}
const K=new T.DirectionalLight(0xfff0d8,1.3);K.position.set(-3,6,8);S.add(K);peche.visible=false;uP.h.value=1.6;
export {T,$,V,PI,cl,sg,mix,bez,out,inn,res,mv,ss,E,X,M,Z,rnd,LOGO,r,S,cam,tex,toile,uP,peche};
