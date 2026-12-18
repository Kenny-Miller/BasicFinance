import { Component } from '@angular/core';

import { HlmSkeletonImports } from '@spartan-ng/helm/skeleton';

import { TransactionsListSkeleton } from '../../../../shared/ui/transactions/transactions-list-skeleton/transactions-list-skeleton';

@Component({
  selector: 'app-institution-activity-tile-skeleton',
  imports: [HlmSkeletonImports, TransactionsListSkeleton],
  templateUrl: './institution-activity-tile-skeleton.html',
  styleUrl: './institution-activity-tile-skeleton.css',
})
export class InstitutionActivityTileSkeleton {}
