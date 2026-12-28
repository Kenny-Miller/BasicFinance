using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.OpenApi;
using Microsoft.OpenApi;

namespace BasicFinance.Api.Common.OpenApi;

/// <summary>
/// Publishes the bearer token, and the 401 response sent without one, on every endpoint that requires authorization.
/// </summary>
internal sealed class BearerSecurityTransformer : IOpenApiOperationTransformer
{
    /// <summary>
    /// The name of the security scheme in the OpenAPI document.
    /// </summary>
    public const string SchemeName = "Bearer";

    /// <inheritdoc />
    public Task TransformAsync(
        OpenApiOperation operation,
        OpenApiOperationTransformerContext context,
        CancellationToken cancellationToken)
    {
        var metadata = context.Description.ActionDescriptor.EndpointMetadata;
        if (context.Document is not { } document
            || !metadata.OfType<IAuthorizeData>().Any()
            || metadata.OfType<IAllowAnonymous>().Any())
        {
            return Task.CompletedTask;
        }

        // Does nothing when an earlier operation already added the scheme.
        document.AddComponent<IOpenApiSecurityScheme>(SchemeName, new OpenApiSecurityScheme
        {
            Type = SecuritySchemeType.Http,
            Scheme = "bearer",
            BearerFormat = "JWT",
        });

        (operation.Security ??= []).Add(new OpenApiSecurityRequirement
        {
            [new OpenApiSecuritySchemeReference(SchemeName, document)] = [],
        });

        (operation.Responses ??= []).TryAdd("401", new OpenApiResponse { Description = "Unauthorized" });

        return Task.CompletedTask;
    }
}
