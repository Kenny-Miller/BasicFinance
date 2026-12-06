import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Signal, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { settleSdkBridge } from '../testing/testbed-utils';
import { InsightClient, InsightFilters, LookbackRange } from './insight-client';

const AS_OF = '2026-10-31T00:00:00Z';

interface InsightEndpoint {
  method: string;
  url: string;
  selector: [name: string, value: string];
  create: (client: InsightClient, filters?: Signal<InsightFilters>) => { value: Signal<unknown> };
}

const ENDPOINTS: InsightEndpoint[] = [
  {
    method: 'networthResource',
    url: '/api/insights/networth',
    selector: ['range', 'SixMonths'],
    create: (client, filters) => client.networthResource(signal('SixMonths'), filters),
  },
  {
    method: 'cashflowOverTimeResource',
    url: '/api/insights/cashflow-over-time',
    selector: ['range', 'SixMonths'],
    create: (client, filters) => client.cashflowOverTimeResource(signal('SixMonths'), filters),
  },
  {
    method: 'spendingOverTimeResource',
    url: '/api/insights/spending-over-time',
    selector: ['timePeriod', 'Monthly'],
    create: (client, filters) => client.spendingOverTimeResource(signal('Monthly'), filters),
  },
  {
    method: 'accountBalancesByAccountResource',
    url: '/api/insights/account-balances/by-account',
    selector: ['timePeriod', 'Monthly'],
    create: (client, filters) =>
      client.accountBalancesByAccountResource(signal('Monthly'), filters),
  },
  {
    method: 'accountBalancesByTypeResource',
    url: '/api/insights/account-balances/by-type',
    selector: ['timePeriod', 'Monthly'],
    create: (client, filters) => client.accountBalancesByTypeResource(signal('Monthly'), filters),
  },
];

describe('InsightClient', () => {
  let client: InsightClient;
  let controller: HttpTestingController;

  const queryOf = (urlWithParams: string) =>
    Object.fromEntries(new URL(urlWithParams, 'http://localhost').searchParams);

  const expectInsightRequest = (url: string) =>
    controller.expectOne(request => request.url.split('?')[0] === url);

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClientTesting()],
    });
    controller = TestBed.inject(HttpTestingController);
    client = TestBed.inject(InsightClient);
  });

  afterEach(() => {
    controller.verify();
  });

  for (const { method, url, selector, create } of ENDPOINTS) {
    describe(method, () => {
      it('should send only the selector when no filters are given', async () => {
        const insight = TestBed.runInInjectionContext(() => create(client));
        await settleSdkBridge();

        const request = expectInsightRequest(url);

        expect(request.request.method).toBe('GET');
        expect(queryOf(request.request.urlWithParams)).toEqual({ [selector[0]]: selector[1] });

        const body = { page: { windowStart: AS_OF } };
        request.flush(body);
        await settleSdkBridge();

        expect(insight.value()).toEqual(body);
      });

      it('should send the filters with asOf unchanged', async () => {
        const filters = signal<InsightFilters>({ asOf: AS_OF, institutionId: 7 });
        TestBed.runInInjectionContext(() => create(client, filters));
        await settleSdkBridge();

        const request = expectInsightRequest(url);

        expect(queryOf(request.request.urlWithParams)).toEqual({
          [selector[0]]: selector[1],
          asOf: AS_OF,
          institutionId: '7',
        });

        request.flush({});
        await settleSdkBridge();
      });

      it('should omit filters that are null', async () => {
        const filters = signal<InsightFilters>({ asOf: null, institutionId: null });
        TestBed.runInInjectionContext(() => create(client, filters));
        await settleSdkBridge();

        const request = expectInsightRequest(url);

        expect(queryOf(request.request.urlWithParams)).toEqual({ [selector[0]]: selector[1] });

        request.flush({});
        await settleSdkBridge();
      });

      it('should issue a new request when the filters change', async () => {
        const filters = signal<InsightFilters>({});
        TestBed.runInInjectionContext(() => create(client, filters));
        await settleSdkBridge();

        expectInsightRequest(url).flush({});
        await settleSdkBridge();

        filters.set({ asOf: AS_OF });
        await settleSdkBridge();

        const request = expectInsightRequest(url);

        expect(queryOf(request.request.urlWithParams)['asOf']).toBe(AS_OF);

        request.flush({});
        await settleSdkBridge();
      });
    });
  }

  it('should issue a new request when the range changes', async () => {
    const range = signal<LookbackRange>('OneMonth');
    TestBed.runInInjectionContext(() => client.networthResource(range));
    await settleSdkBridge();

    expectInsightRequest('/api/insights/networth').flush({});
    await settleSdkBridge();

    range.set('All');
    await settleSdkBridge();

    const request = expectInsightRequest('/api/insights/networth');

    expect(queryOf(request.request.urlWithParams)['range']).toBe('All');

    request.flush({});
    await settleSdkBridge();
  });
});
