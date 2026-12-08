import { useAuth } from '../auth/contexto';

export default function Chamados() {
  const { usuario } = useAuth();

  return (
    <main>
      <h1>Meus chamados</h1>
      <p>
        Olá, {usuario.nome} ({usuario.perfil}).
      </p>
      <p>Aqui vai a lista de chamados.</p>
    </main>
  );
}