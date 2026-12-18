import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SpendingByPeriod, TransactionCategory } from '../../../../core/data-access/api-client';
import { CategoryBreakdownList } from './category-breakdown-list';

function categoriesByCode(...categories: [code: string, name: string][]) {
  return new Map<string, TransactionCategory>(
    categories.map(([code, name]) => [code, { code, name, transactionCategoryKindCode: 'SPEND' }]),
  );
}

describe('CategoryBreakdownList', () => {
  let component: CategoryBreakdownList;
  let fixture: ComponentFixture<CategoryBreakdownList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CategoryBreakdownList],
    }).compileComponents();

    fixture = TestBed.createComponent(CategoryBreakdownList);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render percentOfSpend as already a percentage value', () => {
    const data: SpendingByPeriod = {
      periodStartDate: '',
      periodEndDate: '',
      totalSpend: 100,
      totalIncome: 0,
      spendingActivityByCategory: {
        TAXES: { amount: 21.397, percentOfSpend: 21.397 },
      },
    };

    fixture.componentRef.setInput('categoriesByCode', categoriesByCode(['TAXES', 'Taxes']));
    fixture.componentRef.setInput('data', data);
    fixture.detectChanges();

    const content = fixture.nativeElement.innerHTML;
    expect(content).toContain('21.4%');
    expect(content).not.toContain('2,139.7%');
  });

  it('should use the category names from the categoriesByCode input', () => {
    const data: SpendingByPeriod = {
      periodStartDate: '',
      periodEndDate: '',
      totalSpend: 100,
      totalIncome: 0,
      spendingActivityByCategory: {
        DINING: { amount: 40, percentOfSpend: 40 },
        UNC: { amount: 10, percentOfSpend: 10 },
      },
    };

    fixture.componentRef.setInput(
      'categoriesByCode',
      categoriesByCode(['DINING', 'Dining'], ['UNC', 'Uncategorized']),
    );
    fixture.componentRef.setInput('data', data);

    const rows = component.rows();

    expect(rows.map(row => row.name)).toEqual(['Dining', 'Uncategorized']);
  });

  it('should fall back to the code when a category has no name', () => {
    const data: SpendingByPeriod = {
      periodStartDate: '',
      periodEndDate: '',
      totalSpend: 100,
      totalIncome: 0,
      spendingActivityByCategory: {
        TAXES: { amount: 5, percentOfSpend: 5 },
      },
    };

    fixture.componentRef.setInput('categoriesByCode', categoriesByCode());
    fixture.componentRef.setInput('data', data);

    expect(component.rows()[0].name).toBe('TAXES');
  });
});
