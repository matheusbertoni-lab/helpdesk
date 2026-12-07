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