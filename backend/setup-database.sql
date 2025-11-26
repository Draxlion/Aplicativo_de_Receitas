-- Script de Setup do Banco de Dados Receitas App
-- Execute este script no MySQL para criar o banco de dados

-- Cria o banco de dados (ou usa se já existir)
CREATE DATABASE IF NOT EXISTS receitas_app;
USE receitas_app;

-- Cria a tabela de usuários
CREATE TABLE IF NOT EXISTS usuarios (
  usuario_id INT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(100) NOT NULL,
  telefone VARCHAR(255) NOT NULL DEFAULT '',
  email VARCHAR(100) UNIQUE NOT NULL,
  senha VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Cria a tabela de receitas
CREATE TABLE IF NOT EXISTS receitas (
  receita_id INT AUTO_INCREMENT PRIMARY KEY,
  titulo VARCHAR(255) NOT NULL,
  descricao TEXT,
  tempo_preparo INT,
  tipo ENUM('prato principal','sobremesa','salada','bebida') DEFAULT 'prato principal',
  restricao ENUM('nenhuma','sem glúten','sem lactose','vegetariano','vegano') DEFAULT 'nenhuma',
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Cria a tabela de ingredientes
CREATE TABLE IF NOT EXISTS ingredientes (
  ingrediente_id INT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(100) NOT NULL UNIQUE
);

-- Cria a tabela de relacionamento receita-ingredientes
CREATE TABLE IF NOT EXISTS receita_ingredientes (
  receita_id INT,
  ingrediente_id INT,
  PRIMARY KEY (receita_id, ingrediente_id),
  FOREIGN KEY (receita_id) REFERENCES receitas(receita_id) ON DELETE CASCADE,
  FOREIGN KEY (ingrediente_id) REFERENCES ingredientes(ingrediente_id) ON DELETE CASCADE
);

-- Exibe mensagem de sucesso
SELECT 'Banco de dados receitas_app criado com sucesso!' AS resultado;

