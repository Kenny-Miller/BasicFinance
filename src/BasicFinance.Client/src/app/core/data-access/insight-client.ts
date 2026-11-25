import { HttpClient } from '@angular/common/http';
import { Injectable, Signal, inject, resource, signal } from '@angular/core';

import { TimePeriod } from '../../shared/data/time-period';
import {
  getApiInsightsAccountBalancesByAccount,
  getApiInsightsAccountBalancesByType,
  getApiInsightsCashflowOverTime,
  getApiInsightsNetworth,
  getApiInsightsSpendingOverTime,
} from '../api/generated/sdk.gen';
import type { LookbackRange } from '../api/generated/types.gen';

export type {
  AccountBalance,
  GetAccountBalancesByAccountResponse as AccountBalancesByAccount,
  GetAccountBalancesByTypeResponse as AccountBalancesByType,
  AccountTypeBalance,
  GetCashflowOverTimeResponse as CashflowOverTime,
  CumulativeSpend,
  InsightPage,
  LookbackRange,
  MonthlyCashflow,
  GetNetworthResponse as Networth,
  NetworthOverTime,
  GetSpendingOverTimeResponse as SpendingOverTime,
} from '../api/generated/types.gen';

export interface InsightFilters {
  /**
   * The day to report on, defaulting to today. Pass an `InsightPage`'s `previousAsOf` or `nextAsOf`
   * unchanged: they are UTC timestamps, so reformatting them as local dates can shift the day.
   */
  asOf?: string | null;
  /** Limits the insight to one institution. */
  institutionId?: number | null;
}

function toInsightQuery(filters: InsightFilters) {
  return {
    asOf: filters.asOf ?? undefined,
    institutionId: filters.institutionId ?? undefined,
  };
}

@Injectable({
  providedIn: 'root',
})
export class InsightClient {
  private readonly httpClient = inject(HttpClient);

  networthResource(
    rangeSignal: Signal<LookbackRange> = signal('OneYear'),
    filtersSignal: Signal<InsightFilters> = signal({}),
  ) {
    return resource({
      params: () => ({ range: rangeSignal(), ...toInsightQuery(filtersSignal()) }),
      loader: async ({ params }) => {
        const response = await getApiInsightsNetworth({
          httpClient: this.httpClient,
          query: params,
          throwOnError: true,
        });
        return response.data;
      },
    });
  }

  cashflowOverTimeResource(
    rangeSignal: Signal<LookbackRange> = signal('OneYear'),
    filtersSignal: Signal<InsightFilters> = signal({}),
  ) {
    return resource({
      params: () => ({ range: rangeSignal(), ...toInsightQuery(filtersSignal()) }),
      loader: async ({ params }) => {
        const response = await getApiInsightsCashflowOverTime({
          httpClient: this.httpClient,
          query: params,
          throwOnError: true,
        });
        return response.data;
      },
    });
  }

  spendingOverTimeResource(
    timePeriodSignal: Signal<TimePeriod> = signal('Monthly'),
    filtersSignal: Signal<InsightFilters> = signal({}),
  ) {
    return resource({
      params: () => ({ timePeriod: timePeriodSignal(), ...toInsightQuery(filtersSignal()) }),
      loader: async ({ params }) => {
        const response = await getApiInsightsSpendingOverTime({
          httpClient: this.httpClient,
          query: params,
          throwOnError: true,
        });
        return response.data;
      },
    });
  }

  accountBalancesByAccountResource(
    timePeriodSignal: Signal<TimePeriod> = signal('Monthly'),
    filtersSignal: Signal<InsightFilters> = signal({}),
  ) {
    return resource({
      params: () => ({ timePeriod: timePeriodSignal(), ...toInsightQuery(filtersSignal()) }),
      loader: async ({ params }) => {
        const response = await getApiInsightsAccountBalancesByAccount({
          httpClient: this.httpClient,
          query: params,
          throwOnError: true,
        });
        return response.data;
      },
    });
  }

  accountBalancesByTypeResource(
    timePeriodSignal: Signal<TimePeriod> = signal('Monthly'),
    filtersSignal: Signal<InsightFilters> = signal({}),
  ) {
    return resource({
      params: () => ({ timePeriod: timePeriodSignal(), ...toInsightQuery(filtersSignal()) }),
      loader: async ({ params }) => {
        const response = await getApiInsightsAccountBalancesByType({
          httpClient: this.httpClient,
          query: params,
          throwOnError: true,
        });
        return response.data;
      },
    });
  }
}
