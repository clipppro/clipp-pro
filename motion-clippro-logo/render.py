"""Clip Pro : deux animations. Temps t en images de référence (30 i/s) ; sortie 1920x1080 60 i/s.
python3 render.py horloge|phantom <dossier> [t1,t2,...]"""
import cv2, numpy as np, sys, os
from multiprocessing import Pool
from scipy.interpolate import PchipInterpolator, CubicSpline
import pieces
from pieces import SC,CX,CY,W,H
cv2.setNumThreads(1); FOC=1700.
PC,SRC,ALLM=pieces.build(); FULL,CLEAN=pieces.plates(SRC,ALLM)
u8=lambda x:np.clip(x*255,0,255).astype(np.uint8)
for p in PC.values():
    p['tex']=np.dstack([u8(p['a']),u8(p['a']*p['tone']),u8(p['rim']),u8(p['hole']) if p['hole'] is not None else np.zeros_like(u8(p['a']))])
    p['A']=u8(p['a']); p['S']=p['A'] if p['hole'] is None or p['w']<650 else u8(np.clip(p['a']+p['hole'],0,1)); p['L']=u8(p['line']); p['E']=u8(p['ext'])
ORDER=['bot','top','swoosh','tail','reel','P','r','C','l','i','dot','p']
def ss(a,b,x): u=np.clip((x-a)/(b-a),0,1); return u*u*(3-2*u)
def out(a,b,x,p=4): u=np.clip((x-a)/(b-a),0,1); return 1-(1-u)**p
RED=np.array([.16,.08,.98]); HOT=np.array([.90,.86,1.]); DEEP=np.array([.03,.01,.62])
def rot(rz,rx=0,ry=0):
    a,b,c=np.radians([rz,rx,ry]); C,S=np.cos,np.sin
    return np.array([[C(c),0,S(c)],[0,1,0],[-S(c),0,C(c)]])@np.array([[1,0,0],[0,C(b),-S(b)],[0,S(b),C(b)]])@np.array([[C(a),-S(a),0],[S(a),C(a),0],[0,0,1]])
K=np.array([[FOC,0,W/2],[0,FOC,H/2],[0,0,1.]])
def homog(n,v,piv,cam):
    """v=(dx,dy,rz,rx,ry,échelle) ; piv = pivot en fraction de la pièce ; cam=(zoom,dx,dy)"""
    p=PC[n]; R=rot(*v[2:5])*v[5]; o=np.array([(piv[0]-.5)*p['w']*SC,(piv[1]-.5)*p['h']*SC,0])
    c=np.array([p['c'][0]+v[0],p['c'][1]+v[1],0])+o-R@o
    M=R*SC*cam[0]; tr=c*cam[0]+[cam[1],cam[2],FOC]
    return K@np.stack([M[:,0],M[:,1],tr],1)@np.array([[1,0,-p['w']/2+.5],[0,1,-p['h']/2+.5],[0,0,1.]])
def roi(n,M,m=3):
    p=PC[n]; q=M@np.array([[0,p['w'],p['w'],0],[0,0,p['h'],p['h']],[1,1,1,1.]]); q=q[:2]/q[2]
    x0,y0=np.floor(q.min(1)-m).astype(int); x1,y1=np.ceil(q.max(1)+m).astype(int)
    x0,x1=np.clip([x0,x1],0,W); y0,y1=np.clip([y0,y1],0,H); return x0,y0,x1,y1
def warp(tex,M,r):
    x0,y0,x1,y1=r
    if x1-x0<2 or y1-y0<2: return None
    return cv2.warpPerspective(tex,np.array([[1,0,-x0],[0,1,-y0],[0,0,1.]])@M,(int(x1-x0),int(y1-y0)),flags=cv2.INTER_LINEAR)
