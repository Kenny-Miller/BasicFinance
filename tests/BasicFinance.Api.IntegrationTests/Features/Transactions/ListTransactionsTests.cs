using BasicFinance.Api.IntegrationTests.Helpers;
using BasicFinance.Api.IntegrationTests.Infrastructure.Extensions;
using BasicFinance.Api.IntegrationTests.Infrastructure.Factories;
using BasicFinance.Api.IntegrationTests.Infrastructure.Fixtures;
using BasicFinance.Domain.Queries;
using Microsoft.EntityFrameworkCore;
using Xunit;
using AccountTypeEnum = BasicFinance.Infrastructure.Enums.AccountType;
using TransactionCategoryEnum = BasicFinance.Infrastructure.Enums.TransactionCategory;
using TransactionDto = BasicFinance.Api.IntegrationTests.Helpers.TransactionDto;
using TransactionTypeEnum = BasicFinance.Infrastructure.Enums.TransactionType;

namespace BasicFinance.Api.IntegrationTests.Features.Transactions;

public class ListTransactionsTests : ApiTestFixtureBase
{
    public ListTransactionsTests(ApiClassFixture fixture)
        : base(fixture)
    {
    }

    [Fact]
    public async Task ListTransactions_UserHasTransactions_ReturnsTransactionList()
    {
        // Arrange
        const string description = "Test Purchase";
        const decimal amount = 42.50m;
        var account = AccountFactory.Create(AuthenticatedUserId);
        await DbContext.SeedAsync(account, CancellationToken);
        var transaction = TransactionFactory.Create(AuthenticatedUserId, account.AccountId, description: description, amount: amount);
        await DbContext.SeedAsync(transaction, CancellationToken);

        // Act
        var result = await HttpClient.GetResultAsync<ListResult<TransactionDto>>("/api/transactions", CancellationToken);

        // Assert
        Assert.Equal(1, result.Page);
        Assert.Equal(QueryConstants.DefaultPageSize, result.PageSize);
        Assert.Equal(1, result.TotalCount);
        Assert.Equal(1, result.PageCount);
        Assert.Single(result.Items);
        Assert.Contains(result.Items, t => t.Description == description);
        Assert.Contains(result.Items, t => t.Amount == amount);
        Assert.Contains(result.Items, t => t.TransactionTypeName == "Debit");
        Assert.Contains(result.Items, t => t.AccountName == account.AccountName);
    }

    [Fact]
    public async Task ListTransactions_WithPagination_ReturnsPaginatedResults()
    {
        // Arrange
        var account = AccountFactory.Create(AuthenticatedUserId);
        await DbContext.SeedAsync(account, CancellationToken);
        var transactions = TransactionFactory.CreateBatch(5, AuthenticatedUserId, account.AccountId).ToList();
        await DbContext.SeedRangeAsync(transactions, CancellationToken);

        // Act
        var result = await HttpClient.GetResultAsync<ListResult<TransactionDto>>("/api/transactions?page=1&pageSize=2", CancellationToken);

        // Assert
        Assert.Equal(1, result.Page);
        Assert.Equal(2, result.PageSize);
        Assert.Equal(5, result.TotalCount);
        Assert.Equal(3, result.PageCount);
        Assert.Equal(2, result.Items.Count());
    }

    [Fact]
    public async Task ListTransactions_FilterByAccountId_ReturnsFilteredResults()
    {
        // Arrange
        var account1 = AccountFactory.Create(AuthenticatedUserId, accountName: "Account 1");
        var account2 = AccountFactory.Create(AuthenticatedUserId, accountName: "Account 2");
        await DbContext.SeedRangeAsync([account1, account2], CancellationToken);
        var tx1 = TransactionFactory.Create(AuthenticatedUserId, account1.AccountId, description: "Tx for Account 1");
        var tx2 = TransactionFactory.Create(AuthenticatedUserId, account2.AccountId, description: "Tx for Account 2");
        await DbContext.SeedRangeAsync([tx1, tx2], CancellationToken);

        // Act
        var result = await HttpClient.GetResultAsync<ListResult<TransactionDto>>($"/api/transactions?accountIds={account1.AccountId}", CancellationToken);

        // Assert
        Assert.Equal(1, result.TotalCount);
        Assert.Equal(1, result.PageCount);
        Assert.All(result.Items, transaction => Assert.Equal("Account 1", transaction.AccountName));
    }

