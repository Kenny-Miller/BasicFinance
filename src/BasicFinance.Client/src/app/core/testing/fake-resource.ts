import { resourceFromSnapshots, ResourceSnapshot, signal, WritableSignal } from '@angular/core';

/** A resource whose state each test sets directly through the returned snapshot signal. */
export function fakeResource<T>(initial: ResourceSnapshot<T | undefined>) {
  const snapshot: WritableSignal<ResourceSnapshot<T | undefined>> = signal(initial);
  return { snapshot, resource: resourceFromSnapshots(snapshot) };
}

/**
 * A stand-in for a `resource()` that starts loading, with helpers to move it between states and a
 * count of `reload()` calls. `load()` clears the value, the way a real resource does when its
 * params change.
 */
export function fakeReloadableResource<T>() {
  const fake = fakeResource<T>({ status: 'loading', value: undefined });
  let reloads = 0;
  const ref = Object.assign(fake.resource, {
    reload: () => {
      reloads++;
      return true;
    },
  });
  return {
    ref,
    resolve: (value: T) => fake.snapshot.set({ status: 'resolved', value }),
    load: () => fake.snapshot.set({ status: 'loading', value: undefined }),
    /** Loads again while keeping `value`, as a resource does on `reload()` or under `withPreviousValue`. */
    reloading: (value: T) => fake.snapshot.set({ status: 'reloading', value }),
    idle: () => fake.snapshot.set({ status: 'idle', value: undefined }),
    fail: (error: Error) => fake.snapshot.set({ status: 'error', error }),
    reloads: () => reloads,
  };
}
