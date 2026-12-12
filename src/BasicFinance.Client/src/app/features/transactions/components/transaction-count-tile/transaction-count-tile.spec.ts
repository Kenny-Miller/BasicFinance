import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TransactionCountTile } from './transaction-count-tile';

describe('TransactionCountTile', () => {
  let fixture: ComponentFixture<TransactionCountTile>;
  let element: HTMLElement;

  async function render(current: number, previous: number): Promise<void> {
    fixture.componentRef.setInput('title', 'Transactions');
    fixture.componentRef.setInput('previousLabel', 'September');
    fixture.componentRef.setInput('currentPeriodValue', current);
    fixture.componentRef.setInput('previousPeriodValue', previous);
    await fixture.whenStable();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [TransactionCountTile] });
    fixture = TestBed.createComponent(TransactionCountTile);
    element = fixture.nativeElement as HTMLElement;
  });

  it('should format the counts', async () => {
    await render(1005, 980);
    const text = element.textContent ?? '';

    expect(text).toContain('1,005');
    expect(text).toContain('vs 980 in September');
  });

  it('should show the change as a neutral pill', async () => {
    await render(42, 38);
    const pill = element.querySelector('app-delta-pill') as HTMLElement;

    expect(pill.getAttribute('aria-label')).toBe('up 4');
    expect(pill.classList).toContain('text-muted-foreground');
  });
});