    [Fact]
    public async Task ListTransactions_FilterByMultipleAccountIds_ReturnsTransactionsFromEitherAccount()
    {
        // Arrange
        var account1 = AccountFactory.Create(AuthenticatedUserId, accountName: "Account 1");
        var account2 = AccountFactory.Create(AuthenticatedUserId, accountName: "Account 2");
        var account3 = AccountFactory.Create(AuthenticatedUserId, accountName: "Account 3");
        await DbContext.SeedRangeAsync([account1, account2, account3], CancellationToken);
        var tx1 = TransactionFactory.Create(AuthenticatedUserId, account1.AccountId);
        var tx2 = TransactionFactory.Create(AuthenticatedUserId, account2.AccountId);
        var tx3 = TransactionFactory.Create(AuthenticatedUserId, account3.AccountId);
        await DbContext.SeedRangeAsync([tx1, tx2, tx3], CancellationToken);

        // Act
        var result = await HttpClient.GetResultAsync<ListResult<TransactionDto>>(
            $"/api/transactions?accountIds={account1.AccountId}&accountIds={account2.AccountId}",
            CancellationToken);

        // Assert
        Assert.Equal(2, result.TotalCount);
        Assert.DoesNotContain(result.Items, transaction => transaction.AccountName == "Account 3");
    }

    [Fact]
    public async Task ListTransactions_FilterByInstitutionCodes_ReturnsTransactionsAtThoseInstitutions()
    {
        // Arrange
        var wellsFargo = AccountFactory.Create(AuthenticatedUserId, accountName: "Wells Fargo Checking", institutionId: TestConstants.WellsFargoInstitutionId);
        var chase = AccountFactory.Create(AuthenticatedUserId, accountName: "Chase Checking", institutionId: TestConstants.ChaseInstitutionId);
        var schwab = AccountFactory.Create(AuthenticatedUserId, accountName: "Schwab Brokerage", institutionId: TestConstants.SchwabInstitutionId);
        await DbContext.SeedRangeAsync([wellsFargo, chase, schwab], CancellationToken);
        var tx1 = TransactionFactory.Create(AuthenticatedUserId, wellsFargo.AccountId);
        var tx2 = TransactionFactory.Create(AuthenticatedUserId, chase.AccountId);
        var tx3 = TransactionFactory.Create(AuthenticatedUserId, schwab.AccountId);
        await DbContext.SeedRangeAsync([tx1, tx2, tx3], CancellationToken);

        // Act
        var result = await HttpClient.GetResultAsync<ListResult<TransactionDto>>(
            "/api/transactions?institutionCodes=WF&institutionCodes=CHASE",
            CancellationToken);

        // Assert
        Assert.Equal(2, result.TotalCount);
        Assert.Contains(result.Items, transaction => transaction.AccountName == "Wells Fargo Checking");
        Assert.Contains(result.Items, transaction => transaction.AccountName == "Chase Checking");
        Assert.DoesNotContain(result.Items, transaction => transaction.AccountName == "Schwab Brokerage");
    }

