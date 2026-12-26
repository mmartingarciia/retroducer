import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { Track } from './local-audio.service';

@Injectable({
  providedIn: 'root'
})
export class PlayerService {
  private audio = new Audio();
  private _currentTrack = new BehaviorSubject<Track | null>(null);
  private _isPlaying = new BehaviorSubject<boolean>(false);
  private _progress = new BehaviorSubject<number>(0);
  private _duration = new BehaviorSubject<number>(0);

  currentTrack$ = this._currentTrack.asObservable();
  isPlaying$ = this._isPlaying.asObservable();
  progress$ = this._progress.asObservable();
  duration$ = this._duration.asObservable();

  constructor() {
    this.audio.addEventListener('timeupdate', () => {
      this._progress.next(this.audio.currentTime);
    });
    this.audio.addEventListener('loadedmetadata', () => {
      this._duration.next(this.audio.duration);
    });
    this.audio.addEventListener('ended', () => {
      this._isPlaying.next(false);
      this._progress.next(0);
    });
    this.audio.addEventListener('play', () => {
      this._isPlaying.next(true);
    });
    this.audio.addEventListener('pause', () => {
      this._isPlaying.next(false);
    });
  }

  playTrack(track: Track) {
    if (this._currentTrack.value?.id === track.id) {
       // If same track, just play if paused
       if (this.audio.paused) {
           this.audio.play().catch(e => console.error('Play error:', e));
       }
       return;
    }
    
    this._currentTrack.next(track);
    if (track.audioUrl) {
       this.audio.src = track.audioUrl;
       this.audio.load();
       this.audio.play().catch(e => console.error('Play error:', e));
    }
  }

  togglePlay() {
    if (!this.audio.src) return;
    
    if (this.audio.paused) {
      this.audio.play().catch(e => console.error('Play error:', e));
    } else {
      this.audio.pause();
    }
  }
  
  seek(time: number) {
    this.audio.currentTime = time;
  }
  
  setVolume(volume: number) {
      this.audio.volume = Math.max(0, Math.min(1, volume));
  }
}
