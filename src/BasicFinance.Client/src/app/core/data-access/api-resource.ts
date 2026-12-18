import { HttpClient } from '@angular/common/http';
import { inject, resource, ResourceParamsContext, ResourceRef } from '@angular/core';

/**
 * Builds a request's query from whatever signals it reads; the resource refetches when they change.
 * Returning `undefined` keeps the resource idle (no request). A signal holding the whole query can
 * be passed as is, and a request that depends on another resource can `ctx.chain()` it.
 */
export type ApiParams<TQuery> = (ctx: ResourceParamsContext) => TQuery | undefined;

/** The options every generated SDK call takes: the app's `HttpClient`, and throw on an error response. */
export interface ApiRequestOptions {
  httpClient: HttpClient;
  throwOnError: true;
}

/** Calls one generated SDK function, spreading `options` into its own options. */
export type ApiSend<TQuery, TData> = (
  options: ApiRequestOptions,
  query: TQuery,
) => Promise<{ data: TData }>;

/**
 * Creates a resource that loads one API endpoint. Call it from a client method, which the caller
 * runs in an injection context (a field initializer or constructor).
 * @param send Calls the SDK function, e.g. `(options, query) => getApiInsightsNetworth({ ...options, query })`.
 * @param params The query, for an endpoint that takes one. Omit it to load once.
 * @returns A resource holding the response body.
 */
export function apiResource<TData, TQuery = void>(
  send: ApiSend<TQuery, TData>,
  params?: ApiParams<TQuery>,
): ResourceRef<TData | undefined> {
  const options: ApiRequestOptions = { httpClient: inject(HttpClient), throwOnError: true };
  return resource({
    params,
    loader: async ({ params }) => (await send(options, params as TQuery)).data,
  });
}
