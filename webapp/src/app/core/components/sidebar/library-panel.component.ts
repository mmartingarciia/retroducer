import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LocalAudioService, Album } from '../../services/local-audio.service';

@Component({
  selector: 'app-library-panel',
  standalone: true,
  imports: [CommonModule],
  template: `
    <!-- Library: normal inline flex panel, w-72 -->
    <section class="w-72 min-w-[288px] h-full bg-surface-container-low border-r border-white/5 flex flex-col hidden lg:flex overflow-hidden">
        <div class="p-6 pb-4 flex items-center justify-between">
            <div class="flex items-center gap-2 text-on-surface-variant">
                <span class="material-symbols-outlined" data-icon="library_music">library_music</span>
                <h2 class="font-headline font-bold text-sm tracking-wide">Your Library</h2>
            </div>
            <button class="text-on-surface-variant hover:text-white transition-colors">
                <span class="material-symbols-outlined" data-icon="add">add</span>
            </button>
        </div>
        
        <div class="flex gap-2 px-6 mb-4">
            <span class="px-4 py-1.5 bg-secondary text-on-secondary text-[11px] font-bold uppercase tracking-wider rounded-full cursor-pointer hover:brightness-110 transition-all">Playlists</span>
            <span class="px-4 py-1.5 bg-surface-container-high text-on-surface-variant text-[11px] font-bold uppercase tracking-wider rounded-full cursor-pointer hover:bg-white/10 transition-all">Albums</span>
        </div>
        
        <div class="flex-1 overflow-y-auto px-4 space-y-2 no-scrollbar pb-28">
            <!-- Dynamic Library Item -->
            <div *ngFor="let item of library" class="flex items-center gap-3 p-2 rounded-lg hover:bg-white/5 cursor-pointer group transition-colors">
                <img class="w-12 h-12 object-cover shadow-lg rounded-2xl bg-surface-container" [src]="item.cover" alt="Cover" (error)="onImgError($event)"/>
                <div>
                    <p class="text-sm font-semibold text-on-surface">{{ item.title }}</p>
                    <p class="text-xs text-on-surface-variant">{{ item.type }} • {{ item.artist }}</p>
                </div>
            </div>
        </div>
    </section>
  `
})
export class LibraryPanelComponent implements OnInit {
  library: Album[] = [];

  constructor(private audioService: LocalAudioService) {}

  ngOnInit() {
    this.audioService.getLibrary().subscribe((data: Album[]) => {
      this.library = data;
    });
  }

  onImgError(event: Event) {
    (event.target as HTMLImageElement).style.visibility = 'hidden';
  }
}
