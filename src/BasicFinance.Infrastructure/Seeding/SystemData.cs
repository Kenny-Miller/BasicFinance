using BasicFinance.Infrastructure.Entities;
using Microsoft.EntityFrameworkCore;
using AccountTypeEnum = BasicFinance.Infrastructure.Enums.AccountType;
using CategoryEnum = BasicFinance.Infrastructure.Enums.TransactionCategory;
using KindEnum = BasicFinance.Infrastructure.Enums.TransactionCategoryKind;
using TransactionTypeEnum = BasicFinance.Infrastructure.Enums.TransactionType;

namespace BasicFinance.Infrastructure.Seeding;

/// <summary>
/// The rows the global lookup tables and institutions must contain. Applied on every migrate through
/// <see cref="DbContextOptionsBuilder.UseAsyncSeeding"/>: missing rows are inserted, drifted rows corrected, and rows
/// not listed here deactivated.
/// </summary>
public static class SystemData
{
    /// <summary>
    /// The account types. Ids are the <see cref="AccountTypeEnum"/> values.
    /// </summary>
    public static readonly IReadOnlyList<(AccountTypeEnum AccountType, string Code, string Name, bool IsLiability)> AccountTypes =
    [
        (AccountTypeEnum.Checking, "CHK", "Checking", false),
        (AccountTypeEnum.Savings, "SAV", "Savings", false),
        (AccountTypeEnum.CreditCard, "CC", "Credit Card", true),
        (AccountTypeEnum.Investment, "INV", "Investment", false),
    ];

    /// <summary>
    /// The transaction types. Ids are the <see cref="TransactionTypeEnum"/> values.
    /// </summary>
    public static readonly IReadOnlyList<(TransactionTypeEnum TransactionType, string Code, string Name)> TransactionTypes =
    [
        (TransactionTypeEnum.Credit, "CR", "Credit"),
        (TransactionTypeEnum.Debit, "DR", "Debit"),
    ];

    /// <summary>
    /// The transaction category kinds. Ids are the <see cref="KindEnum"/> values.
    /// </summary>
    public static readonly IReadOnlyList<(KindEnum Kind, string Code, string Name)> TransactionCategoryKinds =
    [
        (KindEnum.Spending, "SPEND", "Spending"),
        (KindEnum.Income, "INCOME", "Income"),
        (KindEnum.Transfer, "TRANSFER", "Transfer"),
        (KindEnum.Ignored, "IGNORE", "Ignored"),
    ];

    /// <summary>
    /// The transaction categories. Ids are the <see cref="CategoryEnum"/> values.
    /// </summary>
    public static readonly IReadOnlyList<(CategoryEnum Category, string Code, string Name, KindEnum Kind)> TransactionCategories =
    [
        (CategoryEnum.Uncategorized, "UNC", "Uncategorized", KindEnum.Spending),
        (CategoryEnum.AutoAndTransport, "AUTO", "Auto and Transport", KindEnum.Spending),
        (CategoryEnum.BillsAndUtilities, "BILLS", "Bills and Utilities", KindEnum.Spending),
        (CategoryEnum.Business, "BUSINESS", "Business", KindEnum.Spending),
        (CategoryEnum.CashAndChecks, "CASH", "Cash & Checks", KindEnum.Spending),
        (CategoryEnum.CharitableDonations, "DONATIONS", "Charitable Donations", KindEnum.Spending),
        (CategoryEnum.DiningAndDrinks, "DINING", "Dining & Drinks", KindEnum.Spending),
        (CategoryEnum.Education, "EDUCATION", "Education", KindEnum.Spending),
        (CategoryEnum.EntertainmentAndRec, "ENTERTAINMENT", "Entertainment & Rec", KindEnum.Spending),
        (CategoryEnum.FamilyCare, "FAMILY", "Family Care", KindEnum.Spending),
        (CategoryEnum.Fees, "FEES", "Fees", KindEnum.Spending),
        (CategoryEnum.Gifts, "GIFTS", "Gifts", KindEnum.Spending),
        (CategoryEnum.Groceries, "GROCERIES", "Groceries", KindEnum.Spending),
        (CategoryEnum.HealthAndWellness, "HEALTH", "Health & Wellness", KindEnum.Spending),
        (CategoryEnum.HomeAndGarden, "HOME", "Home & Garden", KindEnum.Spending),
        (CategoryEnum.Legal, "LEGAL", "Legal", KindEnum.Spending),
        (CategoryEnum.LoanPayment, "LOAN", "Loan Payment", KindEnum.Spending),
        (CategoryEnum.Medical, "MEDICAL", "Medical", KindEnum.Spending),
        (CategoryEnum.PersonalCare, "PERSONAL", "Personal Care", KindEnum.Spending),
        (CategoryEnum.Pets, "PETS", "Pets", KindEnum.Spending),
        (CategoryEnum.Shopping, "SHOPPING", "Shopping", KindEnum.Spending),
        (CategoryEnum.SoftwareAndTech, "SOFTWARE", "Software & Tech", KindEnum.Spending),
        (CategoryEnum.Taxes, "TAXES", "Taxes", KindEnum.Spending),
        (CategoryEnum.TravelAndVacation, "TRAVEL", "Travel & Vacation", KindEnum.Spending),
        (CategoryEnum.Income, "INCOME", "Income", KindEnum.Income),
        (CategoryEnum.Investment, "INVESTMENT", "Investment", KindEnum.Income),
        (CategoryEnum.CreditCardPayment, "CREDIT", "Credit Card Payment", KindEnum.Transfer),
        (CategoryEnum.Ignore, "IGNORE", "Ignore", KindEnum.Ignored),
        (CategoryEnum.InternalTransfer, "TRANSFER", "Internal Transfer", KindEnum.Transfer),
        (CategoryEnum.Reimbursement, "REIMBURSEMENT", "Reimbursement", KindEnum.Income),
        (CategoryEnum.SavingsTransfer, "SAVINGS", "Savings Transfer", KindEnum.Transfer),
    ];

