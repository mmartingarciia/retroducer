"""
Exporta de Spotify lo que más escuchás y UNA playlist, a spotify_export/export.json.
Solo lee datos (nombres, artistas, álbumes): no baja audio.

Antes de usarlo, en https://developer.spotify.com/dashboard:
  1. Crear una app con "Web API" y Redirect URI http://127.0.0.1:8888/callback
  2. Copiar el Client ID al .env de la raíz: SPOTIFY_CLIENT_ID=...
     (no hace falta el Client Secret, se usa PKCE)

Uso:
  python3 scripts/spotify_export.py                    # lista tus playlists y pregunta cuál
  python3 scripts/spotify_export.py --playlist <link>  # exporta esa
"""
import argparse
import base64
import hashlib
import json
import os
import secrets
import sys
import time
import webbrowser
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import parse_qs, urlencode, urlparse
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parent.parent
OUTPUT = ROOT / "spotify_export" / "export.json"
API = "https://api.spotify.com/v1"
AUTH_URL = "https://accounts.spotify.com/authorize"
TOKEN_URL = "https://accounts.spotify.com/api/token"
PORT = 8888
REDIRECT_URI = f"http://127.0.0.1:{PORT}/callback"
SCOPES = "user-top-read user-read-recently-played user-library-read playlist-read-private"
LOGIN_TIMEOUT = 300  # segundos


def read_client_id():
    if os.getenv("SPOTIFY_CLIENT_ID"):
        return os.environ["SPOTIFY_CLIENT_ID"]
    env_file = ROOT / ".env"
    if env_file.exists():
        for line in env_file.read_text(encoding="utf-8").splitlines():
            key, _, value = line.partition("=")
            if key.strip() == "SPOTIFY_CLIENT_ID":
                return value.strip().strip("\"'")
    return None


def login(client_id):
    """Abre el navegador para que el usuario acepte y devuelve el access token."""
    verifier = secrets.token_urlsafe(64)
    digest = hashlib.sha256(verifier.encode()).digest()
    challenge = base64.urlsafe_b64encode(digest).rstrip(b"=").decode()
    state = secrets.token_urlsafe(16)
    result = {}

    class Callback(BaseHTTPRequestHandler):
        def do_GET(self):
            url = urlparse(self.path)
            params = {k: v[0] for k, v in parse_qs(url.query).items()}
            if url.path != "/callback" or params.get("state") != state:
                self.send_error(404)
                return
            result.update(params)
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.end_headers()
            self.wfile.write("Listo, ya podés cerrar esta pestaña.".encode())

        def log_message(self, *args):
            pass  # no loguear el código de autorización

    url = AUTH_URL + "?" + urlencode({
        "client_id": client_id,
        "response_type": "code",
        "redirect_uri": REDIRECT_URI,
        "scope": SCOPES,
        "state": state,
        "code_challenge_method": "S256",
        "code_challenge": challenge,
    })

    with HTTPServer(("127.0.0.1", PORT), Callback) as server:
        server.timeout = 1
        print(f"Aceptá el acceso en el navegador. Si no se abre:\n{url}\n", flush=True)
        webbrowser.open(url)
        deadline = time.time() + LOGIN_TIMEOUT
        while not result and time.time() < deadline:
            server.handle_request()

    if "code" not in result:
        sys.exit(f"No se pudo iniciar sesión: {result.get('error', 'se acabó el tiempo')}")

    body = urlencode({
        "grant_type": "authorization_code",
        "code": result["code"],
        "redirect_uri": REDIRECT_URI,
        "client_id": client_id,
        "code_verifier": verifier,
    }).encode()
    with urlopen(Request(TOKEN_URL, data=body), timeout=30) as response:
        return json.load(response)["access_token"]


def get(token, url):
    if not url.startswith("https://"):
        url = API + url
    while True:
        try:
            request = Request(url, headers={"Authorization": f"Bearer {token}"})
            with urlopen(request, timeout=30) as response:
                return json.load(response)
        except HTTPError as error:
            if error.code != 429:
                raise
            time.sleep(int(error.headers.get("Retry-After", 5)) + 1)


def get_all(token, url):
    items = []
    while url:
        page = get(token, url)
        items += page["items"]
        url = page.get("next")
    return items


def simplify(entry):
    """Deja solo lo necesario para buscar el tema después."""
    # Según el endpoint, el tema viene suelto o adentro de "track" / "item".
    track = entry
    for key in ("item", "track"):
        if isinstance(entry.get(key), dict):
            track = entry[key]
            break
    if not track.get("name") or "artists" not in track:
        return None  # podcast o tema que ya no existe
    return {
        "id": track.get("id"),
        "title": track["name"],
        "artists": [artist["name"] for artist in track["artists"]],
        "album": track.get("album", {}).get("name"),
        "duration_ms": track.get("duration_ms"),
    }


def simplify_all(entries):
    return [track for track in map(simplify, entries) if track]


def choose_playlist(playlists):
    for number, playlist in enumerate(playlists, 1):
        print(f"{number:3}. {playlist['name']}")
    while True:
        answer = input("¿Cuál exporto? (número): ").strip()
        if answer.isdigit() and 1 <= int(answer) <= len(playlists):
            return playlists[int(answer) - 1]["id"]


def main():
    parser = argparse.ArgumentParser(description="Exporta lo que escuchás y una playlist de Spotify")
    parser.add_argument("--playlist", help="link o ID de la playlist")
    args = parser.parse_args()

    client_id = read_client_id()
    if not client_id:
        sys.exit("Falta SPOTIFY_CLIENT_ID en el .env de la raíz (ver instrucciones al inicio de este archivo).")

    token = login(client_id)

    if args.playlist:
        playlist_id = args.playlist.split("?")[0].rstrip("/").split("/")[-1].split(":")[-1]
    else:
        playlists = [p for p in get_all(token, "/me/playlists?limit=50") if p]
        if not playlists:
            sys.exit("No tenés playlists.")
        playlist_id = choose_playlist(playlists)

    export = {
        "top": {
            period: simplify_all(get_all(token, f"/me/top/tracks?limit=50&time_range={period}"))
            for period in ("short_term", "medium_term", "long_term")
        },
        "recent": simplify_all(get(token, "/me/player/recently-played?limit=50")["items"]),
        "saved": simplify_all(get_all(token, "/me/tracks?limit=50")),
        "playlist": {
            "id": playlist_id,
            "name": get(token, f"/playlists/{playlist_id}")["name"],
            "tracks": simplify_all(get_all(token, f"/playlists/{playlist_id}/items?limit=50")),
        },
    }

    OUTPUT.parent.mkdir(exist_ok=True)
    OUTPUT.write_text(json.dumps(export, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\n\"{export['playlist']['name']}\": {len(export['playlist']['tracks'])} temas")
    print(f"Guardados: {len(export['saved'])}. Más escuchados: {len(export['top']['long_term'])}")
    print(f"Exportado a {OUTPUT}")


if __name__ == "__main__":
    main()
