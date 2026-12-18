import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { MyInstitution, ReferenceData } from '../data-access/api-client';
import { settleSdkBridge } from '../testing/testbed-utils';
import { GlobalStore } from './global-store';

const INSTITUTIONS: MyInstitution[] = [
  {
    institutionId: 1,
    institutionCode: 'BANK',
    name: 'Bank',
    logoUrl: null,
    activeAccounts: 2,
    totalBalance: 100,
  },
];

const REFERENCE_DATA: ReferenceData = {
  accountTypes: [{ code: 'CHK', name: 'Checking', isLiability: false }],
  transactionTypes: [{ code: 'CR', name: 'Credit' }],
  transactionCategories: [
    { code: 'UNC', name: 'Uncategorized', transactionCategoryKindCode: 'SPEND' },
  ],
  transactionCategoryKinds: [{ code: 'SPEND', name: 'Spending' }],
};

describe('GlobalStore', () => {
  let store: GlobalStore;
  let controller: HttpTestingController;

  /** Flushes both initial requests, failing the ones named. */
  async function load(fail: { institutions?: boolean; referenceData?: boolean } = {}) {
    await settleSdkBridge();
    const institutions = controller.expectOne('/api/my/institutions');
    const referenceData = controller.expectOne('/api/reference-data');
    if (fail.institutions) {
      institutions.flush('boom', { status: 500, statusText: 'Server Error' });
    } else {
      institutions.flush(INSTITUTIONS);
    }
    if (fail.referenceData) {
      referenceData.flush('boom', { status: 500, statusText: 'Server Error' });
    } else {
      referenceData.flush(REFERENCE_DATA);
    }
    await settleSdkBridge();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClientTesting()],
    });
    controller = TestBed.inject(HttpTestingController);
    store = TestBed.inject(GlobalStore);
  });

  afterEach(() => {
    controller.verify();
  });

  it('should be loading until both requests complete', async () => {
    await settleSdkBridge();

    expect(store.status()).toBe('loading');
    expect(() => store.institutions()).toThrowError(/before the app-wide data loaded/);

    controller.expectOne('/api/my/institutions').flush(INSTITUTIONS);
    await settleSdkBridge();
    expect(store.status()).toBe('loading');

    controller.expectOne('/api/reference-data').flush(REFERENCE_DATA);
    await settleSdkBridge();
    expect(store.status()).toBe('ready');
  });

  it('should expose the institutions and the lookups once ready', async () => {
    await load();

    expect(store.institutions()).toEqual(INSTITUTIONS);
    expect(store.accountTypesByCode().get('CHK')?.name).toBe('Checking');
    expect(store.transactionTypes()).toEqual(REFERENCE_DATA.transactionTypes);
    expect(store.transactionCategories()).toEqual(REFERENCE_DATA.transactionCategories);
    expect(store.transactionCategoriesByCode().get('UNC')?.name).toBe('Uncategorized');
  });

  it('should report an error when either request fails before it loaded', async () => {
    await load({ referenceData: true });

    expect(store.status()).toBe('error');
  });

  it('should retry only what failed', async () => {
    await load({ institutions: true });

    store.retry();
    await settleSdkBridge();

    controller.expectNone('/api/reference-data');
    controller.expectOne('/api/my/institutions').flush(INSTITUTIONS);
    await settleSdkBridge();

    expect(store.status()).toBe('ready');
  });
});
