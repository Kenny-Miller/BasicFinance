import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CashflowOverTime } from '../../../../core/data-access/insight-client';
import { CashflowTile } from './cashflow-tile';

function cashflow(months: [number, number, number, number][]): CashflowOverTime {
  const timeline = months.map(([year, month, income, spend]) => ({
    year,
    month,
    income,
    spend,
    net: income - spend,
  }));
  const totalIncome = timeline.reduce((sum, m) => sum + m.income, 0);
  const totalSpend = timeline.reduce((sum, m) => sum + m.spend, 0);
  return {
    cashflowTimeline: timeline,
    totalIncome,
    totalSpend,
    netCashflow: totalIncome - totalSpend,
    page: {
      windowStart: '2026-05-01T00:00:00Z',
      windowEnd: '2026-10-31T00:00:00Z',
      previousAsOf: null,
      nextAsOf: null,
    },
  };
}

describe('CashflowTile', () => {
  let fixture: ComponentFixture<CashflowTile>;
  let component: CashflowTile;

  async function render(data: CashflowOverTime): Promise<HTMLElement> {
    fixture.componentRef.setInput('data', data);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [CashflowTile] });
    fixture = TestBed.createComponent(CashflowTile);
    component = fixture.componentInstance;
  });

  it('shows the window length, the saved total and the newest month net', async () => {
    const element = await render(
      cashflow([
        [2026, 9, 4200, 3100],
        [2026, 10, 4300.57, 2890],
      ]),
    );
    const text = element.textContent ?? '';

    expect(element.querySelector('h2')?.textContent).toContain('Cash flow · 2 months');
    expect(element.querySelector('app-delta-pill')?.getAttribute('aria-label')).toBe(
      'up $2,510.57 saved',
    );
    expect(text).toContain('$1,410.57');
    expect(text).toContain('net in October');
  });

  it('says overspent when spending beat income', async () => {
    const element = await render(cashflow([[2026, 10, 1000, 1500]]));

    const pill = element.querySelector('app-delta-pill');
    expect(pill?.getAttribute('aria-label')).toBe('down $500.00 overspent');
    expect(pill?.classList).toContain('text-negative');
  });

  it('makes an income and a spending bar per month, with only the newest month solid', async () => {
    await render(
      cashflow([
        [2025, 12, 10, 5],
        [2026, 1, 20, 8],
      ]),
    );

    const bars = component.bars();
    expect(bars.map(bar => `${bar.key}:${bar.series}:${bar.latest}`)).toEqual([
      '2025-12:income:false',
      '2025-12:spend:false',
      '2026-01:income:true',
      '2026-01:spend:true',
    ]);
  });

  it('shows an empty message when there are no months', async () => {
    const element = await render(cashflow([]));

    expect(element.querySelector('tanstack-chart')).toBeNull();
    expect(element.textContent).toContain('No cash flow yet.');
  });
});
