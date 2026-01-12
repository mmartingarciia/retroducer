import os
import time
import re
from playwright.sync_api import Page

class DABDownloader:
    def __init__(self, page: Page, download_base_path="D:\\retroducer"):
        self.page = page
        self.base_path = download_base_path
        self._ensure_base_path()

    def _ensure_base_path(self):
        if not os.path.exists(self.base_path):
            try:
                os.makedirs(self.base_path, exist_ok=True)
            except Exception as e:
                print(f"⚠️ Warning: No se pudo crear ruta base {self.base_path}: {e}")

    def _sanitize_name(self, name):
        return re.sub(r'[<>:"/\\|?*]', '', name).strip()

    def _wait_for_hydration(self):
        """Espera a que la app esté lista evitando falsos positivos."""
        try:
            self.page.wait_for_selector("text=Audio Processing Ready", timeout=5000)
        except:
            time.sleep(2) # Fallback

    def _dismiss_popups(self):
        """Cierra modales intrusivos con Escape."""
        time.sleep(1)
        self.page.keyboard.press("Escape")
        time.sleep(0.5)

    def _handle_download_action(self, trigger_element, save_dir):
        """Gestiona el click de descarga y guarda el archivo."""
        print("   -> (Iniciando descarga)...")
        os.makedirs(save_dir, exist_ok=True)

        try:
            # 10 min timeout para albums pesados
            with self.page.expect_download(timeout=600000) as download_info:
                # Click robusto
                trigger_element.hover()
                time.sleep(0.5)
                trigger_element.click()
            
            download = download_info.value
            # Guardamos con el nombre original sugerido
            final_path = os.path.join(save_dir, download.suggested_filename)
            download.save_as(final_path)
            print(f"✅ Descargado: {final_path}")
            return True

        except Exception as e:
            print(f"❌ Error en descarga: {e}")
            return False

    def setup_search(self, filter_name, query):
        """Navega y prepara la búsqueda."""
        print(f"\n🔍 Buscando: '{query}' ({filter_name})...")
        try:
            # Ir a Home si no estamos ahí
            if self.page.url != "https://dabmusic.xyz/":
                self.page.goto("https://dabmusic.xyz/")
                self.page.wait_for_load_state("networkidle")
                self._dismiss_popups()
            
            self._wait_for_hydration()

            # Configurar filtro
            btn_opt = self.page.locator("button[aria-label='Search options']")
            if btn_opt.is_visible():
                btn_opt.click()
                time.sleep(0.5)
                self.page.get_by_text(filter_name, exact=True).click()
            
            # Input Search
            inp = self.page.locator("input[placeholder*='Search']")
            inp.click()
            inp.fill("")
            inp.press_sequentially(query, delay=50) # Tipeor humano
            time.sleep(0.5)
            
            # Click Button (Single click, hover first)
            btn_search = self.page.locator("button[type='submit']")
            btn_search.hover()
            time.sleep(0.2)
            btn_search.click()
            
            # Esperar resultados
            # Dynamic wait: buscamos el indicador de resultados loaded
            try:
                self.page.wait_for_selector("text=loaded", timeout=10000)
            except:
                time.sleep(3) # Fallback
                
        except Exception as e:
            print(f"❌ Error en setup_search: {e}")
            raise e

    def download_track(self, track_name):
        self.setup_search("Search Tracks", track_name)
        
        # Seleccionar primer resultado
        # Intentamos extraer el artista del primer resultado para la carpeta
        try:
            # Asumiendo que el primer resultado es una fila o card.
            # En tracks search, suele ser una lista.
            # Selector aproximado basado en la estructura de tabla
            # Fila 1 = ...
            
            # Primero clickeamos el botón de descarga directamente si existe
            # Pero necesitamos el artista primero.
            
            # Buscamos el contenedor del primer resultado
            # Estrategia: Buscar botón de descarga y mirar su contenedor padre
            dl_btn = self.page.locator("button:has-text('Download FLAC')").first
            dl_btn.wait_for(state="visible", timeout=10000)
            
            # Intentar extraer artista (esto es tricky sin selectores precisos,
            # usaremos un placeholder si falla o intentaremos leer texto cercano)
            artist_name = "Unknown Artist" 
            try:
                # Intento de leer texto de la fila. 
                # El texto suele ser "TrackName ArtistName AlbumName"
                # A falta de estructura clara ahora, usaremos "Single Tracks" o 
                # intentaremos leer el segundo div del row.
                pass
            except: pass

            # Definir carpeta destino
            # Si no pudimos sacar artista, va a carpeta general o 'Unknown'
            # (Mejora futura: pasar artista como argumento si viene de la app externa)
            save_path = os.path.join(self.base_path, self._sanitize_name(artist_name))
            
            self._handle_download_action(dl_btn, save_path)
            
        except Exception as e:
            print(f"❌ Error download_track: {e}")

    def download_album(self, album_name):
        self.setup_search("Search Albums", album_name)
        
        try:
            # Click en primer album card
            # Usamos el contenedor del grid para asegurarnos de que es un resultado
            # El grid tiene clase 'grid-cols-2' etc.
            grid = self.page.locator("div[class*='grid-cols-']").first
            card = grid.locator("div").first # Primer hijo del grid
            
            # Intentar leer artista de la card
            artist_name = "Unknown Artist"
            try:
               # El artista suele estar en un <p> debajo del <h3>
               artist_el = card.locator("p").first
               if artist_el.is_visible():
                   artist_name = artist_el.inner_text()
            except: pass
            
            print(f"   -> Artista detectado: {artist_name}")
            
            # Clickeamos el NOMBRE DEL ARTISTA (<p>) para entrar.
            # Es el lugar más seguro, lejos del botón de play (imagen).
            if artist_name != "Unknown Artist":
                 card.locator("p").first.click()
            else:
                 # Fallback: clickear el texto del titulo
                 card.locator("h3").first.click()
            
            # Esperar Modal h1
            self.page.wait_for_selector(f"h1", timeout=10000)
            time.sleep(1)
            
            # Open Menu
            menu_btn = self.page.get_by_role("button", name="Download Album")
            menu_btn.wait_for(state="visible")
            menu_btn.hover()
            time.sleep(0.5)
            menu_btn.click()
            
            # Click ZIP
            zip_btn = self.page.locator("text=Download as ZIP")
            
            # Path: D:\retroducer\Artist\Album
            safe_artist = self._sanitize_name(artist_name)
            safe_album = self._sanitize_name(album_name)
            save_path = os.path.join(self.base_path, safe_artist, safe_album)
            
            self._handle_download_action(zip_btn, save_path)

        except Exception as e:
            print(f"❌ Error download_album: {e}")
