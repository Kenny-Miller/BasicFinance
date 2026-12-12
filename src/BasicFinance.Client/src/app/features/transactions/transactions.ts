import { Component, computed, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, ParamMap, Router } from '@angular/router';

import { TransactionFilters } from '../../core/data-access/transaction-client';
import { periodLabel, stepSelectedDate } from '../../shared/data/time-period-range';
import { AppPageError } from '../../shared/ui/app-page-error/app-page-error';
import { AppPageHeader } from '../../shared/ui/app-page-header/app-page-header';
import { Paginator } from '../../shared/ui/paginator/paginator';
import { TimePeriodSelector } from '../../shared/ui/time-period-selector/time-period-selector';
import { TransactionsListSkeleton } from '../../shared/ui/transactions/transactions-list-skeleton/transactions-list-skeleton';
import { TransactionsList } from '../../shared/ui/transactions/transactions-list/transactions-list';
import { TransactionAmountTile } from './components/transaction-amount-tile/transaction-amount-tile';
import { TransactionCountTile } from './components/transaction-count-tile/transaction-count-tile';
import { TransactionFilterTile } from './components/transaction-filter-tile/transaction-filter-tile';
import { TransactionsSkeleton } from './components/transactions-skeleton/transactions-skeleton';
import { TransactionsService } from './transactions-service';

function dateParam(value: string | null): string | undefined {
  return value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : undefined;
}

function numberParam(value: string | null): number | undefined {
  const number = value ? Number(value) : Number.NaN;
  return Number.isFinite(number) ? number : undefined;
}

function listParam(values: string[]): string[] | undefined {
  const nonEmpty = values.filter(value => value.length > 0);
  return nonEmpty.length > 0 ? nonEmpty : undefined;
}

function filtersFrom(params: ParamMap): TransactionFilters {
  return {
    startDate: dateParam(params.get('startDate')),
    endDate: dateParam(params.get('endDate')),
    minAmount: numberParam(params.get('minAmount')),
    maxAmount: numberParam(params.get('maxAmount')),
    transactionTypeCodes: listParam(params.getAll('transactionTypeCodes')),
    transactionCategoryCodes: listParam(params.getAll('transactionCategoryCodes')),
    accountIds: listParam(params.getAll('accountIds')),
    search: params.get('search')?.trim() || undefined,
  };
}

@Component({
  selector: 'app-transactions',
  imports: [
    TimePeriodSelector,
    TransactionsList,
    TransactionsListSkeleton,
    Paginator,
    TransactionsSkeleton,
    AppPageHeader,
    AppPageError,
    TransactionCountTile,
    TransactionAmountTile,
    TransactionFilterTile,
  ],
  templateUrl: './transactions.html',
  styleUrl: './transactions.css',
})
export class Transactions {
  private readonly transactionService = inject(TransactionsService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly selectedTimePeriod = this.transactionService.selectedTimePeriod;
  protected readonly selectedDate = this.transactionService.selectedDate;
  protected readonly page = this.transactionService.page;
  protected readonly pageSize = this.transactionService.pageSize;
  protected readonly filters = this.transactionService.filters;
  protected readonly loading = this.transactionService.loading;
  protected readonly transactionsLoading = this.transactionService.transactionsLoading;
  protected readonly error = this.transactionService.error;
  protected readonly data = this.transactionService.data;
  protected readonly transactionTypes = this.transactionService.transactionTypes;
  protected readonly transactionCategories = this.transactionService.transactionCategories;

  /** Names the comparison period, e.g. "September 2026" in "$4,220.00 in September 2026". */
  protected readonly previousLabel = computed(() => {
    const period = this.selectedTimePeriod();
    return periodLabel(period, stepSelectedDate(this.selectedDate(), period, 'previous'));
  });

  constructor() {
    this.route.queryParamMap
      .pipe(takeUntilDestroyed())
      .subscribe(params => this.transactionService.updateFilters(filtersFrom(params)));
  }

  protected reloadPageData(): void {
    this.transactionService.refetchAll();
  }

  /** Writes the filters to the URL query, which then updates the transaction list. */
  protected updateFilters(filters: TransactionFilters): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: filters,
      replaceUrl: true,
    });
  }
}
