"""Bande-son : musique et bruitages synthétisés (libres de droits) + voix off. python3 son.py <sortie.wav>"""
import numpy as np,sys,json,os
from scipy.signal import butter,sosfilt,fftconvolve,resample_poly
from scipy.ndimage import minimum_filter1d,uniform_filter1d
from scipy.io import wavfile
SR=48000; DUR=56.; N=int(SR*DUR); rng=np.random.default_rng(5); H=os.path.dirname(os.path.abspath(__file__))+'/'
def T(d): return np.arange(int(d*SR))/SR
def F(x,a,b,k='band'): return sosfilt(butter(2,[a,b] if k=='band' else a,k,fs=SR,output='sos'),x)
mus=np.zeros((N,2)); wet=np.zeros((N,2)); fx=np.zeros((N,2)); fw=np.zeros((N,2))
def put(b,w,x,at,g,p0=0.,p1=None,rv=.25):
    p=np.linspace(p0,p0 if p1 is None else p1,len(x)); th=(p+1)*np.pi/4; s=np.c_[x*np.cos(th),x*np.sin(th)]*g*1.2; i=int(at*SR); j=max(0,-i); i=max(0,i); n=min(len(s)-j,N-i)
    if n>0: b[i:i+n]+=s[j:j+n]; w[i:i+n]+=s[j:j+n]*rv
hz=lambda m:440*2**((m-69)/12)
# ---- musique : 72 à la minute, mi bémol mineur chaud
B=60/72.; BAR=4*B
def rhodes(m,d,v=1):
    t=T(d); f=hz(m); mod=np.sin(2*np.pi*f*t)*(.9*v*np.exp(-t*3.2)+.12); tin=np.sin(2*np.pi*f*7.01*t)*np.exp(-t*16)*.10*v
    return (np.sin(2*np.pi*f*t+mod)+.35*np.sin(4*np.pi*f*t)*np.exp(-t*4)+tin)*np.exp(-t*1.15)*np.minimum(1,t/.006)*np.minimum(1,(d-t)/.12)
def nappe(ms,d,lo,hi):
    t=T(d); o=np.zeros((len(t),2))
    for m in ms:
        for q,(de,pa) in enumerate(((-7,-.8),(0,0),(6,.8))):
            f=hz(m)*2**(de/1200); ph=(f*t+rng.random())%1; x=2*ph-1; o[:,0]+=x*(1-pa)/2; o[:,1]+=x*(1+pa)/2
    u=.5+.5*np.sin(2*np.pi*t/d-np.pi/2)
    a=np.c_[F(o[:,0],lo,0,'low'),F(o[:,1],lo,0,'low')]; b=np.c_[F(o[:,0],hi,0,'low'),F(o[:,1],hi,0,'low')]
    return (a*(1-u[:,None])+b*u[:,None])*(np.minimum(1,t/.9)*np.minimum(1,(d-t)/.9))[:,None]/len(ms)
def basse(m,d,g=None):
    t=T(d); f=hz(m)*np.ones(len(t)); 
    if g: f*=2**(((g-m)/12)*np.exp(-t*14))
    p=2*np.pi*np.cumsum(f)/SR; x=np.sin(p)+.32*np.sin(2*p)*np.exp(-t*2)+.10*np.sin(3*p)*np.exp(-t*5); return np.tanh(x*1.3)*np.minimum(1,t/.012)*np.minimum(1,(d-t)/.08)*np.exp(-t*.45)
