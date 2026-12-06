import { Component } from '@angular/core';

import { HlmSkeletonImports } from '@spartan-ng/helm/skeleton';

import { TransactionsListSkeleton } from '../../../../shared/ui/transactions/transactions-list-skeleton/transactions-list-skeleton';

@Component({
  selector: 'app-home-skeleton',
  imports: [HlmSkeletonImports, TransactionsListSkeleton],
  templateUrl: './home-skeleton.html',
  styleUrl: './home-skeleton.css',
})
export class HomeSkeleton { }
