# Desk

A small browser-based workspace with three standalone HTML apps.

| App | Open | Purpose |
| --- | --- | --- |
| India Market Desk | [index.html](index.html) | Browse a curated list of Indian equities, search or filter the downloaded observations, save a device-local watchlist, and export the visible results as CSV. |
| Metals Desk | [metals.html](metals.html) | Explore metals benchmarks in SGD or INR, compare historical prices, and estimate metal content by weight and gold purity. |
| Desk Chat | [chat.html](chat.html) | Sign in to a shared Firestore workspace, view and search the latest 500 messages, and send text messages. |

## Run locally

No build step is required. Keep all three HTML files in the same folder. Serve them over HTTP for local development:

```sh
python3 -m http.server 8000
```

Visit `http://localhost:8000/`. The two dashboards require working external market-data relays. Chat requires a configured Firebase web app, authorized domain, enabled Email/Password authentication, provisioned users, and correctly deployed Firestore rules.

## Data and privacy

- The dashboards query Yahoo Finance through third-party public relays. Prices can be delayed, incomplete, or unavailable. Cross-check with the primary data provider. Relays can see the requests. The CSV export records the date of each loaded stock observation; it is not an execution feed.
- Market signals describe historical price/volume behavior, not forecasts. The metals calculator is a benchmark estimate only; editable markup and tax assumptions are not official dealer quotes or tax advice.
- Watchlist and dashboard preferences are stored in the current browser. They are not synced to an account.
- Chat is a shared workspace: it is not end-to-end encrypted. Firebase client configuration is not an authorization mechanism. Production access depends on server-side Firestore rules and account provisioning, which this repository does not verify. Do not put admin credentials or service-account keys in a public repository. See [SECURITY.md](SECURITY.md).
- Search in chat covers messages loaded in the current snapshot only, not older history.

## Contributing

Use a branch and open a pull request with the problem, proposed change, and verification performed. For bugs, include the affected app, browser/OS, steps to reproduce, and expected versus actual behavior. Do not include private messages, account credentials, or personal information in public issues.

Run the offline smoke tests with Node.js 20 or newer:

```sh
node --test tests/smoke.test.cjs
```

The tests use local fixtures and do not contact the market-data services or Firebase. Manual testing on mobile and with a dedicated Firebase test project is still recommended.

## License

No open-source license is included yet. Review the repository's ownership and choose a license before inviting reuse or redistribution.
