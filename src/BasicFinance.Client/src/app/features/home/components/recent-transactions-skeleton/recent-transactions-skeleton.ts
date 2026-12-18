import { Component } from '@angular/core';

import { HlmSkeletonImports } from '@spartan-ng/helm/skeleton';

import { TransactionsListSkeleton } from '../../../../shared/ui/transactions/transactions-list-skeleton/transactions-list-skeleton';

@Component({
  selector: 'app-recent-transactions-skeleton',
  imports: [HlmSkeletonImports, TransactionsListSkeleton],
  templateUrl: './recent-transactions-skeleton.html',
  styleUrl: './recent-transactions-skeleton.css',
})
export class RecentTransactionsSkeleton {}
