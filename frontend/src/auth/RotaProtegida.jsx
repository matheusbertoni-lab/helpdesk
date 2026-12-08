import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './contexto';

export default function RotaProtegida() {
  const { usuario, carregando } = useAuth();
  const local = useLocation();

  if (carregando) return <p>Carregando...</p>;
  if (!usuario) return <Navigate to="/entrar" replace state={{ de: local.pathname }} />;
  return <Outlet />;
}