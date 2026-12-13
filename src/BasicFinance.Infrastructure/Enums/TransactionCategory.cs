namespace BasicFinance.Infrastructure.Enums
{
    /// <summary>
    /// The categories a transaction can be filed under. Values are the ids of the <see cref="Entities.TransactionCategory"/> rows.
    /// </summary>
    public enum TransactionCategory
    {
        Uncategorized = 1,
        AutoAndTransport = 2,
        BillsAndUtilities = 3,
        Business = 4,
        CashAndChecks = 5,
        CharitableDonations = 6,
        DiningAndDrinks = 7,
        Education = 8,
        EntertainmentAndRec = 9,
        FamilyCare = 10,
        Fees = 11,
        Gifts = 12,
        Groceries = 13,
        HealthAndWellness = 14,
        HomeAndGarden = 15,
        Legal = 16,
        LoanPayment = 17,
        Medical = 18,
        PersonalCare = 19,
        Pets = 20,
        Shopping = 21,
        SoftwareAndTech = 22,
        Taxes = 23,
        TravelAndVacation = 24,
        Income = 25,
        Investment = 26,
        CreditCardPayment = 27,
        Ignore = 28,
        InternalTransfer = 29,
        Reimbursement = 30,
        SavingsTransfer = 31
    }
}