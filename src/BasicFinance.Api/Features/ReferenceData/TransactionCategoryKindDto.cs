using BasicFinance.Infrastructure.Entities;

namespace BasicFinance.Api.Features.ReferenceData;

/// <summary>
/// Dto containing <see cref="TransactionCategoryKind"/> data.
/// </summary>
/// <param name="Code">The code of the transaction category kind.</param>
/// <param name="Name">The display name of the transaction category kind.</param>
public record TransactionCategoryKindDto(
    string Code,
    string Name);
