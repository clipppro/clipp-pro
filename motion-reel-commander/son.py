"""Bruitages synthétisés (libres de droits), sans musique ni voix. python3 son.py <1> <sortie.wav>"""
import numpy as np,sys
from scipy.signal import butter,sosfilt,fftconvolve,resample_poly
from scipy.ndimage import minimum_filter1d,uniform_filter1d
from scipy.io import wavfile
SR=48000; DD=2.15; VA=int(sys.argv[1]); DUR=[0,23.6+2.15][VA]; N=int(SR*DUR); rng=np.random.default_rng(5+VA)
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
# accroche
fil(.0,.75,.46,.9,-.3,400,3800,.35); pose_(.30,.30); fil(.38,.42,.30,-.8,.8,500,3600,.7); s(tic(2400),.76,.24,.6); s(cloche(1397,1.2),.78,.04,.3,rv=.9); fil(.60,.62,.28,.9,-.3,400,3400,.35)
fil(2.0,.62,.46,0,0,260,3200,.55); pose_(2.70,.34)
def appui(at,p=0,f=520): pop(at,.34,f,p); s(tic(2300),at-.004,.22,p); s(boum(.4),at,.24); s(souffle(.62,300,2600,1.1,.3),at,.26,p,-p,rv=.3)   # le toucher et l'onde de couleur
def lettres(at,n=7,g=.10):
    for i in range(n): touche(at+i*.03,g,-.5+i/n)
lettres(2.40); tissu(3.05,.85,.26,500,1900,.6)
for i in range(5): s(tic(1100+90*i),3.3+i*.11,.14,-.4+.2*i)
appui(3.95,.3); lettres(4.25)
for a in (4.85,5.32): fil(a,.34,.24,.6,-.6,700,2600,.5); s(tic(1300),a+.30,.16)
appui(6.15,0,560); lettres(6.40); fil(6.45,.75,.18,0,0,900,1900,.5)
for a,f in ((7.58,520),(8.03,600),(8.48,700)): pop(a,.34,f,-.3); s(tic(2300),a,.2,-.3); s(boum(.3),a,.16)
fil(8.75,.55,.18,0,0,400,2200); appui(9.35,0,560); 
for i in range(26): s(jeton(.62+.5*rng.random()),9.62+.95*(i/26)**.8,.15*(1-.5*i/26),rng.random()*1.6-.8,rv=.3)
fil(9.58,.6,.30,0,0,300,3600,.3); s(cloche(1108,1.5),9.75,.05,-.3,rv=.9); s(cloche(1661,1.4),9.83,.04,.3,rv=.9)
appui(11.85,0,480)
for i in range(16): s(jeton(.8+.4*i/16),11.80+.42*(i/16),.12,.6-.07*i,rv=.25)
lettres(12.07); appui(13.65,0,620); accord(13.68,.075); fil(13.60,.5,.24,-.5,.5,700,3800,.4)
lettres(13.85); fil(14.72,.75,.34,-.2,.2,280,2400,.6); fil(15.08,.42,.24,-.7,.7,600,3400,.7); s(tic(2400),15.5,.22,.5)
pop(16.15,.36,700,.3); s(tic(2300),16.15,.24,.3); s(cloche(1865,1.0),16.17,.06,.3,rv=.8)
appui(17.0,0,560); fil(17.02,.75,.34,.5,-.5,300,3200,.5); pop(17.58,.28,480)
for i in range(16): touche(17.61+i*.041,.17,-.35+.055*i)
# le moment diable : chute, choc, flammes, gouttes, cornes, queue
fil(18.28,.34,.40,.4,0,3200,420,.9); s(boum(1.2),18.60,.85); s(tic(700),18.60,.4); s(souffle(.55,2600,260,1.0,.05),18.60,.44,rv=.4); eau(18.62,16,.24)
s(souffle(2.3,130,820,.9,.35),18.55,.34,-.3,.3,rv=.3); feu(18.6,2.2,.13)
for i,a in enumerate((18.87,18.96)): pop(a,.26,420+90*i,-.5+i); 
fil(19.05,.45,.22,.2,.8,500,2600,.5); fil(19.14,.42,.26,-.7,.7,600,3400,.7); s(cloche(622,1.6),19.5,.05,rv=.9); s(cloche(740,1.6),19.5,.04,rv=.9)
for i in range(12): s(goutte(560+520*rng.random()),19.45+i*.135,.17,rng.random()-.5,rv=.6)
fil(20.55,.50,.44,0,0,300,4600,.7)
fil(18.85+DD,.75,.30,-.5,.5,300,2400,.5); lettres(19.15+DD); s(cloche(932,1.6),19.35+DD,.04,rv=.9)
s(souffle(.75,400,3000,.9,.92),19.62+DD,.26,0,0,rv=.4); appui(20.35+DD,0,760); accord(20.36+DD,.10); s(boum(1.0),20.35+DD,.5)
fil(20.80+DD,.6,.40,0,0,260,4000,.55); pose_(21.20+DD,.40)
for i in range(3): pop(21.49+DD+i*.13,.22,480+110*i,-.3+.3*i)
fil(21.86+DD,.42,.24,-.4,.4,600,2600,.6); pop(22.15+DD,.28,640); accord(21.9+DD,.06); fil(22.5+DD,.75,.07,-.6,.6,1500,4200)
def rev(w,d,lo,hi,k):
    n=int(d*SR); tt=np.arange(n)/SR; ir=np.c_[F(rng.standard_normal(n),lo,hi),F(rng.standard_normal(n),lo,hi)]*np.exp(-tt*k)[:,None]; ir/=np.sqrt((ir**2).sum(0)); return np.c_[fftconvolve(w[:,0],ir[:,0])[:N],fftconvolve(w[:,1],ir[:,1])[:N]]
def limite(x,c):
    p=np.abs(resample_poly(x,4,1,axis=0)).max(1); p=p[:len(p)//4*4].reshape(-1,4).max(1)[:N]; p=np.pad(p,(0,N-len(p))); g=np.minimum(1,c/np.maximum(p,1e-9)); L=int(.005*SR); g=uniform_filter1d(minimum_filter1d(g,2*L+1),L); return x*g[:,None]
t=np.arange(N)/SR; mix=(fx+rev(fw,1.8,300,8000,3.2)*.6)*np.clip((DUR-t)/.35,0,1)[:,None]*np.minimum(1,t/.004)[:,None]; mix*={1:1.1,2:.88}[VA]/np.percentile(abs(mix),99.7)
mix=limite(np.tanh(mix*.9)*.95,.78); wavfile.write(sys.argv[2],SR,(mix*32767).astype(np.int16))
