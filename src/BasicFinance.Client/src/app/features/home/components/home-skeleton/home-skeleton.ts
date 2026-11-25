import { Component } from '@angular/core';

import { SummaryCardSkeleton } from '../../../../shared/ui/cards/summary-card-skeleton/summary-card-skeleton';
import { RecentTransactionsSkeleton } from '../recent-transactions-skeleton/recent-transactions-skeleton';

@Component({
  selector: 'app-home-skeleton',
  imports: [SummaryCardSkeleton, RecentTransactionsSkeleton],
  templateUrl: './home-skeleton.html',
  styleUrl: './home-skeleton.css',
})
export class HomeSkeleton {}
