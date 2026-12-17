const mongoose = require('mongoose');
require('dotenv').config();

let connectionPromise = null;

async function connectDatabase() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (mongoose.connection.readyState === 2 && connectionPromise) {
    return connectionPromise;
  }

  connectionPromise = null;
  const { MONGODB_URI: mongoUri } = process.env;

  if (!mongoUri) {
    throw new Error('MONGODB_URI belum diatur pada environment.');
  }

  connectionPromise = mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 10000 })
    .then((connection) => {
      const { host, name } = connection.connection;
      console.log('MongoDB terhubung: ' + host + '/' + name);
      return connection;
    })
    .catch((error) => {
      connectionPromise = null;
      console.error('Koneksi MongoDB gagal: ' + error.message);
      throw error;
    });

  return connectionPromise;
}

module.exports = connectDatabase;
