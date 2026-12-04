const path = require('path')
require('dotenv').config({ path: path.join(__dirname, '../.env'), quiet: true })
const express = require('express')
const cors = require('cors')
const compression = require('compression')
const prisma = require('./lib/prisma')
const app = express()
const PORT = process.env.PORT || 3000

app.use(cors())
app.use(compression())
app.use(express.json({ limit: '10mb' }))
app.disable('x-powered-by')

app.use('/assets', express.static(path.join(__dirname, '../../dist/assets'), { maxAge: '1y', immutable: true }))
app.use(express.static(path.join(__dirname, '../../dist'), { maxAge: 0 }))

app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store')
  next()
})

app.get('/api/health', (req, res) => res.json({ status: 'ok' }))

const authRoutes = require('./routes/auth')
app.use('/api/auth', authRoutes)

const barberosRoutes = require('./routes/barberos')
app.use('/api/barberos', barberosRoutes)

const clientesRoutes = require('./routes/clientes')
app.use('/api/clientes', clientesRoutes)

const citasRoutes = require('./routes/citas')
app.use('/api/citas', citasRoutes)

const especialidadesRoutes = require('./routes/especialidades')
app.use('/api/especialidades', especialidadesRoutes)

const horariosRoutes = require('./routes/horarios')
app.use('/api/horarios', horariosRoutes)

const preciosRoutes = require('./routes/precios')
app.use('/api/precios', preciosRoutes)

const barberiasRoutes = require('./routes/barberias')
app.use('/api/barberias', barberiasRoutes)

const barberiaBarberosRoutes = require('./routes/barberia-barberos')
app.use('/api/barberia-barberos', barberiaBarberosRoutes)

const ofertasRoutes = require('./routes/ofertas')
app.use('/api/ofertas', ofertasRoutes)

const aplicacionesRoutes = require('./routes/aplicaciones')
app.use('/api/aplicaciones', aplicacionesRoutes)

const cvRoutes = require('./routes/cv')
app.use('/api/cv', cvRoutes)

const chatRoutes = require('./routes/chat')
app.use('/api/chat', chatRoutes)

const notificacionesRoutes = require('./routes/notificaciones')
app.use('/api/notificaciones', notificacionesRoutes)

const propuestasRoutes = require('./routes/propuestas')
app.use('/api/propuestas', propuestasRoutes)

const calificacionesRoutes = require('./routes/calificaciones')
app.use('/api/calificaciones', calificacionesRoutes)

app.use('/api', (req, res) => res.status(404).json({ error: 'Ruta no encontrada' }))

app.get('/{*splat}', (req, res) => {
  res.sendFile(path.join(__dirname, '../../dist/index.html'))
})

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`)
})

prisma.$connect().catch((error) => {
  console.error('No se pudo iniciar la conexión a la base de datos:', error.code || error.name)
})
