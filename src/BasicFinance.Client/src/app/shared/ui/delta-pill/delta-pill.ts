import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, input, LOCALE_ID } from '@angular/core';

import { injectFormatters } from '../../format/formatters';

export type DeltaDirection = 'up' | 'down' | 'flat';
export type DeltaGoodWhen = 'up' | 'down';
export type DeltaFormat = 'currency' | 'percent' | 'both';

const BASE_CLASSES = 'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium';
const PERCENT_DIGITS = '1.0-1';

/**
 * Shows a change as an arrow plus amount and/or percent, coloured by whether
 * the change is favourable (`goodWhen`), not by its direction.
 */
@Component({
  selector: 'app-delta-pill',
  imports: [CurrencyPipe, DecimalPipe],
  templateUrl: './delta-pill.html',
  styleUrl: './delta-pill.css',
  host: {
    role: 'img',
    '[class]': 'hostClasses()',
    '[attr.aria-label]': 'ariaLabel()',
  },
})
export class DeltaPill {
  readonly amount = input.required<number>();
  readonly percent = input<number | null>(null);
  readonly goodWhen = input<DeltaGoodWhen>('up');
  readonly format = input<DeltaFormat>('both');
  readonly suffix = input<string>();

  private readonly formatters = injectFormatters();
  private readonly decimalPipe = new DecimalPipe(inject(LOCALE_ID));

  /** Percent-only pills fall back to the amount when no percent is available. */
  readonly showAmount = computed(() => this.format() !== 'percent' || this.percent() === null);
  readonly showPercent = computed(() => this.format() !== 'currency' && this.percent() !== null);

  readonly direction = computed<DeltaDirection>(() => {
    const percent = this.percent();
    const value = this.format() === 'percent' && percent !== null ? percent : this.amount();
    if (value > 0) {
      return 'up';
    }
    return value < 0 ? 'down' : 'flat';
  });

  readonly tone = computed(() => {
    const direction = this.direction();
    if (direction === 'flat') {
      return 'text-muted-foreground bg-muted';
    }
    return direction === this.goodWhen()
      ? 'text-positive bg-positive-tint'
      : 'text-negative bg-negative-tint';
  });

  readonly glyph = computed(() => {
    switch (this.direction()) {
      case 'up':
        return '▲';
      case 'down':
        return '▼';
      default:
        return '–';
    }
  });

  readonly absAmount = computed(() => Math.abs(this.amount()));
  readonly absPercent = computed(() => Math.abs(this.percent() ?? 0));

  readonly hostClasses = computed(() => `${BASE_CLASSES} ${this.tone()}`);

  readonly ariaLabel = computed(() => {
    const parts: string[] = [];
    if (this.showAmount()) {
      parts.push(this.formatters.currency(this.absAmount()));
    }
    if (this.showPercent()) {
      parts.push(`${this.decimalPipe.transform(this.absPercent(), PERCENT_DIGITS)} percent`);
    }
    const word = this.direction() === 'flat' ? 'no change' : this.direction();
    const suffix = this.suffix();
    return `${word} ${parts.join(', ')}${suffix ? ` ${suffix}` : ''}`;
  });
}
