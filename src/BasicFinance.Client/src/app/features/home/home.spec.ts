import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { HlmSidebarService } from '@spartan-ng/helm/sidebar';

import { LookbackRange } from '../../core/data-access/insight-client';
import { PageService } from '../../core/page/page.service';
import { Home } from './home';
import { HomeService } from './home-service';

type HomeData = NonNullable<ReturnType<HomeService['data']>>;

const PAGE = {
  windowStart: '2026-11-01',
  windowEnd: '2026-11-30',
  previousAsOf: null,
  nextAsOf: null,
};

const HOME_DATA: HomeData = {
  networthOverTime: {
    networthTimeline: [
      { date: '2026-10-01', networth: 36000 },
      { date: '2026-10-31', networth: 37053.63 },
    ],
    totalNetworth: 37053.63,
    networthChange: 1053.63,
    networthChangePercentage: 2.93,
    page: PAGE,
  },
  accountBalancesByType: {
    accountTypeBalances: [{ accountTypeCode: 'CHK', balance: 1000, percentChanged: 0 }],
    totalPositiveBalance: 1000,
    totalNegativeBalance: 0,
    page: PAGE,
  },
  spendingOverTime: {
    previousPeriodStart: '2026-10-01',
    currentTimeline: [{ day: 1, amount: 10 }],
    previousTimeline: [{ day: 1, amount: 12 }],
    totalSpend: 10,
    previousTotalSpend: 12,
    spendChange: -2,
    page: PAGE,
  },
  cashflow: {
    cashflowTimeline: [{ year: 2026, month: 10, income: 4000, spend: 3000, net: 1000 }],
    totalIncome: 4000,
    totalSpend: 3000,
    netCashflow: 1000,
    page: PAGE,
  },
  recentTransactions: { items: [], page: 1, pageSize: 5, pageCount: 0, totalCount: 0 },
};

describe('Home', () => {
  let fixture: ComponentFixture<Home>;
  let error: ReturnType<typeof signal<Error | undefined>>;
  let data: ReturnType<typeof signal<HomeData | undefined>>;
  let refetches: number;

  const element = (): HTMLElement => fixture.nativeElement as HTMLElement;

  beforeEach(async () => {
    error = signal<Error | undefined>(undefined);
    data = signal<HomeData | undefined>(undefined);
    refetches = 0;

    await TestBed.configureTestingModule({
      imports: [Home],
      providers: [
        provideRouter([]),
        { provide: HlmSidebarService, useValue: { isMobile: signal(false) } },
        { provide: PageService, useValue: { accountTypes: signal([]) } },
        {
          provide: HomeService,
          useValue: {
            error,
            data,
            networthLookbackRange: signal<LookbackRange>('OneYear'),
            networthRefreshing: signal(false),
            refetchAll: () => {
              refetches++;
            },
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Home);
  });

  it('shows the skeleton while data loads', async () => {
    await fixture.whenStable();

    expect(element().querySelector('app-home-skeleton')).not.toBeNull();
    expect(element().querySelector('app-net-worth-tile')).toBeNull();
  });

  it('shows an error with a retry button that refetches everything', async () => {
    error.set(new Error('boom'));
    await fixture.whenStable();

    const alert = element().querySelector('[role="alert"]');
    expect(alert?.textContent).toContain('Failed to load your financial overview');

    alert?.querySelector('button')?.click();
    expect(refetches).toBe(1);
  });

  it('renders every tile once data has loaded', async () => {
    data.set(HOME_DATA);
    await fixture.whenStable();

    const tiles = Array.from(element().querySelectorAll(':scope > div > *')).map(tile =>
      tile.tagName.toLowerCase(),
    );
    expect(tiles).toEqual([
      'app-net-worth-tile',
      'app-account-balance-breakdown-tile',
      'app-spending-tile',
      'app-cashflow-tile',
      'app-recent-transactions',
    ]);
    expect(element().querySelector('app-home-skeleton')).toBeNull();
  });
});
