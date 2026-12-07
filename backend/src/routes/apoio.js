const express = require('express');
const pool = require('../db');
const { autenticar } = require('../middleware/autenticar');

const router = express.Router();

router.get('/setores', async (req, res) => {
  try {
    const [linhas] = await pool.query('SELECT id, nome FROM setores ORDER BY nome');
    res.json(linhas);
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ mensagem: 'Erro ao listar os setores.' });
  }
});

router.get('/categorias', autenticar, async (req, res) => {
  try {
    const [linhas] = await pool.query('SELECT id, nome FROM categorias ORDER BY nome');
    res.json(linhas);
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ mensagem: 'Erro ao listar as categorias.' });
  }
});

module.exports = router;