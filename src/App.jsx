// src/App.jsx
import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { NotificacionesProvider } from './context/NotificacionesContext.jsx';
import { CitasProvider } from './context/CitasContext.jsx';
import { HorariosProvider } from './context/HorariosContext.jsx';
import { ChatFlotanteProvider } from './context/ChatFlotanteContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import ToastContainer from './components/ui/ToastContainer.jsx';
import { useAuth } from './context/useAuth.js';
import Landing from './pages/Landing';
const Login = lazy(() => import('./pages/Login'));
const Registro = lazy(() => import('./pages/Registro'));
const DashboardCliente = lazy(() => import('./pages/cliente/DashboardCliente'));
const Agendar = lazy(() => import('./pages/cliente/Agendar'));
const Barberos = lazy(() => import('./pages/cliente/Barberos'));
const PerfilBarbero = lazy(() => import('./pages/cliente/PerfilBarbero'));
const DashboardBarbero = lazy(() => import('./pages/barbero/DashboardBarbero'));
const Horarios = lazy(() => import('./pages/barbero/Horarios'));
const Historial = lazy(() => import('./pages/cliente/Historial'));
const Perfil = lazy(() => import('./pages/cliente/Perfil'));
const Telegram = lazy(() => import('./pages/cliente/Telegram'));
const HistorialBarbero = lazy(() => import('./pages/barbero/HistorialBarbero'));
const Servicios = lazy(() => import('./pages/barbero/Servicios'));
const Reportes = lazy(() => import('./pages/barbero/Reportes'));
const PerfilBarberoPage = lazy(() => import('./pages/barbero/PerfilBarberoPage'));
const DashboardBarberia = lazy(() => import('./pages/barberia/DashboardBarberia'));
const BarberosBarberia = lazy(() => import('./pages/barberia/Barberos'));
const Ofertas = lazy(() => import('./pages/barberia/Ofertas'));
const HorariosBarberia = lazy(() => import('./pages/barberia/HorariosBarberia'));
const ReportesBarberia = lazy(() => import('./pages/barberia/ReportesBarberia'));
const PerfilBarberia = lazy(() => import('./pages/barberia/PerfilBarberia'));
const ServiciosBarberia = lazy(() => import('./pages/barberia/ServiciosBarberia'));
const OfertasBarbero = lazy(() => import('./pages/barbero/OfertasBarbero'));
const MiHojaDeVida = lazy(() => import('./pages/barbero/MiHojaDeVida'));
const ChatFlotante = lazy(() => import('./components/chat/ChatFlotante.jsx'));
const PerfilBarberoAdmin = lazy(() => import('./pages/barberia/PerfilBarberoAdmin'));
const Notificaciones = lazy(() => import('./pages/Notificaciones'));

function RutaProtegida({ children, rol }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (rol && user.rol !== rol) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
      <NotificacionesProvider>
        <CitasProvider>
          <HorariosProvider>
            <ChatFlotanteProvider>
            <BrowserRouter>
              <Suspense fallback={<div role="status" style={{ padding: 32 }}>Cargando…</div>}>
              <Routes>
                <Route path="/"          element={<Landing />} />
                <Route path="/login"     element={<Login />} />
                <Route path="/registro"  element={<Registro />} />

                <Route path="/cliente" element={
                  <RutaProtegida rol="cliente"><DashboardCliente /></RutaProtegida>
                } />
                <Route path="/cliente/agendar" element={
                  <RutaProtegida rol="cliente"><Agendar /></RutaProtegida>
                } />
                <Route path="/cliente/barberos" element={
                  <RutaProtegida rol="cliente"><Barberos /></RutaProtegida>
                } />
                <Route path="/cliente/barberos/:id" element={
                  <RutaProtegida rol="cliente"><PerfilBarbero /></RutaProtegida>
                } />
                <Route path="/cliente/historial" element={
                  <RutaProtegida rol="cliente"><Historial /></RutaProtegida>
                } />
                <Route path="/cliente/perfil" element={
                  <RutaProtegida rol="cliente"><Perfil /></RutaProtegida>
                } />
                <Route path="/cliente/telegram" element={
                  <RutaProtegida rol="cliente"><Telegram /></RutaProtegida>
                } />
                <Route path="/cliente/notificaciones" element={
                  <RutaProtegida rol="cliente"><Notificaciones /></RutaProtegida>
                } />

                <Route path="/barbero" element={
                  <RutaProtegida rol="barbero"><DashboardBarbero /></RutaProtegida>
                } />
                <Route path="/barbero/horarios" element={
                  <RutaProtegida rol="barbero"><Horarios /></RutaProtegida>
                } />
                <Route path="/barbero/historial" element={
                  <RutaProtegida rol="barbero"><HistorialBarbero /></RutaProtegida>
                } />
                {/* Ruta /barbero/precios se mantiene igual — solo cambia el componente */}
                <Route path="/barbero/precios" element={
                  <RutaProtegida rol="barbero"><Servicios /></RutaProtegida>
                } />
                <Route path="/barbero/reportes" element={
                  <RutaProtegida rol="barbero"><Reportes /></RutaProtegida>
                } />
                <Route path="/barbero/perfil" element={
                  <RutaProtegida rol="barbero"><PerfilBarberoPage /></RutaProtegida>
                } />
                <Route path="/barbero/hoja-de-vida" element={
                  <RutaProtegida rol="barbero"><MiHojaDeVida /></RutaProtegida>
                } />
                <Route path="/barbero/ofertas" element={
                  <RutaProtegida rol="barbero"><OfertasBarbero /></RutaProtegida>
                } />
                <Route path="/barbero/notificaciones" element={
                  <RutaProtegida rol="barbero"><Notificaciones /></RutaProtegida>
                } />

                <Route path="/barberia" element={
                  <RutaProtegida rol="barberia"><DashboardBarberia /></RutaProtegida>
                } />
                <Route path="/barberia/barberos" element={
                  <RutaProtegida rol="barberia"><BarberosBarberia /></RutaProtegida>
                } />
                <Route path="/barberia/ofertas" element={
                  <RutaProtegida rol="barberia"><Ofertas /></RutaProtegida>
                } />
                <Route path="/barberia/horarios" element={
                  <RutaProtegida rol="barberia"><HorariosBarberia /></RutaProtegida>
                } />
                <Route path="/barberia/reportes" element={
                  <RutaProtegida rol="barberia"><ReportesBarberia /></RutaProtegida>
                } />
                <Route path="/barberia/perfil" element={
                  <RutaProtegida rol="barberia"><PerfilBarberia /></RutaProtegida>
                } />
                <Route path="/barberia/servicios" element={
                  <RutaProtegida rol="barberia"><ServiciosBarberia /></RutaProtegida>
                } />
                <Route path="/barberia/barberos/:id" element={
                  <RutaProtegida rol="barberia"><PerfilBarberoAdmin /></RutaProtegida>
                } />
                <Route path="/barberia/notificaciones" element={
                  <RutaProtegida rol="barberia"><Notificaciones /></RutaProtegida>
                } />

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
              </Suspense>
              <Suspense fallback={null}>
              <ChatFlotante />
              </Suspense>
              <ToastContainer />
            </BrowserRouter>
            </ChatFlotanteProvider>
          </HorariosProvider>
        </CitasProvider>
      </NotificacionesProvider>
      </ToastProvider>
    </AuthProvider>
  );
}
