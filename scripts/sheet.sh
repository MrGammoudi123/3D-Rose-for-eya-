#!/bin/sh
# sheet.sh out.png cols height files...
FF=${FFMPEG:-/tmp/tools/node_modules/ffmpeg-static/ffmpeg}
out=$1; cols=$2; h=$3; shift 3
n=$#; inputs=""; filters=""; labels=""; i=0
for f in "$@"; do inputs="$inputs -i $f"; filters="$filters[$i:v]scale=-2:$h,pad=iw+8:ih+8:4:4:color=0x444444[v$i];"; labels="$labels[v$i]"; i=$((i+1)); done
rows=$(( (n + cols - 1) / cols )); layout=""; i=0
while [ $i -lt $n ]; do c=$((i%cols)); r=$((i/cols)); x=0; y=0; [ $c -gt 0 ] && x=$(seq -s+ 1 $c | sed "s/[0-9]*/w0/g"); [ $r -gt 0 ] && y=$(seq -s+ 1 $r | sed "s/[0-9]*/h0/g"); layout="$layout${layout:+|}${x}_${y}"; i=$((i+1)); done
$FF -v error -y $inputs -filter_complex "${filters}${labels}xstack=inputs=$n:layout=$layout:fill=black" -frames:v 1 $out
