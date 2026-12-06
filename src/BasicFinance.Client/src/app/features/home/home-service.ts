import { computed, inject, Injectable, signal } from '@angular/core';

import { InsightClient, LookbackRange } from '../../core/data-access/insight-client';
import { TransactionClient } from '../../core/data-access/transaction-client';
import { withPreviousValue } from '../../core/data-access/with-previous-value';
import { PageService } from '../../core/page/page.service';
import { DEFAULT_TIME_PERIOD } from '../../shared/data/time-period';

/** How many transactions the "Recent transactions" tile shows, newest first. */
export const RECENT_TRANSACTIONS_COUNT = 5;

@Injectable({
  providedIn: 'root',
})
export class HomeService {
  readonly networthLookbackRange = signal<LookbackRange>('OneYear');

  private readonly insightClient = inject(InsightClient);
  private readonly transactionsClient = inject(TransactionClient);
  private readonly pageService = inject(PageService);

  private readonly networthOverTimeSource = this.insightClient.networthResource(
    this.networthLookbackRange,
  );
  private readonly networthOverTimeResource = withPreviousValue(this.networthOverTimeSource);
  private readonly accountBalancesByTypeResource = this.insightClient.accountBalancesByTypeResource(
    signal(DEFAULT_TIME_PERIOD),
  );
  private readonly spendingOverTimeResource = this.insightClient.spendingOverTimeResource(
    signal('Monthly'),
  );
  private readonly cashflowResource = this.insightClient.cashflowOverTimeResource(
    signal('SixMonths'),
  );
  private readonly recentTransactionsResource = this.transactionsClient.listTransactions(
    signal(1),
    signal(RECENT_TRANSACTIONS_COUNT),
    signal('date'),
    signal('desc'),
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
   * Whether the net worth series is loading a new lookback range.
   */
  readonly networthRefreshing = computed(() => this.networthOverTimeResource.isLoading());

  /**
   * The home page data, or `undefined` while page-level state or any home page resource is still
   * loading or has failed.
   */
  readonly data = computed(() => {
    if (
      !this.networthOverTimeResource.hasValue() ||
      this.pageService.loading() ||
      !this.accountBalancesByTypeResource.hasValue() ||
      !this.spendingOverTimeResource.hasValue() ||
      !this.cashflowResource.hasValue() ||
      !this.recentTransactionsResource.hasValue()
    ) {
      return undefined;
    }

    return {
      networthOverTime: this.networthOverTimeResource.value(),
      accountBalancesByType: this.accountBalancesByTypeResource.value(),
      spendingOverTime: this.spendingOverTimeResource.value(),
      cashflow: this.cashflowResource.value(),
      recentTransactions: this.recentTransactionsResource.value(),
    };
  });

  /**
   * Refetches page-level state and every home page resource.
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
