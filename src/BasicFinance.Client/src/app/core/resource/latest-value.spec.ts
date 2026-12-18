import { fakeResource } from '../testing/fake-resource';
import { latestValue } from './latest-value';

describe('latestValue', () => {
  it('should be undefined until the source has a value', () => {
    const { resource } = fakeResource<number>({ status: 'loading', value: undefined });
    const value = latestValue(resource);

    expect(value()).toBeUndefined();
  });

  it('should follow the source value', () => {
    const { snapshot, resource } = fakeResource<number>({ status: 'resolved', value: 1 });
    const value = latestValue(resource);
    expect(value()).toBe(1);

    snapshot.set({ status: 'resolved', value: 2 });

    expect(value()).toBe(2);
  });

  it('should keep the last value while the source loads', () => {
    const { snapshot, resource } = fakeResource<number>({ status: 'resolved', value: 1 });
    const value = latestValue(resource);
    expect(value()).toBe(1);

    snapshot.set({ status: 'loading', value: undefined });

    expect(value()).toBe(1);
  });

  it('should keep the last value when the source fails', () => {
    const { snapshot, resource } = fakeResource<number>({ status: 'resolved', value: 1 });
    const value = latestValue(resource);
    expect(value()).toBe(1);

    snapshot.set({ status: 'error', error: new Error('boom') });

    expect(value()).toBe(1);
  });

  it('should stay undefined when the source fails before it has a value', () => {
    const { resource } = fakeResource<number>({ status: 'error', error: new Error('boom') });
    const value = latestValue(resource);

    expect(value()).toBeUndefined();
  });
});
