import { Component } from '@angular/core';
import { ContentPanel } from '../../components/content-panel';

@Component({
  selector: 'app-tracks',
  imports: [ContentPanel],
  template: `<app-content-panel heading="Temas" />`,
})
export class Tracks {}
