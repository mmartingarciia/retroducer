import { Component, input, output } from '@angular/core';

export interface ViewOption {
  id: string;
  label: string;
  disabled?: boolean;
}

@Component({
  selector: 'app-view-switch',
  template: `
    <div role="group" aria-label="Vista" class="flex gap-1 rounded-full bg-maroon p-1">
      @for (option of options(); track option.id) {
        <button
          type="button"
          class="rounded-full px-3.5 py-2 md:px-5 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60"
          [class]="option.id === selected() ? 'bg-cream text-ink' : 'text-cream'"
          [attr.aria-pressed]="option.id === selected()"
          [disabled]="option.disabled"
          [title]="option.disabled ? 'Todavía no está disponible' : ''"
          (click)="selectedChange.emit(option.id)"
        >
          {{ option.label }}
        </button>
      }
    </div>
  `,
})
export class ViewSwitch {
  readonly options = input.required<ViewOption[]>();
  readonly selected = input.required<string>();
  readonly selectedChange = output<string>();
}
