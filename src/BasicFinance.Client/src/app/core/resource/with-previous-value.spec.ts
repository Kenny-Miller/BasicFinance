import { ApplicationRef, resource, ResourceRef, signal, WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { fakeReloadableResource } from '../testing/fake-resource';
import { withPreviousValue } from './with-previous-value';

describe('withPreviousValue', () => {
  let param: WritableSignal<string>;
  let pending: Map<string, { resolve: (value: string) => void; reject: (error: Error) => void }>;
  let source: ResourceRef<string | undefined>;

  /** Starts any load the current param needs. */
  function startLoad() {
    TestBed.tick();
  }

  /** Settles the load for `key`, then lets the resource pick up the result. */
  async function finishLoad(key: string, outcome: string | Error) {
    const load = pending.get(key);
    if (!load) {
      throw new Error(`No load in flight for ${key}`);
    }
    pending.delete(key);
    if (outcome instanceof Error) {
      load.reject(outcome);
    } else {
      load.resolve(outcome);
    }
    await TestBed.inject(ApplicationRef).whenStable();
  }

  beforeEach(() => {
    param = signal('a');
    pending = new Map();
    source = TestBed.runInInjectionContext(() =>
      resource({
        params: () => param(),
        loader: ({ params }) =>
          new Promise<string>((resolve, reject) => pending.set(params, { resolve, reject })),
      }),
    );
  });

  it('should pass through the first load with no value', async () => {
    const wrapped = withPreviousValue(source);
    startLoad();

    expect(wrapped.status()).toBe('loading');
    expect(wrapped.hasValue()).toBe(false);
    expect(wrapped.value()).toBeUndefined();

    await finishLoad('a', 'A');

    expect(wrapped.status()).toBe('resolved');
    expect(wrapped.value()).toBe('A');
  });

  it('should keep the previous value while a new param loads', async () => {
    const wrapped = withPreviousValue(source);
    startLoad();
    await finishLoad('a', 'A');
    expect(wrapped.value()).toBe('A');

    param.set('b');
    startLoad();

    expect(source.value()).toBeUndefined();
    expect(wrapped.status()).toBe('loading');
    expect(wrapped.isLoading()).toBe(true);
    expect(wrapped.hasValue()).toBe(true);
    expect(wrapped.value()).toBe('A');

    await finishLoad('b', 'B');

    expect(wrapped.status()).toBe('resolved');
    expect(wrapped.isLoading()).toBe(false);
    expect(wrapped.value()).toBe('B');
  });

  it('should keep the same value across back-to-back loads', async () => {
    const wrapped = withPreviousValue(source);
    startLoad();
    await finishLoad('a', 'A');
    expect(wrapped.value()).toBe('A');

    param.set('b');
    startLoad();
    expect(wrapped.value()).toBe('A');

    param.set('c');
    startLoad();

    expect(wrapped.status()).toBe('loading');
    expect(wrapped.value()).toBe('A');

    await finishLoad('c', 'C');

    expect(wrapped.value()).toBe('C');
  });

  it('should keep the previous value while the key is unchanged', async () => {
    const owner = signal('x');
    const wrapped = withPreviousValue(source, owner);
    startLoad();
    await finishLoad('a', 'A');
    expect(wrapped.value()).toBe('A');

    param.set('b');
    startLoad();

    expect(wrapped.status()).toBe('loading');
    expect(wrapped.value()).toBe('A');
  });

  it('should not keep the previous value once the key changes', async () => {
    const owner = signal('x');
    const wrapped = withPreviousValue(source, owner);
    startLoad();
    await finishLoad('a', 'A');
    expect(wrapped.value()).toBe('A');

    owner.set('y');
    param.set('b');
    startLoad();

    expect(wrapped.status()).toBe('loading');
    expect(wrapped.hasValue()).toBe(false);

    await finishLoad('b', 'B');

    expect(wrapped.value()).toBe('B');
  });

  it('should only keep a value that was read from the wrapper', async () => {
    const wrapped = withPreviousValue(source);
    startLoad();
    expect(wrapped.hasValue()).toBe(false);
    await finishLoad('a', 'A');

    // 'A' resolved but nothing read the wrapper before the next load started.
    param.set('b');
    startLoad();

    expect(wrapped.status()).toBe('loading');
    expect(wrapped.hasValue()).toBe(false);
  });

  it('should pass errors through and not keep a value after one', async () => {
    const wrapped = withPreviousValue(source);
    startLoad();
    await finishLoad('a', 'A');
    expect(wrapped.value()).toBe('A');

    param.set('b');
    startLoad();
    await finishLoad('b', new Error('boom'));

    expect(wrapped.status()).toBe('error');
    expect(wrapped.error()?.message).toBe('boom');
    expect(wrapped.hasValue()).toBe(false);

    param.set('c');
    startLoad();

    expect(wrapped.status()).toBe('loading');
    expect(wrapped.hasValue()).toBe(false);
  });

  it('should show a reloaded value as soon as the reload finishes', async () => {
    const wrapped = withPreviousValue(source);
    startLoad();
    await finishLoad('a', 'A');

    source.reload();
    startLoad();

    expect(wrapped.status()).toBe('reloading');
    expect(wrapped.value()).toBe('A');

    await finishLoad('a', 'A2');

    expect(wrapped.status()).toBe('resolved');
    expect(wrapped.value()).toBe('A2');
  });

  it('should reload the source', () => {
    const fake = fakeReloadableResource<string>();

    const wrapped = withPreviousValue(fake.ref);

    expect(wrapped.reload()).toBe(true);
    expect(fake.reloads()).toBe(1);
  });
});
