import { signal, WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { ApiClient, PeriodQuery, SpendingByPeriod } from '../../core/data-access/api-client';
import { GlobalStore } from '../../core/store/global-store';
import { fakeReloadableResource } from '../../core/testing/fake-resource';
import { TimePeriod } from '../../shared/data/time-period';
import { SpendingStore } from './spending-store';

const SPENDING: SpendingByPeriod = {
  periodStartDate: '2026-08-01',
  periodEndDate: '2026-08-31',
  totalSpend: 1500,
  totalIncome: 3000,
  spendingActivityByCategory: { FOOD: { amount: 500, percentOfSpend: 33.33 } },
};

const CATEGORIES_BY_CODE = new Map();

describe('SpendingStore', () => {
  let store: SpendingStore;

  let spending = fakeReloadableResource<SpendingByPeriod>();
  let capturedParams: (() => PeriodQuery | undefined) | undefined;

  // What the page passes in, and the tile built from it.
  let timePeriod: WritableSignal<TimePeriod>;
  let date: WritableSignal<Date>;
  let spendingTile: ReturnType<SpendingStore['spending']>;

  beforeEach(() => {
    spending = fakeReloadableResource();
    capturedParams = undefined;

    TestBed.configureTestingModule({
      providers: [
        SpendingStore,
        {
          provide: ApiClient,
          useValue: {
            spendingByPeriod: (params: () => PeriodQuery | undefined) => {
              capturedParams = params;
              return spending.ref;
            },
          },
        },
        {
          provide: GlobalStore,
          useValue: { transactionCategoriesByCode: signal(CATEGORIES_BY_CODE) },
        },
      ],
    });
    store = TestBed.inject(SpendingStore);

    timePeriod = signal<TimePeriod>('Monthly');
    date = signal(new Date(2026, 7, 14));
    spendingTile = store.spending(timePeriod, date);
  });

  it('should ask for the spending of the selected period', () => {
    expect(capturedParams?.()).toEqual({ date: new Date(2026, 7, 14), timePeriod: 'Monthly' });

    timePeriod.set('Quarterly');
    date.set(new Date(2026, 0, 1));

    expect(capturedParams?.()).toEqual({ date: new Date(2026, 0, 1), timePeriod: 'Quarterly' });
  });

  it('should expose the spending for the selected period', () => {
    spending.resolve(SPENDING);

    expect(spendingTile.value()).toEqual(SPENDING);
  });

  it('should report a spending error', () => {
    spending.fail(new Error('boom'));

    expect(spendingTile.error()?.message).toBe('boom');
  });

  it('should reload the spending data', () => {
    spendingTile.reload();

    expect(spending.reloads()).toBe(1);
  });

  it('should expose the categories from the global store', () => {
    expect(store.categoriesByCode()).toBe(CATEGORIES_BY_CODE);
  });
});
