import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InstitutionAvatar } from './institution-avatar';

@Component({
  selector: 'app-test-host',
  template: '<app-institution-avatar name="Bank of Test" [logoUrl]="logoUrl()" />',
  imports: [InstitutionAvatar],
})
class TestHost {
  readonly logoUrl = signal<string | null>(null);
}

describe('InstitutionAvatar', () => {
  let fixture: ComponentFixture<TestHost>;

  function element(): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHost],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHost);
    await fixture.whenStable();
  });

  it('should render initials for the first two words when there is no logo', () => {
    expect(element().querySelector('img')).toBeNull();
    expect(element().textContent?.trim()).toBe('BO');
  });

  it('should render the logo when one is set', async () => {
    fixture.componentInstance.logoUrl.set('/images/institutions/wf.png');
    await fixture.whenStable();

    expect(element().querySelector('img')?.getAttribute('src')).toBe('/images/institutions/wf.png');
    expect(element().textContent?.trim()).toBe('');
  });

  it('should fall back to the initials when the logo fails to load', async () => {
    fixture.componentInstance.logoUrl.set('/images/institutions/missing.png');
    await fixture.whenStable();

    element().querySelector('img')?.dispatchEvent(new Event('error'));
    await fixture.whenStable();

    expect(element().querySelector('img')).toBeNull();
    expect(element().textContent?.trim()).toBe('BO');
  });
});
