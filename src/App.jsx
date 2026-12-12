import { Routes, Route } from 'react-router-dom';
import { useEffect } from 'react';
import Login from "./pages/Login"
import AdminPanel from './pages/AdminPanel';
import ProtectedRoute from "./components/ProtectedRoute"
import { ROLES, SUPER_ROLES } from './constants/roles';
import AuthRedirect from "./components/AuthRedirect"
import { useAuth } from './hooks/useAuth';
import PersonalPanel from './pages/personal/PersonalPanel';
import ReportesPanel from './pages/reportes/ReportesPanel';
import ComandasPanel from './pages/comandas/ComandasPanel';
import DevPanel from './pages/dev/DevPanel';
import RestLayout from './components/RestLayout';
import MeseroPanel from './pages/Mesas/MeseroPanel';
import EntregasPanel from './pages/entregas/EntregasPanel';
import HistorialPanel from './pages/entregas/HistorialPanel';
import PlatillosDiaPanel from './pages/entregas/PlatillosDiaPanel';
import InsumosPanel from './pages/inventario/InsumosPanel';
import ExistenciasPanel from './pages/inventario/ExistenciasPanel';
import CapturaPanel from './pages/inventario/CapturaPanel';
import ExistenciasCocina from './pages/inventario/ExistenciasCocina';
import RecetasPanel from './pages/inventario/RecetasPanel';
import VarianzaPanel from './pages/inventario/VarianzaPanel';
import CostosPanel from './pages/inventario/CostosPanel';
import MenuPreciosPanel from './pages/menu/MenuPreciosPanel';
import AsistentePanel from './pages/asistente/AsistentePanel';

export default function App() {
  const { verifyLogin } = useAuth();

  useEffect(() => {
    verifyLogin();
    const handleFocus = () => verifyLogin();
    window.addEventListener('focus', handleFocus);
    // Chequeo periódico cada 5 min: si el token expiró o fue revocado el interceptor redirige a /login
    const interval = setInterval(verifyLogin, 5 * 60 * 1000);
    return () => {
      window.removeEventListener('focus', handleFocus);
      clearInterval(interval);
    };
  }, [verifyLogin]);

  return (
    <>
      <Routes>

        <Route path="/login" element={<Login />} />

        <Route path="/admin" element={
          <ProtectedRoute roleRequired={SUPER_ROLES}>
            <RestLayout />
          </ProtectedRoute>
        }>
          <Route index element={<AdminPanel />} />
          <Route path="personal" element={<PersonalPanel />} />
          <Route path="reportes" element={<ReportesPanel />} />
          <Route path="comandas" element={<ComandasPanel />} />
          {/* Era exclusiva de DEV. Desde el 2026-08-11 el ADMIN también administra
              la carta: es el dueño y es quien cambia precios en la vida real. */}
          <Route path="platillos" element={<DevPanel />} />
          <Route path="menu-precios" element={<MenuPreciosPanel />} />
          <Route path="existencias" element={<ExistenciasPanel />} />
          <Route path="insumos" element={<InsumosPanel />} />
          <Route path="captura" element={<CapturaPanel />} />
          <Route path="recetas" element={<RecetasPanel />} />
          <Route path="varianza" element={<VarianzaPanel />} />
          <Route path="costos" element={<CostosPanel />} />
        </Route>

        {/* Asistente de voz: solo ADMIN y DEV (el backend también lo exige).
            Va en /asistente y no en /admin/asistente para que la dirección que
            se guarda en el celular sea corta. Caddy manda /asistente/* (con
            barra) al backend; /asistente a secas cae aquí. */}
        <Route path="/asistente" element={
          <ProtectedRoute roleRequired={SUPER_ROLES}>
            {/* Sin RestLayout: el asistente es una pantalla de chat completa. */}
            <AsistentePanel />
          </ProtectedRoute>
        } />

        <Route path="/mesero" element={
          <ProtectedRoute roleRequired={[ROLES.MESERO, ...SUPER_ROLES]}>
            <RestLayout />
          </ProtectedRoute>
        }>
          <Route index element={<MeseroPanel />} />
        </Route>

        <Route path="/cocina-panel" element={
          <ProtectedRoute roleRequired={[ROLES.COCINA, ...SUPER_ROLES]}>
            <RestLayout />
          </ProtectedRoute>
        }>
          {/* La cocina entra directo al inventario. La pantalla de pedidos
              (PedidosPanel) quedó desconectada el 2026-07-25: trabajan con la
              comanda impresa y la bitácora no registraba un solo acceso. El
              componente sigue en el repo — devolverlo es reponer esta ruta. */}
          <Route index element={<ExistenciasCocina />} />
        </Route>

        <Route path="/entregas" element={
          <ProtectedRoute roleRequired={[ROLES.REPARTIDOR, ...SUPER_ROLES]}>
            <RestLayout />
          </ProtectedRoute>
        }>
          <Route index element={<EntregasPanel />} />
          <Route path="historial" element={<HistorialPanel />} />
          <Route path="dia" element={<PlatillosDiaPanel />} />
        </Route>
        
        <Route path="/" element={<AuthRedirect />} />
        <Route path="*" element={<AuthRedirect />} />
      </Routes>
    </>

  );
}