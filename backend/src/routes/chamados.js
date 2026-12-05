const express = require('express');
const pool = require('../db');
const { autenticar } = require('../middleware/autenticar');

const router = express.Router();

const PRAZO_EM_DIAS = { alta: 1, media: 3, baixa: 7 };

router.post('/', autenticar, async (req, res) => {
  const { titulo, descricao, categoria_id, prioridade } = req.body;

  if (
    typeof titulo !== 'string' ||
    !titulo.trim() ||
    titulo.trim().length > 150 ||
    typeof descricao !== 'string' ||
    !descricao.trim() ||
    !Number.isInteger(categoria_id)
  ) {
    return res
      .status(400)
      .json({ mensagem: 'Informe título (até 150 caracteres), descrição e categoria.' });
  }

  if (typeof prioridade !== 'string' || !Object.hasOwn(PRAZO_EM_DIAS, prioridade)) {
    return res.status(400).json({ mensagem: 'Prioridade deve ser baixa, media ou alta.' });
  }

  const conexao = await pool.getConnection();
  try {
    await conexao.beginTransaction();

    const [resultado] = await conexao.query(
      `INSERT INTO chamados (titulo, descricao, prioridade, prazo_limite, solicitante_id, categoria_id)
       VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL ? DAY), ?, ?)`,
      [
        titulo.trim(),
        descricao.trim(),
        prioridade,
        PRAZO_EM_DIAS[prioridade],
        req.usuario.id,
        categoria_id,
      ]
    );

    await conexao.query(
      'INSERT INTO historico (chamado_id, usuario_id, acao) VALUES (?, ?, ?)',
      [resultado.insertId, req.usuario.id, 'Chamado aberto']
    );

    await conexao.commit();

    const [linhas] = await pool.query(
      'SELECT id, titulo, status, prioridade, criado_em, prazo_limite FROM chamados WHERE id = ?',
      [resultado.insertId]
    );
    res.status(201).json(linhas[0]);
  } catch (erro) {
    await conexao.rollback();
    if (erro.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(400).json({ mensagem: 'Categoria inválida.' });
    }
    console.error(erro);
    res.status(500).json({ mensagem: 'Erro ao abrir o chamado.' });
  } finally {
    conexao.release();
  }
});

module.exports = router;