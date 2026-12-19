const fs = require('node:fs');
const path = require('node:path');
const { normalizeUsage } = require('./normalizeUsage');

function loadUsage(filePath = path.join(__dirname, '../../data/service-usage.json')) {
  const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  if (!Array.isArray(raw)) throw new Error('Usage data must be a JSON array');
  return normalizeUsage(raw);
}

module.exports = { loadUsage };
