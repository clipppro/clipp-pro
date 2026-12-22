"""Découpe du logo en 9 pièces nettes (texture 2x la taille de sortie)."""
import cv2, numpy as np
S=1.16; TX=2.0; OX,OY=40,200          # échelle sortie, suréchantillonnage, origine du recadrage
CX,CY=(101+1256)/2,(299+556)/2        # centre du logo dans la source
def build(path):
    a=cv2.imread(path,-1).astype(np.float32); g=a[...,:3].max(2)*a[...,3]/255
    g=g[OY:OY+460,OX:OX+1260]; H,W=g.shape; U=5
    big=np.clip(cv2.resize(g,None,fx=U,fy=U,interpolation=cv2.INTER_CUBIC),0,255)
    def P(pts,ox,oy,z): # points mesurés sur zoom -> pixels "big"
        return [((ox+x/z-OX+.0)*U,(oy+y/z-OY)*U) for x,y in pts]
    def side(poly):     # masque à gauche d'une polyligne verticale
        m=np.zeros(big.shape,np.uint8); q=[(-9,-9*U*50)]+[(poly[0][0],-9e2)]+poly+[(poly[-1][0],H*U+9e2),(-9,H*U+9e2)]
        cv2.fillPoly(m,[np.int32(q)],255); return m>0
    z=lambda p:P(p,460,310,3); y=lambda p:P(p,1010,280,4)
    c1=side(z([(310,200),(290,285),(250,345),(232,420),(200,500),(243,600),(275,642),(312,686)]))
    c2=side(z([(853,280),(805,380),(791,465),(791,500),(796,535)]))
    c3=side(z([(1527,-137),(1478,60),(1323,682),(1293,803)]))
    m=big>np.where(np.arange(W*U)[None]/U+OX<1022,175,128)  # lettres : ignore le halo source
    dark=np.zeros(big.shape,np.uint8)
    for p in ([(200,700),(400,500),(650,560),(680,700),(670,800),(640,890),(600,970),(512,1078),(300,900)],
              [(400,190),(470,215),(540,290),(585,385),(560,365),(480,290)],
              [(630,392),(700,325),(800,285),(760,350),(660,385)],
              [(740,560),(850,560),(850,760),(720,880),(640,970),(520,1085),(690,860),(730,740)]):
        cv2.fillPoly(dark,[np.int32(y(p))],1)
    m=m|(dark>0)
    n,l,s,cen=cv2.connectedComponentsWithStats(m.astype(np.uint8))
    comps=sorted([i for i in range(1,n) if s[i][4]>1000*U],key=lambda i:s[i][0])
    X=np.arange(W*U)[None]/U+OX; Y=np.arange(H*U)[:,None]/U+OY
    word=m&(X>280)&(X<1300)
    lab=lambda px,py:l==l[int((py-OY)*U),int((px-OX)*U)]
    hsh=lab(220,350); let=lab(400,350)
    peach=m&(X>1020)&(X<1300)&~let
    body=peach&(lab(1040,440)|lab(1235,440)); leafs=peach&~body
    cut=side(y([(580,380),(592,428),(650,480),(695,560),(712,660),(705,760),(675,860),(640,935),(590,1010),(512,1092)]))
    lx=X<1010+599/4
    raw={'hash':hsh,'R':let&c1,'e1':let&~c1&c2,'e2':let&~c2&c3,'L':let&~c3,
         'leafA':leafs&lx,'leafB':leafs&~lx,'lobeL':body&cut,'lobeR':body&~cut}
    for q in('lobeL','lobeR','leafA','leafB'):   # bouche les trous dans les dégradés sombres
        b=np.pad(raw[q].astype(np.uint8),60); kk=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(27,27) if q=='lobeL' else (17,17))
        b=cv2.morphologyEx(b,cv2.MORPH_CLOSE,kk); cs,_=cv2.findContours(b,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
        f=np.zeros_like(b); cv2.drawContours(f,[max(cs,key=len)],-1,1,-1); raw[q]=f[60:-60,60:-60]>0
    gap=np.zeros(big.shape,np.uint8)              # la fente de la pêche reste ouverte jusqu'à sa pointe
    cv2.fillPoly(gap,[np.int32(y([(610,440),(660,455),(700,520),(726,620),(730,700),(716,780),(690,860),(655,920),(632,954),(657,900),(674,855),(688,800),(695,690),(684,600),(655,520)]))],1)
    for q in('lobeL','lobeR'): raw[q]=raw[q]&~((gap>0)&(big<105))
    rim=np.zeros(big.shape,np.uint8); cv2.fillPoly(rim,[np.int32(y([(600,840),(676,840),(669,868),(655,902),(633,948),(600,985),(570,1020)]))],1)
    raw['lobeL']=raw['lobeL']|(rim>0); raw['lobeR']=raw['lobeR']&~raw['lobeL']
    names=('hash','R','e1','e2','L')
    for q in names[1:]:   # éclats de découpe -> pièce voisine
        n1,l1,s1,_=cv2.connectedComponentsWithStats(raw[q].astype(np.uint8),connectivity=4)
        for i in range(1,n1):
            if s1[i][4]<1500*U:
                c=l1==i; ring=cv2.dilate(c.astype(np.uint8),np.ones((9,9)))>0
                best=max((r for r in names if r!=q),key=lambda r:(raw[r]&ring).sum())
                raw[q]=raw[q]&~c; raw[best]=raw[best]|c
    full={'let':let|hsh,'body':body,'leaf':leafs}
    sm=lambda b:np.clip((cv2.GaussianBlur(b.astype(np.float32),(0,0),3.2)-.5)*2.2+.5,0,1)
    k=S*TX/U; out={}
    tone=cv2.GaussianBlur(cv2.dilate(big,np.ones((9,9))),(0,0),2)/255
    for n_,b in raw.items():
        grp=full['let'] if n_ in('hash','R','e1','e2','L') else b
        al=sm(grp)*cv2.GaussianBlur(cv2.dilate(b.astype(np.float32),np.ones((3,3))) if grp is b else
             np.where(b,1,0).astype(np.float32),(0,0),1.0 if grp is not b else .1)
        if grp is not b: # élargit la pièce vers l'extérieur seulement (bords lissés complets)
            others=np.zeros_like(b)
            for q in('hash','R','e1','e2','L'):
                if q!=n_: others|=raw[q]
            d1=cv2.distanceTransform((~b).astype(np.uint8),cv2.DIST_L2,5); d2=cv2.distanceTransform((~others).astype(np.uint8),cv2.DIST_L2,5)
            al=sm(grp)*np.clip((d2-d1)/2+.5,0,1)
        ys,xs=np.where(al>.01); p=30
        x0,x1,y0,y1=max(xs.min()-p,0),xs.max()+p,max(ys.min()-p,0),ys.max()+p
        t=np.ones_like(al) if grp is not b else np.clip(tone,0,1)
        f=lambda im:cv2.resize(im[y0:y1,x0:x1],None,fx=k,fy=k,interpolation=cv2.INTER_AREA)
        A=f(al); T=f(al*t); h,w=A.shape
        # origine de la pièce en px de sortie, relative au centre du logo
        ox=(x0/U+OX-CX)*S; oy=(y0/U+OY-CY)*S
        c=(ox+w/2/TX, oy+h/2/TX)
        cs,_=cv2.findContours((A>.5).astype(np.uint8),cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE)
        line=np.zeros((h,w),np.uint8); cv2.drawContours(line,cs,-1,255,3,cv2.LINE_AA)
        o=max(cs,key=len)[:,0,:]/TX+np.array([ox,oy])
        out[n_]=dict(a=A.astype(np.float32),t=T.astype(np.float32),line=line.astype(np.float32)/255,c=c,w=w,h=h,contour=o)
    return out
if __name__=='__main__':
    import sys
    p=build('logo-source.png'); C=np.zeros((700,3000,3),np.float32); x=5;y=5;h=0
    for k,v in p.items():
        if x+v['w']>2990:x=5;y+=h;h=0
        if y+v['h']>700:break
        C[y:y+v['h'],x:x+v['w']]=np.stack([v['line'],v['a']*.3,v['t']],2);x+=v['w'];h=max(h,v['h']);print(k,v['w'],v['h'],v['c'])
    cv2.imwrite(sys.argv[1],C*255)
