using BasicFinance.Infrastructure.Entities;

namespace BasicFinance.Api.Features.ReferenceData
{
    /// <summary>
    /// Dto containing <see cref="TransactionType"/> data.
    /// </summary>
    /// <param name="Code">The code of the transaction type.</param>
    /// <param name="Name">The display name of the transaction type.</param>
    public record TransactionTypeDto(
        string Code,
        string Name);
}
