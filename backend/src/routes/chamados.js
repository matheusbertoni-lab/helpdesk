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

router.get('/', autenticar, async (req, res) => {
  const { status } = req.query;
  const STATUS_VALIDOS = ['aberto', 'em_atendimento', 'resolvido'];

  if (status !== undefined && !STATUS_VALIDOS.includes(status)) {
    return res.status(400).json({ mensagem: 'Status inválido.' });
  }

  const condicoes = [];
  const valores = [];

  if (req.usuario.perfil === 'solicitante') {
    condicoes.push('c.solicitante_id = ?');
    valores.push(req.usuario.id);
  }
  if (status) {
    condicoes.push('c.status = ?');
    valores.push(status);
  }

  const where = condicoes.length ? `WHERE ${condicoes.join(' AND ')}` : '';

  try {
    const [linhas] = await pool.query(
      `SELECT c.id, c.titulo, c.status, c.prioridade, c.criado_em, c.prazo_limite,
              (c.status <> 'resolvido' AND c.prazo_limite < NOW()) AS atrasado,
              cat.nome AS categoria,
              sol.nome AS solicitante,
              tec.nome AS tecnico
         FROM chamados c
         JOIN categorias cat ON cat.id = c.categoria_id
         JOIN usuarios sol ON sol.id = c.solicitante_id
         LEFT JOIN usuarios tec ON tec.id = c.tecnico_id
         ${where}
         ORDER BY c.criado_em DESC`,
      valores
    );
    res.json(linhas.map((l) => ({ ...l, atrasado: Boolean(l.atrasado) })));
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ mensagem: 'Erro ao listar chamados.' });
  }
});
module.exports = router;