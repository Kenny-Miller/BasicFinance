import { Signal, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';

import { HlmSidebarService } from '@spartan-ng/helm/sidebar';

import {
  AccountBalancesByType,
  CashflowOverTime,
  LookbackRange,
  Networth,
  SpendingOverTime,
  Transaction,
} from '../../core/data-access/api-client';
import { fakeReloadableResource } from '../../core/testing/fake-resource';
import { NetWorthTile } from '../../shared/ui/net-worth-tile/net-worth-tile';
import { Home } from './home';
import { HomeStore } from './home-store';

const PAGE = {
  windowStart: '2026-11-01',
  windowEnd: '2026-11-30',
  previousAsOf: null,
  nextAsOf: null,
};

const NETWORTH: Networth = {
  networthTimeline: [
    { date: '2026-10-01', networth: 36000 },
    { date: '2026-10-31', networth: 37053.63 },
  ],
  totalNetworth: 37053.63,
  networthChange: 1053.63,
  networthChangePercentage: 2.93,
  page: PAGE,
};

const BALANCES: AccountBalancesByType = {
  accountTypeBalances: [{ accountTypeCode: 'CHK', balance: 1000, percentChanged: 0 }],
  totalPositiveBalance: 1000,
  totalNegativeBalance: 0,
  page: PAGE,
};

const SPENDING: SpendingOverTime = {
  previousPeriodStart: '2026-10-01',
  currentTimeline: [{ day: 1, amount: 10 }],
  previousTimeline: [{ day: 1, amount: 12 }],
  totalSpend: 10,
  previousTotalSpend: 12,
  spendChange: -2,
  page: PAGE,
};

const CASHFLOW: CashflowOverTime = {
  cashflowTimeline: [{ year: 2026, month: 10, income: 4000, spend: 3000, net: 1000 }],
  totalIncome: 4000,
  totalSpend: 3000,
  netCashflow: 1000,
  page: PAGE,
};

const RECENT_TRANSACTIONS: Transaction[] = [];

const TILES = [
  'app-net-worth-tile',
  'app-account-balance-breakdown-tile',
  'app-spending-tile',
  'app-cashflow-tile',
  'app-recent-transactions',
];

describe('Home', () => {
  let fixture: ComponentFixture<Home>;
  let networth = fakeReloadableResource<Networth>();
  let balances = fakeReloadableResource<AccountBalancesByType>();
  let spending = fakeReloadableResource<SpendingOverTime>();
  let cashflow = fakeReloadableResource<CashflowOverTime>();
  let recentTransactions = fakeReloadableResource<Transaction[]>();
  /** The range the page passed to the store's net worth tile. */
  let networthRange: Signal<LookbackRange>;

  const element = (): HTMLElement => fixture.nativeElement as HTMLElement;

  /** The tag names of the grid's cells, in order. */
  const cells = (): string[] =>
    Array.from(element().querySelectorAll(':scope > div > *')).map(cell =>
      cell.tagName.toLowerCase(),
    );

  function resolveAll() {
    networth.resolve(NETWORTH);
    balances.resolve(BALANCES);
    spending.resolve(SPENDING);
    cashflow.resolve(CASHFLOW);
    recentTransactions.resolve(RECENT_TRANSACTIONS);
  }

  beforeEach(async () => {
    networth = fakeReloadableResource();
    balances = fakeReloadableResource();
    spending = fakeReloadableResource();
    cashflow = fakeReloadableResource();
    recentTransactions = fakeReloadableResource();

    await TestBed.configureTestingModule({
      imports: [Home],
      providers: [
        provideRouter([]),
        { provide: HlmSidebarService, useValue: { isMobile: signal(false) } },
      ],
    })
      .overrideComponent(Home, {
        add: {
          providers: [
            {
              provide: HomeStore,
              useValue: {
                accountTypesByCode: signal(new Map()),
                networth: (range: Signal<LookbackRange>) => {
                  networthRange = range;
                  return networth.ref;
                },
                balancesByType: () => balances.ref,
                spending: () => spending.ref,
                cashflow: () => cashflow.ref,
                recentTransactions: () => recentTransactions.ref,
              },
            },
          ],
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(Home);
  });

  it('shows a skeleton for every tile while they load', async () => {
    await fixture.whenStable();

    expect(cells()).toEqual(TILES.map(tile => `${tile}-skeleton`));
  });

  it('renders each tile as soon as its own data loads', async () => {
    cashflow.resolve(CASHFLOW);
    await fixture.whenStable();

    expect(cells()).toEqual([
      'app-net-worth-tile-skeleton',
      'app-account-balance-breakdown-tile-skeleton',
      'app-spending-tile-skeleton',
      'app-cashflow-tile',
      'app-recent-transactions-skeleton',
    ]);
  });

  it('renders every tile once all data has loaded', async () => {
    resolveAll();
    await fixture.whenStable();

    expect(cells()).toEqual(TILES);
  });

  it('shows an error in the failed tile only, with a retry that reloads just that tile', async () => {
    resolveAll();
    cashflow.fail(new Error('boom'));
    await fixture.whenStable();

    expect(cells()).toEqual([
      'app-net-worth-tile',
      'app-account-balance-breakdown-tile',
      'app-spending-tile',
      'app-tile-error',
      'app-recent-transactions',
    ]);
    const alert = element().querySelector('app-tile-error [role="alert"]');
    expect(alert?.textContent).toContain('Failed to load your cash flow');

    alert?.querySelector('button')?.click();

    expect(cashflow.reloads()).toBe(1);
    expect(networth.reloads()).toBe(0);
    expect(spending.reloads()).toBe(0);
  });

  it('reloads the net worth source when its retry is clicked', async () => {
    networth.fail(new Error('boom'));
    await fixture.whenStable();

    element().querySelector<HTMLButtonElement>('app-tile-error button')?.click();

    expect(networth.reloads()).toBe(1);
  });

  it('dims the net worth tile while it loads again', async () => {
    resolveAll();
    await fixture.whenStable();

    networth.reloading(NETWORTH);
    await fixture.whenStable();

    expect(element().querySelector('app-net-worth-tile')).not.toBeNull();
    expect(element().querySelector('app-net-worth-tile [aria-busy="true"]')).not.toBeNull();
  });

  it('starts the net worth tile at one year and follows the range picked on it', async () => {
    resolveAll();
    await fixture.whenStable();
    expect(networthRange()).toBe('OneYear');

    fixture.debugElement
      .query(By.directive(NetWorthTile))
      .triggerEventHandler('rangeChange', 'SixMonths');

    expect(networthRange()).toBe('SixMonths');
  });
});
