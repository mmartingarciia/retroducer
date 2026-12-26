import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface QueueFile {
  name: string;
  size: string;
  type: string;
  status: 'ready' | 'pending' | 'uploading' | 'done';
}

@Component({
  selector: 'app-sync',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
<div class="p-8 lg:p-12 text-white min-h-full bg-background rounded-t-panel">
  <!-- Header -->
  <header class="mb-12">
    <h1 class="font-headline text-5xl font-extrabold tracking-tighter mb-2 text-white">Subir archivos</h1>
    <p class="text-on-surface-variant font-medium">Gestiona tu biblioteca local y sincroniza con el hardware Nocturne.</p>
  </header>

  <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">

    <!-- LEFT COLUMN: Connection & Storage -->
    <div class="lg:col-span-5 space-y-8">

      <!-- ESP Connection -->
      <section class="bg-surface-container-low p-8 rounded-xl shadow-sm">
        <div class="flex items-center justify-between mb-6">
          <h2 class="font-headline text-xl font-bold tracking-tight">Conexión ESP</h2>
          <div class="flex items-center gap-2 bg-surface-container-highest px-3 py-1.5 rounded-full">
            <div [class]="isConnected
              ? 'w-2.5 h-2.5 rounded-full bg-secondary shadow-[0_0_8px_rgba(99,239,130,0.6)]'
              : 'w-2.5 h-2.5 rounded-full bg-outline'">
            </div>
            <span [class]="isConnected
              ? 'text-[10px] font-bold uppercase tracking-widest text-secondary'
              : 'text-[10px] font-bold uppercase tracking-widest text-on-surface-variant'">
              {{ isConnected ? 'Conectado' : 'Desconectado' }}
            </span>
          </div>
        </div>
        <div class="space-y-4">
          <div>
            <label class="block text-[10px] font-bold uppercase tracking-widest text-on-surface-variant mb-2 ml-1">
              Dirección IP del Dispositivo
            </label>
            <input
              [(ngModel)]="ipAddress"
              class="w-full bg-surface-container-high border-none rounded-lg py-4 px-5 text-on-surface placeholder:text-outline focus:ring-2 focus:ring-primary/50 transition-all font-mono focus:outline-none"
              placeholder="192.168.1.15"
              type="text"/>
          </div>
          <div class="flex gap-3">
            <button
              (click)="testConnection()"
              class="flex-1 bg-surface-container-highest hover:bg-surface-bright text-white font-bold py-4 rounded-lg transition-all active:scale-95 flex items-center justify-center gap-2">
              <span class="material-symbols-outlined text-sm" data-icon="sync">sync</span>
              Intentar conexión
            </button>
            <button
              class="flex-1 bg-white/5 hover:bg-white/10 text-white font-bold py-4 rounded-lg transition-all active:scale-95 flex items-center justify-center gap-2 backdrop-blur-md">
              <span class="material-symbols-outlined text-sm" data-icon="visibility">visibility</span>
              Ver contenido
            </button>
          </div>
        </div>
      </section>

      <!-- Storage Information -->
      <section class="bg-surface-container-low p-8 rounded-xl">
        <div class="flex justify-between items-end mb-4">
          <div>
            <h2 class="font-headline text-xl font-bold tracking-tight mb-1">Almacenamiento</h2>
            <p class="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Memoria Flash Interna</p>
          </div>
          <div class="text-right">
            <span class="text-primary font-bold text-lg">12.4 GB</span>
            <span class="text-on-surface-variant text-sm"> / 16 GB</span>
          </div>
        </div>
        <div class="w-full h-3 bg-surface-container-highest rounded-full overflow-hidden">
          <div class="h-full bg-gradient-to-r from-primary to-primary-container w-[78%] rounded-full shadow-[0_0_12px_rgba(255,140,147,0.3)]"></div>
        </div>
        <div class="mt-6 grid grid-cols-2 gap-4">
          <div class="bg-surface-container p-4 rounded-lg border border-outline-variant/10">
            <p class="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant mb-1">Archivos de Audio</p>
            <p class="font-headline font-bold">142 Pistas</p>
          </div>
          <div class="bg-surface-container p-4 rounded-lg border border-outline-variant/10">
            <p class="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant mb-1">Espacio Libre</p>
            <p class="font-headline font-bold">3.6 GB</p>
          </div>
        </div>
      </section>

      <!-- Decorative Visual -->
      <div class="relative h-48 rounded-xl overflow-hidden group">
        <div class="w-full h-full bg-gradient-to-br from-surface-container-high to-surface-container-highest flex items-center justify-center">
          <span class="material-symbols-outlined text-primary/40 text-8xl">graphic_eq</span>
        </div>
        <div class="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent"></div>
        <div class="absolute bottom-6 left-6">
          <span class="bg-primary/20 text-primary text-[10px] font-black uppercase tracking-[0.2em] px-3 py-1 rounded-full backdrop-blur-md">Hardware Synced</span>
        </div>
      </div>
    </div>

    <!-- RIGHT COLUMN: File Upload Queue -->
    <div class="lg:col-span-7">
      <section class="bg-surface-container-low p-1 rounded-xl flex flex-col min-h-[600px]">
        <!-- Header -->
        <div class="p-8 flex items-center justify-between">
          <div>
            <h2 class="font-headline text-2xl font-bold tracking-tight">Cola de Carga</h2>
            <p class="text-on-surface-variant text-sm mt-1">Selecciona los archivos .mp3 o .flac para transferir.</p>
          </div>
          <label class="bg-surface-bright hover:bg-surface-container-highest text-white font-bold py-3 px-6 rounded-full transition-all active:scale-95 flex items-center gap-2 border border-outline-variant/20 cursor-pointer">
            <span class="material-symbols-outlined text-xl" data-icon="upload_file">upload_file</span>
            Buscar archivos
            <input type="file" accept=".mp3,.flac" multiple class="hidden" (change)="onFilesSelected($event)"/>
          </label>
        </div>

        <!-- Files Table -->
        <div class="flex-1 overflow-auto px-4">
          <table class="w-full border-separate border-spacing-y-3">
            <thead>
              <tr class="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant text-left">
                <th class="px-4 pb-2">Nombre del archivo</th>
                <th class="px-4 pb-2">Tamaño</th>
                <th class="px-4 pb-2">Estado</th>
                <th class="px-4 pb-2 text-right">Acción</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let file of queue; let i = index" class="group">
                <td class="px-4 py-4 bg-surface-container group-hover:bg-surface-container-highest rounded-l-xl">
                  <div class="flex items-center gap-3">
                    <div class="w-10 h-10 bg-surface-container-high rounded flex items-center justify-center">
                      <span class="material-symbols-outlined text-primary text-xl">audio_file</span>
                    </div>
                    <div>
                      <p class="font-bold text-sm truncate max-w-[160px]">{{ file.name }}</p>
                      <p class="text-[10px] text-on-surface-variant font-medium">{{ file.type }}</p>
                    </div>
                  </div>
                </td>
                <td class="px-4 py-4 bg-surface-container group-hover:bg-surface-container-highest">
                  <span class="text-sm font-medium">{{ file.size }}</span>
                </td>
                <td class="px-4 py-4 bg-surface-container group-hover:bg-surface-container-highest">
                  <div class="flex items-center gap-2">
                    <span *ngIf="file.status === 'ready'" class="material-symbols-outlined text-secondary text-sm">check_circle</span>
                    <span *ngIf="file.status === 'pending'" class="material-symbols-outlined text-primary text-sm animate-pulse">pending</span>
                    <span *ngIf="file.status === 'uploading'" class="material-symbols-outlined text-secondary text-sm animate-spin">sync</span>
                    <span *ngIf="file.status === 'done'" class="material-symbols-outlined text-secondary text-sm">task_alt</span>
                    <span [class]="{
                      'text-[10px] font-bold uppercase tracking-wider text-secondary': file.status === 'ready' || file.status === 'done',
                      'text-[10px] font-bold uppercase tracking-wider text-primary': file.status === 'pending' || file.status === 'uploading'
                    }">
                      {{ file.status === 'ready' ? 'Listo' : file.status === 'pending' ? 'Pendiente' : file.status === 'uploading' ? 'Subiendo...' : 'Completado' }}
                    </span>
                  </div>
                </td>
                <td class="px-4 py-4 bg-surface-container group-hover:bg-surface-container-highest rounded-r-xl text-right">
                  <button (click)="removeFile(i)" class="text-on-surface-variant hover:text-error transition-colors">
                    <span class="material-symbols-outlined text-xl">delete</span>
                  </button>
                </td>
              </tr>

              <!-- Drop zone row (always visible) -->
              <tr class="opacity-30">
                <td class="px-4 py-8 text-center text-xs font-medium italic border-2 border-dashed border-outline-variant/30 rounded-xl" colspan="4">
                  Arrastra y suelta más archivos aquí para ponerlos en cola
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Action Buttons -->
        <div class="p-8 mt-auto flex items-center justify-end gap-4 border-t border-outline-variant/10">
          <button (click)="clearQueue()" class="px-8 py-3 rounded-full text-on-surface-variant hover:text-white font-bold transition-all active:scale-95">
            Cancelar
          </button>
          <button
            (click)="startUpload()"
            [disabled]="queue.length === 0 || !isConnected"
            class="bg-gradient-to-r from-primary to-primary-container text-on-primary px-10 py-3 rounded-full font-bold uppercase tracking-[0.05em] shadow-[0_8px_32px_rgba(255,140,147,0.2)] hover:shadow-[0_8px_32px_rgba(255,140,147,0.4)] transition-all active:scale-95 flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed">
            <span class="material-symbols-outlined text-xl">cloud_upload</span>
            Subir
          </button>
        </div>
      </section>
    </div>

  </div>
</div>
  `
})
export class SyncComponent {
  ipAddress = '192.168.1.15';
  isConnected = false;

  queue: QueueFile[] = [
    { name: 'midnight_echoes.mp3', size: '8.4 MB', type: 'AUDIO/MPEG', status: 'ready' },
    { name: 'neon_dreams_extended.flac', size: '42.1 MB', type: 'AUDIO/FLAC', status: 'pending' },
  ];

  testConnection() {
    // Simulate ping to ESP32
    this.isConnected = false;
    setTimeout(() => {
      // In a real app: this.espService.checkConnection(this.ipAddress)
      this.isConnected = !!this.ipAddress;
    }, 800);
  }

  onFilesSelected(event: Event) {
    const files = (event.target as HTMLInputElement).files;
    if (!files) return;
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const sizeMB = (f.size / (1024 * 1024)).toFixed(1);
      this.queue.push({
        name: f.name,
        size: sizeMB + ' MB',
        type: f.type.toUpperCase() || 'AUDIO',
        status: 'ready'
      });
    }
  }

  removeFile(index: number) {
    this.queue.splice(index, 1);
  }

  clearQueue() {
    this.queue = [];
  }

  startUpload() {
    this.queue = this.queue.map(f => ({ ...f, status: 'pending' as const }));
    // In a real app: iterate and POST each file to the ESP32 IP
  }
}
