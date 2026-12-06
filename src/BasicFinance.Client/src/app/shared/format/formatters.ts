import { CurrencyPipe } from '@angular/common';
import { DEFAULT_CURRENCY_CODE, inject, LOCALE_ID } from '@angular/core';

/** Locale- and currency-aware formatters for amounts and UTC dates. */
export interface Formatters {
  /** e.g. "$1,234.56", matching the `currency` pipe. */
  currency(value: number): string;
  /** e.g. "$1.2K", for axis labels. */
  compactCurrency(value: number): string;
  /** e.g. "Nov". */
  monthShort(date: Date): string;
  /** e.g. "November". */
  monthLong(date: Date): string;
  /** e.g. "Nov 4, 2026". */
  day(date: Date): string;
}

/**
 * Builds formatters for the app's locale and default currency. Call it in an injection context,
 * such as a field initializer. Dates are formatted as UTC days, which is how the API sends them.
 */
export function injectFormatters(): Formatters {
  const locale = inject(LOCALE_ID);
  const currencyCode = inject(DEFAULT_CURRENCY_CODE);

  const currencyPipe = new CurrencyPipe(locale, currencyCode);
  const compactFormat = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: currencyCode,
    notation: 'compact',
    maximumFractionDigits: 1,
  });
  const monthShortFormat = new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' });
  const monthLongFormat = new Intl.DateTimeFormat(locale, { month: 'long', timeZone: 'UTC' });
  const dayFormat = new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });

  return {
    currency: value => currencyPipe.transform(value) ?? '',
    compactCurrency: value => compactFormat.format(value),
    monthShort: date => monthShortFormat.format(date),
    monthLong: date => monthLongFormat.format(date),
    day: date => dayFormat.format(date),
  };
}
