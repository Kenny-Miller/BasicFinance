import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';

import { formatDateOnly } from '../api/date-only';
import {
  deleteApiSpreadsheetsSpreadsheetId,
  getApiInsightsAccountBalancesByAccount,
  getApiInsightsAccountBalancesByType,
  getApiInsightsCashflowOverTime,
  getApiInsightsNetworth,
  getApiInsightsSpendingOverTime,
  getApiMyAccounts,
  getApiMyInstitutions,
  getApiReferenceData,
  getApiSpendingActivityByPeriod,
  getApiSpreadsheets,
  getApiTransactions,
  getApiTransactionsSummary,
  postApiSpreadsheets,
} from '../api/generated/sdk.gen';
import type { LookbackRange } from '../api/generated/types.gen';
import type { TimePeriod } from '../api/time-period';
import { ApiParams, apiResource } from './api-resource';

// The API's types, under the names the app uses.
export type {
  AccountDto as Account,
  AccountBalance,
  AccountBalanceDto,
  GetAccountBalancesByAccountResponse as AccountBalancesByAccount,
  GetAccountBalancesByTypeResponse as AccountBalancesByType,
  AccountTypeDto as AccountType,
  AccountTypeBalance,
  GetCashflowOverTimeResponse as CashflowOverTime,
  CumulativeSpend,
  InsightPage,
  InstitutionDto as Institution,
  LookbackRange,
  MonthlyCashflow,
  GetMyInstitutionsResponse as MyInstitution,
  GetNetworthResponse as Networth,
  NetworthOverTime,
  ReferenceDataDto as ReferenceData,
  SpendingActivity,
  SpendingByPeriod,
  GetSpendingOverTimeResponse as SpendingOverTime,
  TransactionDto as Transaction,
  TransactionCategoryDto as TransactionCategory,
  TransactionCategoryKindDto as TransactionCategoryKind,
  ListResultOfTransactionDto as TransactionList,
  TransactionPeriodSummary,
  TransactionSummaryResponse,
  TransactionTypeDto as TransactionType,
} from '../api/generated/types.gen';

/** What every insight can be narrowed to. */
interface InsightScope {
  /**
   * The day to report on, defaulting to today. Pass an `InsightPage`'s `previousAsOf` or `nextAsOf`
   * unchanged: they are UTC timestamps, so reformatting them as local dates can shift the day.
   */
  asOf?: string;
  /** Limits the insight to the institution with this code. */
  institutionCode?: string;
}

/** The query of an insight that looks back over a range ending at `asOf`. */
export interface LookbackInsightQuery extends InsightScope {
  range: LookbackRange;
}

/** The query of an insight that covers the period containing `asOf`. */
export interface PeriodInsightQuery extends InsightScope {
  timePeriod: TimePeriod;
}

/** The filters a transaction list can apply. */
export interface TransactionFilters {
  startDate?: string;
  endDate?: string;
  minAmount?: number;
  maxAmount?: number;
  transactionTypeCodes?: string[];
  transactionCategoryCodes?: string[];
  accountIds?: string[];
  accountTypeCodes?: string[];
  institutionCodes?: string[];
  search?: string;
}

/** One page of transactions: the page, its size and order, and the filters. */
export interface ListTransactionsQuery extends TransactionFilters {
  page: number;
  pageSize: number;
  sortField: string;
  sortDirection: string;
}

/** A date and the time period around it, e.g. the month containing 14 November. */
export interface PeriodQuery {
  date: Date;
  timePeriod: TimePeriod;
}

/**
 * The API, as resources. Each method takes an `ApiParams` function holding the query (an endpoint
 * without one loads once) and returns a resource, so call it in an injection context: a field
 * initializer or constructor. Holds no state.
 */
@Service()
export class ApiClient {
  private readonly httpClient = inject(HttpClient);

  // Reference data

  /** The user's active institutions. */
  myInstitutions() {
    return apiResource(options => getApiMyInstitutions(options));
  }

  /** The account types, transaction types, categories and category kinds (active rows only). */
  referenceData() {
    return apiResource(options => getApiReferenceData(options));
  }

  // Insights

  networth(params: ApiParams<LookbackInsightQuery>) {
    return apiResource((options, query) => getApiInsightsNetworth({ ...options, query }), params);
  }

  cashflowOverTime(params: ApiParams<LookbackInsightQuery>) {
    return apiResource(
      (options, query) => getApiInsightsCashflowOverTime({ ...options, query }),
      params,
    );
  }

  spendingOverTime(params: ApiParams<PeriodInsightQuery>) {
    return apiResource(
      (options, query) => getApiInsightsSpendingOverTime({ ...options, query }),
      params,
    );
  }

  accountBalancesByAccount(params: ApiParams<PeriodInsightQuery>) {
    return apiResource(
      (options, query) => getApiInsightsAccountBalancesByAccount({ ...options, query }),
      params,
    );
  }

  accountBalancesByType(params: ApiParams<PeriodInsightQuery>) {
    return apiResource(
      (options, query) => getApiInsightsAccountBalancesByType({ ...options, query }),
      params,
    );
  }

  // Accounts and transactions

  /** All of the user's active accounts, unordered. */
  myAccounts() {
    return apiResource(options => getApiMyAccounts(options));
  }

  /** A page of the user's transactions. Empty lists are left out of the URL. */
  transactions(params: ApiParams<ListTransactionsQuery>) {
    return apiResource((options, query) => getApiTransactions({ ...options, query }), params);
  }

  /** The headline totals of the period containing `date`, and of the period before it. */
  transactionSummary(params: ApiParams<PeriodQuery>) {
    return apiResource(
      (options, query) =>
        getApiTransactionsSummary({
          ...options,
          query: { recordedDate: formatDateOnly(query.date), timePeriod: query.timePeriod },
        }),
      params,
    );
  }

  /** The income, spend and per-category spending of the period containing `date`. */
  spendingByPeriod(params: ApiParams<PeriodQuery>) {
    return apiResource(
      (options, query) =>
        getApiSpendingActivityByPeriod({
          ...options,
          query: { startDate: formatDateOnly(query.date), timePeriod: query.timePeriod },
        }),
      params,
    );
  }

  // Spreadsheets

  /** The user's linked Google spreadsheets. */
  spreadsheets() {
    return apiResource(options => getApiSpreadsheets(options));
  }

  /** Links a Google spreadsheet, reading it with the user's Google OAuth token. */
  async addSpreadsheet(googleSpreadsheetId: string, googleOAuthToken: string): Promise<void> {
    await postApiSpreadsheets({
      body: { googleSpreadsheetId },
      headers: { 'x-google-auth-token': googleOAuthToken },
      httpClient: this.httpClient,
      throwOnError: true,
    });
  }

  /** Unlinks a spreadsheet. */
  async deleteSpreadsheet(spreadsheetId: string): Promise<void> {
    await deleteApiSpreadsheetsSpreadsheetId({
      httpClient: this.httpClient,
      path: { spreadsheetId },
      throwOnError: true,
    });
  }
}
