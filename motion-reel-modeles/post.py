"""Étalonnage : flou de mouvement (moyenne des sous-images), halo lumineux, vignettage, grain. python3 post.py <dossier> <de> <à> <sortie.mkv>"""
import cv2,numpy as np,sys,os,subprocess
cv2.setNumThreads(1); D,a,b,o=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]
y,x=np.mgrid[0:1920,0:1080].astype(np.float32); vg=(1-.26*np.clip(((x-540)/900)**2+((y-900)/1350)**2,0,1.2))[...,None].astype(np.float32)
g=np.random.default_rng(3); GR=[cv2.GaussianBlur(g.standard_normal((1920,1080)).astype(np.float32),(0,0),.7)[...,None]*2.6 for _ in range(8)]
def lit(i):
    f=f'{D}/{i:05d}.jpg'
    if os.path.exists(f): return cv2.imread(f).astype(np.float32)
    return sum((cv2.imread(f'{D}/{i:05d}_{j}.jpg').astype(np.float32)/255)**2.2 for j in range(6)).__truediv__(6)**(1/2.2)*255
def etal(I,i):
    q=cv2.resize(I,(270,480),interpolation=cv2.INTER_AREA)/255; l=q.max(2,keepdims=True); q=q*np.clip((l-.72)/.28,0,1)**1.4
    B=cv2.GaussianBlur(q,(0,0),5)*.34+cv2.GaussianBlur(q,(0,0),20)*.34+cv2.GaussianBlur(q,(0,0),55)*.22; B=cv2.resize(B,(1080,1920),interpolation=cv2.INTER_CUBIC)*np.float32([.72,.88,1.08])
    v=I/255*vg; v=1-(1-v)*(1-np.clip(B,0,1)*.50); v=np.clip(v,0,1); v=v+.10*(v-.5)*4*v*(1-v)   # léger contraste
    return np.clip(v*255+GR[i%8]*.55,0,255).astype(np.uint8)
if __name__=='__main__':
    if o.endswith('.jpg'): cv2.imwrite(o,etal(cv2.imread(D).astype(np.float32),0),[1,93]); sys.exit()
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','1080x1920','-r','60','-i','-','-c:v','libx264','-preset','ultrafast','-qp','6','-pix_fmt','yuv444p',o],stdin=subprocess.PIPE)
    for i in range(a,b): p.stdin.write(etal(lit(i),i).tobytes())
    p.stdin.close(); sys.exit(p.wait())
