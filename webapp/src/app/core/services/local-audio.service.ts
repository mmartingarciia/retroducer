import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, BehaviorSubject } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';

export interface Track {
  id: string;
  filename: string;      // relative path from library root (for audio URL)
  title: string;
  artist: string;
  album: string;
  year: number | null;
  trackNumber: number | null;
  duration: number | null; // seconds
  cover: string | null;    // base64 data URL or null
  // Derived
  audioUrl?: string;
}

export interface Album {
  id: string;
  title: string;
  artist: string;
  year: number | null;
  cover: string | null;
  tracks: Track[];
}

export interface LibraryResponse {
  albums: Album[];
  tracks: Track[];
}

@Injectable({
  providedIn: 'root'
})
export class LocalAudioService {

  private readonly API_BASE = 'http://localhost:3000';

  // Cache so we don't re-fetch on every navigation
  private _library$ = new BehaviorSubject<LibraryResponse | null>(null);
  private _loading$ = new BehaviorSubject<boolean>(false);
  private _error$ = new BehaviorSubject<string | null>(null);

  public library$ = this._library$.asObservable();
  public loading$ = this._loading$.asObservable();
  public error$ = this._error$.asObservable();

  constructor(private http: HttpClient) {}

  /**
   * Fetches the full library from the backend (albums + tracks).
   * Uses cached value if already loaded.
   */
  getLibrary(forceRefresh = false): Observable<LibraryResponse> {
    if (!forceRefresh && this._library$.value) {
      return of(this._library$.value);
    }

    this._loading$.next(true);
    this._error$.next(null);

    return this.http.get<LibraryResponse>(`${this.API_BASE}/api/library`).pipe(
      map(response => {
        // Attach audio streaming URLs to each track
        response.tracks = response.tracks.map(t => ({
          ...t,
          audioUrl: this.getAudioUrl(t.filename),
        }));
        response.albums = response.albums.map(album => ({
          ...album,
          tracks: album.tracks.map(t => ({
            ...t,
            audioUrl: this.getAudioUrl(t.filename),
          }))
        }));
        return response;
      }),
      tap(data => {
        this._library$.next(data);
        this._loading$.next(false);
      }),
      catchError(err => {
        console.error('[LocalAudioService] Failed to fetch library:', err);
        this._error$.next('No se pudo conectar al backend. ¿Está corriendo en localhost:3000?');
        this._loading$.next(false);
        return of({ albums: [], tracks: [] });
      })
    );
  }

  /**
   * Returns just the flat track list (alphabetical).
   */
  getTracks(forceRefresh = false): Observable<Track[]> {
    return this.getLibrary(forceRefresh).pipe(map(lib => lib.tracks));
  }

  /**
   * Returns the list of albums.
   */
  getAlbums(forceRefresh = false): Observable<Album[]> {
    return this.getLibrary(forceRefresh).pipe(map(lib => lib.albums));
  }

  /**
   * Builds the URL to stream a specific file.
   */
  getAudioUrl(filename: string): string {
    return `${this.API_BASE}/api/audio/${filename}`;
  }

  /**
   * Checks whether the backend is reachable.
   */
  checkHealth(): Observable<{ status: string; libraryRoot: string; exists: boolean }> {
    return this.http.get<any>(`${this.API_BASE}/api/health`).pipe(
      catchError(() => of({ status: 'offline', libraryRoot: '', exists: false }))
    );
  }

  /** Clears the cache (useful for "Refresh Library" button) */
  clearCache() {
    this._library$.next(null);
  }
}
