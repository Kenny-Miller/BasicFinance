using System.Collections.Frozen;
using System.Linq.Expressions;
using BasicFinance.Api.Common.Authentication;
using BasicFinance.Domain.Queries;
using BasicFinance.Infrastructure;
using BasicFinance.Infrastructure.Entities;
using BasicFinance.Infrastructure.Extensions;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Wolverine.Http;

namespace BasicFinance.Api.Features.Transactions
{
    /// <summary>
    /// Contains all logic associated with the <see cref="ListTransactions"/> Endpoint.
    /// </summary>
    public static class ListTransactions
    {
        /// <summary>
        /// Request Dto for the <see cref="ListTransactions"/> endpoint.
        /// </summary>
        /// <param name="Page"></param>
        /// <param name="PageSize"></param>
        /// <param name="SortField"></param>
        /// <param name="SortDirection"></param>
        /// <param name="StartDate"></param>
        /// <param name="EndDate"></param>
        /// <param name="MinAmount"></param>
        /// <param name="MaxAmount"></param>
        /// <param name="TransactionTypeCodes">Matches any of these transaction type codes.</param>
        /// <param name="TransactionCategoryCodes">Matches any of these transaction category codes.</param>
        /// <param name="AccountIds">Matches any of these accounts.</param>
        /// <param name="AccountTypeCodes">Matches transactions on accounts of any of these account types.</param>
        /// <param name="InstitutionCodes">Matches transactions on accounts at any of these institutions.</param>
        /// <param name="Search">Matches transactions whose description contains this text, ignoring case.</param>
        public record Request(
            int? Page,
            int? PageSize,
            string? SortField,
            string? SortDirection,
            DateTime? StartDate,
            DateTime? EndDate,
            decimal? MinAmount,
            decimal? MaxAmount,
            string[]? TransactionTypeCodes,
            string[]? TransactionCategoryCodes,
            Guid[]? AccountIds,
            string[]? AccountTypeCodes,
            string[]? InstitutionCodes,
            string? Search) : IPagedQuery, ISortedQuery;

        /// <summary>
        /// Retrieves <see cref="Transaction"/>s associated with the authenticated user
        /// based on the provided search criteria.
        /// </summary>
        /// <param name="request">The request query parameters.</param>
        /// <param name="user">The authenticated user performing the request.</param>
        /// <param name="dbContext">Application <see cref="AppDbContext"/> used to query persisted spreadsheets.</param>
        /// <param name="cancellationToken">Cancellation token for the request.</param>
        /// <returns>
        /// Returns <see cref="Ok{TValue}"/> with a <see cref="ListResult{TValue}"/> of <see cref="TransactionDto"/> when successful,
        /// or <see cref="BadRequest"/> on failure.
        /// </returns>
        [Authorize]
        [WolverineGet("api/transactions")]
        public static async Task<Ok<ListResult<TransactionDto>>> HandleAsync(
            [FromQuery] Request request,
            AuthenticatedUser user,
            AppDbContext dbContext,
            CancellationToken cancellationToken)
        {
            var sortField = request.SortField ?? nameof(TransactionDto.Date);
            var sortExpressionSelector = SortFieldExpressionSelectors.GetValueOrDefault(sortField, x => x.Date);

            var baseQuery = dbContext.Transactions
                .AsNoTracking()
                .Where(x => x.UserId == user.Id)
                .Where(x => x.IsActive);

            baseQuery = ApplyFilters(baseQuery, request);

            var totalCount = await baseQuery.CountAsync(cancellationToken);

            var transactions = await baseQuery
                .OrderBy(sortExpressionSelector, request)
                    .ThenBy(x => x.Description, request)
                    .ThenBy(x => x.TransactionId, request)
                .Paginate(request)
                .Select(x => new TransactionDto(
                    x.TransactionId,
                    x.TransactionType.TransactionTypeName,
                    x.TransactionCategory.TransactionCategoryName,
                    x.Account.AccountName,
                    x.Date,
                    x.Amount,
                    x.Description))
                .ToListAsync(cancellationToken);

            return TypedResults.Ok(new ListResult<TransactionDto>(transactions, request.Page, request.PageSize, totalCount));
        }

        /// <summary>
        /// Applies optional filter predicates to the base query.
        /// </summary>
        private static IQueryable<Transaction> ApplyFilters(IQueryable<Transaction> query, Request request)
        {
            if (request.StartDate.HasValue)
            {
                var start = new DateTimeOffset(DateTime.SpecifyKind(request.StartDate.Value, DateTimeKind.Utc));
                query = query.Where(x => x.Date >= start);
            }

            if (request.EndDate.HasValue)
            {
                var end = new DateTimeOffset(DateTime.SpecifyKind(request.EndDate.Value, DateTimeKind.Utc));
                query = query.Where(x => x.Date <= end);
            }

            if (request.MinAmount.HasValue)
            {
                query = query.Where(x => x.Amount >= request.MinAmount.Value);
            }

            if (request.MaxAmount.HasValue)
            {
                query = query.Where(x => x.Amount <= request.MaxAmount.Value);
            }

            if (request.TransactionTypeCodes is { Length: > 0 } transactionTypeCodes)
            {
                query = query.Where(x => transactionTypeCodes.Contains(x.TransactionType.TransactionTypeCode));
            }

            if (request.TransactionCategoryCodes is { Length: > 0 } transactionCategoryCodes)
            {
                query = query.Where(x => transactionCategoryCodes.Contains(x.TransactionCategory.TransactionCategoryCode));
            }

            if (request.AccountIds is { Length: > 0 } accountIds)
            {
                query = query.Where(x => accountIds.Contains(x.AccountId));
            }

            if (request.AccountTypeCodes is { Length: > 0 } accountTypeCodes)
            {
                query = query.Where(x => accountTypeCodes.Contains(x.Account.AccountType.AccountTypeCode));
            }

            if (request.InstitutionCodes is { Length: > 0 } institutionCodes)
            {
                query = query.Where(x => institutionCodes.Contains(x.Account.Institution.InstitutionCode));
            }

            if (!string.IsNullOrWhiteSpace(request.Search))
            {
                query = query.Where(x => EF.Functions.ILike(x.Description, $"%{request.Search}%"));
            }

            return query;
        }

        /// <summary>
        /// Reference dictionary mapping sortable field names to their corresponding selectors for the <see cref="Transaction"/>.
        /// </summary>
        private static readonly FrozenDictionary<string, Expression<Func<Transaction, object>>> SortFieldExpressionSelectors = new Dictionary<string, Expression<Func<Transaction, object>>>(StringComparer.OrdinalIgnoreCase)
        {
            [nameof(TransactionDto.Id)] = x => x.TransactionId,
            [nameof(TransactionDto.TransactionTypeName)] = x => x.TransactionType.TransactionTypeCode,
            [nameof(TransactionDto.TransactionCategoryName)] = x => x.TransactionCategory.TransactionCategoryCode,
            [nameof(TransactionDto.AccountName)] = x => x.Account.AccountName,
            [nameof(TransactionDto.Date)] = x => x.Date,
            [nameof(TransactionDto.Amount)] = x => x.Amount,
            [nameof(TransactionDto.Description)] = x => x.Description,
        }.ToFrozenDictionary();
    }
}