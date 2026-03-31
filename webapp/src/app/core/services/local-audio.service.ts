import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, of } from 'rxjs';

export interface Album {
  id: string;
  title: string;
  artist: string;
  cover: string;
  type: 'Álbum' | 'Playlist';
}

@Injectable({
  providedIn: 'root'
})
export class LocalAudioService {

  // Mock data ready to be replaced by backend endpoints
  private mockLibrary: Album[] = [
    { id: '1', title: 'The Dark Side of the Moon', artist: 'Pink Floyd', cover: 'https://i.scdn.co/image/ab67616d0000b273ea7caaff71dea1051d49b2fe', type: 'Álbum' },
    { id: '2', title: 'Abbey Road', artist: 'The Beatles', cover: 'https://i.scdn.co/image/ab67616d0000b273dc30583ba717007b00cceb25', type: 'Álbum' },
    { id: '3', title: 'Mix Diario 1', artist: 'Tus favoritos', cover: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTOo3gV1Z4XkPq5M8JqD6b2e3zM1A0qRbJc0A&s', type: 'Playlist' },
    { id: '4', title: 'Random Access Memories', artist: 'Daft Punk', cover: 'https://i.scdn.co/image/ab67616d0000b273752e2a22f3068e5cc8129ddb', type: 'Álbum' },
    { id: '5', title: 'Thriller', artist: 'Michael Jackson', cover: 'https://i.scdn.co/image/ab67616d0000b2734121faee8df82c506cb8f1cb', type: 'Álbum' }
  ];

  constructor() { }

  /**
   * Fetches the user's library (albums/playlists).
   * In the future, this will call `this.http.get('/api/library')`.
   */
  getLibrary(): Observable<Album[]> {
    return of(this.mockLibrary);
  }

  /**
   * Fetches recently played items.
   */
  getRecentlyPlayed(): Observable<Album[]> {
    return of([...this.mockLibrary].reverse().slice(0, 4));
  }
}
