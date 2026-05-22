const { PrismaClient } = require('../generated/prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const { Pool } = require('pg');
const config = require('../config');

const pool = new Pool({
  connectionString: config.databaseUrl,
});

const adapter = new PrismaPg(pool);

const prisma = new PrismaClient({
  adapter,
  log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
});

async function connectDb() {
  await prisma.$connect();
  return prisma;
}

async function disconnectDb() {
  await prisma.$disconnect();
  await pool.end();
}

module.exports = { prisma, connectDb, disconnectDb, pool };
