import { signal, WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import {
  ApiClient,
  ListTransactionsQuery,
  LookbackInsightQuery,
  LookbackRange,
  MyInstitution,
  PeriodInsightQuery,
} from '../../core/data-access/api-client';
import { ApiParams } from '../../core/data-access/api-resource';
import { GlobalStore } from '../../core/store/global-store';
import { fakeReloadableResource } from '../../core/testing/fake-resource';
import { NO_CHAIN } from '../../core/testing/no-chain';
import { InstitutionStore, TRANSACTION_COUNT } from './institution-store';

const WELLS_FARGO: MyInstitution = {
  institutionId: 1,
  institutionCode: 'WF',
  name: 'Wells Fargo',
  logoUrl: null,
  activeAccounts: 2,
  totalBalance: 100,
};
const BANK_B: MyInstitution = { ...WELLS_FARGO, institutionId: 2, institutionCode: 'B' };

describe('InstitutionStore', () => {
  let store: InstitutionStore;
  let institutions: WritableSignal<MyInstitution[]>;

  let networth = fakeReloadableResource<object>();
  let balances = fakeReloadableResource<object>();
  let transactions = fakeReloadableResource<object>();
  let networthParams: ApiParams<LookbackInsightQuery>;
  let balancesParams: ApiParams<PeriodInsightQuery>;
  let transactionParams: ApiParams<ListTransactionsQuery>;

  // What the page passes in.
  let institution: WritableSignal<MyInstitution | undefined>;
  let range: WritableSignal<LookbackRange>;
  let accountTypeCode: WritableSignal<string | null>;

  // The tiles, built the way the page builds them.
  let networthTile: ReturnType<InstitutionStore['networth']>;
  let accountsTile: ReturnType<InstitutionStore['accounts']>;
  let activityTile: ReturnType<InstitutionStore['activity']>;

  function resolveAll() {
    networth.resolve({ networthTimeline: [] });
    balances.resolve({ accounts: [{ accountId: 'a', accountTypeCode: 'CHK' }] });
    transactions.resolve({ items: [{ id: 't' }] });
  }

  beforeEach(() => {
    institutions = signal([WELLS_FARGO, BANK_B]);
    networth = fakeReloadableResource();
    balances = fakeReloadableResource();
    transactions = fakeReloadableResource();

    TestBed.configureTestingModule({
      providers: [
        InstitutionStore,
        {
          provide: ApiClient,
          useValue: {
            networth: (params: typeof networthParams) => {
              networthParams = params;
              return networth.ref;
            },
            accountBalancesByAccount: (params: typeof balancesParams) => {
              balancesParams = params;
              return balances.ref;
            },
            transactions: (params: typeof transactionParams) => {
              transactionParams = params;
              return transactions.ref;
            },
          },
        },
        { provide: GlobalStore, useValue: { institutions } },
      ],
    });
    store = TestBed.inject(InstitutionStore);

    institution = signal<MyInstitution | undefined>(WELLS_FARGO);
    range = signal<LookbackRange>('SixMonths');
    accountTypeCode = signal<string | null>(null);
    networthTile = store.networth(institution, range);
    accountsTile = store.accounts(institution);
    activityTile = store.activity(institution, accountTypeCode, accountsTile);
  });

  describe('institution', () => {
    it('should find the institution among the global institutions', () => {
      expect(store.institution(signal(2))()).toBe(BANK_B);
    });

    it('should be undefined for an id that is not one of the user institutions', () => {
      expect(store.institution(signal(99))()).toBeUndefined();
    });

    it('should follow changes to the id and to the global institutions', () => {
      const id = signal(1);
      const found = store.institution(id);
      expect(found()).toBe(WELLS_FARGO);

      id.set(2);
      expect(found()).toBe(BANK_B);

      institutions.set([WELLS_FARGO]);
      expect(found()).toBeUndefined();
    });
  });

  describe('requests', () => {
    it('should ask for the balance series of the institution over the range', () => {
      expect(networthParams(NO_CHAIN)).toEqual({ range: 'SixMonths', institutionCode: 'WF' });

      range.set('OneYear');
      institution.set(BANK_B);

      expect(networthParams(NO_CHAIN)).toEqual({ range: 'OneYear', institutionCode: 'B' });
    });

    it("should ask for the institution's account balances for the current month", () => {
      expect(balancesParams(NO_CHAIN)).toEqual({ timePeriod: 'Monthly', institutionCode: 'WF' });
    });

    it("should ask for the institution's newest transactions", () => {
      expect(transactionParams(NO_CHAIN)).toEqual({
        page: 1,
        pageSize: TRANSACTION_COUNT,
        sortField: 'date',
        sortDirection: 'desc',
        institutionCodes: ['WF'],
        accountTypeCodes: undefined,
      });
    });

    it('should narrow the transactions to the selected account type', () => {
      accountTypeCode.set('CHK');

      expect(transactionParams(NO_CHAIN)).toEqual({
        page: 1,
        pageSize: TRANSACTION_COUNT,
        sortField: 'date',
        sortDirection: 'desc',
        institutionCodes: ['WF'],
        accountTypeCodes: ['CHK'],
      });
    });

    it('should send no request while there is no institution', () => {
      institution.set(undefined);

      expect(networthParams(NO_CHAIN)).toBeUndefined();
      expect(balancesParams(NO_CHAIN)).toBeUndefined();
      expect(transactionParams(NO_CHAIN)).toBeUndefined();
    });
  });

  describe('tiles', () => {
    it('should load each tile on its own', () => {
      balances.resolve({ accounts: [] });

      expect(accountsTile.value()).toEqual([]);
      expect(networthTile.hasValue()).toBe(false);
      expect(activityTile.hasValue()).toBe(false);
    });

    it('should give the activity tile the accounts and the transactions', () => {
      resolveAll();

      expect<unknown>(activityTile.value()).toEqual({
        accounts: [{ accountId: 'a', accountTypeCode: 'CHK' }],
        transactions: [{ id: 't' }],
      });
    });

    it('should fail only the tile whose request failed', () => {
      resolveAll();
      networth.fail(new Error('boom'));

      expect(networthTile.error()?.message).toBe('boom');
      expect(accountsTile.hasValue()).toBe(true);
      expect(activityTile.hasValue()).toBe(true);
    });

    it('should fail the activity tile when the accounts fail', () => {
      resolveAll();
      balances.fail(new Error('boom'));

      expect(activityTile.error()?.message).toBe('boom');
    });

    it('should keep the series while a new range loads', () => {
      resolveAll();
      // withPreviousValue keeps only a value that was read; the page template reads it every render.
      expect(networthTile.hasValue()).toBe(true);

      networth.load();

      expect<unknown>(networthTile.value()).toEqual({ networthTimeline: [] });
      expect(networthTile.isLoading()).toBe(true);
    });

    it('should keep the activity list while another account type loads', () => {
      resolveAll();
      const before = activityTile.value();

      transactions.load();

      expect(activityTile.value()).toEqual(before);
      expect(activityTile.isLoading()).toBe(true);
    });

    it("should not show the previous institution's series or transactions after switching", () => {
      resolveAll();
      expect(networthTile.hasValue()).toBe(true);
      expect(activityTile.hasValue()).toBe(true);

      // Real resources drop to loading when their params change.
      institution.set(BANK_B);
      networth.load();
      balances.load();
      transactions.load();

      expect(networthTile.hasValue()).toBe(false);
      expect(activityTile.hasValue()).toBe(false);
    });
  });

  describe('reloads', () => {
    it('should reload only the series', () => {
      networthTile.reload();

      expect([networth.reloads(), balances.reloads(), transactions.reloads()]).toEqual([1, 0, 0]);
    });

    it('should reload only the account balances', () => {
      accountsTile.reload();

      expect([networth.reloads(), balances.reloads(), transactions.reloads()]).toEqual([0, 1, 0]);
    });

    it('should reload the account balances and the transactions for the activity', () => {
      activityTile.reload();

      expect([networth.reloads(), balances.reloads(), transactions.reloads()]).toEqual([0, 1, 1]);
    });
  });
});