    /// <summary>
    /// The institutions, keyed by code. Logos are served by the client from <c>public/images/institutions</c>.
    /// </summary>
    public static readonly IReadOnlyList<(string Code, string Name, string? LogoUrl)> Institutions =
    [
        ("WF", "Wells Fargo", "/images/institutions/wf.png"),
        ("CHASE", "Chase", "/images/institutions/chase.png"),
        ("SCHW", "Charles Schwab", "/images/institutions/schw.png"),
        ("DISC", "Discover", "/images/institutions/disc.png"),
        ("EDJ", "Edward Jones", "/images/institutions/edj.png"),
        ("TROW", "T. Rowe Price", "/images/institutions/trow.png"),
    ];

    /// <summary>
    /// Makes the lookup tables and institutions match this class. Idempotent, so it is safe to run on every migrate against new and
    /// existing databases. The signature matches <see cref="DbContextOptionsBuilder.UseAsyncSeeding"/>.
    /// </summary>
    /// <param name="context">The <see cref="AppDbContext"/> to apply the data to.</param>
    /// <param name="storeManagementPerformed">Whether the migrate call created the database. Not used.</param>
    /// <param name="cancellationToken">Cancellation token for the operation.</param>
    /// <returns>A task that completes when every table is saved.</returns>
    public static async Task ApplyAsync(DbContext context, bool storeManagementPerformed, CancellationToken cancellationToken)
    {
        var dbContext = (AppDbContext)context;

        await ApplyAccountTypesAsync(dbContext, cancellationToken);
        await ApplyTransactionTypesAsync(dbContext, cancellationToken);
        await ApplyTransactionCategoryKindsAsync(dbContext, cancellationToken);
        await ApplyTransactionCategoriesAsync(dbContext, cancellationToken);
        await ApplyInstitutionsAsync(dbContext, cancellationToken);
    }

    /// <summary>
    /// Makes the account type rows match <see cref="AccountTypes"/>, keyed by id, so the
    /// <see cref="AccountTypeEnum"/> values stored on accounts resolve to the right type.
    /// </summary>
    /// <param name="dbContext">The <see cref="AppDbContext"/> to update.</param>
    /// <param name="cancellationToken">Cancellation token for the operation.</param>
    /// <returns>A task that completes when the changes are saved.</returns>
    private static async Task ApplyAccountTypesAsync(AppDbContext dbContext, CancellationToken cancellationToken)
    {
        var existing = await dbContext.AccountTypes.ToDictionaryAsync(x => x.AccountTypeId, cancellationToken);
        var inserted = false;

        foreach (var (accountType, code, name, isLiability) in AccountTypes)
        {
            if (!existing.Remove((int)accountType, out var row))
            {
                dbContext.AccountTypes.Add(new AccountType(accountType, code, name, isLiability));
                inserted = true;
                continue;
            }

            if (row.AccountTypeCode != code || row.AccountTypeName != name || row.IsLiability != isLiability || !row.IsActive)
            {
                row.AccountTypeCode = code;
                row.AccountTypeName = name;
                row.IsLiability = isLiability;
                row.IsActive = true;
                row.SystemModifiedDate = DateTimeOffset.UtcNow;
            }
        }

        DeactivateRemaining(existing.Values);
        await dbContext.SaveChangesAsync(cancellationToken);

        if (inserted)
        {
            await ResetIdentityAsync(dbContext, ResetAccountTypesIdentitySql, cancellationToken);
        }
    }

