import { Component, inject } from '@angular/core';

import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideRefreshCw } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';

import { PageService } from '../../core/page/page.service';
import { AppPageError } from '../../shared/ui/app-page-error/app-page-error';
import { AppPageHeader } from '../../shared/ui/app-page-header/app-page-header';
import { AccountBalanceBreakdownTile } from './components/account-balance-breakdown-tile/account-balance-breakdown-tile';
import { CashflowTile } from './components/cashflow-tile/cashflow-tile';
import { HomeSkeleton } from './components/home-skeleton/home-skeleton';
import { NetWorthTile } from './components/net-worth-tile/net-worth-tile';
import { RecentTransactions } from './components/recent-transactions/recent-transactions';
import { SpendingTile } from './components/spending-tile/spending-tile';
import { HomeService } from './home-service';

@Component({
  selector: 'app-home',
  imports: [
    AccountBalanceBreakdownTile,
    AppPageError,
    AppPageHeader,
    CashflowTile,
    HlmButtonImports,
    HomeSkeleton,
    NetWorthTile,
    NgIcon,
    RecentTransactions,
    SpendingTile,
  ],
  providers: [provideIcons({ lucideRefreshCw })],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {
  private readonly homeService = inject(HomeService);
  readonly accountTypes = inject(PageService).accountTypes;

  readonly networthRange = this.homeService.networthLookbackRange;
  readonly networthRefreshing = this.homeService.networthRefreshing;
  readonly data = this.homeService.data;
  readonly error = this.homeService.error;

  reloadPageData(): void {
    this.homeService.refetchAll();
  }
}
