import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Account } from '../../../../core/data-access/account-client';
import { TransactionFilters } from '../../../../core/data-access/transaction-client';
import { TransactionFiltersForm } from './transaction-filters-form';

describe('TransactionFiltersForm', () => {
  let fixture: ComponentFixture<TransactionFiltersForm>;
  let element: HTMLElement;
  let applied: TransactionFilters[];

  async function create(filters: TransactionFilters): Promise<void> {
    applied = [];

    await TestBed.configureTestingModule({
      imports: [TransactionFiltersForm],
    }).compileComponents();

    fixture = TestBed.createComponent(TransactionFiltersForm);
    element = fixture.nativeElement as HTMLElement;
    fixture.componentRef.setInput('filters', filters);
    fixture.componentRef.setInput('accounts', [
      { id: 'a', name: 'Checking' },
      { id: 'b', name: 'Savings' },
    ] as Account[]);
    fixture.componentInstance.applied.subscribe(value => applied.push(value));
    fixture.detectChanges();
  }

  function button(text: string): HTMLButtonElement {
    return Array.from(element.querySelectorAll('button')).find(
      candidate => candidate.textContent?.trim() === text,
    ) as HTMLButtonElement;
  }

  function amountInput(label: 'Min amount' | 'Max amount'): HTMLInputElement {
    const labelElement = Array.from(element.querySelectorAll('label')).find(
      candidate => candidate.textContent?.trim() === label,
    )!;
    return element.querySelector(`[id="${labelElement.htmlFor}"]`) as HTMLInputElement;
  }

  function typeInto(input: HTMLInputElement, value: string): void {
    input.value = value;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  async function apply(): Promise<void> {
    element.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
  }

  it('should link every label to its control', async () => {
    await create({});

    const labels = Array.from(element.querySelectorAll('label'));

    expect(labels.length).toBe(7);
    for (const label of labels) {
      expect(element.querySelector(`[id="${label.htmlFor}"]`)).toBeTruthy();
    }
  });

  it('should load the applied filters into the fields', async () => {
    await create({ minAmount: 5, maxAmount: 10 });

    expect(amountInput('Min amount').value).toBe('5');
    expect(amountInput('Max amount').value).toBe('10');
  });

  it('should show the selected account names, not their IDs', async () => {
    await create({ accountIds: ['a', 'b'] });

    const values = Array.from(element.querySelectorAll('hlm-select-value')).map(value =>
      value.textContent?.trim(),
    );

    expect(values).toContain('Checking, Savings');
  });

  it('should not emit while editing', async () => {
    await create({});

    typeInto(amountInput('Min amount'), '5');

    expect(applied).toEqual([]);
  });

  it('should emit the edited filters, without search, on apply', async () => {
    await create({ search: 'rent', startDate: '2026-01-05', accountIds: ['a', 'b'] });

    typeInto(amountInput('Min amount'), '0');
    await apply();

    expect(applied).toEqual([
      {
        startDate: '2026-01-05',
        endDate: undefined,
        minAmount: 0,
        maxAmount: undefined,
        transactionTypeCodes: undefined,
        transactionCategoryCodes: undefined,
        accountIds: ['a', 'b'],
      },
    ]);
  });

  it('should not apply an invalid negative amount', async () => {
    await create({});

    typeInto(amountInput('Max amount'), '-1');
    await apply();

    expect(amountInput('Max amount').getAttribute('aria-invalid')).toBe('true');
    expect(applied).toEqual([]);
  });

  it('should emit cancelled without applying on cancel', async () => {
    await create({ minAmount: 5 });
    let cancelled = 0;
    fixture.componentInstance.cancelled.subscribe(() => cancelled++);

    typeInto(amountInput('Min amount'), '7');
    button('Cancel').click();

    expect(cancelled).toBe(1);
    expect(applied).toEqual([]);
  });

  it('should empty the fields on reset without emitting', async () => {
    await create({ minAmount: 5 });

    button('Reset').click();
    fixture.detectChanges();

    expect(amountInput('Min amount').value).toBe('');
    expect(applied).toEqual([]);
  });
});
