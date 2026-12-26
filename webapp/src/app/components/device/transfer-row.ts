import { Component, computed, input, output } from '@angular/core';
import type { Transfer } from '../../types/device';
import { PillButton } from '../pill-button';

@Component({
  selector: 'app-transfer-row',
  imports: [PillButton],
  host: { class: 'flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-rule py-3' },
  template: `
    <div class="min-w-0 flex-1">
      <p class="truncate text-lg font-semibold">{{ transfer().title }}</p>
      <p [class]="failed() ? 'text-terracotta' : 'text-muted'">{{ detail() }}</p>
    </div>
    @if (failed()) {
      <app-pill-button icon="refresh" label="Reintentar" (click)="retry.emit()" />
    }
  `,
})
export class TransferRow {
  readonly transfer = input.required<Transfer>();
  readonly retry = output();

  protected readonly failed = computed(() => this.transfer().state === 'failed');
  protected readonly detail = computed(() => {
    const { state, sent, total, error } = this.transfer();
    if (state === 'failed') return error;
    return state === 'waiting' ? 'En espera' : `Pasando ${sent} de ${total}`;
  });
}
