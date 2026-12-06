import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DeltaFormat, DeltaGoodWhen, DeltaPill } from './delta-pill';

interface PillInputs {
  amount: number;
  percent?: number | null;
  goodWhen?: DeltaGoodWhen;
  format?: DeltaFormat;
  suffix?: string;
}

describe('DeltaPill', () => {
  let fixture: ComponentFixture<DeltaPill>;
  let host: HTMLElement;

  async function render(inputs: PillInputs): Promise<void> {
    fixture.componentRef.setInput('amount', inputs.amount);
    if (inputs.percent !== undefined) {
      fixture.componentRef.setInput('percent', inputs.percent);
    }
    if (inputs.goodWhen) {
      fixture.componentRef.setInput('goodWhen', inputs.goodWhen);
    }
    if (inputs.format) {
      fixture.componentRef.setInput('format', inputs.format);
    }
    if (inputs.suffix) {
      fixture.componentRef.setInput('suffix', inputs.suffix);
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
    await TestBed.configureTestingModule({
      imports: [DeltaPill],
    }).compileComponents();

    fixture = TestBed.createComponent(DeltaPill);
    host = fixture.nativeElement as HTMLElement;
  });

  it('should render the target look with base pill classes', async () => {
    await render({ amount: 5853.63, percent: 18.8 });

    expect(visibleText()).toBe('▲ $5,853.63 · 18.8%');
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
    await render({ amount: 10, percent: 1 });

    expect(host.querySelector('span')?.getAttribute('aria-hidden')).toBe('true');
  });

  describe('colouring', () => {
    it('should be positive when going up and goodWhen is up', async () => {
      await render({ amount: 120, percent: 12, goodWhen: 'up' });

      expect(fixture.componentInstance.direction()).toBe('up');
      expectTone('positive');
    });

    it('should be negative when going down and goodWhen is up', async () => {
      await render({ amount: -120, percent: -12, goodWhen: 'up' });

      expect(fixture.componentInstance.direction()).toBe('down');
      expectTone('negative');
      expect(visibleText()).toBe('▼ $120.00 · 12%');
    });

    it('should be negative when spending goes up 12% and goodWhen is down', async () => {
      await render({ amount: 120, percent: 12, goodWhen: 'down' });

      expect(fixture.componentInstance.direction()).toBe('up');
      expectTone('negative');
    });

    it('should be positive when spending goes down and goodWhen is down', async () => {
      await render({ amount: -120, percent: -12, goodWhen: 'down' });

      expect(fixture.componentInstance.direction()).toBe('down');
      expectTone('positive');
    });
  });

  describe('zero change', () => {
    it('should render flat and neutral regardless of goodWhen', async () => {
      await render({ amount: 0, percent: 0, goodWhen: 'down' });

      expect(fixture.componentInstance.direction()).toBe('flat');
      expectTone('flat');
      expect(visibleText()).toBe('– $0.00 · 0%');
      expect(host.getAttribute('aria-label')).toBe('no change $0.00, 0 percent');
    });
  });

  describe('format', () => {
    it('should show amount and percent for both', async () => {
      await render({ amount: 120, percent: 12, format: 'both' });

      expect(visibleText()).toBe('▲ $120.00 · 12%');
    });

    it('should show only the amount for currency', async () => {
      await render({ amount: 120, percent: 12, format: 'currency' });

      expect(visibleText()).toBe('▲ $120.00');
      expect(host.getAttribute('aria-label')).toBe('up $120.00');
    });

    it('should show only the percent for percent', async () => {
      await render({ amount: 120, percent: 12.34, format: 'percent' });

      expect(visibleText()).toBe('▲ 12.3%');
      expect(host.getAttribute('aria-label')).toBe('up 12.3 percent');
    });

    it('should take direction from percent for percent format', async () => {
      await render({ amount: 5, percent: -2, format: 'percent' });

      expect(fixture.componentInstance.direction()).toBe('down');
      expectTone('negative');
    });

    it('should hide the percent when it is null', async () => {
      await render({ amount: 120, percent: null, format: 'both' });

      expect(visibleText()).toBe('▲ $120.00');
      expect(host.getAttribute('aria-label')).toBe('up $120.00');
    });
  });

  describe('suffix', () => {
    it('should show and read the suffix after the figures', async () => {
      await render({ amount: -500, format: 'currency', suffix: 'overspent' });

      expect(visibleText()).toBe('▼ $500.00 overspent');
      expect(host.getAttribute('aria-label')).toBe('down $500.00 overspent');
    });
  });

  describe('aria-label', () => {
    it('should read the full change', async () => {
      await render({ amount: 120, percent: 12 });

      expect(host.getAttribute('aria-label')).toBe('up $120.00, 12 percent');
    });

    it('should read the target example', async () => {
      await render({ amount: 5853.63, percent: 18.8 });

      expect(host.getAttribute('aria-label')).toBe('up $5,853.63, 18.8 percent');
    });

    it('should read a decrease with absolute values', async () => {
      await render({ amount: -42.5, percent: -3.25 });

      expect(host.getAttribute('aria-label')).toBe('down $42.50, 3.3 percent');
    });
  });
});
