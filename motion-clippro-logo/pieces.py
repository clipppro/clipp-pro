"""Découpe du logo Clip Pro en 12 pièces complètes (parties masquées reconstruites) + fonds."""
import cv2, numpy as np
from scipy.interpolate import splprep,splev
SC=.58; CX,CY=1061,978; W,H=1920,1080; SS=2
def poly(pts,smooth=False,rnd=0):
    p=np.array(pts,float)
    if smooth:
        tck,_=splprep(np.r_[p,p[:1]].T,s=0,per=1); p=np.array(splev(np.linspace(0,1,400),tck)).T
    m=np.zeros((2000*SS,2000*SS),np.uint8); cv2.fillPoly(m,[np.int32(np.round((p+.5)*SS*16))],255,cv2.LINE_AA,4)
    m=cv2.resize(m,(2000,2000),interpolation=cv2.INTER_AREA).astype(np.float32)/255
    if rnd: m=np.clip((cv2.GaussianBlur(m,(0,0),rnd)-.5)*rnd*1.6+.5,0,1)
    return m
def build(path='logo-source.png'):
    a=cv2.imread(path); g=a[...,1].astype(np.float32)
    soft=np.clip((g-105)/90,0,1)                       # bords lissés d'origine
    n,l,s,_=cv2.connectedComponentsWithStats((g>120).astype(np.uint8))
    def comp(x,y):  # composante contenant (x,y), avec son bord doux
        m=(l==l[y,x]).astype(np.uint8); return soft*cv2.dilate(m,np.ones((3,3)))
    big=lambda *p:poly(p)
    M={}
    ctop=[(400,640),(480,640),(560,612),(590,603),(620,598.5),(650,598),(680,600),(710,606.5),(763,625)]
    cz=comp(500,900); below=big(*ctop,(780,700),(780,1060),(380,1060))
    M['C']=cz*below
    tz=comp(1200,330); M['top']=np.maximum(tz*(1-below)*big((560,470),(1500,170),(1560,312),(1100,455),(1000,486),(700,581),(600,616)),poly([(605,548),(720,574),(700,581),(622,606)]))
    M['l']=poly([(811,562),(922,552),(867,1012),(755,1022)])
    M['i']=comp(995,830)*big((900,650),(1090,650),(1090,1020),(900,1020))
    M['dot']=poly([(966,590),(966,575),(972,560),(983,547),(1000,538),(1020,533),(1045,532),(1065,536),(1078,546),(1085,562),(1085,580),(1080,598),(1070,613),(1055,624),(1035,632),(1015,635),(995,633),(980,625),(970,610)],True)
    pr=comp(1200,900)
    M['p']=pr*big((1100,640),(1212,640),(1212,688),(1220,674),(1232,661),(1257,647),(1278.6,639.5),(1296,637),(1314,637.5),(1332,643),(1350,652),(1368,670),(1378,686),(1420,800),(1420,1000),(1250,1000),(1177,1129),(1065,1139),(1074.4,1060),(1092,770))
    M['r']=pr*big((840,1100),(980,1100),(980,1165),(1000,1140),(1020,1127.5),(1040,1119),(1060,1114.5),(1073,1113),(1092,1114),(1078,1228),(1010,1300),(980,1460),(840,1470))
    M['P']=comp(560,1400)
    bar=poly([(1035,513),(1562,552),(1570,558),(1541,655),(1532,660),(790,594),(790,582),(905,547)],rnd=1.5)
    hol=np.maximum.reduce([poly([(905,547),(1027,519),(970,596),(875,588)]),poly([(1135.7,532),(1232,539),(1169,616),(1075,608)]),poly([(1352,549),(1446,555),(1382,636.4),(1292,626)])])
    M['bot']=bar*(1-hol)
    M['reel']=np.maximum(comp(1180,1250),poly([(1385+19*np.cos(k),1253+19*np.sin(k)) for k in np.linspace(0,6.28,60)[:-1]]))
    M['tail']=comp(1700,1300); M['swoosh']=comp(500,1600)
    letters=('C','l','i','dot','p','P','r')
    shade=np.clip(cv2.GaussianBlur(g,(0,0),1)/246,0,1)
    out={}
    for k,m in M.items():
        fill=np.zeros((2000,2000),np.uint8); cs,_=cv2.findContours((m>.5).astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
        cs=[c for c in cs if len(c)>60]; cv2.drawContours(fill,cs,-1,1,-1)
        m=m*cv2.dilate(fill,np.ones((5,5)))            # retire les poussières
        ys,xs=np.where(m>.02); p=34; x0,x1,y0,y1=xs.min()-p,xs.max()+p,ys.min()-p,ys.max()+p
        A=m[y0:y1,x0:x1]; F=cv2.GaussianBlur(fill[y0:y1,x0:x1].astype(np.float32),(0,0),.8)
        tone=np.ones_like(A)*.97 if k in letters or k=='bot' else np.clip(cv2.dilate(shade,np.ones((5,5)))[y0:y1,x0:x1],.55,1)
        line=np.zeros(A.shape,np.uint8); c2,_=cv2.findContours((A>.5).astype(np.uint8),cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE); cv2.drawContours(line,c2,-1,255,3,cv2.LINE_AA)
        ext=np.zeros_like(A)                            # tranche 3D (épaisseur vers le bas)
        for j in range(1,17): ext=np.maximum(ext,cv2.warpAffine(A,np.float32([[1,0,-j*.12],[0,1,j]]),(A.shape[1],A.shape[0])))
        d=cv2.GaussianBlur(A,(0,0),5); rim=np.clip(1-(d-.5)*2,0,1)*A   # liseré lumineux
        hole=np.clip(F-A,0,1) if k in('top','reel','bot') else None
        if k=='bot': hole=(hol*bar)[y0:y1,x0:x1]
        out[k]=dict(a=A,tone=tone.astype(np.float32),line=line.astype(np.float32)/255,ext=np.clip(ext-A,0,1),rim=rim,hole=hole,x0=x0,y0=y0,w=x1-x0,h=y1-y0,
                    c=((x0+(x1-x0)/2-CX)*SC,(y0+(y1-y0)/2-CY)*SC))
    allm=np.maximum.reduce(list(M.values()))
    return out,a,allm
def plates(a,allm):
    """fond d'origine étendu en 16:9 et fond cuir sans le logo"""
    f=a.astype(np.float32)/255
    m=(cv2.dilate((allm>.1).astype(np.uint8),np.ones((9,9)),iterations=30)).astype(np.float32); w=(1-m)[...,None]
    yy,xx=np.mgrid[0:2000,0:3400].astype(np.float32); pad=700
    def basis(x,y): x=np.tanh((x-1000)/1500)*1.5; y=(y-1000)/1000; return np.stack([np.ones_like(x),x,y,x*x,y*y,x*y,x*x*x,y*y*y,x*x*y,x*y*y],-1)
    q=m[::20,::20]<.5; Bq=basis(xx[:2000:20,:2000:20],yy[:2000:20,:2000:20])[q]; fs=cv2.GaussianBlur(f,(0,0),12)[::20,::20][q]
    co=np.linalg.lstsq(Bq,np.log(fs+.01),rcond=None)[0]; lo=np.exp(basis(xx-pad,yy)@co)-.01
    hi=f-cv2.GaussianBlur(f,(0,0),14)
    pat=hi[40:440,20:560]; T=np.concatenate([np.concatenate([pat,pat[:,::-1]],1),np.concatenate([pat[::-1],pat[::-1,::-1]],1)],0)
    T=np.tile(T,(3,4,1))[:2000,:3400]; clean=np.clip(lo+T,0,1)
    full=clean.copy(); X=np.arange(2000,dtype=np.float32); w=np.clip((X-40)/190,0,1)*np.clip((1985-X)/110,0,1); w=(w*w*(3-2*w))[None,:,None]
    full[:,pad:pad+2000]=f*w+full[:,pad:pad+2000]*(1-w)
    A=np.float32([[SC,0,W/2-(CX+pad)*SC],[0,SC,H/2-CY*SC]])
    yy,xx=np.mgrid[0:H,0:W].astype(np.float32); edge=np.clip((abs(xx-W/2)-580)/380,0,1); vg=(1-.62*edge**1.2)[...,None]
    r=[cv2.warpAffine(cv2.GaussianBlur(q.astype(np.float32),(0,0),.7),A,(W,H),flags=cv2.INTER_LINEAR)*vg for q in(full,clean)]
    return r
if __name__=='__main__':
    import sys; P,a,m=build(); o=sys.argv[1]
    v=np.zeros((2000,2000,3),np.float32); r=np.random.default_rng(3)
    for k,p in P.items():
        c=r.uniform(.35,1,3); s=v[p['y0']:p['y0']+p['h'],p['x0']:p['x0']+p['w']]; s[:]=s*(1-p['a'][...,None]*.7)+p['a'][...,None]*c*.7
        if p['hole'] is not None: s[...,2]+=p['hole']*.5
    cv2.imwrite(o+'/pp.png',cv2.resize(np.clip(v,0,1)[150:1800,230:1880],None,fx=.8,fy=.8,interpolation=cv2.INTER_AREA)*255)
    A,B=plates(a,m); cv2.imwrite(o+'/pl.png',cv2.resize(np.vstack([A,B]),None,fx=.6,fy=.6)*255)
