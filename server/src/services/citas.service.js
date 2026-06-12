const prisma = require('../lib/prisma')

function timeToString(d) {
  if (!d) return null
  const h = String(d.getHours()).padStart(2, '0')
  const m = String(d.getMinutes()).padStart(2, '0')
  const s = String(d.getSeconds()).padStart(2, '0')
  return `${h}:${m}:${s}`
}

function mapearCita(c) {
  if (!c) return c
  return { ...c, hora: timeToString(c.hora), hora_fin: timeToString(c.hora_fin) }
}

const obtenerTodas = async () => {
  const citas = await prisma.citas.findMany({
    include: {
      clientes: {
        select: { nombre: true, apellido: true, telefono: true }
      },
      barberos: {
        select: { nombre: true, apellido: true }
      },
      especialidades: {
        select: { especialidad: true, tiempo_estimado: true }
      }
    }
  })
  return citas.map(mapearCita)
}

const obtenerPorCliente = async (cedula_cliente) => {
  const citas = await prisma.citas.findMany({
    where: { cedula_cliente },
    include: {
      barberos: {
        select: { nombre: true, apellido: true }
      },
      especialidades: {
        select: { especialidad: true, tiempo_estimado: true }
      }
    }
  })
  return citas.map(mapearCita)
}

const obtenerPorBarbero = async (cedula_barbero) => {
  const citas = await prisma.citas.findMany({
    where: { cedula_barbero },
    include: {
      clientes: {
        select: { nombre: true, apellido: true, telefono: true }
      },
      barberos: {
        select: { nombre: true, apellido: true }
      },
      especialidades: {
        select: { especialidad: true, tiempo_estimado: true }
      }
    }
  })
  return citas.map(mapearCita)
}

const crear = async (data) => {
  const id_cita = 'CIT-' + Date.now().toString(36).toUpperCase().slice(-6) + '-' + Math.random().toString(36).slice(2, 4).toUpperCase()
  const idEsp = parseInt(data.id_especialidad, 10)
  const horaParts = (data.hora || '').split(':')
  const horaDate = new Date(Date.UTC(1970, 0, 1, +horaParts[0] || 0, +horaParts[1] || 0))
  const fechaDate = new Date(data.fecha)

  const existente = await prisma.citas.findFirst({
    where: {
      cedula_barbero: data.cedula_barbero,
      fecha: fechaDate,
      hora: horaDate,
      estado: { notIn: ['Cancelada'] }
    }
  })
  if (existente) throw new Error('Ya existe una cita agendada en ese horario')

  const cita = await prisma.citas.create({
    data: {
      id_cita,
      cedula_cliente: data.cedula_cliente,
      cedula_barbero: data.cedula_barbero,
      fecha: fechaDate,
      hora: horaDate,
      hora_fin: data.hora_fin ? new Date(Date.UTC(1970, 0, 1, ...(data.hora_fin.split(':').map(Number)))) : null,
      id_especialidad: isNaN(idEsp) ? 1 : idEsp,
    }
  })
  return mapearCita(cita)
}

const actualizarEstado = async (id_cita, estado) => {
  const cita = await prisma.citas.update({
    where: { id_cita },
    data: { estado }
  })
  return mapearCita(cita)
}

const cancelar = async (id_cita) => {
  const cita = await prisma.citas.update({
    where: { id_cita },
    data: { estado: 'Cancelada' }
  })
  return mapearCita(cita)
}

const obtenerPorBarberia = async (barberiaId, mes, anio) => {
  const where = {
    barberos: {
      barberia_barberos: { some: { barberia_id: parseInt(barberiaId) } }
    }
  }
  if (mes && anio) {
    const inicio = new Date(anio, mes - 1, 1)
    const fin = new Date(anio, mes, 0, 23, 59, 59)
    where.fecha = { gte: inicio, lte: fin }
  }
  const citas = await prisma.citas.findMany({
    where,
    include: {
      clientes: { select: { nombre: true, apellido: true, telefono: true } },
      barberos: { select: { cedula_barbero: true, nombre: true, apellido: true } },
      especialidades: { select: { especialidad: true, tiempo_estimado: true } },
    },
    orderBy: { fecha: 'desc' },
  })
  return citas.map(mapearCita)
}

module.exports = { obtenerTodas, obtenerPorCliente, obtenerPorBarbero, crear, actualizarEstado, cancelar, obtenerPorBarberia }