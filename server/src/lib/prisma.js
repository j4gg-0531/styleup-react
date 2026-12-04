const { PrismaClient } = require('@prisma/client')
const { databaseUrlForRuntime } = require('./database-url')

const url = databaseUrlForRuntime(process.env.DATABASE_URL)
const prisma = new PrismaClient(url ? { datasources: { db: { url } } } : undefined)

module.exports = prisma
