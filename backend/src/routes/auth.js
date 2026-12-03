const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db');
const { autenticar } = require('../middleware/autenticar');
const router = express.Router();

router.post('/registro', async (req, res) => {
  const { nome, email, senha, setor_id } = req.body;

  if (
    typeof nome !== 'string' ||
    typeof email !== 'string' ||
    typeof senha !== 'string' ||
    !nome.trim() ||
    !email.trim() ||
    !setor_id
  ) {
    return res.status(400).json({ mensagem: 'Preencha nome, e-mail, senha e setor.' });
  }

  if (senha.length < 8) {
    return res.status(400).json({ mensagem: 'A senha precisa ter pelo menos 8 caracteres.' });
  }

  try {
    const senhaHash = await bcrypt.hash(senha, 10);
    const emailLimpo = email.trim().toLowerCase();

    const [resultado] = await pool.query(
      'INSERT INTO usuarios (nome, email, senha_hash, perfil, setor_id) VALUES (?, ?, ?, ?, ?)',
      [nome.trim(), emailLimpo, senhaHash, 'solicitante', setor_id]
    );

    res.status(201).json({
      id: resultado.insertId,
      nome: nome.trim(),
      email: emailLimpo,
      perfil: 'solicitante',
    });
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

router.post('/login', async (req, res) => {
  const { email, senha } = req.body;

  if (typeof email !== 'string' || typeof senha !== 'string' || !email.trim() || !senha) {
    return res.status(400).json({ mensagem: 'Informe e-mail e senha.' });
  }

  try {
    const [linhas] = await pool.query(
      'SELECT id, nome, email, senha_hash, perfil, ativo FROM usuarios WHERE email = ?',
      [email.trim().toLowerCase()]
    );
    const usuario = linhas[0];

    const senhaCorreta = usuario ? await bcrypt.compare(senha, usuario.senha_hash) : false;

    if (!usuario || !senhaCorreta || !usuario.ativo) {
      return res.status(401).json({ mensagem: 'E-mail ou senha incorretos.' });
    }

    const token = jwt.sign(
      { id: usuario.id, perfil: usuario.perfil },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
    );

    res.json({
      token,
      usuario: {
        id: usuario.id,
        nome: usuario.nome,
        email: usuario.email,
        perfil: usuario.perfil,
      },
    });
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ mensagem: 'Erro ao fazer login.' });
  }
});
router.get('/eu', autenticar, (req, res) => {
  res.json(req.usuario);
});
module.exports = router;