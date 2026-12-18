import { linkedSignal, Resource, Signal } from '@angular/core';

/**
 * Returns a signal holding the last defined value `source` had. Unlike `source.value()` it never
 * throws and never goes back to `undefined`: a failed or in-flight load keeps the value from
 * before, so a background refresh that fails does not take the value away from its readers.
 * @param source The resource to follow.
 * @returns The last value `source` had, or `undefined` until it first has one.
 */
export function latestValue<T>(source: Resource<T | undefined>): Signal<T | undefined> {
  return linkedSignal<T | undefined, T | undefined>({
    source: () => (source.hasValue() ? source.value() : undefined),
    computation: (current, previous) => current ?? previous?.value,
  });
}
