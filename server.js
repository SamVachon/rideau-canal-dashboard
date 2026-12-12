require('dotenv').config();
const express = require('express');
const path = require('path');
const { CosmosClient } = require('@azure/cosmos');
const app = express();
const locations = ["Dow's Lake", 'Fifth Avenue', 'NAC'];
const { COSMOS_ENDPOINT, COSMOS_KEY } = process.env;
if (!COSMOS_ENDPOINT || !COSMOS_KEY) throw new Error('Set COSMOS_ENDPOINT and COSMOS_KEY in .env or App Service settings.');
const container = new CosmosClient({ endpoint: COSMOS_ENDPOINT, key: COSMOS_KEY })
  .database(process.env.COSMOS_DATABASE || 'RideauCanalDB')
  .container(process.env.COSMOS_CONTAINER || 'SensorAggregations');

app.use(express.static(path.join(__dirname, 'public')));
app.use('/vendor/chartjs', express.static(path.join(__dirname, 'node_modules/chart.js/dist')));

// Query each partition separately; Cosmos credentials stay on the server.
app.get('/api/monitoring', async (req, res) => {
  try {
    const since = new Date(Date.now() - 3600000).toISOString();
    const result = await Promise.all(locations.map(async location => {
      const query = {
        query: 'SELECT * FROM c WHERE c.location = @location AND c.timestamp >= @since ORDER BY c.timestamp DESC',
        parameters: [{ name: '@location', value: location }, { name: '@since', value: since }]
      };
      const { resources } = await container.items.query(query, { partitionKey: location }).fetchAll();
      // Avoid returning internal Cosmos metadata to the browser.
      const history = resources.map(({id, location, timestamp, avgIceThickness, minIceThickness, maxIceThickness,
        avgSurfaceTemperature, minSurfaceTemperature, maxSurfaceTemperature, maxSnowAccumulation,
        avgExternalTemperature, readingCount, safetyStatus}) => ({id, location, timestamp, avgIceThickness,
        minIceThickness, maxIceThickness, avgSurfaceTemperature, minSurfaceTemperature,
        maxSurfaceTemperature, maxSnowAccumulation, avgExternalTemperature, readingCount, safetyStatus}));
      return { location, latest: history[0] || null, history: history.reverse() };
    }));
    const statuses = result.map(item => item.latest?.safetyStatus);
    const stale = result.some(item => !item.latest || Date.now() - Date.parse(item.latest.timestamp) > 10 * 60000);
    const overall = statuses.includes('Unsafe') ? 'Unsafe' : stale ? 'Waiting for data' : statuses.includes('Caution') ? 'Caution' : statuses.every(s => s === 'Safe') ? 'Safe' : 'Waiting for data';
    res.set('Cache-Control', 'no-store').json({ overall, stale, locations: result, refreshedAt: new Date().toISOString() });
  } catch (error) {
    console.error('Cosmos query failed:', error.code || error.name);
    res.status(503).json({ error: 'Unable to query sensor data. Check database settings and connectivity.' });
  }
});
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.listen(process.env.PORT || 8080, '0.0.0.0', () => console.log('Dashboard listening on port ' + (process.env.PORT || 8080)));
