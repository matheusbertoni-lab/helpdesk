const API = import.meta.env.VITE_API_URL;
const CHAVE_TOKEN = 'helpdesk_token';

export function lerToken() {
  return localStorage.getItem(CHAVE_TOKEN);
}

export function guardarToken(token) {
  localStorage.setItem(CHAVE_TOKEN, token);
}

export function apagarToken() {
  localStorage.removeItem(CHAVE_TOKEN);
}

export async function api(caminho, { metodo = 'GET', corpo } = {}) {
  const cabecalhos = {};
  const token = lerToken();
  if (token) cabecalhos.Authorization = `Bearer ${token}`;
  if (corpo !== undefined) cabecalhos['Content-Type'] = 'application/json';

  let resposta;
  try {
    resposta = await fetch(`${API}${caminho}`, {
      method: metodo,
      headers: cabecalhos,
      body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
    });
  } catch {
    throw new Error('Não foi possível falar com o servidor.');
  }

  const dados = await resposta.json().catch(() => null);
  if (!resposta.ok) {
    const erro = new Error(dados?.mensagem || 'Erro inesperado.');
    erro.status = resposta.status;
    throw erro;
  }
  return dados;
}

export async function enviarArquivo(caminho, arquivo) {
  const dados = new FormData();
  dados.append('arquivo', arquivo);

  let resposta;
  try {
    resposta = await fetch(`${API}${caminho}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${lerToken()}` },
      body: dados,
    });
  } catch {
    throw new Error('Não foi possível falar com o servidor.');
  }

  const corpo = await resposta.json().catch(() => null);
  if (!resposta.ok) {
    const erro = new Error(corpo?.mensagem || 'Erro inesperado.');
    erro.status = resposta.status;
    throw erro;
  }
  return corpo;
}

export async function baixarArquivo(caminho, nome) {
  let resposta;
  try {
    resposta = await fetch(`${API}${caminho}`, {
      headers: { Authorization: `Bearer ${lerToken()}` },
    });
  } catch {
    throw new Error('Não foi possível falar com o servidor.');
  }
  if (!resposta.ok) throw new Error('Não foi possível baixar o anexo.');

  const arquivo = await resposta.blob();
  const endereco = URL.createObjectURL(arquivo);
  const link = document.createElement('a');
  link.href = endereco;
  link.download = nome;
  link.click();
  URL.revokeObjectURL(endereco);
}