#!/bin/sh
# usage : build.sh <dossier de travail>  (rendu complet : ~4 min)
set -e; W=$1
[ -f $W/done ] || { python3 render.py $W/A boucle; python3 render.py $W/B fin; }
python3 sfx.py boucle $W/boucle.wav; python3 sfx.py fin $W/fin.wav
rm -rf $W/l $W/f; mkdir $W/l $W/f
for i in $(seq 0 263); do j=$i; [ $i -gt 132 ] && j=$((264-i)); ln -s $W/A/$(printf %04d $j).png $W/l/$(printf %04d $i).png; done
for i in $(seq 0 299); do d=A; [ $i -gt 88 ] && d=B; ln -s $W/$d/$(printf %04d $i).png $W/f/$(printf %04d $i).png; done
enc(){ ffmpeg -v error -y -framerate 60 -i $W/$1/%04d.png -i $W/$2.wav -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:v libx264 -preset medium -crf 14 -c:a aac -b:a 256k -shortest -movflags +faststart $3; }
enc l boucle reel-logo-boucle.mp4 & enc f fin reel-logo-intro.mp4 & wait