    /// <summary>
    /// Makes the transaction type rows match <see cref="TransactionTypes"/>, keyed by id, so the
    /// <see cref="TransactionTypeEnum"/> values stored on transactions resolve to the right type.
    /// </summary>
    /// <param name="dbContext">The <see cref="AppDbContext"/> to update.</param>
    /// <param name="cancellationToken">Cancellation token for the operation.</param>
    /// <returns>A task that completes when the changes are saved.</returns>
    private static async Task ApplyTransactionTypesAsync(AppDbContext dbContext, CancellationToken cancellationToken)
    {
        var existing = await dbContext.TransactionTypes.ToDictionaryAsync(x => x.TransactionTypeId, cancellationToken);
        var inserted = false;

        foreach (var (transactionType, code, name) in TransactionTypes)
        {
            if (!existing.Remove((int)transactionType, out var row))
            {
                dbContext.TransactionTypes.Add(new TransactionType(transactionType, code, name));
                inserted = true;
                continue;
            }

            if (row.TransactionTypeCode != code || row.TransactionTypeName != name || !row.IsActive)
            {
                row.TransactionTypeCode = code;
                row.TransactionTypeName = name;
                row.IsActive = true;
                row.SystemModifiedDate = DateTimeOffset.UtcNow;
            }
        }

        DeactivateRemaining(existing.Values);
        await dbContext.SaveChangesAsync(cancellationToken);

        if (inserted)
        {
            await ResetIdentityAsync(dbContext, ResetTransactionTypesIdentitySql, cancellationToken);
        }
    }

    /// <summary>
    /// Makes the transaction category kind rows match <see cref="TransactionCategoryKinds"/>, keyed by id.
    /// </summary>
    /// <param name="dbContext">The <see cref="AppDbContext"/> to update.</param>
    /// <param name="cancellationToken">Cancellation token for the operation.</param>
    /// <returns>A task that completes when the changes are saved.</returns>
    private static async Task ApplyTransactionCategoryKindsAsync(AppDbContext dbContext, CancellationToken cancellationToken)
    {
        var existing = await dbContext.TransactionCategoryKinds.ToDictionaryAsync(x => x.TransactionCategoryKindId, cancellationToken);
        var inserted = false;

        foreach (var (kind, code, name) in TransactionCategoryKinds)
        {
            if (!existing.Remove((int)kind, out var row))
            {
                dbContext.TransactionCategoryKinds.Add(new TransactionCategoryKind(kind, code, name));
                inserted = true;
                continue;
            }

            if (row.TransactionCategoryKindCode != code || row.TransactionCategoryKindName != name || !row.IsActive)
            {
                row.TransactionCategoryKindCode = code;
                row.TransactionCategoryKindName = name;
                row.IsActive = true;
                row.SystemModifiedDate = DateTimeOffset.UtcNow;
            }
        }

        DeactivateRemaining(existing.Values);
        await dbContext.SaveChangesAsync(cancellationToken);

        if (inserted)
        {
            await ResetIdentityAsync(dbContext, ResetTransactionCategoryKindsIdentitySql, cancellationToken);
        }
    }

    /// <summary>
    /// Makes the transaction category rows match <see cref="TransactionCategories"/>, keyed by id, so the
    /// <see cref="CategoryEnum"/> values stored on transactions resolve to the right category. Rows whose id is not
    /// an enum value are deactivated.
    /// </summary>
    /// <param name="dbContext">The <see cref="AppDbContext"/> to update.</param>
    /// <param name="cancellationToken">Cancellation token for the operation.</param>
    /// <returns>A task that completes when the changes are saved.</returns>
    private static async Task ApplyTransactionCategoriesAsync(AppDbContext dbContext, CancellationToken cancellationToken)
    {
        var existing = await dbContext.TransactionCategories.ToDictionaryAsync(x => x.TransactionCategoryId, cancellationToken);
        var inserted = false;

        foreach (var (category, code, name, kind) in TransactionCategories)
        {
            if (!existing.Remove((int)category, out var row))
            {
                dbContext.TransactionCategories.Add(new TransactionCategory(category, code, name, kind));
                inserted = true;
                continue;
            }

            if (row.TransactionCategoryCode != code ||
                row.TransactionCategoryName != name ||
                row.TransactionCategoryKindId != (int)kind ||
                !row.IsActive)
            {
                row.TransactionCategoryCode = code;
                row.TransactionCategoryName = name;
                row.TransactionCategoryKindId = (int)kind;
                row.IsActive = true;
                row.SystemModifiedDate = DateTimeOffset.UtcNow;
            }
        }

        DeactivateRemaining(existing.Values);
        await dbContext.SaveChangesAsync(cancellationToken);

        if (inserted)
        {
            await ResetIdentityAsync(dbContext, ResetTransactionCategoriesIdentitySql, cancellationToken);
        }
    }

