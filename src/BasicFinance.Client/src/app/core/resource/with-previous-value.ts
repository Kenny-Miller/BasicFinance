import { linkedSignal, Resource, resourceFromSnapshots, ResourceSnapshot } from '@angular/core';

import { ReloadableResource, withSourceReload } from './reloadable-resource';

/** A source snapshot and the key it was loaded for. */
interface KeyedSnapshot<T> {
  snapshot: ResourceSnapshot<T>;
  key: unknown;
}

/**
 * Wraps `source` so that, once it has a value, loading a new value (for example after its params
 * change) keeps exposing the last value instead of `undefined`. While that happens the wrapper
 * reports `status() === 'loading'` and `isLoading() === true`, and `hasValue()` stays `true`.
 * Every other state, including errors, is passed through unchanged.
 *
 * The value kept is the last one read from the wrapper; a value `source` resolved to that nothing
 * read before the next load is not kept. The wrapper is read-only, and `reload()` reloads `source`.
 * @param source The resource to wrap.
 * @param key Names what the value belongs to, such as an entity id. A value is only kept while the
 * key is unchanged (`Object.is`), so a load for another entity never shows the previous entity's
 * value. Omit to keep the value across every load.
 * @returns A resource that keeps its last value while `source` loads a new one.
 */
export function withPreviousValue<T>(
  source: Resource<T>,
  key?: () => unknown,
): ReloadableResource<T> {
  const snapshot = linkedSignal<KeyedSnapshot<T>, ResourceSnapshot<T>>({
    source: () => ({ snapshot: source.snapshot(), key: key?.() }),
    computation: (current, previous) => {
      const last = previous?.value;
      // Matches Resource.hasValue(): no error and a defined value. `last` is what this wrapper
      // emitted, so a value kept through one load carries on through the next. linkedSignal is
      // lazy, so `last` is the last snapshot someone read, not necessarily the source's last one.
      if (
        current.snapshot.status === 'loading' &&
        previous !== undefined &&
        Object.is(previous.source.key, current.key) &&
        last !== undefined &&
        last.status !== 'error' &&
        last.value !== undefined
      ) {
        return { status: 'loading', value: last.value };
      }
      return current.snapshot;
    },
  });

  return withSourceReload(resourceFromSnapshots(snapshot), [source]);
}
