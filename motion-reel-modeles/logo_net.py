"""Détoure proprement le logo fourni (sans son halo) : ecrans/logo.png -> ecrans/logo-net.png"""
import cv2,numpy as np,os
H=os.path.dirname(os.path.abspath(__file__))+'/ecrans/'; g=cv2.imread(H+'logo.png').max(2)[:,:1322]
n,l,s,_=cv2.connectedComponentsWithStats((g>120).astype(np.uint8)); m=np.isin(l,[i for i in range(1,n) if s[i,4]>1500]).astype(np.uint8)
c,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); peche=np.zeros_like(m)
for k in c:
    if k[:,0,0].min()>900 and cv2.contourArea(k)>8000: cv2.drawContours(peche,[k],-1,1,-1)   # l'ombre intérieure de la pêche reste
m=cv2.dilate(m,np.ones((5,5),np.uint8))|peche; mf=cv2.GaussianBlur(m.astype(np.float32),(0,0),1.)
a=np.clip((g.astype(np.float32)-46)/209,0,1)*np.clip(mf*1.4,0,1); y,x=np.where(a>.2); x0,x1,y0,y1=x.min()-8,x.max()+9,y.min()-8,y.max()+9
o=np.full((y1-y0,x1-x0,4),255,np.uint8); o[...,3]=a[y0:y1,x0:x1]*255; cv2.imwrite(H+'logo-net.png',o); print(o.shape)
