import os
import time
import json
from playwright.sync_api import sync_playwright
from dotenv import load_dotenv

# Load environment variables
load_dotenv()
DAB_USER = os.getenv("DAB_USER")
DAB_PASSWORD = os.getenv("DAB_PASSWORD")
AUTH_FILE = "auth.json"

def ensure_session(page):
    """
    Checks if we are logged in. If not, performs login and saves state.
    Returns True if logged in (or successfully logged in), False otherwise.
    """
    print("🔑 Verificando sesión...")
    
    # 1. Cargar estado si existe
    if os.path.exists(AUTH_FILE):
        try:
            # Playwright load_storage_state se hace al crear el contexto,
            # aquí asumimos que el contexto YA se creó con 'storage_state=AUTH_FILE'.
            # Verificamos si la cookie sigue viva recargando la página.
            pass 
        except Exception:
            print("   -> Archivo auth corrupto o inválido.")

    # 2. Navegar a Home y verificar
    try:
        page.goto("https://dabmusic.xyz/", timeout=30000)
        page.wait_for_load_state("networkidle")
        time.sleep(2) # Blind dismissal popup wait
        page.keyboard.press("Escape") # Close popups
    except Exception as e:
        print(f"❌ Error cargando home: {e}")
        return False

    # Check for login indicator (e.g., User Profile button vs Login button)
    # Login button suele ser "Sign In" o similar. 
    # Profile button suele tener aria-label="User profile" o texto del user.
    
    if page.locator("button[aria-label='User profile']").is_visible():
        print("✅ Sesión válida.")
        return True
        
    print("⚠️ Sesión no válida o expirada. Iniciando login...")
    
    # 3. Perform Login
    try:
        # Check login button presence
        # Ajustar selector según la página real
        login_btn = page.locator("text=Sign in").first
        if not login_btn.is_visible():
             # Si no hay sign in ni profile, quizás es redirección.
             print("   -> No encuentro botón Sign In ni Profile. Asumiendo redirección login...")
             pass

        # Ir a /login por si acaso
        if "/login" not in page.url:
            page.goto("https://dabmusic.xyz/login")
            page.wait_for_load_state("networkidle")
            
        page.fill("input[name='email']", DAB_USER)
        page.fill("input[name='password']", DAB_PASSWORD)
        page.click("button[type='submit']")
        
        print("   -> Enviando credenciales...")
        # Esperar redirección a Home
        page.wait_for_url("https://dabmusic.xyz/", timeout=30000)
        print("   -> Login exitoso!")
        
        # Guardar estado
        page.context.storage_state(path=AUTH_FILE)
        print(f"   -> Sesión guardada en {AUTH_FILE}")
        return True
        
    except Exception as e:
        print(f"❌ Error durante login: {e}")
        return False
