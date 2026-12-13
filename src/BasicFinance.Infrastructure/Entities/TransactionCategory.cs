using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Diagnostics.CodeAnalysis;

namespace BasicFinance.Infrastructure.Entities
{
    /// <summary>
    /// A category a transaction is filed under, such as groceries. Ids are <see cref="Enums.TransactionCategory"/> values.
    /// </summary>
    public class TransactionCategory : IEntity
    {
        /// <summary>
        /// Gets or sets the id of the transaction category, which is its <see cref="Enums.TransactionCategory"/> value.
        /// </summary>
        [Key]
        public int TransactionCategoryId { get; set; }

        /// <summary>
        /// Gets or sets the transaction category code.
        /// </summary>
        [Required]
        [MaxLength(25)]
        public required string TransactionCategoryCode { get; set; }

        /// <summary>
        /// Gets or sets the transaction category name.
        /// </summary>
        [Required]
        [MaxLength(50)]
        public required string TransactionCategoryName { get; set; }

        /// <summary>
        /// Gets or sets the <see cref="TransactionCategoryKind"/> this category belongs to.
        /// </summary>
        [ForeignKey(nameof(TransactionCategoryKindId))]
        public TransactionCategoryKind TransactionCategoryKind { get; set; } = null!;

        /// <summary>
        /// Gets or sets the id of the <see cref="TransactionCategoryKind"/> this category belongs to.
        /// </summary>
        public int TransactionCategoryKindId { get; set; }

        /// <inheritdoc />
        public DateTimeOffset SystemCreatedDate { get; init; } = DateTimeOffset.UtcNow;

        /// <inheritdoc />
        public DateTimeOffset? SystemModifiedDate { get; set; }

        /// <inheritdoc />
        public bool IsActive { get; set; } = true;

        /// <summary>
        /// Gets or sets the transactions in this category.
        /// </summary>
        public ICollection<Transaction> Transactions { get; set; } = [];

        /// <summary>
        /// Initializes a new instance of the <see cref="TransactionCategory"/> class.
        /// </summary>
        /// <param name="category">The category, whose value is used as the id.</param>
        /// <param name="transactionCategoryCode">The transaction category code.</param>
        /// <param name="transactionCategoryName">The transaction category name.</param>
        /// <param name="kind">The kind the category belongs to.</param>
        [SetsRequiredMembers]
        public TransactionCategory(
            Enums.TransactionCategory category,
            string transactionCategoryCode,
            string transactionCategoryName,
            Enums.TransactionCategoryKind kind)
        {
            TransactionCategoryId = (int)category;
            TransactionCategoryCode = transactionCategoryCode;
            TransactionCategoryName = transactionCategoryName;
            TransactionCategoryKindId = (int)kind;
        }

        /// <summary>
        /// Initializes a new instance of the <see cref="TransactionCategory"/> class for use by Entity Framework.
        /// </summary>
        private TransactionCategory()
        {
            // For Ef
        }
    }
}