def kick(): t=T(.42); return np.sin(2*np.pi*np.cumsum(44+95*np.exp(-t*38))/SR)*np.exp(-t*9)*np.minimum(1,t/.002)
def snap(): t=T(.25); n=rng.standard_normal(len(t)); return F(n,1100,5200)*(np.exp(-t*42)+.5*np.exp(-np.maximum(0,t-.014)*50)*(t>.014))*.8
def hat(k): t=T(.09); return F(rng.standard_normal(len(t)),7000,0,'high')*np.exp(-t*k)
AC=[([51,58,61,65,68],39),([47,54,58,61,65],35),([44,56,59,63,66],32),([46,56,61,63,65],34)]  # m9, maj9, m9, 11
kt=[]
for b in range(17):
    t0=b*BAR; c,ba=AC[b%4]; end=t0>50
    if t0>=DUR: break
    d=min(BAR+.9,DUR-t0); x=nappe([m+12 for m in c[1:]],d,420,1500); i=int(t0*SR); n=min(len(x),N-i); g=.30 if b else .22; mus[i:i+n]+=x[:n]*g; wet[i:i+n]+=x[:n]*g*.4
    for k,(st,sel,v) in enumerate(((0,(0,1,2,3,4),.8),(1.5,(2,3),.45),(2.75,(1,3,4),.55),(3.5,(4,),.35))):
        if end and k: continue
        for q,s in enumerate(sel): put(mus,wet,rhodes(c[s]+(12 if s==4 and k else 0),2.6 if k==0 else 1.4,v),t0+st*B+q*.016+(0 if k%2==0 else .02),.105*v,(-.5+q*.25),rv=.55)
    if b>=1:
        put(mus,wet,basse(ba,1.7*B,ba-5),t0,.40,rv=.03)
        if not end: put(mus,wet,basse(ba,.7*B),t0+2.5*B,.34,rv=.03); put(mus,wet,basse(ba+(7 if b%2 else 12),.45*B),t0+3.5*B,.24,rv=.03)
    if b>=1 and t0<49:
        for q in (0,2.5): put(mus,wet,kick(),t0+q*B,.52,rv=.02); kt.append(t0+q*B)
    if b>=2 and t0<48:
        for q in (1,3): put(mus,wet,snap(),t0+q*B,.12,.1,rv=.7)
        for q in range(8): put(mus,wet,hat(55 if q%2 else 80),t0+(q*.5+(.07 if q%2 else 0))*B,.035+.02*(q%2),.35,rv=.2)
# pompage doux de la grosse caisse
t=np.arange(N)/SR; env=np.ones(N)
for k in kt: i=int(k*SR); n=min(int(.4*SR),N-i); env[i:i+n]=np.minimum(env[i:i+n],1-.28*np.exp(-np.arange(n)/SR*9))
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
M=json.load(open(H+'voix/mots.json')); W=lambda i,k:M[i]['mots'][k][1]
s=lambda x,at,g,p0=0.,p1=None,rv=.35: put(fx,fw,x,at,g,p0,p1,rv)
s(boum(),.42,.5); s(cloche(622),.5,.10); s(cloche(932),.62,.06,.3); s(souffle(1.2,300,1500),.1,.10)
s(souffle(1.3,500,2400,.8),2.7,.10,-.4,.5)
for i in range(5): s(tic(1500+140*i),2.85+i*.22,.10,-.4+.2*i)
s(goutte(620),4.35,.22)
for a in (5.35,6.35,7.25): s(souffle(.45,700,2600,.9,.4),a,.13,.4,-.6); s(tic(1900),a+.52,.10,-.2)
s(souffle(.9,250,2600,1.1,.6),7.7,.22,0); 
for i in range(3): s(tic(1700+200*i),8.35+i*.08,.12,-.5+.5*i)
s(souffle(.7,800,3400,.8,.5),8.85,.17,-.4,.4); s(cloche(1244),9.35,.07,.1)
for i,k in enumerate((0,2,4)): s(goutte(640+130*i),W(3,k)-.05,.22,(-.4,.4,-.3)[i])
s(souffle(.8,2400,500,1,.4),11.75,.15); s(souffle(1.4,500,1500,.8,.5),13.1,.08,.2)
for i in range(6): s(tic(2300),13.25+i*.17,.05,.2)
for i in range(9): s(jeton(.7+.07*(i%4)),W(4,3)-.42+i*.11,.17,-.6+.15*i)
a=W(4,9)-.42; s(souffle(.6,400,2600,1,.7),a-.1,.2); s(cloche(932),a+.42,.15,-.2,rv=.6); s(cloche(1244),a+.56,.14,.2,rv=.6); s(goutte(500),a+.40,.2)
s(goutte(760),W(5,1),.18,-.3); s(goutte(560),W(5,4),.18,.3); s(tic(1500),20.92,.35); s(boum(.5),20.95,.28)
for i,f in enumerate((932,1175,1397)): s(cloche(f),21.07+i*.075,.10,-.3+.3*i,rv=.6)
s(souffle(1.5,250,2200,1.2,.55),22.0,.26,-.7,.6)
s(goutte(700),24.0,.18,-.4); s(goutte(820),24.3,.14,.5); s(souffle(1.8,500,2200,.8,.6),24.9,.13,-.6,0); s(boum(.7),26.75,.25); s(cloche(830),26.8,.08); s(souffle(1.5,900,3000,.8,.5),27.2,.14,0,.7); s(cloche(1244),28.6,.11,.5,rv=.6); s(cloche(1661),28.7,.06,.5,rv=.6); s(goutte(560),W(8,3),.18,-.3)
s(souffle(1.5,2400,260,1.2,.45),30.3,.26,.3,-.3)
for i in range(3): s(jeton(.72+.1*i),31.6+i*.34,.32,-.4); s(boum(.5),31.6+i*.34,.24); s(cloche((932,1108,1397)[i]),31.65+i*.34,.09,.2,rv=.6)
for i in range(26): s(jeton(1.1+.5*rng.random()),33.5+rng.random()*6,.035,rng.random()*1.6-.8,rv=.6)
s(goutte(700),W(10,9)-.1,.2); 
for i in range(3): s(tic(1900+150*i),36.4+i*.18,.07,-.4)
s(souffle(1.5,250,2200,1.2,.55),40.0,.26,.6,-.6)
for i in range(4): s(tic(1200+170*i),41.15+i*.16,.24,-.5+.33*i); s(jeton(.55),41.16+i*.16,.10,-.5+.33*i)
for i in range(4): s(souffle(.9,500,3200,.9,.6),45.5+i*.28,.13,0,-.7+.46*i); s(goutte(620+110*i),46.6+i*.28,.2,-.7+.46*i)
s(souffle(1.7,200,2600,1.3,.75),48.9,.30,0); s(boum(1.8),50.15,.6); 
for i,f in enumerate((622,932,1244,1397,1865)): s(cloche(f,3.),50.2+i*.09,.075,-.6+.3*i,rv=.9)
for i in range(3): s(tic(2100),51.5+i*.42,.10); s(goutte(600+90*i),51.52+i*.42,.10)
# ---- voix : chaleur, présence, compression douce, un peu de pièce
vx=np.zeros(N)
for m in M:
    sr,y=wavfile.read(H+'voix/'+m['f']); y=resample_poly(y/32768.,2,1); r=np.sqrt(np.mean(y[abs(y)>.03]**2)); y=y/r*.13; i=int(m['t']*SR); n=min(len(y),N-i); vx[i:i+n]+=y[:n]
