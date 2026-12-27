"""Arma la carcasa: frente, tapa atornillada y perilla. Pantalla a la izquierda, perilla a la derecha.

Uso: design/build.sh. Medidas en milímetros; Z = 0 es el dorso y el frente mira a +Z.
"""
import json
import os
import sys

HERE = os.environ["DESIGN_DIR"]
sys.path.insert(0, HERE)

import FreeCAD
import MeshPart
import Part
from FreeCAD import Vector as V
from parts import Battery, Encoder, MicroSD, PENDING, TDisplay, box

# Decisiones de diseño: se cambian acá.
WALL = 2.0
GAP = 0.3            # aire entre una pieza y la pared
BETWEEN = 0.5        # aire entre piezas
PLAY = 0.2           # juego entre partes impresas que encastran
CORNER = 8.0         # radio de las esquinas vistas de frente
EDGE = 3.0           # radio del borde del frente y del dorso
KNOB_D = 20.0
SHAFT_CUT = 12.0     # eje cortado: 7 de cuello + 5 para agarrar la perilla
KNOB_CAP = 0.8
RECESS_GAP, RECESS, RECESS_FLOOR = 1.0, 2.4, 1.8
BATTERY_SIDE = 1.8   # que la batería no toque la esquina redonda
SCREW_HOLE, SCREW_PASS, SCREW_HEAD = 1.6, 2.3, 4.0   # M2 autorroscante de cabeza fresada
BOSS_D, BOSS_X = 5.0, 70.0
TABS = [(12.0, 6.0), (23.6, 6.0)]                    # enganches de la tapa: y, ancho

# De atrás para adelante: tapa, lector, pines y cuerpo del encoder, piso del hueco de la perilla.
HEIGHT = Battery.SIZE[1] + 2 * (WALL + BATTERY_SIDE)
MID = HEIGHT / 2
ENC_FACE = WALL + MicroSD.HEIGHT + BETWEEN + Encoder.PINS + Encoder.BODY[2]
THICKNESS = ENC_FACE + RECESS_FLOOR + RECESS
FRONT = THICKNESS - WALL                              # cara de adentro del frente
RECESS_Z = THICKNESS - RECESS
X_BOARD, Z_BOARD = WALL + GAP, FRONT - 0.2 - TDisplay.USB_TOP
X_BATTERY = WALL + BATTERY_SIDE
X_SD = X_BATTERY + Battery.SIZE[0] + BETWEEN
LENGTH = X_SD + MicroSD.LENGTH + GAP + WALL
X_ENC = LENGTH - WALL - 1.5 - KNOB_D / 2 - RECESS_GAP
KNOB_TOP = ENC_FACE + SHAFT_CUT + KNOB_CAP


def cylinder(d, h, x, y, z):
    return Part.makeCylinder(d / 2, h, V(x, y, z))


def rounded(x, y, z, dx, dy, dz, r):
    b = box(x, y, z, dx, dy, dz)
    return b.makeFillet(r, [e for e in b.Edges if abs(e.BoundBox.ZLength - dz) < 1e-6])


def outside():
    b = rounded(0, 0, 0, LENGTH, HEIGHT, THICKNESS, CORNER)
    return b.makeFillet(EDGE, [e for e in b.Edges if e.BoundBox.ZLength < 1e-6])


def screws():
    y = WALL + BOSS_D / 2 - 0.2
    return [(BOSS_X, y), (BOSS_X, HEIGHT - y)]


def board_posts():
    """Cuatro topes en las puntas de la placa, contra el frente."""
    posts = []
    # Del lado del USB-C hay componentes a 11,3 mm del eje: ahí el tope es más angosto.
    for x0, x1, y0 in [(WALL, X_BOARD + 4, 11.5), (X_BOARD + 47.5, X_BOARD + TDisplay.LENGTH + 1.4, 10.3)]:
        for side in (-1, 1):
            y1 = TDisplay.WIDTH / 2 + 1.4
            y = MID + (y0 if side > 0 else -y1)
            posts.append(box(x0, y, Z_BOARD, x1 - x0, y1 - y0, FRONT - Z_BOARD + 0.5))
    seat = box(X_BOARD - PLAY, MID - TDisplay.WIDTH / 2 - PLAY, Z_BOARD - 1,
               TDisplay.LENGTH + 2 * PLAY, TDisplay.WIDTH + 2 * PLAY, 1 + TDisplay.PCB + 0.02)
    return [p.cut(seat) for p in posts]


