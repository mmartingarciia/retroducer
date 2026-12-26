"""Piezas del reproductor, en milímetros, con las medidas de sus fichas.

Cada función devuelve la pieza con el frente hacia +Z. PENDING lista lo que
ninguna ficha dice y hay que medir con la pieza en la mano.
"""
import math
import os
import Part
from FreeCAD import Matrix, Vector as V

HERE = os.path.dirname(os.path.abspath(__file__))

PENDING = [
    "T-Display: dónde cae la imagen dentro del vidrio (se supone centrada)",
    "Lector microSD: alto del zócalo por separado (la ficha da 3,5 mm en total)",
    "Encoder: que el cuello traiga rosca M7 y tuerca; el eje hay que cortarlo",
]


def box(x, y, z, dx, dy, dz):
    return Part.makeBox(dx, dy, dz, V(x, y, z))


class TDisplay:
    """LilyGO T-Display, del modelo 3D oficial, sin las tiras de pines.

    X = largo desde el borde del USB-C, Y = ancho centrado, Z = 0 en la cara de atrás de la placa.
    """
    LENGTH, WIDTH = 51.48, 25.16
    USB_OVERHANG = 1.36
    USB_WIDTH, USB_BOTTOM, USB_TOP = 8.94, 1.02, 4.27
    LCD_TOP, BACK = 2.58, 3.4
    GLASS = (10.65, 42.65, 17.6)          # desde, hasta, ancho
    GLASS_Y = -0.06                       # centro respecto del eje de la placa
    IMAGE = (24.912, 14.864)
    BOOT = (3.29, 8.4)                    # GPIO0, el de programar
    PCB = 1.01

    @staticmethod
    def shape():
        cache = os.path.join(HERE, "vendor", "T-Display.brep")   # leer el STEP tarda medio minuto
        s = Part.Shape()
        if os.path.exists(cache):
            s.read(cache)
            return s
        s.read(os.path.join(HERE, "vendor", "T-Display.step"))

        def is_header(b):
            return b.ZLength > 8.4 or b.ZMin < -5

        # El modelo mira hacia -Z y su largo va en Y.
        c = Part.makeCompound([q for q in s.Solids if not is_header(q.BoundBox)])
        c = c.transformGeometry(Matrix(0, 1, 0, 0, 1, 0, 0, 12.58, 0, 0, -1, 0))
        c.exportBrep(cache)
        return c


class Encoder:
    """Alps EC11E vertical con clic (dibujo 5 de la hoja de datos). Z = 0 en la cara de donde sale el cuello."""
    BODY = (11.7, 12.0, 4.5)
    LUGS = 13.1
    PINS = 3.5
    NECK_D, NECK = 7.0, 7.0
    SHAFT_D, SHAFT = 6.0, 20.0
    TRAVEL = 0.5
    NUT, NUT_H = 11.0, 2.0                # hexagonal M7x0,75, entre caras
    WASHER_D, WASHER_H = 12.0, 0.5

    @classmethod
    def nut(cls):
        """Arandela y tuerca, apoyadas en Z = 0."""
        r = cls.NUT / 2 / math.cos(math.radians(30))
        points = [V(r * math.cos(math.radians(a)), r * math.sin(math.radians(a)), cls.WASHER_H)
                  for a in range(0, 361, 60)]
        hexagon = Part.Face(Part.makePolygon(points)).extrude(V(0, 0, cls.NUT_H))
        s = Part.makeCylinder(cls.WASHER_D / 2, cls.WASHER_H).fuse(hexagon)
        return s.cut(Part.makeCylinder(cls.NECK_D / 2, 10, V(0, 0, -1)))

    @classmethod
    def shape(cls, shaft=SHAFT):
        x, y, z = cls.BODY
        s = [box(-x / 2, -y / 2, -z, x, y, z),
             Part.makeCylinder(cls.NECK_D / 2, cls.NECK),
             Part.makeCylinder(cls.SHAFT_D / 2, shaft)]
        for px, py in [(-2.5, -7.5), (0, -7.5), (2.5, -7.5), (-2.5, 7), (2.5, 7)]:
            s.append(box(px - .5, min(py, 0), -z - cls.PINS, 1, .5, cls.PINS + 2) if py < 0
                     else box(px - .5, py - .5, -z - cls.PINS, 1, .5, cls.PINS + 2))
        for side in (-1, 1):
            s.append(box(side * cls.LUGS / 2 - (.7 if side > 0 else 0), -1.3, -z - cls.PINS, .7, 2.6, cls.PINS + 2))
        return Part.makeCompound(s)


class Battery:
    """LiPo 503450 de 1000 mAh."""
    SIZE = (50.0, 34.0, 5.0)

    @classmethod
    def shape(cls):
        x, y, z = cls.SIZE
        return box(0, -y / 2, 0, x, y, z)


class MicroSD:
    """Adafruit 4682. Plaqueta del plano oficial; alto total 3,5. La tarjeta entra desde +X."""
    LENGTH, WIDTH, HEIGHT, PCB = 22.86, 25.4, 3.5, 1.6
    SOCKET = (6.73, 21.85, -6.99, 7.06)   # x desde, x hasta, y desde, y hasta
    HOLES, HOLE_D = [(20.32, 10.16), (20.32, -10.16)], 2.5
    HEADER_X = 2.54                        # fila donde se sueldan los cables

    @classmethod
    def shape(cls):
        x0, x1, y0, y1 = cls.SOCKET
        pcb = box(0, -cls.WIDTH / 2, 0, cls.LENGTH, cls.WIDTH, cls.PCB)
        for x, y in cls.HOLES:
            pcb = pcb.cut(Part.makeCylinder(cls.HOLE_D / 2, 5, V(x, y, -1)))
        return Part.makeCompound([
            pcb,
            box(x0, y0, cls.PCB, x1 - x0, y1 - y0, cls.HEIGHT - cls.PCB)])
