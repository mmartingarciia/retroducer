# 🎵 Retroducer

Reproductor de música de bolsillo basado en un **ESP32**, que suena sin internet por auriculares Bluetooth. La música se elige y se pasa desde una aplicación web que corre en la compu.

| Parte | Qué hace | Estado |
|---|---|---|
| `webapp/` | Biblioteca, reproductor y vista del dispositivo (Angular 21, Tailwind) | Funciona |
| `backend/` | Lee los FLAC, los sirve y los pasa al aparato (Node, Express) | Funciona |
| `microcontroller/` | Firmware del ESP32 (C++, PlatformIO) | En camino: recibe música, la manda a los auriculares y tiene menú; sin probar en la placa |
| `design/` | Modelo 3D de la carcasa, y las piezas para imprimir | Falta medir los componentes antes de imprimir |
| `docs/bom.md` | Lista de compras y decisiones de hardware | |

## Cómo levantarlo

Hace falta **Node 22.9 o más nuevo** y **ffmpeg**, que convierte los temas para el aparato.

1. Configurar el back:

   ```bash
   cp backend/.env.example backend/.env
   ```

   | Variable | Qué es |
   |---|---|
   | `LIBRARY_ROOT` | Carpeta de la música |
   | `DEVICE_URL` | Dirección del aparato. Para probar sin él: `http://localhost:4300` |
   | `PORT` | Puerto del back. La web espera el 3000 |

2. Instalar las dependencias:

   ```bash
   npm --prefix backend install
   ```

   ```bash
   npm --prefix webapp install
   ```

3. Compilar la web y levantar el back, que también la sirve:

   ```bash
   npm --prefix webapp run build
   ```

   ```bash
   npm --prefix backend start
   ```

4. Entrar a `http://127.0.0.1:3000`. Solo responde en esta compu, y solo a la web de Retroducer.

Para programar la web conviene, con el back andando, `npm --prefix webapp start` y entrar a `http://127.0.0.1:4200`: ahí los cambios se ven al guardar.

### Usarlo desde el celular

