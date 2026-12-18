import { CommonModule } from '@angular/common';
import { Component, computed, input } from '@angular/core';

import { HlmCardImports } from '@spartan-ng/helm/card';

import { SpendingByPeriod, TransactionCategory } from '../../../../core/data-access/api-client';

export interface CategoryRow {
  code: string;
  name: string;
  amount: number;
  percentOfSpend: number;
}

@Component({
  selector: 'app-category-breakdown-list',
  imports: [CommonModule, HlmCardImports],
  templateUrl: './category-breakdown-list.html',
  styleUrl: './category-breakdown-list.css',
})
export class CategoryBreakdownList {
  readonly data = input<SpendingByPeriod | undefined>();
  /** Transaction categories keyed by code, used to show names instead of codes. */
  readonly categoriesByCode = input<ReadonlyMap<string, TransactionCategory>>(new Map());

  readonly rows = computed<CategoryRow[]>(() => {
    const spending = this.data();
    if (!spending || !spending.spendingActivityByCategory) {
      return [];
    }

    return Object.entries(spending.spendingActivityByCategory)
      .map(([code, activity]) => ({
        code,
        name: this.categoriesByCode().get(code)?.name ?? code,
        amount: activity.amount,
        percentOfSpend: activity.percentOfSpend ?? 0,
      }))
      .filter(row => row.amount > 0)
      .sort((a, b) => b.amount - a.amount);
  });

  readonly totalSpend = computed(() => {
    return this.rows().reduce((sum, row) => sum + row.amount, 0);
  });
}
