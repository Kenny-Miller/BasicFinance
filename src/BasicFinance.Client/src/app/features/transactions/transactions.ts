import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { TransactionFilters } from '../../core/data-access/api-client';
import { DEFAULT_TIME_PERIOD, TimePeriod } from '../../shared/data/time-period';
import { periodLabel, stepSelectedDate } from '../../shared/data/time-period-range';
import { AppPageHeader } from '../../shared/ui/app-page-header/app-page-header';
import { Paginator } from '../../shared/ui/paginator/paginator';
import { TileError } from '../../shared/ui/tile-error/tile-error';
import { TimePeriodSelector } from '../../shared/ui/time-period-selector/time-period-selector';
import { TransactionsListSkeleton } from '../../shared/ui/transactions/transactions-list-skeleton/transactions-list-skeleton';
import { TransactionsList } from '../../shared/ui/transactions/transactions-list/transactions-list';
import { TransactionAmountTile } from './components/transaction-amount-tile/transaction-amount-tile';
import { TransactionCountTile } from './components/transaction-count-tile/transaction-count-tile';
import { TransactionFilterTile } from './components/transaction-filter-tile/transaction-filter-tile';
import { TransactionSummarySkeleton } from './components/transaction-summary-skeleton/transaction-summary-skeleton';
import { TransactionsStore } from './transactions-store';

/** A query param value: repeated keys arrive as an array. */
type QueryParam = string | string[] | undefined;

function dateParam(value: QueryParam): string | undefined {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : undefined;
}

function numberParam(value: QueryParam): number | undefined {
  const number = typeof value === 'string' && value ? Number(value) : Number.NaN;
  return Number.isFinite(number) ? number : undefined;
}

function listParam(value: QueryParam): string[] | undefined {
  const nonEmpty = [value ?? []].flat().filter(item => item.length > 0);
  return nonEmpty.length > 0 ? nonEmpty : undefined;
}

function searchParam(value: QueryParam): string | undefined {
  return (typeof value === 'string' && value.trim()) || undefined;
}

@Component({
  selector: 'app-transactions',
  imports: [
    AppPageHeader,
    Paginator,
    TileError,
    TimePeriodSelector,
    TransactionAmountTile,
    TransactionCountTile,
    TransactionFilterTile,
    TransactionSummarySkeleton,
    TransactionsList,
    TransactionsListSkeleton,
  ],
  providers: [TransactionsStore],
  templateUrl: './transactions.html',
  styleUrl: './transactions.css',
})
export class Transactions {
  private readonly store = inject(TransactionsStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  /** The `startDate` URL query param (`yyyy-MM-dd`). */
  readonly startDate = input(undefined, { transform: dateParam });
  /** The `endDate` URL query param (`yyyy-MM-dd`). */
  readonly endDate = input(undefined, { transform: dateParam });
  /** The `minAmount` URL query param. */
  readonly minAmount = input(undefined, { transform: numberParam });
  /** The `maxAmount` URL query param. */
  readonly maxAmount = input(undefined, { transform: numberParam });
  /** The repeated `transactionTypeCodes` URL query param. */
  readonly transactionTypeCodes = input(undefined, { transform: listParam });
  /** The repeated `transactionCategoryCodes` URL query param. */
  readonly transactionCategoryCodes = input(undefined, { transform: listParam });
  /** The repeated `accountIds` URL query param. */
  readonly accountIds = input(undefined, { transform: listParam });
  /** The `search` URL query param, trimmed. */
  readonly search = input(undefined, { transform: searchParam });

  /** The filters in the URL query, which the list applies. */
  protected readonly filters = computed<TransactionFilters>(() => ({
    startDate: this.startDate(),
    endDate: this.endDate(),
    minAmount: this.minAmount(),
    maxAmount: this.maxAmount(),
    transactionTypeCodes: this.transactionTypeCodes(),
    transactionCategoryCodes: this.transactionCategoryCodes(),
    accountIds: this.accountIds(),
    search: this.search(),
  }));

  protected readonly selectedTimePeriod = signal<TimePeriod>(DEFAULT_TIME_PERIOD);
  protected readonly selectedDate = signal(new Date());
  protected readonly pageSize = signal(10);
  /** The list page, back to the first whenever the filters change. */
  protected readonly page = linkedSignal({ source: this.filters, computation: () => 1 });

  protected readonly transactionTypes = this.store.transactionTypes;
  protected readonly transactionCategories = this.store.transactionCategories;

  protected readonly summary = this.store.summary(this.selectedTimePeriod, this.selectedDate);
  protected readonly accounts = this.store.accounts();
  protected readonly transactions = this.store.transactions(this.filters, this.page, this.pageSize);

  /** Names the comparison period, e.g. "September 2026" in "$4,220.00 in September 2026". */
  protected readonly previousLabel = computed(() => {
    const period = this.selectedTimePeriod();
    return periodLabel(period, stepSelectedDate(this.selectedDate(), period, 'previous'));
  });

  /** Writes the filters to the URL query, which then updates the transaction list. */
  protected updateFilters(filters: TransactionFilters): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: filters,
      replaceUrl: true,
    });
  }
}
