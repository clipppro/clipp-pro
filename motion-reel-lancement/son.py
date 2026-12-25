"""Bruitages synthétisés (libres de droits), sans musique ni voix. python3 son.py <variante 1-2> <sortie.wav>"""
import numpy as np,sys
from scipy.signal import butter,sosfilt,fftconvolve,resample_poly
from scipy.ndimage import minimum_filter1d,uniform_filter1d
from scipy.io import wavfile
SR=48000; VA=int(sys.argv[1]); DUR=[0,12.8,12.2][VA]; N=int(SR*DUR); rng=np.random.default_rng(5+VA)
def T(d): return np.arange(int(d*SR))/SR
def F(x,a,b,k='band'): return sosfilt(butter(2,[a,b] if k=='band' else a,k,fs=SR,output='sos'),x)
fx=np.zeros((N,2)); fw=np.zeros((N,2))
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
def s(x,at,g,p0=0.,p1=None,rv=.35):
    p=np.linspace(p0,p0 if p1 is None else p1,len(x)); th=(p+1)*np.pi/4; q=np.c_[x*np.cos(th),x*np.sin(th)]*g*1.2; i=int(at*SR); j=max(0,-i); i=max(0,i); n=min(len(q)-j,N-i)
    if n>0: fx[i:i+n]+=q[j:j+n]; fw[i:i+n]+=q[j:j+n]*rv
def vol(at,d,g,p0,p1,f0=260,f1=3000): s(souffle(d,f0,f1,1.1,.62),at-d*.62,g,p0,p1); s(souffle(d*.7,f1*1.6,900,.7,.35),at-d*.25,g*.35,p1,p0)
def coup(at,g,d=.7): s(boum(d),at,g,rv=.15); s(tic(900),at,g*.4)
def eau(at,n,g):
    for i in range(n): s(goutte(480+700*rng.random()),at+.035*i+.02*rng.random(),g*(1-.6*i/n),rng.random()*1.4-.7,rv=.5)
def coeur(at,g):
    for d,a,f in ((0,1,58),(.17,.7,47)):
        t=T(.32); x=np.sin(2*np.pi*np.cumsum(f+46*np.exp(-t*42))/SR)*np.exp(-t*13)*np.minimum(1,t/.004); x=np.tanh(x*2.2)+.25*F(rng.standard_normal(len(t)),90,420)*np.exp(-t*30); s(x,at+d,g*a,rv=.25)
def accord(at,g,fs=(622,932,1244,1397,1865)):
    for i,q in enumerate(fs): s(cloche(q,1.8),at+i*.04,g,-.6+.3*i,rv=.9)
def feu(at,d,g,mont=False):   # souffle grave et crépitements
    t=T(d); e=(t/d)**2 if mont else np.minimum(1,t/.05)*np.minimum(1,(d-t)/.6); lf=1+.35*np.sin(2*np.pi*3.1*t)+.25*np.sin(2*np.pi*7.3*t+1); x=F(rng.standard_normal(len(t)),110,900)*lf*e; s(x/(abs(x).max()+1e-9),at,g,-.2,.2,rv=.2)
    for q in range(int(d*16)):
        u=rng.random()*d; k=(u/d)**2 if mont else 1; w=T(.012); s(F(rng.standard_normal(len(w)),1800,8500)*np.exp(-w*500),at+u,g*1.1*k*rng.random(),rng.random()*1.6-.8,rv=.3)
def tissu(at,d,g,f0,f1,pk=.5):  # froissement de satin
    n=int(d*SR); x=souffle(d,f0,f1,.9,pk); m=np.interp(np.arange(n),np.arange(0,n+900,900),.45+.55*rng.random(len(np.arange(0,n+900,900)))); s(x*m,at,g,-.4,.4,rv=.25)
