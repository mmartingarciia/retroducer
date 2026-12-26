"""Arma la opción C (pantalla a la izquierda, perilla a la derecha) con dos pantallas.

Uso: design/build.sh. Medidas en milímetros; Z = 0 es el dorso y el frente mira a +Z.
"""
import json
import os
import sys

HERE = os.environ["DESIGN_DIR"]
sys.path.insert(0, HERE)

import FreeCAD
import Part
from FreeCAD import Vector as V
from parts import (Battery, Charger, Encoder, Ideaspark19, MicroSD, PENDING, TDisplay, box)

# Decisiones de diseño: se cambian acá.
WALL = 2.0
GAP = 0.3            # aire entre una pieza y la pared
BETWEEN = 0.5        # aire entre piezas
CORNER = 8.0         # radio de las esquinas vistas de frente
EDGE = 3.0           # radio del borde del frente y del dorso
KNOB_D, KNOB_H = 20.0, 0.0   # el alto sale de la cuenta
SHAFT_CUT = 12.0     # eje cortado: 7 de cuello + 5 para agarrar la perilla
KNOB_CAP = 0.8
RECESS_GAP, RECESS = 1.0, 2.4
HEIGHT = Battery.SIZE[1] + 2 * (WALL + 1.8)   # 1,8: que la batería no toque la esquina redonda


def rounded(x, y, z, dx, dy, dz, r):
    b = box(x, y, z, dx, dy, dz)
    return b.makeFillet(r, [e for e in b.Edges if abs(e.BoundBox.ZLength - dz) < 1e-6])


def layout(big_screen):
    board = Ideaspark19 if big_screen else TDisplay
    mid = HEIGHT / 2
    z_sd = WALL
    sd_top = z_sd + MicroSD.HEIGHT
    # De atrás para adelante: lector, pines y cuerpo del encoder, piso del hueco de la perilla.
    enc_face = sd_top + BETWEEN + Encoder.PINS + Encoder.BODY[2]
    thickness = max(18.0, enc_face + 1.8 + RECESS)
    inner_front = thickness - WALL

    front_most = Ideaspark19.LCD_TOP if big_screen else TDisplay.USB_TOP
    z_board = inner_front - 0.2 - front_most
    # La placa grande es más ancha y tocaría la esquina redonda.
    x_board = WALL + (1.0 if big_screen else GAP)

    parts = {}
    x_batt = WALL + 1.8
    z_batt = WALL + BETWEEN
    parts["bateria"] = Battery.shape().translated(V(x_batt, mid, z_batt))
    x = x_batt + Battery.SIZE[0] + BETWEEN
    x_charger = None
    if big_screen:
        x_charger = x
        parts["cargador"] = Charger.shape().translated(V(x, WALL + 1.1, WALL))
        x += Charger.WIDTH + BETWEEN
    x_sd = x
    parts["lector_sd"] = MicroSD.shape().translated(V(x_sd, mid, z_sd))
    length = x_sd + MicroSD.LENGTH + GAP + WALL

    parts["placa"] = board.shape().transformGeometry(FreeCAD.Matrix()).translated(V(x_board, mid, z_board))
    x_enc = length - WALL - 1.5 - KNOB_D / 2 - RECESS_GAP
    parts["encoder"] = Encoder.shape(SHAFT_CUT).translated(V(x_enc, mid, enc_face))

    # Perilla: hueca abajo para el cuello, con lugar para el recorrido del clic.
    recess_floor = thickness - RECESS
    knob_bottom = recess_floor + Encoder.TRAVEL + 0.3
    knob_top = enc_face + SHAFT_CUT + KNOB_CAP
    neck_top = enc_face + Encoder.NECK + Encoder.TRAVEL + 0.3
    knob = Part.makeCylinder(KNOB_D / 2, knob_top - knob_bottom, V(x_enc, mid, knob_bottom))
    knob = knob.makeFillet(1.2, [e for e in knob.Edges if abs(e.BoundBox.ZMax - knob_top) < 1e-6 and e.BoundBox.ZLength < 1e-6])
    knob = knob.cut(Part.makeCylinder(4.2, neck_top - knob_bottom, V(x_enc, mid, knob_bottom)))
    knob = knob.cut(Part.makeCylinder(Encoder.SHAFT_D / 2, SHAFT_CUT, V(x_enc, mid, enc_face)))
    parts["perilla"] = knob

    # Carcasa
    outer = rounded(0, 0, 0, length, HEIGHT, thickness, CORNER)
    outer = outer.makeFillet(EDGE, [e for e in outer.Edges if e.BoundBox.ZLength < 1e-6])
    inner = rounded(WALL, WALL, WALL, length - 2 * WALL, HEIGHT - 2 * WALL, inner_front - WALL, CORNER - WALL)
    case = outer.cut(inner)
    r = KNOB_D / 2 + RECESS_GAP
    boss = Part.makeCylinder(r + 1.5, thickness - enc_face - 0.01, V(x_enc, mid, enc_face)).common(outer)
    case = case.fuse(boss)
    case = case.cut(Part.makeCylinder(r, RECESS + 1, V(x_enc, mid, recess_floor)))
    case = case.cut(Part.makeCylinder(Encoder.NECK_D / 2 + 0.2, 20, V(x_enc, mid, enc_face - 1)))

    # Ventana de la pantalla
    if big_screen:
        cx, cy = x_board + board.LENGTH / 2, mid
    else:
        cx, cy = x_board + sum(board.GLASS[:2]) / 2, mid + board.GLASS_Y
    iw, ih = board.IMAGE[0] + 1, board.IMAGE[1] + 1
    case = case.cut(rounded(cx - iw / 2, cy - ih / 2, inner_front - 1, iw, ih, WALL + 3, 1.0))

    # Agujeros: USB-C, tarjeta, botones
    def usb_hole(center, axis):
        w, h = 9.6, 3.9
        x, y, z = center
        if axis == "x":
            return box(-1, y - w / 2, z - h / 2, WALL + 1.5, w, h)
        return box(x - w / 2, -1, z - h / 2, w, WALL + 1.5, h)

    if big_screen:
        case = case.cut(usb_hole((x_charger + Charger.WIDTH / 2, 0, WALL + Charger.PCB + 1.6), "y"))
    else:
        case = case.cut(usb_hole((0, mid - 0.04, z_board + (board.USB_BOTTOM + board.USB_TOP) / 2), "x"))
        for bx, by in board.BUTTONS:
            case = case.cut(Part.makeCylinder(1.5, WALL + 2, V(x_board + bx, mid + by, inner_front - 1)))
    cy = mid + MicroSD.CARD_Y
    case = case.cut(box(length - WALL - 1, cy - 6, z_sd + MicroSD.PCB, WALL + 2, 12, MicroSD.HEIGHT - MicroSD.PCB))
    parts["carcasa"] = case
    return parts, dict(largo=length, alto=HEIGHT, grosor=thickness, perilla_sobresale=knob_top - thickness,
                       vidrio_a_frente=thickness - z_board - board.LCD_TOP)


