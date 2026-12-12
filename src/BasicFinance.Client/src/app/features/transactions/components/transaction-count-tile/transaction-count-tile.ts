import { DecimalPipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';

import { DeltaPill } from '../../../../shared/ui/delta-pill/delta-pill';

@Component({
  imports: [DeltaPill, DecimalPipe],
  selector: 'app-transaction-count-tile',
  styleUrl: './transaction-count-tile.css',
  templateUrl: './transaction-count-tile.html',
})
export class TransactionCountTile {
  /** Title of the tile. */
  readonly title = input.required<string>();

  /** Value of the current period. */
  readonly currentPeriodValue = input.required<number>();

  /** Value of the previous period. */
  readonly previousPeriodValue = input.required<number>();

  /** Name of the previous period, e.g. "September 2026". */
  readonly previousLabel = input.required<string>();

  /** The change from the previous period. */
  protected readonly delta = computed(() => this.currentPeriodValue() - this.previousPeriodValue());
}
