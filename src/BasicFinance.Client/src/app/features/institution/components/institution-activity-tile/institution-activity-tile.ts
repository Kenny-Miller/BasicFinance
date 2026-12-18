import { Component, computed, input, model } from '@angular/core';
import { RouterLink } from '@angular/router';

import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronRight } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmToggleGroupImports } from '@spartan-ng/helm/toggle-group';

import { AccountBalance, Transaction } from '../../../../core/data-access/api-client';
import { TransactionsList } from '../../../../shared/ui/transactions/transactions-list/transactions-list';

/** Toggle value of the "All accounts" tab. Account type codes are upper case, so it cannot clash. */
const ALL_ACCOUNTS = 'all';

interface AccountTypeTab {
  code: string;
  name: string;
}

/**
 * Institution "Activity" tile: the newest transactions at the institution, narrowed by an
 * "All accounts" / per-account-type tab, with a link that opens the same view in Transactions.
 */
@Component({
  selector: 'app-institution-activity-tile',
  imports: [HlmButtonImports, HlmToggleGroupImports, NgIcon, RouterLink, TransactionsList],
  providers: [provideIcons({ lucideChevronRight })],
  templateUrl: './institution-activity-tile.html',
  styleUrl: './institution-activity-tile.css',
})
export class InstitutionActivityTile {
  /** The institution's accounts; each account type among them gets a tab. */
  readonly accounts = input.required<AccountBalance[]>();
  /** The newest transactions for the selected tab. */
  readonly transactions = input.required<Transaction[]>();
  /** True while another tab's transactions load; the current list stays visible but dimmed. */
  readonly refreshing = input(false);
  /** The selected account type code, or `null` for all accounts; two-way bindable. */
  readonly accountTypeCode = model<string | null>(null);

  protected readonly allAccounts = ALL_ACCOUNTS;
  protected readonly selectedTab = computed(() => this.accountTypeCode() ?? ALL_ACCOUNTS);

  /** One tab per account type the institution has, in the order the accounts are listed. */
  protected readonly accountTypeTabs = computed<AccountTypeTab[]>(() => {
    const tabs = new Map<string, AccountTypeTab>();
    for (const account of this.accounts()) {
      if (!tabs.has(account.accountTypeCode)) {
        tabs.set(account.accountTypeCode, {
          code: account.accountTypeCode,
          name: account.accountTypeName,
        });
      }
    }
    return [...tabs.values()];
  });

  /** Transactions filtered to the accounts of the selected type, or to every account at the institution. */
  protected readonly transactionsQueryParams = computed(() => {
    const accountTypeCode = this.accountTypeCode();
    return {
      accountIds: this.accounts()
        .filter(account => !accountTypeCode || account.accountTypeCode === accountTypeCode)
        .map(account => account.accountId),
    };
  });

  protected selectTab(value: unknown): void {
    this.accountTypeCode.set(typeof value === 'string' && value !== ALL_ACCOUNTS ? value : null);
  }
}
