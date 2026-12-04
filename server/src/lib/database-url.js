function databaseUrlForRuntime(value) {
  if (!value) return value
  const url = new URL(value)
  // Supavisor session pooling supports prepared statements. Transaction mode
  // (6543) still needs PgBouncer compatibility and must retain that option.
  if (url.hostname.endsWith('.pooler.supabase.com') && (url.port === '5432' || !url.port)) {
    url.searchParams.delete('pgbouncer')
  }
  return url.toString()
}

module.exports = { databaseUrlForRuntime }
