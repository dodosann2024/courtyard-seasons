#!/bin/sh
# Rebuild the Serengeti's Tripo animals from the owner's release files (either release, or both, in one folder):
#   gh release download serengeti-models-2026-12-05 -R dodosann2024/courtyard-seasons -D <dir>        giraffe, zebra
#   gh release download serengeti-models-lions-2026-12-05 -R dodosann2024/courtyard-seasons -D <dir>  lions
#   sh tools/glbpack/serengeti-pack.sh <dir>
# Each giraffe and zebra walk leaves one leg unkeyed (giraffe left hind, zebra left fore, also in the zebra's run):
# mirrorleg.mjs rebuilds it from the leg beside it. The lions come with all four legs keyed. Then serengeti.mjs makes the
# levels of detail and the shadow proxy, and ktx.mjs stores the textures as KTX2. Only the animals whose files are in <dir>
# are rebuilt.
# The buffalo: sh tools/glbpack/serengeti-pack.sh assets/models (their release files are kept there).
# The elephant (ser_elephant*.glb) came from the AnimalAnimator rig in round 6: serengeti.mjs + ktx.mjs, default levels.
set -e
IN=${1:?release dir}; T=$(mktemp -d); H=$(dirname "$0"); OUT=$H/../../assets/models
if [ -f "$IN/giraffe_v1.glb" ]; then
node "$H/mirrorleg.mjs" "$IN/giraffe_v1.glb" "$T/g.glb" --dst bone_33,bone_34,bone_35,bone_36,bone_37 \
  --src "tripo::1_Right_Limb_0,tripo::1_Right_Limb_1,tripo::1_Right_Limb_2,tripo::1_Right_Limb_3,tripo::1_Right_Limb_4" --ref "tripo::0_Left_Limb_0,tripo::0_Right_Limb_0"; fi
if [ -f "$IN/zebra_v1.glb" ]; then
node "$H/mirrorleg.mjs" "$IN/zebra_v1.glb" "$T/z.glb" --dst bone_6,bone_7,bone_8,bone_9 \
  --src "tripo::0_Left_Limb_0,tripo::0_Left_Limb_1,tripo::0_Left_Limb_2,tripo::0_Left_Limb_3" --ref "tripo::1_Left_Limb_0,tripo::0_Right_Limb_0"; fi
if [ -f "$IN/lion_male_v1.glb" ]; then cp "$IN/lion_male_v1.glb" "$T/lm.glb"; fi
if [ -f "$IN/lion_female_v1.glb" ]; then cp "$IN/lion_female_v1.glb" "$T/lf.glb"; fi
# the buffalo come rigged with stable bone names and all four legs keyed (docs/buffalo); the calf is drawn from the cow
if [ -f "$IN/buffalo_bull_v1.glb" ]; then cp "$IN/buffalo_bull_v1.glb" "$T/bb.glb"; fi
if [ -f "$IN/buffalo_cow_v1.glb" ]; then cp "$IN/buffalo_cow_v1.glb" "$T/bc.glb"; fi
# far level and proxy per animal, desktop then mobile: on a phone the whole herd stands at the far level in the overview
for s in "g giraffe 3200 1000 2000 700" "z zebra 2400 800 1500 560" "lm lion_male 2400 700 1150 430" "lf lion_female 2400 700 1150 430" "bb buffalo_bull 1800 500 1000 350" "bc buffalo_cow 1800 500 1000 350"; do set -- $s
  [ -f "$T/$1.glb" ] || continue
  node "$H/serengeti.mjs" "$T/$1.glb" "$T/$1.p.glb" --lod2 $3 --proxy $4 && node "$H/ktx.mjs" "$T/$1.p.glb" "$OUT/ser_$2.glb"
  node "$H/serengeti.mjs" "$T/$1.glb" "$T/$1_m.p.glb" --mobile --lod2 $5 --proxy $6 && node "$H/ktx.mjs" "$T/$1_m.p.glb" "$OUT/ser_$2_mobile.glb"
  ls -l "$OUT/ser_$2.glb" "$OUT/ser_$2_mobile.glb"; done
rm -rf "$T"
# the mid level between LOD1 and LOD2 (serlodm.mjs), desktop then mobile triangles; the elephant's too
for s in "elephant 7000 5000" "giraffe 6500 4500" "zebra 5500 4000" "lion_male 5000 3600" "lion_female 5000 3600" "buffalo_bull 5000 3500" "buffalo_cow 5000 3500"; do set -- $s
  for v in "" "_mobile"; do f="$OUT/ser_$1$v.glb"; [ -f "$f" ] || continue; n=$2; [ -n "$v" ] && n=$3
    node "$H/serlodm.mjs" "$f" "$f.tmp" $n && mv "$f.tmp" "$f"; done; done
# the far levels rebuilt from LOD0 to keep horns, ears and legs, each with a normal map baked from LOD0 (serfar.mjs)
for f in "$OUT"/ser_*.glb; do node "$H/serfar.mjs" "$f" "$f.tmp" && mv "$f.tmp" "$f"; done
