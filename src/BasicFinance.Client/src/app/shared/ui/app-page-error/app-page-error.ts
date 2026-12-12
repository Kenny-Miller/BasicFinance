import { Component, input, output } from '@angular/core';

import { HlmButtonImports } from '@spartan-ng/helm/button';

@Component({
  imports: [HlmButtonImports],
  selector: 'app-page-error',
  styleUrl: './app-page-error.css',
  templateUrl: './app-page-error.html',
})
export class AppPageError {
  readonly errorText = input.required<string>();
  readonly reloadPage = output<void>();

  reloadPageData() {
    this.reloadPage.emit();
  }
}
