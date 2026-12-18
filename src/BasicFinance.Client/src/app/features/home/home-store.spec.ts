import { signal, WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import {
  ApiClient,
  ListTransactionsQuery,
  LookbackInsightQuery,
  LookbackRange,
  PeriodInsightQuery,
  TransactionList,
} from '../../core/data-access/api-client';
import { ApiParams } from '../../core/data-access/api-resource';
import { GlobalStore } from '../../core/store/global-store';
import { fakeReloadableResource } from '../../core/testing/fake-resource';
import { NO_CHAIN } from '../../core/testing/no-chain';
import { DEFAULT_TIME_PERIOD } from '../../shared/data/time-period';
import { HomeStore, RECENT_TRANSACTIONS_COUNT } from './home-store';

const TRANSACTIONS: TransactionList = {
  page: 1,
  pageSize: RECENT_TRANSACTIONS_COUNT,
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

describe('HomeStore', () => {
  let store: HomeStore;
  const accountTypesByCode = signal(new Map());

  let networth = fakeReloadableResource<object>();
  let balances = fakeReloadableResource<object>();
  let spending = fakeReloadableResource<object>();
  let cashflow = fakeReloadableResource<object>();
  let transactions = fakeReloadableResource<TransactionList>();

  const params: {
    networth?: ApiParams<LookbackInsightQuery>;
    balances?: ApiParams<PeriodInsightQuery>;
    spending?: ApiParams<PeriodInsightQuery>;
    cashflow?: ApiParams<LookbackInsightQuery>;
    transactions?: ApiParams<ListTransactionsQuery>;
  } = {};

  let range: WritableSignal<LookbackRange>;

  beforeEach(() => {
    networth = fakeReloadableResource();
    balances = fakeReloadableResource();
    spending = fakeReloadableResource();
    cashflow = fakeReloadableResource();
    transactions = fakeReloadableResource();

    TestBed.configureTestingModule({
      providers: [
        HomeStore,
        {
          provide: ApiClient,
          useValue: {
            networth: (value: typeof params.networth) => {
              params.networth = value;
              return networth.ref;
            },
            accountBalancesByType: (value: typeof params.balances) => {
              params.balances = value;
              return balances.ref;
            },
            spendingOverTime: (value: typeof params.spending) => {
              params.spending = value;
              return spending.ref;
            },
            cashflowOverTime: (value: typeof params.cashflow) => {
              params.cashflow = value;
              return cashflow.ref;
            },
            transactions: (value: typeof params.transactions) => {
              params.transactions = value;
              return transactions.ref;
            },
          },
        },
        { provide: GlobalStore, useValue: { accountTypesByCode } },
      ],
    });
    store = TestBed.inject(HomeStore);
    range = signal<LookbackRange>('OneYear');
  });

  it('should expose the account types from the global store', () => {
    expect(store.accountTypesByCode).toBe(accountTypesByCode);
  });

  describe('requests', () => {
    it('should ask for the net worth over the selected range', () => {
      store.networth(range);
      expect(params.networth?.(NO_CHAIN)).toEqual({ range: 'OneYear' });

      range.set('SixMonths');

      expect(params.networth?.(NO_CHAIN)).toEqual({ range: 'SixMonths' });
    });

    it('should ask for the balances by type for the default period', () => {
      store.balancesByType();

      expect(params.balances?.(NO_CHAIN)).toEqual({ timePeriod: DEFAULT_TIME_PERIOD });
    });

    it("should ask for this month's spending", () => {
      store.spending();

      expect(params.spending?.(NO_CHAIN)).toEqual({ timePeriod: 'Monthly' });
    });

    it('should ask for six months of cash flow', () => {
      store.cashflow();

      expect(params.cashflow?.(NO_CHAIN)).toEqual({ range: 'SixMonths' });
    });

    it('should ask for the newest transactions first', () => {
      store.recentTransactions();

      expect(params.transactions?.(NO_CHAIN)).toEqual({
        page: 1,
        pageSize: RECENT_TRANSACTIONS_COUNT,
        sortField: 'date',
        sortDirection: 'desc',
      });
    });
  });

  describe('tiles', () => {
    it('should give the recent transactions tile the items', () => {
      const tile = store.recentTransactions();
      transactions.resolve(TRANSACTIONS);

      expect(tile.value()).toEqual(TRANSACTIONS.items);
    });

    it('should keep the net worth series while another range loads', () => {
      const tile = store.networth(range);
      networth.resolve({ totalNetworth: 1 });
      // withPreviousValue keeps only a value that was read; the page template reads it every render.
      expect(tile.hasValue()).toBe(true);

      networth.load();

      expect<unknown>(tile.value()).toEqual({ totalNetworth: 1 });
      expect(tile.isLoading()).toBe(true);
    });

    it('should reload the source of each tile', () => {
      store.networth(range).reload();
      store.recentTransactions().reload();

      expect([networth.reloads(), transactions.reloads()]).toEqual([1, 1]);
    });
  });
});
