const prisma = require('../lib/prisma')

function toTimeDate(str) {
  if (!str) return null
  const parts = str.split(':')
  return new Date(Date.UTC(1970, 0, 1, +parts[0], +parts[1]))
}

function timeToString(d) {
  if (!d) return null
  const h = String(d.getUTCHours()).padStart(2, '0')
  const m = String(d.getUTCMinutes()).padStart(2, '0')
  const s = String(d.getUTCSeconds()).padStart(2, '0')
  return `${h}:${m}:${s}`
}

function mapearHorario(h) {
  if (!h) return h
  return { ...h, hora_inicio: timeToString(h.hora_inicio), hora_fin: timeToString(h.hora_fin) }
}

const obtenerPorBarbero = async (cedula_barbero) => {
  const horarios = await prisma.horario_barbero.findMany({
    where: { cedula_barbero },
    include: {
      estados: { select: { estado: true } },
      barberos: { select: { nombre: true, apellido: true } }
    }
  })
  return horarios.map(mapearHorario)
}

const crear = async (data) => {
  const fecha = new Date(data.fecha)
  const horario = await prisma.horario_barbero.upsert({
    where: {
      cedula_barbero_fecha: {
        cedula_barbero: data.cedula_barbero,
        fecha
      }
    },
    update: {
      id_estado: data.id_estado,
      hora_inicio: toTimeDate(data.hora_inicio),
      hora_fin: toTimeDate(data.hora_fin),
    },
    create: {
      cedula_barbero: data.cedula_barbero,
      id_estado: data.id_estado,
      hora_inicio: toTimeDate(data.hora_inicio),
      hora_fin: toTimeDate(data.hora_fin),
      fecha
    }
  })
  return mapearHorario(horario)
}

const actualizar = async (cedula_barbero, fecha, data) => {
  const horario = await prisma.horario_barbero.update({
    where: {
      cedula_barbero_fecha: {
        cedula_barbero,
        fecha: new Date(fecha)
      }
    },
    data
  })
  return mapearHorario(horario)
}

const eliminar = async (cedula_barbero, fecha) => {
  return await prisma.horario_barbero.delete({
    where: {
      cedula_barbero_fecha: {
        cedula_barbero,
        fecha: new Date(fecha)
      }
    }
  })
}

module.exports = { obtenerPorBarbero, crear, actualizar, eliminar }