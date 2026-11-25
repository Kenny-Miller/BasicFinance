import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmItem, HlmItemContent } from '@spartan-ng/helm/item';

import { Transaction } from '../../../../core/data-access/transaction-client';
import { TransactionsList } from '../../../../shared/ui/transactions/transactions-list/transactions-list';

@Component({
  selector: 'app-recent-transactions',
  imports: [
    HlmCardImports,
    HlmButtonImports,
    RouterLink,
    TransactionsList,
    HlmItem,
    HlmItemContent,
  ],
  templateUrl: './recent-transactions.html',
  styleUrl: './recent-transactions.css',
})
export class RecentTransactions {
  readonly transactions = input.required<Transaction[]>();
}
