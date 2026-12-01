import { api } from './api.js';

const STORAGE_KEY = 'styleup_citas';

function leer() {
  const d = sessionStorage.getItem(STORAGE_KEY);
  return d ? JSON.parse(d) : [];
}

function guardar(citas) {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(citas));
}

function getUser() {
  try { return JSON.parse(sessionStorage.getItem('su_user') || '{}'); } catch { return {}; }
}

function mapearCitaApi(c) {
  const fechaIso = c.fecha ? c.fecha.split('T')[0] : undefined;
  let fechaDia;
  let fechaMes;
  let fechaAnio;
  if (fechaIso) {
    const [anio, mes, dia] = fechaIso.split('-').map(Number);
    const fechaLocal = new Date(anio, mes - 1, dia);
    fechaDia = String(dia);
    fechaMes = fechaLocal.toLocaleDateString('es-CO', { month: 'short' });
    fechaAnio = String(anio);
  }

  return {
    id: c.id_cita,
    cedulaCliente: c.cedula_cliente,
    cedulaBarbero: c.cedula_barbero,
    clienteNombre: `${c.clientes?.nombre || ''} ${c.clientes?.apellido || ''}`.trim(),
    barbero: c.barberos ? { name: `${c.barberos.nombre} ${c.barberos.apellido}`.trim() } : undefined,
    servicio: c.especialidades ? {
      id: c.id_especialidad,
      name: c.especialidades.especialidad,
      dur: c.especialidades.tiempo_estimado,
    } : undefined,
    fecha: fechaIso,
    hora: c.hora?.split(':').slice(0, 2).join(':'),
    horaInicio: c.hora?.split(':').slice(0, 2).join(':'),
    horaFin: c.hora_fin?.split(':').slice(0, 2).join(':'),
    fechaDia,
    fechaMes,
    fechaAnio,
    estado: c.estado?.toLowerCase(),
    fechaCreacion: c.fecha_creacion,
  };
}

export const citasService = {
  async getCitasByCliente(clienteNombre) {
    const user = getUser();
    if (user.cedula && user.token) {
      try {
        const data = await api.get(`/citas/cliente/${user.cedula}`);
        if (data) {
          const mapped = data.map(mapearCitaApi);
          guardar(mapped);
          return mapped;
        }
      } catch {}
    }
    return leer().filter((c) => c.clienteNombre === clienteNombre);
  },

  async agregarCita(datosCita) {
    const user = getUser();
    const body = {
      cedula_cliente: user.cedula,
      cedula_barbero: datosCita.barberoCedula || datosCita.cedulaBarbero,
      fecha: datosCita.fecha || new Date().toISOString().split('T')[0],
      hora: datosCita.horaInicio || datosCita.hora,
      hora_fin: datosCita.horaFin || datosCita.horaFin,
      id_especialidad: datosCita.servicio?.id,
    };
    const response = await api.post('/citas', body);
    const citaApi = response?.cita || response;
    if (!citaApi) throw new Error('No se pudo crear la cita');
    const nuevaCita = mapearCitaApi(citaApi);
    guardar([...leer(), nuevaCita]);
    return nuevaCita;
  },

  async cancelarCita(citaId) {
    await api.patch(`/citas/${citaId}/cancelar`);
    const citas = leer();
    const actualizadas = citas.map((c) =>
      c.id === citaId ? { ...c, estado: 'cancelada' } : c
    );
    guardar(actualizadas);
    return actualizadas;
  },

  async completarCita(citaId) {
    await api.patch(`/citas/${citaId}/estado`, { estado: 'Completada' });
    const citas = leer();
    const actualizadas = citas.map((c) =>
      c.id === citaId ? { ...c, estado: 'completada' } : c
    );
    guardar(actualizadas);
    return actualizadas;
  },

  async getCitasByBarbero(barberoNombre) {
    const user = getUser();
    if (user.cedula && user.token) {
      try {
        const data = await api.get(`/citas/barbero/${user.cedula}`);
        if (data) {
          const mapped = data.map(mapearCitaApi);
          guardar(mapped);
          return mapped;
        }
      } catch {}
    }
    return leer().filter((c) => c.barbero?.name === barberoNombre);
  },

  async getCitasBarberoEnDia(barberoNombre, diaNum) {
    const citas = await citasService.getCitasByBarbero(barberoNombre);
    return citas.filter(
      (c) =>
        c.fechaDia === diaNum &&
        c.estado !== 'cancelada' &&
        c.estado !== 'completada'
    );
  },

  async getCitasByBarberia(barberiaId, mes, anio) {
    const params = new URLSearchParams();
    if (mes) params.set('mes', mes);
    if (anio) params.set('anio', anio);
    const qs = params.toString();
    const data = await api.get(`/citas/barberia/${barberiaId}${qs ? '?' + qs : ''}`);
    return data ? data.map(mapearCitaApi) : [];
  },
};
