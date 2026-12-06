import { CurrencyPipe, PercentPipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';

import { AccountType } from '../../../../core/data-access/account-type-client';
import {
  AccountBalancesByType,
  AccountTypeBalance,
} from '../../../../core/data-access/insight-client';

/** Segment colours for asset types, in order (green, blue, amber, …). */
const ASSET_COLOURS = [
  'var(--category-1)',
  'var(--category-3)',
  'var(--category-2)',
  'var(--category-5)',
  'var(--category-6)',
  'var(--category-7)',
  'var(--category-8)',
];

export interface BalanceSegment {
  code: string;
  name: string;
  balance: number;
  /** Share of "You have", 0–1. Only set for assets. */
  share: number;
  colour: string;
}

/**
 * Home "Balances" tile: what you have and owe, a stacked bar of how "You have" splits across
 * asset account types, and a legend listing every account type with a balance.
 */
@Component({
  imports: [CurrencyPipe, PercentPipe],
  selector: 'app-account-balance-breakdown-tile',
  styleUrl: './account-balance-breakdown-tile.css',
  templateUrl: './account-balance-breakdown-tile.html',
})
export class AccountBalanceBreakdownTile {
  readonly data = input.required<AccountBalancesByType>();
  /** Account types, used to show names instead of codes. */
  readonly accountTypes = input<AccountType[]>([]);

  private readonly typeNames = computed(
    () => new Map(this.accountTypes().map(type => [type.code, type.name])),
  );

  /** Asset types with a balance, largest first; these make up the bar. */
  readonly assets = computed<BalanceSegment[]>(() => {
    const total = this.data().totalPositiveBalance;
    return this.data()
      .accountTypeBalances.filter(entry => entry.balance > 0)
      .sort((a, b) => b.balance - a.balance)
      .map((entry, index) =>
        this.toSegment(
          entry,
          total > 0 ? entry.balance / total : 0,
          ASSET_COLOURS[Math.min(index, ASSET_COLOURS.length - 1)],
        ),
      );
  });

  /** Liability types with a balance, largest debt first. */
  readonly liabilities = computed<BalanceSegment[]>(() =>
    this.data()
      .accountTypeBalances.filter(entry => entry.balance < 0)
      .sort((a, b) => a.balance - b.balance)
      .map(entry => this.toSegment(entry, 0, 'var(--negative)')),
  );

  /** Every type with a balance: assets, then liabilities. */
  readonly legend = computed(() => [...this.assets(), ...this.liabilities()]);

  private toSegment(entry: AccountTypeBalance, share: number, colour: string): BalanceSegment {
    const code = entry.accountTypeCode;
    return {
      code,
      name: this.typeNames().get(code) ?? code,
      balance: entry.balance,
      share,
      colour,
    };
  }
}