def swing(t0,dur,ang,dx,dy,s0,rx=0,ry=0,piv=(.5,.5)):
    k=np.array([(0,dx,dy,ang,rx,ry,.62*s0),(.22,.60*dx,.60*dy,.55*ang,.6*rx,.7*ry,s0),(.45,-.20*dx,-.24*dy,-.36*ang,.15*rx,-.3*ry,1+(s0-1)*.75),
      (.68,.06*dx,.09*dy,.13*ang,0,.08*ry,1+(s0-1)*.25),(.86,-.015*dx,-.02*dy,-.03*ang,0,0,1+(s0-1)*.04),(1,0,0,0,0,0,1),(1.2,0,0,0,0,0,1),(99,0,0,0,0,0,1)],float)
    k[:,0]=t0+dur*k[:,0]; f=PchipInterpolator(k[:,0],k[:,1:]); return dict(t0=t0,t1=t0+dur,f=f,piv=piv)
def field(n):
    p=PC[n]; y,x=np.mgrid[0:p['h'],0:p['w']].astype(np.float32); x/=p['w']; y/=p['h']
    an=lambda cx,cy,o:((np.arctan2(y-cy,x-cx)/6.2832)+o)%1
    if n=='C': return 1-an(.62,.5,.93)
    if n in('p','P'): sx=.40; return np.where(x+.22*y<sx+.02,(1-y)*.45,.45+.55*an(.55,.32,.5)).astype(np.float32)
    if n=='r': return np.where(x+.2*y<.55,(1-y)*.6,.6+.4*x).astype(np.float32)
    if n in('l','i'): return y
    if n=='reel': return an(.48,.52,.25)
    if n in('top','bot','tail'): return x
    if n=='swoosh': return np.clip(.75*(1-x)+.25*np.where(x<.18,1-y,0),0,1)
    return x*.5+y*.5
FLD={n:field(n).astype(np.float32) for n in PC}
def mask(f,hd,lo=-1,e=.04): return (np.clip((hd-f)/e,0,1)*np.clip((f-lo+e)/e,0,1)).astype(np.float32)
def mul(tex,m): return tex if m is None else (tex.astype(np.float32)*(m if tex.ndim==2 else m[...,None])).astype(np.uint8)
def seg(img,P,wd):
    """ruban à largeur variable, bouts ronds"""
    P=np.asarray(P); wd=np.broadcast_to(wd,(len(P),))
    if len(P)<2: 
        if len(P): cv2.circle(img,tuple(np.int32(np.round(P[0]*16))),int(wd[0]*8),1.,-1,cv2.LINE_8,4)
        return
    for a,b,w in zip(P[:-1],P[1:],wd): cv2.line(img,tuple(np.int32(np.round(a*16))),tuple(np.int32(np.round(b*16))),1.,max(1,int(round(w))),cv2.LINE_8,4)