def pop(at,g,f=520,p=0): s(goutte(f),at,g,p,rv=.25); s(tic(1700),at,g*.35,p,rv=.15)
def fil(at,d,g,p0,p1,f0=500,f1=3400,pk=.55): s(souffle(d,f0,f1,.9,pk),at,g,p0,p1,rv=.25)
def touche(at,g,p=0): s(tic(1500+300*rng.random()),at,g,p,rv=.12)
def pose_(at,g): s(boum(.45),at,g,rv=.2)
if VA==1:
    s(souffle(1.0,110,700,.8,.7),0,.34); s(souffle(1.3,900,2600,.7,.5),.25,.08,-.5,.5,rv=.8); pose_(.42,.34); s(cloche(932,1.5),.45,.05,rv=.9)
    for i in range(4): touche(.57+i*.08,.16,-.3+.2*i)
    fil(1.80,.62,.50,0,0,2800,350,.8); fil(2.26,.34,.26,0,0,600,2200,.5); pose_(2.46,.50); pop(2.47,.20,300)
    fil(2.62,.45,.24,-.4,.4); pop(3.0,.22,560); 
    for i,a in enumerate((2.99,3.09,3.19)): touche(a,.18,-.3+.2*i)
    fil(3.02,.55,.20,.4,.2,300,1500); fil(3.62,1.3,.20,-.9,.5,900,2600,.6); fil(4.22,.75,.46,.6,-.6,400,3600)
    for i in range(4): touche(4.66+i*.10,.19,-.3+.2*i)
    pop(4.98,.20,620,.2); fil(5.84,.82,.52,-.3,.3,300,3000,.5); fil(6.2,.8,.14,-.8,.8,1500,4200)
    for i in range(5): touche(6.14+i*.105,.19,-.3+.15*i)
    fil(7.0,.6,.10,-.3,.8,1500,4200); pop(7.76,.24,440); fil(8.08,.38,.24,0,0,600,2600,.7); pop(8.40,.30,520)
    touche(8.72,.18,-.1); touche(8.80,.18,.1); pop(8.90,.32,640,-.2); fil(8.84,.25,.18,-.2,0); pop(9.22,.32,760,.2); fil(9.16,.25,.18,.2,0)
    fil(9.80,.36,.30,0,0,2400,500,.8); coup(T5:=10.15,.70,1.0); fil(10.08,.6,.50,-.2,.2,300,4400,.25); 
    fil(10.58,.45,.24,0,0,500,2600,.6); pop(10.80,.30,600); accord(10.80,.07); fil(11.45,.8,.08,-.6,.6,1500,4200)
if VA==2:
    fil(.0,.75,.48,.9,-.3,400,3800,.35); s(souffle(1.1,110,650,.8,.6),.05,.32); pose_(.42,.34)
    for i in range(4): touche(.24+i*.09,.16,.4-.2*i)
    fil(.76,.42,.16,.5,-.7,900,2600); s(tic(2400),1.20,.26,-.6); pop(1.25,.20,420,-.5); fil(1.24,.46,.34,-.8,.8,500,3600,.7); s(tic(2400),1.66,.26,.6)
    for i,q in enumerate((1397,1865,1661,2093,2489)): s(cloche(q,1.1),1.50+i*.09,.035,-.7+.35*i,rv=.9)
    fil(2.22,.55,.52,0,0,260,3400,.6); pose_(2.62,.46); 
    for i in range(5): fil(2.62+i*.05,.32,.13,(-1)**i*.8,(-1)**i*.3,700,2600)
    for i in range(5): a=3.23+i*.17; fil(a+.04,.36,.20,(.7,-.7,-.7,.7,0)[i],0,700,3000,.8); pop(a+.42,.28,460+70*i,(-.2,.2,0,0,0)[i])
    fil(4.42,.62,.46,-.2,.5,300,3600,.85); coup(5.0,.45,.7)
    for i in range(3):
        a=5.0+1.15*i; fil(a-.08,.55,.42,(.7,-.7,.7)[i],0,400,3400,.35); pop(a+.34,.28,(520,600,680)[i],(.4,-.4,.3)[i])
        for j in range(6): touche(a+.06+j*.05,.12,-.5+.2*j)
    fil(8.15,.60,.52,0,0,260,4000,.6); pose_(8.50,.44); fil(9.44,.50,.26,-.4,.4,600,2600); pose_(9.80,.30); accord(9.80,.07); pop(9.98,.30,600); fil(10.75,.8,.08,-.6,.6,1500,4200)
def rev(w,d,lo,hi,k):
    n=int(d*SR); tt=np.arange(n)/SR; ir=np.c_[F(rng.standard_normal(n),lo,hi),F(rng.standard_normal(n),lo,hi)]*np.exp(-tt*k)[:,None]; ir/=np.sqrt((ir**2).sum(0)); return np.c_[fftconvolve(w[:,0],ir[:,0])[:N],fftconvolve(w[:,1],ir[:,1])[:N]]
def limite(x,c):
    p=np.abs(resample_poly(x,4,1,axis=0)).max(1); p=p[:len(p)//4*4].reshape(-1,4).max(1)[:N]; p=np.pad(p,(0,N-len(p))); g=np.minimum(1,c/np.maximum(p,1e-9)); L=int(.005*SR); g=uniform_filter1d(minimum_filter1d(g,2*L+1),L); return x*g[:,None]
t=np.arange(N)/SR; mix=(fx+rev(fw,1.8,300,8000,3.2)*.6)*np.clip((DUR-t)/.35,0,1)[:,None]*np.minimum(1,t/.004)[:,None]; mix*={1:1.1,2:.88}[VA]/np.percentile(abs(mix),99.7)
mix=limite(np.tanh(mix*.9)*.95,.78); wavfile.write(sys.argv[2],SR,(mix*32767).astype(np.int16))
