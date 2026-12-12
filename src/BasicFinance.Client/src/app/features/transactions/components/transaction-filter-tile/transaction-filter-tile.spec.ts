import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Account } from '../../../../core/data-access/account-client';
import { TransactionFilters } from '../../../../core/data-access/transaction-client';
import { TransactionFilterTile } from './transaction-filter-tile';

describe('TransactionFilterTile', () => {
  let fixture: ComponentFixture<TransactionFilterTile>;
  let element: HTMLElement;
  let emitted: TransactionFilters[];

  beforeEach(async () => {
    emitted = [];

    await TestBed.configureTestingModule({
      imports: [TransactionFilterTile],
    }).compileComponents();

    fixture = TestBed.createComponent(TransactionFilterTile);
    element = fixture.nativeElement as HTMLElement;
    fixture.componentRef.setInput('filters', {});
    fixture.componentRef.setInput('accounts', [
      { id: 'a', name: 'Checking' },
      { id: 'b', name: 'Savings' },
    ] as Account[]);
    fixture.componentRef.setInput('transactionTypes', [{ id: 1, code: 'DR', name: 'Debit' }]);
    fixture.componentInstance.filters.subscribe(filters => emitted.push(filters));
    fixture.detectChanges();
  });

  function setFilters(filters: TransactionFilters): void {
    fixture.componentRef.setInput('filters', filters);
    fixture.detectChanges();
  }

  function button(root: ParentNode, text: string): HTMLButtonElement {
    return Array.from(root.querySelectorAll('button')).find(
      candidate => candidate.textContent?.trim() === text,
    ) as HTMLButtonElement;
  }

  function searchInput(): HTMLInputElement {
    return element.querySelector('form[role="search"] input') as HTMLInputElement;
  }

  function typeInto(input: HTMLInputElement, value: string): void {
    input.value = value;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  async function submitForm(form: HTMLFormElement): Promise<void> {
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
  }

  function dialog(): HTMLElement | null {
    return document.querySelector('hlm-dialog-content');
  }

  async function closeFinished(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    await Promise.allSettled(document.getAnimations().map(animation => animation.finished));
    fixture.detectChanges();
    await fixture.whenStable();
  }

  async function openFilters(): Promise<void> {
    element.querySelector<HTMLButtonElement>('[hlmDialogTrigger]')!.click();
    fixture.detectChanges();
    await fixture.whenStable();
  }

  function minAmountInput(): HTMLInputElement {
    const label = Array.from(dialog()!.querySelectorAll('label')).find(
      candidate => candidate.textContent?.trim() === 'Min amount',
    )!;
    return dialog()!.querySelector(`[id="${label.htmlFor}"]`) as HTMLInputElement;
  }

  async function applyFilters(): Promise<void> {
    await submitForm(dialog()!.querySelector('form') as HTMLFormElement);
    await closeFinished();
  }

  function chipLabels(): string[] {
    return Array.from(element.querySelectorAll('button[aria-label^="Remove filter "]')).map(
      chip => chip.textContent?.trim() ?? '',
    );
  }

  it('should not emit until the user changes a filter', () => {
    expect(emitted).toEqual([]);
  });

  describe('search', () => {
    it('should only search once the search is submitted', async () => {
      typeInto(searchInput(), ' coffee ');

      expect(emitted).toEqual([]);

      await submitForm(element.querySelector('form[role="search"]') as HTMLFormElement);

      expect(emitted).toEqual([{ search: 'coffee' }]);
    });

    it('should keep the applied filters when searching', async () => {
      setFilters({ accountIds: ['a'] });

      typeInto(searchInput(), 'rent');
      await submitForm(element.querySelector('form[role="search"]') as HTMLFormElement);

      expect(emitted).toEqual([{ accountIds: ['a'], search: 'rent' }]);
    });

    it('should clear the search straight away, once', async () => {
      setFilters({ search: 'rent', accountIds: ['a'] });

      element.querySelector<HTMLButtonElement>('[aria-label="Clear search"]')!.click();
      fixture.detectChanges();
      await fixture.whenStable();

      expect(searchInput().value).toBe('');
      expect(emitted).toEqual([{ search: undefined, accountIds: ['a'] }]);
    });

    it('should load the applied search into the box', () => {
      setFilters({ search: 'rent' });

      expect(searchInput().value).toBe('rent');
    });

    it('should keep unsubmitted search text when other filters change', () => {
      typeInto(searchInput(), 'cof');

      setFilters({ accountIds: ['a'] });

      expect(searchInput().value).toBe('cof');
    });
  });

  describe('filters dialog', () => {
    afterEach(() => {
      if (dialog()) {
        fixture.destroy();
      }
    });

    it('should open the form with the applied filters', async () => {
      setFilters({ minAmount: 5 });

      await openFilters();

      expect(minAmountInput().value).toBe('5');
    });

    it('should set the applied filters, keeping the search, and close on apply', async () => {
      setFilters({ search: 'rent', accountIds: ['a'] });
      await openFilters();

      typeInto(minAmountInput(), '5');
      await applyFilters();

      expect(emitted).toEqual([
        {
          startDate: undefined,
          endDate: undefined,
          minAmount: 5,
          maxAmount: undefined,
          transactionTypeCodes: undefined,
          transactionCategoryCodes: undefined,
          accountIds: ['a'],
          search: 'rent',
        },
      ]);
      expect(dialog()).toBeNull();
    });

    it('should not set the filters when they are unchanged', async () => {
      setFilters({ minAmount: 5 });
      await openFilters();

      await applyFilters();

      expect(emitted).toEqual([]);
    });

    it('should close on cancel and discard the edits', async () => {
      setFilters({ minAmount: 5 });
      await openFilters();
      typeInto(minAmountInput(), '7');

      button(dialog()!, 'Cancel').click();
      await closeFinished();

      expect(dialog()).toBeNull();
      expect(emitted).toEqual([]);

      await openFilters();

      expect(minAmountInput().value).toBe('5');
    });
  });

  describe('chips', () => {
    it('should show a chip for each applied filter group except search', () => {
      setFilters({
        startDate: '2026-01-05',
        minAmount: 50,
        transactionTypeCodes: ['DR'],
        accountIds: ['a', 'b'],
        search: 'rent',
      });

      expect(chipLabels()).toEqual([
        'From Jan 5, 2026',
        'Min $50.00',
        'Type: Debit',
        'Account: Checking +1',
      ]);
    });

    it('should label a closed range with both ends', () => {
      setFilters({ startDate: '2026-01-05', endDate: '2026-02-01', minAmount: 5, maxAmount: 10 });

      expect(chipLabels()).toEqual(['Jan 5, 2026 – Feb 1, 2026', '$5.00 – $10.00']);
    });

    it('should remove a whole filter group from its chip', () => {
      setFilters({ minAmount: 5, maxAmount: 10, accountIds: ['a'] });

      element
        .querySelector<HTMLButtonElement>('[aria-label="Remove filter $5.00 – $10.00"]')!
        .click();

      expect(emitted).toEqual([{ accountIds: ['a'] }]);
    });

    it('should drop a removed chip before the parent passes the filters back', () => {
      setFilters({ minAmount: 5, accountIds: ['a'] });

      element.querySelector<HTMLButtonElement>('[aria-label="Remove filter Min $5.00"]')!.click();
      fixture.detectChanges();

      expect(chipLabels()).toEqual(['Account: Checking']);
    });

    it('should clear every filter at once', () => {
      setFilters({ accountIds: ['a'], search: 'rent' });

      button(element, 'Clear all').click();

      expect(emitted).toEqual([{}]);
    });
  });
});
