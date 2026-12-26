#!/bin/sh
# Genera los modelos en design/out. Necesita FreeCAD, y numpy y pillow para las vistas.
set -e
export DESIGN_DIR="$(cd "$(dirname "$0")" && pwd)"
STEP="$DESIGN_DIR/vendor/T-Display.step"
mkdir -p "$DESIGN_DIR/vendor" "$DESIGN_DIR/out"
[ -f "$STEP" ] || curl -fL -o "$STEP" https://raw.githubusercontent.com/Xinyuan-LilyGO/TTGO-T-Display/master/3d_file/T-Display.step
ONLY=c-114 freecadcmd "$DESIGN_DIR/case.py" & small=$!
ONLY=c-19 freecadcmd "$DESIGN_DIR/case.py" & big=$!
wait $small
wait $big
python3 "$DESIGN_DIR/render.py"