Suena en la compu y el celular lo controla. Hace falta [Tailscale](https://tailscale.com) en los dos, con la misma cuenta, y tener HTTPS habilitado en Tailscale.

```bash
sudo tailscale set --hostname=retroducer --operator=$USER
```

```bash
tailscale serve --bg --https=443 http://127.0.0.1:3000
```

```bash
tailscale serve --bg --http=80 http://127.0.0.1:3000
```

En el celular se entra con `http://retroducer`. Para instalarlo como app hay que entrar con la dirección completa, `https://retroducer.….ts.net`, que muestra `tailscale serve status`.

### Conectar Spotify

Hace falta una cuenta Premium e internet. Suena en la misma ventana, sin abrir la app de Spotify. Están tus playlists, los Me gusta, los álbumes guardados y los artistas que seguís, y la barra de arriba busca en tu biblioteca y en todo Spotify. Las playlists ajenas que Spotify no entrega quedan apagadas, con un enlace para abrirlas allá.

1. En [developer.spotify.com/dashboard](https://developer.spotify.com/dashboard), crear una app con **Web API** y **Web Playback SDK**, y este *Redirect URI*: `http://127.0.0.1:3000/callback`.
2. Copiar el **Client ID** en `webapp/src/environments/environment.ts` y compilar la web. El *Client Secret* no se usa.
3. En la app: **Spotify → Cuenta → Conectar con Spotify**.

Los tests de la web:

```bash
npm --prefix webapp test
```

## La música

No hay base de datos: la biblioteca se lee de las carpetas.

- **Una carpeta con FLAC es un álbum**, y el título es el nombre de la carpeta.
- Artista, año, número de tema y tapa salen de los datos de cada FLAC.
- En la música clásica (género *Classical* o *String Quartet*) el álbum se agrupa por compositor.
- Si un álbum no trae tapa, la app le dibuja una.

## Pasar música al dispositivo

El botón **Pasar al dispositivo** de cada álbum lo agrega a una cola que maneja el back. Empieza enseguida y los álbumes van de a uno, aunque se cierre la página. La cola se pierde si se apaga el back.

Antes de mandarlos, el back convierte los temas a FLAC de 44,1 kHz y 16 bits estéreo, que es el formato que se manda por Bluetooth, y les saca la tapa. Los archivos originales no se tocan.

### Probar sin el aparato

Hay un ESP32 simulado que responde como tiene que responder el real:

```bash
npm --prefix backend run simulator
```

Guarda lo que recibe en `backend/device/simulated-sd/`, que no se sube al repositorio, y simula una tarjeta de 4 GB. El protocolo que tiene que cumplir el firmware está explicado al principio de `backend/device/simulator.js`.

## El aparato

- Tiene que ser un **ESP32 original**. El S3 no sirve: no tiene Bluetooth Classic, que es el que usan los auriculares.
- La salida es solo Bluetooth.
- Se conecta al WiFi de la casa para recibir música. Si no encuentra una red conocida, crea la suya para configurarlo.

### Carcasa

Se imprimen **tres piezas, una de cada una y por separado**:

| Pieza | Archivo | Medidas |
|---|---|---|
| Frente | [`design/imprimir/carcasa.stl`](design/imprimir/carcasa.stl) | 79,5 x 41,6 x 16,2 mm |
| Tapa de atrás | [`design/imprimir/tapa.stl`](design/imprimir/tapa.stl) | 79,1 x 41,3 x 4,7 mm |
| Perilla | [`design/imprimir/perilla.stl`](design/imprimir/perilla.stl) | 20 x 20 x 10,2 mm |

Los `.stl` están en milímetros. Al lado está cada pieza en `.step`, por si la imprenta lo prefiere.

**Antes de imprimir** hay que tener los componentes y medir:

- dónde cae la imagen adentro del vidrio de la pantalla;
- el alto del zócalo del lector de microSD;
- el cuerpo y el cuello del encoder: tiene que traer rosca M7 y tuerca.

Si algo no coincide, se corrigen las medidas en `design/parts.py` y se generan de nuevo las piezas, con FreeCAD instalado:

```bash
design/build.sh
```

También deja en `design/out/` el aparato armado (`reproductor.FCStd`), para ver cómo encaja todo. Ese no se imprime.

### Firmware

Lee la microSD, recibe álbumes por WiFi, manda la música a los auriculares y tiene su menú en la pantalla. Todavía no se probó en la placa.

| Perilla | En lo que suena | En el menú |
|---|---|---|
| Girar | Volumen | Moverse |
| Un clic | Play o pausa | Elegir |
| Dos o tres clics | Tema siguiente o anterior | |
| Mantener un segundo | Abrir el menú | Volver |
| Mantener tres segundos | Apagar | Apagar |

La pantalla se apaga a los 15 segundos. Girar o apretar la prende y además hace lo suyo.

Para prenderlo, mantené apretada la perilla un segundo. Retoma en pausa el mismo tema, donde quedó. Se apaga solo después de 10 minutos en pausa, en el menú o esperando música por WiFi, y también cuando se acaba la batería.

Para recibir música, elegí *Recibir música*. La primera vez el aparato crea su propia red: conectate con el celular, con la contraseña que muestra la pantalla, y elegí el WiFi de tu casa. Después aparece en `http://retroducer.local`, que es el `DEVICE_URL` para usarlo.

#### Verlo en la compu

```bash
cd microcontroller
pio run -e simulator -t exec
```

Abre la pantalla en una ventana, con el mismo menú y reproductor que el aparato, y suena por la compu. Necesita SDL2. La música es la que mandaste desde la web al ESP simulado; los auriculares y el WiFi son de mentira.

La rueda del mouse o las flechas giran la perilla, el clic o la barra espaciadora la aprietan la H aleja o acerca los auriculares y la B gasta la batería.

#### Compilar y probar

Los pines están en `microcontroller/src/Pins.h`.

```bash
cd microcontroller
pio test -e native   # pruebas en la compu, sin la placa
pio run              # compilar
pio run -t upload    # pasarlo a la placa
pio device monitor   # ver lo que escribe; con la tecla m, la memoria libre
```
