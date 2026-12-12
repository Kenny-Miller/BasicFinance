import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DeltaPill } from './delta-pill';

interface PillInputs {
  amount?: number;
  deltaPercent?: number | null;
  goodWhen?: 'up' | 'down';
  format?: 'currency' | 'number';
  suffix?: string;
}

describe('DeltaPill', () => {
  let fixture: ComponentFixture<DeltaPill>;
  let host: HTMLElement;

  async function render(inputs: PillInputs): Promise<void> {
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    fixture.detectChanges();
    await fixture.whenStable();
  }

  function visibleText(): string {
    return Array.from(host.querySelectorAll('span'))
      .map(span => span.textContent?.trim() ?? '')
      .join(' ');
  }

  function expectTone(tone: 'positive' | 'negative' | 'flat'): void {
    const classes = host.classList;
    expect(classes.contains('text-positive')).toBe(tone === 'positive');
    expect(classes.contains('bg-positive-tint')).toBe(tone === 'positive');
    expect(classes.contains('text-negative')).toBe(tone === 'negative');
    expect(classes.contains('bg-negative-tint')).toBe(tone === 'negative');
    expect(classes.contains('text-muted-foreground')).toBe(tone === 'flat');
    expect(classes.contains('bg-muted')).toBe(tone === 'flat');
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [DeltaPill] }).compileComponents();

    fixture = TestBed.createComponent(DeltaPill);
    host = fixture.nativeElement as HTMLElement;
  });

  it('should render amount and percent with base pill classes', async () => {
    await render({ amount: 5853.63, deltaPercent: 18.76, format: 'currency', goodWhen: 'up' });

    expect(visibleText()).toBe('▲ $5,853.63 · 18.8%');
    expect(host.getAttribute('aria-label')).toBe('up $5,853.63, 18.8 percent');
    for (const cls of [
      'inline-flex',
      'items-center',
      'gap-1',
      'rounded-full',
      'px-2',
      'py-0.5',
      'text-xs',
      'font-medium',
    ]) {
      expect(host.classList.contains(cls)).toBe(true);
    }
  });

  it('should hide the glyph from assistive tech', async () => {
    await render({ amount: 10 });

    expect(host.querySelector('span')?.getAttribute('aria-hidden')).toBe('true');
  });

  describe('percent only', () => {
    it('should take direction from the percent', async () => {
      await render({ deltaPercent: 2.13, goodWhen: 'up' });

      expect(fixture.componentInstance.direction()).toBe('up');
      expect(visibleText()).toBe('▲ 2.1%');
      expect(host.getAttribute('aria-label')).toBe('up 2.1 percent');
      expectTone('positive');
    });

    it('should be positive when spending falls and goodWhen is down', async () => {
      await render({ deltaPercent: -9.69, goodWhen: 'down' });

      expect(visibleText()).toBe('▼ 9.7%');
      expectTone('positive');
    });

    it('should be negative when spending rises and goodWhen is down', async () => {
      await render({ deltaPercent: 12, goodWhen: 'down' });

      expectTone('negative');
    });

    it('should render flat with no figures when the percent is null', async () => {
      await render({ deltaPercent: null, goodWhen: 'up' });

      expect(fixture.componentInstance.direction()).toBe('flat');
      expect(visibleText()).toBe('–');
      expectTone('flat');
    });
  });

  describe('amount', () => {
    it('should be negative when going down and goodWhen is up', async () => {
      await render({ amount: -120, format: 'currency', goodWhen: 'up' });

      expect(visibleText()).toBe('▼ $120.00');
      expect(host.getAttribute('aria-label')).toBe('down $120.00');
      expectTone('negative');
    });

    it('should group digits for the number format', async () => {
      await render({ amount: 1234, format: 'number' });

      expect(visibleText()).toBe('▲ 1,234');
      expect(host.getAttribute('aria-label')).toBe('up 1,234');
    });

    it('should stay neutral without goodWhen', async () => {
      await render({ amount: 4 });

      expect(fixture.componentInstance.direction()).toBe('up');
      expectTone('flat');
    });

    it('should take direction from the amount when both are given', async () => {
      await render({ amount: -5, deltaPercent: 2, goodWhen: 'up' });

      expect(fixture.componentInstance.direction()).toBe('down');
    });

    it('should hide the separator when the percent is null', async () => {
      await render({ amount: 120, deltaPercent: null, format: 'currency' });

      expect(visibleText()).toBe('▲ $120.00');
    });
  });

  describe('zero change', () => {
    it('should render flat and neutral regardless of goodWhen', async () => {
      await render({ amount: 0, deltaPercent: 0, format: 'currency', goodWhen: 'down' });

      expect(fixture.componentInstance.direction()).toBe('flat');
      expectTone('flat');
      expect(visibleText()).toBe('– $0.00 · 0%');
      expect(host.getAttribute('aria-label')).toBe('no change $0.00, 0 percent');
    });
  });

  describe('suffix', () => {
    it('should show and read the suffix after the figures', async () => {
      await render({ amount: -500, format: 'currency', suffix: 'overspent' });

      expect(visibleText()).toBe('▼ $500.00 overspent');
      expect(host.getAttribute('aria-label')).toBe('down $500.00 overspent');
    });
  });
});
