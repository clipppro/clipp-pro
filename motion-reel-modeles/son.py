"""Bande-son : voix off et bruitages synthétisés (libres de droits), sans musique. python3 son.py <sortie.wav>"""
import numpy as np,sys,json,os
from scipy.signal import butter,sosfilt,fftconvolve,resample_poly
from scipy.ndimage import minimum_filter1d,uniform_filter1d
from scipy.io import wavfile
SR=48000; H=os.path.dirname(os.path.abspath(__file__))+'/'; MO=json.load(open(H+'voix/montage.json')); DUR=MO['dur']; N=int(SR*DUR); rng=np.random.default_rng(5)
inv=lambda t:float(np.interp(t,MO['w'],np.arange(len(MO['w']))*MO['pas']))   # temps du film 3D -> temps de la vidéo
def T(d): return np.arange(int(d*SR))/SR
def F(x,a,b,k='band'): return sosfilt(butter(2,[a,b] if k=='band' else a,k,fs=SR,output='sos'),x)
fx=np.zeros((N,2)); fw=np.zeros((N,2))
def put(b,w,x,at,g,p0=0.,p1=None,rv=.25):
    p=np.linspace(p0,p0 if p1 is None else p1,len(x)); th=(p+1)*np.pi/4; s=np.c_[x*np.cos(th),x*np.sin(th)]*g*1.2; i=int(at*SR); j=max(0,-i); i=max(0,i); n=min(len(s)-j,N-i)
    if n>0: b[i:i+n]+=s[j:j+n]; w[i:i+n]+=s[j:j+n]*rv
# ---- bruitages d'interface
def souffle(d,f0,f1,q=1.,pk=.6):
    n=int(d*SR); L=1024; w=np.hanning(2*L); x=rng.standard_normal(n+2*L); o=np.zeros(n+2*L); fr=np.fft.rfftfreq(2*L,1/SR)+1
    for i in range(0,n,L):
        c=f0*(f1/f0)**(i/n); s=x[i:i+2*L]
        if len(s)<2*L: break
        o[i:i+2*L]+=np.fft.irfft(np.fft.rfft(s*w)*np.exp(-(np.log2(fr/c)/q)**2))
    u=np.linspace(0,1,n); e=np.where(u<pk,(u/pk)**2,((1-u)/(1-pk))**1.7); o=o[L:L+n]*e; return o/(abs(o).max()+1e-9)
def cloche(f,d=1.4): t=T(d); return sum(a*np.sin(2*np.pi*f*m*t)*np.exp(-t*k) for m,a,k in((1,1,3),(2.0,.4,5),(3.01,.15,8),(4.2,.07,13)))*np.minimum(1,t/.003)
def goutte(f=700): t=T(.13); return np.sin(2*np.pi*np.cumsum(f*(1+1.5*np.minimum(1,t/.05)))/SR)*np.exp(-t*30)*np.minimum(1,t/.003)
def tic(f=2600): t=T(.05); return (np.sin(2*np.pi*f*t)*.6+F(rng.standard_normal(len(t)),2500,9000)*.5)*np.exp(-t*110)
def jeton(k=1.): t=T(.16); return sum(a*np.sin(2*np.pi*f*k*t)*np.exp(-t*q) for f,a,q in((1650,1,38),(2480,.8,48),(3720,.5,66),(5350,.28,95),(430,.5,48)))*.5+F(rng.standard_normal(len(t)),2800,9000)*np.exp(-t*260)*.6
def boum(d=1.3): t=T(d); return np.sin(2*np.pi*np.cumsum(38+70*np.exp(-t*15))/SR)*np.exp(-t*3.4)*np.minimum(1,t/.005)
M=json.load(open(H+'voix/mots.json')); V=lambda i,k:M[i]['mots'][k][1]; W=lambda i,k:json.load(open(H+'voix/mots-film.json'))[i]['mots'][k][1]
s=lambda x,at,g,p0=0.,p1=None,rv=.35: put(fx,fw,x,at,g,p0,p1,rv)          # temps de la vidéo
f=lambda x,at,g,p0=0.,p1=None,rv=.35: s(x,inv(at),g,p0,p1,rv)               # temps du film
def vol(at,d,g,p0,p1,f0=260,f1=3000): s(souffle(d,f0,f1,1.1,.62),inv(at)-d*.62,g,p0,p1); s(souffle(d*.7,f1*1.6,900,.7,.35),inv(at)-d*.25,g*.35,p1,p0)   # passage de caméra, pic sur l'instant
def coup(at,g,d=.7): s(boum(d),inv(at),g,rv=.15); s(tic(900),inv(at),g*.5)
def eau(at,n,g):
    for i in range(n): s(goutte(480+700*rng.random()),inv(at)+.035*i+.02*rng.random(),g*(1-.6*i/n),rng.random()*1.4-.7,rv=.5)
