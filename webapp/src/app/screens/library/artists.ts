import { Component } from '@angular/core';
import { ContentPanel } from '../../components/content-panel';

@Component({
  selector: 'app-artists',
  imports: [ContentPanel],
  template: `<app-content-panel heading="Artistas" />`,
})
export class Artists {}
