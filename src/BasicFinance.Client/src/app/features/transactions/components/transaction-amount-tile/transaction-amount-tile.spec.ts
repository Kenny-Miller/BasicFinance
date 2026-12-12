import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TransactionAmountTile } from './transaction-amount-tile';

interface TileInputs {
  title?: string;
  currentPeriodValue: number;
  previousPeriodValue: number;
  previousLabel?: string;
  increaseIsGood?: boolean;
  pill?: 'percent' | 'amount';
}

describe('TransactionAmountTile', () => {
  let fixture: ComponentFixture<TransactionAmountTile>;
  let element: HTMLElement;

  async function render(inputs: TileInputs): Promise<void> {
    fixture.componentRef.setInput('title', inputs.title ?? 'Income');
    fixture.componentRef.setInput('previousLabel', inputs.previousLabel ?? 'September');
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    await fixture.whenStable();
  }

  function pill(): HTMLElement {
    return element.querySelector('app-delta-pill') as HTMLElement;
  }

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [TransactionAmountTile] });
    fixture = TestBed.createComponent(TransactionAmountTile);
    element = fixture.nativeElement as HTMLElement;
  });

  it('should show the figure and name the previous period', async () => {
    await render({ currentPeriodValue: 4310, previousPeriodValue: 4220 });
    const text = element.textContent ?? '';

    expect(text).toContain('$4,310.00');
    expect(text).toContain('vs $4,220.00 in September');
  });

  describe('percent pill', () => {
    it('should show the percent change', async () => {
      await render({ currentPeriodValue: 4310, previousPeriodValue: 4220 });

      expect(pill().getAttribute('aria-label')).toBe('up 2.1 percent');
      expect(pill().classList).toContain('text-positive');
    });

    it('should treat falling spending as good', async () => {
      await render({
        title: 'Spending',
        currentPeriodValue: 2899.43,
        previousPeriodValue: 3210.4,
        increaseIsGood: false,
      });

      expect(pill().getAttribute('aria-label')).toBe('down 9.7 percent');
      expect(pill().classList).toContain('text-positive');
    });

    it('should show the amount instead when there was nothing last period', async () => {
      await render({ currentPeriodValue: 500, previousPeriodValue: 0 });

      expect(pill().getAttribute('aria-label')).toBe('up $500.00');
      expect(pill().classList).toContain('text-positive');
    });

    it('should measure the change against the size of a negative previous value', async () => {
      await render({ currentPeriodValue: -50, previousPeriodValue: -100 });

      expect(pill().getAttribute('aria-label')).toBe('up 50 percent');
    });
  });

  it('should show the amount change for the amount pill', async () => {
    await render({
      title: 'Net',
      currentPeriodValue: 1410.57,
      previousPeriodValue: 1009.6,
      pill: 'amount',
    });

    expect(pill().getAttribute('aria-label')).toBe('up $400.97');
  });

  it('should show a negative net and its fall as unfavourable', async () => {
    await render({
      title: 'Net',
      currentPeriodValue: -50,
      previousPeriodValue: 100,
      pill: 'amount',
    });

    expect(element.textContent ?? '').toContain('-$50.00');
    expect(pill().getAttribute('aria-label')).toBe('down $150.00');
    expect(pill().classList).toContain('text-negative');
  });
});
