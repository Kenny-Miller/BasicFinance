import { computed, inject, Resource, Service, Signal } from '@angular/core';

import {
  AccountBalance,
  ApiClient,
  LookbackRange,
  MyInstitution,
} from '../../core/data-access/api-client';
import { combineResources } from '../../core/resource/combine-resources';
import { mapResource } from '../../core/resource/map-resource';
import { withPreviousValue } from '../../core/resource/with-previous-value';
import { GlobalStore } from '../../core/store/global-store';

/** How many transactions the Activity section shows, newest first. */
export const TRANSACTION_COUNT = 5;

/**
 * Institution page store, provided by the page. It holds no state: each method takes the signals a
 * tile depends on and returns that tile's resource, which refetches when they change. Methods that
 * return a resource create it, so call them once, from a field initializer or the constructor.
 *
 * Every request waits (stays idle) while the institution is `undefined`.
 */
@Service({ autoProvided: false })
export class InstitutionStore {
  private readonly api = inject(ApiClient);
  private readonly globalStore = inject(GlobalStore);

  /** The user's institution with `institutionId`, or `undefined` when it is not one of theirs. */
  institution(institutionId: Signal<number>): Signal<MyInstitution | undefined> {
    return computed(() =>
      this.globalStore.institutions().find(x => x.institutionId === institutionId()),
    );
  }

  /** The institution's balance series. Keeps it while a new range loads, but never across institutions. */
  networth(institution: Signal<MyInstitution | undefined>, range: Signal<LookbackRange>) {
    const institutionCode = () => institution()?.institutionCode;
    return withPreviousValue(
      this.api.networth(() => {
        const code = institutionCode();
        return code === undefined ? undefined : { range: range(), institutionCode: code };
      }),
      institutionCode,
    );
  }

  /** The institution's accounts with their balances for the current month. */
  accounts(institution: Signal<MyInstitution | undefined>) {
    const balances = this.api.accountBalancesByAccount(() => {
      const code = institution()?.institutionCode;
      return code === undefined ? undefined : { timePeriod: 'Monthly', institutionCode: code };
    });
    return mapResource(balances, x => x.accounts);
  }

  /**
   * The Activity tile's accounts (for its tabs) and the institution's newest transactions, narrowed
   * to accounts of `accountTypeCode` when it is set. Keeps the list while another account type
   * loads, but never across institutions. Reloading it reloads `accounts` too.
   * @param accounts The page's accounts resource, so both tiles show the same accounts.
   */
  activity(
    institution: Signal<MyInstitution | undefined>,
    accountTypeCode: Signal<string | null>,
    accounts: Resource<AccountBalance[] | undefined>,
  ) {
    const institutionCode = () => institution()?.institutionCode;
    const transactions = this.api.transactions(() => {
      const code = institutionCode();
      if (code === undefined) {
        return undefined;
      }
      const typeCode = accountTypeCode();
      return {
        page: 1,
        pageSize: TRANSACTION_COUNT,
        sortField: 'date',
        sortDirection: 'desc',
        institutionCodes: [code],
        accountTypeCodes: typeCode ? [typeCode] : undefined,
      };
    });

    return mapResource(
      combineResources({
        accounts,
        transactions: withPreviousValue(transactions, institutionCode),
      }),
      ({ accounts, transactions }) => ({ accounts, transactions: transactions.items }),
    );
  }
}
