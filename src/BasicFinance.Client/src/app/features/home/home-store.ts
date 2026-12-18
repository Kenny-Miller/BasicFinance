import { inject, Service, Signal } from '@angular/core';

import { ApiClient, LookbackRange } from '../../core/data-access/api-client';
import { mapResource } from '../../core/resource/map-resource';
import { withPreviousValue } from '../../core/resource/with-previous-value';
import { GlobalStore } from '../../core/store/global-store';
import { DEFAULT_TIME_PERIOD } from '../../shared/data/time-period';

/** How many transactions the "Recent transactions" tile shows, newest first. */
export const RECENT_TRANSACTIONS_COUNT = 5;

/**
 * Home page store, provided by the page. It holds no state: each method takes the signals one
 * tile depends on and returns that tile's resource, so call each once, in a field initializer.
 */
@Service({ autoProvided: false })
export class HomeStore {
  private readonly api = inject(ApiClient);

  /** The account types keyed by code. */
  readonly accountTypesByCode = inject(GlobalStore).accountTypesByCode;

  /** The net worth series over `range`. Keeps the previous series while another range loads. */
  networth(range: Signal<LookbackRange>) {
    return withPreviousValue(this.api.networth(() => ({ range: range() })));
  }

  /** The balances per account type for the current period. */
  balancesByType() {
    return this.api.accountBalancesByType(() => ({
      timePeriod: DEFAULT_TIME_PERIOD,
    }));
  }

  /** This month's cumulative spending against last month's. */
  spending() {
    return this.api.spendingOverTime(() => ({ timePeriod: 'Monthly' }));
  }

  /** Income and spend per month over the last six months. */
  cashflow() {
    return this.api.cashflowOverTime(() => ({ range: 'SixMonths' }));
  }

  /** The newest transactions. */
  recentTransactions() {
    const transactions = this.api.transactions(() => ({
      page: 1,
      pageSize: RECENT_TRANSACTIONS_COUNT,
      sortField: 'date',
      sortDirection: 'desc',
    }));
    return mapResource(transactions, list => list.items);
  }
}
