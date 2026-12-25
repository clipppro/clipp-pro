#!/bin/bash
# ./build.sh : calcule les 4 animations (5 soie, 6 relief, 3 vitre, 4 fond vert ; 1 et 2 : anciennes versions) (images reprises si déjà faites). Dépend de ../motion-reel-modeles (npm install, logo, polices).
cd "$(dirname "$0")"; D=${1:-travail}; mkdir -p $D
NOM=(x 1-battement 2-le-voile 3-vitre-embuee 4-fond-vert 1-soie 2-relief); BT="-colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv"
for v in ${2:-5 6 3 4}; do (python3 son.py $v $D/s$v.wav) & P=(); for k in 0 1 2 3; do node rendu.js $v $D/i$v $k 4 & P+=($!); done; for p in ${P[@]}; do wait $p || exit 1; done
n=$(ls $D/i$v | cut -c1-5 | sort -u | wc -l); q=$(((n+3)/4)); A="-c:a aac -aac_coder fast -b:a 256k -movflags +faststart -shortest"
if [ $v = 4 ]; then ffmpeg -v error -y -framerate 60 -i $D/i4/%05d.png -i $D/s4.wav -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -preset slow -crf 12 $BT $A rejoins-${NOM[v]}.mp4
else P=(); for k in 0 1 2 3; do python3 ../motion-reel-modeles/post.py $D/i$v $((k*q)) $((k*q+q>n?n:k*q+q)) $D/p$v$k.mkv & P+=($!); done; for p in ${P[@]}; do wait $p || exit 1; done
for k in 0 1 2 3; do echo "file 'p$v$k.mkv'"; done > $D/l$v.txt; ffmpeg -v error -y -f concat -i $D/l$v.txt -i $D/s$v.wav -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -preset slow -crf 15 -maxrate 30M -bufsize 60M $BT $A rejoins-${NOM[v]}.mp4; fi; echo "FAIT $v"; done; echo TERMINE
