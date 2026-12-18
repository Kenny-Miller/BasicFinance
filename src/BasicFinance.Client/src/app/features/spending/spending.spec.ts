import { Signal, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import { SpendingByPeriod } from '../../core/data-access/api-client';
import { fakeReloadableResource } from '../../core/testing/fake-resource';
import { DEFAULT_TIME_PERIOD, TimePeriod } from '../../shared/data/time-period';
import { TimePeriodSelector } from '../../shared/ui/time-period-selector/time-period-selector';
import { Spending } from './spending';
import { SpendingStore } from './spending-store';

describe('Spending', () => {
  let fixture: ComponentFixture<Spending>;
  let spending = fakeReloadableResource<SpendingByPeriod>();

  // What the page passed to the store.
  let timePeriod: Signal<TimePeriod>;
  let date: Signal<Date>;

  const element = (): HTMLElement => fixture.nativeElement as HTMLElement;

  beforeEach(async () => {
    spending = fakeReloadableResource();

    const store = {
      categoriesByCode: signal(new Map()),
      spending: (period: Signal<TimePeriod>, selectedDate: Signal<Date>) => {
        timePeriod = period;
        date = selectedDate;
        return spending.ref;
      },
    };

    await TestBed.configureTestingModule({ imports: [Spending] })
      .overrideComponent(Spending, {
        set: { providers: [{ provide: SpendingStore, useValue: store }] },
      })
      .compileComponents();

    fixture = TestBed.createComponent(Spending);
    await fixture.whenStable();
  });

  it('should ask for the default period and today', () => {
    expect(timePeriod()).toBe(DEFAULT_TIME_PERIOD);
    expect(date().toDateString()).toBe(new Date().toDateString());
  });

  it('should ask for the period picked in the selector', () => {
    fixture.debugElement
      .query(By.directive(TimePeriodSelector))
      .triggerEventHandler('selectedTimePeriodChange', 'Quarterly');

    expect(timePeriod()).toBe('Quarterly');
  });

  it('should show the skeleton while data loads', () => {
    expect(element().querySelector('app-spending-skeleton')).not.toBeNull();
  });

  it('should show the tiles once data has loaded', async () => {
    spending.resolve({
      periodStartDate: '',
      periodEndDate: '',
      totalSpend: 0,
      totalIncome: 0,
      spendingActivityByCategory: {},
    });
    await fixture.whenStable();

    expect(element().querySelector('app-spending-summary-tile')).not.toBeNull();
    expect(element().querySelector('app-category-breakdown-list')).not.toBeNull();
    expect(element().querySelector('app-spending-skeleton')).toBeNull();
  });

  it('should show the error tile and retry the spending', async () => {
    spending.fail(new Error('boom'));
    await fixture.whenStable();

    expect(element().textContent).toContain('Failed to load spending data');

    (element().querySelector('app-tile-error button') as HTMLButtonElement).click();

    expect(spending.reloads()).toBe(1);
  });
});
