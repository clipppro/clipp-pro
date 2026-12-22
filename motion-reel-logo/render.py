"""Motion logo #Reel. Temps en images de la référence (30 i/s) ; sortie 1920x1080 60 i/s."""
import cv2, numpy as np, sys, os
from multiprocessing import Pool
from scipy.interpolate import PchipInterpolator
import pieces
cv2.setNumThreads(1)
W,H=1920,1080; FOC=1700.
PC=pieces.build('logo-source.png')
ss=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
def out(a,b,x): u=np.clip((x-a)/(b-a),0,1); return 1-(1-u)**4
# image : dx dy dz  rz rx ry  échelle      (0 = place finale)
KEYS={
'hash':[(4,330,70,0,-70,62,20,.7),(8,250,60,0,-52,56,10,.85),(12,110,40,0,-30,58,-10,1.0),(16,10,-20,0,-16,38,-18,1.18),(20,-70,-90,0,-3,10,-14,1.2),(25,-95,-70,0,4,0,-6,1.12),(31,-48,-26,0,2,0,-2,1.05),(37,-14,-6,0,.5,0,0,1.01),(43,0,0,0,0,0,0,1)],
'R':[(7,240,170,0,120,50,40,.6),(10,90,40,0,75,48,30,.8),(14,-30,-30,0,25,50,34,.85),(18,-95,20,0,-22,28,32,1.05),(22,-70,80,0,-24,0,28,1.2),(26,-40,60,0,-14,0,14,1.14),(32,-14,22,0,-5,0,3,1.05),(38,-3,4,0,-1,0,0,1.01),(43,0,0,0,0,0,0,1)],
'e1':[(9,-260,-150,0,-190,45,-50,.6),(13,-150,-90,0,-120,45,-40,.8),(17,-40,-110,0,-60,40,-34,.9),(21,30,-70,0,-28,20,-44,1.12),(25,40,60,0,-20,30,-34,1.16),(30,18,48,0,-10,14,-10,1.08),(36,5,12,0,-2,2,0,1.02),(42,0,0,0,0,0,0,1)],
'e2':[(13,-330,190,0,170,30,60,.4),(17,-190,150,0,95,40,50,.7),(21,-60,130,0,45,24,46,1.0),(25,10,-90,0,16,10,34,1.18),(29,42,-78,0,8,0,16,1.1),(34,20,-26,0,3,0,3,1.04),(39,4,-4,0,.5,0,0,1.01),(44,0,0,0,0,0,0,1)],
'L':[(16,-250,-240,0,-80,40,60,.5),(20,-60,-230,0,-34,30,40,.9),(24,30,-150,0,14,10,24,1.22),(28,6,120,0,16,0,10,1.14),(32,-10,70,0,9,0,4,1.06),(37,-6,17,0,3,0,0,1.02),(43,0,0,0,0,0,0,1)],
'leafA':[(13,-560,-60,0,-260,40,40,.5),(17,-470,-200,0,-170,30,40,.9),(21,-300,-235,0,-95,10,30,1.25),(25,-150,-200,0,-50,0,20,1.25),(30,-50,-100,0,-20,0,8,1.15),(36,-12,-26,0,-5,0,0,1.03),(43,0,0,0,0,0,0,1)],
'leafB':[(15,-420,420,0,240,40,-40,.5),(19,-560,470,0,170,20,-40,1.1),(23,-430,450,0,110,0,-30,1.35),(27,-190,390,0,72,0,-14,1.3),(31,40,190,0,36,0,0,1.18),(37,26,36,0,9,0,0,1.04),(44,0,0,0,0,0,0,1)],
}
GRP=[(4,-60,30,0,-10,24,-16,.95),(12,-40,20,0,-7,18,-12,1.02),(20,0,0,0,-3,6,-5,1.06),(28,0,0,0,-1.2,0,0,1.02),(38,0,0,0,-.2,0,0,1.002),(45,0,0,0,0,0,0,1)]
def mk(k):
    k=np.array(k,float); k=np.vstack([k,k[-1]+np.eye(8)[0]*4,k[-1]+np.eye(8)[0]*200]); return PchipInterpolator(k[:,0],k[:,1:])
