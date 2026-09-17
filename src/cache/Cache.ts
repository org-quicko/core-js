import type { TTLCache } from "@isaacs/ttlcache";

/** Attach a TTLCache<string, unknown> to the decorated method's receiver. */
export const CACHE_MAP_KEY = Symbol.for("@org-quicko/core/cache");

export interface CacheOptions<This, Args extends unknown[], Result> {
	/** Identify one result shape within a cache. Key functions receive the method's this and arguments. */
	key: string | ((this: This, ...methodArguments: Args) => string);
	/** Return true to return a result without caching it. */
	unless: (result: Result) => boolean;
}

/**
 * Cache fulfilled plain data using the receiver's Symbol-attached TTL cache.
 *
 * @remarks
 * Supports standard TypeScript method decorators. Omit the receiver's
 * CACHE_MAP_KEY property to bypass caching and key evaluation. Undefined results and
 * rejected calls are never cached. Stored values and cache hits are cloned with
 * structuredClone; do not cache class instances, functions, streams or callbacks.
 * The client controls TTL, capacity and clearing. Concurrent misses run independently.
 */
export function Cache<This extends object, Args extends unknown[], Result>(options: CacheOptions<This, Args, Result>) {
	return function <Value extends Result>(
		originalMethod: (this: This, ...methodArguments: Args) => Promise<Value>,
	) {
		return async function (this: This, ...methodArguments: Args): Promise<Value> {
			const cache = (this as { readonly [CACHE_MAP_KEY]?: TTLCache<string, unknown> })[CACHE_MAP_KEY];
			if (cache === undefined) {
				return originalMethod.apply(this, methodArguments);
			}

			const cacheKey = typeof options.key === "function"
				? options.key.apply(this, methodArguments)
				: options.key;
			const cached = cache.get(cacheKey);
			if (cached !== undefined) {
				// The caller's key contract preserves the method's result type.
				return structuredClone(cached) as Value;
			}

			const result = await originalMethod.apply(this, methodArguments);
			if (result !== undefined && !options.unless(result)) {
				cache.set(cacheKey, structuredClone(result));
			}
			return result;
		};
	};
}