    [Fact]
    public async Task ListTransactions_FilterByAccountTypeCodes_ReturnsTransactionsOnAccountsOfThoseTypes()
    {
        // Arrange
        var checking = AccountFactory.Create(AuthenticatedUserId, accountName: "Checking", accountType: AccountTypeEnum.Checking);
        var savings = AccountFactory.Create(AuthenticatedUserId, accountName: "Savings", accountType: AccountTypeEnum.Savings);
        var creditCard = AccountFactory.Create(AuthenticatedUserId, accountName: "Credit Card", accountType: AccountTypeEnum.CreditCard);
        await DbContext.SeedRangeAsync([checking, savings, creditCard], CancellationToken);
        var tx1 = TransactionFactory.Create(AuthenticatedUserId, checking.AccountId);
        var tx2 = TransactionFactory.Create(AuthenticatedUserId, savings.AccountId);
        var tx3 = TransactionFactory.Create(AuthenticatedUserId, creditCard.AccountId);
        await DbContext.SeedRangeAsync([tx1, tx2, tx3], CancellationToken);

        // Act
        var result = await HttpClient.GetResultAsync<ListResult<TransactionDto>>(
            "/api/transactions?accountTypeCodes=CHK&accountTypeCodes=SAV",
            CancellationToken);

        // Assert
        Assert.Equal(1, result.Page);
        Assert.Equal(QueryConstants.DefaultPageSize, result.PageSize);
        Assert.Equal(2, result.TotalCount);
        Assert.Equal(1, result.PageCount);
        Assert.Contains(result.Items, transaction => transaction.AccountName == "Checking");
        Assert.Contains(result.Items, transaction => transaction.AccountName == "Savings");
        Assert.DoesNotContain(result.Items, transaction => transaction.AccountName == "Credit Card");
    }

    [Fact]
    public async Task ListTransactions_FilterByMultipleTransactionTypeCodes_ReturnsMatchingTypes()
    {
        // Arrange
        var account = AccountFactory.Create(AuthenticatedUserId);
        await DbContext.SeedAsync(account, CancellationToken);
        var debit = TransactionFactory.Create(AuthenticatedUserId, account.AccountId, transactionType: TransactionTypeEnum.Debit);
        var credit = TransactionFactory.Create(AuthenticatedUserId, account.AccountId, transactionType: TransactionTypeEnum.Credit);
        await DbContext.SeedRangeAsync([debit, credit], CancellationToken);

        // Act
        var debitOnly = await HttpClient.GetResultAsync<ListResult<TransactionDto>>("/api/transactions?transactionTypeCodes=DR", CancellationToken);
        var both = await HttpClient.GetResultAsync<ListResult<TransactionDto>>("/api/transactions?transactionTypeCodes=DR&transactionTypeCodes=CR", CancellationToken);

        // Assert
        Assert.Equal(1, debitOnly.TotalCount);
        Assert.All(debitOnly.Items, transaction => Assert.Equal("Debit", transaction.TransactionTypeName));
        Assert.Equal(2, both.TotalCount);
    }

    [Fact]
    public async Task ListTransactions_FilterByMultipleTransactionCategoryCodes_ReturnsMatchingCategories()
    {
        // Arrange
        var account = AccountFactory.Create(AuthenticatedUserId);
        await DbContext.SeedAsync(account, CancellationToken);
        var dining = TransactionFactory.Create(AuthenticatedUserId, account.AccountId, transactionCategory: TransactionCategoryEnum.DiningAndDrinks);
        var groceries = TransactionFactory.Create(AuthenticatedUserId, account.AccountId, transactionCategory: TransactionCategoryEnum.Groceries);
        var uncategorized = TransactionFactory.Create(AuthenticatedUserId, account.AccountId, transactionCategory: TransactionCategoryEnum.Uncategorized);
        await DbContext.SeedRangeAsync([dining, groceries, uncategorized], CancellationToken);
        var diningCode = await CategoryCodeAsync(TransactionCategoryEnum.DiningAndDrinks);
        var groceriesCode = await CategoryCodeAsync(TransactionCategoryEnum.Groceries);

        // Act
        var result = await HttpClient.GetResultAsync<ListResult<TransactionDto>>(
            $"/api/transactions?transactionCategoryCodes={diningCode}&transactionCategoryCodes={groceriesCode}",
            CancellationToken);

        // Assert
        Assert.Equal(2, result.TotalCount);
        Assert.DoesNotContain(result.Items, transaction => transaction.Id == uncategorized.TransactionId);
    }

