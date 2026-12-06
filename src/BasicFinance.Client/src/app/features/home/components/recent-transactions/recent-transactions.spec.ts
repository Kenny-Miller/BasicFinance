import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { RecentTransactions } from './recent-transactions';

describe('RecentTransactions', () => {
  let fixture: ComponentFixture<RecentTransactions>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RecentTransactions],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(RecentTransactions);
    fixture.componentRef.setInput('transactions', []);
    await fixture.whenStable();
  });

  it('links to the full transactions list by absolute path', () => {
    const link = (fixture.nativeElement as HTMLElement).querySelector('a');

    expect(link?.textContent?.trim()).toBe('View all');
    expect(link?.getAttribute('href')).toBe('/Transactions');
  });
});
