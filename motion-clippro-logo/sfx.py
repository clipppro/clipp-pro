"""Bandes-son synthétisées (libres de droits). python3 sfx.py horloge-boucle|horloge-intro|phantom-boucle|phantom-intro sortie.wav"""
import numpy as np, sys
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
SR=48000; mode,outp=sys.argv[1:3]; DUR={'horloge-boucle':162/30,'horloge-intro':6.,'phantom-boucle':192/30,'phantom-intro':4.}[mode]
rng=np.random.default_rng(23); F=lambda f:f/30.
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

def tock(k=0):   # échappement d'horloge : clic bois + métal
    t=T(.09); f=2350 if k%2 else 1750; return (np.sin(2*np.pi*f*t)*np.exp(-t*95)*.6+np.sin(2*np.pi*f*2.71*t)*np.exp(-t*160)*.3+bp(rng.standard_normal(len(t)),1200,8000)*np.exp(-t*260)*.8)
def drop():      # chute du point : glissando descendant
    t=T(.32); f=1500*np.exp(-t*5.5)+160; return np.sin(2*np.pi*np.cumsum(f)/SR)*np.sin(np.pi*np.minimum(1,t/.32))**.7*.6
def pop(f0=320,f1=900): # rebond de la bille
    t=T(.16); f=f0+(f1-f0)*np.minimum(1,t/.07); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*24)+bp(rng.standard_normal(len(t)),800,5000)*np.exp(-t*170)*.5
def pluck(f): t=T(.35); return (np.sin(2*np.pi*f*t)+.4*np.sin(4*np.pi*f*t))*np.exp(-t*15)*.6
def clap():      # clap de cinéma : deux planches de bois, très sec
    t=T(.45); n=rng.standard_normal(len(t)); w=sum(np.sin(2*np.pi*f*t+p)*np.exp(-t*k)*a for f,k,a,p in((410,38,.9,0),(690,48,.7,1),(1180,60,.55,2),(1930,85,.4,.5)))
    b=bp(n,900,9000)*np.exp(-t*75)*2.2; e=np.zeros(len(t)); i=int(.011*SR); e[i:]=b[:-i]*.55; return np.tanh((w+b+e)*1.3)
def sizzle(d=.5): # néon qui s'embrase
    t=T(d); g=np.sign(np.sin(2*np.pi*100*t))*.5+.5; return bp(rng.standard_normal(len(t))*(.35+.65*g),2500,9500)*np.sin(np.pi*t/d)**1.4
N=int(DUR*SR); mix=np.zeros((N,2)); wet=np.zeros((N,2))
def put(x,at,g,p0=0.,p1=None,rv=.22):
    p=np.linspace(p0,p0 if p1 is None else p1,len(x)); th=(p+1)*np.pi/4; s=np.c_[x*np.cos(th),x*np.sin(th)]*g*1.2
    i=int(round(at*SR)); j=max(0,-i); i=max(i,0); n=min(len(s)-j,N-i)
    if n>0: mix[i:i+n]+=s[j:j+n]; wet[i:i+n]+=s[j:j+n]*rv
