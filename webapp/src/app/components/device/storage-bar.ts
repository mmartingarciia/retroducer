import { Component, computed, input } from '@angular/core';
import { formatBytes } from '../../utils/format-bytes';

@Component({
  selector: 'app-storage-bar',
  host: { class: 'block' },
  template: `
    <p class="mb-2 text-lg font-semibold">{{ label() }}</p>
    <div class="h-3 overflow-hidden rounded-full bg-rule" aria-hidden="true">
      <div class="h-full rounded-full bg-terracotta" [style.width.%]="usedPercent()"></div>
    </div>
  `,
})
export class StorageBar {
  readonly freeBytes = input.required<number>();
  readonly totalBytes = input.required<number>();

  protected readonly label = computed(
    () => `${formatBytes(this.freeBytes())} libres de ${formatBytes(this.totalBytes())}`,
  );
  protected readonly usedPercent = computed(
    () => 100 * (1 - this.freeBytes() / (this.totalBytes() || 1)),
  );
}
