# Changelog

All notable changes to Ditchroll are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/). Each release also carries a build
number (the CI run that produced it) and the commit it was built from; both are
shown at the bottom of every page and at `/api/health`.

## [Unreleased]

## [1.0.0] - 2026-12-16

The first release: everything a volunteer commission needs to run an acequia,
in Spanish and English, on a laptop or a phone out on the ditch.

### Roll of parciantes

- Roll with each parciante's tracts, irrigated acres, water-right shares, OSE
  file numbers, priority dates and headgates, plus their balance and the labor
  they owe at the cleaning.
- A private page for each parciante, reached from a link or the QR code on
  their printed roll card: their next turns, balance and labor owed.
- Printable roll cards (PDF) with QR codes, eight to a page.
- Membership spreadsheet (CSV) with dues, assessments, fines, payments and balance.

### Water turns

- Turn schedules that split the cycle in proportion to acres or shares, upstream
  tracts first, rounded to whole blocks without losing or inventing a minute.
- Dry years: set the water supply and every turn shrinks in the same proportion.
- Several cycles per schedule, a minimum turn, and a timeline of the rotation.
- Text messages to each parciante before their gate opens, through Twilio or an
  Android phone running SMS Gateway for Android, in each person's language.

### On the ditch (offline)

- A field view for the mayordomo that works with no signal: the gate open now,
  who is next, one-tap texts and calls, and turn status.
- Cleaning sign-in by scanning roll-card QR codes or by name, with a count of
  peones; changes are queued on the phone and synced exactly once when the
  connection returns.
- Installable as an app (PWA) with a service worker.

### Money

- Annual dues billed from the bylaws (per acre, per tract or per share, plus a
  base), special assessments, and labor fines for missed peones at the cleaning.
- Payments with sequential receipt numbers and PDF receipts; voiding keeps the
  number on file.
- General ledger with income and expense categories; payments post themselves,
  split between dues, assessments and fines oldest-first.
- State Auditor certification worksheet for the fiscal year: revenue and
  expenditures from the ledger, cash at the start and end of the year, and the
  tier, leaving out capital outlay and grants as the audit rule does.

### Governance

- Meetings with agendas, commissioners present, roll-call votes on each motion,
  minutes, and a PDF of the minutes; draft minutes are tracked against the
  10-working-day deadline.
- Inspection of Public Records Act log with the 3-business-day and 15-day deadlines.
- Asset list with cost and condition, and a deadlines panel on the dashboard.

### Platform

- SvelteKit 3 and Svelte 5; PostgreSQL in production, or an embedded database
  (PGlite) for a single acequia with nothing else to install.
- Full Spanish and English, chosen per person; Mountain Time throughout.
- Roles for commissioners, the mayordomo, treasurer, secretary and read-only users.
- Docker image for amd64 and arm64, Docker Compose with PostgreSQL, and a
  sample acequia for trying it out.

[Unreleased]: https://github.com/lobojoel2003/Ditchroll/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/lobojoel2003/Ditchroll/releases/tag/v1.0.0
