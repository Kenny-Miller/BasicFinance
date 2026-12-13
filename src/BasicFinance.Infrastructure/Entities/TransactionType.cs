using System.ComponentModel.DataAnnotations;
using System.Diagnostics.CodeAnalysis;

namespace BasicFinance.Infrastructure.Entities
{
    /// <summary>
    /// The direction of a transaction, credit or debit. Ids are <see cref="Enums.TransactionType"/> values.
    /// </summary>
    public class TransactionType : IEntity
    {
        /// <summary>
        /// Gets or sets the id of the transaction type, which is its <see cref="Enums.TransactionType"/> value.
        /// </summary>
        [Key]
        public int TransactionTypeId { get; set; }

        /// <summary>
        /// Gets or sets the transaction type code.
        /// </summary>
        [Required]
        [MaxLength(25)]
        public required string TransactionTypeCode { get; set; }

        /// <summary>
        /// Gets or sets the transaction type name.
        /// </summary>
        [Required]
        [MaxLength(50)]
        public required string TransactionTypeName { get; set; }

        /// <inheritdoc />
        public DateTimeOffset SystemCreatedDate { get; init; } = DateTimeOffset.UtcNow;

        /// <inheritdoc />
        public DateTimeOffset? SystemModifiedDate { get; set; }

        /// <inheritdoc />
        public bool IsActive { get; set; } = true;

        /// <summary>
        /// Gets or sets the transactions of this type.
        /// </summary>
        public ICollection<Transaction> Transactions { get; set; } = [];

        /// <summary>
        /// Initializes a new instance of the <see cref="TransactionType"/> class.
        /// </summary>
        /// <param name="transactionType">The transaction type, whose value is used as the id.</param>
        /// <param name="transactionTypeCode">The transaction type code.</param>
        /// <param name="transactionTypeName">The transaction type name.</param>
        [SetsRequiredMembers]
        public TransactionType(Enums.TransactionType transactionType, string transactionTypeCode, string transactionTypeName)
        {
            TransactionTypeId = (int)transactionType;
            TransactionTypeCode = transactionTypeCode;
            TransactionTypeName = transactionTypeName;
        }

        /// <summary>
        /// Initializes a new instance of the <see cref="TransactionType"/> class for use by Entity Framework.
        /// </summary>
        private TransactionType()
        {
            // For Ef
        }
    }
}