import { CurrencyPipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';

import { HLM_CHART_THEME, HlmChartImports, hlmChartTooltip } from '@spartan-ng/helm/chart';
import { barY, ChartPoint, defineChart, group } from '@tanstack/charts';
import { scaleBand } from '@tanstack/charts/scales/band';
import { scaleLinear } from '@tanstack/charts/scales/linear';

import { CashflowOverTime, MonthlyCashflow } from '../../../../core/data-access/insight-client';
import { injectFormatters } from '../../../../shared/format/formatters';
import { DeltaPill } from '../../../../shared/ui/delta-pill/delta-pill';

export type CashflowSeries = 'income' | 'spend';

/** One bar: a month's income or spending. */
export interface CashflowBar {
  /** `YYYY-MM`, unique across years. */
  key: string;
  series: CashflowSeries;
  value: number;
  /** The newest month is drawn solid; older months are faded. */
  latest: boolean;
  month: MonthlyCashflow;
}

const CHART_HEIGHT = 160;
const SERIES_COLOUR: Record<CashflowSeries, string> = {
  income: 'var(--chart-current)',
  spend: 'var(--chart-spend)',
};

/**
 * Home "Cash flow" tile: income against spending for each month of the window, the newest
 * month's net, and how much was saved across the whole window.
 */
@Component({
  selector: 'app-cashflow-tile',
  imports: [CurrencyPipe, DeltaPill, HlmChartImports],
  templateUrl: './cashflow-tile.html',
  styleUrl: './cashflow-tile.css',
})
export class CashflowTile {
  readonly data = input.required<CashflowOverTime>();

  private readonly format = injectFormatters();

  readonly months = computed(() => this.data().cashflowTimeline);
  readonly latest = computed(() => this.months().at(-1));

  /** e.g. "October". */
  readonly latestMonthName = computed(() => {
    const latest = this.latest();
    return latest ? this.monthName(latest, 'long') : '';
  });

  /** "saved" when income beat spending across the window, "overspent" otherwise. */
  readonly netLabel = computed(() => (this.data().netCashflow >= 0 ? 'saved' : 'overspent'));

  readonly bars = computed<CashflowBar[]>(() => {
    const months = this.months();
    return months.flatMap((month, index) => {
      const key = this.monthKey(month);
      const latest = index === months.length - 1;
      return [
        { key, series: 'income', value: month.income, latest, month },
        { key, series: 'spend', value: month.spend, latest, month },
      ] satisfies CashflowBar[];
    });
  });

  readonly chartOptions = computed(() => {
    const bars = this.bars();
    // Tick labels by bar key, e.g. "2026-10" → "Oct".
    const labels = new Map(
      this.months().map(month => [this.monthKey(month), this.monthName(month, 'short')]),
    );
    const high = bars.reduce((max, bar) => Math.max(max, bar.value), 0);

    return {
      definition: defineChart(
        {
          marks: [
            barY(bars, {
              x: 'key',
              y: 'value',
              z: 'series',
              fill: bar => this.barColour(bar),
              layout: group({ padding: 0.3 }),
              maxThickness: 16,
            }),
          ],
          scales: {
            x: {
              scale: () => scaleBand<string>().paddingInner(0.35).paddingOuter(0.15),
              axis: {
                line: false,
                ticks: {
                  size: 0,
                  padding: 8,
                  format: (key: string) => labels.get(key) ?? key,
                },
              },
            },
            y: {
              scale: scaleLinear()
                .domain([0, high * 1.1 || 1])
                .nice(),
              grid: true,
              axis: {
                line: false,
                ticks: {
                  count: 3,
                  size: 0,
                  padding: 8,
                  format: (value: number) => this.format.compactCurrency(value),
                },
              },
            },
          },
          theme: HLM_CHART_THEME,
        },
        {
          focus: 'nearest-x',
          tooltip: hlmChartTooltip<CashflowBar>({
            content: focused => this.tooltip(focused),
          }),
        },
      ),
      ariaLabel: 'Income and spending by month',
      height: CHART_HEIGHT,
      idPrefix: 'cashflow',
    };
  });

  private barColour(bar: CashflowBar): string {
    const colour = SERIES_COLOUR[bar.series];
    return bar.latest ? colour : `color-mix(in srgb, ${colour} 50%, transparent)`;
  }

  private tooltip(focused: readonly ChartPoint<CashflowBar>[]) {
    const month = focused[0]?.datum.month;
    if (!month) {
      return { rows: [] };
    }
    return {
      title: this.monthName(month, 'long'),
      rows: [
        { label: 'Income', value: this.format.currency(month.income), color: SERIES_COLOUR.income },
        { label: 'Spending', value: this.format.currency(month.spend), color: SERIES_COLOUR.spend },
        { label: 'Net', value: this.format.currency(month.net) },
      ],
    };
  }

  private monthKey(month: MonthlyCashflow): string {
    return `${month.year}-${String(month.month).padStart(2, '0')}`;
  }

  private monthName(month: MonthlyCashflow, style: 'short' | 'long'): string {
    const date = new Date(Date.UTC(month.year, month.month - 1, 1));
    return style === 'short' ? this.format.monthShort(date) : this.format.monthLong(date);
  }
}
