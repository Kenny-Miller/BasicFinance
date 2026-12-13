namespace BasicFinance.Infrastructure.Entities
{
    /// <summary>
    /// Audit and active-flag columns shared by entities.
    /// </summary>
    public interface IEntity
    {
        /// <summary>
        /// Gets the date and time the entity was created.
        /// </summary>
        public DateTimeOffset SystemCreatedDate { get; init; }

        /// <summary>
        /// Gets or sets the date and time the entity was last modified.
        /// </summary>
        public DateTimeOffset? SystemModifiedDate { get; set; }

        /// <summary>
        /// Gets or sets a value indicating whether the entity is active.
        /// </summary>
        public bool IsActive { get; set; }
    }
}