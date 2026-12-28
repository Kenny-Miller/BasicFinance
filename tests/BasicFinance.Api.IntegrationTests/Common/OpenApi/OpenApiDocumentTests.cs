using System.Net;
using System.Text.Json;
using BasicFinance.Api.IntegrationTests.Infrastructure.Fixtures;
using BasicFinance.Api.IntegrationTests.Infrastructure.Handlers;
using Xunit;

namespace BasicFinance.Api.IntegrationTests.Common.OpenApi;

public class OpenApiDocumentTests : ApiTestFixtureBase
{
    private const string Endpoint = "/openapi/v1.json";

    public OpenApiDocumentTests(ApiClassFixture fixture)
        : base(fixture)
    {
    }

    [Fact]
    public async Task Document_Endpoint_IsNamedAfterItsClassAndTaggedWithItsNamespace()
    {
        // Act
        using var document = await GetDocumentAsync();

        // Assert
        var operation = document.RootElement
            .GetProperty("paths")
            .GetProperty("/api/transactions/{transactionId}")
            .GetProperty("get");
        Assert.Equal("GetTransactionById", operation.GetProperty("operationId").GetString());
        Assert.Equal(["Transactions"], operation.GetProperty("tags").EnumerateArray().Select(x => x.GetString()));
    }

    [Fact]
    public async Task Document_EveryApiEndpoint_RequiresTheBearerToken()
    {
        // Act
        using var document = await GetDocumentAsync();

        // Assert
        var operations = document.RootElement
            .GetProperty("paths")
            .EnumerateObject()
            .Where(path => path.Name.StartsWith("/api/", StringComparison.Ordinal))
            .SelectMany(path => path.Value.EnumerateObject())
            .Select(operation => operation.Value)
            .ToList();
        Assert.NotEmpty(operations);
        Assert.All(operations, operation =>
        {
            var requirement = Assert.Single(operation.GetProperty("security").EnumerateArray());
            Assert.True(requirement.TryGetProperty("Bearer", out _));
            Assert.True(operation.GetProperty("responses").TryGetProperty("401", out _));
        });

        var scheme = document.RootElement.GetProperty("components").GetProperty("securitySchemes").GetProperty("Bearer");
        Assert.Equal("bearer", scheme.GetProperty("scheme").GetString());
    }

    [Fact]
    public async Task Endpoint_WithoutCredentials_ReturnsUnauthorized()
    {
        // Arrange
        HttpClient.DefaultRequestHeaders.Remove(ApiAuthenticationHandler.AuthenticationHeader);

        // Act
        var response = await HttpClient.GetAsync("/api/reference-data", CancellationToken);

        // Assert
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    private async Task<JsonDocument> GetDocumentAsync() =>
        JsonDocument.Parse(await HttpClient.GetStringAsync(Endpoint, CancellationToken));
}
