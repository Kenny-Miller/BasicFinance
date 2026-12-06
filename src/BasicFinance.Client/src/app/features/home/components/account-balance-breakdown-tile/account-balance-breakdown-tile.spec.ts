import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AccountType } from '../../../../core/data-access/account-type-client';
import { AccountBalancesByType } from '../../../../core/data-access/insight-client';
import { AccountBalanceBreakdownTile } from './account-balance-breakdown-tile';

const ACCOUNT_TYPES: AccountType[] = [
  { id: 1, code: 'CHK', name: 'Cash', isLiability: false },
  { id: 2, code: 'INV', name: 'Investments', isLiability: false },
  { id: 3, code: 'CC', name: 'Credit cards', isLiability: true },
  { id: 4, code: 'LOAN', name: 'Loans', isLiability: true },
];

function balances(entries: [string, number][]): AccountBalancesByType {
  return {
    accountTypeBalances: entries.map(([accountTypeCode, balance]) => ({
      accountTypeCode,
      balance,
      percentChanged: 0,
    })),
    totalPositiveBalance: entries.filter(([, b]) => b > 0).reduce((sum, [, b]) => sum + b, 0),
    totalNegativeBalance: entries.filter(([, b]) => b < 0).reduce((sum, [, b]) => sum + b, 0),
    page: {} as AccountBalancesByType['page'],
  };
}

describe('AccountBalanceBreakdownTile', () => {
  let fixture: ComponentFixture<AccountBalanceBreakdownTile>;
  let component: AccountBalanceBreakdownTile;

  async function render(data: AccountBalancesByType): Promise<HTMLElement> {
    fixture.componentRef.setInput('data', data);
    fixture.componentRef.setInput('accountTypes', ACCOUNT_TYPES);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [AccountBalanceBreakdownTile] });
    fixture = TestBed.createComponent(AccountBalanceBreakdownTile);
    component = fixture.componentInstance;
  });

  it('splits the bar across asset types by their share of "You have", largest first', async () => {
    const element = await render(
      balances([
        ['INV', 5892.68],
        ['CHK', 33598.7],
        ['CC', -2437.75],
        ['LOAN', 0],
      ]),
    );

    expect(component.assets().map(s => s.name)).toEqual(['Cash', 'Investments']);
    expect(component.assets()[0].share).toBeCloseTo(0.851, 3);
    expect(component.assets()[1].share).toBeCloseTo(0.149, 3);

    const segments = element.querySelectorAll<HTMLElement>('[data-testid="balance-bar"] > div');
    expect(segments.length).toBe(2);
    expect(parseFloat(segments[0].style.width)).toBeCloseTo(85.1, 1);
  });

  it('lists liabilities separately and leaves them out of the bar', async () => {
    await render(
      balances([
        ['CHK', 1000],
        ['CC', -250],
        ['LOAN', -900],
      ]),
    );

    expect(component.liabilities().map(s => s.name)).toEqual(['Loans', 'Credit cards']);
    expect(component.assets().map(s => s.code)).toEqual(['CHK']);
  });

  it('lists assets then liabilities, with a divider above the first liability', async () => {
    const element = await render(
      balances([
        ['CHK', 1000],
        ['CC', -250],
        ['LOAN', -900],
      ]),
    );

    const rows = Array.from(element.querySelectorAll('li'));
    expect(rows.map(row => row.textContent?.replace(/\s+/g, ' ').trim())).toEqual([
      'Cash $1,000.00',
      'Loans -$900.00',
      'Credit cards -$250.00',
    ]);
    expect(rows.map(row => row.classList.contains('border-t'))).toEqual([false, true, false]);
    expect(rows[1].querySelector('.text-negative')).not.toBeNull();
  });

  it('has no divider when there are only liabilities', async () => {
    const element = await render(balances([['CC', -250]]));

    expect(element.querySelector('li')?.classList.contains('border-t')).toBe(false);
  });

  it('hides the bar when there are no assets', async () => {
    const element = await render(balances([['CC', -250]]));

    expect(element.querySelector('[data-testid="balance-bar"]')).toBeNull();
  });

  it('falls back to the type code when the name is unknown', async () => {
    await render(balances([['XYZ', 10]]));

    expect(component.assets()[0].name).toBe('XYZ');
  });
});
