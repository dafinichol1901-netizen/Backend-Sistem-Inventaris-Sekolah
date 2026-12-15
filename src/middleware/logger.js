const morgan = require('morgan');

morgan.token('safe-path', (req) => req.originalUrl.split('?')[0]);

module.exports = morgan(':method :safe-path :status :response-time ms');