# 1. la pêche jaillit, l'or coule, elle passe devant la caméra
s(souffle(.5,200,1900,1.1,.85),.0,.24); coup(.66,.62,1.0); eau(.72,11,.24); s(souffle(1.0,900,320,.7,.3),inv(1.1),.12,-.3,.3); s(cloche(1244,.8),inv(1.5),.06,.2)
vol(2.62,.75,.42,-.2,.9); 
for i in range(5): f(tic(1500+140*i),2.95+i*.20,.13,-.4+.2*i)
f(goutte(620),4.35,.24)
# 2. la vitrine
for a in (5.35,6.35,7.25): f(souffle(.24,800,3000,.9,.4),a+.1,.20,.5,-.5); f(tic(1900),a+.5,.15,-.2)
vol(8.2,.6,.34,-.3,.3)
for i in range(3): f(tic(1700+200*i),8.35+i*.08,.16,-.5+.5*i)
f(souffle(.35,900,3800,.8,.5),8.95,.25,-.5,.5); f(cloche(1244,.7),9.4,.06)
for i,k in enumerate((0,2,4)): s(goutte(640+130*i),V(3,k)-.03,.30,(-.5,.5,-.4)[i]); s(tic(2200),V(3,k)-.02,.10,(-.5,.5,-.4)[i])
vol(12.1,.55,.26,.4,-.3); 
for i in range(6): f(tic(2300),13.2+i*.17,.07,.2)
# 3. les jetons, la demande
for i in range(10): s(jeton(.7+.07*(i%4)),V(4,3)-.22+i*.065,.22,-.7+.15*i)
a=inv(W(4,9)-.42); s(souffle(.45,400,2800,1,.7),a-.12,.28); s(boum(.45),a+.22,.36,rv=.1); s(cloche(932,.9),a+.24,.15,-.2); s(cloche(1244,.9),a+.33,.15,.2)
f(goutte(760),W(5,1),.20,-.4); f(goutte(560),W(5,4),.20,.4); f(tic(1500),20.92,.42); coup(20.95,.42,.5)
for i,q in enumerate((932,1175,1397)): s(cloche(q,.9),inv(21.0)+.03+i*.06,.10,-.3+.3*i)
vol(22.7,.7,.42,-.8,.7)
# 4. l'envoi privé
f(goutte(700),24.0,.22,-.4); f(goutte(820),24.3,.18,.5); f(souffle(.9,500,2600,.8,.7),24.9,.20,-.6,0); coup(26.8,.34,.5); eau(26.8,5,.16); f(souffle(.7,900,3400,.8,.5),27.2,.20,0,.7); f(cloche(1244,.8),28.6,.12,.5); f(cloche(1661,.8),28.75,.08,.5); f(goutte(560),W(8,3),.20,-.3)
# 5. trente pour cent
vol(30.9,.75,.46,.7,-.2); coup(31.5,.75,1.1); f(jeton(.5),31.5,.35); 
for i,q in enumerate((622,932,1244)): s(cloche(q,1.4),inv(31.5)+i*.03,.08,-.4+.4*i,rv=.6)
f(souffle(.45,2600,700,.9,.4),33.0,.20)
for i in range(3): f(souffle(.22,700,3000,1,.6),32.75+i*.24,.22,(.8,-.8,.8)[i],0); f(jeton(.72+.1*i),33.05+i*.24,.38); f(boum(.35),33.05+i*.24,.32,rv=.1)
for i in range(18): f(jeton(1.1+.5*rng.random()),33.8+rng.random()*5.6,.035,rng.random()*1.6-.8,rv=.6)
for i in range(3): f(jeton(1.0+.1*i),36.5+i*.18,.10,-.4)
f(goutte(700),W(10,9)-.1,.28); f(cloche(1397,.8),W(10,9),.08)
vol(40.6,.75,.44,.8,-.7)
# 6. le montage
for i in range(4): f(tic(1200+170*i),41.15+i*.16,.30,-.5+.33*i); f(jeton(.55),41.16+i*.16,.15,-.5+.33*i)
f(souffle(.5,300,2200,1,.6),44.5,.18); 
for i in range(4): f(tic(1000+120*i),44.8+i*.12,.16,-.6+.4*i); f(souffle(.38,600,3600,.9,.6),45.55+i*.28,.21,0,-.7+.46*i); f(goutte(620+110*i),46.6+i*.28,.27,-.7+.46*i); f(tic(2000+150*i),46.6+i*.28,.12,-.7+.46*i)
# 7. la pêche d'or plonge dans le logo
vol(49.2,.8,.50,-.8,.3); f(souffle(.55,300,3600,1.,.9),49.7,.30,-.3,.5); coup(50.9,.95,1.7); eau(50.95,7,.16); f(souffle(.7,4200,700,.8,.12),50.92,.26,.5,-.6)
for i,q in enumerate((622,932,1244,1397,1865)): s(cloche(q,2.4),inv(50.9)+i*.045,.085,.6-.3*i,rv=.9)
for i in range(3): f(tic(2100),51.5+i*.42,.13); f(goutte(600+90*i),51.52+i*.42,.15)
# ---- voix : chaleur, présence, compression douce, un peu de pièce
vx=np.zeros(N)
for m in M:
    sr,y=wavfile.read(H+'voix/'+m['f']); y=resample_poly(y/32768.,2,1); r=np.sqrt(np.mean(y[abs(y)>.03]**2)); y=y/r*.13; i=int(m['t']*SR); n=min(len(y),N-i); vx[i:i+n]+=y[:n]
