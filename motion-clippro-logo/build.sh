#!/bin/bash
# Rendu complet : ./build.sh [dossier de travail]. REUSE=1 garde les images et sons déjà rendus.
set -e; cd "$(dirname "$0")"; D=${1:-/tmp/clippro}; mkdir -p "$D"
if [ -z "$REUSE" ]; then python3 render.py phantom "$D/cB"; python3 render.py horloge "$D/cA"; for m in horloge-boucle horloge-intro phantom-boucle phantom-intro; do python3 sfx.py $m "$D/$m.wav"; done; fi
enc(){ ffmpeg -v error -y -framerate 60 -i "$2" -i "$D/$1.wav" -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -preset slow -crf 14 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a aac -aac_coder fast -b:a 256k -shortest -movflags +faststart $1.mp4; }
seqd(){ rm -rf "$D/$1"; mkdir "$D/$1"; k=0; for r in $(seq $4); do for i in $(seq 0 $(($3-1))); do ln -s "$2/$(printf %04d $i).png" "$D/$1/$(printf %04d $k).png"; k=$((k+1)); done; done; }
A=$(realpath "$D/cA"); B=$(realpath "$D/cB")
seqd sA "$A" 324 1; seqd sB "$B" 128 3
enc horloge-boucle "$D/sA/%04d.png" & enc horloge-intro "$A/%04d.png" & wait
enc phantom-boucle "$D/sB/%04d.png" & enc phantom-intro "$B/%04d.png" & wait
