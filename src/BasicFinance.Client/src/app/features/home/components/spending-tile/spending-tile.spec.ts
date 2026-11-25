import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SpendingOverTime } from '../../../../core/data-access/insight-client';
import { TodayService } from '../../../../core/time/today.service';
import { SpendingTile } from './spending-tile';

/** A 30-day period where spend grows by `perDay` each day. */
function spending(options: {
  windowStart: string;
  nextAsOf: string | null;
  perDay: number;
  previousPerDay: number;
}): SpendingOverTime {
  const days = Array.from({ length: 30 }, (_, index) => index + 1);
  return {
    previousPeriodStart: '2026-10-01T00:00:00Z',
    currentTimeline: days.map(day => ({ day, amount: day * options.perDay })),
    previousTimeline: days.map(day => ({ day, amount: day * options.previousPerDay })),
    totalSpend: 30 * options.perDay,
    previousTotalSpend: 30 * options.previousPerDay,
    spendChange: 30 * (options.perDay - options.previousPerDay),
    page: {
      windowStart: options.windowStart,
      windowEnd: '2026-11-30T00:00:00Z',
      previousAsOf: null,
      nextAsOf: options.nextAsOf,
    },
  };
}

describe('SpendingTile', () => {
  let fixture: ComponentFixture<SpendingTile>;
  let component: SpendingTile;

  async function render(data: SpendingOverTime): Promise<HTMLElement> {
    fixture.componentRef.setInput('data', data);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [SpendingTile],
      providers: [{ provide: TodayService, useValue: { today: signal(new Date(2026, 10, 24)) } }],
    });
    fixture = TestBed.createComponent(SpendingTile);
    component = fixture.componentInstance;
  });

  it('stops the current line at today for the current month', async () => {
    await render(
      spending({
        windowStart: '2026-11-01T00:00:00Z',
        nextAsOf: null,
        perDay: 10,
        previousPerDay: 12,
      }),
    );

    expect(component.lastDay()).toBe(24);
    const points = component.points();
    expect(points.length).toBe(30);
    expect(points[23]).toEqual({ day: 24, current: 240, previous: 288 });
    expect(points[24].current).toBeNull();
    expect(points[24].previous).toBe(300);
  });

  it('draws the whole current line for a past month', async () => {
    await render(
      spending({
        windowStart: '2026-11-01T00:00:00Z',
        nextAsOf: '2026-12-01T00:00:00Z',
        perDay: 10,
        previousPerDay: 12,
      }),
    );

    expect(component.lastDay()).toBe(30);
    expect(component.points().every(point => point.current !== null)).toBe(true);
  });

  it('names the month in the header and legend', async () => {
    const element = await render(
      spending({
        windowStart: '2026-11-01T00:00:00Z',
        nextAsOf: null,
        perDay: 10,
        previousPerDay: 12,
      }),
    );

    expect(element.querySelector('h2')?.textContent).toContain('Spending · November');
    expect(element.textContent).toContain('October');
  });

  it('shows an empty message when there is no timeline', async () => {
    const data = spending({
      windowStart: '2026-11-01T00:00:00Z',
      nextAsOf: null,
      perDay: 0,
      previousPerDay: 0,
    });
    const element = await render({ ...data, currentTimeline: [], previousTimeline: [] });

    expect(element.querySelector('tanstack-chart')).toBeNull();
    expect(element.textContent).toContain('No spending yet.');
  });
});
