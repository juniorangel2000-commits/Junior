#!/usr/bin/env bash
# Derive small textures from After Rain's existing source artwork (not external assets).
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/.." && pwd)"
out="$here/textures"
mkdir -p "$out"
atlas="$root/public/assets/visual/terrain/ground-materials.png"
cottage="$root/public/assets/visual/architecture/starter-cottage.png"
trees="$root/public/assets/visual/nature/reference-trees.png"
icons="$root/public/assets/ui/toolbar-icons.png"
for spec in grass:0:0 forest:1:0 meadow:2:0 path:0:1 soil:2:1 shore:0:2 moss:1:2 water:2:2; do
  IFS=: read -r name x y <<<"$spec"
  convert "$atlas" -crop "402x402+$((x*418+8))+$((y*418+8))" +repage -filter point -resize 96x96 "$out/$name.png"
done
convert "$cottage" -crop 180x190+815+270 +repage -filter point -resize 64x64! "$out/roof.png"
convert "$cottage" -crop 45x65+640+913 +repage -filter point -resize 32x48! "$out/wood.png"
convert "$cottage" -crop 35x32+435+710 +repage -filter point -resize 32x32! "$out/plaster.png"
convert "$trees" -crop 120x120+160+175 +repage -filter point -resize 64x64 "$out/leaves.png"
convert "$trees" -crop 120x120+160+841 +repage -filter point -resize 64x64 "$out/pine.png"
convert "$icons" -crop 418x418+0+0 +repage -trim +repage -filter point -resize 64x64 "$out/bag-icon.png"
authored="$root/public/assets/visual/architecture/authored-cottage.png"
convert "$authored" -crop 37x25+63+61 +repage -filter point -resize 64x48! "$out/straw.png"
convert "$authored" -crop 12x43+118+148 +repage -filter point -resize 24x64! "$out/cottage-door.png"
convert "$authored" -crop 35x18+56+177 +repage -filter point -resize 64x32! -gamma 1.8 "$out/cottage-stone.png"
convert "$authored" -crop 28x24+168+25 +repage -filter point -resize 48x48! "$out/chimney.png"
