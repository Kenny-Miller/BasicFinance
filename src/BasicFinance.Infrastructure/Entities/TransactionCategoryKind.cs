using System.ComponentModel.DataAnnotations;
using System.Diagnostics.CodeAnalysis;

namespace BasicFinance.Infrastructure.Entities;

/// <summary>
/// Groups transaction categories by how they move money (spending, income, transfer or ignored).
/// </summary>
public class TransactionCategoryKind : IEntity
{
    /// <summary>
    /// Gets or sets the id of the kind, which is its <see cref="Enums.TransactionCategoryKind"/> value.
    /// </summary>
    [Key]
    public int TransactionCategoryKindId { get; set; }

    /// <summary>
    /// Gets or sets the transaction category kind code.
    /// </summary>
    [Required]
    [MaxLength(25)]
    public required string TransactionCategoryKindCode { get; set; }

    /// <summary>
    /// Gets or sets the transaction category kind name.
    /// </summary>
    [Required]
    [MaxLength(50)]
    public required string TransactionCategoryKindName { get; set; }

    /// <inheritdoc />
    public DateTimeOffset SystemCreatedDate { get; init; } = DateTimeOffset.UtcNow;

    /// <inheritdoc />
    public DateTimeOffset? SystemModifiedDate { get; set; }

    /// <inheritdoc />
    public bool IsActive { get; set; } = true;

    /// <summary>
    /// Gets or sets the transaction categories of this kind.
    /// </summary>
    public ICollection<TransactionCategory> TransactionCategories { get; set; } = [];

    /// <summary>
    /// Initializes a new instance of the <see cref="TransactionCategoryKind"/> class.
    /// </summary>
    /// <param name="kind">The kind, whose value is used as the id.</param>
    /// <param name="transactionCategoryKindCode">The transaction category kind code.</param>
    /// <param name="transactionCategoryKindName">The transaction category kind name.</param>
    [SetsRequiredMembers]
    public TransactionCategoryKind(Enums.TransactionCategoryKind kind, string transactionCategoryKindCode, string transactionCategoryKindName)
    {
        TransactionCategoryKindId = (int)kind;
        TransactionCategoryKindCode = transactionCategoryKindCode;
        TransactionCategoryKindName = transactionCategoryKindName;
    }

    /// <summary>
    /// Initializes a new instance of the <see cref="TransactionCategoryKind"/> class for use by Entity Framework.
    /// </summary>
    private TransactionCategoryKind()
    {
        // For EF
    }
}
