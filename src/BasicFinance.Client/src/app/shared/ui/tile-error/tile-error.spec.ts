import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TileError } from './tile-error';

describe('TileError', () => {
  let fixture: ComponentFixture<TileError>;
  let element: HTMLElement;

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [TileError] });
    fixture = TestBed.createComponent(TileError);
    element = fixture.nativeElement as HTMLElement;
    fixture.componentRef.setInput('title', 'Cash flow');
    fixture.componentRef.setInput('errorText', 'Failed to load cash flow');
    await fixture.whenStable();
  });

  it('should show the tile title', () => {
    expect(element.querySelector('h2')?.textContent).toContain('Cash flow');
  });

  it('should announce the error text as an alert', () => {
    expect(element.querySelector('[role="alert"]')?.textContent).toContain(
      'Failed to load cash flow',
    );
  });

  it('should emit retry when retry is clicked', () => {
    let retries = 0;
    fixture.componentInstance.retry.subscribe(() => retries++);

    element.querySelector('button')?.click();

    expect(retries).toBe(1);
  });
});
