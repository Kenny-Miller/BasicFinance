namespace BasicFinance.Api.IntegrationTests.Helpers;

public static class TestConstants
{
    public static readonly Guid TestUserGoogleSpreadsheetId = new("00000000-0000-0000-0000-000000000001");

    public const int WellsFargoInstitutionId = 1;
    public const int ChaseInstitutionId = 2;
    public const int SchwabInstitutionId = 3;

    public const string WellsFargoInstitutionCode = "WF";
    public const string ChaseInstitutionCode = "CHASE";

    public const string ZeroGuid = "00000000-0000-0000-0000-000000000000";
    public const int NonExistentInstitutionId = 99999;
    public const string NonExistentInstitutionCode = "NONE";
}
