"""Moyenne des sous-images (flou de mouvement) et léger tramage contre les bandes de couleur : python3 moy.py <images> <de> <à> <sortie.mkv>"""
import sys,os,subprocess,numpy as np
from PIL import Image
D,a,b,o=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]; L=lambda f:np.asarray(Image.open(f).convert('RGB'),np.float32)
p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1080x1920','-r','60','-i','-','-c:v','libx264rgb','-crf','0','-preset','ultrafast',o],stdin=subprocess.PIPE); g=np.random.default_rng(a)
for i in range(a,b):
    f=f'{D}/{i:05d}'; x=L(f+'.jpg') if os.path.exists(f+'.jpg') else sum(L(f'{f}_{j}.jpg') for j in range(8))/8
    x=x+(g.random((1920,1080,1),np.float32)-g.random((1920,1080,1),np.float32))*.9; p.stdin.write(np.clip(x+.5,0,255).astype(np.uint8).tobytes())
p.stdin.close(); sys.exit(p.wait())
