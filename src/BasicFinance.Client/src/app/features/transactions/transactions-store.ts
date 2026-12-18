import { inject, Service, Signal } from '@angular/core';

import { Account, ApiClient, TransactionFilters } from '../../core/data-access/api-client';
import { mapResource } from '../../core/resource/map-resource';
import { withPreviousValue } from '../../core/resource/with-previous-value';
import { GlobalStore } from '../../core/store/global-store';
import { TimePeriod } from '../../shared/data/time-period';

/** Orders accounts by name, ignoring case and accents. */
function byName(a: Account, b: Account): number {
  return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
}

/**
 * Transactions page store, provided by the page. It holds no state: each method takes the signals
 * one tile depends on and returns that tile's resource, so call each once, in a field initializer.
 */
@Service({ autoProvided: false })
export class TransactionsStore {
  private readonly api = inject(ApiClient);
  private readonly globalStore = inject(GlobalStore);

  /** The transaction types the filters offer. */
  readonly transactionTypes = this.globalStore.transactionTypes;

  /** The transaction categories the filters offer. */
  readonly transactionCategories = this.globalStore.transactionCategories;

  /**
   * The headline totals of the period containing `date`, and of the period before it. Keeps the
   * previous totals while another period loads.
   */
  summary(timePeriod: Signal<TimePeriod>, date: Signal<Date>) {
    return withPreviousValue(
      this.api.transactionSummary(() => ({
        date: date(),
        timePeriod: timePeriod(),
      })),
    );
  }

  /** All of the user's active accounts, by name, for the account filter. */
  accounts() {
    return mapResource(this.api.myAccounts(), accounts => [...accounts].sort(byName));
  }

  /**
   * One page of the filtered transactions, newest first. Keeps the previous page while the next
   * one loads.
   */
  transactions(
    filters: Signal<TransactionFilters>,
    page: Signal<number>,
    pageSize: Signal<number>,
  ) {
    return withPreviousValue(
      this.api.transactions(() => ({
        ...filters(),
        page: page(),
        pageSize: pageSize(),
        sortField: 'date',
        sortDirection: 'desc',
      })),
    );
  }
}
