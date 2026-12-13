using BasicFinance.Infrastructure;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;
using Wolverine.Http;

namespace BasicFinance.Api.Features.ReferenceData;

/// <summary>
/// Contains all logic associated with the <see cref="GetReferenceData"/> Endpoint.
/// </summary>
public static class GetReferenceData
{
    /// <summary>
    /// The global reference lists the client loads once after sign-in to map codes to display values.
    /// </summary>
    /// <param name="AccountTypes">The active account types, ordered by name.</param>
    /// <param name="TransactionTypes">The active transaction types, ordered by name.</param>
    /// <param name="TransactionCategories">The active transaction categories, ordered by name.</param>
    /// <param name="TransactionCategoryKinds">The active transaction category kinds, ordered by name.</param>
    public record ReferenceDataDto(
        List<AccountTypeDto> AccountTypes,
        List<TransactionTypeDto> TransactionTypes,
        List<TransactionCategoryDto> TransactionCategories,
        List<TransactionCategoryKindDto> TransactionCategoryKinds);

    /// <summary>
    /// Retrieves the active global reference lists.
    /// </summary>
    /// <param name="dbContext">Application <see cref="AppDbContext"/> used to query persisted data.</param>
    /// <param name="cancellationToken">Cancellation token for the request.</param>
    /// <returns>
    /// Returns <see cref="Ok{TValue}"/> with the <see cref="ReferenceDataDto"/> when successful.
    /// </returns>
    [Authorize]
    [WolverineGet("api/reference-data")]
    public static async Task<Ok<ReferenceDataDto>> HandleAsync(
        AppDbContext dbContext,
        CancellationToken cancellationToken)
    {
        var accountTypes = await dbContext.AccountTypes
            .AsNoTracking()
            .Where(x => x.IsActive)
            .OrderBy(x => x.AccountTypeName)
            .Select(x => new AccountTypeDto(x.AccountTypeCode, x.AccountTypeName, x.IsLiability))
            .ToListAsync(cancellationToken);

        var transactionTypes = await dbContext.TransactionTypes
            .AsNoTracking()
            .Where(x => x.IsActive)
            .OrderBy(x => x.TransactionTypeName)
            .Select(x => new TransactionTypeDto(x.TransactionTypeCode, x.TransactionTypeName))
            .ToListAsync(cancellationToken);

        var transactionCategories = await dbContext.TransactionCategories
            .AsNoTracking()
            .Where(x => x.IsActive)
            .OrderBy(x => x.TransactionCategoryName)
            .Select(x => new TransactionCategoryDto(
                x.TransactionCategoryCode,
                x.TransactionCategoryName,
                x.TransactionCategoryKind.TransactionCategoryKindCode))
            .ToListAsync(cancellationToken);

        var transactionCategoryKinds = await dbContext.TransactionCategoryKinds
            .AsNoTracking()
            .Where(x => x.IsActive)
            .OrderBy(x => x.TransactionCategoryKindName)
            .Select(x => new TransactionCategoryKindDto(x.TransactionCategoryKindCode, x.TransactionCategoryKindName))
            .ToListAsync(cancellationToken);

        return TypedResults.Ok(new ReferenceDataDto(accountTypes, transactionTypes, transactionCategories, transactionCategoryKinds));
    }
}
