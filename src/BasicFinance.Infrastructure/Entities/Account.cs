using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Diagnostics.CodeAnalysis;

namespace BasicFinance.Infrastructure.Entities
{
    /// <summary>
    /// A user's account at an institution, synced from a <see cref="UserGoogleSpreadsheet"/>.
    /// </summary>
    public class Account : IEntity
    {
        /// <summary>
        /// Gets or sets the id of the account.
        /// </summary>
        [Key]
        public Guid AccountId { get; set; }

        /// <summary>
        /// Gets the id of the <see cref="UserGoogleSpreadsheet"/> the account is synced from.
        /// </summary>
        public Guid UserGoogleSpreadsheetId { get; init; }

        /// <summary>
        /// Gets the <see cref="UserGoogleSpreadsheet"/> the account is synced from.
        /// </summary>
        [ForeignKey(nameof(UserGoogleSpreadsheetId))]
        public UserGoogleSpreadsheet UserGoogleSpreadsheet { get; init; } = null!;

        /// <summary>
        /// Gets or sets the <see cref="AccountType"/> of the account.
        /// </summary>
        [ForeignKey(nameof(AccountTypeId))]
        public AccountType AccountType { get; set; } = null!;

        /// <summary>
        /// Gets or sets the id of the account's <see cref="AccountType"/>.
        /// </summary>
        public int AccountTypeId { get; set; }

        /// <summary>
        /// Gets the id of the user who owns the account.
        /// </summary>
        [Required]
        [MaxLength(36)]
        public required string UserId { get; init; }

        /// <summary>
        /// Gets the name of the account, such as "Everyday Checking".
        /// </summary>
        [Required]
        [MaxLength(255)]
        public required string AccountName { get; init; }

        /// <summary>
        /// Gets the currency code of the account balance, such as "USD".
        /// </summary>
        [Required]
        [MaxLength(10)]
        public required string Currency { get; init; }

        /// <summary>
        /// Gets the notes about the account.
        /// </summary>
        [MaxLength(255)]
        public string? Notes { get; init; }

        /// <summary>
        /// Gets the id of the <see cref="Institution"/> that holds the account.
        /// </summary>
        public int InstitutionId { get; init; }

        /// <summary>
        /// Gets the <see cref="Institution"/> that holds the account.
        /// </summary>
        [ForeignKey(nameof(InstitutionId))]
        public Institution Institution { get; init; } = null!;

        /// <summary>
        /// Gets the id of the financial account this account maps to.
        /// </summary>
        public Guid FinancialAccountId { get; init; }

        /// <inheritdoc />
        public DateTimeOffset SystemCreatedDate { get; init; } = DateTimeOffset.UtcNow;

        /// <inheritdoc />
        public DateTimeOffset? SystemModifiedDate { get; set; }

        /// <inheritdoc />
        public bool IsActive { get; set; } = true;

        /// <summary>
        /// Gets or sets the balance entries of the account.
        /// </summary>
        public ICollection<AccountLedger> Ledger { get; set; } = [];

        /// <summary>
        /// Gets or sets the transactions on the account.
        /// </summary>
        public ICollection<Transaction> Transactions { get; set; } = [];

        /// <summary>
        /// Initializes a new instance of the <see cref="Account"/> class.
        /// </summary>
        /// <param name="userGoogleSpreadsheetId">The id of the spreadsheet the account is synced from.</param>
        /// <param name="accountType">The type of the account.</param>
        /// <param name="userId">The id of the user who owns the account.</param>
        /// <param name="accountName">The name of the account.</param>
        /// <param name="currency">The currency code of the account balance.</param>
        /// <param name="notes">Notes about the account.</param>
        /// <param name="institutionId">The id of the institution that holds the account.</param>
        /// <param name="financialAccountId">The id of the financial account this account maps to.</param>
        /// <param name="openingBalance">The balance recorded when the account was created.</param>
        /// <param name="openingBalanceRecordedDate">The date the opening balance was recorded.</param>
        [SetsRequiredMembers]
        public Account(
            Guid userGoogleSpreadsheetId,
            Enums.AccountType accountType,
            string userId,
            string accountName,
            string currency,
            string notes,
            int institutionId,
            Guid financialAccountId,
            decimal openingBalance,
            DateTimeOffset openingBalanceRecordedDate)
        {
            UserGoogleSpreadsheetId = userGoogleSpreadsheetId;
            AccountTypeId = (int)accountType;
            UserId = userId;
            AccountName = accountName;
            Currency = currency;
            Notes = notes;
            InstitutionId = institutionId;
            FinancialAccountId = financialAccountId;
            Ledger = [new AccountLedger(this, openingBalance, openingBalanceRecordedDate)];
        }

        /// <summary>
        /// Initializes a new instance of the <see cref="Account"/> class for use by Entity Framework.
        /// </summary>
        private Account()
        {
            // For EF
        }

        /// <summary>
        /// Marks the account as active or inactive, recording the modification date when inactivated.
        /// </summary>
        /// <param name="isActive">Whether the account is active.</param>
        public void SetIsActive(bool isActive)
        {
            IsActive = isActive;
            if (!isActive)
            {
                SystemModifiedDate = DateTimeOffset.UtcNow;
            }
        }
    }
}