    [Fact]
    public async Task ListTransactions_FilterByAccountAndCategory_AndsTheFilters()
    {
        // Arrange
        var account1 = AccountFactory.Create(AuthenticatedUserId, accountName: "Account 1");
        var account2 = AccountFactory.Create(AuthenticatedUserId, accountName: "Account 2");
        await DbContext.SeedRangeAsync([account1, account2], CancellationToken);
        var match = TransactionFactory.Create(AuthenticatedUserId, account1.AccountId, transactionCategory: TransactionCategoryEnum.Groceries);
        var wrongAccount = TransactionFactory.Create(AuthenticatedUserId, account2.AccountId, transactionCategory: TransactionCategoryEnum.Groceries);
        var wrongCategory = TransactionFactory.Create(AuthenticatedUserId, account1.AccountId, transactionCategory: TransactionCategoryEnum.DiningAndDrinks);
        await DbContext.SeedRangeAsync([match, wrongAccount, wrongCategory], CancellationToken);
        var groceriesCode = await CategoryCodeAsync(TransactionCategoryEnum.Groceries);

        // Act
        var result = await HttpClient.GetResultAsync<ListResult<TransactionDto>>(
            $"/api/transactions?accountIds={account1.AccountId}&transactionCategoryCodes={groceriesCode}",
            CancellationToken);

        // Assert
        var transaction = Assert.Single(result.Items);
        Assert.Equal(match.TransactionId, transaction.Id);
    }

    private Task<string> CategoryCodeAsync(TransactionCategoryEnum category) =>
        DbContext.TransactionCategories
            .Where(x => x.TransactionCategoryId == (int)category)
            .Select(x => x.TransactionCategoryCode)
            .SingleAsync(CancellationToken);

    [Fact]
    public async Task ListTransactions_FilterByMinAmount_ReturnsFilteredResults()
    {
        // Arrange
        var account = AccountFactory.Create(AuthenticatedUserId);
        await DbContext.SeedAsync(account, CancellationToken);
        var smallTx = TransactionFactory.Create(AuthenticatedUserId, account.AccountId, amount: 50m);
        var largeTx = TransactionFactory.Create(AuthenticatedUserId, account.AccountId, amount: 250m);
        await DbContext.SeedRangeAsync([smallTx, largeTx], CancellationToken);

        // Act
        var result = await HttpClient.GetResultAsync<ListResult<TransactionDto>>("/api/transactions?minAmount=100", CancellationToken);

        // Assert
        Assert.Equal(1, result.TotalCount);
        Assert.Equal(1, result.PageCount);
        Assert.All(result.Items, transaction => Assert.True(transaction.Amount >= 100m));
        Assert.Contains(result.Items, t => t.Amount == 250m);
    }

    [Fact]
    public async Task ListTransactions_FilterBySearch_ReturnsMatchingDescriptionsCaseInsensitive()
    {
        // Arrange
        var account = AccountFactory.Create(AuthenticatedUserId);
        await DbContext.SeedAsync(account, CancellationToken);
        var coffeeTx = TransactionFactory.Create(AuthenticatedUserId, account.AccountId, description: "Coffee Shop Order");
        var groceryTx = TransactionFactory.Create(AuthenticatedUserId, account.AccountId, description: "Grocery Run");
        await DbContext.SeedRangeAsync([coffeeTx, groceryTx], CancellationToken);

        // Act
        var result = await HttpClient.GetResultAsync<ListResult<TransactionDto>>($"/api/transactions?search={Uri.EscapeDataString("COFFEE SHOP")}", CancellationToken);

        // Assert
        Assert.Equal(1, result.Page);
        Assert.Equal(QueryConstants.DefaultPageSize, result.PageSize);
        Assert.Equal(1, result.TotalCount);
        Assert.Equal(1, result.PageCount);
        Assert.Equal("Coffee Shop Order", result.Items.Single().Description);
    }

