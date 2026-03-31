import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-top-bar',
  standalone: true,
  imports: [CommonModule],
  template: `
    <!-- TopAppBar: sticky inside the content column, spans full width -->
    <header class="sticky top-0 z-40 flex justify-between items-center px-8 h-16 bg-[#0e0e0e]/80 backdrop-blur-xl flex-shrink-0">
        <div class="flex items-center gap-4 w-[250px]">
            <h1 class="font-headline font-extrabold text-xl tracking-tight text-on-surface">Retroducer</h1>
        </div>
        
        <!-- Centered Search Bar -->
        <div class="flex-1 flex justify-center">
            <div class="relative group">
                <span class="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant material-symbols-outlined text-sm">search</span>
                <input class="bg-surface-container-high border-none rounded-full py-1.5 pl-9 pr-4 text-sm w-64 focus:ring-1 focus:ring-primary transition-all focus:outline-none text-white" placeholder="Artists, songs, or podcasts" type="text"/>
            </div>
        </div>
        
        <div class="flex items-center justify-end gap-6 w-[250px]">
            <div class="flex items-center gap-4 text-gray-400">
                <button class="hover:text-white opacity-80 hover:opacity-100 transition-opacity">
                    <span class="material-symbols-outlined">notifications</span>
                </button>
                <button class="hover:text-white opacity-80 hover:opacity-100 transition-opacity">
                    <span class="material-symbols-outlined">settings</span>
                </button>
            </div>
        </div>
    </header>
  `
})
export class TopBarComponent {}