    /// <summary>
    /// Makes the institution rows match <see cref="Institutions"/>, keyed by code. Ids are generated, so accounts
    /// keep pointing at the same institution.
    /// </summary>
    /// <param name="dbContext">The <see cref="AppDbContext"/> to update.</param>
    /// <param name="cancellationToken">Cancellation token for the operation.</param>
    /// <returns>A task that completes when the changes are saved.</returns>
    private static async Task ApplyInstitutionsAsync(AppDbContext dbContext, CancellationToken cancellationToken)
    {
        var existing = await dbContext.Institutions.ToDictionaryAsync(x => x.InstitutionCode, cancellationToken);

        foreach (var (code, name, logoUrl) in Institutions)
        {
            if (!existing.Remove(code, out var row))
            {
                dbContext.Institutions.Add(new Institution(code, name, logoUrl));
                continue;
            }

            if (row.Name != name || row.LogoUrl != logoUrl || !row.IsActive)
            {
                row.Name = name;
                row.LogoUrl = logoUrl;
                row.IsActive = true;
                row.SystemModifiedDate = DateTimeOffset.UtcNow;
            }
        }

        DeactivateRemaining(existing.Values);
        await dbContext.SaveChangesAsync(cancellationToken);
    }

    /// <summary>
    /// Deactivates the rows that are not listed in this class, keeping them so existing references still resolve.
    /// </summary>
    /// <param name="rows">The existing rows that matched no listed entry.</param>
    private static void DeactivateRemaining(IEnumerable<IEntity> rows)
    {
        foreach (var row in rows.Where(x => x.IsActive))
        {
            row.IsActive = false;
            row.SystemModifiedDate = DateTimeOffset.UtcNow;
        }
    }

    /// <summary>
    /// Moves an identity sequence past the highest id after rows were inserted with explicit ids.
    /// </summary>
    /// <param name="dbContext">The <see cref="AppDbContext"/> to run the reset on.</param>
    /// <param name="resetSql">The <c>setval</c> statement for the table.</param>
    /// <param name="cancellationToken">Cancellation token for the operation.</param>
    /// <returns>A task that completes when the sequence is reset.</returns>
    private static async Task ResetIdentityAsync(AppDbContext dbContext, string resetSql, CancellationToken cancellationToken) =>
        await dbContext.Database.ExecuteSqlRawAsync(resetSql, cancellationToken);

    /// <summary>
    /// Resets the account type id sequence to the highest id.
    /// </summary>
    private const string ResetAccountTypesIdentitySql =
        """SELECT setval(pg_get_serial_sequence('"AccountTypes"', 'AccountTypeId'), (SELECT MAX("AccountTypeId") FROM "AccountTypes"))""";

    /// <summary>
    /// Resets the transaction type id sequence to the highest id.
    /// </summary>
    private const string ResetTransactionTypesIdentitySql =
        """SELECT setval(pg_get_serial_sequence('"TransactionTypes"', 'TransactionTypeId'), (SELECT MAX("TransactionTypeId") FROM "TransactionTypes"))""";

    /// <summary>
    /// Resets the transaction category kind id sequence to the highest id.
    /// </summary>
    private const string ResetTransactionCategoryKindsIdentitySql =
        """SELECT setval(pg_get_serial_sequence('"TransactionCategoryKinds"', 'TransactionCategoryKindId'), (SELECT MAX("TransactionCategoryKindId") FROM "TransactionCategoryKinds"))""";

    /// <summary>
    /// Resets the transaction category id sequence to the highest id.
    /// </summary>
    private const string ResetTransactionCategoriesIdentitySql =
        """SELECT setval(pg_get_serial_sequence('"TransactionCategories"', 'TransactionCategoryId'), (SELECT MAX("TransactionCategoryId") FROM "TransactionCategories"))""";
}
