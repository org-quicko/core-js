# @in-org-quicko/core

Foundational TypeScript library used across Quicko for shared beans, types, utilities, logger helpers, and exceptions.

## Installation

```bash
npm install @in-org-quicko/core
```

Install `zod` (4.x) too. It is a peer dependency.

```bash
npm install @in-org-quicko/core zod
```

## Usage

The beans are zod schemas, and each schema has a type with the same name.

```ts
import { z } from 'zod';
import { BaseObject } from '@in-org-quicko/core/beans';

const Payment = BaseObject.extend({ amount: z.number(), details: z.json().optional() });
type Payment = z.infer<typeof Payment>;

const payment: Payment = Payment.parse(json); // throws a ZodError if the JSON does not match
const id = payment.id;
```

| Entry point | Contents |
|---|---|
| `@in-org-quicko/core/beans` | `BaseObject` |
| `@in-org-quicko/core/types` | `LoggingLevel`, `SortOrder` |
| `@in-org-quicko/core/utils` | `DateUtil` |
| `@in-org-quicko/core/exceptions` | `BaseException` and the other exceptions |
| `@in-org-quicko/core/logger` | `LoggerFactory` (Node.js only) |

## Migrate from `@org-quicko/core` 2.x

- `BaseObject` is a zod schema, not a class. Use `BaseObject.extend({...})` in place of `extends BaseObject`, and `object.id` in place of `object.getId()`. Read and write the keys with dot notation.
- `JSONObject`, `JSONArray` and `JSONValue` are removed. Use `z.json()` from zod for a JSON value, `z.record(z.string(), z.json())` for a JSON object and `z.array(z.json())` for a JSON array. Read a value with `object.key` in place of `object.getString('key')`.
- The `@org-quicko/core/zod` entry point is removed. Use `@in-org-quicko/core/beans` in its place.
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

- `package.json`: `1.0.0`
- release tag: `v1.0.0`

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
