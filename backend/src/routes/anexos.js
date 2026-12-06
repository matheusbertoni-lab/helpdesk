const express = require('express');
const multer = require('multer');
const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const pool = require('../db');
const { autenticar } = require('../middleware/autenticar');

const router = express.Router();

const PASTA_UPLOADS = path.join(__dirname, '..', '..', 'uploads');
const TAMANHO_MAXIMO = 5 * 1024 * 1024;
const MAX_ANEXOS_POR_CHAMADO = 10;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: TAMANHO_MAXIMO, files: 1 },
});

// Descobre o tipo real do arquivo olhando os primeiros bytes,
// sem confiar na extensão nem no tipo que o site informou.
function identificarTipo(buffer) {
  if (buffer.length < 12) return null;
  if (buffer.subarray(0, 4).toString('latin1') === '%PDF') {
    return { tipo: 'application/pdf', ext: '.pdf' };
  }
  if (buffer[0] === 0x89 && buffer.subarray(1, 4).toString('latin1') === 'PNG') {
    return { tipo: 'image/png', ext: '.png' };
  }
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { tipo: 'image/jpeg', ext: '.jpg' };
  }
  if (
    buffer.subarray(0, 4).toString('latin1') === 'RIFF' &&
    buffer.subarray(8, 12).toString('latin1') === 'WEBP'
  ) {
    return { tipo: 'image/webp', ext: '.webp' };
  }
  return null;
}

function receberArquivo(req, res, next) {
  upload.single('arquivo')(req, res, (erro) => {
    if (erro) {
      if (erro.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({ mensagem: 'O arquivo passa de 5 MB.' });
      }
      return res.status(400).json({ mensagem: 'Não foi possível receber o arquivo.' });
    }
    next();
  });
}

router.post('/:id/anexos', autenticar, receberArquivo, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ mensagem: 'Chamado inválido.' });
  }
  if (!req.file) {
    return res.status(400).json({ mensagem: 'Envie um arquivo no campo "arquivo".' });
  }

  const tipoReal = identificarTipo(req.file.buffer);
  if (!tipoReal) {
    return res
      .status(400)
      .json({ mensagem: 'Tipo de arquivo não permitido. Envie PNG, JPG, WEBP ou PDF.' });
  }

  const nomeOriginal =
    path.basename(Buffer.from(req.file.originalname, 'latin1').toString('utf8')).slice(0, 255) ||
    'arquivo';

  try {
    const [chamados] = await pool.query(
      'SELECT id, solicitante_id FROM chamados WHERE id = ?',
      [id]
    );
    const chamado = chamados[0];
    const ehDono = chamado && chamado.solicitante_id === req.usuario.id;
    const ehEquipe = req.usuario.perfil !== 'solicitante';

    if (!chamado || !(ehDono || ehEquipe)) {
      return res.status(404).json({ mensagem: 'Chamado não encontrado.' });
    }

    const [contagem] = await pool.query(
      'SELECT COUNT(*) AS total FROM anexos WHERE chamado_id = ?',
      [id]
    );
    if (contagem[0].total >= MAX_ANEXOS_POR_CHAMADO) {
      return res.status(409).json({ mensagem: 'Este chamado já tem o máximo de 10 anexos.' });
    }

    const nomeSalvo = `${crypto.randomUUID()}${tipoReal.ext}`;
    await fs.mkdir(PASTA_UPLOADS, { recursive: true });
    await fs.writeFile(path.join(PASTA_UPLOADS, nomeSalvo), req.file.buffer);

    try {
      const [resultado] = await pool.query(
        'INSERT INTO anexos (chamado_id, nome_original, caminho, tipo, tamanho) VALUES (?, ?, ?, ?, ?)',
        [id, nomeOriginal, nomeSalvo, tipoReal.tipo, req.file.size]
      );
      res.status(201).json({
        id: resultado.insertId,
        nome_original: nomeOriginal,
        tipo: tipoReal.tipo,
        tamanho: req.file.size,
      });
    } catch (erro) {
      await fs.unlink(path.join(PASTA_UPLOADS, nomeSalvo)).catch(() => {});
      throw erro;
    }
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ mensagem: 'Erro ao salvar o anexo.' });
  }
});

module.exports = router;