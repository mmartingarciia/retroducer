import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-sidebar-rail',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <!-- SideNavBar (Rail) -->
    <aside class="fixed left-0 top-0 h-full flex flex-col py-6 items-center w-20 bg-[#0e0e0e] border-r border-white/5 z-50">
      <div class="text-2xl font-black text-primary mb-8 px-4">
      <!-- Cassette SVG logo -->
      <svg width="36" height="36" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" class="text-primary">
        <!-- Cassette body -->
        <rect x="2" y="7" width="32" height="22" rx="3" stroke="currentColor" stroke-width="2" fill="none"/>
        <!-- Left spool -->
        <circle cx="11" cy="18" r="4.5" stroke="currentColor" stroke-width="1.8" fill="none"/>
        <circle cx="11" cy="18" r="1.5" fill="currentColor"/>
        <!-- Right spool -->
        <circle cx="25" cy="18" r="4.5" stroke="currentColor" stroke-width="1.8" fill="none"/>
        <circle cx="25" cy="18" r="1.5" fill="currentColor"/>
        <!-- Tape window bottom line -->
        <path d="M7 26 L11.5 22.5 M29 26 L24.5 22.5 M11.5 22.5 H24.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        <!-- Top label slots -->
        <rect x="14" y="10" width="8" height="2.5" rx="1" fill="currentColor" opacity="0.5"/>
      </svg>
      </div>
      
      <nav class="flex flex-col gap-4 flex-1">
        <!-- Reproductor Link -->
        <a routerLink="/" routerLinkActive="text-primary bg-primary/10 shadow-[0_0_15px_rgba(255,45,85,0.2)]" [routerLinkActiveOptions]="{exact: true}" 
           class="flex flex-col items-center justify-center w-12 h-12 text-on-surface-variant/60 hover:text-white hover:bg-white/5 transition-all rounded-full cursor-pointer">
          <span class="material-symbols-outlined" data-icon="album" style="font-variation-settings: 'FILL' 1;">album</span>
          <span class="text-[8px] font-bold mt-1 uppercase tracking-tighter text-center">Reproductor</span>
        </a>
        
        <!-- Files Link (Sync) -->
        <a routerLink="/sync" routerLinkActive="text-primary bg-primary/10 shadow-[0_0_15px_rgba(255,45,85,0.2)]" 
           class="flex flex-col items-center justify-center w-12 h-12 text-on-surface-variant/60 hover:text-white hover:bg-white/5 transition-all rounded-full cursor-pointer">
          <span class="material-symbols-outlined" data-icon="memory">memory</span>
          <span class="text-[8px] font-bold mt-1 uppercase tracking-tighter text-center">Subir archivos</span>
        </a>
      </nav>
      
      <div class="mt-auto">
        <img alt="User profile" class="w-10 h-10 rounded-full border border-white/10 hover:border-primary transition-colors cursor-pointer" src="https://lh3.googleusercontent.com/aida-public/AB6AXuCU-qTUdU6t3JN7ssrnozs1tTz8XIOJqgn2MLly9COEI7sy9ymU4adKSU2LPHD7HgE9dvr_34YsNvprKH3yhZj2WRj_QwFH9VrkFcpmur5bZPcvZBtkSqFdwcyAYvEHF-P467Y1vc5qzzpMEZSgUUhh82dXNZfENWcezrFoUH6RZvoxtgru41vlR1lCpl6ec7kfFD5v66JmMD3KdUHDmwg76ZqcJ1O_cVYb8g2BtD4gECHeAHvG8ona8nYIvEDvTW1EMF2yh-iPFZw"/>
      </div>
    </aside>
  `
})
export class SidebarRailComponent {}
