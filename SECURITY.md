# Security

Ditchroll holds the records of a public body: names, phone numbers, balances and
minutes. Please report vulnerabilities privately.

## Reporting a vulnerability

Use GitHub's private reporting:
**[Report a vulnerability](https://github.com/lobojoel2003/Ditchroll/security/advisories/new)**.
Please include the version (shown at the bottom of every page and at
`/api/health`), what an attacker could do, and how to reproduce it.

## Supported versions

Security fixes go into the latest release. Keep your installation up to date by
pulling the newest image (`ghcr.io/lobojoel2003/ditchroll:1`) or release tarball.

## How Ditchroll protects data

- Passwords are hashed with scrypt; sessions are random tokens stored only as
  SHA-256 hashes, in `HttpOnly`, `SameSite=Lax` cookies.
- Every action checks the user's role on the server; the mayordomo and read-only
  roles cannot reach money or settings they are not given.
- Forms are protected against cross-site request forgery by origin checks.
- A parciante's personal page is reached only through an unguessable link on
  their roll card, is never indexed, and shows nothing about anyone else.
- Spreadsheet exports neutralise formulas in user-entered text.
- Serve Ditchroll over HTTPS and back up the database.
