# Rideau Canal Monitoring Dashboard

Node.js/Express dashboard reading real five-minute aggregates from Azure Cosmos DB. It shows three location cards, safety classifications, overall status, timestamps, reading counts, missing/stale data indicators, and Chart.js trends for the last hour. It automatically refreshes every 30 seconds and has a manual refresh button.

## Local setup

Prerequisites: Node.js 22+ and npm, an accessible Cosmos DB for NoSQL account, `RideauCanalDB` and `SensorAggregations`, and a read-only key. Copy `.env.example` to `.env` and fill in the endpoint and read-only key. Alternatively the main project's configuration script generates `.env` automatically.

```bash
npm install
npm start
```

On Windows PowerShell, use these commands if the regular npm command fails:

```powershell
npm.cmd install
npm.cmd start
```

Open http://localhost:8080. Do not commit `.env` or `node_modules`. The generated `package-lock.json` should be committed. The simulator and Stream Analytics job must be running to populate data. The dashboard does not fabricate values before data arrives.

## API endpoints

| Method | Path | Description |
|---|---|---|
| GET | `/api/monitoring` | Latest window and last-hour history per location; overall status and refresh time |
| GET | `/api/health` | Basic HTTP server health (not a database connectivity check) |

See [API documentation](docs/api-documentation.md) for examples.

## Azure App Service deployment

1. Create an available free Linux F1 App Service plan and Node.js web app. Use Node 22 LTS if available.
2. In App Service environment variables, configure `COSMOS_ENDPOINT`, `COSMOS_KEY` (read-only), `COSMOS_DATABASE`, `COSMOS_CONTAINER`, and `SCM_DO_BUILD_DURING_DEPLOYMENT=true`. Do not hardcode keys or set a fixed Azure port.
3. Set the startup command to `npm start`.
4. Zip the application source (including the lockfile if available) without `.env` or `node_modules` and deploy using `az webapp deploy --resource-group RideauCanalRG --name <app-name> --src-path dashboard.zip --type zip`. The main project includes a script for these steps.
5. Open the default host URL and verify the real data and charts. If F1 is blocked, document the quota error and demonstrate the local application instead.

### Verified deployment

The application was successfully deployed to a free Linux F1 plan in West US 3 using the main repository's `scripts/try-app-service.sh` script (after the initial Canada Central quota failure). The deployed URL was [https://rideau-canal-dashboard-sv.azurewebsites.net](https://rideau-canal-dashboard-sv.azurewebsites.net). Both local and Azure-hosted versions displayed actual simulated data and populated charts during testing on December 11, 2026. The URL may no longer be available after Azure resource cleanup. See the [main repository](https://github.com/SamVachon/CST8916-Final-Project) for results and screenshots.

## Features and troubleshooting

The server queries each location partition for records in the last hour; the most recent item is shown on the card. Chart.js renders ice thickness and surface temperature over time. Overall status uses Unsafe as the highest severity and warns when data is stale or missing. A five-minute aggregation interval means a 30-second refresh need not return a new value each time.

- Missing data: check Cosmos DB Data Explorer, wait for a window to close, and check Stream Analytics metrics/errors.
- HTTP 503: check the Cosmos endpoint, key, firewall and database/container names.
- Charts missing: run `npm install` and confirm the Chart.js script loads.
- App Service quota error: use an allowed free region or run locally and document the limitation.

## AI assistance

ChatGPT drafted the initial dashboard code and setup documentation. I installed dependencies, configured the runtime credentials, tested the dashboard locally and deployed and verified the Azure-hosted application. See the main project README for the full disclosure.
