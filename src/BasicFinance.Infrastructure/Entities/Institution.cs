using System.ComponentModel.DataAnnotations;
using System.Diagnostics.CodeAnalysis;

namespace BasicFinance.Infrastructure.Entities
{
    /// <summary>
    /// A financial institution that holds accounts, such as a bank or brokerage.
    /// </summary>
    public class Institution : IEntity
    {
        /// <summary>
        /// Gets or sets the id of the institution.
        /// </summary>
        [Key]
        public int InstitutionId { get; set; }

        /// <summary>
        /// Gets the institution code.
        /// </summary>
        [Required]
        [MaxLength(25)]
        public required string InstitutionCode { get; init; }

        /// <summary>
        /// Gets or sets the display name of the institution.
        /// </summary>
        [Required]
        [MaxLength(255)]
        public required string Name { get; set; }

        /// <summary>
        /// Gets or sets the url of the institution's logo.
        /// </summary>
        [MaxLength(500)]
        public string? LogoUrl { get; set; }

        /// <summary>
        /// Gets or sets the accounts held at this institution.
        /// </summary>
        public ICollection<Account> Accounts { get; set; } = [];

        /// <inheritdoc />
        public DateTimeOffset SystemCreatedDate { get; init; } = DateTimeOffset.UtcNow;

        /// <inheritdoc />
        public DateTimeOffset? SystemModifiedDate { get; set; }

        /// <inheritdoc />
        public bool IsActive { get; set; } = true;

        /// <summary>
        /// Initializes a new instance of the <see cref="Institution"/> class.
        /// </summary>
        /// <param name="institutionCode">The institution code.</param>
        /// <param name="name">The display name of the institution.</param>
        /// <param name="logoUrl">The url of the institution's logo, if it has one.</param>
        [SetsRequiredMembers]
        public Institution(string institutionCode, string name, string? logoUrl)
        {
            InstitutionCode = institutionCode;
            Name = name;
            LogoUrl = logoUrl;
        }

        /// <summary>
        /// Initializes a new instance of the <see cref="Institution"/> class for use by Entity Framework.
        /// </summary>
        private Institution()
        {
            // Required by EF Core
        }
    }
}