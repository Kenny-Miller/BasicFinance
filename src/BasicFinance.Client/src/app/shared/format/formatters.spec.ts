import { TestBed } from '@angular/core/testing';

import { Formatters, injectFormatters } from './formatters';

describe('injectFormatters', () => {
  let format: Formatters;

  beforeEach(() => {
    format = TestBed.runInInjectionContext(() => injectFormatters());
  });

  it('formats currency like the currency pipe', () => {
    expect(format.currency(1234.5)).toBe('$1,234.50');
    expect(format.currency(-42)).toBe('-$42.00');
  });

  it('formats compact currency with the currency symbol', () => {
    expect(format.compactCurrency(1200)).toBe('$1.2K');
    expect(format.compactCurrency(0)).toBe('$0');
  });

  it('formats dates as UTC days', () => {
    // Midnight UTC on Nov 1 is still Oct 31 in negative-offset time zones.
    const date = new Date('2026-11-01T00:00:00Z');

    expect(format.monthShort(date)).toBe('Nov');
    expect(format.monthLong(date)).toBe('November');
    expect(format.day(date)).toBe('Nov 1, 2026');
  });
});
