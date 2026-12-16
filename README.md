# @org-quicko/core

Foundational TypeScript library used across Quicko for shared beans, types, utilities, logger helpers, and exceptions.

## Installation

```bash
npm install @org-quicko/core
```

Install `zod` (4.x) too. It is a peer dependency.

```bash
npm install @org-quicko/core zod
```

## Usage

The beans and types are zod schemas, and each schema has a type with the same name.

```ts
import { z } from 'zod';
import { BaseObject } from '@org-quicko/core/beans';
import { JSONObject } from '@org-quicko/core/types';

const Payment = BaseObject.extend({ amount: z.number(), details: JSONObject.optional() });
type Payment = z.infer<typeof Payment>;

const payment: Payment = Payment.parse(json); // throws a ZodError if the JSON does not match
const id = payment.id;
```

| Entry point | Contents |
|---|---|
| `@org-quicko/core/beans` | `BaseObject` |
| `@org-quicko/core/types` | `JSONValue`, `JSONObject`, `JSONArray`, `LoggingLevel`, `SortOrder` |
| `@org-quicko/core/utils` | `DateUtil` |
| `@org-quicko/core/exceptions` | `BaseException` and the other exceptions |
| `@org-quicko/core/logger` | `LoggerFactory` (Node.js only) |

## Migrate from 2.x

- `BaseObject` is a zod schema, not a class. Use `BaseObject.extend({...})` in place of `extends BaseObject`, and `object.id` in place of `object.getId()`. Read and write the keys with dot notation.
- `JSONObject` and `JSONArray` are zod schemas and plain JSON types, not `Map` and `Array` classes. Read a value with `object.key` in place of `object.getString('key')`. Use `JSONObject.parse(value)` to check a value.
- `JSONValue` does not include `undefined`. A `JSONObject` key may be `undefined`, as an optional key is.
- The `@org-quicko/core/zod` entry point is removed. Its contents are in `@org-quicko/core/beans` and `@org-quicko/core/types`.
- Remove `class-transformer`, `class-validator` and `reflect-metadata` if no other code uses them.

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

- `package.json`: `3.0.0`
- release tag: `v3.0.0`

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
