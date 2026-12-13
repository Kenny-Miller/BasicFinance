using System.Text.Json;
using BasicFinance.Api.IntegrationTests.Helpers;
using BasicFinance.Api.IntegrationTests.Infrastructure.Extensions;
using BasicFinance.Api.IntegrationTests.Infrastructure.Fixtures;
using BasicFinance.Infrastructure.Seeding;
using Microsoft.EntityFrameworkCore;
using Xunit;
using AccountTypeEnum = BasicFinance.Infrastructure.Enums.AccountType;
using TransactionCategoryEnum = BasicFinance.Infrastructure.Enums.TransactionCategory;
using TransactionTypeEnum = BasicFinance.Infrastructure.Enums.TransactionType;

namespace BasicFinance.Api.IntegrationTests.Features.ReferenceData;

public class GetReferenceDataTests : ApiTestFixtureBase
{
    private const string Endpoint = "/api/reference-data";

    public GetReferenceDataTests(ApiClassFixture fixture)
        : base(fixture)
    {
    }

    [Fact]
    public async Task GetReferenceData_SeededReferenceData_ReturnsEveryActiveList()
    {
        // Act
        var result = await HttpClient.GetResultAsync<ReferenceDataDto>(Endpoint, CancellationToken);

        // Assert
        Assert.Equal(["CC", "CHK", "INV", "SAV"], result.AccountTypes.Select(x => x.Code).Order(StringComparer.Ordinal));
        Assert.Contains(result.AccountTypes, x => x.Code == "CC" && x.Name == "Credit Card" && x.IsLiability);
        Assert.Equal(["CR", "DR"], result.TransactionTypes.Select(x => x.Code).Order(StringComparer.Ordinal));
        Assert.Equal(SystemData.TransactionCategories.Count, result.TransactionCategories.Count);
        Assert.Equal(["IGNORE", "INCOME", "SPEND", "TRANSFER"], result.TransactionCategoryKinds.Select(x => x.Code).Order(StringComparer.Ordinal));

        var orderedNames = result.TransactionCategories.Select(x => x.Name).Order(StringComparer.Ordinal).ToList();
        Assert.Equal(orderedNames, [.. result.TransactionCategories.Select(x => x.Name)]);
    }

    [Fact]
    public async Task GetReferenceData_TransactionCategories_CarryTheirKindCode()
    {
        // Act
        var result = await HttpClient.GetResultAsync<ReferenceDataDto>(Endpoint, CancellationToken);

        // Assert
        Assert.Contains(result.TransactionCategories, x => x.Code == "GROCERIES" && x.TransactionCategoryKindCode == "SPEND");
        Assert.Contains(result.TransactionCategories, x => x.Code == "INCOME" && x.TransactionCategoryKindCode == "INCOME");
        Assert.Contains(result.TransactionCategories, x => x.Code == "TRANSFER" && x.TransactionCategoryKindCode == "TRANSFER");
        Assert.Contains(result.TransactionCategories, x => x.Code == "IGNORE" && x.TransactionCategoryKindCode == "IGNORE");
    }

    [Fact]
    public async Task GetReferenceData_Response_DoesNotExposeIds()
    {
        // Act
        var response = await HttpClient.GetAsync(Endpoint, CancellationToken);
        response.EnsureSuccessStatusCode();
        using var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync(CancellationToken));

