import { Resource, WritableResource } from '@angular/core';

/** A read-only resource that can still be told to fetch again. */
export type ReloadableResource<T> = Resource<T> & Pick<WritableResource<T>, 'reload'>;

/** Whether `resource` has a `reload()`: `resource()` results do, `resourceFromSnapshots()` results do not. */
function canReload<T>(resource: Resource<T>): resource is ReloadableResource<T> {
  return 'reload' in resource && typeof resource.reload === 'function';
}

/**
 * Gives a derived resource a `reload()` that reloads each of its sources that can reload, so callers
 * reload the derived resource instead of reaching for its sources.
 * @param derived The resource built from `sources`.
 * @param sources The resources `derived` reads.
 * @returns `derived`, whose `reload()` returns `true` if any source started a reload.
 */
export function withSourceReload<T>(
  derived: Resource<T>,
  sources: readonly Resource<unknown>[],
): ReloadableResource<T> {
  return Object.assign(derived, {
    reload: () =>
      sources
        .filter(canReload)
        .map(source => source.reload())
        .some(Boolean),
  });
}
