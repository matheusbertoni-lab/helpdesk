import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, apagarToken, guardarToken, lerToken } from '../api';
import { AuthContext } from './contexto';

export default function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [carregando, setCarregando] = useState(() => Boolean(lerToken()));

  useEffect(() => {
    if (!lerToken()) return;
    api('/auth/eu')
      .then(setUsuario)
      .catch((erro) => {
        if (erro.status === 401) apagarToken();
      })
      .finally(() => setCarregando(false));
  }, []);

  const entrar = useCallback(async (email, senha) => {
    const dados = await api('/auth/login', { metodo: 'POST', corpo: { email, senha } });
    guardarToken(dados.token);
    setUsuario(dados.usuario);
  }, []);

  const sair = useCallback(() => {
    apagarToken();
    setUsuario(null);
  }, []);

  const valor = useMemo(
    () => ({ usuario, carregando, entrar, sair }),
    [usuario, carregando, entrar, sair]
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}