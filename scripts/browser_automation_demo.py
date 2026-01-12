import time
from playwright.sync_api import sync_playwright

def run_demo():
    # 1. INICIO: El contexto principal
    # 'sync_playwright' es el gestor que nos permite comunicarnos con los navegadores instalados in el sistema.
    with sync_playwright() as p:
        
        print("1. Lanzando el navegador...")
        # 2. EL NAVEGADOR (Browser)
        # chromium.launch inicia una instancia de Chromium (la base de Chrome).
        # headless=False significa que "tiene cabeza", o sea, VEREMOS la ventana abrirse.
        # Si fuera True, todo ocurriría en segundo plano (invisible).
        browser = p.chromium.launch(headless=False)
        
        # 3. EL CONTEXTO (Context)
        # Es como una sesión de incógnito. Las cookies y caché se guardan aquí.
        # Si abres dos contextos, son totalmente independientes entre sí.
        context = browser.new_context()

        # 4. LA PÁGINA (Page)
        # Es una pestaña individual dentro del navegador.
        page = context.new_page()

        print("Navegar a DAB")
        # goto: Le dice a esa pestaña que cargue una URL específica.
        page.goto("https://dabmusic.xyz/")

        # 5. SELECTORES (Selectors) e INTERACCIÓN
        # En dabmusic.xyz, el buscador no tiene ID, así que usamos un atributo único: el placeholder.
        selector_busqueda = "input[placeholder='Search for songs, artists, or albums...']"
        
        print(f"3. Escribiendo en el selector: {selector_busqueda}")
        # fill: Borra lo que haya y escribe el texto nuevo.
        page.fill(selector_busqueda, "AM arctic monkeys")

        # press: Simula presionar una tecla física, en este caso 'Enter'.
        print("4. Presionando Enter...")
        page.press(selector_busqueda, "Enter")

        # wait_for_load_state: Esperamos a que la red esté tranquila (networkidle)
        # Nota: En Single Page Apps (SPA) a veces es mejor esperar a un elemento específico que aparece después de buscar.
        page.wait_for_timeout(3000) # Esperamos 3 segundos forzados para ver los resultados

        # 6. EXTRACCIÓN DE DATOS (Scraping)
        # title(): Obtiene el título de la pestaña actual.
        titulo = page.title()
        print(f"5. Página cargada. Título obtenido: {titulo}")

        # 7. MANEJO DE ARCHIVOS (Simulación de descarga)
        # screenshot: Toma una foto de la página completa y la guarda en disco.
        nombre_archivo = "dabmusic_search.png"
        print(f"6. Guardando captura de pantalla en: {nombre_archivo}")
        page.screenshot(path=nombre_archivo)

        print("7. Esperando 5 segundos para que veas el resultado...")
        time.sleep(5)

        # 8. CIERRE
        # Es importante cerrar el navegador para liberar recursos (memoria RAM).
        print("8. Cerrando navegador.")
        browser.close()

if __name__ == "__main__":
    run_demo()
