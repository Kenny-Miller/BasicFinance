import { fakeReloadableResource, fakeResource } from '../testing/fake-resource';
import { mapResource } from './map-resource';

describe('mapResource', () => {
  it('should map a resolved value', () => {
    const source = fakeResource<number>({ status: 'resolved', value: 2 });

    const mapped = mapResource(source.resource, x => x * 10);

    expect(mapped.status()).toBe('resolved');
    expect(mapped.value()).toBe(20);
  });

  it('should have no value while the source has none', () => {
    const source = fakeResource<number>({ status: 'loading', value: undefined });

    const mapped = mapResource(source.resource, x => x * 10);

    expect(mapped.status()).toBe('loading');
    expect(mapped.hasValue()).toBe(false);
  });

  it('should keep the mapped value while the source reloads', () => {
    const source = fakeResource<number>({ status: 'reloading', value: 2 });

    const mapped = mapResource(source.resource, x => x * 10);

    expect(mapped.status()).toBe('reloading');
    expect(mapped.value()).toBe(20);
  });

  it('should pass errors through', () => {
    const error = new Error('boom');
    const source = fakeResource<number>({ status: 'error', error });

    const mapped = mapResource(source.resource, x => x * 10);

    expect(mapped.status()).toBe('error');
    expect(mapped.error()).toBe(error);
  });

  it('should reload the source', () => {
    const source = fakeReloadableResource<number>();

    const mapped = mapResource(source.ref, x => x * 10);

    expect(mapped.reload()).toBe(true);
    expect(source.reloads()).toBe(1);
  });
});