def front_shell():
    outer = outside()
    s = outer.cut(rounded(WALL, WALL, 0, LENGTH - 2 * WALL, HEIGHT - 2 * WALL, FRONT, CORNER - WALL))
    s = s.cut(box(-1, -1, -1, LENGTH + 2, HEIGHT + 2, WALL + 1))
    r = KNOB_D / 2 + RECESS_GAP
    s = s.fuse(cylinder(2 * r + 3, THICKNESS - ENC_FACE, X_ENC, MID, ENC_FACE).common(outer))
    for x, y in screws():
        s = s.fuse(cylinder(BOSS_D, FRONT - WALL + 0.5, x, y, WALL))
    for post in board_posts():
        s = s.fuse(post)
    s = s.cut(cylinder(2 * r, RECESS + 1, X_ENC, MID, RECESS_Z))
    s = s.cut(cylinder(Encoder.NECK_D + 2 * PLAY, 20, X_ENC, MID, ENC_FACE - 1))
    for x, y in screws():
        s = s.cut(cylinder(SCREW_HOLE, 9, x, y, WALL - 1))
    for y, w in TABS:
        s = s.cut(box(0.8, y - 0.3, 3.35, WALL, w + 0.6, 1.55))

    cx, cy = X_BOARD + sum(TDisplay.GLASS[:2]) / 2, MID + TDisplay.GLASS_Y
    w, h = TDisplay.IMAGE[0] + 1, TDisplay.IMAGE[1] + 1
    s = s.cut(rounded(cx - w / 2, cy - h / 2, FRONT - 1, w, h, WALL + 3, 1.0))
    usb_z = Z_BOARD + (TDisplay.USB_BOTTOM + TDisplay.USB_TOP) / 2
    s = s.cut(box(-1, MID - 0.04 - 4.8, usb_z - 1.95, WALL + 1.5, 9.6, 3.9))
    bx, by = TDisplay.BOOT
    return s.cut(cylinder(2.0, WALL + 2, X_BOARD + bx, MID + by, FRONT - 1))


def back_lid():
    s = outside().common(box(-1, -1, -1, LENGTH + 2, HEIGHT + 2, WALL + 1))
    lip, x = 1.2, WALL + 0.15
    s = s.fuse(box(x, 10, WALL - 0.5, lip, HEIGHT - 20, 3.2))
    for y in (x, HEIGHT - x - lip):
        s = s.fuse(box(10, y, WALL - 0.5, 52, lip, 2.0))
    for y, w in TABS:
        s = s.fuse(box(1.0, y, 3.5, 1.5, w, 1.2))
    for hx, hy in MicroSD.HOLES:
        s = s.fuse(cylinder(MicroSD.HOLE_D - 0.3, 2.7, X_SD + hx, MID + hy, WALL - 0.5))
    # Hueco para las soldaduras de los cables del lector
    s = s.cut(box(X_SD + MicroSD.HEADER_X - 1.5, MID - 12, WALL - 1, 3, 24, 3))
    for x, y in screws():
        s = s.cut(cylinder(SCREW_PASS, WALL + 2, x, y, -1))
        depth = (SCREW_HEAD - SCREW_PASS) / 2
        s = s.cut(Part.makeCone(SCREW_HEAD / 2, SCREW_PASS / 2, depth, V(x, y, 0)))
    return s


def knob():
    bottom = RECESS_Z + Encoder.TRAVEL + 0.3
    k = cylinder(KNOB_D, KNOB_TOP - bottom, X_ENC, MID, bottom)
    k = k.makeFillet(1.2, [e for e in k.Edges if e.BoundBox.ZMin > KNOB_TOP - 1e-6])
    # Hueca abajo: tapa la tuerca y deja lugar para el recorrido del clic
    neck_top = ENC_FACE + Encoder.NECK + Encoder.TRAVEL + 0.3
    k = k.cut(cylinder(13.6, neck_top - bottom, X_ENC, MID, bottom))
    return k.cut(cylinder(Encoder.SHAFT_D, SHAFT_CUT, X_ENC, MID, ENC_FACE))


