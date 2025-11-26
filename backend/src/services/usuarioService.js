import * as usuarioDAO from '../dao/usuarioDAO.js';
import bcrypt from 'bcrypt';

function normalizeEmail(email) {
  return (email || '').trim().toLowerCase();
}
function safeUser(u) {
  if (!u) return u;
  const { senha, password, ...rest } = u; // remove qualquer campo de senha
  return rest;
}

export async function cadastrarUsuario(dados) {
  const nome = (dados?.nome || '').trim();
  const email = normalizeEmail(dados?.email);
  const telefone = (dados?.telefone || '').trim() || null;
  const senha = (dados?.senha || '').trim();

  if (!nome || !email || !senha) {
    throw new Error('Nome, email e senha são obrigatórios.');
  }
  if (senha.length < 6) {
    throw new Error('A senha deve ter pelo menos 6 caracteres.');
  }

  // Verifica e-mail duplicado
  const existente = await usuarioDAO.buscarPorEmail(email);
  if (existente) {
    throw new Error('E-mail já cadastrado.');
  }

  // Criptografa a senha
  const senhaCriptografada = await bcrypt.hash(senha, 10);

  // Insere
  const usuario = await usuarioDAO.inserirUsuario({
    nome,
    email,
    telefone,
    senha: senhaCriptografada,
  });

  return safeUser(usuario);
}

export async function loginUsuario(emailRaw, senhaRaw) {
  const email = normalizeEmail(emailRaw);
  const senha = (senhaRaw || '').trim();

  if (!email || !senha) return null;

  const usuario = await usuarioDAO.buscarPorEmail(email);
  if (!usuario) return null;

  const senhaValida = await bcrypt.compare(senha, usuario.senha);
  if (!senhaValida) return null;

  return safeUser(usuario);
}

export async function loginGoogleUsuario(dados) {
  const nome = (dados?.nome || '').trim();
  const email = normalizeEmail(dados?.email);
  const telefone = (dados?.telefone || '').trim() || null;

  if (!nome || !email) {
    throw new Error('Nome e email são obrigatórios para login com Google.');
  }

  // Busca ou cria o usuário
  const usuario = await usuarioDAO.buscarOuCriarUsuarioGoogle({
    nome,
    email,
    telefone
  });

  return safeUser(usuario);
}

export async function listarUsuarios() {
  const usuarios = await usuarioDAO.listarUsuarios();
  return Array.isArray(usuarios) ? usuarios.map(safeUser) : [];
}