    [Fact]
    public async Task ListTransactions_FilterByBlankSearch_ReturnsAllTransactions()
    {
        // Arrange
        var account = AccountFactory.Create(AuthenticatedUserId);
        await DbContext.SeedAsync(account, CancellationToken);
        var tx1 = TransactionFactory.Create(AuthenticatedUserId, account.AccountId, description: "Alpha Purchase");
        var tx2 = TransactionFactory.Create(AuthenticatedUserId, account.AccountId, description: "Beta Payment");
        await DbContext.SeedRangeAsync([tx1, tx2], CancellationToken);

        // Act
        var result = await HttpClient.GetResultAsync<ListResult<TransactionDto>>($"/api/transactions?search={Uri.EscapeDataString("  ")}", CancellationToken);

        // Assert
        Assert.Equal(1, result.Page);
        Assert.Equal(QueryConstants.DefaultPageSize, result.PageSize);
        Assert.Equal(2, result.TotalCount);
        Assert.Equal(1, result.PageCount);
        Assert.Equal(2, result.Items.Count());
    }

    [Fact]
    public async Task ListTransactions_UserHasNoTransactions_ReturnsEmptyList()
    {
        // Act
        var result = await HttpClient.GetResultAsync<ListResult<TransactionDto>>("/api/transactions", CancellationToken);

        // Assert
        Assert.Equal(1, result.Page);
        Assert.Equal(QueryConstants.DefaultPageSize, result.PageSize);
        Assert.Equal(0, result.TotalCount);
        Assert.Equal(0, result.PageCount);
        Assert.Empty(result.Items);
    }

    [Fact]
    public async Task ListTransactions_WithSorting_SortsByDateAsc()
    {
        // Arrange
        var account = AccountFactory.Create(AuthenticatedUserId);
        await DbContext.SeedAsync(account, CancellationToken);

        var oldestDate = DateTimeOffset.UtcNow.AddDays(-10);
        var newestDate = DateTimeOffset.UtcNow;
        var middleDate = DateTimeOffset.UtcNow.AddDays(-5);

        var oldestTx = TransactionFactory.Create(AuthenticatedUserId, account.AccountId, date: oldestDate, description: "Oldest");
        var newestTx = TransactionFactory.Create(AuthenticatedUserId, account.AccountId, date: newestDate, description: "Newest");
        var middleTx = TransactionFactory.Create(AuthenticatedUserId, account.AccountId, date: middleDate, description: "Middle");

        await DbContext.SeedRangeAsync([oldestTx, newestTx, middleTx], CancellationToken);

        // Act
        var result = await HttpClient.GetResultAsync<ListResult<TransactionDto>>("/api/transactions?sortField=Date&sortDirection=Asc", CancellationToken);

        // Assert
        Assert.Equal(3, result.TotalCount);
        var descriptions = result.Items.Select(t => t.Description).ToList();
        Assert.Equal("Oldest", descriptions[0]);
        Assert.Equal("Middle", descriptions[1]);
        Assert.Equal("Newest", descriptions[2]);
    }

    [Fact]
    public async Task ListTransactions_WithSorting_SortsByAmountDesc()
    {
        // Arrange
        var account = AccountFactory.Create(AuthenticatedUserId);
        await DbContext.SeedAsync(account, CancellationToken);

        var lowAmount = TransactionFactory.Create(AuthenticatedUserId, account.AccountId, amount: 10m, description: "Low");
        var highAmount = TransactionFactory.Create(AuthenticatedUserId, account.AccountId, amount: 1000m, description: "High");
        var midAmount = TransactionFactory.Create(AuthenticatedUserId, account.AccountId, amount: 500m, description: "Mid");

        await DbContext.SeedRangeAsync([lowAmount, highAmount, midAmount], CancellationToken);

        // Act
        var result = await HttpClient.GetResultAsync<ListResult<TransactionDto>>("/api/transactions?sortField=Amount&sortDirection=Desc", CancellationToken);

        // Assert
        Assert.Equal(3, result.TotalCount);
        var amounts = result.Items.Select(t => t.Amount).ToList();
        Assert.Equal(1000m, amounts[0]);
        Assert.Equal(500m, amounts[1]);
        Assert.Equal(10m, amounts[2]);
    }
}
