import { Component, inject, signal } from '@angular/core';

import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideRefreshCw } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';

import { LookbackRange } from '../../core/data-access/api-client';
import { AppPageHeader } from '../../shared/ui/app-page-header/app-page-header';
import { NetWorthTileSkeleton } from '../../shared/ui/net-worth-tile-skeleton/net-worth-tile-skeleton';
import { NetWorthTile } from '../../shared/ui/net-worth-tile/net-worth-tile';
import { TileError } from '../../shared/ui/tile-error/tile-error';
import { AccountBalanceBreakdownTileSkeleton } from './components/account-balance-breakdown-tile-skeleton/account-balance-breakdown-tile-skeleton';
import { AccountBalanceBreakdownTile } from './components/account-balance-breakdown-tile/account-balance-breakdown-tile';
import { CashflowTileSkeleton } from './components/cashflow-tile-skeleton/cashflow-tile-skeleton';
import { CashflowTile } from './components/cashflow-tile/cashflow-tile';
import { RecentTransactionsSkeleton } from './components/recent-transactions-skeleton/recent-transactions-skeleton';
import { RecentTransactions } from './components/recent-transactions/recent-transactions';
import { SpendingTileSkeleton } from './components/spending-tile-skeleton/spending-tile-skeleton';
import { SpendingTile } from './components/spending-tile/spending-tile';
import { HomeStore } from './home-store';

@Component({
  selector: 'app-home',
  imports: [
    AccountBalanceBreakdownTile,
    AccountBalanceBreakdownTileSkeleton,
    AppPageHeader,
    CashflowTile,
    CashflowTileSkeleton,
    HlmButtonImports,
    NetWorthTile,
    NetWorthTileSkeleton,
    NgIcon,
    RecentTransactions,
    RecentTransactionsSkeleton,
    SpendingTile,
    SpendingTileSkeleton,
    TileError,
  ],
  providers: [HomeStore, provideIcons({ lucideRefreshCw })],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {
  private readonly store = inject(HomeStore);

  protected readonly networthRange = signal<LookbackRange>('OneYear');

  protected readonly accountTypesByCode = this.store.accountTypesByCode;
  protected readonly networth = this.store.networth(this.networthRange);
  protected readonly balancesByType = this.store.balancesByType();
  protected readonly spending = this.store.spending();
  protected readonly cashflow = this.store.cashflow();
  protected readonly recentTransactions = this.store.recentTransactions();
}