def bloom(x,parts):
    s=cv2.resize(x,(W//4,H//4),interpolation=cv2.INTER_AREA); o=0
    for g,sg in parts: o=o+g*cv2.GaussianBlur(s,(0,0),sg)
    return cv2.resize(o,(W,H),interpolation=cv2.INTER_CUBIC)
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
RAD=np.exp(-(((xx-W/2)/760)**2+((yy-H/2)/430)**2))[...,None]
def finish(img,t):
    n=(np.random.default_rng(int(t*2)+5).random((H,W,1),np.float32)-.5)/255*1.7
    return (np.clip(img+n,0,1)*255+.5).astype(np.uint8)
def compose(img,n,L,col,sh=.0,holecol=None,ha=1.):
    """pose une pièce (alpha,ton,liseré,trous) sur l'image, avec ombre de séparation"""
    r,t4=L; x0,y0,x1,y1=r; a=t4[...,0]
    if sh>0:
        g=60; X0,Y0,X1,Y1=max(x0-g,0),max(y0-g,0),min(x1+g,W),min(y1+g,H)
        s=np.zeros((Y1-Y0,X1-X0),np.float32); s[y0-Y0:y1-Y0,x0-X0:x1-X0]=a
        s=np.clip(cv2.GaussianBlur(s,(0,0),7)*1.5,0,1)*sh; s=np.roll(s,5,0); img[Y0:Y1,X0:X1]*=(1-s)[...,None]
    q=img[y0:y1,x0:x1]
    if holecol is not None: h=t4[...,3]*ha; q[:]=q*(1-h[...,None])+h[...,None]*holecol
    q[:]=q*(1-a[...,None])+col
# ================================================= B : PHANTOM
SB={'swoosh':swing(1,33,-20,-70,110,1.06,0,20,(.1,.6)),'C':swing(1.5,21,-66,10,-40,1.22,30,-30,(.3,.1)),'l':swing(3.5,21,62,-10,-90,1.28,0,20,(.6,1.)),
 'i':swing(6,20,-66,40,90,1.28,20,0,(.5,0)),'P':swing(7.5,21,56,-90,50,1.2,0,40,(.2,1.)),'p':swing(9,21,-54,90,-50,1.22,20,-20,(.2,1.)),
 'r':swing(11,20,64,40,80,1.25,0,-30,(.3,1.)),'bot':swing(12.5,21,22,170,-20,1.08,0,-20,(1.,.5)),'top':swing(14,22,-34,20,-10,1.08,0,0,(.03,.9)),
 'reel':swing(14.5,21,-240,190,-30,1.16,20,30,(.45,.5)),'dot':swing(17,17,60,40,-150,1.5),'tail':swing(18.5,17.5,46,90,50,1.2,0,30,(0,1.))}
def poseB(n,t,cam): return homog(n,SB[n]['f'](max(t,SB[n]['t0'])),SB[n]['piv'],cam)
def revB(n,t):
    s=SB[n]; d=(s['t1']-s['t0'])*.42; u=np.clip((t-s['t0'])/d,0,1)
    return None if u>=1 else mask(FLD[n],1.15*u**.85,max(0,.62*u-.15)*(1-u)*1.6)
def phantom(t):
    ghost=.30*(1-ss(0,1.6,t)); lev=.24+.06*ss(6,30,t); bg=CLEAN*lev
    img=bg*(1-ghost)+FULL*ghost*.5
    if t>=44.01: return FULL.copy()
    N=10; subs=[t-.44*i/N for i in range(N)]; cam=(1+.035*(1-ss(4,38,t)),0,0)
    glowsrc=np.zeros((H,W,3),np.float32)
    lum=np.zeros((H,W),np.float32); fade=1-ss(33,41,t)
    for n in ORDER:
        s=SB[n]
        if t<=s['t0']: continue
        # traînée incandescente propre à la pièce : blanche au contact, rouge puis sombre en s'éloignant
        if t<s['t1']+4:
            J=26; dt=.115; es=[]
            for j in range(J,0,-1):
                tj=t-j*dt
                if tj>=s['t0']: M=poseB(n,tj,cam); es.append((j,tj,M,roi(n,M)))
            if es:
                rs=np.array([e[3] for e in es]); g=8; R=(max(rs[:,0].min()-g,0),max(rs[:,1].min()-g,0),min(rs[:,2].max()+g,W),min(rs[:,3].max()+g,H))
                if R[2]-R[0]>3 and R[3]-R[1]>3:
                    I=np.zeros((R[3]-R[1],R[2]-R[0]),np.float32); Ln=I.copy()
                    for j,tj,M,_ in es:
                        k=revB(n,tj); np.maximum(I,warp(mul(PC[n]['A'],k),M,R)*((1-j/(J+1))/255),out=I)
                        if j%8==0: np.maximum(Ln,warp(mul(PC[n]['L'],k),M,R)*((1-j/(J+8))/255),out=Ln)
                    I=cv2.GaussianBlur(I,(0,0),1.6)*fade; Ln*=fade
                    a=np.clip(I*1.5,0,1)[...,None]; core=(np.clip((I-.40)*2.2,0,1)**1.15)[...,None]
                    tc=DEEP+(RED-DEEP)*np.clip(I*1.9,0,1)[...,None]; tc=tc+(HOT-tc)*core
                    q=img[R[1]:R[3],R[0]:R[2]]; q[:]=q*(1-a)+tc*a; q[:]=np.maximum(q,Ln[...,None]*np.array([.55,.48,1.]))
                    gq=glowsrc[R[1]:R[3],R[0]:R[2]]; gq[:]=np.maximum(gq,core*.6*np.array([.22,.14,1.])+(core*.5+a*.35)*RED)
        ms=[(poseB(n,x,cam),x) for x in subs if x>s['t0']]
        if not ms: continue
        rs=np.array([roi(n,m) for m,_ in ms]); r=(rs[:,0].min(),rs[:,1].min(),rs[:,2].max(),rs[:,3].max())
        if r[2]-r[0]<3 or r[3]-r[1]<3: continue
        if t>s['t1']+1: ms=ms[:1]
        acc=0
        for m,x in ms: acc=acc+warp(mul(PC[n]['tex'],revB(n,x)),m,r).astype(np.float32)
        acc=acc/(255*len(ms)); w=ss(s['t1']-8,s['t1']-1.5,t)           # rouge -> blanc quand la pièce se pose
        g=np.linspace(1.,.62,acc.shape[0],dtype=np.float32)[:,None,None]
        fl=.5*np.exp(-((t-(s['t1']-5))/1.5)**2); rim=np.clip(acc[...,2:3]*1.25-.18,0,1)
        col=(RED*g*(1-w)+w)*acc[...,1:2]; col=col+(HOT*acc[...,:1]-col)*np.clip(rim*.9*(1-w)+fl*(1-w),0,1)
        compose(img,n,(r,acc),col,.6*(.4+.6*ss(20,34,t))); q=lum[r[1]:r[3],r[0]:r[2]]; np.maximum(q,rim[...,0]*(1-w)+acc[...,0]*(.18+fl),out=q)
    glowsrc+=lum[...,None]*RED*.75
    b=bloom(glowsrc,((.30,2.5),(.30,7),(.34,24)))*(1-.8*ss(34,43,t)); b=b*np.array([.75,.6,1.])
    img=1-(1-np.clip(img,0,1))*(1-np.clip(b,0,1))
    f=ss(35.5,43.5,t)
    if f>0: img=img*(1-f)+FULL*f+.16*np.exp(-((t-37.5)/2.)**2)*RAD*RED
    return img
# ================================================= A : HORLOGE
ANG=PchipInterpolator([0,1,3,5,7,10,13,17,25,33,60],[0,30,110,210,315,435,530,600,690,720,720])
DIA=PchipInterpolator([-1,0,1,3,5,7,10,13,17,34,60],[0,.03,.2,.58,.72,.85,.92,.95,.98,1,1])
KN=[(36,0,-20),(40,4,70),(42,-6,170),(44,-60,290),(46,-170,352),(48,-300,392),(49.5,-400,380),(50.5,-450,310),(51.5,-420,215),(52.5,-385,100),(53.5,-420,-30),(54.5,-405,-170),(55.5,-310,-240),(57,-180,-150),(58.5,-70,0),(60,40,20),(61.5,125,-70),(62.6,205,24),(63.5,290,62),(64.3,328,157),(65.1,290,252),(65.9,195,292),(66.7,100,252),(67.4,62,157),(68.1,100,62),(68.8,195,22),(69.6,320,50),(70.6,470,30),(71.8,600,-90),(73.2,610,-260),(75,525,-390),(77,455,-428),(80,400,-446),(82.5,350,-440),(85,230,-370),(87.9,-18,-240)]
KN2=[(87.9,-18,-240),(89.5,-75,-360),(91.5,-165,-425),(93.6,-235,-385),(95.6,-272,-262)]
KN3=[(53,-330,-230),(55,-240,-60),(57,-100,-150),(59,20,-190),(61,130,-20),(63,260,-40),(65,400,-170),(67.5,560,-120),(70,760,60),(72,1000,60)]
def mkpath(k):
    k=np.array(k,float); P=k[:,1:]; u=np.r_[0,np.cumsum(np.sqrt(np.linalg.norm(np.diff(P,axis=0),axis=1)))]
    S=CubicSpline(u,P); T=PchipInterpolator(k[:,0],u); a,b=k[0,0],k[-1,0]
    return lambda t:S(T(np.clip(t,a,b)))
P1,P2,P3=mkpath(KN),mkpath(KN2),mkpath(KN3)
def spine(t):
    t=np.atleast_1d(t).astype(float); return np.where(t[:,None]<87.9,P1(t),P2(t))
SA={'C':swing(53,25,-62,-40,-60,1.18,20,-50,(.6,.5)),'P':swing(56,25,48,-80,70,1.18,0,55,(.2,1.)),'l':swing(57,22,55,-20,110,1.2,0,30,(.5,1.)),'i':swing(58.5,22,-60,40,120,1.2,30,0,(.5,1.)),
 'p':swing(60,24,46,60,-90,1.22,0,-60,(.2,1.)),'r':swing(61,22,-55,30,100,1.2,20,40,(.3,1.)),'reel':swing(62.5,28,-190,0,0,1.10,0,45,(.45,.5)),'tail':swing(68,18,34,30,40,1.15,0,20,(0,1.)),
 'swoosh':swing(44,20,0,0,0,1.0),'bot':swing(89.5,12.5,14,210,10,1.05,0,-25,(1.,.5))}
TOPA=PchipInterpolator([95,98,99.4,100.9,102.6,105,107.5,110,112,140],[-6,-9,-9.5,19.5,14,-5.5,2.,-.6,0,0])
TOPH=((604-PC['top']['x0'])/PC['top']['w'],(560-PC['top']['y0'])/PC['top']['h'])
DOT=PchipInterpolator([87.6,88.4,90,92,94.5,97,140],[.25,.8,1.32,.90,1.05,1,1])
def swfield():
    # instant d'apparition continu : le trait part du point (-30,340), file à gauche, remonte le crochet ; la pointe droite suit
    p=PC['swoosh']; Y,X=np.mgrid[0:p['h'],0:p['w']].astype(np.float32); X=(X+p['x0']-CX)*SC; Y=(Y+p['y0']-CY)*SC
    a=np.unwrap(np.arctan2(Y-250,X+290)-np.pi/2,axis=0)%(2*np.pi); a=np.where(a>4.5,0,a)       # angle autour du centre du crochet
    L=44.8+np.clip((-30-X)/260,0,1)*3.6+np.where(X<-290,np.clip(a/2.3,0,1)*3.4,0); R=45.2+(np.clip((X+30)/380,0,1)**.7)*10
    return (np.where(X<-30,L,R)+.011*(Y-320)*np.clip((X+330)/80,0,1)*np.clip((300-X)/80,0,1)).astype(np.float32)
SWT=swfield()
CLAP=100.9
def poseA(n,t):
    sh=np.zeros(6)
    k=np.exp(-max(0,t-88)/2.6)*np.sin(max(0,t-88)*1.5)*(t>=88)           # choc de la bille sur le i
    c=np.exp(-max(0,t-CLAP)/3.)*np.sin(max(0,t-CLAP)*1.5)*(t>=CLAP)     # choc du clap
    if n=='top': v=np.array([0,0,float(TOPA(t)),0,0,1.]); piv=TOPH
    elif n=='dot': v=np.array([0,-10*np.exp(-max(0,t-88)/3)*np.sin((t-88)*1.1),0,0,0,float(DOT(max(t,87.6)))]); piv=(.5,.6)
    else: s=SA[n]; v=np.array(s['f'](max(t,s['t0']))); piv=s['piv']
    w={'i':26,'l':9,'p':8,'C':4}.get(n,0); v[1]+=w*k
    w={'dot':13,'l':12,'i':11,'C':10,'p':10,'bot':15,'P':6,'r':6,'reel':5,'tail':5,'swoosh':4}.get(n,0); v[1]+=w*c; v[2]+={'C':-1.5,'p':1.5,'bot':1.6}.get(n,0)*c
    return v,piv
def revA(n,t):
    if n=='swoosh': return None if t>57 else np.clip((t-SWT)/.8,0,1)
    if n=='top': return None if t>99 else mask(FLD[n],1.08*out(95.2,98.8,t,2),-1,.02)
    if n=='dot': return None
    s=SA[n]; d=(s['t1']-s['t0'])*(.42 if n!='reel' else .25); u=np.clip((t-s['t0'])/d,0,1)
    return None if u>=1 else mask(FLD[n],1.12*u**.8)
T0A={**{k:s['t0'] for k,s in SA.items()},'top':95.2,'dot':87.8}
def camA(t):
    p=.034*np.exp(-max(0,t-CLAP)/3.5)*ss(CLAP,CLAP+1.2,t); a=np.exp(-max(0,t-CLAP)/2.2)*(t>=CLAP)
    return (1.03-.03*ss(50,86,t)+p,0,9*a*np.sin((t-CLAP)*2.1))
def prj(P,cam): return np.asarray(P)*cam[0]+[W/2+cam[1],H/2+cam[2]]
def clock(t,cam):
    wh=np.zeros((H,W),np.float32); rd=np.zeros((H,W),np.float32); N=6
    if t>42: return wh,rd
    for i in range(N):
        x=max(0,t-.4*i/N); R=185*DIA(x); sh=ss(35,41,x); c=np.array([W/2,H/2-20])
        w=np.zeros((H,W),np.float32); r=np.zeros((H,W),np.float32); k=R*(1-.34*sh)
        vis=np.clip(x/3,0,1)*(1-ss(38.5,41,x))
        for a in np.radians(np.arange(0,360,30)):
            d=np.array([np.sin(a),-np.cos(a)]); f=16 if int(round(np.degrees(a)))%90==0 else 11
            seg(w,[c+d*k*.80,c+d*(k*.80+f*2*(R/185)*(1-.4*sh))],6)
        w*=vis
        ring=(1-ss(33.8,35.6,x))*np.clip((x-3)/6,0,1)
        if ring>0: rr=np.zeros((H,W),np.float32); cv2.circle(rr,tuple(np.int32(c*16)),int(R*1.12*16),1.,4,cv2.LINE_8,4); r=np.maximum(r,rr*ring*.75)
        ln=R*.74*(1-ss(35,38.2,x)); a=np.radians(ANG(x)); d=np.array([np.sin(a),-np.cos(a)])
        if ln>6: seg(r,[c,c+d*ln],11)
        if x<37: cv2.circle(w,tuple(np.int32(c*16)),int(max(1,17*min(1,DIA(x)*1.3))*16),1.,-1,cv2.LINE_8,4)
        wh+=w/N; rd+=r/N
    return wh,rd
def strokesA(t,cam):
    wh=np.zeros((H,W),np.float32); rd=np.zeros((H,W),np.float32); N=6
    if t<36 or t>98.6: return wh,rd
    for i in range(N):
        x=t-.45*i/N; w=np.zeros((H,W),np.float32); r=np.zeros((H,W),np.float32)
        if x>=36.6:
            en=1-ss(95.2,96.6,x); bl=1.0*ss(36,42,x)+2.3*ss(43,48,x)-1.5*ss(68,75,x)+.9*ss(82,86,x)-1.6*ss(87.9,90,x)
            wd=24-6*ss(38,41,x)+6*ss(44,50,x)+10*ss(72,78,x)+2*ss(88,92,x)
            if en>0 and x<96.4:
                h=min(x,95.6); a=max(36,h-max(.5,bl)*en)
                if h>a: seg(w,prj(spine(np.linspace(a,h,26)),cam),wd*(.4+.6*en))
                lo=max(36,a-(2.6*ss(42,47,x)+.9*ss(36,40,x)-1.4*ss(70,76,x)))     # queue rouge
                if a>lo: q=np.linspace(lo,a,26); seg(r,prj(spine(q),cam),np.linspace(4,11,26))
                a2,h2=max(36,h-bl*.95),h-bl*.18                                     # filet parallèle
                if 43.5<x<84 and h2>a2:
                    p=spine(np.linspace(a2,h2,24)); d=np.gradient(p,axis=0); d/=np.linalg.norm(d,axis=1,keepdims=True)+1e-6
                    seg(w,prj(p+np.c_[d[:,1],-d[:,0]]*(wd*.5+9),cam),4)
        if 53<x<76:                                                                  # second brin qui croise
            q=np.linspace(max(53,x-2.6),min(x,72),26); q2=np.linspace(max(53,x-4.6),max(53,min(x,72)-2.6),20)
            if x<74: seg(w,prj(P3(q),cam),np.linspace(5,13,26)); seg(r,prj(P3(q2),cam),6)
        wh+=w/N; rd+=r/N
    return wh,rd
def horloge(t,hold=0.):
    cam=camA(t); cam=(cam[0]*(1+hold),cam[1],cam[2])
    img=np.ones((H,W,3),np.float32)*np.array([.020,.012,.014],np.float32)+RAD*np.array([.018,.010,.16])*(.35*ss(50,82,t)+.65*ss(CLAP-.4,CLAP+1.2,t))
    N=9; moving=t<113.5; subs=[t-.42*i/N for i in range(N)] if moving else [t]; glow=np.zeros((H,W,3),np.float32)
    # échos rouges fins derrière chaque pièce en mouvement
    if moving and t>43:
        I=np.zeros((H,W),np.float32)
        for n in ORDER:
            t1=SA[n]['t1'] if n in SA else 112
            if t<T0A[n] or (t>t1+3 and n!='bot'): continue
            if n=='swoosh': continue
            for j in range(26,0,-1):
                tj=t-j*.105
                if tj<T0A[n]: continue
                v,pv=poseA(n,tj); M=homog(n,v,pv,cam); r=roi(n,M); w=warp(mul(PC[n]['S'],revA(n,tj)),M,r)
                if w is not None: q=I[r[1]:r[3],r[0]:r[2]]; np.maximum(q,w*((1-j/27)/255),out=q)
        a=np.clip(cv2.GaussianBlur(I,(0,0),1.1)*1.35,0,1)[...,None]; c=DEEP+(RED-DEEP)*np.clip(I*1.6,0,1)[...,None]; img=img*(1-a)+c*a; glow+=c*a
    settled=ss(CLAP-14,CLAP+3,t)
    for n in ORDER:
        if t<T0A[n]: continue
        ms=[]
        for x in subs:
            if x<T0A[n]: continue
            v,pv=poseA(n,x); ms.append((homog(n,v,pv,cam),x))
        if not ms: continue
        rs=np.array([roi(n,m) for m,_ in ms]); r=(rs[:,0].min(),rs[:,1].min(),rs[:,2].max(),rs[:,3].max()); acc=0;ex=0
        if r[2]-r[0]<3 or r[3]-r[1]<3: continue
        for m,x in ms:
            k=revA(n,x); acc=acc+warp(mul(PC[n]['tex'],k),m,r).astype(np.float32)
            if settled>0 and n not in('dot',): ex=ex+warp(mul(PC[n]['E'],k),m,r).astype(np.float32)
        acc/=255*len(ms)
        if not np.isscalar(ex):                                   # tranche 3D sombre, comme sur le logo
            e=(ex/(255*len(ms))*settled*(.95 if n not in('C','l','i','p','P','r') else .8))[...,None]; q=img[r[1]:r[3],r[0]:r[2]]
            q[:]=q*(1-e)+e*np.array([.07,.035,.34])
        hc=None; ha=1
        if n in('top','bot'):
            ha=ss(CLAP-.3,CLAP+.5,t); f=np.exp(-max(0,t-CLAP)/2.5)*(t>=CLAP-.5); hc=np.array([.12,.07,.80])+f*np.array([.3,.25,.2])
        if n=='reel': ha=.9*ss(70,80,t); hc=np.array([.05,.02,.36])
        compose(img,n,(r,acc),acc[...,1:2]*np.ones(3,np.float32),.80,hc,ha)
        glow[r[1]:r[3],r[0]:r[2]]+=acc[...,:1]*np.array([.42,.38,.55])*.55
        if hc is not None: glow[r[1]:r[3],r[0]:r[2]]+=acc[...,3:4]*ha*hc*1.1
    for w,rr in (clock(t,cam),strokesA(t,cam)):
        if w.max()==0 and rr.max()==0: continue
        w=cv2.GaussianBlur(w,(0,0),.75)[...,None]; rr=cv2.GaussianBlur(rr,(0,0),.75)[...,None]
        img=img*(1-rr)+rr*RED; img=img*(1-w)+w*.98; glow+=rr*RED*1.3+w*np.array([.5,.45,.62])
    # éclats : petit au rebond, grand au clap
    for t0,c,rad,num,sp,ph in((88,(-18,-262),(24,95),7,(-160,-20),0),(CLAP,(258,-262),(40,300),11,(-75,75),0)):
        if t0<t<t0+8:
            u=out(t0,t0+7,t); v=out(t0+1,t0+8,t); m=np.zeros((H,W),np.float32)
            for i in range(num):
                a=np.radians(sp[0]+(sp[1]-sp[0])*i/(num-1)); d=np.array([np.cos(a),np.sin(a)]); g=.7+.3*((i*7)%5)/4
                p0,p1=rad[0]+(rad[1]-rad[0])*v*g,rad[0]+(rad[1]-rad[0])*u*g
                if p1-p0>2: seg(m,prj(np.array([np.array(c)+d*p0,np.array(c)+d*p1]),cam),6 if i%2 else 4)
            m=cv2.GaussianBlur(m,(0,0),.7)[...,None]; cc=RED if t0>95 else HOT; img=img*(1-m)+m*cc; glow+=m*RED
    b=bloom(glow,((.22,2.5),(.18,8),(.17,26)))*(1+.5*np.exp(-((t-CLAP-.4)/1.4)**2))
    return 1-(1-np.clip(img,0,1))*(1-np.clip(b,0,1))
def push(img,z): return cv2.warpAffine(img,np.float32([[z,0,W/2*(1-z)],[0,z,H/2*(1-z)]]),(W,H),flags=cv2.INTER_CUBIC)
def job(a):
    i,t,mode,d,z=a
    if mode=='phantom': im=phantom(t); im=im if z==0 else push(im,1+z)
    else: im=horloge(t,z)
    cv2.imwrite(f'{d}/{i:04d}.png',finish(im,t),[cv2.IMWRITE_PNG_COMPRESSION,1])
if __name__=='__main__':
    mode,d=sys.argv[1:3]; os.makedirs(d,exist_ok=True); L=[]
    if len(sys.argv)>3: L=[(int(float(x)*2),float(x),mode,d,0) for x in sys.argv[3].split(',')]
    else:
        # intro complète (tenue finale avec lente poussée) ; les boucles reprennent ces images
        T,E=(248,360) if mode=='horloge' else (100,240)
        for i in range(E): h=max(0,(i-T)/60); L.append((i,i/2,mode,d,.014*h*h/(h+.6)))
    with Pool(4) as p: p.map(job,L,chunksize=1)
