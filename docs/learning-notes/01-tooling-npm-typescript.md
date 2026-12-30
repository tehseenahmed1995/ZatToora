# Lessons - Tasks 1 (tooling) + 8 (AI seam basics)

## npm vs Composer (Laravel habits)
- `package.json` ≈ `composer.json`; `package-lock.json` ≈ `composer.lock`.
- Install reproducibly with `npm ci` (like `composer install` from the lock).
- `.npmrc` is npm's config file. We set `ignore-scripts=true` (dependency
  install scripts are a real supply-chain attack vector), `save-exact=true`
  (pinned versions, no `^` drift), and never store tokens in it.
- `npm view <pkg> repository.url maintainers time.modified scripts` before
  adding any new package: check the repo URL, maintainers, freshness, and that
  install scripts are empty - the same sniff test you'd apply to a Packagist
  package.

## TypeScript for a Laravel dev
- `strict` tsconfig turns the compiler into your static analyzer; treat it
  like PHPStan level max from day one rather than retrofitting later.
- Interfaces (`IInvoice`) describe the shape of a Mongoose document, similar
  to describing an Eloquent model's casted attributes.
- `strictObject` Zod types ≈ FormRequest rules with an implicit
  `$request->only(...)` allow-list: unknown fields are rejected.

## Env validation
- `api/src/config/env.ts` parses `process.env` with Zod and fails fast -
  the analogue of validating config in a service provider boot hook instead
  of discovering a missing secret mid-request.
