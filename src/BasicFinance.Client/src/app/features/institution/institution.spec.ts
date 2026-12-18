import { Signal, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { HlmSidebarService } from '@spartan-ng/helm/sidebar';

import {
  AccountBalance,
  LookbackRange,
  MyInstitution,
  Networth,
  Transaction,
} from '../../core/data-access/api-client';
import { fakeReloadableResource } from '../../core/testing/fake-resource';
import { Institution } from './institution';
import { InstitutionStore } from './institution-store';

const WELLS_FARGO: MyInstitution = {
  institutionId: 1,
  institutionCode: 'WF',
  name: 'Wells Fargo',
  logoUrl: null,
  activeAccounts: 1,
  totalBalance: 1000,
};

const NETWORTH: Networth = {
  networthTimeline: [
    { date: '2026-10-01', networth: 900 },
    { date: '2026-10-31', networth: 1000 },
  ],
  totalNetworth: 1000,
  networthChange: 100,
  networthChangePercentage: 11.11,
  page: {
    windowStart: '2026-05-01',
    windowEnd: '2026-10-31',
    previousAsOf: null,
    nextAsOf: null,
  },
};

const CHECKING: AccountBalance = {
  accountId: 'acc-1',
  accountName: 'Everyday Checking',
  accountTypeCode: 'CHK',
  accountTypeName: 'Checking',
  institutionName: 'Wells Fargo',
  isLiability: false,
  balance: 1000,
  percentChange: 3.1,
};
const SAVINGS: AccountBalance = {
  ...CHECKING,
  accountId: 'acc-2',
  accountName: 'Way2Save',
  accountTypeCode: 'SAV',
  accountTypeName: 'Savings',
};
const ACCOUNTS = [CHECKING, SAVINGS];

interface Activity {
  accounts: AccountBalance[];
  transactions: Transaction[];
}

/** What the page passed to each store method. */
interface StoreArgs {
  institutionId?: Signal<number>;
  networthInstitution?: Signal<MyInstitution | undefined>;
  range?: Signal<LookbackRange>;
  accountTypeCode?: Signal<string | null>;
  activityAccounts?: unknown;
}

describe('Institution', () => {
  let fixture: ComponentFixture<Institution>;
  let institution: ReturnType<typeof signal<MyInstitution | undefined>>;
  let networth = fakeReloadableResource<Networth>();
  let accounts = fakeReloadableResource<AccountBalance[]>();
  let activity = fakeReloadableResource<Activity>();
  let args: StoreArgs;

  const element = (): HTMLElement => fixture.nativeElement as HTMLElement;

  const button = (label: string): HTMLButtonElement =>
    [...element().querySelectorAll('button')].find(x => x.textContent?.trim() === label)!;

  beforeEach(async () => {
    institution = signal<MyInstitution | undefined>(WELLS_FARGO);
    networth = fakeReloadableResource();
    accounts = fakeReloadableResource();
    activity = fakeReloadableResource();
    args = {};

    const store: Partial<InstitutionStore> = {
      institution: institutionId => {
        args.institutionId = institutionId;
        return institution;
      },
      networth: (networthInstitution, range) => {
        args.networthInstitution = networthInstitution;
        args.range = range;
        return networth.ref;
      },
      accounts: () => accounts.ref,
      activity: (_institution, accountTypeCode, activityAccounts) => {
        args.accountTypeCode = accountTypeCode;
        args.activityAccounts = activityAccounts;
        return activity.ref;
      },
    };

    await TestBed.configureTestingModule({
      imports: [Institution],
      providers: [
        provideRouter([]),
        { provide: HlmSidebarService, useValue: { isMobile: signal(false) } },
      ],
    })
      .overrideComponent(Institution, {
        set: { providers: [{ provide: InstitutionStore, useValue: store }] },
      })
      .compileComponents();

    fixture = TestBed.createComponent(Institution);
    // The router binds route params as strings.
    fixture.componentRef.setInput('institutionId', '1');
    await fixture.whenStable();
  });

  it('should look the institution up by the route id as a number', () => {
    expect(args.institutionId?.()).toBe(1);
  });

  it('should build the tiles from the institution, starting at a six-month range', () => {
    expect(args.networthInstitution).toBe(institution);
    expect(args.range?.()).toBe('SixMonths');
    expect(args.activityAccounts).toBe(accounts.ref);
  });

  it('should title the page with the institution name and avatar', () => {
    const header = element().querySelector('app-page-header') as HTMLElement;

    expect(header.querySelector('h1')?.textContent).toContain('Wells Fargo');
    expect(header.querySelector('app-institution-avatar')?.textContent).toContain('WF');
  });

  it('should show a skeleton for each tile while loading', () => {
    expect(element().querySelector('app-net-worth-tile-skeleton')).not.toBeNull();
    expect(element().querySelector('app-institution-accounts-tile-skeleton')).not.toBeNull();
    expect(element().querySelector('app-institution-activity-tile-skeleton')).not.toBeNull();
  });

  it('should show each tile as soon as its data loads', async () => {
    accounts.resolve(ACCOUNTS);
    await fixture.whenStable();

    expect(element().querySelector('app-institution-accounts-tile')).not.toBeNull();
    expect(element().querySelector('app-net-worth-tile-skeleton')).not.toBeNull();

    networth.resolve(NETWORTH);
    activity.resolve({ accounts: ACCOUNTS, transactions: [] });
    await fixture.whenStable();

    expect(element().querySelector('app-net-worth-tile h2')?.textContent).toContain(
      'Total at Wells Fargo',
    );
    expect(element().querySelector('app-institution-activity-tile')).not.toBeNull();
  });

  it('should show a not-found state with a link Home', async () => {
    institution.set(undefined);
    await fixture.whenStable();

    expect(element().textContent).toContain('Institution not found');
    expect(element().querySelector('a[href="/"]')?.textContent).toContain('Go to Home');
    expect(element().querySelector('app-net-worth-tile-skeleton')).toBeNull();
  });

  it('should narrow the activity to the selected account type, and reset it for another institution', async () => {
    activity.resolve({ accounts: ACCOUNTS, transactions: [] });
    await fixture.whenStable();

    button('Savings').click();
    await fixture.whenStable();

    expect(args.accountTypeCode?.()).toBe('SAV');

    fixture.componentRef.setInput('institutionId', '2');
    await fixture.whenStable();

    expect(args.accountTypeCode?.()).toBeNull();
  });

  it('should show an error in the failed tile only and retry only that tile', async () => {
    accounts.resolve(ACCOUNTS);
    activity.fail(new Error('boom'));
    await fixture.whenStable();

    const errors = element().querySelectorAll('app-tile-error');
    expect(errors.length).toBe(1);
    expect(element().querySelector('app-institution-accounts-tile')).not.toBeNull();

    (errors[0].querySelector('button') as HTMLButtonElement).click();

    expect([networth.reloads(), accounts.reloads(), activity.reloads()]).toEqual([0, 0, 1]);
  });
});
