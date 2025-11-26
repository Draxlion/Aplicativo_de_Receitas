// src/dao/usuarioDAO.js
import { db } from '../config/db.js';
import crypto from 'crypto';
import bcrypt from 'bcrypt';

function mapUserRow(r) {
  if (!r) return null;
  return {
    id: r.id,                 // alias de usuario_id
    nome: r.nome,
    email: r.email,
    telefone: r.telefone,
    senha: r.senha ?? r.password ?? null, // compat. se vier como "password"
    criado_em: r.criado_em ?? r.created_at ?? null
  };
}

export async function buscarPorEmail(email) {
  const [rows] = await db.query(
    `SELECT usuario_id AS id, nome, email, telefone, senha, created_at AS criado_em
       FROM usuarios
      WHERE email = ? 
      LIMIT 1`,
    [email]
  );
  return mapUserRow(rows[0]);
}

export async function inserirUsuario({ nome, email, telefone, senha }) {
  const [result] = await db.query(
    `INSERT INTO usuarios (nome, email, telefone, senha)
     VALUES (?, ?, ?, ?)`,
    [nome, email, telefone, senha]
  );

  const insertId = result.insertId;
  const [rows] = await db.query(
    `SELECT usuario_id AS id, nome, email, telefone, created_at AS criado_em
       FROM usuarios
      WHERE usuario_id = ?`,
    [insertId]
  );
  return mapUserRow(rows[0]);
}

export async function buscarOuCriarUsuarioGoogle({ nome, email, telefone }) {
  // Primeiro, tenta buscar por email
  let usuario = await buscarPorEmail(email);
  
  if (usuario) {
    // Usuário existe, retorna ele
    return usuario;
  }
  
  // Usuário não existe, cria um novo
  // Para usuários do Google, criamos uma senha aleatória (nunca será usada)
  const senhaAleatoria = crypto.randomBytes(32).toString('hex');
  const senhaCriptografada = await bcrypt.hash(senhaAleatoria, 10);
  
  return await inserirUsuario({ 
    nome, 
    email, 
    telefone: telefone || '', 
    senha: senhaCriptografada 
  });
}

export async function listarUsuarios() {
  const [rows] = await db.query(
    `SELECT usuario_id AS id, nome, email, telefone, created_at AS criado_em
       FROM usuarios
      ORDER BY usuario_id DESC
      LIMIT 200`
  );
  return rows.map(mapUserRow);
}
