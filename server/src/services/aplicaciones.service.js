const prisma = require('../lib/prisma')
const notificacionesService = require('./notificaciones.service')
const horarioService = require('./horarios.service')

const DIA_MAP = { Dom: 0, Lun: 1, Mar: 2, Mié: 3, Jue: 4, Vie: 5, Sáb: 6 }

function parsearHorario(texto) {
  if (!texto) return []
  return texto.split(',').map(entry => {
    const m = entry.trim().match(/^(\S+)\s+(\d{2}:\d{2})[–-](\d{2}:\d{2})$/)
    if (!m) return null
    const diaSemana = DIA_MAP[m[1]]
    if (diaSemana === undefined) return null
    return { diaSemana, horaInicio: m[2], horaFin: m[3] }
  }).filter(Boolean)
}

function generarHorariosMes(patron, cedulaBarbero) {
  const ahora = new Date()
  const año = ahora.getFullYear()
  const mes = ahora.getMonth()
  const ultimoDia = new Date(año, mes + 1, 0).getDate()
  const resultados = []
  for (let dia = 1; dia <= ultimoDia; dia++) {
    const fecha = new Date(año, mes, dia)
    const diaSemana = fecha.getDay()
    const match = patron.find(p => p.diaSemana === diaSemana)
    if (!match) continue
    resultados.push({
      cedula_barbero: cedulaBarbero,
      id_estado: 1,
      hora_inicio: match.horaInicio,
      hora_fin: match.horaFin,
      fecha: fecha.toISOString().split('T')[0],
    })
  }
  return resultados
}

const obtenerPorOferta = async (ofertaId) => {
  return await prisma.aplicaciones.findMany({
    where: { oferta_id: parseInt(ofertaId) },
    include: {
      barbero: {
        select: {
          cedula_barbero: true,
          nombre: true,
          apellido: true,
          telefono: true,
          correo: true,
          ciudad: true,
        },
      },
    },
    orderBy: { fecha_creacion: 'desc' },
  })
}

const obtenerPorBarbero = async (cedulaBarbero) => {
  return await prisma.aplicaciones.findMany({
    where: { cedula_barbero: cedulaBarbero },
    include: {
      oferta: {
        include: {
          barberia: {
            select: { id: true, nombre: true, ciudad: true },
          },
        },
      },
    },
    orderBy: { fecha_creacion: 'desc' },
  })
}

const crear = async (data) => {
  const yaAplico = await prisma.aplicaciones.findFirst({
    where: {
      oferta_id: parseInt(data.ofertaId),
      cedula_barbero: data.cedulaBarbero,
    },
  })
  if (yaAplico) return null

  const aplicacion = await prisma.aplicaciones.create({
    data: {
      oferta_id: parseInt(data.ofertaId),
      cedula_barbero: data.cedulaBarbero,
      hoja_de_vida: data.hojaDeVida || {},
    },
  })

  const oferta = await prisma.ofertas_trabajo.findUnique({
    where: { id: parseInt(data.ofertaId) },
    include: { barberia: { select: { nombre: true } } },
  })
  const barbero = await prisma.barberos.findUnique({
    where: { cedula_barbero: data.cedulaBarbero },
    select: { nombre: true, apellido: true },
  })

  try {
    if (oferta?.barberia?.nombre && barbero) {
      const nombreBarbero = `${barbero.nombre} ${barbero.apellido}`.trim()
      await notificacionesService.crear({
        tipo: 'aplicacion_nueva',
        paraRol: 'barberia',
        paraNombre: oferta.barberia.nombre,
        deRol: 'barbero',
        deNombre: nombreBarbero,
        mensaje: `Nueva aplicaci\u00f3n de ${nombreBarbero} para "${oferta.titulo}"`,
        metadata: { ofertaId: oferta.id },
      })
    }
  } catch (e) {
    console.error('[aplicaciones] Error al crear notificación aplicacion_nueva:', e)
  }

  return aplicacion
}

const cambiarEstado = async (id, nuevoEstado) => {
  const aplicacion = await prisma.aplicaciones.findUnique({
    where: { id: parseInt(id) },
    include: {
      oferta: {
        include: { barberia: { select: { nombre: true } } },
      },
      barbero: { select: { nombre: true, apellido: true } },
    },
  })
  if (!aplicacion) throw new Error('Aplicaci\u00f3n no encontrada')

  const result = await prisma.aplicaciones.update({
    where: { id: parseInt(id) },
    data: { estado: nuevoEstado },
  })

  if (nuevoEstado === 'aceptada') {
    try {
      await prisma.barberia_barberos.upsert({
        where: {
          barberia_id_cedula_barbero: {
            barberia_id: aplicacion.oferta.barberia_id,
            cedula_barbero: aplicacion.cedula_barbero,
          },
        },
        update: { activo: true },
        create: {
          barberia_id: aplicacion.oferta.barberia_id,
          cedula_barbero: aplicacion.cedula_barbero,
        },
      })

      const patron = parsearHorario(aplicacion.oferta.horario)
      if (patron.length > 0) {
        const horarios = generarHorariosMes(patron, aplicacion.cedula_barbero)
        for (const h of horarios) {
          await horarioService.crear(h)
        }
        console.log(`[aplicaciones] ${horarios.length} horarios generados para ${aplicacion.cedula_barbero}`)
      }
    } catch (e) {
      console.error('[aplicaciones] Error al vincular barbero o generar horarios:', e)
    }
  }

  try {
    if (nuevoEstado === 'aceptada' || nuevoEstado === 'rechazada') {
      const nombreBarbero = `${aplicacion.barbero.nombre} ${aplicacion.barbero.apellido}`.trim()
      const esAceptada = nuevoEstado === 'aceptada'
      if (aplicacion.oferta?.barberia?.nombre) {
        await notificacionesService.crear({
          tipo: esAceptada ? 'aplicacion_aceptada' : 'aplicacion_rechazada',
          paraRol: 'barbero',
          paraNombre: nombreBarbero,
          deRol: 'barberia',
          deNombre: aplicacion.oferta.barberia.nombre,
          mensaje: esAceptada
            ? `Fuiste aceptado en "${aplicacion.oferta.titulo}" de ${aplicacion.oferta.barberia.nombre}`
            : `Tu aplicaci\u00f3n a "${aplicacion.oferta.titulo}" fue rechazada`,
          metadata: { ofertaId: aplicacion.oferta_id, aplicacionId: aplicacion.id },
        })
      }
    }
  } catch (e) {
    console.error('[aplicaciones] Error al crear notificación de cambio de estado:', e)
  }

  return result
}

module.exports = { obtenerPorOferta, obtenerPorBarbero, crear, cambiarEstado }
