# @org-quicko/core

Foundational TypeScript library used across Quicko for shared beans, types, utilities, logger helpers, and exceptions.

## Installation

```bash
npm install @org-quicko/core
```

## Instance caching

Import `Cache` and `CACHE_MAP_KEY` from `@org-quicko/core/cache`. Each client creates its
own `TTLCache` under the Symbol. Omitting that property disables caching. There
is no application registry, configuration class, or dependency-injection container.

Install the cache library in the client that constructs the store:

```bash
npm install @isaacs/ttlcache
```

```typescript
import { TTLCache } from "@isaacs/ttlcache";
import { CACHE_MAP_KEY, Cache } from "@org-quicko/core/cache";

class DataClient {
  declare readonly [CACHE_MAP_KEY]?: TTLCache<string, unknown>;

  constructor(
    private readonly baseUrl: string,
    cache?: { ttlMilliseconds: number; maxEntries?: number },
  ) {
    if (cache !== undefined) {
      Object.defineProperty(this, CACHE_MAP_KEY, {
        value: new TTLCache<string, unknown>({
          ttl: cache.ttlMilliseconds,
          max: cache.maxEntries,
          checkAgeOnGet: true,
          updateAgeOnGet: false,
        }),
        enumerable: false,
        writable: false,
        configurable: false,
      });
    }
  }

  @Cache({
    key(this: DataClient, id: string) {
      return this.getEntryUrl(id);
    },
    unless: (result: unknown) => result === null,
  })
  async fetchEntry(id: string): Promise<unknown> {
    const response = await fetch(this.getEntryUrl(id));
    if (!response.ok) throw new Error(`Request failed: ${response.status}`);
    return response.json();
  }

  clearCache(): void {
    this[CACHE_MAP_KEY]?.clear();
  }

  private getEntryUrl(id: string): string {
    return new URL(`/entries/${encodeURIComponent(id)}`, this.baseUrl).href;
  }
}

const cachedClient = new DataClient("https://example.com", {
  ttlMilliseconds: 60_000,
  maxEntries: 1_000,
});
const uncachedClient = new DataClient("https://example.com");
```

- Uses standard TypeScript 5+ decorators. Consumers must leave `experimentalDecorators`
  disabled. Legacy descriptor decorators are not supported by this module.
- The decorator reads `this[CACHE_MAP_KEY]`. A client can explicitly attach the same cache
  to its reader instances when they should share results.
- Keys are literal strings or synchronous functions receiving the method's `this`
  and arguments. Each key must identify one result shape within a cache.
- `unless` runs after a successful call. Returning `true` skips insertion. Rejections
  and `undefined` results are never cached. Other falsy values can be cached.
- Only decorated methods are intercepted. HTTP status checks remain in the client;
  throw for unsuccessful responses before returning the decoded data.
- Cache plain data. `structuredClone` copies stored values and hits, isolating callers'
  mutations. Page objects, class instances, callbacks, streams and Axios response
  objects are outside this contract. Node.js 18+ or a browser with `structuredClone`
  is required for caching.
- The client owns TTL and capacity. The options above check expiry on reads and
  preserve a fixed lifetime after insertion. No method-level TTL is applied.
- Concurrent misses make independent calls. Clearing removes existing entries;
  a pending successful call can insert its result afterward. Clearing does not cancel work.
- `Symbol.for` gives ESM and CommonJS the same property key. Cache data lives on each
  receiver, so separate clients do not share results unless they explicitly share a cache.

## Local Development

```bash
npm ci
npm run lint
npm run build
npm run test
```

## Release Flow

This repo uses GitHub Actions for:

- pull request validation
- release drafting on `main`
- npm publish when a GitHub release is published

PR titles are used in release notes, and labels (`major`, `minor`, `patch`) drive the draft version bump.

## Publishing

1. Update `package.json` version.
2. Merge the change into `main`.
3. Review the draft release on GitHub.
4. Publish the release with a tag that matches the package version.

Example:

- `package.json`: `2.0.5`
- release tag: `v2.0.5`

When the release is published, GitHub Actions will:

- run install, tests, and build
- skip publish if that version already exists on npm
- publish to npm with provenance enabled

## Requirements

- GitHub Actions secret: `NPM_TOKEN`
- correct `package.json` metadata:
  - `repository.url`
  - `homepage`
  - `bugs.url`

If repository metadata does not match `https://github.com/org-quicko/core-js`, npm provenance validation can fail.
