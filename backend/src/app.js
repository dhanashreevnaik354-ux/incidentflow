const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const incidentRoutes = require('./routes/incidentRoutes');
const runbookRoutes = require('./routes/runbookRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  })
);
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (req, res) => {
  res.json({ success: true, status: 'ok', service: 'incidentflow-api' });
});

app.use('/api/incidents', incidentRoutes);
app.use('/api/runbooks', runbookRoutes);
app.use('/api/analytics', analyticsRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;

