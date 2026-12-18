import { CommonModule } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideChartLine,
  lucideChartPie,
  lucideChevronLeft,
  lucideChevronRight,
  lucideHouse,
  lucideMoon,
  lucidePlus,
  lucideReceiptText,
  lucideSettings,
  lucideSun,
} from '@ng-icons/lucide';
import { HlmSeparator, HlmSeparatorImports } from '@spartan-ng/helm/separator';
import { HlmSidebarImports, HlmSidebarService } from '@spartan-ng/helm/sidebar';

import { GlobalStore } from './core/store/global-store';
import { ThemeService } from './core/theme/theme.service';
import { NavMenuItem } from './shared/models/nav-menu-item';
import { AppPageError } from './shared/ui/app-page-error/app-page-error';
import { InstitutionAvatar } from './shared/ui/institution-avatar/institution-avatar';

@Component({
  selector: 'app-root',
  imports: [
    AppPageError,
    RouterOutlet,
    CommonModule,
    HlmSidebarImports,
    NgIcon,
    RouterLink,
    RouterLinkActive,
    InstitutionAvatar,
    HlmSeparatorImports,
    HlmSeparator,
  ],
  providers: [
    provideIcons({
      lucideHouse,
      lucideChartPie,
      lucideReceiptText,
      lucideChartLine,
      lucideSettings,
      lucideChevronLeft,
      lucideChevronRight,
      lucideMoon,
      lucideSun,
      lucidePlus,
    }),
  ],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private readonly globalStore = inject(GlobalStore);
  private readonly sidebarService = inject(HlmSidebarService);
  private readonly themeService = inject(ThemeService);

  protected readonly theme = this.themeService.appTheme;
  protected readonly isDesktopSidebarOpen = this.sidebarService.open;
  protected readonly isMobile = this.sidebarService.isMobile;

  protected readonly navigationItems: NavMenuItem[] = [
    { label: 'Home', icon: 'lucideHouse', routerLink: '' },
    { label: 'Transactions', icon: 'lucideReceiptText', routerLink: 'Transactions' },
    { label: 'Spending', icon: 'lucideChartPie', routerLink: 'Spending' },
  ];

  /** Pages render only once this is `ready`, so they can read the global store's data directly. */
  protected readonly status = this.globalStore.status;

  /** The institution links; read only while `status()` is `ready`. */
  protected readonly institutions = computed(() =>
    this.globalStore.institutions().map(institution => ({
      label: institution.name,
      logoUrl: institution.logoUrl,
      routerLink: `Institutions/${institution.institutionId}`,
      activeAccounts: institution.activeAccounts,
      totalBalance: institution.totalBalance,
    })),
  );

  protected toggleSidebarOpen(): void {
    this.sidebarService.setOpen(!this.isDesktopSidebarOpen());
  }

  protected toggleTheme(): void {
    this.themeService.setAppTheme(this.theme() === 'dark' ? 'light' : 'dark');
  }

  protected retry(): void {
    this.globalStore.retry();
  }
}
