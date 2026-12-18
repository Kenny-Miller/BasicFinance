import { Component, input, output } from '@angular/core';

import { AppPageError } from '../app-page-error/app-page-error';

@Component({
  selector: 'app-tile-error',
  imports: [AppPageError],
  templateUrl: './tile-error.html',
  styleUrl: './tile-error.css',
})
export class TileError {
  readonly title = input.required<string>();
  readonly errorText = input.required<string>();
  readonly retry = output<void>();
}
