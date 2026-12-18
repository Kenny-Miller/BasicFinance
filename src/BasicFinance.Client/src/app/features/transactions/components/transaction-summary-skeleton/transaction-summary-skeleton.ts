import { Component } from '@angular/core';

import { HlmSkeletonImports } from '@spartan-ng/helm/skeleton';

/** Stands in for the four summary tiles (net, income, spending, count) while they load. */
@Component({
  selector: 'app-transaction-summary-skeleton',
  imports: [HlmSkeletonImports],
  templateUrl: './transaction-summary-skeleton.html',
  styleUrl: './transaction-summary-skeleton.css',
})
export class TransactionSummarySkeleton {}
