import { Component, inject, OnInit, signal } from '@angular/core';

import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideRefreshCw } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { OAuthService } from 'angular-oauth2-oidc';

import { AuthUserProfile, AuthUserProfileResponse } from '../../core/auth/auth-userprofile';
import { PageService } from '../../core/page/page.service';
import { ThemeService } from '../../core/theme/theme.service';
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
    HlmButtonImports,
    HomeSkeleton,
    NetWorthTile,
    RecentTransactions,
    AppPageHeader,
    NgIcon,
    AccountBalanceBreakdownTile,
    CashflowTile,
    SpendingTile,
  ],
  providers: [provideIcons({ lucideRefreshCw })],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home implements OnInit {
  private readonly oauthService = inject(OAuthService);
  private readonly homeService = inject(HomeService);
  private readonly pageService = inject(PageService);
  private readonly themeService = inject(ThemeService);

  readonly error = this.homeService.error;
  readonly data = this.homeService.data;
  readonly accountTypes = this.pageService.accountTypes;
  readonly networthRange = this.homeService.networthLookbackRange;
  readonly networthRefreshing = this.homeService.networthRefreshing;

  readonly refetchAll = (): void => this.homeService.refetchAll();

  readonly appTheme = this.themeService.appTheme;
  readonly user = signal<AuthUserProfile | null>(null);

  async ngOnInit() {
    const response = (await this.oauthService.loadUserProfile()) as AuthUserProfileResponse;
    this.user.set(response.info);
  }
}
