import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AccountBalance, Transaction } from '../../../../core/data-access/api-client';
import { InstitutionActivityTile } from './institution-activity-tile';

function account(
  accountId: string,
  accountTypeCode: string,
  accountTypeName: string,
): AccountBalance {
  return {
    accountId,
    accountName: `${accountTypeName} ${accountId}`,
    accountTypeCode,
    accountTypeName,
    institutionName: 'Wells Fargo',
    isLiability: false,
    balance: 0,
    percentChange: 0,
  };
}

const TRANSACTION: Transaction = {
  id: 't1',
  transactionTypeName: 'Debit',
  transactionCategoryName: 'Groceries',
  accountName: 'Everyday Checking',
  date: '2026-10-03',
  amount: -170.41,
  description: "Morton's Market",
};

@Component({
  selector: 'app-test-host',
  template: `<app-institution-activity-tile
    [accounts]="accounts()"
    [transactions]="transactions()"
    [refreshing]="refreshing()"
    [(accountTypeCode)]="accountTypeCode"
  />`,
  imports: [InstitutionActivityTile],
})
class TestHost {
  readonly accounts = signal([
    account('chk1', 'CHK', 'Checking'),
    account('sav1', 'SAV', 'Savings'),
    account('chk2', 'CHK', 'Checking'),
    account('cc1', 'CC', 'Credit Card'),
  ]);
  readonly transactions = signal<Transaction[]>([TRANSACTION]);
  readonly refreshing = signal(false);
  readonly accountTypeCode = signal<string | null>(null);
}

describe('InstitutionActivityTile', () => {
  let fixture: ComponentFixture<TestHost>;
  let host: TestHost;

  const element = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const tab = (label: string): HTMLButtonElement =>
    Array.from(
      element().querySelectorAll<HTMLButtonElement>('button[data-slot="toggle-group-item"]'),
    ).find(button => button.textContent?.trim() === label) as HTMLButtonElement;
  const link = (): HTMLAnchorElement => element().querySelector('a') as HTMLAnchorElement;

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [TestHost], providers: [provideRouter([])] });
    fixture = TestBed.createComponent(TestHost);
    host = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should offer an "All accounts" tab and one per account type', () => {
    const labels = Array.from(
      element().querySelectorAll('button[data-slot="toggle-group-item"]'),
    ).map(button => button.textContent?.trim());

    expect(labels).toEqual(['All accounts', 'Checking', 'Savings', 'Credit Card']);
  });

  it('should select an account type when its tab is clicked, and clear it with "All accounts"', async () => {
    tab('Savings').click();
    await fixture.whenStable();

    expect(host.accountTypeCode()).toBe('SAV');

    tab('All accounts').click();
    await fixture.whenStable();

    expect(host.accountTypeCode()).toBeNull();
  });

  it('should open every institution account in Transactions from "All accounts"', () => {
    expect(link().textContent).toContain('Open in Transactions');
    expect(link().getAttribute('href')).toBe(
      '/Transactions?accountIds=chk1&accountIds=sav1&accountIds=chk2&accountIds=cc1',
    );
  });

  it('should open only the accounts of the selected type in Transactions', async () => {
    host.accountTypeCode.set('CHK');
    await fixture.whenStable();

    expect(link().getAttribute('href')).toBe('/Transactions?accountIds=chk1&accountIds=chk2');
  });

  it('should hide the tabs when every account has the same type', async () => {
    host.accounts.set([account('chk1', 'CHK', 'Checking'), account('chk2', 'CHK', 'Checking')]);
    await fixture.whenStable();

    expect(element().querySelector('hlm-toggle-group')).toBeNull();
  });

  it('should list the transactions', () => {
    expect(element().querySelector('app-transactions-list')?.textContent).toContain(
      "Morton's Market",
    );
  });

  it('should say when there are no transactions', async () => {
    host.transactions.set([]);
    await fixture.whenStable();

    expect(element().textContent).toContain('No transactions yet.');
  });

  it('should dim the list while refreshing', async () => {
    host.refreshing.set(true);
    await fixture.whenStable();

    const body = element().querySelector('[aria-busy]') as HTMLElement;
    expect(body.getAttribute('aria-busy')).toBe('true');
    expect(body.classList).toContain('opacity-60');
  });
});
