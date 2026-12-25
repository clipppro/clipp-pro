#!/bin/bash
# ./build.sh [dossier]. Dépend de ../motion-reel-modeles et ../motion-reel-lancement ; photo.jpg est personnelle, jamais enregistrée dans le dépôt.
cd "$(dirname "$0")"; D=${1:-travail}; mkdir -p $D; python3 son.py 1 $D/s.wav || exit 1
P=(); for k in 0 1 2 3; do node rendu.js 1 $D/i $k 4 & P+=($!); done; for p in ${P[@]}; do wait $p || exit 1; done
n=$(ls $D/i | cut -c1-5 | sort -u | wc -l); q=$(((n+3)/4)); P=(); for k in 0 1 2 3; do python3 moy.py $D/i $((k*q)) $((k*q+q>n?n:k*q+q)) $D/p$k.mkv & P+=($!); done; for p in ${P[@]}; do wait $p || exit 1; done
for k in 0 1 2 3; do echo "file 'p$k.mkv'"; done > $D/l.txt
ffmpeg -v error -y -f concat -i $D/l.txt -i $D/s.wav -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -preset slow -crf 16 -maxrate 26M -bufsize 52M -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a aac -aac_coder fast -b:a 256k -movflags +faststart -shortest reel-photo.mp4 && echo TERMINE
