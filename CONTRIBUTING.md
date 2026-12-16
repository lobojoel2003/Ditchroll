# Contributing to Ditchroll

Thank you for helping acequias. You do not need to write code to contribute:
the most useful thing is often a mayordomo or commissioner explaining how their
acequia actually does something. Open an issue in Spanish or English.

## Getting started

```bash
npm ci
```

```bash
DEMO=true npm run dev
```

Sign in at <http://localhost:5173> as `comision` / `acequia-demo`. The embedded
database lives in `./data`; delete that folder to start over.

## Before you open a pull request

```bash
npm run lint
```

```bash
npm run check
```

```bash
npm run test:unit -- --run
```

```bash
npm run build && npm run test:e2e
```

CI runs all of these, plus the end-to-end tests against PostgreSQL.

## House rules

- **Both languages, always.** Every string on screen goes through `i18n.t()`.
  Add the English to `src/lib/i18n/en.ts` and the Spanish to
  `src/lib/i18n/es.ts`; the build fails if a Spanish string is missing. Use the
  words acequias use: _parciante_, _mayordomo_, _compuerta_, _limpia_, _peón_,
  _repartimiento_, _derecho_.
- **Rules live in `src/lib/domain/`** as small pure functions with unit tests.
  Anything a bylaw or a statute decides should be a setting, not a constant.
- **Schema changes** need a migration: edit `src/lib/server/db/schema.ts`, then
  `npm run db:generate`, and commit the files in `drizzle/`.
- **Money is integer cents**, dates are `YYYY-MM-DD` strings, and times are
  shown in the acequia's time zone.
- **The field view must work offline.** Anything the mayordomo does there goes
  through the queue in `src/lib/offline/` and must be safe to apply twice.
- Add a line to `CHANGELOG.md` under _Unreleased_.

## Commit messages

Use [Conventional Commits](https://www.conventionalcommits.org): `feat:`,
`fix:`, `docs:`, `chore:`, `test:`, `refactor:`.

## Releases

Maintainers release by bumping the version and pushing the tag:

```bash
npm version patch -m "chore(release): v%s"
```

```bash
git push origin main --follow-tags
```

The release workflow tests, builds, publishes the Docker image and creates the
GitHub release from the changelog.

By contributing you agree that your contribution is licensed under the
AGPL-3.0-or-later, like the rest of Ditchroll.
