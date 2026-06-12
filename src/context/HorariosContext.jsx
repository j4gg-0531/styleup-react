import { createContext, useState, useCallback } from 'react';
import { horariosService } from '../services/horariosService';

export const HorariosContext = createContext(null);

export function HorariosProvider({ children }) {
  const [horarios, setHorarios] = useState([]);

  const cargarHorarios = useCallback(async (cedula) => {
    try {
      const data = await horariosService.getHorariosByCedula(cedula);
      setHorarios(data);
    } catch {
      setHorarios([]);
    }
  }, []);

  const agregarHorario = async (datos, cedula) => {
    await horariosService.agregarHorario(datos, cedula);
    await cargarHorarios(cedula);
  };

  const eliminarHorario = async (cedula, fecha) => {
    await horariosService.eliminarHorario(cedula, fecha);
    const dia = String(parseInt(fecha.split('T')[0].split('-')[2] || '0', 10));
    setHorarios((prev) => prev.filter((h) => h.dia !== dia));
  };

  return (
    <HorariosContext.Provider value={{ horarios, cargarHorarios, agregarHorario, eliminarHorario }}>
      {children}
    </HorariosContext.Provider>
  );
}
