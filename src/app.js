const path = require('node:path');
const express = require('express');
const { loadUsage } = require('./data/loadUsage');
const { createUsageRouter } = require('./routes/usage');

function createApp(dataset) {
  const app = express();
  app.use(express.json());
  app.get('/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/api', createUsageRouter(dataset));
  app.use(express.static(path.join(__dirname, 'public')));

  app.use((error, _req, res, _next) => {
    res.status(error.status || 500).json({
      error: {
        code: error.code || 'INTERNAL_ERROR',
        message: error.status ? error.message : 'Something went wrong on the server.',
      },
    });
  });

  return app;
}

const app = createApp(loadUsage());
module.exports = app;
module.exports.createApp = createApp;
