require('dotenv').config();

const app = require('./app');
const connectDatabase = require('./config/database');

const port = Number.parseInt(process.env.PORT || '3000', 10);

async function startServer() {
  await connectDatabase();

  const server = app.listen(port, () => {
    console.log('Server Sistem Inventaris Sekolah berjalan di port ' + port + '.');
  });

  return server;
}

if (require.main === module) {
  startServer().catch((error) => {
    console.error('Server gagal dijalankan: ' + error.message);
    process.exitCode = 1;
  });
}

module.exports = app;
module.exports.startServer = startServer;
