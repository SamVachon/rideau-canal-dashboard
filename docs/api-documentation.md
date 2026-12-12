# Monitoring API

## GET /api/health

Example: `curl http://localhost:8080/api/health`

```json
{"status":"ok"}
```

## GET /api/monitoring

Example: `curl http://localhost:8080/api/monitoring`

Illustrative response with no data (real readings are returned after the pipeline writes to Cosmos DB):

```json
{
  "overall": "Waiting for data",
  "stale": true,
  "locations": [
    {"location":"Dow's Lake","latest":null,"history":[]},
    {"location":"Fifth Avenue","latest":null,"history":[]},
    {"location":"NAC","latest":null,"history":[]}
  ],
  "refreshedAt":"2026-12-11T20:00:00.000Z"
}
```

An aggregate includes `id`, `location`, `timestamp` (window end, UTC), `avgIceThickness`, `minIceThickness`, `maxIceThickness`, `avgSurfaceTemperature`, `minSurfaceTemperature`, `maxSurfaceTemperature`, `maxSnowAccumulation`, `avgExternalTemperature`, `readingCount`, `safetyStatus`. `history` is oldest-first, for plotting. `latest` is the newest aggregate. HTTP 503 indicates a Cosmos DB query failure; secrets and internal error details are not sent to the browser.