SPL={n:mk(k) for n,k in KEYS.items()}; GS=mk(GRP); T0={n:k[0][0] for n,k in KEYS.items()}
def rot(rz,rx,ry):
    a,b,c=np.radians([rz,rx,ry]); C,Si=np.cos,np.sin
    return np.array([[C(c),0,Si(c)],[0,1,0],[-Si(c),0,C(c)]])@np.array([[1,0,0],[0,C(b),-Si(b)],[0,Si(b),C(b)]])@np.array([[C(a),-Si(a),0],[Si(a),C(a),0],[0,0,1]])
def group(t,cam):
    g=GS(max(t,4)); return rot(*g[3:6])*g[6]*cam,g[:3]
K=np.array([[FOC,0,W/2],[0,FOC,H/2],[0,0,1.]])
def homog(n,t,cam):
    p=PC[n]
    if n in SPL: v=SPL[n](max(t,T0[n]))
    else: v=np.array([0,0,0,0,0,0,1.])
    R=rot(*v[3:6])*v[6]/pieces.TX; G,gt=group(t,cam)
    c=np.array([p['c'][0]+v[0],p['c'][1]+v[1],v[2]])
    M=G@R; tr=G@c+gt+[0,0,FOC]
    Hm=K@np.stack([M[:,0],M[:,1],tr],1)
    return Hm@np.array([[1,0,-p['w']/2+.5],[0,1,-p['h']/2+.5],[0,0,1.]])
def proj(P,t,cam):
    G,gt=group(t,cam); q=np.c_[P,np.zeros(len(P))]@G.T+gt+[0,0,FOC]
    return q[:,:2]/q[:,2:]*FOC+[W/2,H/2]
# champ de tracé (trim path) propre à chaque pièce
def field(n):
    p=PC[n]; y,x=np.mgrid[0:p['h'],0:p['w']].astype(np.float32); x/=p['w'];y/=p['h']
    if n in('e1','e2'):   f=((np.arctan2(y-.5,x-.5)/6.2832)+1.0)%1; f=1-f
    elif n=='R':
        f=np.where(x+y*.25<.42,(1-y)*.42,.42+.58*(((np.arctan2(y-.42,x-.45)/6.2832)+.5)%1))
    elif n=='L': f=np.where(y<.76,y*.62,.47+.53*x)
    elif n=='hash': f=(x*.55+(1-y)*.45+.16*np.sin(x*9+y*13))*.85+.08
    elif n.startswith('lobe'): f=(1-y)*.75+.25*x if n=='lobeL' else y*.75+.25*(1-x)
    else: f=x*.6+y*.4
    return f.astype(np.float32)
FLD={n:field(n) for n in PC}
RV={'hash':(3.5,18),'R':(6.5,20),'e1':(9,22),'e2':(13,26),'L':(16,26),'leafA':(13,20),'leafB':(15,21)}
def reveal(n,t):
    if n not in RV: return None
    a,b=RV[n]; u=np.clip((t-a)/(b-a),0,1)
    if u>=1: return None
    hd=1.12*u**.8; tl=max(0,.55*(1-u)-.30)+.0   # la queue du tracé se rattrape
    lo=max(0,hd-.42-.9*u*u)
    f=FLD[n]; return np.clip((hd-f)/.03,0,1)*np.clip((f-lo+.03)/.03,0,1)
def warp(tex,M): return cv2.warpPerspective(tex,M,(W,H),flags=cv2.INTER_LINEAR)
# habillages éclair (début, fin, type)
FX={'hash':[(21,23,'line')],'L':[(22.5,24,'grain'),(29,30.5,'line')],'R':[(22,23.5,'grain'),(33,34,'line')],
    'e1':[(28,30,'teal')],'e2':[(26,28,'mag'),(30.5,32,'redfill')],'leafA':[(24,25,'line')],'leafB':[(26,27.5,'grain')]}
def fx(n,t):
    for a,b,k in FX.get(n,[]):
        if a<=t<b: return k
    return None
RED=np.array([.055,.075,1.]); DEEP=np.array([.02,.0,.55]); ORG=np.array([.0,.50,1.]); MAG=np.array([.85,.05,1.]); TEAL=np.array([.72,.85,.05]); PUR=np.array([1.,.12,.72])
def trailcol(n,t):
    if n=='hash': return RED+(ORG-RED)*ss(11,12.5,t)*(1-ss(15,17,t))
    if n=='R': return RED+(ORG-RED)*ss(16,17,t)*(1-ss(19,20,t))
    if n=='L': return RED+(ORG-RED)*ss(25.5,26,t)*(1-ss(27.5,28.5,t))
    return RED
