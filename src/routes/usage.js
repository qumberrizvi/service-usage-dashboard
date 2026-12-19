const express = require('express');
const { isValidIsoDate, toPublicRecord } = require('../data/normalizeUsage');
const { aggregateUsage } = require('../domain/aggregateUsage');
const { createAttentionCallout } = require('../domain/attentionCallout');

function parseFilters(query) {
  function readValue(name) {
    const value = query[name];
    if (value === undefined) return null;
    if (typeof value !== 'string') {
      const error = new Error(`${name} must be a single value`);
      error.status = 400;
      error.code = 'INVALID_FILTER';
      throw error;
    }
    return value.trim() || null;
  }

  const filters = {
    service: readValue('service'),
    from: readValue('from'),
    to: readValue('to'),
    search: readValue('search'),
  };

  for (const [name, value] of Object.entries(filters)) {
    if (value && ['from', 'to'].includes(name) && !isValidIsoDate(value)) {
      const error = new Error(`${name} must be a valid date in YYYY-MM-DD format`);
      error.status = 400;
      error.code = 'INVALID_FILTER';
      throw error;
    }
  }
  if (filters.from && filters.to && filters.from > filters.to) {
    const error = new Error('from must be earlier than or equal to to');
    error.status = 400;
    error.code = 'INVALID_FILTER';
    throw error;
  }
  return filters;
}

function getAggregatedResult(dataset, query) {
  const filters = parseFilters(query);
  return { filters, result: aggregateUsage(dataset.data, filters, dataset.quality) };
}

function createUsageRouter(dataset) {
  const router = express.Router();

  router.get('/usage', (req, res, next) => {
    try {
      const { result } = getAggregatedResult(dataset, req.query);
      res.json({
        data: result.records.map(toPublicRecord),
        meta: {
          count: result.records.length,
          dateRange: result.dateRange,
          services: result.services.map((service) => service.service),
          quality: result.quality,
        },
      });
    } catch (error) {
      next(error);
    }
  });

  router.get('/summary', (req, res, next) => {
    try {
      const { filters, result } = getAggregatedResult(dataset, req.query);
      res.json({
        filters: result.filters,
        metrics: result.metrics,
        attention: createAttentionCallout(dataset.data, filters),
        services: result.services,
        dateRange: result.dateRange,
        quality: result.quality,
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}

module.exports = { createUsageRouter, parseFilters };
