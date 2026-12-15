const mongoose = require('mongoose');
require('dotenv').config();

async function connectDatabase() {
  const { MONGODB_URI: mongoUri } = process.env;

  if (!mongoUri) {
    throw new Error('MONGODB_URI belum diatur di file .env.');
  }

  try {
    const connection = await mongoose.connect(mongoUri);
    const { host, name } = connection.connection;
    console.log('MongoDB terhubung: ' + host + '/' + name);
    return connection;
  } catch (error) {
    console.error('Koneksi MongoDB gagal: ' + error.message);
    throw error;
  }
}

module.exports = connectDatabase;
