#!/bin/sh
# Regenera todos los GLB de producto. Uso (desde LandingDefy-Anime/): sh tools/blender/build-all.sh [ruta/a/blender]
BLENDER="${1:-/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}"
OUT="$(cd assets/models && pwd -W 2>/dev/null || pwd)"
set -e
for m in fortigate:fortinet/fortigate-400f aruba:aruba/aruba-ap-cx nutanix:nutanix/nutanix-nx-2u4n veeam:veeam/veeam-replicacion; do
  script="${m%%:*}"; file="${m#*:}"
  mkdir -p "assets/models/$(dirname "$file")"
  "$BLENDER" -b --factory-startup --python "tools/blender/$script.py" -- "$OUT/$file.glb" 2>&1 | grep -E "^OK|Error|Traceback|line [0-9]+"
done
