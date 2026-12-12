import { Component } from '@angular/core';

import { HlmSkeletonImports } from '@spartan-ng/helm/skeleton';

import { TransactionsListSkeleton } from '../../../../shared/ui/transactions/transactions-list-skeleton/transactions-list-skeleton';

@Component({
  selector: 'app-transactions-skeleton',
  imports: [HlmSkeletonImports, TransactionsListSkeleton],
  templateUrl: './transactions-skeleton.html',
  styleUrl: './transactions-skeleton.css',
})
export class TransactionsSkeleton {}
