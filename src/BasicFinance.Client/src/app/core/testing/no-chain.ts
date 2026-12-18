import { ResourceParamsContext } from '@angular/core';

/**
 * The params context to call an `ApiParams` function with in a spec, for a request that chains off
 * no other resource: calling `chain()` fails the test.
 */
export const NO_CHAIN: ResourceParamsContext = {
  chain: () => {
    throw new Error('The request should not chain off another resource.');
  },
};
