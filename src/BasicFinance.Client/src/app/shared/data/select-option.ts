/** A value and display label for a select item. */
export interface SelectOption {
  value: string;
  label: string;
}

/**
 * Finds the display label for a select value.
 * @param options The options to search.
 * @param value The selected value.
 * @returns The option's label, or the value itself when no option matches.
 */
export function labelFor(options: readonly SelectOption[], value: string): string {
  return options.find(option => option.value === value)?.label ?? value;
}
