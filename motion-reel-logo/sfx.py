"""Bande-son 100 % synthétisée (libre de droits), calée sur les images. python3 sfx.py boucle|fin sortie.wav"""
import numpy as np, sys
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
SR=48000; mode,outp=sys.argv[1:3]; DUR=264/60 if mode=='boucle' else 5.0
rng=np.random.default_rng(11); F=lambda f:f/30.          # image réf -> s
def T(d): return np.arange(int(d*SR))/SR
def bp(x,lo,hi): return sosfilt(butter(2,[lo,hi],'band',fs=SR,output='sos'),x)
def lpf(x,f): return sosfilt(butter(4,f,'low',fs=SR,output='sos'),x)
def sweep(d,f0,f1,q=1.,peak=.7):  # souffle filtré à fréquence glissante
    n=int(d*SR); x=rng.standard_normal(n); o=np.zeros(n); B=1024; w=np.hanning(2*B); u=np.linspace(0,1,n)
    x=np.pad(x,(B,B)); oo=np.zeros(n+2*B)
    fr=np.fft.rfftfreq(2*B,1/SR)+1
    for i in range(0,n,B):
        c=f0*(f1/f0)**(i/n); s=x[i:i+2*B]
        if len(s)<2*B: break
        oo[i:i+2*B]+=np.fft.irfft(np.fft.rfft(s*w)*np.exp(-(np.log2(fr/c)/q)**2))
    env=np.where(u<peak,(u/peak)**2.2,((1-u)/(1-peak))**1.6); o=oo[B:B+n]*env; return o/(abs(o).max()+1e-9)
def boom(d=1.5,f0=115,f1=38):
    t=T(d); f=f1+(f0-f1)*np.exp(-t*16); x=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*3.0)*np.minimum(1,t/.004)
    k=bp(rng.standard_normal(len(t)),300,3500)*np.exp(-t*45); return np.tanh(x*1.7)*.85+k*.35
def tick(f=3200,d=.06): t=T(d); return (np.sin(2*np.pi*f*t)*.5+bp(rng.standard_normal(len(t)),2500,11000)*.8)*np.exp(-t*85)
def glitch(d=.075,f=900):
    t=T(d); h=np.repeat(rng.random(len(t)//170+1),170)[:len(t)]; return np.sign(np.sin(2*np.pi*np.cumsum(f*(.5+2.5*h))/SR))*(h>.25)*.4*np.exp(-t*14)+tick(4200,d)*.5
def lock(): # verrouillage : clac métal + corps grave
    t=T(.5); m=sum(np.sin(2*np.pi*f*t)*np.exp(-t*k)*a for f,k,a in((1870,30,.35),(2790,38,.25),(4310,50,.18),(620,26,.4)))
    return m+np.sin(2*np.pi*(62+70*np.exp(-t*40))*t)*np.exp(-t*11)*.9+bp(rng.standard_normal(len(t)),1500,9000)*np.exp(-t*120)*.8
def shimmer(d=2.2):
    t=T(d); L=np.zeros(len(t));R=L.copy()
    for i,f in enumerate((587.3,880,1174.7,1760,2637,3520)):
        e=np.minimum(1,t/(.03+.04*i))*np.exp(-t*(1.4+.35*i)); a=.5/(1+i*.55)
        L+=a*e*np.sin(2*np.pi*f*1.0015*t+i); R+=a*e*np.sin(2*np.pi*f*.9985*t+2*i)
    return L,R
N=int(DUR*SR); mix=np.zeros((N,2)); wet=np.zeros((N,2))
def put(x,at,g,p0=0.,p1=None,rv=.25,dst=None):
    p=np.linspace(p0,p0 if p1 is None else p1,len(x)); th=(p+1)*np.pi/4; s=np.c_[x*np.cos(th),x*np.sin(th)]*g*1.2
    i=int(round(at*SR)); j=0
    if i<0: j=-i;i=0
    n=min(len(s)-j,N-i)
    if n>0: mix[i:i+n]+=s[j:j+n]; wet[i:i+n]+=s[j:j+n]*rv
def intro():
    put(sweep(.56,250,5200,1.1,.93),F(16.5)-.53,.42,-.7,.2,.3)      # montée -> impact f16
    for f,p in((5,-.6),(7,-.5),(9,-.2),(12,-.6),(14,0)): put(tick(2400+f*160),F(f),.16,p)
    put(sweep(.22,900,4200,.8,.45),F(8),.20,.2,-.7)                  # trait violet
    put(sweep(.26,700,6500,.8,.4),F(11.6),.30,-.6,.9)                # arc orange
    put(boom(),F(16.3),.80,0,rv=.12)
    put(sweep(.55,3800,420,1.2,.18),F(16.3),.42,.7,-.6,.4)           # anneaux
    for f,p,g in((21,-.7,.24),(22.3,-.4,.20),(24,.3,.17),(26,.4,.24),(28,0,.2),(29,.5,.22),(30.7,.3,.17),(33,-.3,.12)): put(glitch(f=500+f*30),F(f),g,p)
    put(sweep(.42,500,3600,1.,.75),F(29),.26,-.5,.6)                 # convergence vers la pêche
    for f,p in((36,-.5),(37.7,-.2),(39.2,.1),(40.6,.4)): put(tick(1500+f*30),F(f),.2,p)
    put(lock(),F(42.4),.55,.05,rv=.3)
    a,b=shimmer(); put(a,F(42.6),.13,-.6,rv=.7); put(b,F(42.6),.13,.6,rv=.7)
intro()
if mode=='boucle':
    # rembobinage : miroir des événements, sons inversés, aspiration finale
    e=lambda f:(264/60)-F(f)
    put(lock()[::-1]*.8,e(43)-.5,.30,0); put(tick(1800),e(43),.25)
    put(sweep(.75,420,3800,1.1,.85),e(39),.34,.5,-.4,.35)
    for f,p,g in((33,-.3,.11),(30,.5,.2),(28,0,.18),(26,.4,.22),(24,.3,.17),(21.5,-.6,.22)): put(glitch(f=1500-f*25),e(f),g,p)
    rb=boom(1.)[::-1][-int(.62*SR):]; rb=rb*np.linspace(0,1,len(rb))**1.3
    put(rb,e(18)-.62,.42,0,rv=.1)
    put(boom(.6,80,36),e(18),.30,0,rv=.1)
    put(sweep(.58,5200,240,1.1,.12),e(18),.40,.6,-.7,.3)
    for f in(12,9,7,5): put(tick(2400+f*160),e(f),.14,-.5)
else:
    t=T(2.0); put(np.sin(2*np.pi*55*t)*np.sin(np.pi*t/2.)**2,2.2,.10,0)
n=int(1.4*SR); tt=np.arange(n)/SR; ir=np.c_[bp(rng.standard_normal(n),250,7000),bp(rng.standard_normal(n),250,7000)]*np.exp(-tt*4.6)[:,None]; ir/=np.sqrt((ir**2).sum(0))
for c in(0,1): mix[:,c]+=fftconvolve(wet[:,c],ir[:,c])[:N]*.8
mix=np.tanh(mix*1.25); mix*=.84/abs(mix).max()
fo=int((.10 if mode=='boucle' else .7)*SR); mix[-fo:]*=np.linspace(1,0,fo)[:,None]**1.5
wavfile.write(outp,SR,(mix*32767).astype(np.int16))
