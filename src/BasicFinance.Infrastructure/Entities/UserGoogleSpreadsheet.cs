using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Diagnostics.CodeAnalysis;

namespace BasicFinance.Infrastructure.Entities
{
    /// <summary>
    /// A Google Spreadsheet a user has linked as the source of their accounts and transactions.
    /// </summary>
    public class UserGoogleSpreadsheet : IEntity
    {
        /// <summary>
        /// Gets or sets the id of the linked spreadsheet.
        /// </summary>
        [Key]
        public Guid UserGoogleSpreadsheetId { get; set; }

        /// <summary>
        /// Gets the id of the linked spreadsheet; same as <see cref="UserGoogleSpreadsheetId"/>.
        /// </summary>
        [NotMapped]
        public Guid Id => UserGoogleSpreadsheetId;

        /// <summary>
        /// Gets the id of the spreadsheet in Google Sheets.
        /// </summary>
        [Required]
        [MaxLength(50)]
        public required string GoogleSheetId { get; init; }

        /// <summary>
        /// Gets or sets the name of the spreadsheet.
        /// </summary>
        [Required]
        [MaxLength(200)]
        public required string GoogleSheetName { get; set; }

        /// <summary>
        /// Gets or sets the date and time the spreadsheet last synced successfully.
        /// </summary>
        public DateTimeOffset? LastSyncedDate { get; set; }

        /// <summary>
        /// Gets the id of the user who linked the spreadsheet.
        /// </summary>
        [Required]
        [MaxLength(36)]
        public required string UserId { get; init; }

        /// <inheritdoc />
        public DateTimeOffset SystemCreatedDate { get; init; } = DateTimeOffset.UtcNow;

        /// <inheritdoc />
        public DateTimeOffset? SystemModifiedDate { get; set; }

        /// <inheritdoc />
        public bool IsActive { get; set; } = true;

        /// <summary>
        /// Gets or sets the accounts synced from this spreadsheet.
        /// </summary>
        public ICollection<Account> Accounts { get; set; } = [];

        /// <summary>
        /// Initializes a new instance of the <see cref="UserGoogleSpreadsheet"/> class.
        /// </summary>
        /// <param name="userId">The id of the user who linked the spreadsheet.</param>
        /// <param name="googleSheetId">The id of the spreadsheet in Google Sheets.</param>
        /// <param name="googleSheetName">The name of the spreadsheet.</param>
        [SetsRequiredMembers]
        public UserGoogleSpreadsheet(string userId, string googleSheetId, string googleSheetName)
        {
            UserId = userId;
            GoogleSheetId = googleSheetId;
            GoogleSheetName = googleSheetName;
        }

        /// <summary>
        /// Initializes a new instance of the <see cref="UserGoogleSpreadsheet"/> class for use by Entity Framework.
        /// </summary>
        private UserGoogleSpreadsheet()
        {
            // For EF
        }
    }
}