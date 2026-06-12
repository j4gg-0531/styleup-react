// src/pages/cliente/Historial.jsx
import { useState, useEffect } from 'react';
import { Home, Scissors, BookOpen, Smartphone, User, X, Bell } from 'lucide-react';
import Sidebar from '../../components/layout/Sidebar';
import { useAuth } from '../../context/useAuth.js';
import { useCitas } from '../../context/useCitas.js';

export default function Historial() {
  const { user } = useAuth();
  const { citas, cargarCitas } = useCitas();
  const [filtroFecha, setFiltroFecha] = useState('');

  useEffect(() => {
    if (user?.nombre) cargarCitas(user.nombre);
  }, [user, cargarCitas]);

  const citasHistorial  = citas.filter((c) => c.estado !== 'pendiente');

  const badgePorEstado = {
    pendiente:  <span className="badge badge-gold">Pendiente</span>,
    completada: <span className="badge badge-green">Completada</span>,
    cancelada:  <span className="badge badge-muted">Cancelada</span>,
  };

  const historialFiltrado = filtroFecha
    ? citasHistorial.filter((c) => {
        const [anio, mes, dia] = filtroFecha.split('-');
        return c.fechaDia === String(Number(dia)) && c.fechaMesNum === mes && c.fechaAnio === anio;
      })
    : citasHistorial;

  const navItems = [
    { icon: <Home size={18} />, label: 'Dashboard',        href: '/cliente' },
    { icon: <Scissors size={18} />, label: 'Barberos',          href: '/cliente/barberos' },
    { icon: <BookOpen size={18} />, label: 'Mi historial',      href: '/cliente/historial' },
    { icon: <Smartphone size={18} />, label: 'Vincular Telegram', href: '/cliente/telegram' },
    { icon: <Bell size={18} />, label: 'Notificaciones', href: '/cliente/notificaciones', notificacionesBadge: true },
  ];

  return (
    <div className="app-layout">
      <Sidebar avatar={<User size={20} />} badge="Cliente" badgeClass="badge-gold" navItems={navItems} />

      <main className="main-content">

        {/* Historial */}
        <div className="page-header">
          <h2 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}><BookOpen size={22} /> Mi historial</h2>
          <p className="page-subtitle">Todas tus citas registradas</p>
        </div>

        {/* Filtro por fecha */}
        <div className="card" style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--muted)', fontWeight: 600 }}>
              Filtrar por fecha:
            </span>
            <input
              type="date"
              className="form-control"
              style={{ maxWidth: 200 }}
              value={filtroFecha}
              onChange={(e) => setFiltroFecha(e.target.value)}
            />
            {filtroFecha && (
              <button className="btn btn-ghost btn-sm" onClick={() => setFiltroFecha('')}>
                <X size={14} /> Limpiar
              </button>
            )}
          </div>
        </div>

        <div className="card">
          {historialFiltrado.length === 0 ? (
            <div className="alert alert-info">
              {filtroFecha
                ? 'No hay citas para la fecha seleccionada.'
                : 'Aún no tienes citas en el historial.'}
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Fecha</th><th>Hora</th><th>Servicio</th>
                    <th>Barbero</th><th>Duración</th><th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {[...historialFiltrado].reverse().map((c) => (
                    <tr key={c.id}>
                      <td>{c.fechaDia} {c.fechaMes} {c.fechaAnio}</td>
                      <td>{c.hora12h || c.hora}</td>
                      <td>{c.servicio?.name}</td>
                      <td>{c.barbero?.name}</td>
                      <td>{c.servicio?.dur}</td>
                      <td>{badgePorEstado[c.estado]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}