        // Assert: codes are the public keys; ids are a storage detail.
        foreach (var list in json.RootElement.EnumerateObject())
        {
            Assert.All(list.Value.EnumerateArray(), item => Assert.False(item.TryGetProperty("id", out _), $"{list.Name} exposes an id"));
        }
    }

    [Fact]
    public async Task ApplySystemData_TransactionCategoryIds_MatchTheEnum()
    {
        // Act
        var categories = await DbContext.TransactionCategories.AsNoTracking()
            .ToDictionaryAsync(x => x.TransactionCategoryId, x => x.TransactionCategoryCode, CancellationToken);

        // Assert: transactions store enum values as category ids, so each id must resolve to its own category.
        Assert.Equal(Enum.GetValues<TransactionCategoryEnum>().Length, categories.Count);
        Assert.Equal("UNC", categories[(int)TransactionCategoryEnum.Uncategorized]);
        Assert.Equal("CREDIT", categories[(int)TransactionCategoryEnum.CreditCardPayment]);
        Assert.Equal("TRANSFER", categories[(int)TransactionCategoryEnum.InternalTransfer]);
        Assert.Equal("SAVINGS", categories[(int)TransactionCategoryEnum.SavingsTransfer]);
    }

    [Fact]
    public async Task ApplySystemData_AccountAndTransactionTypeIds_MatchTheEnums()
    {
        // Act
        var accountTypes = await DbContext.AccountTypes.AsNoTracking()
            .ToDictionaryAsync(x => x.AccountTypeId, CancellationToken);
        var transactionTypes = await DbContext.TransactionTypes.AsNoTracking()
            .ToDictionaryAsync(x => x.TransactionTypeId, x => x.TransactionTypeCode, CancellationToken);

        // Assert: accounts and transactions store enum values as type ids.
        Assert.Equal(Enum.GetValues<AccountTypeEnum>().Length, accountTypes.Count);
        Assert.Equal("CHK", accountTypes[(int)AccountTypeEnum.Checking].AccountTypeCode);
        Assert.Equal("CC", accountTypes[(int)AccountTypeEnum.CreditCard].AccountTypeCode);
        Assert.True(accountTypes[(int)AccountTypeEnum.CreditCard].IsLiability);
        Assert.Equal("INV", accountTypes[(int)AccountTypeEnum.Investment].AccountTypeCode);
        Assert.Equal(Enum.GetValues<TransactionTypeEnum>().Length, transactionTypes.Count);
        Assert.Equal("CR", transactionTypes[(int)TransactionTypeEnum.Credit]);
        Assert.Equal("DR", transactionTypes[(int)TransactionTypeEnum.Debit]);
    }

    [Fact]
    public async Task ApplySystemData_ShiftedAccountAndTransactionTypes_AreReconciledToTheEnums()
    {
        // Arrange: swap the codes on two rows, as an insertion-order seed could have left them.
        await DbContext.AccountTypes
            .Where(x => x.AccountTypeId == (int)AccountTypeEnum.CreditCard)
            .ExecuteUpdateAsync(s => s.SetProperty(x => x.AccountTypeCode, "INV").SetProperty(x => x.AccountTypeName, "Investment").SetProperty(x => x.IsLiability, false), CancellationToken);
        await DbContext.TransactionTypes
            .Where(x => x.TransactionTypeId == (int)TransactionTypeEnum.Credit)
            .ExecuteUpdateAsync(s => s.SetProperty(x => x.TransactionTypeCode, "DR").SetProperty(x => x.TransactionTypeName, "Debit"), CancellationToken);
        DbContext.ChangeTracker.Clear();

        // Act
        await SystemData.ApplyAsync(DbContext, false, CancellationToken);
        await SystemData.ApplyAsync(DbContext, false, CancellationToken);

        // Assert
        var creditCard = await DbContext.AccountTypes.AsNoTracking()
            .SingleAsync(x => x.AccountTypeId == (int)AccountTypeEnum.CreditCard, CancellationToken);
        Assert.Equal("CC", creditCard.AccountTypeCode);
        Assert.True(creditCard.IsLiability);
        var credit = await DbContext.TransactionTypes.AsNoTracking()
            .SingleAsync(x => x.TransactionTypeId == (int)TransactionTypeEnum.Credit, CancellationToken);
        Assert.Equal("CR", credit.TransactionTypeCode);
        Assert.Equal("Credit", credit.TransactionTypeName);
    }

    [Fact]
    public async Task GetReferenceData_InactiveRows_AreLeftOut()
    {
        // Arrange
        await DbContext.AccountTypes.Where(x => x.AccountTypeCode == "INV").ExecuteUpdateAsync(s => s.SetProperty(x => x.IsActive, false), CancellationToken);
        await DbContext.TransactionTypes.Where(x => x.TransactionTypeCode == "DR").ExecuteUpdateAsync(s => s.SetProperty(x => x.IsActive, false), CancellationToken);
        await DbContext.TransactionCategories.Where(x => x.TransactionCategoryCode == "IGNORE").ExecuteUpdateAsync(s => s.SetProperty(x => x.IsActive, false), CancellationToken);

        // Act
        var result = await HttpClient.GetResultAsync<ReferenceDataDto>(Endpoint, CancellationToken);

        // Assert
        Assert.DoesNotContain(result.AccountTypes, x => x.Code == "INV");
        Assert.DoesNotContain(result.TransactionTypes, x => x.Code == "DR");
        Assert.DoesNotContain(result.TransactionCategories, x => x.Code == "IGNORE");
    }

    [Fact]
    public async Task ApplySystemData_ShiftedTransactionCategories_AreReconciledToTheEnum()
    {
        // Arrange: reproduce a database seeded before the fix, where ids were two places off the enum.
        await DbContext.TransactionCategories
            .Where(x => x.TransactionCategoryId == (int)TransactionCategoryEnum.InternalTransfer)
            .ExecuteUpdateAsync(s => s.SetProperty(x => x.TransactionCategoryCode, "CREDIT").SetProperty(x => x.TransactionCategoryName, "Credit Card Payment"), CancellationToken);
        DbContext.ChangeTracker.Clear();

        // Act
        await SystemData.ApplyAsync(DbContext, false, CancellationToken);
        await SystemData.ApplyAsync(DbContext, false, CancellationToken);

        // Assert
        var category = await DbContext.TransactionCategories.AsNoTracking()
            .SingleAsync(x => x.TransactionCategoryId == (int)TransactionCategoryEnum.InternalTransfer, CancellationToken);
        Assert.Equal("TRANSFER", category.TransactionCategoryCode);
        Assert.Equal("Internal Transfer", category.TransactionCategoryName);
    }
}
