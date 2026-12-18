import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LookbackRange, Networth } from '../../../core/data-access/api-client';
import { NetWorthTile } from './net-worth-tile';

const NETWORTH: Networth = {
  networthTimeline: [
    { date: '2025-11-01', networth: 31200 },
    { date: '2026-03-01', networth: 33150.5 },
    { date: '2026-10-31', networth: 37053.63 },
  ],
  totalNetworth: 37053.63,
  networthChange: 5853.63,
  networthChangePercentage: 18.76,
  page: {
    windowStart: '2025-11-01',
    windowEnd: '2026-10-31',
    previousAsOf: '2025-10-31',
    nextAsOf: null,
  },
};

@Component({
  selector: 'app-test-host',
  template: `<app-net-worth-tile
    [title]="title()"
    [data]="data()"
    [(range)]="range"
    [refreshing]="refreshing()"
  />`,
  imports: [NetWorthTile],
})
class TestHost {
  readonly data = signal<Networth>(NETWORTH);
  readonly range = signal<LookbackRange>('OneYear');
  readonly refreshing = signal(false);
  readonly title = signal('Net worth');
}

describe('NetWorthTile', () => {
  let fixture: ComponentFixture<TestHost>;
  let host: TestHost;

  const element = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const tile = (): NetWorthTile =>
    fixture.debugElement.children[0].componentInstance as NetWorthTile;
  const segment = (label: string): HTMLButtonElement =>
    Array.from(
      element().querySelectorAll<HTMLButtonElement>('button[data-slot="toggle-group-item"]'),
    ).find(button => button.textContent?.trim() === label) as HTMLButtonElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [TestHost] });
    fixture = TestBed.createComponent(TestHost);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should show the total net worth', () => {
    expect(element().textContent).toContain('$37,053.63');
  });

  it('should show the change as a favourable delta pill', () => {
    const pill = element().querySelector('app-delta-pill') as HTMLElement;

    expect(pill.getAttribute('aria-label')).toBe('up $5,853.63, 18.8 percent');
    expect(pill.className).toContain('text-positive');
  });

  it('should offer the five lookback ranges', () => {
    const labels = Array.from(
      element().querySelectorAll('button[data-slot="toggle-group-item"]'),
    ).map(button => button.textContent?.trim());

    expect(labels).toEqual(['1M', '3M', '6M', '1Y', 'All']);
  });

  it('should update the bound range when a segment is clicked', () => {
    segment('3M').click();
    fixture.detectChanges();

    expect(host.range()).toBe('ThreeMonths');
  });

  it('should build chart points from the timeline as UTC dates', () => {
    expect(tile().points()).toEqual([
      { date: new Date(Date.UTC(2025, 10, 1)), networth: 31200 },
      { date: new Date(Date.UTC(2026, 2, 1)), networth: 33150.5 },
      { date: new Date(Date.UTC(2026, 9, 31)), networth: 37053.63 },
    ]);
  });

  it('should describe the chart for assistive technology', () => {
    const options = tile().chartOptions();

    expect(options.ariaLabel).toBe('Net worth over time');
    expect(options.ariaDescription).toBe('Net worth from Nov 1, 2025 to Oct 31, 2026.');
    expect(options.idPrefix).toBe('net-worth');
  });

  it('should label axis ticks by year, month or day', () => {
    const label = (year: number, month: number, day: number) =>
      tile().tickLabel(new Date(Date.UTC(year, month, day)));

    expect(label(2026, 0, 1)).toBe('2026');
    expect(label(2026, 10, 1)).toBe('Nov');
    expect(label(2026, 10, 4)).toBe('Nov 4');
    expect(label(2026, 0, 15)).toBe('Jan 15');
  });

  it('should use a custom title for the heading, range picker and chart', () => {
    host.title.set('Total at Wells Fargo');
    fixture.detectChanges();

    expect(element().querySelector('h2')?.textContent).toContain('Total at Wells Fargo');
    expect(element().querySelector('hlm-toggle-group')?.getAttribute('aria-label')).toBe(
      'Total at Wells Fargo range',
    );
    expect(tile().chartOptions().ariaLabel).toBe('Total at Wells Fargo over time');
  });

  it('should rebuild the chart options when the data changes', () => {
    const before = tile().chartOptions();

    host.data.set({ ...NETWORTH, networthTimeline: NETWORTH.networthTimeline.slice(1) });
    fixture.detectChanges();

    expect(tile().chartOptions()).not.toBe(before);
    expect(tile().points().length).toBe(2);
  });

  it('should show an empty message instead of the chart when there is no history', () => {
    host.data.set({ ...NETWORTH, networthTimeline: [] });
    fixture.detectChanges();

    expect(element().querySelector('tanstack-chart')).toBeNull();
    expect(element().textContent).toContain('No net worth history yet.');
  });

  it('should dim the figures while refreshing', () => {
    host.refreshing.set(true);
    fixture.detectChanges();

    const body = element().querySelector('[aria-busy]') as HTMLElement;
    expect(body.getAttribute('aria-busy')).toBe('true');
    expect(body.classList).toContain('opacity-60');
  });
});
