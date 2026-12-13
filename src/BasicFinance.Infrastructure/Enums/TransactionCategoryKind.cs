namespace BasicFinance.Infrastructure.Enums;

/// <summary>
/// How a transaction category moves money. Values are the ids of the <see cref="Entities.TransactionCategoryKind"/> rows.
/// </summary>
public enum TransactionCategoryKind
{
    /// <summary>
    /// Money spent. Counted as spend in insights.
    /// </summary>
    Spending = 1,
    /// <summary>
    /// Money earned. Counted as income in insights.
    /// </summary>
    Income = 2,
    /// <summary>
    /// Money moved between the user's own accounts. Left out of insight totals.
    /// </summary>
    Transfer = 3,
    /// <summary>
    /// Explicitly ignored. Left out of insight totals.
    /// </summary>
    Ignored = 4,
}
