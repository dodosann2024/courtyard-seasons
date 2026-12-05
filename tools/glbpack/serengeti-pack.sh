#!/bin/sh
# Rebuild the Serengeti's giraffe and zebra from the owner's release files:
#   gh release download serengeti-models-2026-12-05 -R dodosann2024/courtyard-seasons -D <dir>
#   sh tools/glbpack/serengeti-pack.sh <dir>
# Each walk leaves one leg unkeyed (giraffe left hind, zebra left fore, also in the zebra's run): mirrorleg.mjs rebuilds it from
# the leg beside it. Then serengeti.mjs makes the levels of detail and the shadow proxy, and ktx.mjs stores the textures as KTX2.
# The elephant (ser_elephant*.glb) came from the AnimalAnimator rig in round 6: serengeti.mjs + ktx.mjs, default levels.
set -e
IN=${1:?release dir}; T=$(mktemp -d); H=$(dirname "$0"); OUT=$H/../../assets/models
node "$H/mirrorleg.mjs" "$IN/giraffe_v1.glb" "$T/g.glb" --dst bone_33,bone_34,bone_35,bone_36,bone_37 \
  --src "tripo::1_Right_Limb_0,tripo::1_Right_Limb_1,tripo::1_Right_Limb_2,tripo::1_Right_Limb_3,tripo::1_Right_Limb_4" --ref "tripo::0_Left_Limb_0,tripo::0_Right_Limb_0"
node "$H/mirrorleg.mjs" "$IN/zebra_v1.glb" "$T/z.glb" --dst bone_6,bone_7,bone_8,bone_9 \
  --src "tripo::0_Left_Limb_0,tripo::0_Left_Limb_1,tripo::0_Left_Limb_2,tripo::0_Left_Limb_3" --ref "tripo::1_Left_Limb_0,tripo::0_Right_Limb_0"
for s in "g giraffe --lod2 3200 --proxy 1000" "z zebra --lod2 2400 --proxy 800"; do set -- $s
  for m in "" --mobile; do sfx=${m:+_mobile}
    node "$H/serengeti.mjs" "$T/$1.glb" "$T/$1$sfx.p.glb" $m $3 $4 $5 $6 && node "$H/ktx.mjs" "$T/$1$sfx.p.glb" "$OUT/ser_$2$sfx.glb"; done; done
ls -l "$OUT"/ser_giraffe*.glb "$OUT"/ser_zebra*.glb; rm -rf "$T"
