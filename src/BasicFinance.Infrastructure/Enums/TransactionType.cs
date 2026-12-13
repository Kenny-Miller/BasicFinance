namespace BasicFinance.Infrastructure.Enums
{
    /// <summary>
    /// The direction of a transaction. Values are the ids of the <see cref="Entities.TransactionType"/> rows.
    /// </summary>
    public enum TransactionType
    {
        /// <summary>
        /// Money into the account.
        /// </summary>
        Credit = 1,
        /// <summary>
        /// Money out of the account.
        /// </summary>
        Debit = 2
    }
}