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
app.get('/api-docs', (_req, res) => {
  res.type('html').send(`<!doctype html>
<html lang="id">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Sistem Inventaris Sekolah API</title>
    <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5.36.0/swagger-ui.css" />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="https://unpkg.com/swagger-ui-dist@5.36.0/swagger-ui-bundle.js"></script>
    <script src="https://unpkg.com/swagger-ui-dist@5.36.0/swagger-ui-standalone-preset.js"></script>
    <script>
      window.onload = () => {
        window.ui = SwaggerUIBundle({
          url: '/api-docs.json',
          dom_id: '#swagger-ui',
          deepLinking: true,
          filter: true,
          docExpansion: 'list',
          presets: [SwaggerUIBundle.presets.apis, SwaggerUIStandalonePreset],
          layout: 'StandaloneLayout',
        });
      };
    </script>
  </body>
</html>`);
});
app.use(notFound);
app.use(errorHandler);

module.exports = app;
