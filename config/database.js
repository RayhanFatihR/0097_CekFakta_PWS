const { Sequelize } = require('sequelize');
const pg = require('pg');
require('dotenv').config();

const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;
const useSsl =
  process.env.DB_SSL === 'true' ||
  Boolean(connectionString) ||
  process.env.NODE_ENV === 'production';

const dialectOptions = useSsl
  ? {
      ssl: {
        require: true,
        rejectUnauthorized: false,
      },
    }
  : {};

const sequelize = connectionString
  ? new Sequelize(connectionString, {
      dialect: 'postgres',
      dialectModule: pg,
      logging: process.env.NODE_ENV === 'development' ? console.log : false,
      dialectOptions,
    })
  : new Sequelize(
      process.env.DB_NAME || 'cekfakta_pws',
      process.env.DB_USER || 'postgres',
      process.env.DB_PASSWORD || '',
      {
        host: process.env.DB_HOST || 'localhost',
        port: Number(process.env.DB_PORT) || 5432,
        dialect: 'postgres',
        dialectModule: pg,
        logging: process.env.NODE_ENV === 'development' ? console.log : false,
        dialectOptions,
      }
    );

module.exports = { sequelize };