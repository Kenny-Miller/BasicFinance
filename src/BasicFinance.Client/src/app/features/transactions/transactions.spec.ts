import { Signal, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import {
  Account,
  TransactionFilters,
  TransactionList,
  TransactionSummaryResponse,
} from '../../core/data-access/api-client';
import { fakeReloadableResource } from '../../core/testing/fake-resource';
import { DEFAULT_TIME_PERIOD, TimePeriod } from '../../shared/data/time-period';
import { Paginator } from '../../shared/ui/paginator/paginator';
import { TileError } from '../../shared/ui/tile-error/tile-error';
import { TimePeriodSelector } from '../../shared/ui/time-period-selector/time-period-selector';
import { TransactionFilterTile } from './components/transaction-filter-tile/transaction-filter-tile';
import { Transactions } from './transactions';
import { TransactionsStore } from './transactions-store';

const SUMMARY: TransactionSummaryResponse = {
  currentStart: '',
  currentEnd: '',
  previousStart: '',
  previousEnd: '',
  currentPeriod: { totalCount: 0, totalSpend: 0, totalIncome: 0, netFlow: 0 },
  previousPeriod: { totalCount: 0, totalSpend: 0, totalIncome: 0, netFlow: 0 },
};

const TRANSACTIONS: TransactionList = {
  page: 1,
  pageSize: 10,
  pageCount: 0,
  totalCount: 0,
  items: [],
};

describe('Transactions', () => {
  let summary = fakeReloadableResource<TransactionSummaryResponse>();
  let accounts = fakeReloadableResource<Account[]>();
  let transactions = fakeReloadableResource<TransactionList>();

  // What the page passed to the store.
  let timePeriod: Signal<TimePeriod>;
  let date: Signal<Date>;
  let filters: Signal<TransactionFilters>;
  let page: Signal<number>;

  beforeEach(async () => {
    summary = fakeReloadableResource();
    accounts = fakeReloadableResource();
    transactions = fakeReloadableResource();

    await TestBed.configureTestingModule({
      imports: [Transactions],
      providers: [
        provideRouter(
          [{ path: 'transactions', component: Transactions }],
          withComponentInputBinding(),
        ),
      ],
    })
      .overrideComponent(Transactions, {
        set: {
          providers: [
            {
              provide: TransactionsStore,
              useValue: {
                transactionTypes: signal([]),
                transactionCategories: signal([]),
                summary: (period: Signal<TimePeriod>, selectedDate: Signal<Date>) => {
                  timePeriod = period;
                  date = selectedDate;
                  return summary.ref;
                },
                accounts: () => accounts.ref,
                transactions: (
                  listFilters: Signal<TransactionFilters>,
                  listPage: Signal<number>,
                ) => {
                  filters = listFilters;
                  page = listPage;
                  return transactions.ref;
                },
              },
            },
          ],
        },
      })
      .compileComponents();
  });

  function render() {
    const fixture = TestBed.createComponent(Transactions);
    fixture.detectChanges();
    return fixture;
  }

  function query(fixture: { nativeElement: HTMLElement }, selector: string) {
    return fixture.nativeElement.querySelector(selector);
  }

  it('should build the summary for the default period and today', () => {
    render();

    expect(timePeriod()).toBe(DEFAULT_TIME_PERIOD);
    expect(date().toDateString()).toBe(new Date().toDateString());
  });

  it('should name the previous period for the summary tiles', () => {
    const fixture = render();
    summary.resolve(SUMMARY);
    const selector = fixture.debugElement.query(By.directive(TimePeriodSelector));
    selector.triggerEventHandler('selectedTimePeriodChange', 'Monthly');
    selector.triggerEventHandler('selectedDateChange', new Date(2026, 10, 14));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('in October 2026');
  });

  it('should show skeletons for the summary and the list while they load', () => {
    const fixture = render();

    expect(query(fixture, 'app-transaction-summary-skeleton')).toBeTruthy();
    expect(query(fixture, 'app-transactions-list-skeleton')).toBeTruthy();
  });

  it('should offer the filters before the accounts have loaded', () => {
    const fixture = render();

    expect(query(fixture, 'app-transaction-filter-tile')).toBeTruthy();
  });

  it('should load each tile on its own', () => {
    const fixture = render();
    transactions.resolve(TRANSACTIONS);
    fixture.detectChanges();

    expect(query(fixture, 'app-transaction-summary-skeleton')).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain('No transactions found');
  });

  it('should retry only the tile that failed', () => {
    const fixture = render();
    summary.resolve(SUMMARY);
    accounts.fail(new Error('boom'));
    transactions.fail(new Error('boom'));
    fixture.detectChanges();

    const errors = fixture.debugElement.queryAll(By.directive(TileError));
    expect(errors.map(error => error.componentInstance.title())).toEqual([
      'Filters',
      'Transactions',
    ]);

    errors[1].triggerEventHandler('retry');

    expect([summary.reloads(), accounts.reloads(), transactions.reloads()]).toEqual([0, 0, 1]);
  });

  it('should load the filters from the URL query', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(
      '/transactions?accountIds=a&accountIds=b&minAmount=5&startDate=2026-01-05&search=%20rent%20',
      Transactions,
    );

    expect(filters()).toEqual({
      accountIds: ['a', 'b'],
      minAmount: 5,
      startDate: '2026-01-05',
      search: 'rent',
    });
  });

  it('should ignore malformed query values', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(
      '/transactions?minAmount=abc&startDate=01-05-2026&endDate=2026-01-01&endDate=2026-02-01',
      Transactions,
    );

    expect(filters()).toEqual({});
  });

  it('should write the filters to the URL query', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/transactions', Transactions);

    harness
      .routeDebugElement!.query(By.directive(TransactionFilterTile))
      .triggerEventHandler('filtersChange', {
        accountIds: ['a', 'b'],
        search: 'rent',
        minAmount: undefined,
      });
    await harness.fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/transactions?accountIds=a&accountIds=b&search=rent');
    expect(filters()).toEqual({ accountIds: ['a', 'b'], search: 'rent' });
  });

  it('should go back to the first page when the filters change', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/transactions', Transactions);
    transactions.resolve({
      ...TRANSACTIONS,
      totalCount: 50,
      pageCount: 5,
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
    });
    harness.detectChanges();

    harness.routeDebugElement!.query(By.directive(Paginator)).triggerEventHandler('pageChange', 3);
    expect(page()).toBe(3);

    await harness.navigateByUrl('/transactions?search=rent', Transactions);

    expect(page()).toBe(1);
  });
});
