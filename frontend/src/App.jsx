import { useEffect, useState } from 'react';

const API = import.meta.env.VITE_API_URL;

export default function App() {
  const [estado, setEstado] = useState('verificando...');

  useEffect(() => {
    fetch(`${API}/saude`)
      .then((resposta) => resposta.json())
      .then((dados) => setEstado(`servidor conectado (${dados.setores} setores)`))
      .catch(() => setEstado('servidor fora do ar'));
  }, []);

  return (
    <main>
      <h1>Helpdesk</h1>
      <p>Estado da API: {estado}</p>
    </main>
  );
}