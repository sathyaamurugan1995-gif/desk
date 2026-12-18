# Desk Tools

Two original, browser-based projects for everyday tasks. Each works with no account, database service, analytics service, or build process.

## Projects

| Project | Entry point | Main functionality |
| --- | --- | --- |
| ShiftLog | [shiftlog/index.html](shiftlog/index.html) | Personal shift records, breaks, overnight shifts, weekly review, CSV, backup and restore |
| Stockroom | [stockroom/index.html](stockroom/index.html) | Item catalog, receiving and issuing, low-stock warnings, audit ledger, CSV and backups |

Open the [tools directory](index.html) for both apps.

## Run locally

From the repository root, run:

```sh
python3 -m http.server 8000
```

Visit http://localhost:8000/tools/. All frontend assets are in this directory; no external dependencies are downloaded. Use a modern browser with localStorage support. The tools can work without internet after assets are loaded, but there is no service worker for guaranteed offline reloads.

## Data and limitations

- Records are stored in the browser under separate versioned keys; they do not sync across browsers or devices. Export regular JSON backups. Restore validates the format and asks before replacing current records.
- ShiftLog computes entered clock-time durations, not payroll, legal overtime or daylight-saving adjustments. Each shift belongs to its start date.
- Stockroom counts whole units at one location. Inventory is derived from recorded movements; issuing more than available is rejected. It is not a multi-user inventory system.
- CSV exports include the selected/visible entries, or the entire stock ledger for movement exports.
- This version is designed for individual or small-scale use. It does not authenticate users, encrypt local data at rest, or provide access control. Do not enter confidential data on shared devices.

## Development and verification

Core business logic lives in each project's `core.js`; the browser interface is implemented in `app.js`. Node.js 20+ can run the dependency-free tests:

```sh
node --test tools/shiftlog/core.test.cjs tools/stockroom/core.test.cjs
```

To contribute, describe a real issue, reproduce it, make a focused change, and add a regression test when appropriate. Make a backup before testing with real records. No user or adoption statistics are claimed.

No license has been selected yet; repository visibility by itself does not grant permission to redistribute the code.
