using BasicFinance.DataProcessor.IntegrationTests.Constants;
using BasicFinance.Infrastructure;
using BasicFinance.Infrastructure.Seeding;

namespace BasicFinance.DataProcessor.IntegrationTests.Helpers;

public static class DbSeedHelper
{
    public static async Task SeedGlobalDataAsync(AppDbContext dbContext, CancellationToken cancellationToken = default)
    {
        dbContext.UserGoogleSpreadsheets.Add(new(TestConstants.TestUserId, TestConstants.TestGoogleSheetId, "Test Spreadsheet")
        {
            UserGoogleSpreadsheetId = TestConstants.TestUserGoogleSpreadsheetId,
        });

        await dbContext.SaveChangesAsync(cancellationToken);

        await SystemData.ApplyAsync(dbContext, false, cancellationToken);
    }
}