import { Component, computed, input, linkedSignal, model, signal } from '@angular/core';
import { form, FormField, FormRoot } from '@angular/forms/signals';

import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideListFilter, lucideSearch, lucideX } from '@ng-icons/lucide';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';

import { Account } from '../../../../core/data-access/account-client';
import { TransactionCategory } from '../../../../core/data-access/transaction-category-client';
import { TransactionFilters } from '../../../../core/data-access/transaction-client';
import { TransactionType } from '../../../../core/data-access/transaction-type-client';
import { labelFor, SelectOption } from '../../../../shared/data/select-option';
import { injectFormatters } from '../../../../shared/format/formatters';
import { TransactionFiltersForm } from '../transaction-filters-form/transaction-filters-form';

interface FilterChip {
  key: string;
  label: string;
  filters: (keyof TransactionFilters)[];
}

function rangeLabel(
  from: string | undefined,
  to: string | undefined,
  [fromName, toName]: [string, string],
): string | undefined {
  if (from && to) {
    return `${from} – ${to}`;
  }
  if (from) {
    return `${fromName} ${from}`;
  }
  return to ? `${toName} ${to}` : undefined;
}

function sameValue(a: unknown, b: unknown): boolean {
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((value, index) => value === b[index]);
  }

  return a === b;
}

function sameFilters(a: TransactionFilters, b: TransactionFilters): boolean {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]) as Set<keyof TransactionFilters>;
  return [...keys].every(key => sameValue(a[key], b[key]));
}

@Component({
  imports: [
    FormRoot,
    FormField,
    NgIcon,
    HlmBadgeImports,
    HlmButtonImports,
    HlmDialogImports,
    HlmInputGroupImports,
    TransactionFiltersForm,
  ],
  providers: [provideIcons({ lucideListFilter, lucideSearch, lucideX })],
  selector: 'app-transaction-filter-tile',
  styleUrl: './transaction-filter-tile.css',
  templateUrl: './transaction-filter-tile.html',
})
export class TransactionFilterTile {
  /** Formatters for the app's locale and default currency. */
  private readonly formatters = injectFormatters();

  /**
   * The filters applied to the transaction list; set when a search, an applied filter change or a
   * cleared chip changes them.
   */
  readonly filters = model.required<TransactionFilters>();

  /** The list of available accounts. */
  readonly accounts = input<Account[]>([]);

  /** The list of available transaction types. */
  readonly transactionTypes = input<TransactionType[]>([]);

  /** The list of available transaction categories. */
  readonly transactionCategories = input<TransactionCategory[]>([]);

  /** The search text currently applied. */
  private readonly appliedSearch = computed(() => this.filters().search ?? '');

  /** The search box text; only reset when the applied search itself changes. */
  protected readonly searchModel = linkedSignal(this.appliedSearch);

  /** The search form, which applies the search text when submitted. */
  protected readonly searchForm = form(this.searchModel, {
    submission: {
      action: async () => {
        this.apply({ ...this.filters(), search: this.searchModel().trim() || undefined });
        return undefined;
      },
    },
  });

  protected readonly filtersDialogState = signal<'open' | 'closed'>('closed');

  private readonly typeOptions = computed<SelectOption[]>(() =>
    this.transactionTypes().map(type => ({ value: type.code, label: type.name })),
  );
  private readonly categoryOptions = computed<SelectOption[]>(() =>
    this.transactionCategories().map(category => ({
      value: category.code,
      label: category.name,
    })),
  );
  private readonly accountOptions = computed<SelectOption[]>(() =>
    this.accounts().map(account => ({ value: account.id, label: account.name })),
  );

  /** One removable chip per applied filter group, search excluded. */
  protected readonly chips = computed<FilterChip[]>(() => {
    const filters = this.filters();
    const chips: FilterChip[] = [];

    const dateLabel = rangeLabel(
      filters.startDate && this.formatters.day(new Date(filters.startDate)),
      filters.endDate && this.formatters.day(new Date(filters.endDate)),
      ['From', 'To'],
    );
    if (dateLabel) {
      chips.push({ key: 'date', label: dateLabel, filters: ['startDate', 'endDate'] });
    }

    const amountLabel = rangeLabel(
      filters.minAmount === undefined ? undefined : this.formatters.currency(filters.minAmount),
      filters.maxAmount === undefined ? undefined : this.formatters.currency(filters.maxAmount),
      ['Min', 'Max'],
    );
    if (amountLabel) {
      chips.push({ key: 'amount', label: amountLabel, filters: ['minAmount', 'maxAmount'] });
    }

    const lists = [
      ['transactionTypeCodes', 'Type', this.typeOptions()],
      ['transactionCategoryCodes', 'Category', this.categoryOptions()],
      ['accountIds', 'Account', this.accountOptions()],
    ] as const;
    for (const [key, name, options] of lists) {
      const values = filters[key];
      if (values?.length) {
        const first = labelFor(options, values[0]);
        const more = values.length > 1 ? ` +${values.length - 1}` : '';
        chips.push({ key, label: `${name}: ${first}${more}`, filters: [key] });
      }
    }

    return chips;
  });

  /** Applies the filters from the dialog, keeping the applied search, and closes it. */
  protected applyFilters(filters: TransactionFilters): void {
    this.apply({ ...filters, search: this.filters().search });
    this.filtersDialogState.set('closed');
  }

  protected clearSearch(): void {
    this.searchModel.set('');
    this.apply({ ...this.filters(), search: undefined });
  }

  protected removeChip(chip: FilterChip): void {
    const filters = { ...this.filters() };
    for (const key of chip.filters) {
      delete filters[key];
    }
    this.apply(filters);
  }

  /** Clears all filters and search text. */
  protected clearAll(): void {
    this.apply({});
  }

  private apply(filters: TransactionFilters): void {
    if (!sameFilters(filters, this.filters())) {
      this.filters.set(filters);
    }
  }
}
