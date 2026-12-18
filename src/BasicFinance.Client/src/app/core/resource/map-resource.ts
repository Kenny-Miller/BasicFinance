import { computed, Resource, resourceFromSnapshots, ResourceSnapshot } from '@angular/core';

import { ReloadableResource, withSourceReload } from './reloadable-resource';

/**
 * Creates a read-only resource whose value is `source`'s value passed through `mapFn`. `mapFn` runs
 * whenever the source has a defined value, including while it reloads; statuses and errors are
 * passed through unchanged, and `reload()` reloads `source`.
 * @param source Source resource to map.
 * @param mapFn Mapping function applied to the source's defined value.
 * @returns A resource holding the mapped value, or `undefined` while the source has none.
 */
export function mapResource<TInput, TOutput>(
  source: Resource<TInput | undefined>,
  mapFn: (value: TInput) => TOutput,
): ReloadableResource<TOutput | undefined> {
  const mappedSnapshot = computed((): ResourceSnapshot<TOutput | undefined> => {
    const snapshot = source.snapshot();

    if (snapshot.status === 'error') {
      return snapshot;
    }

    return {
      status: snapshot.status,
      value: snapshot.value !== undefined ? mapFn(snapshot.value) : undefined,
    };
  });

  return withSourceReload(resourceFromSnapshots(mappedSnapshot), [source]);
}
