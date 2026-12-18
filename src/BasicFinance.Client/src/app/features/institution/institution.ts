import {
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  numberAttribute,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmEmptyImports } from '@spartan-ng/helm/empty';

import { LookbackRange } from '../../core/data-access/api-client';
import { AppPageHeader } from '../../shared/ui/app-page-header/app-page-header';
import { InstitutionAvatar } from '../../shared/ui/institution-avatar/institution-avatar';
import { NetWorthTileSkeleton } from '../../shared/ui/net-worth-tile-skeleton/net-worth-tile-skeleton';
import { NetWorthTile } from '../../shared/ui/net-worth-tile/net-worth-tile';
import { TileError } from '../../shared/ui/tile-error/tile-error';
import { InstitutionAccountsTileSkeleton } from './components/institution-accounts-tile-skeleton/institution-accounts-tile-skeleton';
import { InstitutionAccountsTile } from './components/institution-accounts-tile/institution-accounts-tile';
import { InstitutionActivityTileSkeleton } from './components/institution-activity-tile-skeleton/institution-activity-tile-skeleton';
import { InstitutionActivityTile } from './components/institution-activity-tile/institution-activity-tile';
import { InstitutionStore } from './institution-store';

@Component({
  selector: 'app-institution',
  imports: [
    AppPageHeader,
    HlmButtonImports,
    HlmEmptyImports,
    InstitutionAccountsTile,
    InstitutionAccountsTileSkeleton,
    InstitutionActivityTile,
    InstitutionActivityTileSkeleton,
    InstitutionAvatar,
    NetWorthTile,
    NetWorthTileSkeleton,
    RouterLink,
    TileError,
  ],
  providers: [InstitutionStore],
  templateUrl: './institution.html',
  styleUrl: './institution.css',
})
export class Institution {
  private readonly store = inject(InstitutionStore);

  /** The institution id from the route (`Institutions/:institutionId`). */
  readonly institutionId = input.required({ transform: numberAttribute });

  /** The lookback range of the balance series. */
  protected readonly networthRange = signal<LookbackRange>('SixMonths');

  /**
   * The account type the Activity tile is narrowed to, or `null` for all accounts. Resets when the
   * institution changes.
   */
  protected readonly accountTypeCode = linkedSignal<number, string | null>({
    source: this.institutionId,
    computation: () => null,
  });

  protected readonly institution = this.store.institution(this.institutionId);
  protected readonly notFound = computed(() => this.institution() === undefined);

  protected readonly networth = this.store.networth(this.institution, this.networthRange);
  protected readonly accounts = this.store.accounts(this.institution);
  protected readonly activity = this.store.activity(
    this.institution,
    this.accountTypeCode,
    this.accounts,
  );
}
