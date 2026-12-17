import { Link, Route, Routes, useNavigate } from 'react-router-dom';
import RotaProtegida from './auth/RotaProtegida';
import { useAuth } from './auth/contexto';
import Cadastro from './paginas/Cadastro';
import Cadastros from './paginas/Cadastros';
import Chamados from './paginas/Chamados';
import DetalheChamado from './paginas/DetalheChamado';
import Login from './paginas/Login';
import NovoChamado from './paginas/NovoChamado';
import Painel from './paginas/Painel';
import Usuarios from './paginas/Usuarios';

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
        <Link to="/" className="marca">
          Helpdesk
        </Link>
        {usuario ? (
          <>
            <Link to="/">Chamados</Link>
            <Link to="/novo">Abrir chamado</Link>
            {usuario.perfil === 'administrador' && (
              <>
                <Link to="/painel">Painel</Link>
                <Link to="/usuarios">Usuários</Link>
                <Link to="/cadastros">Setores e categorias</Link>
              </>
            )}
            <span className="usuario">{usuario.nome}</span>
            <button onClick={aoSair}>Sair</button>
          </>
        ) : (
          <>
            <Link to="/entrar">Entrar</Link>
            <Link to="/cadastrar">Cadastrar</Link>
          </>
        )}
      </nav>
      <Routes>
        <Route element={<RotaProtegida />}>
          <Route path="/" element={<Chamados />} />
          <Route path="/novo" element={<NovoChamado />} />
          <Route path="/chamados/:id" element={<DetalheChamado />} />
        </Route>
        <Route element={<RotaProtegida perfis={['administrador']} />}>
          <Route path="/painel" element={<Painel />} />
          <Route path="/usuarios" element={<Usuarios />} />
          <Route path="/cadastros" element={<Cadastros />} />
        </Route>
        <Route path="/entrar" element={<Login />} />
        <Route path="/cadastrar" element={<Cadastro />} />
        <Route path="*" element={<p>Página não encontrada.</p>} />
      </Routes>
    </>
  );
}