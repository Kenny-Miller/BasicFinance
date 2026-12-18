import { CurrencyPipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';

import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideCreditCard,
  lucideLandmark,
  lucidePiggyBank,
  lucideTrendingUp,
  lucideWallet,
} from '@ng-icons/lucide';
import { HlmItemImports } from '@spartan-ng/helm/item';
import { HlmSeparatorImports } from '@spartan-ng/helm/separator';

import { AccountBalance } from '../../../../core/data-access/api-client';
import { TruncatePipe } from '../../../../shared/pipes/truncate-pipe';
import { DeltaPill } from '../../../../shared/ui/delta-pill/delta-pill';

/** Row icon per seeded account type code. */
const ACCOUNT_TYPE_ICONS: Readonly<Record<string, string>> = {
  CHK: 'lucideWallet',
  SAV: 'lucidePiggyBank',
  CC: 'lucideCreditCard',
  INV: 'lucideTrendingUp',
};
const FALLBACK_ICON = 'lucideLandmark';

function iconFor(account: AccountBalance): string {
  return ACCOUNT_TYPE_ICONS[account.accountTypeCode] ?? FALLBACK_ICON;
}

/**
 * Institution "Accounts · N" tile: every account at the institution with its type, latest balance
 * and change since the start of the month.
 */
@Component({
  selector: 'app-institution-accounts-tile',
  imports: [CurrencyPipe, DeltaPill, HlmItemImports, HlmSeparatorImports, NgIcon, TruncatePipe],
  providers: [
    provideIcons({
      lucideCreditCard,
      lucideLandmark,
      lucidePiggyBank,
      lucideTrendingUp,
      lucideWallet,
    }),
  ],
  templateUrl: './institution-accounts-tile.html',
  styleUrl: './institution-accounts-tile.css',
})
export class InstitutionAccountsTile {
  /** The institution's accounts with their balances for the current month. */
  readonly accounts = input.required<AccountBalance[]>();

  protected readonly rows = computed(() =>
    this.accounts().map(account => ({ ...account, icon: iconFor(account) })),
  );
}
