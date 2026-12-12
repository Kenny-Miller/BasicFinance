import { Component, computed, input, linkedSignal, output } from '@angular/core';
import { form, FormField, FormRoot, min } from '@angular/forms/signals';

import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDatePickerImports } from '@spartan-ng/helm/date-picker';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { parseISO } from 'date-fns';

import { formatDateOnly } from '../../../../core/api/date-only';
import { Account } from '../../../../core/data-access/account-client';
import { TransactionCategory } from '../../../../core/data-access/transaction-category-client';
import { TransactionFilters } from '../../../../core/data-access/transaction-client';
import { TransactionType } from '../../../../core/data-access/transaction-type-client';
import { labelFor, SelectOption } from '../../../../shared/data/select-option';

interface FilterDraft {
  startDate: Date | null;
  endDate: Date | null;
  minAmount: number | null;
  maxAmount: number | null;
  transactionTypeCodes: string[];
  transactionCategoryCodes: string[];
  accountIds: string[];
}

function toDraft(filters: TransactionFilters): FilterDraft {
  return {
    startDate: filters.startDate ? parseISO(filters.startDate) : null,
    endDate: filters.endDate ? parseISO(filters.endDate) : null,
    minAmount: filters.minAmount ?? null,
    maxAmount: filters.maxAmount ?? null,
    transactionTypeCodes: filters.transactionTypeCodes ?? [],
    transactionCategoryCodes: filters.transactionCategoryCodes ?? [],
    accountIds: filters.accountIds ?? [],
  };
}

function toAmountFilter(value: number | null): number | undefined {
  return value == null || Number.isNaN(value) ? undefined : value;
}

function toListFilter(values: string[]): string[] | undefined {
  return values.length > 0 ? values : undefined;
}

function labelsFor(options: readonly SelectOption[], values: string | string[]): string {
  return [values]
    .flat()
    .map(value => labelFor(options, value))
    .join(', ');
}

function toFilters(draft: FilterDraft): TransactionFilters {
  return {
    startDate: formatDateOnly(draft.startDate),
    endDate: formatDateOnly(draft.endDate),
    minAmount: toAmountFilter(draft.minAmount),
    maxAmount: toAmountFilter(draft.maxAmount),
    transactionTypeCodes: toListFilter(draft.transactionTypeCodes),
    transactionCategoryCodes: toListFilter(draft.transactionCategoryCodes),
    accountIds: toListFilter(draft.accountIds),
  };
}

@Component({
  imports: [
    FormRoot,
    FormField,
    HlmButtonImports,
    HlmDatePickerImports,
    HlmDialogImports,
    HlmFieldImports,
    HlmInputImports,
    HlmSelectImports,
  ],
  selector: 'app-transaction-filters-form',
  styleUrl: './transaction-filters-form.css',
  templateUrl: './transaction-filters-form.html',
})
export class TransactionFiltersForm {
  /** The applied filters the form starts from. */
  readonly filters = input.required<TransactionFilters>();

  /** The list of available accounts. */
  readonly accounts = input<Account[]>([]);

  /** The list of available transaction types. */
  readonly transactionTypes = input<TransactionType[]>([]);

  /** The list of available transaction categories. */
  readonly transactionCategories = input<TransactionCategory[]>([]);

  /** Emits the edited filters, search excluded, when the form is applied. */
  readonly applied = output<TransactionFilters>();

  /** Emits when the user cancels without applying. */
  readonly cancelled = output();

  /** The reactive model for the filter form. */
  protected readonly filterModel = linkedSignal(() => toDraft(this.filters()));

  /** The reactive form for the filter form. */
  protected readonly filterForm = form(
    this.filterModel,
    draft => {
      min(draft.minAmount, 0);
      min(draft.maxAmount, 0);
    },
    {
      submission: {
        action: async () => {
          this.applied.emit(toFilters(this.filterModel()));
          return undefined;
        },
      },
    },
  );

  /** The options for the transaction type select. */
  protected readonly typeOptions = computed<SelectOption[]>(() =>
    this.transactionTypes().map(type => ({ value: type.code, label: type.name })),
  );

  /** The options for the transaction category select. */
  protected readonly categoryOptions = computed<SelectOption[]>(() =>
    this.transactionCategories().map(category => ({
      value: category.code,
      label: category.name,
    })),
  );

  /** The options for the account select. */
  protected readonly accountOptions = computed<SelectOption[]>(() =>
    this.accounts().map(account => ({ value: account.id, label: account.name })),
  );

  /** Converts the selected transaction type codes to their joined labels; the multi-select passes the whole selection despite its per-item typing. */
  protected readonly typeItemToString = (codes: string | string[]) =>
    labelsFor(this.typeOptions(), codes);

  /** Converts the selected transaction category codes to their joined labels. */
  protected readonly categoryItemToString = (codes: string | string[]) =>
    labelsFor(this.categoryOptions(), codes);

  /** Converts the selected account IDs to their joined labels. */
  protected readonly accountItemToString = (ids: string | string[]) =>
    labelsFor(this.accountOptions(), ids);

  /** Resets the form to the initial filters. */
  protected resetDraft(): void {
    this.filterForm().reset(toDraft({}));
  }
}
