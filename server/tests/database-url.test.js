const assert = require('node:assert/strict')
const { test } = require('node:test')
const { databaseUrlForRuntime } = require('../src/lib/database-url')

test('Supavisor en modo sesión no usa transacciones de compatibilidad por lectura', () => {
  const original = 'postgresql://user:password@aws-1-us-west-2.pooler.supabase.com:5432/postgres?pgbouncer=true&connection_limit=5'
  const url = new URL(databaseUrlForRuntime(original))
  assert.equal(url.searchParams.has('pgbouncer'), false)
  assert.equal(url.searchParams.get('connection_limit'), '5')
  assert.equal(url.username, 'user')
  assert.equal(url.password, 'password')
  assert.equal(url.pathname, '/postgres')
})

test('mantiene PgBouncer para conexiones en modo transacción', () => {
  const original = 'postgresql://user:password@aws-1-us-west-2.pooler.supabase.com:6543/postgres?pgbouncer=true'
  assert.equal(new URL(databaseUrlForRuntime(original)).searchParams.get('pgbouncer'), 'true')
})

test('no cambia la configuración de otros servidores PostgreSQL', () => {
  const original = 'postgresql://user:password@localhost:5432/postgres?pgbouncer=true'
  assert.equal(databaseUrlForRuntime(original), original)
  assert.equal(databaseUrlForRuntime(undefined), undefined)
})
