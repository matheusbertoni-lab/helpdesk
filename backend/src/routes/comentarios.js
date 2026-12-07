const express = require('express');
const pool = require('../db');
const { autenticar } = require('../middleware/autenticar');
const { podeVerChamado } = require('../permissoes');

const router = express.Router();

router.get('/:id/comentarios', autenticar, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ mensagem: 'Chamado inválido.' });
  }

  try {
    if (!(await podeVerChamado(id, req.usuario))) {
      return res.status(404).json({ mensagem: 'Chamado não encontrado.' });
    }
    const [linhas] = await pool.query(
      `SELECT c.id, c.texto, c.criado_em, u.nome AS autor, u.perfil AS perfil_autor
         FROM comentarios c
         JOIN usuarios u ON u.id = c.usuario_id
        WHERE c.chamado_id = ?
        ORDER BY c.criado_em, c.id`,
      [id]
    );
    res.json(linhas);
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ mensagem: 'Erro ao listar os comentários.' });
  }
});

router.post('/:id/comentarios', autenticar, async (req, res) => {
  const id = Number(req.params.id);
  const { texto } = req.body;

  if (!Number.isInteger(id)) {
    return res.status(400).json({ mensagem: 'Chamado inválido.' });
  }
  if (typeof texto !== 'string' || !texto.trim() || texto.trim().length > 2000) {
    return res.status(400).json({ mensagem: 'Escreva o comentário (até 2000 caracteres).' });
  }

  try {
    if (!(await podeVerChamado(id, req.usuario))) {
      return res.status(404).json({ mensagem: 'Chamado não encontrado.' });
    }

    const [resultado] = await pool.query(
      `INSERT INTO comentarios (chamado_id, usuario_id, texto)
       SELECT id, ?, ? FROM chamados WHERE id = ? AND status <> 'resolvido'`,
      [req.usuario.id, texto.trim(), id]
    );

    if (resultado.affectedRows === 0) {
      return res
        .status(409)
        .json({ mensagem: 'Este chamado está resolvido. Reabra o chamado para comentar.' });
    }

    res.status(201).json({
      id: resultado.insertId,
      texto: texto.trim(),
      autor: req.usuario.nome,
      perfil_autor: req.usuario.perfil,
    });
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ mensagem: 'Erro ao salvar o comentário.' });
  }
});

module.exports = router;