def build():
    return {
        "carcasa": front_shell(),
        "tapa": back_lid(),
        "perilla": knob(),
        "placa": TDisplay.shape().translated(V(X_BOARD, MID, Z_BOARD)),
        "bateria": Battery.shape().translated(V(X_BATTERY, MID, WALL + BETWEEN)),
        "lector_sd": MicroSD.shape().translated(V(X_SD, MID, WALL)),
        "encoder": Encoder.shape(SHAFT_CUT).translated(V(X_ENC, MID, ENC_FACE)),
        "tuerca": Encoder.nut().translated(V(X_ENC, MID, RECESS_Z)),
    }


def shared_volume(a, b):
    return sum(p.common(q).Volume for p in a.Solids for q in b.Solids if p.BoundBox.intersect(q.BoundBox))


def clashes(parts):
    names = list(parts)
    pairs = [(a, b, round(shared_volume(parts[a], parts[b]), 2)) for i, a in enumerate(names) for b in names[i + 1:]]
    return [p for p in pairs if p[2] > 0.01]


def lid_opening(parts):
    """La tapa se abre girando sobre el borde de los enganches, con la batería y el lector encima."""
    moving = Part.makeCompound([parts[n] for n in ("tapa", "bateria", "lector_sd")])
    fixed = Part.makeCompound([parts[n] for n in ("carcasa", "placa", "encoder")])
    result = {}
    for angle in (1, 2, 4, 7):
        m = moving.copy()
        m.rotate(V(0, 0, WALL), V(0, 1, 0), angle)
        result[angle] = round(shared_volume(m, fixed), 2)
    return result


COLORS = {"carcasa": (107, 29, 20), "tapa": (150, 58, 40), "placa": (58, 74, 52), "bateria": (225, 164, 43),
          "lector_sd": (196, 73, 31), "encoder": (170, 170, 170), "tuerca": (120, 120, 120), "perilla": (247, 228, 178)}
PRINTED = ("carcasa", "tapa", "perilla")
STL_ERROR = 0.02     # mm que se puede apartar de la curva: menos de lo que nota una impresora


def export(parts):
    out = os.path.join(HERE, "out")
    doc = FreeCAD.newDocument("reproductor")
    for name, shape in parts.items():
        doc.addObject("Part::Feature", name).Shape = shape
    doc.saveAs(os.path.join(out, "reproductor.FCStd"))
    # Lo que se manda a imprimir va al repositorio
    to_print = os.path.join(HERE, "imprimir")
    for name in PRINTED:
        step = os.path.join(to_print, name + ".step")
        parts[name].exportStep(step)
        # Desde el STEP: directo de la pieza, la malla de la carcasa queda con una costura abierta
        mesh = MeshPart.meshFromShape(Shape=Part.read(step), LinearDeflection=STL_ERROR, AngularDeflection=0.2)
        closed = mesh.isSolid() and not mesh.hasNonManifolds()
        print(name, "malla cerrada:", closed)
        if not closed:
            raise RuntimeError(f"{name}.stl no se puede imprimir: la malla quedó abierta")
        mesh.write(os.path.join(to_print, name + ".stl"))
    meshes = {}
    for name, shape in parts.items():
        solids = [s for s in shape.Solids if name != "placa" or s.BoundBox.DiagonalLength > 2.5]
        verts, tris, edges = [], [], []
        for s in solids:
            v, t = s.tessellate(0.15)
            tris += [[a + len(verts) for a in f] for f in t]
            verts += [[p.x, p.y, p.z] for p in v]
            for e in s.Edges:
                if e.Length > 0.8:
                    n = 2 if isinstance(e.Curve, (Part.Line, Part.LineSegment)) else 20
                    edges.append([[p.x, p.y, p.z] for p in e.discretize(n)])
        meshes[name] = dict(v=verts, t=tris, e=edges, c=COLORS[name])
    size = dict(largo=LENGTH, alto=HEIGHT, grosor=THICKNESS)
    json.dump(dict(size=size, meshes=meshes), open(os.path.join(out, "reproductor.json"), "w"))


parts = build()
print(f"Tamaño: {LENGTH:.1f} x {HEIGHT:.1f} x {THICKNESS:.1f}, la perilla sobresale {KNOB_TOP - THICKNESS:.1f}")
for name in PRINTED:
    print(name, "valida:", parts[name].isValid(), "- partes sueltas:", len(parts[name].Solids))
print("Choques:", clashes(parts) or "ninguno")
print("Al abrir la tapa (grados: mm3 que se tocan):", lid_opening(parts))
export(parts)
print("Pendiente de medir:", *PENDING, sep="\n - ")
