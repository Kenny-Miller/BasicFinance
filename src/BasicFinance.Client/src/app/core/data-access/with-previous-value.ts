import { linkedSignal, Resource, resourceFromSnapshots, ResourceSnapshot } from '@angular/core';

/**
 * Wraps `source` so that, once it has a value, loading a new value (for example after its params
 * change) keeps exposing the last value instead of `undefined`. While that happens the wrapper
 * reports `status() === 'loading'` and `isLoading() === true`, and `hasValue()` stays `true`.
 * Every other state, including errors, is passed through unchanged.
 *
 * The value kept is the last one read from the wrapper; a value `source` resolved to that nothing
 * read before the next load is not kept. The wrapper is read-only: call `reload()` on `source`.
 */
export function withPreviousValue<T>(source: Resource<T>): Resource<T> {
  const snapshot = linkedSignal<ResourceSnapshot<T>, ResourceSnapshot<T>>({
    source: source.snapshot,
    computation: (current, previous) => {
      const last = previous?.value;
      // Matches Resource.hasValue(): no error and a defined value. `last` is what this wrapper
      // emitted, so a value kept through one load carries on through the next. linkedSignal is
      // lazy, so `last` is the last snapshot someone read, not necessarily the source's last one.
      if (
        current.status === 'loading' &&
        last !== undefined &&
        last.status !== 'error' &&
        last.value !== undefined
      ) {
        return { status: 'loading', value: last.value };
      }
      return current;
    },
  });

  return resourceFromSnapshots(snapshot);
}
