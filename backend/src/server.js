require('dotenv').config();
const app = require('./app');
const { connectDatabase, disconnectDatabase } = require('./config/db');
const { seedInitialData } = require('./services/seedService');

const PORT = process.env.PORT || 5000;

async function start() {
  const db = await connectDatabase();
  console.log(`Connected to MongoDB (${db.mode}): ${db.uri}`);

  await seedInitialData();

  const server = app.listen(PORT, () => {
    console.log(`IncidentFlow API listening on http://localhost:${PORT}`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