# ---- traits animés
def stroke(img,P,wd,col=None):
    P=np.asarray(P); 
    if len(P)<3: return
    d=np.gradient(P,axis=0); d/=np.linalg.norm(d,axis=1,keepdims=True)+1e-6; nrm=np.c_[-d[:,1],d[:,0]]
    w=np.asarray(wd)[:,None]/2; A=P+nrm*w; B=P-nrm*w
    q=np.stack([A[:-1],A[1:],B[1:],B[:-1]],1)
    for k in np.int32(np.round(q*16)): cv2.fillConvexPoly(img,k,1.,cv2.LINE_AA if 0 else 8,4)
def ell(cx,cy,rx,ry,a0,a1,tilt=0,n=160):
    a=np.radians(np.linspace(a0,a1,n)); x,y=rx*np.cos(a),ry*np.sin(a); c,s=np.cos(np.radians(tilt)),np.sin(np.radians(tilt))
    return np.c_[cx+c*x-s*y,cy+s*x+c*y]
def rs(c,n=160,start=0,rev=False):
    c=np.asarray(c,float); 
    if rev:c=c[::-1]
    c=np.roll(c,-start,0); c=np.vstack([c,c[:1]]); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(c,axis=0),axis=1))]
    u=np.linspace(0,L[-1],n); return np.c_[np.interp(u,L,c[:,0]),np.interp(u,L,c[:,1])]
def prep():
    A=PC['lobeL']['contour'];B=PC['lobeR']['contour']
    area=lambda c:np.sum(c[:,0]*np.roll(c[:,1],-1)-np.roll(c[:,0],-1)*c[:,1])
    if area(A)<0:A=A[::-1]
    if area(B)<0:B=B[::-1]
    return rs(A,200,int(np.argmax(A[:,1]))), rs(B,200,int(np.argmin(B[:,0]+B[:,1]*.6)))
LA,LB=prep()
taper=lambda n,p=.7:np.sin(np.linspace(0,np.pi,n))**p
def strokes(t):
    """liste (points 2D scène, largeurs, type)"""
    o=[]
    if 7<t<16:   # trait violet
        u=out(7,14.5,t); v=out(9.5,16,t); P=ell(-250,40,330,150,20,250,-10,220); i,j=int(v*219),int(u*219)
        if j-i>4: o.append((P[i:j],17*taper(j-i),'pur'))
    if 11.5<t<19: # grand arc orange
        u=out(11.5,18,t); v=out(14,19.5,t); P=ell(180,40,560,400,190,372,-12,260); i,j=int(v*259),int(u*259)
        if j-i>4: o.append((P[i:j],30*taper(j-i,.8),'org'))
    if 14<t<20:  # petit rappel orange bas
        u=out(14,18,t); v=out(16,20,t); P=ell(-190,60,300,190,40,190,0,200); i,j=int(v*199),int(u*199)
        if j-i>4: o.append((P[i:j],20*taper(j-i),'org'))
    # anneaux -> se contractent et deviennent les deux lobes de la pêche
    for q,(C,a0,sp,t0) in enumerate([(LA,60,150,12.5),(LB,-95,150,15.5)]):
        if t<=t0 or t>37: continue
        g=out(t0,21,t); sq=ss(20,28,t); spin=(1-out(t0,27,t))*(-150 if q==0 else 130)
        R0=ell(10+40*sq,10,365+90*sq,370-150*sq,a0+spin,a0+spin+sp,-12*sq,200)
        m=ss(23.5+q*1.2,33.5+q*1.0,t); m=m*m*(3-2*m) if 0 else m
        c=R0.mean(0)*(1-m)+C.mean(0)*m; A=(R0-R0.mean(0)); B=C-C.mean(0)
        th=np.radians((1-m)*(-70 if q==0 else 70)*np.sin(m*np.pi)); r=np.array([[np.cos(th),-np.sin(th)],[np.sin(th),np.cos(th)]])
        P=(A*(1-m)+B*m)@r.T+c
        n=max(4,int(200*g)); P=P[:n]
        wd=(26*(1-m)+5*m)*(taper(n,.8)*(1-m)+m); o.append((P,wd,'ring'))
    return o
