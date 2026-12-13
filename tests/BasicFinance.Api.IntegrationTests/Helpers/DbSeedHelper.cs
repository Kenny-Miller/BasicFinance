using BasicFinance.Infrastructure;
using BasicFinance.Infrastructure.Seeding;

namespace BasicFinance.Api.IntegrationTests.Helpers;

public static class DbSeedHelper
{
    public static async Task SeedGlobalDataAsync(AppDbContext dbContext, string userId, CancellationToken cancellationToken = default)
    {
        dbContext.UserGoogleSpreadsheets.Add(new(userId, "test-sheet-id", "Test Spreadsheet")
        {
            UserGoogleSpreadsheetId = TestConstants.TestUserGoogleSpreadsheetId,
        });

        await dbContext.SaveChangesAsync(cancellationToken);

        await SystemData.ApplyAsync(dbContext, false, cancellationToken);
    }
}
