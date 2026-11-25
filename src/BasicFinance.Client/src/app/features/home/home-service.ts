import { computed, inject, Injectable, signal } from '@angular/core';

import {
  InsightClient,
  InsightFilters,
  LookbackRange,
} from '../../core/data-access/insight-client';
import { TransactionClient } from '../../core/data-access/transaction-client';
import { withPreviousValue } from '../../core/data-access/with-previous-value';
import { PageService } from '../../core/page/page.service';
import { DEFAULT_TIME_PERIOD, TimePeriod } from '../../shared/data/time-period';

@Injectable({
  providedIn: 'root',
})
export class HomeService {
  readonly networthLookbackRange = signal<LookbackRange>('OneYear');
  readonly cashflowFilter = signal<InsightFilters>({});

  private readonly insightClient = inject(InsightClient);
  private readonly transactionsClient = inject(TransactionClient);
  private readonly pageService = inject(PageService);

  private readonly timePeriod = signal<TimePeriod>(DEFAULT_TIME_PERIOD);
  // The raw resource is kept for reload(); everything else reads the wrapped one so a range change
  // keeps the current chart instead of dropping `data` back to `undefined`.
  private readonly networthOverTimeSource = this.insightClient.networthResource(
    this.networthLookbackRange,
  );
  private readonly networthOverTimeResource = withPreviousValue(this.networthOverTimeSource);
  private readonly accountBalancesByTypeResource = this.insightClient.accountBalancesByTypeResource(
    this.timePeriod,
  );
  private readonly spendingOverTimeResource = this.insightClient.spendingOverTimeResource(
    signal('Monthly'),
  );
  private readonly cashflowResource = this.insightClient.cashflowOverTimeResource(
    signal('SixMonths'),
    this.cashflowFilter,
  );
  private readonly recentTransactionsResource = this.transactionsClient.listTransactions(
    signal(1),
    signal(5),
    signal(''),
    signal(''),
    signal({}),
  );

  /** The first error from page-level state or any home page resource, or `undefined` if none. */
  readonly error = computed(
    () =>
      this.pageService.error() ??
      this.networthOverTimeResource.error() ??
      this.accountBalancesByTypeResource.error() ??
      this.spendingOverTimeResource.error() ??
      this.cashflowResource.error() ??
      this.recentTransactionsResource.error(),
  );

  /**
   * Whether the net worth series is loading a new lookback range. `data` keeps the previous series
   * until the new one arrives.
   */
  readonly networthRefreshing = computed(() => this.networthOverTimeResource.isLoading());

  /**
   * The home page data, or `undefined` while page-level state or any home page resource is still
   * loading or has failed. Check `error` first to tell the two apart. Changing
   * `networthLookbackRange` after the first load does not clear it; see `networthRefreshing`.
   */
  readonly data = computed(() => {
    const networthOverTime = this.networthOverTimeResource;
    const accountBalancesByType = this.accountBalancesByTypeResource;
    const spendingOverTime = this.spendingOverTimeResource;
    const cashflow = this.cashflowResource;
    const recentTransactions = this.recentTransactionsResource;

    // hasValue() is false for a failed resource, so value() (which throws in the error state)
    // is only read once every resource has loaded. The wrapped networth resource only keeps a
    // value it was read with, so it is read before the page-level short-circuit.
    if (
      !networthOverTime.hasValue() ||
      this.pageService.loading() ||
      !accountBalancesByType.hasValue() ||
      !spendingOverTime.hasValue() ||
      !cashflow.hasValue() ||
      !recentTransactions.hasValue()
    ) {
      return undefined;
    }

    return {
      networthOverTime: networthOverTime.value(),
      accountBalancesByType: accountBalancesByType.value(),
      spendingOverTime: spendingOverTime.value(),
      cashflow: cashflow.value(),
      recentTransactions: recentTransactions.value(),
    };
  });

  /**
   * Refetches page-level state and every home page resource. `data` keeps its current value
   * until the new values arrive.
   */
  refetchAll(): void {
    this.pageService.refetchAll();
    this.networthOverTimeSource.reload();
    this.accountBalancesByTypeResource.reload();
    this.spendingOverTimeResource.reload();
    this.cashflowResource.reload();
    this.recentTransactionsResource.reload();
  }
}
