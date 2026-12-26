import { Component } from '@angular/core';
import { ContentPanel } from '../../components/content-panel';

@Component({
  selector: 'app-albums',
  imports: [ContentPanel],
  template: `<app-content-panel heading="Álbumes" />`,
})
export class Albums {}
