const express = require('express');
const logger = require('./middleware/logger');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');
const connectDatabase = require('./config/database');
const authRoutes = require('./routes/authRoutes');
const itemRoutes = require('./routes/itemRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const returnRoutes = require('./routes/returnRoutes');
const loanRoutes = require('./routes/loanRoutes');
const externalRoutes = require('./routes/externalRoutes');
const activityLogRoutes = require('./routes/activityLogRoutes');
const swaggerUi = require('swagger-ui-express');
const openApiSpec = require('./config/openapiSpec');

const app = express();

app.use(logger);
app.use(express.json());
app.use((req, res, next) => {
  if (req.path === '/api-docs.json' || req.path === '/api-docs' || req.path.startsWith('/api-docs/')) {
    return next();
  }

  connectDatabase().then(() => next()).catch(next);
});
app.use('/api/auth', authRoutes);
app.use('/api/items', itemRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/loans', loanRoutes);
app.use('/api/returns', returnRoutes);
app.use('/api/external', externalRoutes);
app.use('/api/activity-logs', activityLogRoutes);
app.get('/api-docs.json', (_req, res) => res.json(openApiSpec));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiSpec, {
  customSiteTitle: 'Sistem Inventaris Sekolah API',
  swaggerOptions: { docExpansion: 'list', filter: true },
}));
app.use(notFound);
app.use(errorHandler);

module.exports = app;
