import { signal, WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import {
  Account,
  ApiClient,
  ListTransactionsQuery,
  PeriodQuery,
  TransactionFilters,
  TransactionList,
  TransactionSummaryResponse,
} from '../../core/data-access/api-client';
import { ApiParams } from '../../core/data-access/api-resource';
import { GlobalStore } from '../../core/store/global-store';
import { fakeReloadableResource } from '../../core/testing/fake-resource';
import { NO_CHAIN } from '../../core/testing/no-chain';
import { TimePeriod } from '../../shared/data/time-period';
import { TransactionsStore } from './transactions-store';

const CHECKING: Account = {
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
};
const AMEX: Account = { ...CHECKING, id: '2', name: 'amex' };
const SAVINGS: Account = { ...CHECKING, id: '3', name: 'Savings' };

/** The accounts as the API returns them: unordered. */
const ACCOUNTS: Account[] = [SAVINGS, CHECKING, AMEX];

const TRANSACTIONS: TransactionList = {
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

const SUMMARY: TransactionSummaryResponse = {
  currentStart: '2026-08-01',
  currentEnd: '2026-08-31',
  previousStart: '2026-07-01',
  previousEnd: '2026-07-31',
  currentPeriod: { totalCount: 12, totalSpend: 500, totalIncome: 3000, netFlow: 2500 },
  previousPeriod: { totalCount: 10, totalSpend: 400, totalIncome: 2800, netFlow: 2400 },
};

const GLOBAL = {
  transactionTypes: [{ code: 'CR', name: 'Credit' }],
  transactionCategories: [
    { code: 'UNC', name: 'Uncategorized', transactionCategoryKindCode: 'SPEND' },
  ],
};

describe('TransactionsStore', () => {
  let store: TransactionsStore;

  let accounts = fakeReloadableResource<Account[]>();
  let transactions = fakeReloadableResource<TransactionList>();
  let summary = fakeReloadableResource<TransactionSummaryResponse>();
  let transactionsParams: ApiParams<ListTransactionsQuery>;
  let summaryParams: ApiParams<PeriodQuery>;

  // What the page passes in.
  let timePeriod: WritableSignal<TimePeriod>;
  let date: WritableSignal<Date>;
  let filters: WritableSignal<TransactionFilters>;
  let page: WritableSignal<number>;
  let pageSize: WritableSignal<number>;

  // The tiles, built the way the page builds them.
  let summaryTile: ReturnType<TransactionsStore['summary']>;
  let accountsTile: ReturnType<TransactionsStore['accounts']>;
  let transactionsTile: ReturnType<TransactionsStore['transactions']>;

  beforeEach(() => {
    accounts = fakeReloadableResource();
    transactions = fakeReloadableResource();
    summary = fakeReloadableResource();

    TestBed.configureTestingModule({
      providers: [
        TransactionsStore,
        {
          provide: ApiClient,
          useValue: {
            myAccounts: () => accounts.ref,
            transactions: (params: typeof transactionsParams) => {
              transactionsParams = params;
              return transactions.ref;
            },
            transactionSummary: (params: typeof summaryParams) => {
              summaryParams = params;
              return summary.ref;
            },
          },
        },
        {
          provide: GlobalStore,
          useValue: {
            transactionTypes: signal(GLOBAL.transactionTypes),
            transactionCategories: signal(GLOBAL.transactionCategories),
          },
        },
      ],
    });
    store = TestBed.inject(TransactionsStore);

    timePeriod = signal<TimePeriod>('Monthly');
    date = signal(new Date(2026, 7, 14));
    filters = signal<TransactionFilters>({});
    page = signal(1);
    pageSize = signal(10);
    summaryTile = store.summary(timePeriod, date);
    accountsTile = store.accounts();
    transactionsTile = store.transactions(filters, page, pageSize);
  });

  it('should expose the reference lists from the global store', () => {
    expect(store.transactionTypes()).toEqual(GLOBAL.transactionTypes);
    expect(store.transactionCategories()).toEqual(GLOBAL.transactionCategories);
  });

  describe('requests', () => {
    it('should ask for the totals of the selected period', () => {
      expect(summaryParams(NO_CHAIN)).toEqual({
        date: new Date(2026, 7, 14),
        timePeriod: 'Monthly',
      });

      timePeriod.set('Quarterly');
      date.set(new Date(2026, 0, 1));

      expect(summaryParams(NO_CHAIN)).toEqual({
        date: new Date(2026, 0, 1),
        timePeriod: 'Quarterly',
      });
    });

    it('should ask for the page of filtered transactions, newest first', () => {
      filters.set({ accountIds: ['a'], search: 'rent' });
      page.set(3);
      pageSize.set(25);

      expect(transactionsParams(NO_CHAIN)).toEqual({
        accountIds: ['a'],
        search: 'rent',
        page: 3,
        pageSize: 25,
        sortField: 'date',
        sortDirection: 'desc',
      });
    });
  });

  describe('tiles', () => {
    it('should load each tile on its own', () => {
      summary.resolve(SUMMARY);

      expect(summaryTile.value()).toEqual(SUMMARY);
      expect(accountsTile.hasValue()).toBe(false);
      expect(transactionsTile.hasValue()).toBe(false);
    });

    it('should give the filters every account, by name', () => {
      accounts.resolve(ACCOUNTS);

      expect(accountsTile.value()).toEqual([AMEX, CHECKING, SAVINGS]);
    });

    it('should fail only the tile whose request failed', () => {
      summary.resolve(SUMMARY);
      accounts.resolve(ACCOUNTS);
      transactions.fail(new Error('boom'));

      expect(transactionsTile.error()?.message).toBe('boom');
      expect(summaryTile.hasValue()).toBe(true);
      expect(accountsTile.hasValue()).toBe(true);
    });

    it('should keep the totals while another period loads', () => {
      summary.resolve(SUMMARY);
      // withPreviousValue keeps only a value that was read; the page template reads it every render.
      expect(summaryTile.hasValue()).toBe(true);

      summary.load();

      expect(summaryTile.value()).toEqual(SUMMARY);
      expect(summaryTile.isLoading()).toBe(true);
    });

    it('should keep the current page while the next one loads', () => {
      transactions.resolve(TRANSACTIONS);
      expect(transactionsTile.hasValue()).toBe(true);

      transactions.load();

      expect(transactionsTile.value()).toEqual(TRANSACTIONS);
      expect(transactionsTile.isLoading()).toBe(true);
    });
  });

  describe('reloads', () => {
    it('should reload only the totals', () => {
      summaryTile.reload();

      expect([summary.reloads(), accounts.reloads(), transactions.reloads()]).toEqual([1, 0, 0]);
    });

    it('should reload only the accounts', () => {
      accountsTile.reload();

      expect([summary.reloads(), accounts.reloads(), transactions.reloads()]).toEqual([0, 1, 0]);
    });

    it('should reload only the transactions', () => {
      transactionsTile.reload();

      expect([summary.reloads(), accounts.reloads(), transactions.reloads()]).toEqual([0, 0, 1]);
    });
  });
});
