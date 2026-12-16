<div align="center">

<img src="static/logo.svg" alt="Ditchroll logo: a headgate over an acequia running through fields" width="112" height="112" />

# Ditchroll

**Member rolls, water turns and dues for acequias.**<br />
**Padrón, turnos de agua y cuotas para acequias.**

[![CI](https://github.com/lobojoel2003/Ditchroll/actions/workflows/ci.yml/badge.svg)](https://github.com/lobojoel2003/Ditchroll/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/lobojoel2003/Ditchroll?sort=semver&color=17697a)](https://github.com/lobojoel2003/Ditchroll/releases/latest)
[![Docker](https://img.shields.io/badge/docker-ghcr.io%2Flobojoel2003%2Fditchroll-17697a?logo=docker&logoColor=white)](https://github.com/lobojoel2003/Ditchroll/pkgs/container/ditchroll)
[![License: AGPL-3.0](https://img.shields.io/badge/license-AGPL--3.0-b0532e)](LICENSE)
[![Español · English](https://img.shields.io/badge/idioma-espa%C3%B1ol%20%C2%B7%20english-5f7a4a)](#en-español)

<img src="docs/screenshots/dashboard.png" alt="The Ditchroll dashboard in Spanish: parciantes, irrigated acres, money owed and cash on hand; the gate open now and who is next on the ditch; deadlines for minutes and records requests" width="900" />

</div>

Acequias are the community irrigation ditches of New Mexico and southern
Colorado. Their members, the **parciantes**, elect three commissioners and a
**mayordomo**, who sets the irrigation turns and leads the spring cleaning of
the ditch. In New Mexico an acequia is also a public body, so its volunteer
officers keep minutes, answer public-records requests and report to the State
Auditor, on top of the water and the dues. Most of that lives on paper and in
one person's memory.

Ditchroll puts it in one place, in Spanish and English, on a laptop at the
meeting hall or a phone out on the ditch, with or without a signal.

## En español

Ditchroll es un programa libre para las acequias de Nuevo México y el sur de
Colorado. Guarda el **padrón** de parciantes con sus terrenos y derechos de
agua; calcula el **repartimiento** de los turnos en proporción a cada derecho
(y lo acorta parejo en un año seco); manda un **mensaje de texto** a cada
parciante antes de que se abra su compuerta; lleva la **lista de la limpia**
con códigos QR, las **multas** por peones que faltaron, las **cuotas**, los
**recibos** y el **libro mayor**; y prepara las **actas** con votación nominal,
el registro de **solicitudes de registros públicos** y la **certificación
anual para el Auditor del Estado**. Todo funciona en español y en inglés, y la
vista del mayordomo funciona **sin señal**.

## Contents

- [What it does](#what-it-does)
- [Screenshots](#screenshots)
- [Try it in two minutes](#try-it-in-two-minutes)
- [Run it for your acequia](#run-it-for-your-acequia)
- [Configuration](#configuration)
- [Text messages](#text-messages)
- [How the numbers are worked out](#how-the-numbers-are-worked-out)
- [Development](#development)
- [Versions, builds and releases](#versions-builds-and-releases)
- [Why Ditchroll exists](#why-ditchroll-exists)
- [License](#license)

## What it does

**Roll of parciantes**

- Every parciante with their tracts, irrigated acres, water-right shares, State
  Engineer (OSE) file numbers, priority dates and headgates.
- Their balance and the labor (peones) they owe at the cleaning, worked out from
  your bylaws.
- Printable **roll cards with QR codes**, and a private page for each parciante
  showing their next turns, balance and labor owed.
- The **membership spreadsheet** the NMAA governance handbook asks for (CSV).

**Water turns**

- Schedules that split the rotation **in proportion to acres or shares**,
  upstream first, rounded to whole blocks without losing a single minute.
- **Dry years**: set the share of normal water and every turn shrinks in the
  same proportion; the rest of the cycle shows as dry.
- **Text reminders** before each gate opens, in each person's language, through
  Twilio or an old Android phone.

**On the ditch: the mayordomo's phone, offline**

- The gate open now, a countdown to the next, and one-tap _Text_ and _Call_.
- **Cleaning sign-in by QR scan** or by name, with the number of peones each
  parciante brought.
- Works with no signal: changes wait on the phone and sync **exactly once** when
  the connection comes back. Installable to the home screen.

**Money**

- **Annual dues** from the bylaws (per acre, per tract or per share, plus a base),
  **special assessments**, and **labor fines** for missed peones.
- Payments with **numbered PDF receipts**; voided receipts stay on file.
- A **general ledger**; payments post themselves, split between dues,
  assessments and fines, oldest first.
- The **State Auditor certification** for the fiscal year filled in from the
  ledger: revenue, expenditures, cash at the start and end of the year, and the
  reporting tier.

**Governance**

- **Meetings and minutes** with agendas, commissioners present and a
  **roll-call vote on every motion**; a PDF of the minutes; the
  **10-working-day** deadline for draft minutes.
- A log of **public records requests** with the Inspection of Public Records
  Act deadlines: an answer in **3 business days**, a decision in **15 days**.
- An **asset list**: headgates, culverts, tools, easements, water rights.

**Everywhere**

- **Spanish and English** throughout, chosen per person (Spanish by default).
- Roles for commissioners, mayordomo, treasurer, secretary and read-only.
- Light and dark themes; works on phones, tablets and computers.

## Screenshots

<table>
  <tr>
    <td width="33%"><img src="docs/screenshots/field-turns.png" alt="The mayordomo's phone: online status, last sync, and the parciante whose gate is open now with a countdown" /></td>
    <td width="33%"><img src="docs/screenshots/field-cleaning.png" alt="Cleaning sign-in on the phone: the work day, how many parciantes and peones are present, and a button to scan QR codes" /></td>
    <td width="33%"><img src="docs/screenshots/member.png" alt="A parciante's own page: their next water turns and what they owe" /></td>
  </tr>
  <tr>
    <td align="center"><sub><b>On the ditch</b>: who has the water now</sub></td>
    <td align="center"><sub><b>La limpia</b>: sign in by QR, offline</sub></td>
    <td align="center"><sub><b>A parciante's page</b>, from their QR card</sub></td>
  </tr>
</table>

| Dry-year rotation                                                                                                                                              | A parciante's account                                                                                                                 |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| ![A weekly rotation at 75% water: a colored timeline of every turn with the dry part of the cycle hatched, and the table of turns](docs/screenshots/turns.png) | ![A parciante with two tracts, their water-right files, balance owed and buttons to record a payment](docs/screenshots/parciante.png) |

| The roll, in English                                                                                                   | State Auditor certification                                                                                                                             |
| ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ![The roll of parciantes in English with tracts, acres, shares, labor owed and balances](docs/screenshots/roll-en.png) | ![The reports page: the reporting tier, a bar against the tier limits, and revenue and expenditures by category](docs/screenshots/certification-en.png) |

| Minutes with roll-call votes                                                                                   | Dark theme                                                              |
| -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| ![A meeting with agenda, commissioners present, minutes and each motion's votes](docs/screenshots/minutes.png) | ![The dashboard in the dark theme](docs/screenshots/dashboard-dark.png) |

## Try it in two minutes

Ditchroll ships with a sample acequia, _Acequia de Muestra_ (every name in it
is invented). With Docker:

```bash
docker run --rm -p 3000:3000 -e DEMO=true -e DATABASE_URL=memory:// -e ORIGIN=http://localhost:3000 ghcr.io/lobojoel2003/ditchroll:latest
```

Or with Node.js 22 or newer:

```bash
git clone https://github.com/lobojoel2003/Ditchroll.git
```

```bash
cd Ditchroll && npm ci && npm run build
```

```bash
DEMO=true DATABASE_URL=memory:// ORIGIN=http://localhost:3000 node build
```

Open <http://localhost:3000> and sign in as **`comision`** (full access) or
**`mayordomo`** with the password **`acequia-demo`**.

## Run it for your acequia

### With Docker Compose and PostgreSQL (recommended)

```bash
curl -O https://raw.githubusercontent.com/lobojoel2003/Ditchroll/main/docker-compose.yml
```

```bash
curl -o .env https://raw.githubusercontent.com/lobojoel2003/Ditchroll/main/.env.example
```

Edit `.env`: set `ORIGIN` to the address people will use (for example
`https://ditchroll.acequia-example.org`) and choose a `POSTGRES_PASSWORD`. Then:

```bash
docker compose up -d
```

Open the address and Ditchroll walks you through setting up the acequia and the
first commissioner's account. Add the other officers under **Settings**.

### With one container and no separate database

For a single acequia on a small computer (the image is built for `amd64` and
`arm64`), Ditchroll can keep its data in an embedded
PostgreSQL-compatible database in a volume:

```bash
docker run -d --name ditchroll -p 3000:3000 -v ditchroll:/data -e ORIGIN=https://ditchroll.example.org ghcr.io/lobojoel2003/ditchroll:latest
```

### Without Docker

Download `ditchroll-vX.Y.Z.tar.gz` from the
[latest release](https://github.com/lobojoel2003/Ditchroll/releases/latest),
unpack it, and run `npm ci --omit=dev` and then `node build` with the settings
below in the environment. Migrations run automatically at start.

> [!IMPORTANT]
> Serve Ditchroll over **HTTPS** (Caddy, nginx or your host's proxy). Phones
> only allow the camera, the QR scanner and offline mode on secure sites.

### Backups

Back up the PostgreSQL database (`pg_dump`) or the `/data` volume regularly.
The membership spreadsheet, ledger, receipt register and asset list can also be
downloaded as CSV from **Reports**.

## Configuration

All settings are environment variables; see [`.env.example`](.env.example).

| Variable                                                          | Default                  | What it does                                                                                                |
| ----------------------------------------------------------------- | ------------------------ | ----------------------------------------------------------------------------------------------------------- |
| `ORIGIN`                                                          | —                        | The public address, e.g. `https://ditchroll.example.org`. Required in production.                           |
| `PORT`                                                            | `3000`                   | Port to listen on.                                                                                          |
| `DATABASE_URL`                                                    | `pglite://./data/pglite` | `postgres://…` for PostgreSQL, `pglite://<dir>` for the embedded database, `memory://` for a throwaway one. |
| `DEMO`                                                            | `false`                  | Load the sample acequia into an empty database.                                                             |
| `REMINDERS`                                                       | `true`                   | Check every minute for turns about to open and text the parciantes.                                         |
| `SMS_PROVIDER`                                                    | `log`                    | `twilio`, `android`, or `log` (record messages without sending).                                            |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM`          | —                        | Twilio account; `TWILIO_FROM` is a number or a Messaging Service SID (`MG…`).                               |
| `ANDROID_SMS_URL`, `ANDROID_SMS_USERNAME`, `ANDROID_SMS_PASSWORD` | —                        | SMS Gateway for Android endpoint and credentials.                                                           |
| `CRON_SECRET`                                                     | —                        | Enables `POST /api/cron/reminders` for hosts that run jobs externally.                                      |

Everything that depends on your **bylaws** — dues and their unit, labor owed per
acre or share, the fine per missing peón, the lead time for texts, the shortest
turn, the fiscal year, holidays, and the State Auditor tier limits — is set by a
commissioner under **Settings**, not in files.

## Text messages

Ditchroll sends a reminder before each gate opens (60 minutes by default), and a
commissioner or the secretary can send a notice to everyone, written once in
Spanish and once in English. Each parciante gets their own language. Choose one:

- **Twilio.** Set `SMS_PROVIDER=twilio` and the three `TWILIO_*` variables.
- **An Android phone.** Install [SMS Gateway for Android](https://sms-gate.app)
  on an old phone with a local SIM, set `SMS_PROVIDER=android` and point
  `ANDROID_SMS_URL` at its cloud relay
  (`https://api.sms-gate.app/3rdparty/v1/message`) or its local address
  (`http://192.168.1.50:8080/message`). Texts cost what that SIM's plan costs.
- **No provider.** Messages are recorded under **Messages** but not sent, and
  the mayordomo can still text from their own phone: every turn has a _Text_
  button that opens the phone's messaging app with the reminder written out.

If your host cannot keep a process running, set `REMINDERS=false` and call the
cron endpoint every minute or two:

```bash
curl -X POST -H "Authorization: Bearer $CRON_SECRET" https://ditchroll.example.org/api/cron/reminders
```

## How the numbers are worked out

**Turns.** Each tract's share of the cycle is its weight (acres or shares, as
the schedule says) over the total weight. The water available is the cycle
length times the supply percentage, so in a dry year every turn shrinks by the
same proportion. Turns are rounded to whole blocks (5 minutes by default) with
the largest-remainder method, so the rounded turns add up exactly to the water
available; a shortest turn can be set, taken from the longest turns. Turns run
back to back from the most upstream tract.

**Labor and fines.** Peones owed = acres, tracts or shares × the rate in the
bylaws, rounded up, never below the minimum. After the cleaning,
_Assess fines_ charges each missing peón at the bylaws' rate; assessing again
replaces the earlier fines, so a late sign-in can be corrected.

**Payments.** Each payment gets the next receipt number and is posted to the
ledger, split across the parciante's oldest unpaid charges, so the ledger shows
how much came in as dues, assessments and fines.

**Deadlines.** Draft minutes: 10 working days after the meeting. Records
requests: a written answer within 3 business days, and the records or a denial
within 15 calendar days. Weekends and the holidays listed in Settings are not
working days.

**State Auditor tier.** Revenue for the tier leaves out capital outlay and
grants. The limits default to the tiers in the NMAA governance handbook (under
$10,000; $10,000 to $50,000; more) and can be changed in Settings.

> [!NOTE]
> Ditchroll helps volunteers keep up with their obligations; it is not legal or
> accounting advice. Check the current Open Meetings Act, Inspection of Public
> Records Act and audit rule (2.2.2.16 NMAC), and your own bylaws, and adjust the
> settings to match. The certification is a worksheet to copy onto the form the
> State Auditor requires.

## Development

|           |                                                                                                                                                                                               |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework | [SvelteKit 3](https://svelte.dev/docs/kit) and Svelte 5, server-rendered, with a service worker for offline use                                                                               |
| Database  | PostgreSQL through [Drizzle ORM](https://orm.drizzle.team); [PGlite](https://pglite.dev) (PostgreSQL in WebAssembly) for development, tests and single-acequia installs                       |
| Documents | [PDFKit](https://pdfkit.org) for receipts, minutes, roll cards and the certification; [qrcode](https://github.com/soldair/node-qrcode) and [jsQR](https://github.com/cozmo/jsQR) for QR codes |
| Tests     | [Vitest](https://vitest.dev) for the domain and services (against a real database), [Playwright](https://playwright.dev) end to end on desktop and phone                                      |

```bash
npm ci
```

```bash
DEMO=true npm run dev
```

| Command                                  |                                                                               |
| ---------------------------------------- | ----------------------------------------------------------------------------- |
| `npm run dev`                            | Development server at <http://localhost:5173> (embedded database in `./data`) |
| `npm run check`                          | Type check                                                                    |
| `npm run lint` / `npm run format`        | Prettier and ESLint                                                           |
| `npm run test:unit`                      | Unit and integration tests (watch mode; add `-- --run` for one pass)          |
| `npm run build` then `npm run test:e2e`  | End-to-end tests against the production build                                 |
| `npm run db:generate`                    | Write a migration after changing `src/lib/server/db/schema.ts`                |
| `npm run db:migrate` / `npm run db:seed` | Apply migrations / load the sample acequia from the command line              |
| `npm run screenshots`                    | Regenerate the README screenshots from a running demo                         |

```text
src/
  lib/
    domain/      pure rules: turns, dues and labor, deadlines, tiers, money (unit tested)
    i18n/        en.ts and es.ts — TypeScript fails the build if a Spanish string is missing
    offline/     the phone's IndexedDB store and sync queue
    server/      database schema, services, PDFs, SMS providers, auth
    components/  shared Svelte components
  routes/
    (app)/       the signed-in app: roll, turns, field, cleaning, dues, ledger, meetings…
    (auth)/      sign-in and first-run setup
    p/[token]/   a parciante's private page
    api/         health, offline sync, cron
  service-worker/
drizzle/         SQL migrations, applied at start
tests/e2e/       Playwright tests
```

Every piece of text on screen goes through `i18n.t('…')`, with the English in
`src/lib/i18n/en.ts` and the Spanish in `src/lib/i18n/es.ts`. See
[CONTRIBUTING.md](CONTRIBUTING.md).

## Versions, builds and releases

- **Versions** follow [Semantic Versioning](https://semver.org); changes are
  listed in [CHANGELOG.md](CHANGELOG.md).
- **Build numbers** are the GitHub Actions run number. The version, build number
  and commit are compiled into the app, shown at the bottom of every page, and
  reported by `GET /api/health`:

  ```json
  { "status": "ok", "version": "1.0.0", "build": "12", "commit": "a1b2c3d", "database": "ok" }
  ```

- **CI** ([`ci.yml`](.github/workflows/ci.yml)) runs on every push and pull
  request: Prettier, ESLint, type checks, unit and integration tests, a check
  that migrations match the schema, end-to-end tests against both PostgreSQL and
  PGlite, and a Docker build with a smoke test.
- **Releases** ([`release.yml`](.github/workflows/release.yml)) run when a
  `vX.Y.Z` tag is pushed: the full test suite, a `.tar.gz` and `.zip` of the
  built app with SHA-256 checksums, a multi-architecture image on GitHub
  Container Registry tagged `X.Y.Z`, `X.Y`, `X` and `latest`, and a GitHub
  release with the notes from the changelog.

To cut a release, bump the version and push the tag:

```bash
npm version minor -m "chore(release): v%s"
```

```bash
git push origin main --follow-tags
```

Or bump `package.json`, update the changelog, push to `main`, and run the
**Release** workflow from the Actions tab with the new tag (for example
`v1.1.0`): it creates the tag on `main` and publishes the release.

## Why Ditchroll exists

New Mexico has close to 700 functioning acequias and Colorado about 20
([National Geographic](https://www.nationalgeographic.com/environment/article/acequias)).
The [New Mexico Acequia Association governance handbook](https://lasacequias.org/wp-content/uploads/2017/10/Governance-Handbook-Rev-2014.pdf)
asks each acequia to keep a membership spreadsheet of dues and assessments,
receipts, a general ledger and an asset list; to have draft minutes recording
each commissioner's vote within 10 working days; to answer records requests
within 3 days and decide them within 15; and to report to the State Auditor by
revenue tier. Colorado ditch companies have the same needs: a
[Colorado School of Mines field-session proposal](https://cs-courses.mines.edu/csci370/FS2024F/Proposals/WalkerWater1.pdf)
for a water-order and shareholder app describes its prototype as not yet complete.

There was no software built for acequias. Ditchroll is free software so that any
acequia, the associations that serve them, or a volunteer with a spare computer
can run it.

## Contributing and security

Ideas from mayordomos, commissioners and parciantes are as welcome as code:
open an issue in Spanish or English. See [CONTRIBUTING.md](CONTRIBUTING.md), and
[SECURITY.md](SECURITY.md) to report a vulnerability privately.

## License

Copyright © 2026 the Ditchroll contributors.

Ditchroll is free software under the [GNU Affero General Public License v3.0](LICENSE)
or later. If you run a modified version for others over a network, you must
offer them its source code.
