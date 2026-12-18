import { provideHttpClient } from '@angular/common/http';
import { provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';

import { vi } from 'vite-plus/test';

import { App } from './app';
import { MyInstitution } from './core/data-access/api-client';
import { GlobalStore, GlobalStoreStatus } from './core/store/global-store';

describe('App', () => {
  let status: ReturnType<typeof signal<GlobalStoreStatus>>;
  let institutions: ReturnType<typeof signal<MyInstitution[]>>;
  let retries: number;

  /** Finishes loading the global data with the given institutions. */
  function setInstitutions(value: MyInstitution[]) {
    institutions.set(value);
    status.set('ready');
  }

  beforeEach(async () => {
    status = signal<GlobalStoreStatus>('loading');
    institutions = signal<MyInstitution[]>([]);
    retries = 0;

    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        provideHttpClient(),
        {
          provide: GlobalStore,
          useValue: {
            status,
            institutions,
            retry: () => retries++,
          },
        },
      ],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should not render the routed page while the global data loads', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    const main = fixture.debugElement.query(By.css('main'));
    expect(main.query(By.css('router-outlet'))).toBeNull();
    expect(main.attributes['aria-busy']).toBe('true');
  });

  it('should render the routed page once the global data loads', () => {
    const fixture = TestBed.createComponent(App);
    setInstitutions([]);
    fixture.detectChanges();

    const main = fixture.debugElement.query(By.css('main'));
    expect(main.query(By.css('router-outlet'))).not.toBeNull();
    expect(main.attributes['aria-busy']).toBe('false');
  });

  it('should show an error with a retry when the global data fails', () => {
    const fixture = TestBed.createComponent(App);
    status.set('error');
    fixture.detectChanges();

    const alert = fixture.debugElement.query(By.css('main [role="alert"]'));
    expect(alert.nativeElement.textContent).toContain('Failed to load your data');
    expect(fixture.debugElement.query(By.css('router-outlet'))).toBeNull();

    alert.query(By.css('button')).nativeElement.click();
    expect(retries).toBe(1);
  });

  it('should not throw when the global data fails to load', () => {
    status.set('error');
    const fixture = TestBed.createComponent(App);

    expect(() => fixture.detectChanges()).not.toThrow();
  });

  it('should show a skeleton for the institution navigation items while institutions are loading', () => {
    const matchMediaSpy = forceDesktopSidebarLayout();

    try {
      const fixture = TestBed.createComponent(App);
      fixture.detectChanges();

      expect(fixture.nativeElement.textContent).toContain('Institutions');
      const skeletons = fixture.debugElement.queryAll(
        By.css('[data-slot="sidebar-menu-skeleton"]'),
      );
      expect(skeletons.length).toBe(3);
    } finally {
      matchMediaSpy.mockRestore();
    }
  });

  it('should render an institution navigation item for each institution', () => {
    const matchMediaSpy = forceDesktopSidebarLayout();

    try {
      const fixture = TestBed.createComponent(App);

      setInstitutions([
        {
          institutionId: 7,
          institutionCode: 'DISC',
          name: 'Discover',
          logoUrl: null,
          activeAccounts: 1,
          totalBalance: 750.25,
        },
        {
          institutionId: 2,
          institutionCode: 'CHAS',
          name: 'Chase',
          logoUrl: 'https://example.com/chase.png',
          activeAccounts: 3,
          totalBalance: 400,
        },
      ]);
      fixture.detectChanges();

      const text = fixture.nativeElement.textContent;
      expect(text).toContain('Discover');
      expect(text).toContain('1 accounts');
      expect(text).toContain('$750.25');
      expect(text).toContain('Chase');
      expect(text).toContain('3 accounts');

      expect(fixture.debugElement.query(By.css('a[href*="Institutions/7"]'))).toBeTruthy();
      expect(fixture.debugElement.query(By.css('a[href*="Institutions/2"]'))).toBeTruthy();

      const skeletons = fixture.debugElement.queryAll(
        By.css('[data-slot="sidebar-menu-skeleton"]'),
      );
      expect(skeletons.length).toBe(0);
    } finally {
      matchMediaSpy.mockRestore();
    }
  });
});

function forceDesktopSidebarLayout() {
  // The test viewport (768px) matches the sidebar's mobile breakpoint, which would render
  // the sidebar content inside a closed sheet. Force the desktop layout so the sidebar
  // content is rendered inline in the DOM.
  return vi.spyOn(window, 'matchMedia').mockReturnValue({
    matches: false,
    addListener: () => undefined,
    removeListener: () => undefined,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  } as unknown as MediaQueryList);
}
