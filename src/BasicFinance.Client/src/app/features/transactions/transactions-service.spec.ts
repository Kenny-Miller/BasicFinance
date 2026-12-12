import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import type { ListResult } from '../../core/api/list-result';
import { Account, AccountClient } from '../../core/data-access/account-client';
import {
  Transaction,
  TransactionClient,
  TransactionSummaryResponse,
} from '../../core/data-access/transaction-client';
import { PageService } from '../../core/page/page.service';
import { DEFAULT_TIME_PERIOD } from '../../shared/data/time-period';
import { TransactionsService } from './transactions-service';

describe('TransactionsService', () => {
  let service: TransactionsService;

  let accountsValue = signal<ListResult<Account> | null>(null);
  let accountsHasValue = signal(false);
  let accountsError = signal<undefined | Error>(undefined);

  let transactionsValue = signal<ListResult<Transaction> | null>(null);
  let transactionsHasValue = signal(false);
  let transactionsError = signal<undefined | Error>(undefined);

  let summaryValue = signal<TransactionSummaryResponse | null>(null);
  let summaryHasValue = signal(false);
  let summaryError = signal<undefined | Error>(undefined);

  let institutionsLoading = signal(false);
  let institutionsError = signal<null | Error>(null);
  let refetchCounts = { accounts: 0, transactions: 0, summary: 0, institutions: 0 };

  beforeEach(() => {
    accountsValue = signal(null);
    accountsHasValue = signal(false);
    accountsError = signal(undefined);
    transactionsValue = signal(null);
    transactionsHasValue = signal(false);
    transactionsError = signal(undefined);
    summaryValue = signal(null);
    summaryHasValue = signal(false);
    summaryError = signal(undefined);
    institutionsLoading = signal(false);
    institutionsError = signal(null);
    refetchCounts = { accounts: 0, transactions: 0, summary: 0, institutions: 0 };

    TestBed.configureTestingModule({
      providers: [
        {
          provide: AccountClient,
          useValue: {
            listAccounts: () => ({
              hasValue: () => accountsHasValue(),
              error: () => accountsError(),
              value: () => accountsValue(),
              reload: () => {
                refetchCounts.accounts++;
                return true;
              },
            }),
          },
        },
        {
          provide: TransactionClient,
          useValue: {
            listTransactions: () => ({
              hasValue: () => transactionsHasValue(),
              error: () => transactionsError(),
              value: () => transactionsValue(),
              reload: () => {
                refetchCounts.transactions++;
                return true;
              },
            }),
            transactionSummaryResource: () => ({
              hasValue: () => summaryHasValue(),
              error: () => summaryError(),
              value: () => summaryValue(),
              reload: () => {
                refetchCounts.summary++;
                return true;
              },
            }),
          },
        },
        {
          provide: PageService,
          useValue: {
            loading: () => institutionsLoading(),
            error: () => institutionsError(),
            refetchAll: () => {
              refetchCounts.institutions++;
            },
            transactionTypes: () => [
              { id: 1, code: 'CR', name: 'Credit' },
              { id: 2, code: 'DR', name: 'Debit' },
            ],
            transactionCategories: () => [{ id: 1, code: 'UNC', name: 'Uncategorized' }],
          },
        },
      ],
    });
    service = TestBed.inject(TransactionsService);
  });

  it('should default to the default period on page one with descending date sort', () => {
    expect(service.selectedTimePeriod()).toBe(DEFAULT_TIME_PERIOD);
    expect(service.page()).toBe(1);
    expect(service.pageSize()).toBe(10);
    expect(service.sortField()).toBe('date');
    expect(service.sortDirection()).toBe('desc');
    expect(service.filters()).toEqual({});
  });

  it('should return to page one when the filters change', () => {
    service.page.set(3);

    service.updateFilters({ accountIds: ['acc-1'] });

    expect(service.page()).toBe(1);
  });

  function loadAll(): void {
    accountsValue.set({ page: 1, pageCount: 0, totalCount: 0, pageSize: 100, items: [] });
    accountsHasValue.set(true);
    transactionsValue.set({ page: 1, pageCount: 0, totalCount: 0, pageSize: 10, items: [] });
    transactionsHasValue.set(true);
    summaryValue.set({
      currentStart: '',
      currentEnd: '',
      previousStart: '',
      previousEnd: '',
      currentPeriod: { totalCount: 0, totalSpend: 0, totalIncome: 0, netFlow: 0 },
      previousPeriod: { totalCount: 0, totalSpend: 0, totalIncome: 0, netFlow: 0 },
    });
    summaryHasValue.set(true);
  }

  it('should report loading until every resource has loaded once', () => {
    expect(service.loading()).toBe(true);

    transactionsValue.set({ page: 1, pageCount: 0, totalCount: 0, pageSize: 10, items: [] });
    transactionsHasValue.set(true);

    expect(service.loading()).toBe(true);

    loadAll();

    expect(service.loading()).toBe(false);
  });

  it('should not go back to loading when a resource loads new data', () => {
    loadAll();
    expect(service.loading()).toBe(false);

    summaryValue.set(null);
    summaryHasValue.set(false);

    expect(service.loading()).toBe(false);
  });

  it('should keep the transaction list loading while its resource refetches', () => {
    transactionsHasValue.set(true);

    expect(service.transactionsLoading()).toBe(false);

    transactionsHasValue.set(false);

    expect(service.transactionsLoading()).toBe(true);
  });

  it('should keep the latest transactions visible while the list refetches', () => {
    expect(service.data().transactions).toEqual({
      page: 1,
      pageCount: 0,
      totalCount: 0,
      pageSize: 10,
      items: [],
    });

    const transactions: ListResult<Transaction> = {
      page: 1,
      pageCount: 1,
      totalCount: 1,
      pageSize: 10,
      items: [
        {
          id: '1',
          transactionTypeName: 'Credit',
          transactionCategoryName: 'Income',
          accountName: 'Checking',
          date: '2026-08-01',
          amount: 4200,
          description: 'Salary',
        },
      ],
    };
    transactionsValue.set(transactions);
    transactionsHasValue.set(true);

    expect(service.data().transactions).toEqual(transactions);

    transactionsValue.set(null);
    transactionsHasValue.set(false);

    expect(service.transactionsLoading()).toBe(true);
    expect(service.data().transactions).toEqual(transactions);
  });

  it('should report an error when any resource errors', () => {
    expect(service.error()).toBeFalsy();

    summaryError.set(new Error('boom'));

    expect(service.error()).toBeTruthy();
  });

  it('should keep reporting loading while institutions have not loaded', () => {
    loadAll();
    institutionsLoading.set(true);

    expect(service.loading()).toBe(true);

    institutionsLoading.set(false);

    expect(service.loading()).toBe(false);
  });

  it('should stop loading when institutions error and the page data is ready', () => {
    loadAll();
    institutionsError.set(new Error('no institutions'));

    expect(service.loading()).toBe(false);
  });

  it('should surface institutions fetch errors', () => {
    expect(service.error()).toBeFalsy();

    institutionsError.set(new Error('no institutions'));

    expect(service.error()).toBeTruthy();
  });

  it('should expose the transaction data from the resources', () => {
    const accounts: ListResult<Account> = {
      page: 1,
      pageSize: 100,
      pageCount: 1,
      totalCount: 1,
      items: [
        {
          id: '1',
          name: 'Checking',
          accountTypeCode: 'CHK',
          accountTypeName: 'Checkings',
          institutionCode: 'CHAS',
          institutionName: 'Chase',
          currency: 'USD',
          isLiability: false,
          latestBalance: 40000,
          latestBalanceRecordedDate: '2026-08-31',
        },
      ],
    };
    const transactions: ListResult<Transaction> = {
      page: 1,
      pageSize: 10,
      pageCount: 1,
      totalCount: 1,
      items: [
        {
          id: '1',
          transactionTypeName: 'Debit',
          transactionCategoryName: 'Food',
          accountName: 'Checking',
          date: '2026-08-01',
          amount: -1234,
          description: 'Groceries',
        },
      ],
    };
    const summary: TransactionSummaryResponse = {
      currentStart: '2026-08-01',
      currentEnd: '2026-08-31',
      previousStart: '2026-07-01',
      previousEnd: '2026-07-31',
      currentPeriod: { totalCount: 12, totalSpend: 500, totalIncome: 3000, netFlow: 2500 },
      previousPeriod: { totalCount: 10, totalSpend: 400, totalIncome: 2800, netFlow: 2400 },
    };
    accountsValue.set(accounts);
    accountsHasValue.set(true);
    transactionsValue.set(transactions);
    transactionsHasValue.set(true);
    summaryValue.set(summary);
    summaryHasValue.set(true);

    expect(service.data()).toEqual({
      accounts,
      transactions,
      transactionSummary: summary,
    });
  });

  it('should fall back to empty transaction data when the resources have no value', () => {
    expect(service.data()).toEqual({
      accounts: { page: 1, pageCount: 0, totalCount: 0, pageSize: 100, items: [] },
      transactions: { page: 1, pageCount: 0, totalCount: 0, pageSize: 10, items: [] },
      transactionSummary: {
        currentStart: '',
        currentEnd: '',
        previousStart: '',
        previousEnd: '',
        currentPeriod: { totalCount: 0, totalSpend: 0, totalIncome: 0, netFlow: 0 },
        previousPeriod: { totalCount: 0, totalSpend: 0, totalIncome: 0, netFlow: 0 },
      },
    });
  });

  it('should expose the shared reference lists from the page service', () => {
    expect(service.transactionTypes()).toEqual([
      { id: 1, code: 'CR', name: 'Credit' },
      { id: 2, code: 'DR', name: 'Debit' },
    ]);
    expect(service.transactionCategories()).toEqual([
      { id: 1, code: 'UNC', name: 'Uncategorized' },
    ]);
  });

  it('should reload every resource', () => {
    service.refetchAll();

    expect(refetchCounts).toEqual({
      accounts: 1,
      transactions: 1,
      summary: 1,
      institutions: 1,
    });
  });
});
