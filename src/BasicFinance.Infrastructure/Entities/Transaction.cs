using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Diagnostics.CodeAnalysis;
using Microsoft.EntityFrameworkCore;

namespace BasicFinance.Infrastructure.Entities
{
    /// <summary>
    /// A single transaction on an <see cref="Account"/>.
    /// </summary>
    public class Transaction : IEntity
    {
        /// <summary>
        /// Gets or sets the id of the transaction.
        /// </summary>
        [Key]
        public Guid TransactionId { get; set; }

        /// <summary>
        /// Gets the id of the user who owns the transaction.
        /// </summary>
        [Required]
        [MaxLength(36)]
        public required string UserId { get; init; }

        /// <summary>
        /// Gets the <see cref="Account"/> the transaction is on.
        /// </summary>
        [ForeignKey(nameof(AccountId))]
        public Account Account { get; init; } = null!;

        /// <summary>
        /// Gets the id of the <see cref="Account"/> the transaction is on.
        /// </summary>
        public Guid AccountId { get; init; }

        /// <summary>
        /// Gets or sets the <see cref="TransactionType"/> of the transaction.
        /// </summary>
        [ForeignKey(nameof(TransactionTypeId))]
        public TransactionType TransactionType { get; set; } = null!;

        /// <summary>
        /// Gets or sets the id of the transaction's <see cref="TransactionType"/>.
        /// </summary>
        public int TransactionTypeId { get; set; }

        /// <summary>
        /// Gets or sets the <see cref="TransactionCategory"/> of the transaction.
        /// </summary>
        [ForeignKey(nameof(TransactionCategoryId))]
        public TransactionCategory TransactionCategory { get; set; } = null!;

        /// <summary>
        /// Gets or sets the id of the transaction's <see cref="TransactionCategory"/>.
        /// </summary>
        public int TransactionCategoryId { get; set; }

        /// <summary>
        /// Gets the date and time the transaction occurred.
        /// </summary>
        public DateTimeOffset Date { get; init; }

        /// <summary>
        /// Gets the amount of the transaction.
        /// </summary>
        [Precision(18, 2)]
        public decimal Amount { get; init; }

        /// <summary>
        /// Gets the description of the transaction.
        /// </summary>
        [Required]
        [MaxLength(255)]
        public required string Description { get; init; }

        /// <summary>
        /// Gets the financial institution's id for the transaction.
        /// </summary>
        public long FinancialTransactionId { get; init; }

        /// <inheritdoc />
        public DateTimeOffset SystemCreatedDate { get; init; } = DateTimeOffset.UtcNow;

        /// <inheritdoc />
        public DateTimeOffset? SystemModifiedDate { get; set; }

        /// <inheritdoc />
        public bool IsActive { get; set; } = true;

        /// <summary>
        /// Initializes a new instance of the <see cref="Transaction"/> class.
        /// </summary>
        /// <param name="userId">The id of the user who owns the transaction.</param>
        /// <param name="accountId">The id of the account the transaction is on.</param>
        /// <param name="financialTransactionId">The financial institution's id for the transaction.</param>
        /// <param name="transactionType">The type of the transaction.</param>
        /// <param name="transactionCategory">The category of the transaction.</param>
        /// <param name="date">The date and time the transaction occurred.</param>
        /// <param name="amount">The amount of the transaction.</param>
        /// <param name="description">The description of the transaction.</param>
        [SetsRequiredMembers]
        public Transaction(
            string userId,
            Guid accountId,
            long financialTransactionId,
            Enums.TransactionType transactionType,
            Enums.TransactionCategory transactionCategory,
            DateTimeOffset date,
            decimal amount,
            string description)
        {
            TransactionId = Guid.NewGuid();
            UserId = userId;
            AccountId = accountId;
            FinancialTransactionId = financialTransactionId;
            TransactionTypeId = (int)transactionType;
            TransactionCategoryId = (int)transactionCategory;
            Date = date;
            Amount = amount;
            Description = description;
        }

        /// <summary>
        /// Initializes a new instance of the <see cref="Transaction"/> class for use by Entity Framework.
        /// </summary>
        private Transaction()
        {
            // For EF
        }
    }
}