const mongoose = require('mongoose');

let memoryServer = null;

async function connectDatabase() {
  const mongoUri = process.env.MONGO_URI;
  const useInMemory = process.env.USE_IN_MEMORY_DB === 'true';

  if (useInMemory || !mongoUri) {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    const uri = memoryServer.getUri();
    await mongoose.connect(uri);
    return { uri, mode: 'in-memory' };
  }

  try {
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 4000 });
    return { uri: mongoUri, mode: 'mongodb' };
  } catch (err) {
    throw new Error(
      `Failed to connect to MongoDB at ${mongoUri}: ${err.message}. Set USE_IN_MEMORY_DB=true in .env to run with embedded MongoDB.`
    );
  }
}

async function disconnectDatabase() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = { connectDatabase, disconnectDatabase };

