"""Bruitages synthétisés (libres de droits), sans musique ni voix. python3 son.py <variante 1-4> <sortie.wav>"""
import numpy as np,sys
from scipy.signal import butter,sosfilt,fftconvolve,resample_poly
from scipy.ndimage import minimum_filter1d,uniform_filter1d
from scipy.io import wavfile
SR=48000; VA=int(sys.argv[1]); DUR=[0,6.2,6.0,4.4,4.4,3.4,3.4][VA]; N=int(SR*DUR); rng=np.random.default_rng(5+VA)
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
if VA==1:
    B=[.35,1.25,1.98,2.54,2.94]; BO=3.22
    for i,b in enumerate(B): coeur(b,.62+.09*i)
    for b in (4.2,5.1): coeur(b,.55)
    feu(.5,BO-.5,.24,True); s(souffle(1.5,140,2600,1.,.95),BO-1.45,.34,-.2,.2)
    coup(BO,1.15,1.7); s(souffle(1.1,3800,260,1.1,.06),BO,.55,.2,-.2); feu(BO,3.0,.17); eau(BO+.08,8,.16)
    s(souffle(.3,500,3200,1,.7),BO+.42,.26,-.4,.1); s(boum(.35),BO+.62,.34); s(souffle(.3,500,3200,1,.7),BO+.60,.26,.4,-.1); s(boum(.35),BO+.80,.34)
    accord(BO+.90,.10); s(souffle(.8,900,3600,.8,.5),BO+1.4,.12,-.6,.6)
if VA==2:
    LA=2.62; tissu(.0,1.3,.16,700,2600); tissu(.9,1.1,.26,350,1800,.75)
    for b in (1.72,2.12): coeur(b,.70)
    s(souffle(.55,300,2400,1,.95),LA-.5,.22); t=T(.16); s(F(rng.standard_normal(len(t)),900,6500)*np.exp(-t*24),LA,.30)
    tissu(LA,.75,.62,3600,500,.35); vol(LA+.30,.7,.40,-.5,.5); coup(LA+.42,.85,1.3); accord(LA+.40,.085)
    for i in range(16): s(jeton(.9+.6*rng.random()),LA+.25+rng.random()*1.1,.10*rng.random()+.03,rng.random()*1.8-.9)
    for k,p in ((3.48,-.8),(3.62,.8)): s(souffle(.32,600,3200,1,.6),k-.05,.26,p,0); s(goutte(620),k+.20,.16,p*.4)
    s(souffle(.8,900,3600,.8,.5),4.4,.12,-.6,.6); s(cloche(1244,1.2),5.3,.07); s(cloche(1865,1.2),5.36,.05)
if VA==3:
    vi=lambda u:u*.42/.95 if u<.95 else .42+(u-.95)/1.45                       # temps de la scène -> temps de la vidéo
    x=souffle(.70,1500,600,1.1,.35); s(x,.0,.42,0,0,rv=.12)      # la buée se dépose
    for a,b,n in ((.98,1.78,7),(1.82,2.68,7)):
        for i in range(n):
            u=vi(a+(b-a)*(i+.1)/n); t=T(.10); q=np.sin(2*np.pi*np.cumsum(820+260*rng.random()+500*t)/SR)*np.sin(np.pi*t/.10)**2; s(q*.35+F(rng.standard_normal(len(t)),1500,5200)*np.sin(np.pi*t/.10)*.5,u,.13,-.5+i/n,rv=.2)
    for c in (1.95,2.3,2.75,2.95): s(goutte(560+300*rng.random()),vi(c)+.25,.18,rng.random()*1.2-.6,rv=.6)
    s(souffle(.55,300,2200,1,.95),vi(3.38)-.5,.20)
    for a,p in ((3.38,-.8),(3.70,.8),(3.92,-.6)): t=T(.26); q=np.sin(2*np.pi*np.cumsum(610+260*np.sin(np.pi*t/.26)+30*np.sin(2*np.pi*31*t))/SR)*np.sin(np.pi*t/.26)**1.5; s(q*.18+souffle(.26,900,3400,1,.5)[:len(t)]*.9,vi(a),.34,p,-p,rv=.15)
    coup(vi(4.02),.75,1.3); accord(vi(4.02),.10); eau(vi(4.1),5,.12)
    s(souffle(.8,900,3600,.8,.5),vi(4.8),.12,-.6,.6)
    for c in (4.7,5.0,5.6): s(goutte(560+300*rng.random()),vi(c)+.2,.13,rng.random()*1.2-.6,rv=.6)
