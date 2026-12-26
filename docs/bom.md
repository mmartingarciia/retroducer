# Lista de compras del reproductor

Propuesta para un aparato que entre en una mano y suene por auriculares Bluetooth.
Precios sin envío, vistos el 26/12/2026: cambian seguido y conviene revisarlos antes de comprar.

## Lo que recomiendo comprar

**La placa es el ESP32.** La LilyGO T-Display es un ESP32 común que ya trae soldados la pantalla, el USB-C, el cargador de batería y dos botones. No hay que comprar otro ESP32.

| Pieza | Opción | Medidas | En Argentina (pesos) | Afuera (dólares) |
|---|---|---|---|---|
| ESP32 con pantalla | LilyGO T-Display, 1,14" color | 51,5 x 25 x 8,5 mm | 34.300 en [Tiendamia](https://tiendamia.com/ar/producto?amz=B099MPFJ9M), 42.000 a 47.000 en [Mercado Libre](https://articulo.mercadolibre.com.ar/MLA-1381350338-modulo-desarrollo-ttgo-lilygo-esp32-114p-usb-c-wifi-4mb-_JM) | 8 a 22, [AliExpress](https://www.aliexpress.us/item/2251832862647579.html) |
| Rueda con 5 botones | ANO de Adafruit (5001) | 34,4 mm de diámetro, 6 mm de alto más pines | No la encontré | 9 a 10, [Adafruit](https://www.adafruit.com/product/5001); 25, [eBay](https://www.ebay.com/itm/257131638652) |
| Módulo microSD | Uno chico que se alimente con 3,3 V | 25,4 x 22,8 x 3,5 mm (Adafruit 4682) | 7.050 en [Robopic-s](https://www.robopics.com.ar/modulos-arduino/modulo-lector-de-tarjeta-microsd), confirmar que ande con 3,3 V | 1 a 3,5, [Adafruit](https://www.adafruit.com/product/4682) |
| Batería | LiPo 503450, 1000 mAh, **con protección** | 5 x 34 x 50 mm | 14.900 a 15.900 en [Mercado Libre](https://listado.mercadolibre.com.ar/bateria-3.7v-1000mah), 25.900 en [Todopilas](https://todopilas.com.ar/producto/ME1240) | 5 a 13, [AliExpress](https://www.aliexpress.us/item/2251832681008950.html) |
| Lector USB de microSD | Cualquiera USB 3.0, para cargar mucho junto desde la compu | | 8.800 a 20.000 en [Mercado Libre](https://listado.mercadolibre.com.ar/lector-micro-sd-usb-3.0) | |
| microSD | 32 GB de marca conocida | | sin cotizar | |
| Llave de encendido | Deslizante, chica, en el cable de la batería | | sin cotizar | |

Sin la rueda, la microSD, la llave ni los envíos, son entre **65.000 y 100.000 pesos** comprando acá.

Los precios de Mercado Libre y Tiendamia salen de un buscador, no de abrir cada publicación: sirven de orientación. El de Tiendamia puede no incluir envío e impuestos.

## Antes de comprar

- **La placa tiene que ser la T-Display común, no la T-Display S3.** El S3 no tiene Bluetooth Classic, que es el que usan los auriculares.
- **Batería de 1000 mAh o más.** La placa carga a 500 mA, demasiado para una más chica.
- **Conector de la batería:** 2 pines, 1,25 mm. Revisar la polaridad antes de enchufarla, porque no todos los vendedores la cablean igual.
- **Módulo microSD:** muchos de los de Arduino piden 5 V, y con la batería el aparato no los tiene.
- **Rueda ANO:** a veces no hay stock. Pedir también su plaquita (5221), porque los pines son incómodos de soldar.

## Alternativas

| En lugar de | Opción | A favor | En contra |
|---|---|---|---|
| T-Display | [Adafruit Feather V2](https://www.adafruit.com/product/5400), 20 dólares, 52,3 x 22,8 x 7,2 mm | 2 MB de memoria extra (PSRAM), más holgado para FLAC | La pantalla se compra y se cablea aparte |
| Rueda ANO | Encoder EC11 o KY-040 con clic, 2.800 a 8.500 pesos en [Mercado Libre](https://listado.mercadolibre.com.ar/encoder-rotativo-pulsador) | Barato y fácil de conseguir | La perilla sobresale; faltan botones para anterior y siguiente |
| Pantalla de 1,14" | El LCD 16x2 que ya hay | Gratis | Solo la pantalla mide unos 80 x 36 x 12 mm |

M5StickC Plus2 trae todo en uno, pero el fabricante marca un kit con esa placa como discontinuado.

## Sin resolver

- **Carga por cable:** el USB-C de esta placa pasa por un conversor a puerto serie, así que no sería más rápido que el WiFi. Para cargar mucho de una vez, lo rápido es poner la microSD en la compu.
- **Memoria:** la T-Display no tiene PSRAM. Decodificar FLAC y mandar Bluetooth a la vez puede quedar justo. Plan B: que la compu convierta a WAV de 16 bits y 44,1 kHz, que no hay que decodificar (unos 10 MB por minuto, cerca de 50 horas en 32 GB).
- **Pines:** la pantalla ocupa 4, 5, 16, 18, 19 y 23. El firmware actual usa 5, 18, 19 y 23 para la SD y el 4 para un LED: hay que cambiarlos.

## Fuentes

- Pines y memoria de la placa: [repositorio de LilyGO](https://github.com/Xinyuan-LilyGO/TTGO-T-Display), [DONE.LAND](https://done.land/components/microcontroller/families/esp/esp32/developmentboards/esp32s/t-display/)
- Bluetooth de cada chip: [ESP-IDF](https://github.com/espressif/esp-idf/tree/master/components/soc)
- Formato que se manda a los auriculares: [ESP32-A2DP](https://github.com/pschatzmann/ESP32-A2DP)
- LCD 16x2: [DFRobot](https://wiki.dfrobot.com/DFR0557)
- Medidas de la rueda: [hoja de datos C&K TSWB](https://cdn-learn.adafruit.com/assets/assets/000/104/942/original/tsw.pdf)
