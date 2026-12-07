require('dotenv').config();
const express = require('express');
const cors = require('cors');
const pool = require('./db');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/saude', async (req, res) => {
  try {
    const [linhas] = await pool.query('SELECT COUNT(*) AS total FROM setores');
    res.json({ status: 'ok', setores: linhas[0].total });
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ status: 'erro', mensagem: 'Falha ao conectar no banco' });
  }
});

const porta = process.env.PORT || 3000;
app.listen(porta, () => {
  console.log(`Servidor rodando em http://localhost:${porta}`);
});
const authRoutes = require('./routes/auth');
app.use('/auth', authRoutes);
const chamadosRoutes = require('./routes/chamados');
app.use('/chamados', chamadosRoutes);
const anexosRoutes = require('./routes/anexos');
app.use('/chamados', anexosRoutes);
const comentariosRoutes = require('./routes/comentarios');
app.use('/chamados', comentariosRoutes);
const apoioRoutes = require('./routes/apoio');
app.use('/', apoioRoutes);
const adminRoutes = require('./routes/admin');
app.use('/admin', adminRoutes);
app.use((req, res) => {
  res.status(404).json({ mensagem: 'Rota não encontrada.' });
});

app.use((erro, req, res, next) => {
  if (erro.type === 'entity.parse.failed') {
    return res.status(400).json({ mensagem: 'JSON inválido.' });
  }
  if (erro.type === 'entity.too.large') {
    return res.status(413).json({ mensagem: 'Requisição grande demais.' });
  }
  console.error(erro);
  res.status(500).json({ mensagem: 'Erro interno do servidor.' });
});