if VA==4:
    s(souffle(.42,2600,500,1,.9),.08,.26); coup(.50,.70,.6); s(goutte(420),.52,.30); coup(1.0,.30,.4); s(goutte(520),1.0,.18)
    for i in range(16): s(jeton(.8+.6*rng.random()),.52+rng.random()*.9,.14*rng.random()+.04,rng.random()*1.8-.9)
    s(souffle(.8,900,330,.7,.3),.62,.16); s(souffle(.4,350,2400,1,.6),1.12,.26); s(boum(.4),1.30,.34)
    for k,p in ((1.55,-.3),(1.72,.3)): s(goutte(640+200*(p>0)),k+.03,.30,p); s(tic(1800),k+.03,.16,p)
    vol(1.95,.5,.30,-.5,.6); coup(2.05,.70,1.1); accord(2.05,.085)
    s(souffle(.8,900,3600,.8,.5),2.6,.10,-.6,.6)
    s(souffle(.55,500,3600,1,.85),3.69,.34,0,.3); s(goutte(980),4.19,.24)
if VA==5:   # un seul geste : la soie glisse, se tend, file, et le message se pose
    tissu(0,.62,.20,500,1500,.7); s(souffle(.75,320,4200,.9,.72),.50,.62,-.5,.8,rv=.2); tissu(.62,.60,.42,1200,5200,.55)
    s(boum(.7),1.02,.42,rv=.2); s(souffle(1.1,2600,700,.7,.12),1.05,.13,.4,-.2,rv=.8); s(cloche(932,1.6),1.10,.045,rv=.9); s(cloche(1397,1.6),1.14,.035,.2,rv=.9)
    s(souffle(1.0,1400,4200,.7,.5),1.9,.06,-.6,.6,rv=.7)
if VA==6:   # la soie glisse, les lettres poussent, la lumière passe
    tissu(0,.60,.30,900,2600,.4); s(boum(.6),.26,.40,rv=.2); s(souffle(.45,700,260,1,.3),.22,.30); 
    s(souffle(.85,500,4600,.8,.62),.70,.46,-.8,.8,rv=.4); s(cloche(932,1.7),1.16,.055,-.2,rv=.9); s(cloche(1397,1.7),1.24,.045,.2,rv=.9); s(boum(.5),1.16,.26,rv=.3)
    s(souffle(1.0,1400,4200,.7,.5),2.1,.06,-.6,.6,rv=.7)
def rev(w,d,lo,hi,k):
    n=int(d*SR); tt=np.arange(n)/SR; ir=np.c_[F(rng.standard_normal(n),lo,hi),F(rng.standard_normal(n),lo,hi)]*np.exp(-tt*k)[:,None]; ir/=np.sqrt((ir**2).sum(0)); return np.c_[fftconvolve(w[:,0],ir[:,0])[:N],fftconvolve(w[:,1],ir[:,1])[:N]]
def limite(x,c):
    p=np.abs(resample_poly(x,4,1,axis=0)).max(1); p=p[:len(p)//4*4].reshape(-1,4).max(1)[:N]; p=np.pad(p,(0,N-len(p))); g=np.minimum(1,c/np.maximum(p,1e-9)); L=int(.005*SR); g=uniform_filter1d(minimum_filter1d(g,2*L+1),L); return x*g[:,None]
t=np.arange(N)/SR; mix=(fx+rev(fw,1.8,300,8000,3.2)*.6)*np.clip((DUR-t)/.35,0,1)[:,None]*np.minimum(1,t/.004)[:,None]; mix*={3:1.35,5:.85,6:.93}.get(VA,1)/np.percentile(abs(mix),99.7)
mix=limite(np.tanh(mix*.9)*.95,.78); wavfile.write(sys.argv[2],SR,(mix*32767).astype(np.int16))
