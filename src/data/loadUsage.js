const fs = require('node:fs');
const path = require('node:path');
const { normalizeUsage } = require('./normalizeUsage');

const DEFAULT_DATA_PATH = path.join(__dirname, '../../data/service-usage.json');

function loadUsage(filePath = DEFAULT_DATA_PATH) {
  // Keep the default fixture as an explicit dependency so Vercel's file
  // tracer includes it in the serverless function bundle.
  const raw = filePath === DEFAULT_DATA_PATH
    ? require('../../data/service-usage.json')
    : JSON.parse(fs.readFileSync(filePath, 'utf8'));
  if (!Array.isArray(raw)) throw new Error('Usage data must be a JSON array');
  return normalizeUsage(raw);
}

module.exports = { loadUsage };
