import { fakeReloadableResource, fakeResource } from '../testing/fake-resource';
import { withSourceReload } from './reloadable-resource';

describe('withSourceReload', () => {
  it('should reload every source that can reload', () => {
    const first = fakeReloadableResource<number>();
    const second = fakeReloadableResource<number>();

    const derived = withSourceReload(
      fakeResource<number>({ status: 'idle', value: undefined }).resource,
      [first.ref, second.ref],
    );

    expect(derived.reload()).toBe(true);
    expect(first.reloads()).toBe(1);
    expect(second.reloads()).toBe(1);
  });

  it('should skip sources without a reload and report that nothing reloaded', () => {
    const source = fakeResource<number>({ status: 'resolved', value: 1 });

    const derived = withSourceReload(
      fakeResource<number>({ status: 'idle', value: undefined }).resource,
      [source.resource],
    );

    expect(derived.reload()).toBe(false);
  });
});
