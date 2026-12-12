import { HttpClient } from '@angular/common/http';
import { Injectable, Signal, inject, resource } from '@angular/core';

import { TimePeriod } from '../../shared/data/time-period';
import { formatDateOnly } from '../api/date-only';
import {
  getApiTransactions,
  getApiTransactionsDailySummary,
  getApiTransactionsSummary,
} from '../api/generated/sdk.gen';
import type { GetApiTransactionsData } from '../api/generated/types.gen';
import { normalizeListResult } from '../api/list-result';

export type {
  DailySummaryResponse,
  DailyTransactionSummary as DailyTransactionPoint,
  TransactionDto as Transaction,
  TransactionPeriodSummary,
  TransactionSummaryResponse,
} from '../api/generated/types.gen';

export interface TransactionFilters {
  startDate?: string;
  endDate?: string;
  minAmount?: number;
  maxAmount?: number;
  transactionTypeCodes?: string[];
  transactionCategoryCodes?: string[];
  accountIds?: string[];
  search?: string;
}

interface ListTransactionsParams extends TransactionFilters {
  page: number;
  pageSize: number;
  sortField: string;
  sortDirection: string;
}

type TransactionsQuery = NonNullable<GetApiTransactionsData['query']>;

function toTransactionsQuery(params: ListTransactionsParams): TransactionsQuery {
  return {
    page: params.page,
    pageSize: params.pageSize,
    sortField: params.sortField || undefined,
    sortDirection: params.sortDirection || undefined,
    startDate: params.startDate || undefined,
    endDate: params.endDate || undefined,
    minAmount: params.minAmount,
    maxAmount: params.maxAmount,
    transactionTypeCodes: nonEmpty(params.transactionTypeCodes),
    transactionCategoryCodes: nonEmpty(params.transactionCategoryCodes),
    accountIds: nonEmpty(params.accountIds),
    search: params.search || undefined,
  };
}

function nonEmpty(values: string[] | undefined): string[] | undefined {
  return values?.length ? values : undefined;
}

@Injectable({
  providedIn: 'root',
})
export class TransactionClient {
  private readonly httpClient = inject(HttpClient);

  listTransactions(
    pageSignal: Signal<number>,
    pageSizeSignal: Signal<number>,
    sortFieldSignal: Signal<string>,
    sortDirectionSignal: Signal<string>,
    filtersSignal: Signal<TransactionFilters>,
  ) {
    return resource({
      params: () => ({
        page: pageSignal(),
        pageSize: pageSizeSignal(),
        sortField: sortFieldSignal(),
        sortDirection: sortDirectionSignal(),
        ...filtersSignal(),
      }),
      loader: async ({ params }) => {
        const response = await getApiTransactions({
          httpClient: this.httpClient,
          query: toTransactionsQuery(params),
          throwOnError: true,
        });
        return normalizeListResult(response.data);
      },
    });
  }

  transactionSummaryResource(
    recordedDateSignal: Signal<Date | null>,
    timePeriodSignal: Signal<TimePeriod>,
  ) {
    return resource({
      params: () => ({
        recordedDate: formatDateOnly(recordedDateSignal()),
        timePeriod: timePeriodSignal(),
      }),
      loader: async ({ params }) => {
        const response = await getApiTransactionsSummary({
          httpClient: this.httpClient,
          query: params,
          throwOnError: true,
        });
        return response.data;
      },
    });
  }

  dailyTransactionSummaryResource(
    recordedDateSignal: Signal<Date | null>,
    timePeriodSignal: Signal<TimePeriod>,
  ) {
    return resource({
      params: () => ({
        recordedDate: formatDateOnly(recordedDateSignal()),
        timePeriod: timePeriodSignal(),
      }),
      loader: async ({ params }) => {
        const response = await getApiTransactionsDailySummary({
          httpClient: this.httpClient,
          query: params,
          throwOnError: true,
        });
        return response.data;
      },
    });
  }
}