vx=F(vx,75,0,'high'); vx=vx+.35*F(vx,140,320)+.22*F(vx,3000,6500)
e=np.sqrt(uniform_filter1d(vx**2,int(.02*SR))+1e-9); vx*=np.minimum(1,(.12/np.maximum(e,1e-4))**.45); 
act=uniform_filter1d((uniform_filter1d(abs(vx),int(.05*SR))>.006).astype(float),int(.35*SR)); duck=1-.50*np.clip(act*1.6,0,1)
def rev(w,d,lo,hi,k):
    n=int(d*SR); tt=np.arange(n)/SR; ir=np.c_[F(rng.standard_normal(n),lo,hi),F(rng.standard_normal(n),lo,hi)]*np.exp(-tt*k)[:,None]; ir/=np.sqrt((ir**2).sum(0)); return np.c_[fftconvolve(w[:,0],ir[:,0])[:N],fftconvolve(w[:,1],ir[:,1])[:N]]
t=np.arange(N)/SR
f_=(fx+rev(fw,1.8,300,8000,3.2)*.6)
vv=np.c_[vx,vx]+rev(np.c_[vx,vx]*.10,.7,250,6000,8)
G=dict(fx=.95,vx=1.45); mix=f_*G['fx']*duck[:,None]**.62+vv*G['vx']; mix*=np.clip((DUR-t)/.5,0,1)[:,None]
rms=lambda x:20*np.log10(np.sqrt(np.mean(x**2))+1e-9); a=act>.8
print('sous la voix : voix %.1f dB, bruitages %.1f dB'%(rms((vv*G['vx'])[a]),rms((f_*G['fx']*duck[:,None]**.62)[a])))
def limite(x,c):
    p=np.abs(resample_poly(x,4,1,axis=0)).max(1); p=p[:len(p)//4*4].reshape(-1,4).max(1)[:N]; p=np.pad(p,(0,N-len(p))); g=np.minimum(1,c/np.maximum(p,1e-9)); L=int(.005*SR); g=uniform_filter1d(minimum_filter1d(g,2*L+1),L); return x*g[:,None]
mix=limite(np.tanh(mix*1.2)*.95,.80); wavfile.write(sys.argv[1],SR,(mix*32767).astype(np.int16))
for n,x in (('voix',vv),('bruitages',f_)): wavfile.write(sys.argv[1].replace('.wav',f'-{n}.wav'),SR,(np.clip(x,-1,1)*32767).astype(np.int16))
