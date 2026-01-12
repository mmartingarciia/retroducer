
import time
from playwright.sync_api import sync_playwright
import dab_auth
from dab_downloader import DABDownloader

def main():
    print("--- 🎵 DAB Music Automation 🎵 ---")
    
    # Simulación de input desde aplicación externa
    queue = [
        {"type": "track", "name": "do i wanna know"},
        {"type": "album", "name": "The Dark Side of the Moon"},
        {"type": "track", "name": "Blinding Lights"},
        {"type": "album", "name": "Thriller"}
    ]
    
    with sync_playwright() as p:
        # Launch browser
        browser = p.chromium.launch(headless=False)
        context = browser.new_context(storage_state="auth.json" if dab_auth.os.path.exists("auth.json") else None)
        page = context.new_page()
        
        # 1. Authentication
        if not dab_auth.ensure_session(page):
            print("❌ No se pudo iniciar sesión. Abortando.")
            browser.close()
            return

        # 2. Initialize Downloader (Target: D:\retroducer)
        # Se puede parametrizar esto
        downloader = DABDownloader(page, download_base_path="D:\\retroducer")
        
        # 3. Process Queue
        print(f"\n🚀 Procesando cola de {len(queue)} items...")
        
        for item in queue:
            try:
                if item["type"] == "track":
                    downloader.download_track(item["name"])
                elif item["type"] == "album":
                    downloader.download_album(item["name"])
                
                # Pequeña pausa entre items para no saturar
                time.sleep(2)
                
            except Exception as e:
                print(f"⚠️ Error procesando item '{item['name']}': {e}")
                # Recuperación básica: ir a home
                try: page.goto("https://dabmusic.xyz/")
                except: pass

        print("\n✨ Todo listo. Cerrando...")
        browser.close()

if __name__ == "__main__":
    main()
