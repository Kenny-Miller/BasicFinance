import { CurrencyPipe } from '@angular/common';
import {
  Component,
  computed,
  DEFAULT_CURRENCY_CODE,
  inject,
  input,
  LOCALE_ID,
} from '@angular/core';

import { HLM_CHART_THEME, HlmChartImports, hlmChartTooltip } from '@spartan-ng/helm/chart';
import { ChartPoint, d3Curve, defineChart, dot, lineY, ruleY } from '@tanstack/charts';
import { scaleLinear } from '@tanstack/charts/scales/linear';
import { curveMonotoneX } from 'd3-shape';

import { SpendingOverTime } from '../../../../core/data-access/insight-client';
import { TodayService } from '../../../../core/time/today.service';
import { DeltaPill } from '../../../../shared/ui/delta-pill/delta-pill';

/** One day of the period: cumulative spend this period (to today) and last period. */
export interface SpendingPoint {
  day: number;
  /** Null for days after today. */
  current: number | null;
  previous: number;
}

const CHART_HEIGHT = 140;
const CURVE = d3Curve(curveMonotoneX);
const DAY_MS = 86_400_000;
const TICK_DAYS = [1, 8, 15, 22, 29];

/**
 * Home "Spending" tile: spend so far this month against last month, with cumulative spend
 * drawn as a solid line (this month, up to today) over a dashed line (last month).
 */
@Component({
  selector: 'app-spending-tile',
  imports: [CurrencyPipe, DeltaPill, HlmChartImports],
  templateUrl: './spending-tile.html',
  styleUrl: './spending-tile.css',
})
export class SpendingTile {
  readonly data = input.required<SpendingOverTime>();

  private readonly today = inject(TodayService).today;
  private readonly currencyPipe = new CurrencyPipe(
    inject(LOCALE_ID),
    inject(DEFAULT_CURRENCY_CODE),
  );
  private readonly monthLongFormat = new Intl.DateTimeFormat(inject(LOCALE_ID), {
    month: 'long',
    timeZone: 'UTC',
  });
  private readonly monthShortFormat = new Intl.DateTimeFormat(inject(LOCALE_ID), {
    month: 'short',
    timeZone: 'UTC',
  });

  private readonly periodStart = computed(() => new Date(this.data().page.windowStart));
  private readonly previousStart = computed(() => new Date(this.data().previousPeriodStart));

  /** e.g. "November". */
  readonly monthName = computed(() => this.monthLongFormat.format(this.periodStart()));
  /** e.g. "October". */
  readonly previousMonthName = computed(() => this.monthLongFormat.format(this.previousStart()));

  /**
   * The last day of the period that has happened. The API repeats the latest total after today,
   * so the current line stops here. Past periods run to their end.
   */
  readonly lastDay = computed(() => {
    const data = this.data();
    const length = data.currentTimeline.length;
    if (data.page.nextAsOf !== null) {
      return length;
    }
    // Today is a local date; the period starts on a UTC day. Compare them as UTC days.
    const today = this.today();
    const todayUtc = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
    const elapsed = Math.round((todayUtc - this.periodStart().getTime()) / DAY_MS) + 1;
    return Math.min(Math.max(elapsed, 1), length);
  });

  readonly points = computed<SpendingPoint[]>(() => {
    const { currentTimeline, previousTimeline } = this.data();
    const lastDay = this.lastDay();
    return previousTimeline.map((previous, index) => {
      const current = currentTimeline.at(index);
      return {
        day: previous.day,
        current: current && current.day <= lastDay ? current.amount : null,
        previous: previous.amount,
      };
    });
  });

  readonly chartOptions = computed(() => {
    const points = this.points();
    const currentPoints = points.filter(point => point.current !== null);
    const last = currentPoints.at(-1);
    const high = this.maxSpend(points);
    const length = points.length;
    const month = this.monthShortFormat.format(this.periodStart()).toUpperCase();

    return {
      definition: defineChart(
        {
          marks: [
            ruleY([0], { stroke: 'var(--horizon)', strokeWidth: 1 }),
            lineY(points, {
              x: 'day',
              y: 'previous',
              stroke: 'var(--chart-previous)',
              strokeWidth: 1.5,
              strokeDasharray: '4 4',
              curve: CURVE,
            }),
            lineY(currentPoints, {
              x: 'day',
              y: 'current',
              stroke: 'var(--chart-spend)',
              strokeWidth: 1.75,
              curve: CURVE,
            }),
            dot(last ? [last] : [], {
              x: 'day',
              y: 'current',
              r: 3.5,
              fill: 'var(--chart-spend)',
              stroke: 'var(--background)',
              strokeWidth: 2,
            }),
          ],
          scales: {
            x: {
              scale: scaleLinear().domain([1, Math.max(length, 2)]),
              axis: {
                line: false,
                ticks: {
                  values: TICK_DAYS.filter(day => day <= length),
                  size: 0,
                  padding: 10,
                  format: (day: number) => `${month} ${day}`,
                },
              },
            },
            y: { scale: scaleLinear().domain([0, high * 1.1 || 1]), axis: false, grid: false },
          },
          theme: HLM_CHART_THEME,
        },
        {
          focus: 'nearest-x',
          tooltip: hlmChartTooltip<SpendingPoint>({
            content: focused => this.tooltip(focused, month),
          }),
        },
      ),
      ariaLabel: `Cumulative spending in ${this.monthName()} against ${this.previousMonthName()}`,
      height: CHART_HEIGHT,
      idPrefix: 'spending',
    };
  });

  private tooltip(focused: readonly ChartPoint<SpendingPoint>[], month: string) {
    const point = focused[0]?.datum;
    if (!point) {
      return { rows: [] };
    }
    const rows = [
      {
        label: this.previousMonthName(),
        value: this.currency(point.previous),
        color: 'var(--chart-previous)',
      },
    ];
    if (point.current !== null) {
      rows.unshift({
        label: this.monthName(),
        value: this.currency(point.current),
        color: 'var(--chart-spend)',
      });
    }
    return { title: `${month} ${point.day}`, rows };
  }

  private currency(value: number): string {
    return this.currencyPipe.transform(value) ?? '';
  }

  private maxSpend(points: readonly SpendingPoint[]): number {
    return points.reduce((max, point) => Math.max(max, point.previous, point.current ?? 0), 0);
  }
}
