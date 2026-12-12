import { Component, computed, input, model, signal } from '@angular/core';

import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronLeft, lucideChevronRight, lucideCornerDownLeft } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import { HlmSelectImports } from '@spartan-ng/helm/select';

import { buildPaginationNumberWindow } from '../../data/pagination';

@Component({
  selector: 'app-paginator',
  imports: [HlmButtonImports, HlmFieldImports, HlmInputGroupImports, HlmSelectImports, NgIcon],
  providers: [
    provideIcons({
      lucideChevronLeft,
      lucideChevronRight,
      lucideCornerDownLeft,
    }),
  ],
  templateUrl: './paginator.html',
  styleUrl: './paginator.css',
})
export class Paginator {
  /**
   * The current page number (1-based index).
   */
  readonly page = model.required<number>();

  /**
   * The number of items to display per page.
   */
  readonly pageSize = model.required<number>();

  /**
   * The total number of items across all pages.
   */
  readonly totalCount = input.required<number>();

  /**
   * The prefix for the ids of the paginator's controls.
   */
  readonly id = input.required<string>();

  protected readonly pageSizeId = computed(() => `${this.id()}-page-size`);
  protected readonly pageSelectorId = computed(() => `${this.id()}-page-selector`);

  protected readonly pageSizeOptions = [10, 20, 50, 100];
  protected readonly pageSelector = signal<number | null>(null);
  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.totalCount() / this.pageSize())),
  );
  protected readonly rangeStart = computed(() =>
    this.totalCount() === 0 ? 0 : (this.page() - 1) * this.pageSize() + 1,
  );
  protected readonly rangeEnd = computed(() =>
    Math.min(this.page() * this.pageSize(), this.totalCount()),
  );
  protected readonly previousDisabled = computed(() => this.page() <= 1);
  protected readonly nextDisabled = computed(() => this.page() >= this.totalPages());
  protected readonly pageWindow = computed(() =>
    buildPaginationNumberWindow(this.totalPages(), this.page()),
  );

  protected changePage(page: number): void {
    this.page.set(page);
  }

  protected selectPageSize(pageSize: number | null | undefined): void {
    if (pageSize == null) {
      return;
    }

    this.pageSize.set(pageSize);
    this.page.set(1);
  }

  protected selectPage(): void {
    const target = this.pageSelector();
    if (target == null) {
      return;
    }

    this.pageSelector.set(null);
    this.changePage(Math.min(Math.max(1, Math.trunc(target)), this.totalPages()));
  }

  protected pageSelectorChanged(event: Event): void {
    const { valueAsNumber } = event.target as HTMLInputElement;
    this.pageSelector.set(Number.isNaN(valueAsNumber) ? null : valueAsNumber);
  }
}
