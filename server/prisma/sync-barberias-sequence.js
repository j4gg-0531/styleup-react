// Los IDs explícitos del seed no avanzan automáticamente la secuencia de PostgreSQL.
async function syncBarberiasSequence(prisma) {
  await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`LOCK TABLE public.barberias IN SHARE ROW EXCLUSIVE MODE`
    await tx.$queryRaw`
      SELECT setval(
        pg_get_serial_sequence('public.barberias', 'id'),
        GREATEST(
          COALESCE(MAX(id), 1),
          COALESCE(pg_sequence_last_value(pg_get_serial_sequence('public.barberias', 'id')::regclass), 1)
        ),
        EXISTS (SELECT 1 FROM public.barberias)
          OR pg_sequence_last_value(pg_get_serial_sequence('public.barberias', 'id')::regclass) IS NOT NULL
      )
      FROM public.barberias
    `
  })
}

module.exports = { syncBarberiasSequence }

if (require.main === module) {
  require('dotenv').config()
  const prisma = require('../src/lib/prisma')
  syncBarberiasSequence(prisma)
    .then(() => console.log('Secuencia de barberías sincronizada.'))
    .catch((error) => {
      console.error('No se pudo sincronizar la secuencia:', error.code || error.name)
      process.exitCode = 1
    })
    .finally(() => prisma.$disconnect())
}
