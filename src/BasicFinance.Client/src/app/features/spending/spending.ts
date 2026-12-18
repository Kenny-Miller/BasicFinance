import { Component, inject, signal } from '@angular/core';

import { DEFAULT_TIME_PERIOD, TimePeriod } from '../../shared/data/time-period';
import { AppPageHeader } from '../../shared/ui/app-page-header/app-page-header';
import { TileError } from '../../shared/ui/tile-error/tile-error';
import { TimePeriodSelector } from '../../shared/ui/time-period-selector/time-period-selector';
import { CategoryBreakdownList } from './components/category-breakdown-list/category-breakdown-list';
import { SpendingSkeleton } from './components/spending-skeleton/spending-skeleton';
import { SpendingSummaryTile } from './components/spending-summary-tile/spending-summary-tile';
import { SpendingStore } from './spending-store';

@Component({
  selector: 'app-spending',
  imports: [
    AppPageHeader,
    CategoryBreakdownList,
    SpendingSkeleton,
    SpendingSummaryTile,
    TileError,
    TimePeriodSelector,
  ],
  providers: [SpendingStore],
  templateUrl: './spending.html',
  styleUrl: './spending.css',
})
export class Spending {
  private readonly store = inject(SpendingStore);

  protected readonly selectedTimePeriod = signal<TimePeriod>(DEFAULT_TIME_PERIOD);
  protected readonly selectedDate = signal(new Date());

  protected readonly categoriesByCode = this.store.categoriesByCode;
  protected readonly spending = this.store.spending(this.selectedTimePeriod, this.selectedDate);
}
