const prisma = require('../lib/prisma')
const notificacionesService = require('./notificaciones.service')
const horarioService = require('./horarios.service')

const obtenerPorBarbero = async (cedulaBarbero) => {
  return await prisma.propuestas_horario.findMany({
    where: { cedula_barbero: cedulaBarbero },
    include: {
      barberia: { select: { id: true, nombre: true } },
    },
    orderBy: { fecha_creacion: 'desc' },
  })
}

const obtenerPorBarberia = async (barberiaId) => {
  return await prisma.propuestas_horario.findMany({
    where: { barberia_id: parseInt(barberiaId) },
    include: {
      barbero: {
        select: {
          cedula_barbero: true,
          nombre: true,
          apellido: true,
        },
      },
    },
    orderBy: { fecha_creacion: 'desc' },
  })
}

const crear = async (data) => {
  const propuesta = await prisma.propuestas_horario.create({
    data: {
      origen: data.origen,
      cedula_barbero: data.cedulaBarbero,
      barberia_id: data.barberiaId ? parseInt(data.barberiaId) : null,
      dias: data.dias || [],
      hora_inicio: data.horaInicio,
      hora_fin: data.horaFin,
    },
  })

  const barbero = await prisma.barberos.findUnique({
    where: { cedula_barbero: data.cedulaBarbero },
    select: { nombre: true, apellido: true },
  })
  const barberia = data.barberiaId
    ? await prisma.barberias.findUnique({
        where: { id: parseInt(data.barberiaId) },
        select: { nombre: true },
      })
    : null

  const nombreBarbero = barbero ? `${barbero.nombre} ${barbero.apellido}`.trim() : ''

  console.log('[propuestas] crear debug:', {
    barberiaId: data.barberiaId,
    barberiaFound: !!barberia,
    nombre: barberia?.nombre,
    origen: data.origen,
  })

  try {
    if (data.origen === 'barbero' && barberia?.nombre) {
      await notificacionesService.crear({
        tipo: 'propuesta_horario',
        paraRol: 'barberia',
        paraNombre: barberia.nombre,
        deRol: 'barbero',
        deNombre: nombreBarbero,
        mensaje: `${nombreBarbero} ha enviado una propuesta de horario`,
        metadata: { propuestaId: propuesta.id },
      })
      console.log('[propuestas] notificación propuesta_horario creada para', barberia.nombre)
    } else if (data.origen === 'barberia' && barberia?.nombre) {
      await notificacionesService.crear({
        tipo: 'propuesta_admin',
        paraRol: 'barbero',
        paraNombre: nombreBarbero,
        deRol: 'barberia',
        deNombre: barberia.nombre,
        mensaje: `${barberia.nombre} te ha enviado una propuesta de horario`,
        metadata: { propuestaId: propuesta.id },
      })
      console.log('[propuestas] notificación propuesta_admin creada para', nombreBarbero)
    } else {
      console.log('[propuestas] notificación NO creada — condiciones no cumplidas:', {
        origenEsBarbero: data.origen === 'barbero',
        origenEsBarberia: data.origen === 'barberia',
        tieneBarberia: !!barberia,
        tieneNombreDueno: !!barberia?.nombre,
      })
    }
  } catch (e) {
    console.error('[propuestas] Error al crear notificación:', e)
  }

  return propuesta
}

const aceptar = async (id) => {
  const propuesta = await prisma.propuestas_horario.findUnique({
    where: { id: parseInt(id) },
    include: {
      barbero: { select: { nombre: true, apellido: true } },
      barberia: { select: { nombre: true } },
    },
  })

  const result = await prisma.propuestas_horario.update({
    where: { id: parseInt(id) },
    data: {
      estado_propuesta: 'aceptada',
      fecha_respuesta: new Date(),
    },
  })

  // Crear horario_barbero para cada día de la propuesta
  try {
    if (propuesta) {
      const ahora = new Date()
      const año = ahora.getFullYear()
      const mes = ahora.getMonth()
      for (const dia of (propuesta.dias || [])) {
        try {
          await horarioService.crear({
            cedula_barbero: propuesta.cedula_barbero,
            id_estado: 1,
            hora_inicio: propuesta.hora_inicio,
            hora_fin: propuesta.hora_fin,
            fecha: `${año}-${String(mes + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`,
          })
        } catch (e) {
          console.error(`[propuestas] Error al crear horario para día ${dia}:`, e.message)
        }
      }
    }
  } catch (e) {
    console.error('[propuestas] Error al generar horarios al aceptar:', e)
  }

  try {
    if (propuesta) {
      const nombreBarbero = `${propuesta.barbero.nombre} ${propuesta.barbero.apellido}`.trim()
      if (propuesta.origen === 'barbero' && propuesta.barberia?.nombre) {
        await notificacionesService.crear({
          tipo: 'propuesta_aceptada',
          paraRol: 'barbero',
          paraNombre: nombreBarbero,
          deRol: 'barberia',
          deNombre: propuesta.barberia.nombre,
          mensaje: `${propuesta.barberia.nombre} acept\u00f3 tu propuesta de horario`,
          metadata: { propuestaId: propuesta.id },
        })
      } else if (propuesta.origen === 'barberia' && propuesta.barberia?.nombre) {
        await notificacionesService.crear({
          tipo: 'propuesta_admin_aceptada',
          paraRol: 'barberia',
          paraNombre: propuesta.barberia.nombre,
          deRol: 'barbero',
          deNombre: nombreBarbero,
          mensaje: `${nombreBarbero} acept\u00f3 tu propuesta de horario`,
          metadata: { propuestaId: propuesta.id },
        })
      }
    }
  } catch (e) {
    console.error('Error al crear notificación al aceptar propuesta:', e)
  }

  return result
}

const rechazar = async (id) => {
  const propuesta = await prisma.propuestas_horario.findUnique({
    where: { id: parseInt(id) },
    include: {
      barbero: { select: { nombre: true, apellido: true } },
      barberia: { select: { nombre: true } },
    },
  })

  const result = await prisma.propuestas_horario.update({
    where: { id: parseInt(id) },
    data: {
      estado_propuesta: 'rechazada',
      fecha_respuesta: new Date(),
    },
  })

  try {
    if (propuesta) {
      const nombreBarbero = `${propuesta.barbero.nombre} ${propuesta.barbero.apellido}`.trim()
      if (propuesta.origen === 'barbero' && propuesta.barberia?.nombre) {
        await notificacionesService.crear({
          tipo: 'propuesta_rechazada',
          paraRol: 'barbero',
          paraNombre: nombreBarbero,
          deRol: 'barberia',
          deNombre: propuesta.barberia.nombre,
          mensaje: `${propuesta.barberia.nombre} rechaz\u00f3 tu propuesta de horario`,
          metadata: { propuestaId: propuesta.id },
        })
      } else if (propuesta.origen === 'barberia' && propuesta.barberia?.nombre) {
        await notificacionesService.crear({
          tipo: 'propuesta_admin_rechazada',
          paraRol: 'barberia',
          paraNombre: propuesta.barberia.nombre,
          deRol: 'barbero',
          deNombre: nombreBarbero,
          mensaje: `${nombreBarbero} rechaz\u00f3 tu propuesta de horario`,
          metadata: { propuestaId: propuesta.id },
        })
      }
    }
  } catch (e) {
    console.error('Error al crear notificación al rechazar propuesta:', e)
  }

  return result
}

module.exports = { obtenerPorBarbero, obtenerPorBarberia, crear, aceptar, rechazar }
