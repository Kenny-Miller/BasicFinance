import { fakeReloadableResource, fakeResource } from '../testing/fake-resource';
import { combineResources } from './combine-resources';

describe('combineResources', () => {
  it('should combine resolved values keyed by name', () => {
    const a = fakeResource<number>({ status: 'resolved', value: 1 });
    const b = fakeResource<string>({ status: 'resolved', value: 'b' });

    const combined = combineResources({ a: a.resource, b: b.resource });

    expect(combined.status()).toBe('resolved');
    expect(combined.value()).toEqual({ a: 1, b: 'b' });
  });

  it('should be loading with no value while any source loads its first value', () => {
    const a = fakeResource<number>({ status: 'resolved', value: 1 });
    const b = fakeResource<string>({ status: 'loading', value: undefined });

    const combined = combineResources({ a: a.resource, b: b.resource });

    expect(combined.status()).toBe('loading');
    expect(combined.hasValue()).toBe(false);
    expect(combined.value()).toBeUndefined();

    b.snapshot.set({ status: 'resolved', value: 'b' });

    expect(combined.status()).toBe('resolved');
    expect(combined.value()).toEqual({ a: 1, b: 'b' });
  });

  it('should be idle when a source has no value and none is loading', () => {
    const a = fakeResource<number>({ status: 'resolved', value: 1 });
    const b = fakeResource<string>({ status: 'idle', value: undefined });

    const combined = combineResources({ a: a.resource, b: b.resource });

    expect(combined.status()).toBe('idle');
    expect(combined.value()).toBeUndefined();
  });

  it("should report the first source's error even while others load", () => {
    const error = new Error('boom');
    const a = fakeResource<number>({ status: 'loading', value: undefined });
    const b = fakeResource<string>({ status: 'error', error });

    const combined = combineResources({ a: a.resource, b: b.resource });

    expect(combined.status()).toBe('error');
    expect(combined.error()).toBe(error);
    expect(combined.hasValue()).toBe(false);
  });

  it('should keep the combined value while a source reloads', () => {
    const a = fakeResource<number>({ status: 'resolved', value: 1 });
    const b = fakeResource<string>({ status: 'reloading', value: 'b' });

    const combined = combineResources({ a: a.resource, b: b.resource });

    expect(combined.status()).toBe('reloading');
    expect(combined.isLoading()).toBe(true);
    expect(combined.value()).toEqual({ a: 1, b: 'b' });
  });

  it('should keep the combined value while a source loads with a kept value', () => {
    // withPreviousValue reports 'loading' with the last value while new params load.
    const a = fakeResource<number>({ status: 'resolved', value: 1 });
    const b = fakeResource<string>({ status: 'loading', value: 'b' });

    const combined = combineResources({ a: a.resource, b: b.resource });

    expect(combined.isLoading()).toBe(true);
    expect(combined.hasValue()).toBe(true);
    expect(combined.value()).toEqual({ a: 1, b: 'b' });
  });

  it('should treat a local value as resolved', () => {
    const a = fakeResource<number>({ status: 'local', value: 1 });
    const b = fakeResource<string>({ status: 'resolved', value: 'b' });

    const combined = combineResources({ a: a.resource, b: b.resource });

    expect(combined.status()).toBe('resolved');
    expect(combined.value()).toEqual({ a: 1, b: 'b' });
  });

  it('should reload every source', () => {
    const a = fakeReloadableResource<number>();
    const b = fakeReloadableResource<string>();

    const combined = combineResources({ a: a.ref, b: b.ref });

    expect(combined.reload()).toBe(true);
    expect(a.reloads()).toBe(1);
    expect(b.reloads()).toBe(1);
  });
});
