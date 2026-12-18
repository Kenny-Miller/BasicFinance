import {
  computed,
  Resource,
  resourceFromSnapshots,
  ResourceSnapshot,
  ResourceStatus,
} from '@angular/core';

import { ReloadableResource, withSourceReload } from './reloadable-resource';

/** A named set of resources to combine. */
type ResourceRecord = Record<string, Resource<unknown>>;

/** The defined value of each resource in `T`, keyed by the same names. */
export type ResourceValues<T extends ResourceRecord> = {
  [K in keyof T]: T[K] extends Resource<infer V> ? Exclude<V, undefined> : never;
};

/** Whether `status` means the resource is fetching, with or without a value. */
function isLoadingStatus(status: ResourceStatus): boolean {
  return status === 'loading' || status === 'reloading';
}

/**
 * Combines named resources into one read-only resource whose value holds each resource's value
 * under the same name, like RxJS `combineLatest` with an object.
 *
 * - `error` with the first source error, in key order, if any source failed.
 * - Once every source has a defined value: that combined value, `reloading` while any source is
 *   loading or reloading, otherwise `resolved`.
 * - Otherwise `undefined`, `loading` while any source is loading, otherwise `idle`.
 *
 * `reload()` reloads every source.
 * @param resources The resources to combine, keyed by the name their value gets.
 * @returns A resource holding every source's value, or `undefined` until all have one.
 */
export function combineResources<T extends ResourceRecord>(
  resources: T,
): ReloadableResource<ResourceValues<T> | undefined> {
  const combinedSnapshot = computed((): ResourceSnapshot<ResourceValues<T> | undefined> => {
    // Read every snapshot before any early return: a withPreviousValue source only keeps a value
    // that was read.
    const entries = Object.entries(resources).map(
      ([key, source]) => [key, source.snapshot()] as const,
    );

    for (const [, snapshot] of entries) {
      if (snapshot.status === 'error') {
        return { status: 'error', error: snapshot.error };
      }
    }

    const anyLoading = entries.some(([, snapshot]) => isLoadingStatus(snapshot.status));
    const values = entries.map(([key, snapshot]) => [
      key,
      snapshot.status === 'error' ? undefined : snapshot.value,
    ]);

    if (values.some(([, value]) => value === undefined)) {
      return { status: anyLoading ? 'loading' : 'idle', value: undefined };
    }

    return {
      status: anyLoading ? 'reloading' : 'resolved',
      value: Object.fromEntries(values) as ResourceValues<T>,
    };
  });

  return withSourceReload(resourceFromSnapshots(combinedSnapshot), Object.values(resources));
}
