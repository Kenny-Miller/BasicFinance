using BasicFinance.Infrastructure.Entities;

namespace BasicFinance.Api.Features.ReferenceData
{
    /// <summary>
    /// Dto containing <see cref="TransactionCategory"/> data.
    /// </summary>
    /// <param name="Code">The code of the transaction category.</param>
    /// <param name="Name">The display name of the transaction category.</param>
    /// <param name="TransactionCategoryKindCode">The code of the <see cref="TransactionCategoryKind"/> the category belongs to.</param>
    public record TransactionCategoryDto(
        string Code,
        string Name,
        string TransactionCategoryKindCode);
}
