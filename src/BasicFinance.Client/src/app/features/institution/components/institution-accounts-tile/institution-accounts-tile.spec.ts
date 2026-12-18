import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import { NgIcon } from '@ng-icons/core';

import { AccountBalance } from '../../../../core/data-access/api-client';
import { InstitutionAccountsTile } from './institution-accounts-tile';

function account(overrides: Partial<AccountBalance>): AccountBalance {
  return {
    accountId: 'acc',
    accountName: 'Account',
    accountTypeCode: 'CHK',
    accountTypeName: 'Checking',
    institutionName: 'Wells Fargo',
    isLiability: false,
    balance: 0,
    percentChange: 0,
    ...overrides,
  };
}

const CHECKING = account({
  accountId: 'chk',
  accountName: 'Everyday Checking',
  balance: 29967.41,
  percentChange: 3.1,
});
const CREDIT = account({
  accountId: 'cc',
  accountName: 'Active Cash Card',
  accountTypeCode: 'CC',
  accountTypeName: 'Credit Card',
  isLiability: true,
  balance: -2437.75,
  percentChange: 12,
});

describe('InstitutionAccountsTile', () => {
  let fixture: ComponentFixture<InstitutionAccountsTile>;

  const element = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const rows = (): HTMLElement[] =>
    Array.from(element().querySelectorAll<HTMLElement>('[data-testid="account-row"]'));

  async function render(accounts: AccountBalance[]) {
    fixture.componentRef.setInput('accounts', accounts);
    await fixture.whenStable();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [InstitutionAccountsTile] });
    fixture = TestBed.createComponent(InstitutionAccountsTile);
  });

  it('should count the accounts in the heading', async () => {
    await render([CHECKING, CREDIT]);

    expect(element().querySelector('h2')?.textContent).toContain('Accounts · 2');
  });

  it('should show each account with its type and balance', async () => {
    await render([CHECKING]);

    const row = rows()[0];
    expect(row.textContent).toContain('Everyday Checking');
    expect(row.textContent).toContain('Checking');
    expect(row.textContent).toContain('$29,967.41');
  });

  it('should treat a rising asset balance as good', async () => {
    await render([CHECKING]);

    const pill = rows()[0].querySelector('app-delta-pill') as HTMLElement;
    expect(pill.getAttribute('aria-label')).toBe('up 3.1 percent');
    expect(pill.className).toContain('text-positive');
  });

  it('should show a liability in red and a growing debt as bad', async () => {
    await render([CREDIT]);

    const row = rows()[0];
    expect(row.querySelector('.text-negative')?.textContent).toContain('-$2,437.75');
    expect((row.querySelector('app-delta-pill') as HTMLElement).className).toContain(
      'text-negative',
    );
  });

  it('should pick an icon per account type, with a fallback', async () => {
    await render([CHECKING, CREDIT, account({ accountId: 'x', accountTypeCode: 'LOAN' })]);

    const icons = fixture.debugElement
      .queryAll(By.directive(NgIcon))
      .map(icon => (icon.componentInstance as NgIcon).name());
    expect(icons).toEqual(['lucideWallet', 'lucideCreditCard', 'lucideLandmark']);
  });

  it('should say when there are no accounts', async () => {
    await render([]);

    expect(element().textContent).toContain('No accounts at this institution.');
  });
});
