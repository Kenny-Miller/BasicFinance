import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { AccountTypeClient } from '../../core/data-access/account-type-client';
import { InstitutionClient } from '../../core/data-access/institution-client';
import { TransactionCategoryClient } from '../../core/data-access/transaction-category-client';
import { TransactionFilters } from '../../core/data-access/transaction-client';
import { TransactionTypeClient } from '../../core/data-access/transaction-type-client';
import { TransactionFilterTile } from './components/transaction-filter-tile/transaction-filter-tile';
import { Transactions } from './transactions';
import { TransactionsService } from './transactions-service';

describe('Transactions', () => {
  let updatedFilters: TransactionFilters[] = [];

  function service(summaryError: boolean, loading = false) {
    return {
      selectedTimePeriod: signal('Monthly'),
      selectedDate: signal(new Date(2026, 10, 14)),
      page: signal(1),
      pageSize: signal(10),
      filters: signal({}),
      loading: () => loading,
      transactionsLoading: () => false,
      transactionTypes: () => [],
      transactionCategories: () => [],
      error: summaryError ? () => new Error('simulated resource error') : () => undefined,
      data: () => ({
        accounts: { page: 1, pageSize: 100, pageCount: 0, totalCount: 0, items: [] },
        transactions: { page: 1, pageSize: 10, pageCount: 0, totalCount: 0, items: [] },
        transactionSummary: {
          currentStart: '',
          currentEnd: '',
          previousStart: '',
          previousEnd: '',
          currentPeriod: { totalCount: 0, totalSpend: 0, totalIncome: 0, netFlow: 0 },
          previousPeriod: { totalCount: 0, totalSpend: 0, totalIncome: 0, netFlow: 0 },
        },
      }),
      refetchAll: () => undefined,
      updateFilters: (filters: TransactionFilters) => updatedFilters.push(filters),
    };
  }

  async function configure(summaryError: boolean, loading = false) {
    await TestBed.configureTestingModule({
      imports: [Transactions],
      providers: [
        provideRouter([{ path: 'transactions', component: Transactions }]),
        {
          provide: TransactionsService,
          useValue: service(summaryError, loading),
        },
        {
          provide: InstitutionClient,
          useValue: {
            myInstitutions: () => ({
              hasValue: () => true,
              value: () => [],
              error: () => null,
              reload: () => true,
            }),
          },
        },
        {
          provide: AccountTypeClient,
          useValue: {
            accountTypes: () => ({
              hasValue: () => true,
              value: () => [],
              error: () => null,
              reload: () => true,
            }),
          },
        },
        {
          provide: TransactionTypeClient,
          useValue: {
            transactionTypes: () => ({
              hasValue: () => true,
              value: () => [],
              error: () => null,
              reload: () => true,
            }),
          },
        },
        {
          provide: TransactionCategoryClient,
          useValue: {
            transactionCategories: () => ({
              hasValue: () => true,
              value: () => [],
              error: () => null,
              reload: () => true,
            }),
          },
        },
      ],
    }).compileComponents();
  }

  beforeEach(async () => {
    updatedFilters = [];
    await configure(false);
  });

  it('should create', () => {
    const fixture = TestBed.createComponent(Transactions);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should name the previous period for the tiles', () => {
    const fixture = TestBed.createComponent(Transactions);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('in October 2026');
  });

  it('should show the page skeleton until the page data has loaded', async () => {
    TestBed.resetTestingModule();
    await configure(false, true);
    const fixture = TestBed.createComponent(Transactions);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('app-transactions-skeleton')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('app-transaction-filter-tile')).toBeNull();
  });

  it('should render without throwing when a resource is in an error state', async () => {
    await configure(true);
    const fixture = TestBed.createComponent(Transactions);

    expect(() => fixture.detectChanges()).not.toThrow();
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should load the filters from the URL query', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(
      '/transactions?accountIds=a&accountIds=b&minAmount=5&startDate=2026-01-05&search=%20rent%20',
      Transactions,
    );

    expect(updatedFilters.at(-1)).toEqual({
      accountIds: ['a', 'b'],
      minAmount: 5,
      startDate: '2026-01-05',
      search: 'rent',
    });
  });

  it('should ignore malformed query values', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/transactions?minAmount=abc&startDate=01-05-2026', Transactions);

    expect(updatedFilters.at(-1)).toEqual({});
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
    expect(updatedFilters.at(-1)).toEqual({ accountIds: ['a', 'b'], search: 'rent' });
  });
});
