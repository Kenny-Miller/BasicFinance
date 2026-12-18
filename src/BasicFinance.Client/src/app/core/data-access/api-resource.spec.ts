import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { getApiInsightsNetworth, getApiReferenceData } from '../api/generated/sdk.gen';
import type { LookbackRange } from '../api/generated/types.gen';
import { settleSdkBridge } from '../testing/testbed-utils';
import { apiResource } from './api-resource';

describe('apiResource', () => {
  let controller: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClientTesting()],
    });
    controller = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    controller.verify();
  });

  it('should load an endpoint without a query once, holding the response body', async () => {
    const referenceData = TestBed.runInInjectionContext(() =>
      apiResource(options => getApiReferenceData(options)),
    );
    await settleSdkBridge();

    const body = {
      accountTypes: [],
      transactionTypes: [],
      transactionCategories: [],
      transactionCategoryKinds: [],
    };
    controller.expectOne('/api/reference-data').flush(body);
    await settleSdkBridge();

    expect(referenceData.value()).toEqual(body);
  });

  it('should stay idle while the params are undefined, then send the query', async () => {
    const range = signal<LookbackRange | undefined>(undefined);
    const networth = TestBed.runInInjectionContext(() =>
      apiResource(
        (options, query) => getApiInsightsNetworth({ ...options, query }),
        () => {
          const value = range();
          return value && { range: value };
        },
      ),
    );
    await settleSdkBridge();

    const isNetworth = (url: string) => url.split('?')[0] === '/api/insights/networth';
    controller.expectNone(request => isNetworth(request.url));
    expect(networth.status()).toBe('idle');

    range.set('OneYear');
    await settleSdkBridge();

    const request = controller.expectOne(request => isNetworth(request.url));
    const query = new URL(request.request.urlWithParams, 'http://localhost').searchParams;
    expect(query.get('range')).toBe('OneYear');

    request.flush({});
    await settleSdkBridge();
  });

  it('should fail when the response is an error', async () => {
    const referenceData = TestBed.runInInjectionContext(() =>
      apiResource(options => getApiReferenceData(options)),
    );
    await settleSdkBridge();

    controller
      .expectOne('/api/reference-data')
      .flush('boom', { status: 500, statusText: 'Server Error' });
    await settleSdkBridge();

    expect(referenceData.status()).toBe('error');
  });
});
