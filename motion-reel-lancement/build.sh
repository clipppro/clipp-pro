#!/bin/bash
# ./build.sh [dossier] [variantes] : 1 = d'après le modèle « carte », 2 = d'après le modèle « appli ». Dépend de ../motion-reel-modeles.
cd "$(dirname "$0")"; D=${1:-travail}; mkdir -p $D; NOM=(x 1-carte 2-appli)
for v in ${2:-1 2}; do python3 son.py $v $D/s$v.wav || exit 1; P=(); for k in 0 1 2 3; do node rendu.js $v $D/i$v $k 4 & P+=($!); done; for p in ${P[@]}; do wait $p || exit 1; done
n=$(ls $D/i$v | cut -c1-5 | sort -u | wc -l); q=$(((n+3)/4)); P=(); for k in 0 1 2 3; do python3 moy.py $D/i$v $((k*q)) $((k*q+q>n?n:k*q+q)) $D/p$v$k.mkv & P+=($!); done; for p in ${P[@]}; do wait $p || exit 1; done
for k in 0 1 2 3; do echo "file 'p$v$k.mkv'"; done > $D/l$v.txt
C=0; [ $v = 1 ] && C=0.2 # la 1 démarre sans temps noir
ffmpeg -v error -y -f concat -i $D/l$v.txt -i $D/s$v.wav -ss $C -af afade=t=in:st=$C:d=0.01 -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -preset slow -crf 15 -maxrate 30M -bufsize 60M -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a aac -aac_coder fast -b:a 256k -movflags +faststart -shortest reel-canal-${NOM[v]}.mp4 || exit 1; echo "FAIT $v"; done; echo TERMINE
