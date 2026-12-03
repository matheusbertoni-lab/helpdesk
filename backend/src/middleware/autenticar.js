const jwt = require('jsonwebtoken');
const pool = require('../db');

async function autenticar(req, res, next) {
  const cabecalho = req.headers.authorization || '';
  const [tipo, token] = cabecalho.split(' ');

  if (tipo !== 'Bearer' || !token) {
    return res.status(401).json({ mensagem: 'Faça login para continuar.' });
  }

  let dados;
  try {
    dados = jwt.verify(token, process.env.JWT_SECRET);
  } catch (erro) {
    return res.status(401).json({ mensagem: 'Sessão inválida ou expirada. Faça login novamente.' });
  }

  try {
    const [linhas] = await pool.query(
      'SELECT id, nome, perfil, ativo FROM usuarios WHERE id = ?',
      [dados.id]
    );
    const usuario = linhas[0];

    if (!usuario || !usuario.ativo) {
      return res.status(401).json({ mensagem: 'Usuário inativo ou inexistente.' });
    }

    req.usuario = { id: usuario.id, nome: usuario.nome, perfil: usuario.perfil };
    next();
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ mensagem: 'Erro ao verificar o usuário.' });
  }
}

function exigirPerfil(...perfisPermitidos) {
  return (req, res, next) => {
    if (!perfisPermitidos.includes(req.usuario.perfil)) {
      return res.status(403).json({ mensagem: 'Você não tem permissão para isso.' });
    }
    next();
  };
}

module.exports = { autenticar, exigirPerfil };