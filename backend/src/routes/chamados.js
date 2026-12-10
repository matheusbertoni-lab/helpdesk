const express = require('express');
const pool = require('../db');
const { autenticar, exigirPerfil } = require('../middleware/autenticar');
const { podeVerChamado } = require('../permissoes');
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
router.patch('/:id/assumir', autenticar, exigirPerfil('tecnico', 'administrador'), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ mensagem: 'Chamado inválido.' });
  }

  const conexao = await pool.getConnection();
  try {
    await conexao.beginTransaction();

    const [resultado] = await conexao.query(
      "UPDATE chamados SET status = 'em_atendimento', tecnico_id = ? WHERE id = ? AND status = 'aberto'",
      [req.usuario.id, id]
    );

    if (resultado.affectedRows === 0) {
      await conexao.rollback();
      const [existe] = await pool.query('SELECT id FROM chamados WHERE id = ?', [id]);
      if (existe.length === 0) {
        return res.status(404).json({ mensagem: 'Chamado não encontrado.' });
      }
      return res.status(409).json({ mensagem: 'Este chamado não está mais aberto.' });
    }

    await conexao.query(
      'INSERT INTO historico (chamado_id, usuario_id, acao) VALUES (?, ?, ?)',
      [id, req.usuario.id, 'Chamado assumido']
    );

    await conexao.commit();
    res.json({ id, status: 'em_atendimento', tecnico: req.usuario.nome });
  } catch (erro) {
    await conexao.rollback();
    console.error(erro);
    res.status(500).json({ mensagem: 'Erro ao assumir o chamado.' });
  } finally {
    conexao.release();
  }
});
router.patch('/:id/resolver', autenticar, exigirPerfil('tecnico', 'administrador'), async (req, res) => {
  const id = Number(req.params.id);
  const { solucao } = req.body;

  if (!Number.isInteger(id)) {
    return res.status(400).json({ mensagem: 'Chamado inválido.' });
  }
  if (typeof solucao !== 'string' || !solucao.trim() || solucao.trim().length > 2000) {
    return res.status(400).json({ mensagem: 'Descreva a solução (até 2000 caracteres).' });
  }

  const conexao = await pool.getConnection();
  try {
    await conexao.beginTransaction();

    const [resultado] = await conexao.query(
      `UPDATE chamados SET status = 'resolvido', resolvido_em = NOW()
        WHERE id = ? AND status = 'em_atendimento'
          AND (tecnico_id = ? OR ? = 'administrador')`,
      [id, req.usuario.id, req.usuario.perfil]
    );

    if (resultado.affectedRows === 0) {
      await conexao.rollback();
      const [linhas] = await pool.query('SELECT status FROM chamados WHERE id = ?', [id]);
      if (linhas.length === 0) {
        return res.status(404).json({ mensagem: 'Chamado não encontrado.' });
      }
      if (linhas[0].status !== 'em_atendimento') {
        return res.status(409).json({ mensagem: 'Este chamado não está em atendimento.' });
      }
      return res.status(403).json({ mensagem: 'Só o técnico responsável pode resolver este chamado.' });
    }

    await conexao.query(
      'INSERT INTO comentarios (chamado_id, usuario_id, texto) VALUES (?, ?, ?)',
      [id, req.usuario.id, solucao.trim()]
    );
    await conexao.query(
      'INSERT INTO historico (chamado_id, usuario_id, acao) VALUES (?, ?, ?)',
      [id, req.usuario.id, 'Chamado resolvido']
    );

    await conexao.commit();
    res.json({ id, status: 'resolvido' });
  } catch (erro) {
    await conexao.rollback();
    console.error(erro);
    res.status(500).json({ mensagem: 'Erro ao resolver o chamado.' });
  } finally {
    conexao.release();
  }
});
router.post('/:id/avaliar', autenticar, exigirPerfil('solicitante'), async (req, res) => {
  const id = Number(req.params.id);
  const { nota, comentario } = req.body;

  if (!Number.isInteger(id)) {
    return res.status(400).json({ mensagem: 'Chamado inválido.' });
  }
  if (!Number.isInteger(nota) || nota < 1 || nota > 5) {
    return res.status(400).json({ mensagem: 'A nota deve ser um número inteiro de 1 a 5.' });
  }
  if (comentario !== undefined && (typeof comentario !== 'string' || comentario.length > 1000)) {
    return res.status(400).json({ mensagem: 'O comentário deve ter até 1000 caracteres.' });
  }
  const texto = typeof comentario === 'string' && comentario.trim() ? comentario.trim() : null;

  const [linhas] = await pool.query(
    'SELECT status FROM chamados WHERE id = ? AND solicitante_id = ?',
    [id, req.usuario.id]
  );
  if (linhas.length === 0) {
    return res.status(404).json({ mensagem: 'Chamado não encontrado.' });
  }
  if (linhas[0].status !== 'resolvido') {
    return res.status(409).json({ mensagem: 'Só é possível avaliar chamados resolvidos.' });
  }

  const conexao = await pool.getConnection();
  try {
    await conexao.beginTransaction();

    await conexao.query(
      'INSERT INTO avaliacoes (chamado_id, nota, comentario) VALUES (?, ?, ?)',
      [id, nota, texto]
    );
    await conexao.query(
      'INSERT INTO historico (chamado_id, usuario_id, acao) VALUES (?, ?, ?)',
      [id, req.usuario.id, 'Atendimento avaliado']
    );

    await conexao.commit();
    res.status(201).json({ chamado_id: id, nota });
  } catch (erro) {
    await conexao.rollback();
    if (erro.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ mensagem: 'Este chamado já foi avaliado.' });
    }
    console.error(erro);
    res.status(500).json({ mensagem: 'Erro ao registrar a avaliação.' });
  } finally {
    conexao.release();
  }
});
router.patch('/:id/reabrir', autenticar, exigirPerfil('solicitante'), async (req, res) => {
  const id = Number(req.params.id);
  const { motivo } = req.body;

  if (!Number.isInteger(id)) {
    return res.status(400).json({ mensagem: 'Chamado inválido.' });
  }
  if (typeof motivo !== 'string' || !motivo.trim() || motivo.trim().length > 2000) {
    return res.status(400).json({ mensagem: 'Explique o motivo (até 2000 caracteres).' });
  }

  const conexao = await pool.getConnection();
  try {
    await conexao.beginTransaction();

    const [resultado] = await conexao.query(
      `UPDATE chamados SET status = 'em_atendimento', resolvido_em = NULL
        WHERE id = ? AND solicitante_id = ? AND status = 'resolvido'
          AND NOT EXISTS (SELECT 1 FROM avaliacoes WHERE chamado_id = ?)`,
      [id, req.usuario.id, id]
    );

    if (resultado.affectedRows === 0) {
      await conexao.rollback();
      const [linhas] = await pool.query(
        `SELECT c.status,
                (SELECT COUNT(*) FROM avaliacoes a WHERE a.chamado_id = c.id) AS avaliado
           FROM chamados c
          WHERE c.id = ? AND c.solicitante_id = ?`,
        [id, req.usuario.id]
      );
      if (linhas.length === 0) {
        return res.status(404).json({ mensagem: 'Chamado não encontrado.' });
      }
      if (linhas[0].status !== 'resolvido') {
        return res.status(409).json({ mensagem: 'Só chamados resolvidos podem ser reabertos.' });
      }
      return res.status(409).json({ mensagem: 'Este chamado já foi avaliado e não pode ser reaberto.' });
    }

    await conexao.query(
      'INSERT INTO comentarios (chamado_id, usuario_id, texto) VALUES (?, ?, ?)',
      [id, req.usuario.id, `Chamado reaberto: ${motivo.trim()}`]
    );
    await conexao.query(
      'INSERT INTO historico (chamado_id, usuario_id, acao) VALUES (?, ?, ?)',
      [id, req.usuario.id, 'Chamado reaberto']
    );

    await conexao.commit();
    res.json({ id, status: 'em_atendimento' });
  } catch (erro) {
    await conexao.rollback();
    console.error(erro);
    res.status(500).json({ mensagem: 'Erro ao reabrir o chamado.' });
  } finally {
    conexao.release();
  }
});
router.get('/:id', autenticar, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ mensagem: 'Chamado inválido.' });
  }

  try {
    if (!(await podeVerChamado(id, req.usuario))) {
      return res.status(404).json({ mensagem: 'Chamado não encontrado.' });
    }

    const [chamados] = await pool.query(
      `SELECT c.id, c.titulo, c.descricao, c.status, c.prioridade,
              c.criado_em, c.prazo_limite, c.resolvido_em,
              (c.status <> 'resolvido' AND c.prazo_limite < NOW()) AS atrasado,
              cat.nome AS categoria,
              c.solicitante_id, sol.nome AS solicitante, st.nome AS setor,
              c.tecnico_id, tec.nome AS tecnico
         FROM chamados c
         JOIN categorias cat ON cat.id = c.categoria_id
         JOIN usuarios sol ON sol.id = c.solicitante_id
         JOIN setores st ON st.id = sol.setor_id
         LEFT JOIN usuarios tec ON tec.id = c.tecnico_id
        WHERE c.id = ?`,
      [id]
    );
    if (chamados.length === 0) {
      return res.status(404).json({ mensagem: 'Chamado não encontrado.' });
    }

    const [avaliacoes] = await pool.query(
      'SELECT nota, comentario, criado_em FROM avaliacoes WHERE chamado_id = ?',
      [id]
    );
    const [historico] = await pool.query(
      `SELECT h.acao, h.criado_em, u.nome AS autor
         FROM historico h
         JOIN usuarios u ON u.id = h.usuario_id
        WHERE h.chamado_id = ?
        ORDER BY h.criado_em, h.id`,
      [id]
    );

    res.json({
      ...chamados[0],
      atrasado: Boolean(chamados[0].atrasado),
      avaliacao: avaliacoes[0] || null,
      historico,
    });
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ mensagem: 'Erro ao buscar o chamado.' });
  }
});
module.exports = router;