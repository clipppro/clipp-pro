#!/bin/bash
# Rendu complet : ./build.sh [dossier de travail]. Les images déjà calculées sont reprises. npm install une première fois.
# Si la vitrine change : node capture.js <vitrine préparée>, puis vider le dossier de travail et relancer.
set -e; cd "$(dirname "$0")"; D=${1:-travail}; mkdir -p "$D"; python3 son.py "$D/son.wav" & P=()
for k in 0 1 2 3; do node rendu.js "$D/im" $k 4 & P+=($!); done; for p in ${P[@]}; do wait $p; done; wait
NB=$(ls "$D/im" | cut -c1-5 | sort -u | wc -l); Q=$(((NB+3)/4))
P=(); for k in 0 1 2 3; do python3 post.py "$D/im" $((k*Q)) $((k*Q+Q>NB?NB:k*Q+Q)) "$D/p$k.mkv" & P+=($!); done; for p in ${P[@]}; do wait $p; done
for k in 0 1 2 3; do echo "file 'p$k.mkv'"; done > "$D/l.txt"
ffmpeg -v error -y -f concat -i "$D/l.txt" -i "$D/son.wav" -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -preset slow -crf 16 -maxrate 24M -bufsize 48M -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a aac -aac_coder fast -b:a 256k -movflags +faststart -shortest reel-modeles-v2-9x16.mp4
echo TERMINE
