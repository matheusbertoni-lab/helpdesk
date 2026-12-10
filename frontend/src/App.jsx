import { Link, Route, Routes, useNavigate } from 'react-router-dom';
import RotaProtegida from './auth/RotaProtegida';
import { useAuth } from './auth/contexto';
import Chamados from './paginas/Chamados';
import Login from './paginas/Login';
import NovoChamado from './paginas/NovoChamado';
import DetalheChamado from './paginas/DetalheChamado';
export default function App() {
  const { usuario, sair } = useAuth();
  const navegar = useNavigate();

  function aoSair() {
    sair();
    navegar('/entrar');
  }

  return (
    <>
      <nav>
        {usuario ? (
          <>
            <Link to="/">Chamados</Link> | <Link to="/novo">Abrir chamado</Link> |{' '}
            <span>{usuario.nome}</span> | <button onClick={aoSair}>Sair</button>
          </>
        ) : (
          <Link to="/entrar">Entrar</Link>
        )}
      </nav>
      <Routes>
        <Route element={<RotaProtegida />}>
          <Route path="/" element={<Chamados />} />
          <Route path="/novo" element={<NovoChamado />} />
          <Route path="/chamados/:id" element={<DetalheChamado />} />
        </Route>
        <Route path="/entrar" element={<Login />} />
        <Route path="*" element={<p>Página não encontrada.</p>} />
      </Routes>
    </>
  );
}