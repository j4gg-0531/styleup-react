import { api } from './api.js';
import { serviciosService } from './serviciosService.js';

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

function extraerHora(val) {
  if (!val) return undefined;
  return val.includes('T') ? val.slice(11, 16) : val.split(':').slice(0, 2).join(':');
}

function formato12h(hora24) {
  if (!hora24) return undefined;
  const [h, m] = hora24.split(':');
  const num = parseInt(h, 10);
  if (isNaN(num)) return hora24;
  const ampm = num >= 12 ? 'PM' : 'AM';
  const h12 = num % 12 || 12;
  return `${h12}:${m} ${ampm}`;
}

function mapearCitaApi(c) {
  const fechaIso = c.fecha ? c.fecha.split('T')[0] : undefined;
  let fechaDia;
  let fechaMes;
  let fechaMesNum;
  let fechaAnio;
  if (fechaIso) {
    const [anio, mes, dia] = fechaIso.split('-').map(Number);
    const fechaLocal = new Date(anio, mes - 1, dia);
    fechaDia = String(dia);
    fechaMes = fechaLocal.toLocaleDateString('es-CO', { month: 'short' }).replace('.', '').replace(/^./, ch => ch.toUpperCase());
    fechaMesNum = fechaIso.split('-')[1];
    fechaAnio = String(anio);
  }

  return {
    id: c.id_cita,
    cedulaCliente: c.cedula_cliente,
    cedulaBarbero: c.cedula_barbero,
    clienteNombre: `${c.clientes?.nombre || ''} ${c.clientes?.apellido || ''}`.trim(),
    barbero: c.barberos ? { name: `${c.barberos.nombre} ${c.barberos.apellido}`.trim() } : undefined,
    servicio: c.especialidades ? {
      id: serviciosService.getCodeById(c.id_especialidad) || c.id_especialidad,
      name: c.especialidades.especialidad,
      dur: c.especialidades.tiempo_estimado,
    } : undefined,
    fecha: fechaIso,
    hora: extraerHora(c.hora),
    hora12h: formato12h(extraerHora(c.hora)),
    horaInicio: extraerHora(c.hora),
    horaFin: extraerHora(c.hora_fin),
    fechaDia,
    fechaMes,
    fechaMesNum,
    fechaAnio,
    estado: c.estado?.toLowerCase(),
    fechaCreacion: c.fecha_creacion,
  };
}

export const citasService = {
  async getCitasByCliente(_clienteNombre) {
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
    return leer();
  },

  async agregarCita(datosCita) {
    const user = getUser();
    const body = {
      cedula_cliente: user.cedula,
      cedula_barbero: datosCita.barberoCedula || datosCita.cedulaBarbero || datosCita.barbero?.id,
      fecha: datosCita.fecha || new Date().toISOString().split('T')[0],
      hora: datosCita.horaInicio || datosCita.hora,
      hora_fin: datosCita.horaFin,
      id_especialidad: serviciosService.getIdByCode(datosCita.servicio?.id),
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

  async getCitasByBarbero(_barberoNombre, cedula) {
    const user = getUser();
    const cedulaBarbero = cedula || user.cedula;
    if (cedulaBarbero && user.token) {
      try {
        const data = await api.get(`/citas/barbero/${cedulaBarbero}`);
        if (data) {
          const mapped = data.map(mapearCitaApi);
          guardar(mapped);
          return mapped;
        }
      } catch {}
    }
    return leer();
  },

  async getCitasBarberoEnDia(barberoNombre, diaNum, cedulaBarbero) {
    const citas = await citasService.getCitasByBarbero(barberoNombre, cedulaBarbero);
    return citas.filter(
      (c) =>
        c.fechaDia === diaNum &&
        c.estado !== 'cancelada'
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

export { formato12h };
