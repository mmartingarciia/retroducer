"""Piezas del reproductor, en milímetros, con las medidas de sus fichas.

Cada función devuelve la pieza con el frente hacia +Z. PENDING lista lo que
ninguna ficha dice y hay que medir con la pieza en la mano.
"""
import os
import Part
from FreeCAD import Matrix, Vector as V

HERE = os.path.dirname(os.path.abspath(__file__))

PENDING = [
    "T-Display: dónde cae la imagen dentro del vidrio (se supone centrada)",
    "Placa de 1,9\": alto total, lugar de la pantalla y del USB-C",
    "Lector microSD: alto del zócalo por separado (la ficha da 3,5 mm en total)",
    "Perilla: a elegir; el eje del EC11 hay que cortarlo",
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
    BUTTONS = [(3.45, -8.09), (3.29, 8.4)]  # centros

    @staticmethod
    def shape():
        s = Part.Shape()
        s.read(os.path.join(HERE, "vendor", "T-Display.step"))

        def is_header(b):
            return b.ZLength > 8.4 or b.ZMin < -5

        solids = [q for q in s.Solids if not is_header(q.BoundBox)]
        c = Part.makeCompound(solids)
        # El modelo mira hacia -Z y su largo va en Y.
        return c.transformGeometry(Matrix(0, 1, 0, 0, 1, 0, 0, 12.58, 0, 0, -1, 0))


class Ideaspark19:
    """ideaspark ESP32 1,9". Largo y ancho del manual no oficial; el alto está PENDIENTE.

    El alto supuesto suma pantalla (1,43), placa de 1,6 y módulo ESP32-WROOM-32 (3,1).
    """
    LENGTH, WIDTH = 63.8, 31.5
    LCD = (49.72, 25.8, 1.43)
    IMAGE = (42.72, 22.695)
    PCB, WROOM = 1.6, (25.5, 18.0, 3.1)
    LCD_TOP, BACK = 1.6 + 1.43, 3.1

    @classmethod
    def shape(cls):
        l, w, h = cls.LCD
        a, b, c = cls.WROOM
        return Part.makeCompound([
            box(0, -cls.WIDTH / 2, 0, cls.LENGTH, cls.WIDTH, cls.PCB),
            box((cls.LENGTH - l) / 2, -w / 2, cls.PCB, l, w, h),
            box(cls.LENGTH - a, -b / 2, -c, a, b, c),
        ])


class Encoder:
    """Alps EC11E vertical con clic (dibujo 5 de la hoja de datos). Z = 0 en la cara de donde sale el cuello."""
    BODY = (11.7, 12.0, 4.5)
    LUGS = 13.1
    PINS = 3.5
    NECK_D, NECK = 7.0, 7.0
    SHAFT_D, SHAFT = 6.0, 20.0
    TRAVEL = 0.5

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
    """Adafruit 4682. Plaqueta del plano oficial; alto total 3,5. La tarjeta sale hacia +X."""
    LENGTH, WIDTH, HEIGHT, PCB = 22.86, 25.4, 3.5, 1.6
    SOCKET = (6.73, 21.85, -6.99, 7.06)   # x desde, x hasta, y desde, y hasta
    CARD_Y, CARD_END = -1.2, 22.9          # centro de la tarjeta y hasta dónde llega puesta
    CARD = (15.0, 11.0, 1.0)

    @classmethod
    def shape(cls):
        x0, x1, y0, y1 = cls.SOCKET
        return Part.makeCompound([
            box(0, -cls.WIDTH / 2, 0, cls.LENGTH, cls.WIDTH, cls.PCB),
            box(x0, y0, cls.PCB, x1 - x0, y1 - y0, cls.HEIGHT - cls.PCB)])


class Charger:
    """Cargador TP4056 USB-C con protección (HW-373). El conector sale hacia -Y."""
    LENGTH, WIDTH, HEIGHT, PCB = 28.0, 17.0, 5.6, 1.6
    USB = (8.94, 7.3, 3.2)

    @classmethod
    def shape(cls):
        a, b, c = cls.USB
        return Part.makeCompound([box(0, 0, 0, cls.WIDTH, cls.LENGTH, cls.PCB),
                                  box((cls.WIDTH - a) / 2, -1, cls.PCB, a, b, c)])
