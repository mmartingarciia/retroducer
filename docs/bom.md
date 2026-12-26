# Lista de compras del reproductor

Propuesta para un aparato que entre en una mano y suene por auriculares Bluetooth.
Precios sin envío, vistos el 26/12/2026: cambian seguido y conviene revisarlos antes de comprar.

## Elegido: pantalla de 1,14" y encoder con clic

**La placa es el ESP32.** La LilyGO T-Display es un ESP32 común que ya trae soldados la pantalla, el USB-C, el cargador de batería y dos botones. No hay que comprar otro ESP32.

| Pieza | Opción | Medidas | En Argentina (pesos) | Afuera (dólares) |
|---|---|---|---|---|
| ESP32 con pantalla | LilyGO T-Display, 1,14" color | 51,5 x 25 x 8,5 mm | 34.300 en [Tiendamia](https://tiendamia.com/ar/producto?amz=B099MPFJ9M), 42.000 a 47.000 en [Mercado Libre](https://articulo.mercadolibre.com.ar/MLA-1381350338-modulo-desarrollo-ttgo-lilygo-esp32-114p-usb-c-wifi-4mb-_JM) | 8 a 22, [AliExpress](https://www.aliexpress.us/item/2251832862647579.html); 21,90 en [Amazon](https://www.amazon.com/dp/B099MPFJ9M), vendida por LilyGO |
| Encoder con clic | EC11 vertical, **sin plaquita** (no el KY-040), con rosca M7 y tuerca | cuerpo 11,7 x 12 x 4,5 mm más pines; eje a cortar a 12 mm | 3.813 en [Todomicro](https://www.todomicro.com.ar/838-encoder-rotativo-20-pulsos-por-vuelta.html), 6.990 por dos en [Sistemsoft](https://www.sistemsoft.com.ar/electronica/sensor-digital-y-analogico/encoder-rotativo-ec11-c-pulsador-pack-x2-arduino-compatible), los dos con stock | sin cotizar |
| Perilla | Se imprime con la carcasa | 20 mm de diámetro | | |
| Módulo microSD | Uno chico que se alimente con 3,3 V | 25,4 x 22,8 x 3,5 mm (Adafruit 4682) | 3.940 en [Unibot](https://www.unibot.com.ar/productos/modulo-lector-de-tarjetas-microsd/), 7.050 en [Robopic-s](https://www.robopics.com.ar/modulos-arduino/modulo-lector-de-tarjeta-microsd): solo para probar en la mesa | **3,50, [Adafruit 4682](https://www.adafruit.com/product/4682)**, con stock: es la de la carcasa |
| Batería | LiPo 503450, 1000 mAh, **con protección** | 5 x 34 x 50 mm | 14.900 a 15.900 en [Mercado Libre](https://listado.mercadolibre.com.ar/bateria-3.7v-1000mah), 25.900 en [Todopilas](https://todopilas.com.ar/producto/ME1240) | 5 a 13, [AliExpress](https://www.aliexpress.us/item/2251832681008950.html) |
| Corte de la microSD | MOSFET canal P AO3401A, u otro que conduzca del todo con 2,5 V en el *gate*, y resistencia de 100 kΩ | 12 x 4 x 3 mm los dos en fila, con termocontraíble | desde unos 2.800 el paquete en [Mercado Libre](https://listado.mercadolibre.com.ar/ao3401) | centavos |
| Lector USB de microSD | Cualquiera USB 3.0, para cargar mucho junto desde la compu | | 8.800 a 20.000 en [Mercado Libre](https://listado.mercadolibre.com.ar/lector-micro-sd-usb-3.0) | |
| microSD | 32 GB de marca conocida. Sobra: las 33 horas de hoy ocuparían unos 8 GB | | 11.700 a 13.000 en [Unistore](https://unistore.com.ar/productos/memoria-micro-sd-32gb) | |
| Tornillos de la tapa | 2, M2 x 8, autorroscantes, cabeza fresada | | sin cotizar | |

Sin la microSD, los tornillos, la impresión ni los envíos, son entre **68.000 y 108.000 pesos** comprando acá.

Cómo entra todo en la carcasa: `design/build.sh` arma el modelo 3D con estas medidas (79,5 x 41,6 x 18,2 mm, más la perilla).

Abrí las páginas de Todomicro, Sistemsoft, Unibot, Robopic-s y Adafruit. Todos los demás precios, los de Mercado Libre y Tiendamia incluidos, salen de un buscador, sin abrir cada publicación: sirven de orientación. El de Tiendamia puede no incluir envío e impuestos.

## Antes de comprar

- **La placa tiene que ser la T-Display común, no la T-Display S3.** El S3 no tiene Bluetooth Classic, que es el que usan los auriculares.
- **Batería de 1000 mAh o más.** La placa carga a 500 mA, demasiado para una más chica.
- **Conector de la batería:** 2 pines, 1,25 mm. Revisar la polaridad antes de enchufarla, porque no todos los vendedores la cablean igual.
- **Módulo microSD:** los de Arduino que se consiguen acá traen un circuito para convertir de 5 V. Las tiendas dicen que andan con 3,3 V, pero no publican medidas ni qué circuito es. La carcasa está hecha para el Adafruit 4682.
- **Encoder de 20 pulsos:** es el que se consigue acá. El firmware está puesto para uno de 15 pulsos y 30 posiciones: con el de 20, probablemente haya que poner `CHANGES_PER_POSITION` en 4 en `Encoder.cpp`. El de Todomicro mide 15 x 12 mm: medirlo antes de imprimir.
- **T-Display sin las tiras de pines soldadas:** con los pines puestos no entra en la carcasa.

## Alternativas

| En lugar de | Opción | A favor | En contra |
|---|---|---|---|
| T-Display | [Adafruit Feather V2](https://www.adafruit.com/product/5400), 20 dólares, 52,3 x 22,8 x 7,2 mm | 2 MB de memoria extra (PSRAM), más holgado para FLAC | La pantalla se compra y se cablea aparte |
| Encoder | Rueda ANO de Adafruit ([5001](https://www.adafruit.com/product/5001)), 9 a 10 dólares, 34,4 mm de diámetro | Trae 5 botones y casi no sobresale | No la encontré acá; ocupa más |
| Pantalla de 1,14" | [ideaspark](https://www.mercadolibre.com.ar/ideaspark-placa-de-development-placa-esp32-16mb-integrate-with-19-pulgadas-st7789-170x320-wifibl-wireless-module-ch340-type-c-controller-for-arduino-micropython-pines-for-soldar/p/MLA47281179) de 1,9", 42.000 pesos | Pantalla casi tres veces más grande | Necesita cargador aparte: el aparato pasa de 79,5 a 97 mm |
| Pantalla de 1,14" | El LCD 16x2 que ya hay | Gratis | Solo la pantalla mide unos 80 x 36 x 12 mm |

M5StickC Plus2 trae todo en uno, pero el fabricante marca un kit con esa placa como discontinuado.

## Sin resolver

- **Carga por cable:** el USB-C de esta placa pasa por un conversor a puerto serie, así que no sería más rápido que el WiFi. Para cargar mucho de una vez, lo rápido es poner la microSD en la compu.
- **Memoria:** la T-Display no tiene PSRAM. Decodificar FLAC y mandar Bluetooth a la vez puede quedar justo. Plan B: que la compu convierta a WAV de 16 bits y 44,1 kHz, que no hay que decodificar (unos 10 MB por minuto, cerca de 50 horas en 32 GB).
- **Consumo apagado:** hay que medirlo en la placa. La cuenta está abajo.

## Consumo apagado

El aparato no tiene llave: duerme, y sigue gastando. Estimado con una batería de 1000 mAh llena:

| | Placa | Despertarse | microSD | Total | Dura |
|---|---|---|---|---|---|
| Como estaba antes | 0,35 mA | 2 mA | 0,25 mA | 2,6 mA | unos 16 días |
| Cambiando cómo se despierta | 0,35 mA | casi nada | 0,25 mA | 0,6 mA | unos 70 días |
| **Como quedó:** además, cortando la microSD | 0,35 mA | casi nada | casi nada | 0,35 mA | unos 4 meses |

- **Despertarse:** el firmware usaba `ext0`, que deja prendida una parte del chip. DONE.LAND le atribuye 2 mA y lo evita con `ext1`, que es el que usa ahora. ESP-IDF confirma que `ext1` gasta menos, sin dar el número. El botón usa la resistencia interna del chip: si en la placa se prende solo o no responde, va una de 100 kΩ entre el pin 32 y los 3,3 V.
- **microSD:** en reposo van de 0,09 a 0,75 mA según la tarjeta (Samsung Pro Endurance 0,09; SanDisk Ultra de 16 GB 0,25). En esa prueba, 7 de 9 tarjetas quedaban gastando de más hasta que se escribía un archivo, y el reproductor casi siempre solo lee.
- **Cortar la microSD:** el transistor va soldado en el cable de 3,3 V que va al módulo: *source* a los 3,3 V de la placa, *drain* al módulo y *gate* al pin 17. La resistencia va entre *gate* y *source*, y lo deja cortado mientras el chip duerme. En el modelo 3D hay lugar al lado del lector.
- **Sin el transistor también anda:** con el módulo directo a 3,3 V funciona igual, pero la tarjeta sigue gastando.

## Fuentes

- Pines y memoria de la placa: [repositorio de LilyGO](https://github.com/Xinyuan-LilyGO/TTGO-T-Display), [DONE.LAND](https://done.land/components/microcontroller/families/esp/esp32/developmentboards/esp32s/t-display/)
- Bluetooth de cada chip: [ESP-IDF](https://github.com/espressif/esp-idf/tree/master/components/soc)
- Formato que se manda a los auriculares: [ESP32-A2DP](https://github.com/pschatzmann/ESP32-A2DP)
- LCD 16x2: [DFRobot](https://wiki.dfrobot.com/DFR0557)
- Medidas del encoder: [hoja de datos Alps EC11](https://www.f5kav.fr/wp-content/uploads/simple-file-list/F5RCT/Realisations/Squirrely/Module-PLL/ALPS_EC11.pdf)
- Medidas de la rueda: [hoja de datos C&K TSWB](https://cdn-learn.adafruit.com/assets/assets/000/104/942/original/tsw.pdf)
- Consumo de la placa dormida: [DONE.LAND](https://done.land/components/microcontroller/families/esp/esp32/developmentboards/esp32s/t-display/programming/usingesphome/addingdeepsleep/)
- Consumo de nueve tarjetas en reposo: [Neurotech Hub](https://neurotechhub.wustl.edu/?p=1727)
- `ext0` y `ext1`: [ESP-IDF](https://docs.espressif.com/projects/esp-idf/en/stable/esp32/api-reference/system/sleep_modes.html)
- MOSFET: [hoja de datos AO3401A](https://aosmd.com/sites/default/files/res/data_sheets/AO3401A.pdf)
