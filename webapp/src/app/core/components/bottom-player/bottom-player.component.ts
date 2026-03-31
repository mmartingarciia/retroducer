import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-bottom-player',
  standalone: true,
  imports: [CommonModule],
  template: `
<footer class="fixed bottom-0 left-0 w-full z-50 flex items-center justify-between px-6 py-3 bg-[#1a1a1a]/60 backdrop-blur-[32px] mx-0 mb-0 shadow-[0_-8px_48px_rgba(192,156,255,0.08)] rounded-t-[40px]">
    <!-- Track Info -->
    <div class="flex items-center gap-4 w-[30%]">
        <img class="w-14 h-14 object-cover shadow-lg border border-white/5 rounded-xl" src="https://lh3.googleusercontent.com/aida-public/AB6AXuDfuzk576TH7vUsPVsVyzK09WTXGJ9LTmgamIsiNk9wklMv1qqIke8xGjgAX8AXqZyuoj9QJm7-P8_DdxQyCg9bMYO4RKjbHXFbnc6klZH6Yd8TpL9c596p30js2iSN1nDqF8marVv7vuC-SSnLVAG8ZMmMSI30y9Du_ps7-O_00E4eGJsEQNKHU9T9FcYSI4Hxuup4yyAbZzuIDFw3T5u_dTIPy3QWF_AaOc5_qf8f76FGW90fC1yGV41a9NDFX8p0ESdJJXiyZy8" alt="Cover"/>
        <div class="overflow-hidden">
            <p class="font-headline font-bold text-sm truncate text-white">Obsidian Pulse</p>
            <p class="text-xs text-on-surface-variant truncate">The Glitch Prophet</p>
        </div>
        <button class="ml-2 text-on-surface-variant hover:text-primary transition-colors text-primary">
            <span class="material-symbols-outlined text-lg" data-icon="favorite">favorite</span>
        </button>
    </div>
    
    <!-- Controls -->
    <div class="flex flex-col items-center gap-2 w-[40%]">
        <div class="flex items-center gap-6">
            <button class="text-on-surface-variant hover:text-white transition-all hover:bg-white/5 p-2 rounded-full">
                <span class="material-symbols-outlined text-2xl" data-icon="shuffle">shuffle</span>
            </button>
            <button class="text-on-surface-variant hover:text-white transition-all hover:bg-white/5 p-2 rounded-full">
                <span class="material-symbols-outlined text-2xl shadow-sm" data-icon="skip_previous" style="font-variation-settings: 'FILL' 1;">skip_previous</span>
            </button>
            <button class="w-14 h-14 bg-white text-black rounded-full flex items-center justify-center hover:scale-110 active:scale-95 transition-all shadow-lg" (click)="togglePlay()">
                <span class="material-symbols-outlined text-4xl" data-icon="play_arrow" style="font-variation-settings: 'FILL' 1;">
                   {{ isPlaying ? 'pause' : 'play_arrow' }}
                </span>
            </button>
            <button class="text-on-surface-variant hover:text-white transition-all hover:bg-white/5 p-2 rounded-full">
                <span class="material-symbols-outlined text-2xl shadow-sm" data-icon="skip_next" style="font-variation-settings: 'FILL' 1;">skip_next</span>
            </button>
            <button class="text-on-surface-variant hover:text-white transition-all hover:bg-white/5 p-2 rounded-full">
                <span class="material-symbols-outlined text-2xl" data-icon="repeat">repeat</span>
            </button>
        </div>
        <div class="flex items-center gap-3 w-full max-w-md">
            <span class="text-[10px] font-medium text-on-surface-variant w-8 text-right">2:45</span>
            <div class="flex-1 h-1 bg-white/10 rounded-full relative overflow-hidden group cursor-pointer">
                <div class="absolute left-0 top-0 h-full w-[65%] bg-primary transition-all"></div>
            </div>
            <span class="text-[10px] font-medium text-on-surface-variant w-8">4:12</span>
        </div>
    </div>
    
    <!-- Secondary Controls -->
    <div class="flex items-center justify-end gap-4 w-[30%]">
        <button class="text-on-surface-variant hover:text-white transition-colors">
            <span class="material-symbols-outlined text-sm" data-icon="mic_external_on">mic_external_on</span>
        </button>
        <button class="text-on-surface-variant hover:text-white transition-colors">
            <span class="material-symbols-outlined text-sm" data-icon="queue_music">queue_music</span>
        </button>
        <div class="flex items-center gap-2 w-32">
            <span class="material-symbols-outlined text-on-surface-variant text-sm" data-icon="volume_up">volume_up</span>
            <div class="flex-1 h-1 bg-white/10 rounded-full relative">
                <div class="absolute left-0 top-0 h-full w-3/4 bg-white/60"></div>
            </div>
        </div>
        <button class="text-on-surface-variant hover:text-white transition-colors">
            <span class="material-symbols-outlined text-sm" data-icon="fullscreen">fullscreen</span>
        </button>
    </div>
</footer>
  `
})
export class BottomPlayerComponent {
  isPlaying = false;
  togglePlay() { this.isPlaying = !this.isPlaying; }
}
