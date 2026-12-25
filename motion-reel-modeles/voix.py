"""Voix off de synthèse (Kokoro, licence Apache 2.0, voix française ff_siwis). python3 voix.py <dossier des modèles>
Écrit voix/vXY.wav et voix/mots.json : le moment de chaque mot, pour les sous-titres."""
import sys,json,unicodedata,warnings,os; warnings.filterwarnings('ignore')
import numpy as np, onnxruntime as ort
from scipy.io import wavfile
from piper_tts.phonemize_espeak import EspeakPhonemizer
M=sys.argv[1]+'/kokoro-multi-lang-v1_0/'; O=os.path.dirname(os.path.abspath(__file__))+'/voix/'; SR=24000
tok={}
for l in open(M+'tokens.txt',encoding='utf8'): k,v=l.rstrip('\n').rsplit(' ',1); tok[k or ' ']=int(v)
V=np.fromfile(M+'voices.bin',np.float32).reshape(-1,510,1,256); s=ort.InferenceSession(M+'model.onnx'); ph=EspeakPhonemizer()
# (début en secondes, texte affiché). Les orthographes de prononciation sont dans DIT.
GAP=[.10,.22,.10,.30,.08,.06,.40,.05,.40,.08,.40,.08,.40,0]
T=[(.75,"Tu crées déjà du contenu ?"),(2.55,"Ajoute un revenu, sans tout gérer seule."),
(5.7,"Tu as ta page sur notre vitrine."),(9.35,"Ta photo, ta phrase, tes offres."),
(13.5,"Le client choisit, il paie, et sa demande arrive sur ton Telegram."),(18.3,"Tu acceptes ou tu refuses."),(20.55,"C'est toujours toi qui décides."),
(23.7,"Tu envoies ta photo ou ta vidéo au bot."),(27.1,"Il la transmet, sans montrer ton compte."),
(31.5,"Tu touches 30 % de chaque commande livrée."),(36.3,"Tu suis tes gains dans le bot, et ta part est virée chaque semaine."),
(41.4,"Tu as d'autres plateformes privées ?"),(44.2,"On monte tes vidéos et on t'aide à y amener du monde."),
(50.7,"Tu lis le contrat, tu poses tes questions, et tu choisis.")]
DIT={'Telegram':'Télégramme','bot':'bote','30':'trente','%':'pour cent'}
def phon(x):
    p=unicodedata.normalize('NFC',''.join(''.join(z) for z in ph.phonemize('fr',x))); p=unicodedata.normalize('NFD',p) if '\u0303' in tok else p
    return p.replace('-','').replace('syˌi','sɥˈi')
out=[]
t0=.30
for n,(_,x) in enumerate(T):
    mots=[m for m in x.split(' ')]; dit=[]
    for m in mots:
        c=m.rstrip('.,'); dit.append(DIT.get(c,c)+m[len(c):])
    p=phon(' '.join(dit)); ids=[tok[c] for c in p if c in tok]
    st=V[30][len(ids)]*.8+V[3][len(ids)]*.2
    y=s.run(None,{'tokens':np.array([[0]+ids+[0]],np.int64),'style':st.reshape(1,256),'speed':np.array([1.06],np.float32)})[0].ravel()
    a=abs(y); e=np.where(a>.02*a.max())[0]; y=np.r_[np.zeros(1800),y][max(0,e[0]):e[-1]+4200]; y=y[:-1700]; y[-1500:]*=np.linspace(1,0,1500)
    y=y/abs(y).max()*.9; wavfile.write(O+f'v{n:02d}.wav',SR,(y*32767).astype(np.int16)); D=len(y)/SR
    # calage : durée de chaque mot selon ses phonèmes, recalée sur les vrais silences aux virgules
    env=np.convolve(abs(y),np.ones(480)/480,'same'); q=env<.02; sil=[];i=0
    while i<len(q):
        if q[i]:
            j=i
            while j<len(q) and q[j]: j+=1
            if j-i>.09*SR and i>.2*SR and j<len(q)-.1*SR: sil.append((i/SR,j/SR))
            i=j
        else: i+=1
    seg=[[]]; 
    for k,m in enumerate(mots):
        seg[-1].append(k)
        if m.endswith(',') : seg.append([])
    w=[max(1.,len(phon(d).replace('ˈ','').replace('ˌ','').replace(' ',''))) for d in dit]
    nb=len(seg)-1; W=sum(w); A=.075; B=D-.10; cuts=[]; ac=0
    for g in seg[:-1]:
        ac+=sum(w[k] for k in g); c=A+(B-A)*ac/W; z=[u for u in sil if u not in cuts and abs((u[0]+u[1])/2-c)<.7]; cuts.append(min(z,key=lambda u:abs((u[0]+u[1])/2-c)) if z else (c,c))
    bo=[A]+[v for c in cuts for v in c]+[B]; r=[]
    for g,(a0,b0) in zip(seg,zip(bo[::2],bo[1::2])):
        tt=a0; ww=sum(w[k] for k in g)
        for k in g: d=(b0-a0)*w[k]/ww; r.append([mots[k],round(t0+tt,3),round(t0+tt+d,3)]); tt+=d
    out.append(dict(f=f'v{n:02d}.wav',t=t0,fin=round(t0+D,2),mots=r)); t1=t0; t0=t0+D+GAP[n]; print(n,round(t1,2),'->',round(t1+D,2),'silences',len(sil),'virgules',nb,x)
json.dump(out,open(O+'mots.json','w'),ensure_ascii=False,indent=0)

# ---- montage : correspondance entre le temps de la vidéo et le temps du film 3D (accélérations et ralentis)
from scipy.interpolate import PchipInterpolator
old=json.load(open(O+'mots-film.json')); N=lambda i,k:out[i]['mots'][k][1]; F=lambda i,k:old[i]['mots'][k][1]; D0=lambda i:out[i]['t']; D1=lambda i:out[i]['fin']-.08
fin=D1(13)+1.75
A=[(0,.25),(D0(0)+.1,.75),(D0(1),2.35),(D1(1),4.75),(D0(2)+.1,5.35),(D1(2),9.05),(N(3,0)+.05,F(3,0)),(N(3,2),F(3,2)),(N(3,4),F(3,4)),(D1(3)+.22,11.75),(D0(4)+.1,13.0),(N(4,3),F(4,3)),(N(4,9),F(4,9)),(D1(4),17.7),(N(5,1),F(5,1)),(N(5,4),F(5,4)),(D0(6)+.1,20.35),(D1(6),21.75),(D0(7),23.55),(D1(7),26.5),(N(8,3),F(8,3)),(D1(8),29.7),(D0(9),31.2),(D1(9),34.6),(N(10,4),36.9),(N(10,9),F(10,9)),(D1(10),39.7),(D0(11),41.2),(D1(11),43.4),(N(12,2),44.6),(D1(12),48.4),(D0(13),50.2),(D1(13),53.4),(fin,55.4)]
x,y=zip(*A); g=np.arange(0,fin+.05,1/240); json.dump(dict(dur=round(fin,3),pas=1/240,w=[round(float(q),5) for q in PchipInterpolator(x,y)(g)]),open(O+'montage.json','w')); print('durée',fin); print([(round(a,2),round(b,2),round((A[i+1][1]-b)/(A[i+1][0]-a),1)) for i,(a,b) in enumerate(A[:-1])])
