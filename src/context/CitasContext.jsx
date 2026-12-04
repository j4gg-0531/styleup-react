// src/context/CitasContext.jsx
// Estado global de citas, disponible en toda la app.

import { createContext, useState, useCallback } from 'react';
import { citasService } from '../services/citasService';

export const CitasContext = createContext(null);

export function CitasProvider({ children }) {
  const [citas, setCitas] = useState([]);

  // Carga las citas del usuario (cliente o barbero) desde el servicio
  // useCallback evita que la función se recree en cada render
  const cargarCitas = useCallback(async (nombre) => {
    let rol = 'cliente';
    try {
      rol = JSON.parse(sessionStorage.getItem('su_user') || '{}').rol || 'cliente';
    } catch {}
    const data = rol === 'barbero'
      ? await citasService.getCitasByBarbero(nombre)
      : await citasService.getCitasByCliente(nombre);
    setCitas(data);
  }, []);

  const cargarCitasBarbero = useCallback(async () => {
    const data = await citasService.getCitasByBarbero();
    setCitas(data);
  }, []);

  const agregarCita = async (datosCita) => {
    const nueva = await citasService.agregarCita(datosCita);
    setCitas((prev) => [...prev, nueva]);
    return nueva;
  };

  const cancelarCita = async (citaId) => {
    await citasService.cancelarCita(citaId);
    setCitas((prev) =>
      prev.map((c) =>
        c.id === citaId ? { ...c, estado: 'cancelada' } : c
      )
    );
  };

  const completarCita = async (citaId) => {
    await citasService.completarCita(citaId);
    setCitas((prev) =>
      prev.map((c) =>
        c.id === citaId ? { ...c, estado: 'completada' } : c
      )
    );
  };

  return (
    <CitasContext.Provider value={{ citas, cargarCitas, cargarCitasBarbero, agregarCita, cancelarCita, completarCita }}>
      {children}
    </CitasContext.Provider>
  );
}