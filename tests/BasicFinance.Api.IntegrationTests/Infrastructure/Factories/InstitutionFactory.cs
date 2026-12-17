using BasicFinance.Infrastructure.Entities;

namespace BasicFinance.Api.IntegrationTests.Infrastructure.Factories;

public static class InstitutionFactory
{
    public static Institution Create(
        string name = "Test Institution",
        string institutionCode = "TEST",
        string? logoUrl = null)
    {
        return new(institutionCode, name, logoUrl);
    }
}
