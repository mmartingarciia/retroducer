#!/bin/sh
# Genera el modelo en design/out, y las piezas para imprimir en design/imprimir. Necesita FreeCAD, y numpy y pillow para las vistas.
set -e
export DESIGN_DIR="$(cd "$(dirname "$0")" && pwd)"
STEP="$DESIGN_DIR/vendor/T-Display.step"
mkdir -p "$DESIGN_DIR/vendor" "$DESIGN_DIR/out" "$DESIGN_DIR/imprimir"
[ -f "$STEP" ] || curl -fL -o "$STEP" https://raw.githubusercontent.com/Xinyuan-LilyGO/TTGO-T-Display/master/3d_file/T-Display.step
freecadcmd "$DESIGN_DIR/case.py"
python3 "$DESIGN_DIR/render.py"
