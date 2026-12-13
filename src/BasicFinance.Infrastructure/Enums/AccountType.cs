namespace BasicFinance.Infrastructure.Enums
{
    /// <summary>
    /// The kinds of account. Values are the ids of the <see cref="Entities.AccountType"/> rows.
    /// </summary>
    public enum AccountType
    {
        Checking = 1,
        Savings = 2,
        CreditCard = 3,
        Investment = 4,
    }
}