def clashes(parts):
    """Todo par de piezas que comparte volumen. Se salta eje y perilla, que van encastrados."""
    names, found = list(parts), []
    for i, a in enumerate(names):
        for b in names[i + 1:]:
            A, B = parts[a], parts[b]
            if not A.BoundBox.intersect(B.BoundBox):
                continue
            total = 0.0
            for p in A.Solids:
                for q in B.Solids:
                    if p.BoundBox.intersect(q.BoundBox):
                        total += p.common(q).Volume
            if total > 0.01:
                found.append((a, b, round(total, 2)))
    return found


COLORS = {"carcasa": (107, 29, 20), "placa": (58, 74, 52), "bateria": (225, 164, 43), "lector_sd": (196, 73, 31),
          "encoder": (170, 170, 170), "perilla": (247, 228, 178), "cargador": (70, 110, 150)}


def export(name, parts, size):
    out = os.path.join(HERE, "out")
    doc = FreeCAD.newDocument(name)
    for part, shape in parts.items():
        doc.addObject("Part::Feature", part).Shape = shape
    doc.saveAs(os.path.join(out, name + ".FCStd"))
    Part.makeCompound([parts["carcasa"], parts["perilla"]]).exportStep(os.path.join(out, name + "-carcasa.step"))
    meshes = {}
    for part, shape in parts.items():
        solids = [s for s in shape.Solids if part != "placa" or s.BoundBox.DiagonalLength > 2.5]
        verts, tris, edges = [], [], []
        for s in solids:
            v, t = s.tessellate(0.15)
            tris += [[a + len(verts) for a in f] for f in t]
            verts += [[p.x, p.y, p.z] for p in v]
            for e in s.Edges:
                if e.Length > 0.8:
                    n = 2 if isinstance(e.Curve, (Part.Line, Part.LineSegment)) else 20
                    edges.append([[p.x, p.y, p.z] for p in e.discretize(n)])
        meshes[part] = dict(v=verts, t=tris, e=edges, c=COLORS[part])
    json.dump(dict(size=size, meshes=meshes), open(os.path.join(out, name + ".json"), "w"))


for name, big in [("c-114", False), ("c-19", True)]:
    if os.environ.get("ONLY", name) != name:
        continue
    parts, size = layout(big)
    print("==", name, {k: round(v, 1) for k, v in size.items()})
    print("   carcasa valida:", parts["carcasa"].isValid(), "solidos:", len(parts["carcasa"].Solids))
    print("   choques:", clashes(parts) or "ninguno")
    export(name, parts, size)
if os.environ.get("ONLY") != "c-19":
    print("Pendiente de medir:", *PENDING, sep="\n - ")
