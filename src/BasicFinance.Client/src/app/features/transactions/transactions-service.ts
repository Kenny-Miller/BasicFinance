import {
  Injectable,
  Resource,
  Signal,
  computed,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';

import type { ListResult } from '../../core/api/list-result';
import { Account, AccountClient } from '../../core/data-access/account-client';
import {
  Transaction,
  TransactionClient,
  TransactionFilters,
  TransactionPeriodSummary,
  TransactionSummaryResponse,
} from '../../core/data-access/transaction-client';
import { PageService } from '../../core/page/page.service';
import { DEFAULT_TIME_PERIOD, TimePeriod } from '../../shared/data/time-period';

export interface TransactionsData {
  accounts: ListResult<Account>;
  transactions: ListResult<Transaction>;
  transactionSummary: TransactionSummaryResponse;
}

const EMPTY_ACCOUNTS: ListResult<Account> = {
  page: 1,
  pageCount: 0,
  totalCount: 0,
  pageSize: 100,
  items: [],
};

const EMPTY_TRANSACTIONS: ListResult<Transaction> = {
  page: 1,
  pageCount: 0,
  totalCount: 0,
  pageSize: 10,
  items: [],
};

const EMPTY_PERIOD_SUMMARY: TransactionPeriodSummary = {
  totalCount: 0,
  totalSpend: 0,
  totalIncome: 0,
  netFlow: 0,
};

const EMPTY_TRANSACTION_SUMMARY: TransactionSummaryResponse = {
  currentStart: '',
  currentEnd: '',
  previousStart: '',
  previousEnd: '',
  currentPeriod: EMPTY_PERIOD_SUMMARY,
  previousPeriod: EMPTY_PERIOD_SUMMARY,
};

function latestValue<T>(resource: Resource<T | undefined>): Signal<T | undefined> {
  return linkedSignal<T | undefined, T | undefined>({
    source: () => (resource.hasValue() ? resource.value() : undefined),
    computation: (value, previous) => value ?? previous?.value,
  }).asReadonly();
}

@Injectable({
  providedIn: 'root',
})
export class TransactionsService {
  private readonly transactionsClient = inject(TransactionClient);
  private readonly accountClient = inject(AccountClient);
  private readonly pageService = inject(PageService);

  readonly selectedTimePeriod = signal<TimePeriod>(DEFAULT_TIME_PERIOD);
  readonly selectedDate = signal(new Date());
  readonly pageSize = signal<number>(10);
  readonly sortField = signal<string>('date');
  readonly sortDirection = signal<string>('desc');
  private readonly filterState = signal<TransactionFilters>({});

  /** The filters applied to the transaction list. */
  readonly filters = this.filterState.asReadonly();

  /** The current page, reset to the first page whenever the filters change. */
  readonly page = linkedSignal({ source: this.filters, computation: () => 1 });

  private readonly listAccounts = this.accountClient.listAccounts(
    signal(1),
    signal(100),
    signal('name'),
    signal('asc'),
    signal({}),
  );

  private readonly listTransactions = this.transactionsClient.listTransactions(
    this.page,
    this.pageSize,
    this.sortField,
    this.sortDirection,
    this.filters,
  );

  private readonly transactionSummary = this.transactionsClient.transactionSummaryResource(
    this.selectedDate,
    this.selectedTimePeriod,
  );

  private readonly latestAccounts = latestValue(this.listAccounts);
  private readonly latestTransactions = latestValue(this.listTransactions);
  private readonly latestTransactionSummary = latestValue(this.transactionSummary);

  /** True until the page data has loaded once; later loads keep showing the previous data. */
  readonly loading = computed(
    () =>
      this.pageService.loading() ||
      !this.latestAccounts() ||
      !this.latestTransactions() ||
      !this.latestTransactionSummary(),
  );

  /** The global transaction types, shared via page-level state. */
  readonly transactionTypes = this.pageService.transactionTypes;

  /** The global transaction categories, shared via page-level state. */
  readonly transactionCategories = this.pageService.transactionCategories;

  readonly transactionsLoading = computed(() => !this.listTransactions.hasValue());

  readonly error = computed(
    () =>
      this.pageService.error() ||
      this.listAccounts.error() ||
      this.listTransactions.error() ||
      this.transactionSummary.error(),
  );

  /** The latest loaded page data, kept while new data loads. */
  readonly data = computed<TransactionsData>(() => ({
    accounts: this.latestAccounts() ?? EMPTY_ACCOUNTS,
    transactions: this.latestTransactions() ?? EMPTY_TRANSACTIONS,
    transactionSummary: this.latestTransactionSummary() ?? EMPTY_TRANSACTION_SUMMARY,
  }));

  updateFilters(filters: TransactionFilters): void {
    this.filterState.set(filters);
  }

  refetchAll(): void {
    this.pageService.refetchAll();
    this.listAccounts.reload();
    this.listTransactions.reload();
    this.transactionSummary.reload();
  }
}
