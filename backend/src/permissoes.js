const pool = require('./db');

async function podeVerChamado(id, usuario) {
  const [linhas] = await pool.query('SELECT solicitante_id FROM chamados WHERE id = ?', [id]);
  if (linhas.length === 0) return false;
  return usuario.perfil !== 'solicitante' || linhas[0].solicitante_id === usuario.id;
}

module.exports = { podeVerChamado };