import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';

import { injectFormatters } from '../../format/formatters';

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
  private readonly formatters = injectFormatters();

  readonly amount = input<number>();
  /** Change in percentage points (18.8 means 18.8%); hidden when null. */
  readonly deltaPercent = input<number | null>();
  readonly goodWhen = input<'up' | 'down'>();
  readonly format = input<'currency' | 'number'>('number');
  readonly suffix = input<string>();

  readonly showAmount = computed(() => this.amount() !== undefined);
  readonly showPercent = computed(
    () => this.deltaPercent() !== undefined && this.deltaPercent() !== null,
  );

  readonly direction = computed<'up' | 'down' | 'flat'>(() => {
    const value = this.amount() ?? this.deltaPercent() ?? 0;
    if (value > 0) {
      return 'up';
    }
    return value < 0 ? 'down' : 'flat';
  });

  readonly tone = computed(() => {
    const direction = this.direction();
    const goodWhen = this.goodWhen();
    if (goodWhen === undefined || direction === 'flat') {
      return 'text-muted-foreground bg-muted';
    }
    return direction === goodWhen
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

  readonly absAmount = computed(() => Math.abs(this.amount() ?? 0));
  readonly absPercent = computed(() => Math.abs(this.deltaPercent() ?? 0));

  readonly hostClasses = computed(() => `${BASE_CLASSES} ${this.tone()}`);

  readonly ariaLabel = computed(() => {
    const parts: string[] = [];
    if (this.showAmount()) {
      parts.push(
        this.format() === 'currency'
          ? this.formatters.currency(this.absAmount())
          : this.formatters.decimal(this.absAmount()),
      );
    }
    if (this.showPercent()) {
      parts.push(`${this.formatters.decimal(this.absPercent(), PERCENT_DIGITS)} percent`);
    }
    const word = this.direction() === 'flat' ? 'no change' : this.direction();
    return [word, parts.join(', '), this.suffix()].filter(Boolean).join(' ');
  });
}