def horloge():
    from scipy.interpolate import PchipInterpolator
    A=PchipInterpolator([0,1,3,5,7,10,13,17,25,33,60],[0,30,110,210,315,435,530,600,690,720,720]); tt=np.linspace(0,33,4000); a=A(tt)
    for k in range(1,25): put(tock(k),F(tt[np.searchsorted(a,k*30-.01)]),.17+.012*k,(-1)**k*.18,rv=.3)     # un tic par graduation
    put(sweep(.35,300,1800,1.,.5),F(1),.12); put(drop(),F(36),.30,0,-.05); put(boom(.5,90,45),F(44),.38,0)
    put(sweep(.42,700,3600,1.,.45),F(43.5),.34,0,-.8); put(sweep(.55,900,5200,1.,.5),F(51),.34,-.8,.3); put(sweep(.7,2600,900,1.1,.3),F(62),.26,.2,.9)
    for f,h,p in((53,293.7,-.5),(56,349.2,-.45),(57,440,-.2),(58.5,523.3,-.1),(60,587.3,.1),(61,698.5,.0),(62.5,880,.3),(68,1046.5,.6)): put(pluck(h),F(f+2),.17,p,rv=.5); put(tick(3000),F(f),.12,p)
    for i in range(9): put(tick(1900+90*i,.04),F(63.2+i*.75),.13,.35)      # cliquet de la bobine
    put(sweep(.5,1800,500,.7,.3),F(74),.10,.7,.5); put(sweep(.45,500,3800,.9,.92),F(75.2),.30,.6,0)
    put(pop(),F(88),.55,0,rv=.3); put(sweep(.22,900,2600,.8,.5),F(89.5),.16,0,-.3); put(sweep(.2,1500,4200,.8,.9),F(94.8),.26,-.3,.4)
    put(clap(),F(100.7),.80,0,rv=.5); put(boom(1.2,130,41),F(100.7),.66,0,rv=.1)
    a,b=shimmer(); put(a,F(102),.085,-.6,rv=.8); put(b,F(102),.085,.6,rv=.8)
def phantom(o,last):
    e=lambda f:o+F(f)
    for f,p,q in((1,-.6,-.4),(3.5,-.1,-.3),(6,.2,0),(7.5,-.6,-.3),(9,.5,.2),(11,.3,0),(12.5,.8,.2),(14.5,.8,.4),(18.5,.9,.5)):
        put(sweep(.26,600+90*f,3800,.9,.45),e(f),.17,p,q); put(tick(2300+110*f),e(f+7.5),.15,q)
    put(sizzle(.75),e(2),.15,-.2,.3); put(sweep(.62,180,2400,1.2,.95),e(17),.26,0); put(boom(.55,85,44),e(8.5),.42); put(boom(.5,90,46),e(18),.38)
    put(boom(1.1,125,40),e(35.7),.75,0,rv=.12); put(lock(),e(35.9),.42,0,rv=.35); put(sweep(.5,3200,300,1.3,.08),e(35.7),.26,0)
    a,b=shimmer(1.8 if last else .85); k=np.minimum(1,np.arange(len(a))[::-1]/(SR*.15)); put(a*k,e(37),.07,-.6,rv=.7); put(b*k,e(37),.07,.6,rv=.7)
if mode.startswith('horloge'): horloge()
else:
    n=3 if 'boucle' in mode else 1
    for c in range(n): phantom(c*64/30.,c==n-1 and n==1)
n=int(1.2*SR); tt=np.arange(n)/SR; ir=np.c_[bp(rng.standard_normal(n),250,7500),bp(rng.standard_normal(n),250,7500)]*np.exp(-tt*5.2)[:,None]; ir/=np.sqrt((ir**2).sum(0))
for c in(0,1): mix[:,c]+=fftconvolve(wet[:,c],ir[:,c])[:N]*.8
mix=np.tanh(mix*1.3)
# limiteur à crête suréchantillonnée : évite la saturation après encodage AAC
from scipy.signal import resample_poly
from scipy.ndimage import minimum_filter1d,uniform_filter1d
pk=abs(resample_poly(mix,4,1)).reshape(N,4,2).max((1,2)); th=.50*pk.max() if mode.startswith('horloge') else .8*pk.max()
g=uniform_filter1d(minimum_filter1d(np.minimum(1,th/np.maximum(pk,1e-9)),481),481); mix*=g[:,None]; mix*=(.60 if mode.startswith('horloge') else .80)/abs(mix).max(); fo=int((.12 if 'boucle' in mode else .7)*SR); mix[-fo:]*=np.linspace(1,0,fo)[:,None]**1.5
wavfile.write(outp,SR,(mix*32767).astype(np.int16))