LOBE=lambda t,q:ss(28.5+q,34.5+q,t)
rng=np.random.default_rng(4)
def noise(seed,cell=3):
    r=np.random.default_rng(seed); g=r.random((H//cell+1,W//cell+1)).astype(np.float32)
    return cv2.resize(g,None,fx=cell,fy=cell,interpolation=cv2.INTER_NEAREST)[:H,:W]*.75+.25*cv2.resize(r.random((H//14+2,W//14+2)).astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC)
def frame(t,cam=1.,glow=1.,shutter=.42):
    """t en images de référence"""
    moving=t<45.5
    white=np.zeros((H,W,3),np.float32); tr=np.zeros((H,W,3),np.float32); ta=np.zeros((H,W),np.float32); add=np.zeros((H,W,3),np.float32)
    ab=.8+5.5*(1-ss(18,42,t))              # aberration chromatique
    SH=[np.array([[1,0,d],[0,1,d*.25],[0,0,1.]]) for d in(-ab,0,ab)]
    N=14 if moving else 1; nz=noise(int(t*1.0)%97) if moving else None; nz2=noise(int(t)%89+100,3) if moving else None
    subs=[t-shutter*(i/N) for i in range(N)]
    for n in PC:
        p=PC[n]; lobe=n.startswith('lobe'); q=0 if n=='lobeL' else 1
        if not lobe and t<T0[n]: continue
        k=fx(n,t)
        if lobe and LOBE(t,q)<=0: continue
        # traînée d'échos
        if moving and not lobe:
            M_=44; dt=.10-.044*ss(20,30,t); I=np.zeros((H,W),np.float32)
            for j in range(M_,0,-1):
                tj=t-j*dt
                if tj<T0[n]: continue
                r=reveal(n,tj); a=p['a'] if r is None else p['a']*r
                I=np.maximum(I,warp(a,homog(n,tj,cam))*(1-j/(M_+1)))
            sharp=np.clip((cv2.GaussianBlur(I,(0,0),1.2)*1.25-nz*.95)*5,0,1); soft=cv2.GaussianBlur(I**1.5,(0,0),4)
            al=np.clip(.6*sharp+.55*soft,0,1)*(1-ss(37,45,t)); c=trailcol(n,t)
            col=DEEP*.9+(c-DEEP*.9)*np.clip(I*1.5,0,1)[...,None]
            al3=al[...,None]; tr=tr*(1-al3)+col*al3; ta=np.maximum(ta,al)
        lay=np.zeros((H,W,3),np.float32); 
        for s in subs:
            r=reveal(n,s); tex=p['line']*1.0 if k=='line' else p['t']
            if r is not None: tex=tex*r
            if lobe: tex=tex*np.clip((LOBE(s,q)*1.1-FLD[n])/.08,0,1)
            M=homog(n,s,cam)
            if s<T0.get(n,0): continue
            if k: 
                w_=warp(tex,M); lay+=w_[...,None]
            else:
                for ch in range(3): lay[...,ch]+=warp(tex,SH[2-ch]@M)
        lay/=N
        if k=='line':
            lay*=.62; M=homog(n,t,cam); pt=[]
            for fxp,fyp in((.2,.15),(.85,.3),(.3,.9)):
                v=M@[fxp*p['w'],fyp*p['h'],1]; x,y=v[:2]/v[2]; pt.append((x,y))
                for a,b in(((x-15,y),(x+15,y)),((x,y-15),(x,y+15))): cv2.line(lay,(int(a[0]),int(a[1])),(int(b[0]),int(b[1])),(.7,.7,.75),1,cv2.LINE_AA)
            x,y=pt[1]; cv2.line(lay,(int(x-70),int(y-34)),(int(x+70),int(y+34)),(.5,.5,.6),1,cv2.LINE_AA)
            ta*=1-np.clip(warp(p['a'],M),0,1)*.9; tr*=(1-np.clip(warp(p['a'],M),0,1)*.9)[...,None]
        elif k=='grain':
            M=homog(n,t,cam); a=np.zeros((H,W),np.float32)
            for dy in range(-130,131,13): a=np.maximum(a,warp(p['a'],np.array([[1,0,dy*.12],[0,1,dy],[0,0,1.]])@M)*(1-abs(dy)/170))
            g=np.clip((a*1.05-nz2*.95)*9,0,1)*(1-lay[...,0]*.75); add+=g[...,None]*ORG
        elif k in('mag','teal','redfill'):
            c={'mag':MAG,'teal':TEAL,'redfill':RED}[k]; m=np.clip((nz2*.5+.62),0,1)[...,None]
            lay=lay*c*m if k!='teal' else lay*np.clip(c+.75*ss(W*.40,W*.52,np.arange(W))[None,:,None],0,1)
        white=1-(1-white)*(1-np.clip(lay,0,1)) if lobe else np.minimum(1,white+lay)
    if t<38:   # traits
        for typ in('pur','org','ring'):
            acc=np.zeros((H,W),np.float32); 
            for s in subs[::2]:
                m=np.zeros((H,W),np.float32)
                for P,wd,ty in strokes(s):
                    if ty==typ: stroke(m,proj(P,s,cam),wd*cam)
                acc+=m
            acc/=len(subs[::2])
            if acc.max()==0 : continue
            acc=cv2.GaussianBlur(acc,(0,0),.8)
            if typ=='pur': add+=acc[...,None]*PUR+ (cv2.GaussianBlur(acc,(0,0),1.5)**4)[...,None]*.35
            elif typ=='org': 
                hot=cv2.GaussianBlur(acc,(0,0),5)[...,None]; add+=acc[...,None]*(np.array([.0,.40,1.])+np.array([.0,.10,0])*hot)
            else:
                I=np.zeros((H,W),np.float32); 
                for j in range(22,0,-1):
                    m=np.zeros((H,W),np.float32)
                    for P,wd,ty in strokes(t-j*.085):
                        if ty=='ring': stroke(m,proj(P,t-j*.085,cam),wd*cam*1.25)
                    I=np.maximum(I,m*(1-j/23))
                I=cv2.GaussianBlur(I,(0,0),2.2); red=ss(19,20,t)*(1-ss(20.9,21.6,t)); I=I*ss(18.5,20,t)
                fade=1-ss(33,37,t); wh=acc*(1-red)*fade
                a=np.clip(np.maximum(I*1.25,acc*red),0,1)[...,None]*fade; c=RED*1.0
                tr=tr*(1-a)+c*a
                for ch,d in((0,ab),(1,0),(2,-ab)):
                    white[...,ch]=np.maximum(white[...,ch],np.roll(wh,int(round(-d)),1))
    img=np.maximum(tr*(1-np.clip(white,0,1).max(2,keepdims=True)),0)+white; img=np.maximum(img,add)
    # halo : fort et rouge en mouvement, blanc doux au repos (comme le logo source)
    sm=cv2.resize(img,(W//4,H//4),interpolation=cv2.INTER_AREA); hot=1-ss(30,45,t)
    b=.22*cv2.GaussianBlur(sm,(0,0),3)+.20*cv2.GaussianBlur(sm,(0,0),9)+(.10+.16*hot)*cv2.GaussianBlur(sm,(0,0),32)
    b[...,0]*=1-.35*hot; b[...,1]*=1-.35*hot
    b=cv2.resize(b,(W,H),interpolation=cv2.INTER_CUBIC)*glow
    flash=1+.55*np.exp(-((t-20)/1.6)**2)+.25*np.exp(-((t-43)/1.5)**2)
    img=1-(1-np.clip(img,0,1))*(1-np.clip(b*flash*.9,0,1))
    img=img+(np.random.default_rng(int(t*2)+7).random((H,W,1),np.float32)-.5)/255*1.6
    return (np.clip(img,0,1)*255+.5).astype(np.uint8)
def job(a):
    i,t,cam,glow,d=a; cv2.imwrite(f'{d}/{i:04d}.png',frame(t,cam,glow),[cv2.IMWRITE_PNG_COMPRESSION,1])
if __name__=='__main__':
    d=sys.argv[1]; os.makedirs(d,exist_ok=True)
    if sys.argv[2]=='test':
        L=[(int(float(x)*2),float(x),1.,1.,d) for x in sys.argv[3].split(',')]
    else:
        # 0-132 : intro + demi-tenue (rejoué en miroir pour le rembobinage) ; 'fin' : tenue avec lente poussée caméra
        L=[]
        if sys.argv[2]=='boucle': L=[(i,i/2,1.,1+.15*np.sin(np.pi*max(0,i-88)/88)**2,d) for i in range(133)]
        else:
            for i in range(89,300):
                h=(i-88)/60; L.append((i,i/2,1+.012*h*h/(h+.6),1+.18*np.sin(h*2.1)*min(1,h),d))
    with Pool(4) as p: p.map(job,L,chunksize=1)