vx=F(vx,75,0,'high'); vx=vx+.35*F(vx,140,320)+.22*F(vx,3000,6500)
e=np.sqrt(uniform_filter1d(vx**2,int(.02*SR))+1e-9); vx*=np.minimum(1,(.12/np.maximum(e,1e-4))**.45); 
act=uniform_filter1d((uniform_filter1d(abs(vx),int(.05*SR))>.006).astype(float),int(.35*SR)); duck=1-.50*np.clip(act*1.6,0,1)
def rev(w,d,lo,hi,k):
    n=int(d*SR); tt=np.arange(n)/SR; ir=np.c_[F(rng.standard_normal(n),lo,hi),F(rng.standard_normal(n),lo,hi)]*np.exp(-tt*k)[:,None]; ir/=np.sqrt((ir**2).sum(0)); return np.c_[fftconvolve(w[:,0],ir[:,0])[:N],fftconvolve(w[:,1],ir[:,1])[:N]]
mu=(mus*env[:,None]+rev(wet,2.2,200,5000,2.6)*.7); mu*=np.minimum(1,t/1.2)[:,None]*np.clip((DUR-t)/1.8,0,1)[:,None]**1.2
f_=(fx+rev(fw,1.8,300,8000,3.2)*.6)
vv=np.c_[vx,vx]+rev(np.c_[vx,vx]*.10,.7,250,6000,8)
G=dict(mu=.62,fx=.60,vx=1.35); mix=mu*G['mu']*duck[:,None]+f_*G['fx']*(1-.25*(1-duck))[:,None]+vv*G['vx']; mix*=np.clip((DUR-t)/.5,0,1)[:,None]
rms=lambda x:20*np.log10(np.sqrt(np.mean(x**2))+1e-9); a=act>.8
print('sous la voix : voix %.1f dB, musique %.1f dB, bruitages %.1f dB'%(rms((vv*G['vx'])[a]),rms((mu*G['mu']*duck[:,None])[a]),rms((f_*G['fx'])[a])))
def limite(x,c):
    p=np.abs(resample_poly(x,4,1,axis=0)).max(1); p=p[:len(p)//4*4].reshape(-1,4).max(1)[:N]; p=np.pad(p,(0,N-len(p))); g=np.minimum(1,c/np.maximum(p,1e-9)); L=int(.005*SR); g=uniform_filter1d(minimum_filter1d(g,2*L+1),L); return x*g[:,None]
mix=limite(np.tanh(mix*1.42)*.95,.80); wavfile.write(sys.argv[1],SR,(mix*32767).astype(np.int16))
for n,x in (('voix',vv),('musique',mu)): wavfile.write(sys.argv[1].replace('.wav',f'-{n}.wav'),SR,(np.clip(x,-1,1)*32767).astype(np.int16))
