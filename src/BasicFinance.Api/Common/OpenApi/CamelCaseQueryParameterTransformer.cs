using System.Text.Json;
using Microsoft.AspNetCore.OpenApi;
using Microsoft.OpenApi;

namespace BasicFinance.Api.Common.OpenApi;

/// <summary>
/// Publishes query parameters in camelCase so they match the casing of the API's JSON bodies and path parameters.
/// </summary>
/// <remarks>
/// Only the OpenAPI document changes. Request records keep their PascalCase property names because query string
/// binding ignores case.
/// </remarks>
internal sealed class CamelCaseQueryParameterTransformer : IOpenApiOperationTransformer
{
    /// <inheritdoc />
    public Task TransformAsync(
        OpenApiOperation operation,
        OpenApiOperationTransformerContext context,
        CancellationToken cancellationToken)
    {
        var queryParameters = operation.Parameters?
            .OfType<OpenApiParameter>()
            .Where(parameter => parameter is { In: ParameterLocation.Query, Name: not null }) ?? [];

        foreach (var parameter in queryParameters)
        {
            parameter.Name = JsonNamingPolicy.CamelCase.ConvertName(parameter.Name!);
        }

        return Task.CompletedTask;
    }
}
