import { Link, Route, Routes } from 'react-router-dom';
import Chamados from './paginas/Chamados';
import Login from './paginas/Login';

export default function App() {
  return (
    <>
      <nav>
        <Link to="/">Chamados</Link> | <Link to="/entrar">Entrar</Link>
      </nav>
      <Routes>
        <Route path="/" element={<Chamados />} />
        <Route path="/entrar" element={<Login />} />
        <Route path="*" element={<p>Página não encontrada.</p>} />
      </Routes>
    </>
  );
}