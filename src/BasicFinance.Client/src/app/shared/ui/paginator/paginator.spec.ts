import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import { Paginator } from './paginator';

@Component({
  selector: 'app-test-host',
  template:
    '<app-paginator id="test" [(page)]="page" [(pageSize)]="pageSize" [totalCount]="totalCount()" />',
  imports: [Paginator],
})
class TestHost {
  page = signal(1);
  pageSize = signal(10);
  totalCount = signal(0);
}

describe('Paginator', () => {
  let fixture: ComponentFixture<TestHost>;
  let host: TestHost;

  const setup = (
    overrides: { page?: number; pageSize?: number; totalCount?: number } = {},
  ): void => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [TestHost],
    });

    fixture = TestBed.createComponent(TestHost);
    host = fixture.componentInstance;
    host.page.set(overrides.page ?? 1);
    host.pageSize.set(overrides.pageSize ?? 10);
    host.totalCount.set(overrides.totalCount ?? 0);
    fixture.detectChanges();
  };

  const query = <T extends Element>(selector: string): T =>
    fixture.nativeElement.querySelector(selector) as T;

  const pageButtonLabels = (): (string | null)[] =>
    Array.from(
      fixture.nativeElement.querySelectorAll(
        'nav button[aria-label^="Page "], nav span[aria-hidden]',
      ),
    )
      .map(element => (element as HTMLElement).textContent?.trim() ?? '')
      .filter(text => text === '…' || /^\d+$/.test(text))
      .map(text => (text === '…' ? null : text));

  const pageSelectorInput = (): HTMLInputElement => query('input[type="number"]');

  const goToPage = (value: string): void => {
    const input = pageSelectorInput();
    input.value = value;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };

  const changePageSize = (pageSize: number | null): void => {
    fixture.debugElement.query(By.css('hlm-select')).triggerEventHandler('valueChange', pageSize);
    fixture.detectChanges();
  };

  it('should create', () => {
    setup();
    expect(query('app-paginator')).toBeTruthy();
  });

  describe('page buttons', () => {
    it('should render the page window with gaps', () => {
      setup({ totalCount: 1000, page: 50 });
      expect(pageButtonLabels()).toEqual(['1', null, '49', '50', '51', null, '100']);
    });

    it('should mark only the current page button as the current page', () => {
      setup({ totalCount: 60, page: 3 });
      const current = fixture.nativeElement.querySelectorAll('button[aria-current="page"]');
      expect(current.length).toBe(1);
      expect(current[0].textContent.trim()).toBe('3');
    });

    it('should update the page signal when a page button is clicked', () => {
      setup({ totalCount: 60 });
      const buttons = Array.from(
        fixture.nativeElement.querySelectorAll('button'),
      ) as HTMLButtonElement[];

      buttons.find(button => button.textContent?.trim() === '2')?.click();

      expect(host.page()).toBe(2);
    });
  });

  describe('previous and next', () => {
    it('should disable previous on the first page', () => {
      setup({ totalCount: 100 });
      expect(query<HTMLButtonElement>('[aria-label="Previous page"]').disabled).toBe(true);
      expect(query<HTMLButtonElement>('[aria-label="Next page"]').disabled).toBe(false);
    });

    it('should disable next on the last page', () => {
      setup({ totalCount: 100, page: 10 });
      expect(query<HTMLButtonElement>('[aria-label="Next page"]').disabled).toBe(true);
      expect(query<HTMLButtonElement>('[aria-label="Previous page"]').disabled).toBe(false);
    });

    it('should step one page at a time', () => {
      setup({ totalCount: 100, page: 5 });

      query<HTMLButtonElement>('[aria-label="Next page"]').click();
      expect(host.page()).toBe(6);

      query<HTMLButtonElement>('[aria-label="Previous page"]').click();
      expect(host.page()).toBe(5);
    });
  });

  describe('row range', () => {
    const rangeText = (): string =>
      query<HTMLElement>('nav p').textContent?.replace(/\s+/g, ' ').trim() ?? '';

    it('should be zero when there are no items', () => {
      setup();
      expect(rangeText()).toBe('Showing 0–0 of 0');
    });

    it('should cap the end of the last partial page', () => {
      setup({ totalCount: 25, page: 3 });
      expect(rangeText()).toBe('Showing 21–25 of 25');
    });
  });

  describe('labels', () => {
    const labelFor = (text: string): HTMLLabelElement =>
      Array.from(
        fixture.nativeElement.querySelectorAll('label') as NodeListOf<HTMLLabelElement>,
      ).find(label => label.textContent?.trim() === text)!;

    it('should label the page size select', () => {
      setup({ totalCount: 100 });
      const trigger = query<HTMLButtonElement>('[data-slot="select-trigger"]');

      expect(trigger.id).toBe('test-page-size');
      expect(labelFor('Items').htmlFor).toBe(trigger.id);
    });

    it('should label the go to input', () => {
      setup({ totalCount: 100 });

      expect(pageSelectorInput().id).toBe('test-page-selector');
      expect(labelFor('Go to').htmlFor).toBe(pageSelectorInput().id);
    });
  });

  describe('go to page', () => {
    it('should go to the typed page and clear the input', () => {
      setup({ totalCount: 500 });
      goToPage('42');

      query<HTMLButtonElement>('[aria-label="Go to page"]').click();
      fixture.detectChanges();

      expect(host.page()).toBe(42);
      expect(pageSelectorInput().value).toBe('');
    });

    it('should clamp a target above the last page to the last page', () => {
      setup({ totalCount: 100 });
      goToPage('999');

      query<HTMLButtonElement>('[aria-label="Go to page"]').click();

      expect(host.page()).toBe(10);
    });

    it('should clamp a target below the first page to the first page', () => {
      setup({ totalCount: 100, page: 3 });
      goToPage('-5');

      query<HTMLButtonElement>('[aria-label="Go to page"]').click();

      expect(host.page()).toBe(1);
    });

    it('should treat zero as the first page', () => {
      setup({ totalCount: 100, page: 3 });
      goToPage('0');

      query<HTMLButtonElement>('[aria-label="Go to page"]').click();

      expect(host.page()).toBe(1);
    });

    it('should do nothing when the input is empty', () => {
      setup({ totalCount: 100, page: 2 });

      query<HTMLButtonElement>('[aria-label="Go to page"]').click();

      expect(host.page()).toBe(2);
    });

    it('should submit on Enter', () => {
      setup({ totalCount: 100 });
      goToPage('7');

      pageSelectorInput().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));

      expect(host.page()).toBe(7);
    });
  });

  describe('rows per page', () => {
    it('should set the size on the signal and reset to the first page', () => {
      setup({ totalCount: 100, page: 3 });

      changePageSize(50);

      expect(host.pageSize()).toBe(50);
      expect(host.page()).toBe(1);
    });

    it('should ignore a cleared selection', () => {
      setup({ totalCount: 100, page: 3 });

      changePageSize(null);

      expect(host.pageSize()).toBe(10);
      expect(host.page()).toBe(3);
    });
  });
});
