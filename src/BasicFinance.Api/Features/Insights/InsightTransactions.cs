using BasicFinance.Infrastructure;
using BasicFinance.Infrastructure.Entities;
using Microsoft.EntityFrameworkCore;
using TransactionCategoryKindEnum = BasicFinance.Infrastructure.Enums.TransactionCategoryKind;

namespace BasicFinance.Api.Features.Insights;

/// <summary>
/// Shared transaction queries used by the cash flow and spending insights endpoints.
/// </summary>
internal static class InsightTransactions
{
    /// <summary>
    /// Category kinds that move money between the user's own accounts (or are explicitly ignored). They are neither
    /// income nor spend, and would otherwise be counted twice (once leaving one account, once arriving in another).
    /// </summary>
    public static readonly int[] ExcludedCategoryKindIds =
    [
        (int)TransactionCategoryKindEnum.Transfer,
        (int)TransactionCategoryKindEnum.Ignored,
    ];

    /// <summary>
    /// Returns the user's active transactions on active accounts at active institutions, excluding transfer
    /// and ignored category kinds, optionally limited to a single institution.
    /// </summary>
    /// <param name="dbContext">Application <see cref="AppDbContext"/>.</param>
    /// <param name="userId">The id of the user who owns the transactions.</param>
    /// <param name="institutionId">Optionally limits the transactions to accounts at a single institution.</param>
    /// <returns>An untracked, filterable query of the matching transactions.</returns>
    public static IQueryable<Transaction> ForUser(AppDbContext dbContext, string userId, int? institutionId) =>
        dbContext.Transactions
            .AsNoTracking()
            .Where(t => t.UserId == userId)
            .Where(t => t.IsActive)
            .Where(t => t.Account.IsActive)
            .Where(t => t.Account.Institution.IsActive)
            .Where(t => !institutionId.HasValue || t.Account.InstitutionId == institutionId.Value)
            .Where(t => !ExcludedCategoryKindIds.Contains(t.TransactionCategory.TransactionCategoryKindId));
}
