import { CurrencyPipe } from '@angular/common';
import {
  Component,
  computed,
  DEFAULT_CURRENCY_CODE,
  inject,
  input,
  LOCALE_ID,
  model,
} from '@angular/core';

import { HLM_CHART_THEME, HlmChartImports, hlmChartTooltip } from '@spartan-ng/helm/chart';
import { HlmToggleGroupImports } from '@spartan-ng/helm/toggle-group';
import { areaY, d3Curve, defineChart, dot, lineY, ruleY } from '@tanstack/charts';
import { scaleLinear } from '@tanstack/charts/scales/linear';
import { scaleUtc } from 'd3-scale';
import { curveMonotoneX } from 'd3-shape';

import { LookbackRange, Networth } from '../../../../core/data-access/insight-client';
import { DeltaPill } from '../../../../shared/ui/delta-pill/delta-pill';

export const NET_WORTH_RANGE_OPTIONS: readonly { value: LookbackRange; label: string }[] = [
  { value: 'OneMonth', label: '1M' },
  { value: 'ThreeMonths', label: '3M' },
  { value: 'SixMonths', label: '6M' },
  { value: 'OneYear', label: '1Y' },
  { value: 'All', label: 'All' },
];

interface NetWorthPoint {
  date: Date;
  networth: number;
}

const CHART_HEIGHT = 140;
const CURVE = d3Curve(curveMonotoneX);

/**
 * Home "Net worth" tile: the current total, its change over the selected lookback range, and a
 * net worth area chart with a 1M / 3M / 6M / 1Y / All range picker.
 */
@Component({
  selector: 'app-net-worth-tile',
  imports: [CurrencyPipe, DeltaPill, HlmChartImports, HlmToggleGroupImports],
  templateUrl: './net-worth-tile.html',
  styleUrl: './net-worth-tile.css',
})
export class NetWorthTile {
  /** The net worth series and totals for the selected range. */
  readonly data = input.required<Networth>();
  /** The selected lookback range; two-way bindable. */
  readonly range = model.required<LookbackRange>();
  /** True while a new range is loading; the current figures stay visible but dimmed. */
  readonly refreshing = input(false);

  readonly rangeOptions = NET_WORTH_RANGE_OPTIONS;

  private readonly currencyPipe = new CurrencyPipe(
    inject(LOCALE_ID),
    inject(DEFAULT_CURRENCY_CODE),
  );
  private readonly monthFormat = new Intl.DateTimeFormat(inject(LOCALE_ID), {
    month: 'short',
    timeZone: 'UTC',
  });
  private readonly dayFormat = new Intl.DateTimeFormat(inject(LOCALE_ID), {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });

  /** The timeline as chart points, oldest first. Dates are UTC days. */
  readonly points = computed<NetWorthPoint[]>(() =>
    this.data().networthTimeline.map(entry => ({
      date: new Date(entry.date),
      networth: entry.networth,
    })),
  );

  readonly chartOptions = computed(() => {
    const points = this.points();
    const last = points.at(-1);
    const [low, high] = this.valueDomain(points);

    return {
      definition: defineChart(
        {
          marks: [
            // The fill runs down to the bottom of the plot (the domain minimum), not to $0.
            areaY(points, {
              x: 'date',
              y1: low,
              y2: 'networth',
              fill: 'url(#fill)',
              fillOpacity: 1,
              curve: CURVE,
            }),
            ruleY([low], { stroke: 'var(--horizon)', strokeWidth: 1 }),
            lineY(points, {
              x: 'date',
              y: 'networth',
              stroke: 'var(--chart-1)',
              strokeWidth: 1.75,
              curve: CURVE,
            }),
            dot(last ? [last] : [], {
              x: 'date',
              y: 'networth',
              r: 3.5,
              fill: 'var(--chart-1)',
              stroke: 'var(--background)',
              strokeWidth: 2,
            }),
          ],
          gradients: [
            {
              id: 'fill',
              y1: 1,
              y2: 0,
              stops: [
                { offset: 0, color: 'var(--chart-1)', opacity: 0 },
                { offset: 1, color: 'var(--chart-1)', opacity: 0.22 },
              ],
            },
          ],
          scales: {
            x: {
              scale: scaleUtc,
              axis: {
                line: false,
                ticks: { spacing: 72, size: 0, padding: 10, format: this.tickLabel },
              },
            },
            y: { scale: scaleLinear().domain([low, high]), axis: false, grid: false },
          },
          theme: HLM_CHART_THEME,
        },
        {
          focus: 'nearest-x',
          tooltip: hlmChartTooltip({
            items: [
              { channel: 'x', label: 'Date', text: point => this.dayLabel(point.xValue) },
              { channel: 'y', label: 'Net worth', text: point => this.currency(point.yValue) },
            ],
          }),
        },
      ),
      ariaLabel: 'Net worth over time',
      ariaDescription: last
        ? `Net worth from ${this.dayLabel(points[0].date)} to ${this.dayLabel(last.date)}.`
        : undefined,
      height: CHART_HEIGHT,
      idPrefix: 'net-worth',
    };
  });

  /** Month ticks read "NOV"; ticks inside a month (short ranges) read "NOV 4". */
  private readonly tickLabel = (value: Date): string => {
    const month = this.monthFormat.format(value).toUpperCase();
    return value.getUTCDate() === 1 ? month : `${month} ${value.getUTCDate()}`;
  };

  private dayLabel(value: unknown): string {
    return value instanceof Date ? this.dayFormat.format(value) : String(value);
  }

  private currency(value: unknown): string {
    return typeof value === 'number' ? (this.currencyPipe.transform(value) ?? '') : String(value);
  }

  /** The y-domain, padded so the line never touches the plot edges. */
  private valueDomain(points: readonly NetWorthPoint[]): [number, number] {
    if (points.length === 0) {
      return [0, 1];
    }
    const values = points.map(point => point.networth);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const padding = (max - min) * 0.1 || Math.abs(max) * 0.05 || 1;
    return [min - padding, max + padding];
  }
}
