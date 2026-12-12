import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AppPageError } from './app-page-error';

describe('AppPageError', () => {
  let fixture: ComponentFixture<AppPageError>;
  let element: HTMLElement;

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [AppPageError] });
    fixture = TestBed.createComponent(AppPageError);
    element = fixture.nativeElement as HTMLElement;
    fixture.componentRef.setInput('errorText', 'Failed to load');
    await fixture.whenStable();
  });

  it('should announce the error text as an alert', () => {
    expect(element.querySelector('[role="alert"]')?.textContent).toContain('Failed to load');
  });

  it('should emit reloadPage when retry is clicked', () => {
    let reloads = 0;
    fixture.componentInstance.reloadPage.subscribe(() => reloads++);

    element.querySelector('button')?.click();

    expect(reloads).toBe(1);
  });
});
