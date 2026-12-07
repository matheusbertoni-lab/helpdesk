const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../db');
const { autenticar, exigirPerfil } = require('../middleware/autenticar');

const router = express.Router();

router.use(autenticar, exigirPerfil('administrador'));

const PERFIS = ['solicitante', 'tecnico', 'administrador'];
const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.get('/usuarios', async (req, res) => {
  try {
    const [linhas] = await pool.query(
      `SELECT u.id, u.nome, u.email, u.perfil, u.ativo, s.nome AS setor, u.criado_em
         FROM usuarios u
         JOIN setores s ON s.id = u.setor_id
        ORDER BY u.nome`
    );
    res.json(linhas.map((l) => ({ ...l, ativo: Boolean(l.ativo) })));
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ mensagem: 'Erro ao listar os usuários.' });
  }
});

router.post('/usuarios', async (req, res) => {
  const { nome, email, senha, perfil, setor_id } = req.body;

  if (
    typeof nome !== 'string' ||
    !nome.trim() ||
    nome.trim().length > 120 ||
    typeof email !== 'string' ||
    email.trim().length > 150 ||
    !EMAIL_VALIDO.test(email.trim()) ||
    !Number.isInteger(setor_id)
  ) {
    return res.status(400).json({ mensagem: 'Informe nome, e-mail válido e setor.' });
  }
  if (typeof senha !== 'string' || senha.length < 8 || senha.length > 72) {
    return res.status(400).json({ mensagem: 'A senha deve ter de 8 a 72 caracteres.' });
  }
  if (!PERFIS.includes(perfil)) {
    return res
      .status(400)
      .json({ mensagem: 'Perfil deve ser solicitante, tecnico ou administrador.' });
  }

  try {
    const senhaHash = await bcrypt.hash(senha, 10);
    const emailLimpo = email.trim().toLowerCase();

    const [resultado] = await pool.query(
      'INSERT INTO usuarios (nome, email, senha_hash, perfil, setor_id) VALUES (?, ?, ?, ?, ?)',
      [nome.trim(), emailLimpo, senhaHash, perfil, setor_id]
    );

    res.status(201).json({ id: resultado.insertId, nome: nome.trim(), email: emailLimpo, perfil });
  } catch (erro) {
    if (erro.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ mensagem: 'Este e-mail já está cadastrado.' });
    }
    if (erro.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(400).json({ mensagem: 'Setor inválido.' });
    }
    console.error(erro);
    res.status(500).json({ mensagem: 'Erro ao cadastrar usuário.' });
  }
});

router.patch('/usuarios/:id/ativo', async (req, res) => {
  const id = Number(req.params.id);
  const { ativo } = req.body;

  if (!Number.isInteger(id)) {
    return res.status(400).json({ mensagem: 'Usuário inválido.' });
  }
  if (typeof ativo !== 'boolean') {
    return res.status(400).json({ mensagem: 'Informe ativo como true ou false.' });
  }
  if (id === req.usuario.id && !ativo) {
    return res.status(409).json({ mensagem: 'Você não pode desativar a própria conta.' });
  }

  try {
    const [resultado] = await pool.query('UPDATE usuarios SET ativo = ? WHERE id = ?', [
      ativo ? 1 : 0,
      id,
    ]);
    if (resultado.affectedRows === 0) {
      return res.status(404).json({ mensagem: 'Usuário não encontrado.' });
    }
    res.json({ id, ativo });
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ mensagem: 'Erro ao atualizar o usuário.' });
  }
});

function rotasDeNomes(caminho, tabela, rotulo) {
  router.post(`/${caminho}`, async (req, res) => {
    const { nome } = req.body;
    if (typeof nome !== 'string' || !nome.trim() || nome.trim().length > 100) {
      return res.status(400).json({ mensagem: 'Informe o nome (até 100 caracteres).' });
    }

    try {
      const [resultado] = await pool.query(`INSERT INTO ${tabela} (nome) VALUES (?)`, [
        nome.trim(),
      ]);
      res.status(201).json({ id: resultado.insertId, nome: nome.trim() });
    } catch (erro) {
      if (erro.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ mensagem: `Já existe ${rotulo} com esse nome.` });
      }
      console.error(erro);
      res.status(500).json({ mensagem: 'Erro ao cadastrar.' });
    }
  });

  router.patch(`/${caminho}/:id`, async (req, res) => {
    const id = Number(req.params.id);
    const { nome } = req.body;

    if (!Number.isInteger(id)) {
      return res.status(400).json({ mensagem: 'Identificador inválido.' });
    }
    if (typeof nome !== 'string' || !nome.trim() || nome.trim().length > 100) {
      return res.status(400).json({ mensagem: 'Informe o nome (até 100 caracteres).' });
    }

    try {
      const [resultado] = await pool.query(`UPDATE ${tabela} SET nome = ? WHERE id = ?`, [
        nome.trim(),
        id,
      ]);
      if (resultado.affectedRows === 0) {
        return res.status(404).json({ mensagem: 'Não encontrado.' });
      }
      res.json({ id, nome: nome.trim() });
    } catch (erro) {
      if (erro.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ mensagem: `Já existe ${rotulo} com esse nome.` });
      }
      console.error(erro);
      res.status(500).json({ mensagem: 'Erro ao atualizar.' });
    }
  });
}

rotasDeNomes('setores', 'setores', 'um setor');
rotasDeNomes('categorias', 'categorias', 'uma categoria');

module.exports = router;