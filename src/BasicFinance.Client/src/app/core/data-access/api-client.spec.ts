import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Signal, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { settleSdkBridge } from '../testing/testbed-utils';
import { ApiClient, LookbackInsightQuery, PeriodInsightQuery } from './api-client';

const AS_OF = '2026-10-31T00:00:00Z';

/** The optional part of every insight query. */
interface Scope {
  asOf?: string;
  institutionCode?: string;
}

interface InsightEndpoint {
  method: string;
  url: string;
  selector: [name: string, value: string];
  /** Creates the resource with a query of the endpoint's selector plus `scope`. */
  create: (
    api: ApiClient,
    scope: Signal<Scope | undefined>,
  ) => { value: Signal<unknown>; status: Signal<string> };
}

function lookback(scope: Signal<Scope | undefined>): () => LookbackInsightQuery | undefined {
  return () => {
    const value = scope();
    return value && { range: 'SixMonths', ...value };
  };
}

function period(scope: Signal<Scope | undefined>): () => PeriodInsightQuery | undefined {
  return () => {
    const value = scope();
    return value && { timePeriod: 'Monthly', ...value };
  };
}

const INSIGHTS: InsightEndpoint[] = [
  {
    method: 'networth',
    url: '/api/insights/networth',
    selector: ['range', 'SixMonths'],
    create: (api, scope) => api.networth(lookback(scope)),
  },
  {
    method: 'cashflowOverTime',
    url: '/api/insights/cashflow-over-time',
    selector: ['range', 'SixMonths'],
    create: (api, scope) => api.cashflowOverTime(lookback(scope)),
  },
  {
    method: 'spendingOverTime',
    url: '/api/insights/spending-over-time',
    selector: ['timePeriod', 'Monthly'],
    create: (api, scope) => api.spendingOverTime(period(scope)),
  },
  {
    method: 'accountBalancesByAccount',
    url: '/api/insights/account-balances/by-account',
    selector: ['timePeriod', 'Monthly'],
    create: (api, scope) => api.accountBalancesByAccount(period(scope)),
  },
  {
    method: 'accountBalancesByType',
    url: '/api/insights/account-balances/by-type',
    selector: ['timePeriod', 'Monthly'],
    create: (api, scope) => api.accountBalancesByType(period(scope)),
  },
];

/** The endpoints without a query, which load once. */
const LOAD_ONCE: {
  method: 'myAccounts' | 'myInstitutions' | 'referenceData' | 'spreadsheets';
  url: string;
}[] = [
  { method: 'myAccounts', url: '/api/my/accounts' },
  { method: 'myInstitutions', url: '/api/my/institutions' },
  { method: 'referenceData', url: '/api/reference-data' },
  { method: 'spreadsheets', url: '/api/spreadsheets' },
];

