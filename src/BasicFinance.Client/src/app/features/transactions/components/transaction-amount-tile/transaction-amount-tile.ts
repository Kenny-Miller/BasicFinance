import { CurrencyPipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';

import { DeltaPill } from '../../../../shared/ui/delta-pill/delta-pill';

@Component({
  imports: [DeltaPill, CurrencyPipe],
  selector: 'app-transaction-amount-tile',
  styleUrl: './transaction-amount-tile.css',
  templateUrl: './transaction-amount-tile.html',
})
export class TransactionAmountTile {
  /** Title of the tile. */
  readonly title = input.required<string>();

  /** Value of the current period. */
  readonly currentPeriodValue = input.required<number>();

  /** Value of the previous period. */
  readonly previousPeriodValue = input.required<number>();

  /** Name of the previous period, e.g. "September 2026". */
  readonly previousLabel = input.required<string>();

  /** Whether an increase from the previous period is favourable. */
  readonly increaseIsGood = input(true);

  /** Which change the pill shows. */
  readonly pill = input<'percent' | 'amount'>('percent');

  /** The change from the previous period. */
  protected readonly delta = computed(() => this.currentPeriodValue() - this.previousPeriodValue());

  /** Change from the previous period in percentage points; null when the previous value is 0. */
  protected readonly deltaPercent = computed(() => {
    const previous = this.previousPeriodValue();
    return previous === 0 ? null : (this.delta() / Math.abs(previous)) * 100;
  });

  /** The pill actually shown; falls back to the amount when there is no percent to show. */
  protected readonly pillMode = computed(() =>
    this.pill() === 'percent' && this.deltaPercent() === null ? 'amount' : this.pill(),
  );
}
