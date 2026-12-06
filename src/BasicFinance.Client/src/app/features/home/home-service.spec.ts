import { computed, ResourceSnapshot, Signal, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { InsightClient } from '../../core/data-access/insight-client';
import { TransactionClient } from '../../core/data-access/transaction-client';
import { PageService } from '../../core/page/page.service';
import { HomeService, RECENT_TRANSACTIONS_COUNT } from './home-service';

/**
 * A stand-in for a `resource()` whose state each test drives directly. It has no value until
 * `value` is set, and `loading` puts it back into the `loading` state, which clears its value the
 * way a real resource does when its params change.
 */
function fakeResource() {
  const value = signal<unknown>(undefined);
  const error = signal<Error | undefined>(undefined);
  const loading = signal(false);
  let reloads = 0;

  const snapshot = computed<ResourceSnapshot<unknown>>(() => {
    const failure = error();
    if (failure) {
      return { status: 'error', error: failure };
    }
    if (loading() || value() === undefined) {
      return { status: 'loading', value: undefined };
    }
    return { status: 'resolved', value: value() };
  });

  return {
    ref: {
      snapshot,
      hasValue: () => {
        const current = snapshot();
        return current.status !== 'error' && current.value !== undefined;
      },
      value: () => {
        const current = snapshot();
        if (current.status === 'error') {
          throw new Error('Resource is currently in an error state');
        }
        return current.value;
      },
      error: () => error(),
      reload: () => {
        reloads++;
        return true;
      },
    },
    value,
    error,
    loading,
    reloads: () => reloads,
  };
}

describe('HomeService', () => {
  let service: HomeService;

  let networth = fakeResource();
  let balancesByType = fakeResource();
  let spending = fakeResource();
  let cashflow = fakeResource();
  let recentTransactions = fakeResource();

  let pageLoading = signal(false);
  let pageError = signal<Error | undefined>(undefined);
  let pageRefetches = 0;
  let listTransactionsArgs: unknown[] = [];

  function settleAll() {
    networth.value.set({ points: [] });
    balancesByType.value.set({ balances: [] });
    spending.value.set({ periods: [] });
    cashflow.value.set({ months: [] });
    recentTransactions.value.set({ items: [] });
  }

  beforeEach(() => {
    networth = fakeResource();
    balancesByType = fakeResource();
    spending = fakeResource();
    cashflow = fakeResource();
    recentTransactions = fakeResource();
    pageLoading = signal(false);
    pageError = signal(undefined);
    pageRefetches = 0;

    TestBed.configureTestingModule({
      providers: [
        {
          provide: InsightClient,
          useValue: {
            networthResource: () => networth.ref,
            accountBalancesByTypeResource: () => balancesByType.ref,
            spendingOverTimeResource: () => spending.ref,
            cashflowOverTimeResource: () => cashflow.ref,
          },
        },
        {
          provide: TransactionClient,
          useValue: {
            listTransactions: (...args: Signal<unknown>[]) => {
              listTransactionsArgs = args.map(arg => arg());
              return recentTransactions.ref;
            },
          },
        },
        {
          provide: PageService,
          useValue: {
            loading: () => pageLoading(),
            error: () => pageError(),
            refetchAll: () => {
              pageRefetches++;
            },
          },
        },
      ],
    });
    service = TestBed.inject(HomeService);
  });

  it('should have no data and no error before anything loads', () => {
    expect(service.data()).toBeUndefined();
    expect(service.error()).toBeUndefined();
  });

  it('should have no data until every resource has a value', () => {
    networth.value.set({ points: [] });
    balancesByType.value.set({ balances: [] });
    spending.value.set({ periods: [] });
    cashflow.value.set({ months: [] });

    expect(service.data()).toBeUndefined();

    recentTransactions.value.set({ items: [] });

    expect(service.data()).toBeDefined();
  });

  it('should expose every resource value once all have loaded', () => {
    settleAll();
    const data = service.data();

    expect<unknown>(data?.networthOverTime).toBe(networth.value());
    expect<unknown>(data?.accountBalancesByType).toBe(balancesByType.value());
    expect<unknown>(data?.spendingOverTime).toBe(spending.value());
    expect<unknown>(data?.cashflow).toBe(cashflow.value());
    expect<unknown>(data?.recentTransactions).toBe(recentTransactions.value());
  });

  it('should have no data while page-level state is still loading', () => {
    settleAll();
    pageLoading.set(true);

    expect(service.data()).toBeUndefined();

    pageLoading.set(false);

    expect(service.data()).toBeDefined();
  });

  it('should keep data while a new networth range loads', () => {
    settleAll();
    const before = service.data();

    expect(before).toBeDefined();
    expect(service.networthRefreshing()).toBe(false);

    networth.loading.set(true);

    expect(service.data()).toEqual(before);
    expect(service.networthRefreshing()).toBe(true);

    const next = { points: [{ date: '2026-01-01', value: 1 }] };
    networth.value.set(next);
    networth.loading.set(false);

    expect<unknown>(service.data()?.networthOverTime).toBe(next);
    expect(service.networthRefreshing()).toBe(false);
  });

  // Guards the read order in `data`: networth must be read before the page-level short-circuit,
  // or a series that resolved while the page was loading is never kept by withPreviousValue.
  it('should keep a networth series that resolved while page-level state was loading', () => {
    pageLoading.set(true);
    settleAll();
    expect(service.data()).toBeUndefined();

    networth.loading.set(true);
    pageLoading.set(false);

    expect<unknown>(service.data()?.networthOverTime).toEqual({ points: [] });
    expect(service.networthRefreshing()).toBe(true);
  });

  it('should ask for the newest transactions first', () => {
    expect(listTransactionsArgs).toEqual([1, RECENT_TRANSACTIONS_COUNT, 'date', 'desc', {}]);
  });

  it('should have no data while networth loads for the first time', () => {
    balancesByType.value.set({ balances: [] });
    spending.value.set({ periods: [] });
    cashflow.value.set({ months: [] });
    recentTransactions.value.set({ items: [] });

    expect(service.data()).toBeUndefined();
    expect(service.networthRefreshing()).toBe(true);
  });

  it('should surface a resource error without reading the failed value', () => {
    settleAll();
    spending.error.set(new Error('boom'));

    expect(service.error()?.message).toBe('boom');
    expect(() => service.data()).not.toThrow();
    expect(service.data()).toBeUndefined();
  });

  it('should surface a page-level error first', () => {
    cashflow.error.set(new Error('cashflow failed'));
    pageError.set(new Error('no institutions'));

    expect(service.error()?.message).toBe('no institutions');
  });

  it('should reload page-level state and every resource', () => {
    service.refetchAll();

    expect(pageRefetches).toBe(1);
    expect(networth.reloads()).toBe(1);
    expect(balancesByType.reloads()).toBe(1);
    expect(spending.reloads()).toBe(1);
    expect(cashflow.reloads()).toBe(1);
    expect(recentTransactions.reloads()).toBe(1);
  });
});
