-- =====================================================================
-- Helpdesk (projeto de estudo) - criação do banco de dados
-- MySQL 8
-- Cria um schema novo chamado "helpdesk". Não mexe nos outros bancos.
-- =====================================================================

CREATE DATABASE IF NOT EXISTS helpdesk
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

USE helpdesk;

-- ---------------------------------------------------------------------
-- Tabelas de apoio (cadastradas pelo administrador)
-- ---------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS setores (
  id    INT AUTO_INCREMENT PRIMARY KEY,
  nome  VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS categorias (
  id    INT AUTO_INCREMENT PRIMARY KEY,
  nome  VARCHAR(100) NOT NULL UNIQUE
);

-- ---------------------------------------------------------------------
-- Usuários (solicitante, técnico e administrador na mesma tabela)
-- senha_hash guarda a senha embaralhada, nunca a senha em texto
-- ativo = 1 (ativo) ou 0 (desativado). Usuário não é apagado.
-- ---------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS usuarios (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  nome        VARCHAR(120) NOT NULL,
  email       VARCHAR(150) NOT NULL UNIQUE,
  senha_hash  VARCHAR(255) NOT NULL,
  perfil      ENUM('solicitante', 'tecnico', 'administrador') NOT NULL DEFAULT 'solicitante',
  ativo       TINYINT(1) NOT NULL DEFAULT 1,
  setor_id    INT NOT NULL,
  criado_em   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_usuarios_setor
    FOREIGN KEY (setor_id) REFERENCES setores (id)
);

-- ---------------------------------------------------------------------
-- Chamados
-- prazo_limite é calculado pelo sistema ao abrir o chamado:
--   alta = +1 dia, media = +3 dias, baixa = +7 dias
-- tecnico_id fica vazio (NULL) até um técnico assumir
-- ---------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS chamados (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  titulo          VARCHAR(150) NOT NULL,
  descricao       TEXT NOT NULL,
  status          ENUM('aberto', 'em_atendimento', 'resolvido') NOT NULL DEFAULT 'aberto',
  prioridade      ENUM('baixa', 'media', 'alta') NOT NULL,
  criado_em       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  prazo_limite    DATETIME NOT NULL,
  resolvido_em    DATETIME NULL,
  solicitante_id  INT NOT NULL,
  tecnico_id      INT NULL,
  categoria_id    INT NOT NULL,
  CONSTRAINT fk_chamados_solicitante
    FOREIGN KEY (solicitante_id) REFERENCES usuarios (id),
  CONSTRAINT fk_chamados_tecnico
    FOREIGN KEY (tecnico_id) REFERENCES usuarios (id),
  CONSTRAINT fk_chamados_categoria
    FOREIGN KEY (categoria_id) REFERENCES categorias (id),
  INDEX idx_chamados_status (status),
  INDEX idx_chamados_solicitante (solicitante_id),
  INDEX idx_chamados_tecnico (tecnico_id)
);

-- ---------------------------------------------------------------------
-- Conversa, anexos, avaliação e histórico de cada chamado
-- ON DELETE CASCADE: se um chamado for apagado, o que pertence a ele
-- some junto (comentários, anexos, avaliação e histórico)
-- ---------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS comentarios (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  chamado_id  INT NOT NULL,
  usuario_id  INT NOT NULL,
  texto       TEXT NOT NULL,
  criado_em   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_comentarios_chamado
    FOREIGN KEY (chamado_id) REFERENCES chamados (id) ON DELETE CASCADE,
  CONSTRAINT fk_comentarios_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios (id),
  INDEX idx_comentarios_chamado (chamado_id)
);

-- O arquivo em si fica numa pasta do servidor.
-- Aqui guardamos só o caminho e os dados dele.
CREATE TABLE IF NOT EXISTS anexos (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  chamado_id     INT NOT NULL,
  nome_original  VARCHAR(255) NOT NULL,
  caminho        VARCHAR(255) NOT NULL,
  tipo           VARCHAR(100) NOT NULL,
  tamanho        INT UNSIGNED NOT NULL,
  enviado_em     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_anexos_chamado
    FOREIGN KEY (chamado_id) REFERENCES chamados (id) ON DELETE CASCADE,
  INDEX idx_anexos_chamado (chamado_id)
);

-- UNIQUE em chamado_id: cada chamado recebe no máximo uma avaliação
CREATE TABLE IF NOT EXISTS avaliacoes (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  chamado_id  INT NOT NULL UNIQUE,
  nota        TINYINT UNSIGNED NOT NULL,
  comentario  TEXT NULL,
  criado_em   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_avaliacoes_chamado
    FOREIGN KEY (chamado_id) REFERENCES chamados (id) ON DELETE CASCADE,
  CONSTRAINT chk_avaliacoes_nota CHECK (nota BETWEEN 1 AND 5)
);

CREATE TABLE IF NOT EXISTS historico (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  chamado_id  INT NOT NULL,
  usuario_id  INT NOT NULL,
  acao        VARCHAR(255) NOT NULL,
  criado_em   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_historico_chamado
    FOREIGN KEY (chamado_id) REFERENCES chamados (id) ON DELETE CASCADE,
  CONSTRAINT fk_historico_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios (id),
  INDEX idx_historico_chamado (chamado_id)
);

-- ---------------------------------------------------------------------
-- Dados iniciais fictícios (só pra ter o que listar no começo)
-- ---------------------------------------------------------------------

INSERT IGNORE INTO setores (nome) VALUES
  ('Tecnologia da Informação'),
  ('Recursos Humanos'),
  ('Financeiro'),
  ('Jurídico'),
  ('Atendimento ao Público');

INSERT IGNORE INTO categorias (nome) VALUES
  ('Computador e periféricos'),
  ('Sistemas e programas'),
  ('Rede e internet'),
  ('Acesso e senhas'),
  ('Outros');
