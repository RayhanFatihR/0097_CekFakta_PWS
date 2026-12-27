const express = require('express');
const cors = require('cors');
require('dotenv').config();

const { sequelize } = require('./models');
const authRoutes = require('./routes/authRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const claimRoutes = require('./routes/claimRoutes');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./swagger');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', service: '0097_CekFakta_API' });
});

app.get('/', (req, res) => {
  res.status(200).json({
    service: '0097_CekFakta_API',
    status: 'ok',
    docs: '/api-docs',
    health: '/health',
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/claims', claimRoutes);

app.use(
  '/api-docs',
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    customCssUrl: 'https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui.css',
    customJs: [
      'https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui-bundle.js',
      'https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui-standalone-preset.js',
    ],
  })
);

app.use((err, req, res, next) => {
  console.error(err);
  const status = err.status || 500;
  res.status(status).json({
    success: false,
    message: err.message || 'Internal Server Error',
  });
});

let dbInitPromise = null;
const initDatabase = async () => {
  if (!dbInitPromise) {
    dbInitPromise = (async () => {
      try {
        await sequelize.authenticate();
        console.log('PostgreSQL connected via Sequelize');
        if (process.env.DB_SYNC === 'true') {
          await sequelize.sync({ alter: true });
          console.log('Database tables synced');
        }
      } catch (error) {
        console.warn('Database belum terhubung:', error.message);
        dbInitPromise = null;
      }
    })();
  }
  return dbInitPromise;
};

app.use(async (req, res, next) => {
  await initDatabase();
  next();
});

if (require.main === module) {
  initDatabase().then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  });
}

module.exports = app;