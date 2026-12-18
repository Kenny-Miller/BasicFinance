import { inject, Service, Signal } from '@angular/core';

import { ApiClient } from '../../core/data-access/api-client';
import { GlobalStore } from '../../core/store/global-store';
import { TimePeriod } from '../../shared/data/time-period';

/**
 * Spending page store, provided by the page. It holds no state: each method takes the signals
 * one tile depends on and returns that tile's resource, so call each once, in a field initializer.
 */
@Service({ autoProvided: false })
export class SpendingStore {
  private readonly api = inject(ApiClient);

  /** The transaction categories keyed by code. */
  readonly categoriesByCode = inject(GlobalStore).transactionCategoriesByCode;

  /** The income, spend and per-category spending of the period containing `date`. */
  spending(timePeriod: Signal<TimePeriod>, date: Signal<Date>) {
    return this.api.spendingByPeriod(() => ({
      date: date(),
      timePeriod: timePeriod(),
    }));
  }
}
