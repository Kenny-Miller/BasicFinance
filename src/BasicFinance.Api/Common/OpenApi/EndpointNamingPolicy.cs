using System.Reflection;
using JasperFx;
using JasperFx.CodeGeneration;
using Wolverine.Http;

namespace BasicFinance.Api.Common.OpenApi;

/// <summary>
/// Sets the OpenAPI operation id and tag for each endpoint, based on its class name and namespace.
/// </summary>
/// <remarks>
/// Wolverine's default operation id includes the method name (GetTransactionById_Handle), which ends up in the
/// generated client's function names. Class names must be unique, since operation ids have to be.
/// </remarks>
internal sealed class EndpointNamingPolicy : IHttpPolicy
{
    /// <inheritdoc />
    public void Apply(IReadOnlyList<HttpChain> chains, GenerationRules rules, IServiceContainer container)
    {
        foreach (var chain in chains)
        {
            var endpoint = chain.Method.HandlerType;
            var handler = chain.Method.Method;

            // Use the class name, e.g. GetTransactionById, unless the route attribute sets an OperationId.
            if (handler.GetCustomAttribute<WolverineHttpMethodAttribute>()?.OperationId is null)
            {
                chain.OperationId = endpoint.Name;
            }

            // Use the last part of the namespace, e.g. Transactions, unless the handler has a [Tags] attribute.
            if (handler.GetCustomAttribute<TagsAttribute>() is null
                && endpoint.Namespace?.Split('.') is [.., var tag])
            {
                chain.Metadata.WithTags(tag);
            }
        }
    }
}