describe('ApiClient', () => {
  let api: ApiClient;
  let controller: HttpTestingController;

  const queryOf = (urlWithParams: string) =>
    new URL(urlWithParams, 'http://localhost').searchParams;

  const expectRequest = (url: string) =>
    controller.expectOne(request => request.url.split('?')[0] === url);

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClientTesting()],
    });
    controller = TestBed.inject(HttpTestingController);
    api = TestBed.inject(ApiClient);
  });

  afterEach(() => {
    controller.verify();
  });

  for (const { method, url } of LOAD_ONCE) {
    describe(method, () => {
      it('should load when created, and again on reload', async () => {
        const resource = TestBed.runInInjectionContext(() => api[method]());
        await settleSdkBridge();

        const request = controller.expectOne(url);
        expect(request.request.method).toBe('GET');
        request.flush({ items: [] });
        await settleSdkBridge();
        expect<unknown>(resource.value()).toEqual({ items: [] });

        resource.reload();
        await settleSdkBridge();

        controller.expectOne(url).flush({ items: [] });
        await settleSdkBridge();
      });
    });
  }

  for (const { method, url, selector, create } of INSIGHTS) {
    describe(method, () => {
      it('should send only the selector when nothing narrows the query', async () => {
        const insight = TestBed.runInInjectionContext(() => create(api, signal({})));
        await settleSdkBridge();

        const request = expectRequest(url);

        expect(request.request.method).toBe('GET');
        expect(Object.fromEntries(queryOf(request.request.urlWithParams))).toEqual({
          [selector[0]]: selector[1],
        });

        const body = { page: { windowStart: AS_OF } };
        request.flush(body);
        await settleSdkBridge();

        expect(insight.value()).toEqual(body);
      });

      it('should send asOf unchanged and the institution code', async () => {
        TestBed.runInInjectionContext(() =>
          create(api, signal({ asOf: AS_OF, institutionCode: 'WF' })),
        );
        await settleSdkBridge();

        const request = expectRequest(url);

        expect(Object.fromEntries(queryOf(request.request.urlWithParams))).toEqual({
          [selector[0]]: selector[1],
          asOf: AS_OF,
          institutionCode: 'WF',
        });

        request.flush({});
        await settleSdkBridge();
      });

      it('should stay idle while the params are undefined', async () => {
        const scope = signal<Scope | undefined>(undefined);
        const insight = TestBed.runInInjectionContext(() => create(api, scope));
        await settleSdkBridge();

        controller.expectNone(request => request.url.split('?')[0] === url);
        expect(insight.status()).toBe('idle');

        scope.set({ institutionCode: 'WF' });
        await settleSdkBridge();

        expectRequest(url).flush({});
        await settleSdkBridge();
      });
    });
  }

  it('should accept a signal as its params', async () => {
    const query = signal<LookbackInsightQuery>({ range: 'OneMonth' });
    TestBed.runInInjectionContext(() => api.networth(query));
    await settleSdkBridge();

    expectRequest('/api/insights/networth').flush({});
    await settleSdkBridge();

    query.set({ range: 'All' });
    await settleSdkBridge();

    const request = expectRequest('/api/insights/networth');
    expect(queryOf(request.request.urlWithParams).get('range')).toBe('All');

    request.flush({});
    await settleSdkBridge();
  });

  describe('transactions', () => {
    it('should send the page, order and filters, leaving out empty lists', async () => {
      TestBed.runInInjectionContext(() =>
        api.transactions(() => ({
          page: 2,
          pageSize: 10,
          sortField: 'date',
          sortDirection: 'desc',
          accountIds: ['a', 'b'],
          transactionTypeCodes: [],
          search: 'rent',
        })),
      );
      await settleSdkBridge();

      const request = expectRequest('/api/transactions');
      const query = queryOf(request.request.urlWithParams);

      expect(query.getAll('accountIds')).toEqual(['a', 'b']);
      expect(query.has('transactionTypeCodes')).toBe(false);
      expect(query.get('page')).toBe('2');
      expect(query.get('pageSize')).toBe('10');
      expect(query.get('sortField')).toBe('date');
      expect(query.get('sortDirection')).toBe('desc');
      expect(query.get('search')).toBe('rent');

      request.flush({});
      await settleSdkBridge();
    });
  });

  describe('dated periods', () => {
    const date = new Date(2026, 10, 14);

    it('should send the summary period as the recorded date', async () => {
      TestBed.runInInjectionContext(() =>
        api.transactionSummary(() => ({ date, timePeriod: 'Monthly' })),
      );
      await settleSdkBridge();

      const request = expectRequest('/api/transactions/summary');

      expect(Object.fromEntries(queryOf(request.request.urlWithParams))).toEqual({
        recordedDate: '2026-11-14',
        timePeriod: 'Monthly',
      });

      request.flush({});
      await settleSdkBridge();
    });

    it('should send the spending period as the start date', async () => {
      TestBed.runInInjectionContext(() =>
        api.spendingByPeriod(() => ({ date, timePeriod: 'Quarterly' })),
      );
      await settleSdkBridge();

      const request = expectRequest('/api/spending/activity-by-period');

      expect(Object.fromEntries(queryOf(request.request.urlWithParams))).toEqual({
        startDate: '2026-11-14',
        timePeriod: 'Quarterly',
      });

      request.flush({});
      await settleSdkBridge();
    });
  });

  describe('spreadsheets', () => {
    it('should post a new spreadsheet with the Google auth token', async () => {
      // The request is dispatched before the SDK promise can settle under the testing
      // backend, so it must be flushed before the call can resolve.
      const added = api.addSpreadsheet('sheet-123', 'oauth-token-abc');
      await settleSdkBridge();

      const request = controller.expectOne('/api/spreadsheets');

      expect(request.request.method).toBe('POST');
      expect(request.request.body).toEqual({ googleSpreadsheetId: 'sheet-123' });
      expect(request.request.headers.get('x-google-auth-token')).toBe('oauth-token-abc');

      request.flush(null, { status: 201, statusText: 'Created' });
      await added;
    });

    it('should delete the spreadsheet with the given id', async () => {
      const deleted = api.deleteSpreadsheet('sheet-123');
      await settleSdkBridge();

      const request = controller.expectOne('/api/spreadsheets/sheet-123');

      expect(request.request.method).toBe('DELETE');

      request.flush(null, { status: 204, statusText: 'No Content' });
      await deleted;
    });
  });
});
