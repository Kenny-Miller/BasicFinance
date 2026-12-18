import { computed, inject, Service, Signal } from '@angular/core';

import { ApiClient } from '../data-access/api-client';
import { latestValue } from '../resource/latest-value';

/** Whether the app-wide data has loaded: the app shell renders pages only once it is `ready`. */
export type GlobalStoreStatus = 'loading' | 'error' | 'ready';

/** Returns a map of items keyed by their `code` property. */
function toCodeMap<T extends { code: string }>(items: T[]): ReadonlyMap<string, T> {
  return new Map(items.map(item => [item.code, item]));
}

/**
 * Returns `source` without `undefined`, throwing if it is read before it has a value. Pages render
 * only once the store is `ready`, so a throw here is a read from outside the app shell's gate.
 */
function required<T>(source: Signal<T | undefined>, name: string): Signal<T> {
  return computed(() => {
    const value = source();
    if (value === undefined) {
      throw new Error(`GlobalStore.${name} was read before the app-wide data loaded.`);
    }
    return value;
  });
}

/**
 * App-wide data that every page can use: the user's institutions and the reference data lookups.
 *
 * The app shell shows pages only once `status()` is `ready`, so pages and their stores read these
 * as plain signals, with no loading or error state of their own. A failed reload keeps the values
 * from before.
 */
@Service()
export class GlobalStore {
  private readonly api = inject(ApiClient);

  private readonly institutionsResource = this.api.myInstitutions();
  private readonly referenceDataResource = this.api.referenceData();

  private readonly latestInstitutions = latestValue(this.institutionsResource);
  private readonly latestReferenceData = latestValue(this.referenceDataResource);

  /** `ready` once both have loaded; `error` if either failed before it ever loaded. */
  readonly status = computed<GlobalStoreStatus>(() => {
    const institutions = this.latestInstitutions();
    const referenceData = this.latestReferenceData();
    if (institutions !== undefined && referenceData !== undefined) {
      return 'ready';
    }
    const failed =
      (institutions === undefined && this.institutionsResource.error() !== undefined) ||
      (referenceData === undefined && this.referenceDataResource.error() !== undefined);
    return failed ? 'error' : 'loading';
  });

  private readonly referenceData = required(this.latestReferenceData, 'referenceData');

  /** The user's institutions. */
  readonly institutions = required(this.latestInstitutions, 'institutions');

  /** Active account types keyed by code. */
  readonly accountTypesByCode = computed(() => toCodeMap(this.referenceData().accountTypes));
  /** Active transaction types. */
  readonly transactionTypes = computed(() => this.referenceData().transactionTypes);
  /** Active transaction categories. */
  readonly transactionCategories = computed(() => this.referenceData().transactionCategories);
  /** Active transaction categories keyed by code. */
  readonly transactionCategoriesByCode = computed(() => toCodeMap(this.transactionCategories()));

  /** Reloads whatever failed to load. */
  retry(): void {
    if (this.institutionsResource.error()) {
      this.institutionsResource.reload();
    }
    if (this.referenceDataResource.error()) {
      this.referenceDataResource.reload();
    }
  }
}
