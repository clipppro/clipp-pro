# essai.sh <variante> <sortie.jpg> t1 t2 ... : planche d'essai, 4 rendus en parallèle
V=$1; O=$2; shift 2; D=$(mktemp -d); a=("$@"); for k in 0 1 2 3; do l=(); for((i=k;i<${#a[@]};i+=4)); do l+=(${a[i]}); done; [ ${#l[@]} -gt 0 ] && node rendu.js $V $D t ${l[@]} & done; wait
python3 - $D $O <<'P'
import sys,glob
from PIL import Image
f=sorted(glob.glob(sys.argv[1]+'/t*.jpg')); o=Image.new('RGB',(8*276,((len(f)-1)//8+1)*486))
for i,g in enumerate(f): o.paste(Image.open(g).convert('RGB').resize((270,480)),(i%8*276,i//8*486))
o.save(sys.argv[2],quality=90)
P
