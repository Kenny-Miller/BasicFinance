using System.Text.Json.Serialization;
using System.Text.Json.Serialization.Metadata;
using Microsoft.AspNetCore.OpenApi;
using Microsoft.OpenApi;

namespace BasicFinance.Api.Common.OpenApi;

/// <summary>
/// Publishes computed properties (a getter and no setter) as required, because the API always writes them.
/// </summary>
/// <remarks>
/// The OpenAPI generator only marks constructor parameters and <c>required</c> members as required, so a computed
/// property such as <c>ListResult.PageCount</c> would otherwise be published, and generated on the client, as
/// optional. A property is left alone when it is written conditionally: when the serializer skips some values by
/// default, or when the property has its own <see cref="JsonPropertyInfo.ShouldSerialize"/> predicate.
/// </remarks>
internal sealed class ComputedPropertyRequiredTransformer : IOpenApiSchemaTransformer
{
    /// <inheritdoc />
    public Task TransformAsync(
        OpenApiSchema schema,
        OpenApiSchemaTransformerContext context,
        CancellationToken cancellationToken)
    {
        // JsonTypeInfo is the schema's own type, also when the schema is reached through a parent's property.
        var typeInfo = context.JsonTypeInfo;
        if (typeInfo.Kind != JsonTypeInfoKind.Object
            || typeInfo.Options.DefaultIgnoreCondition != JsonIgnoreCondition.Never
            || schema.Properties is not { Count: > 0 } properties)
        {
            return Task.CompletedTask;
        }

        var computedProperties = typeInfo.Properties
            .Where(property => property is { Get: not null, Set: null, ShouldSerialize: null })
            .Where(property => properties.ContainsKey(property.Name));

        foreach (var property in computedProperties)
        {
            (schema.Required ??= new HashSet<string>()).Add(property.Name);
        }

        return Task.CompletedTask;
    }
}
