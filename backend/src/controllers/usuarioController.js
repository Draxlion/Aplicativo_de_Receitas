// src/controllers/usuarioController.js
import * as usuarioService from '../services/usuarioService.js';

// POST /api/usuarios/cadastrar
export async function cadastrarUsuario(req, res) {
  try {
    const { nome, email, telefone, senha } = req.body;
    if (!nome || !email || !senha) {
      return res.status(400).json({ erro: 'Nome, email e senha são obrigatórios.' });
    }
    const novoUsuario = await usuarioService.cadastrarUsuario({ nome, email, telefone, senha });
    res.status(201).json({ mensagem: 'Usuário cadastrado com sucesso!', usuario: novoUsuario });
  } catch (erro) {
    console.error('Erro ao cadastrar usuário:', erro);
    // Retorna a mensagem de erro específica quando for erro de validação
    if (erro.message.includes('senha') || erro.message.includes('já cadastrado') || erro.message.includes('obrigatórios')) {
      return res.status(400).json({ erro: erro.message });
    }
    res.status(500).json({ erro: erro.message || 'Erro ao cadastrar usuário.' });
  }
}

// POST /api/usuarios/login
export async function loginUsuario(req, res) {
  try {
    const { email, senha } = req.body;
    if (!email || !senha) {
      return res.status(400).json({ erro: 'Email e senha são obrigatórios.' });
    }
    const usuario = await usuarioService.loginUsuario(email, senha);
    if (!usuario) {
      return res.status(401).json({ erro: 'Credenciais inválidas.' });
    }
    res.json({ mensagem: 'Login realizado com sucesso!', usuario });
  } catch (erro) {
    console.error('Erro ao fazer login:', erro);
    // Verifica se é erro de banco de dados
    if (erro.code === 'ER_BAD_DB_ERROR' || erro.message.includes('Unknown database')) {
      return res.status(500).json({ 
        erro: 'Banco de dados não encontrado. Execute: mysql -u root -p < backend/database/schema.sql' 
      });
    }
    res.status(500).json({ erro: erro.message || 'Erro ao fazer login.' });
  }
}

// POST /api/usuarios/login-google
export async function loginGoogleUsuario(req, res) {
  try {
    const { nome, email, telefone, foto, google_id } = req.body;
    if (!nome || !email) {
      return res.status(400).json({ erro: 'Nome e email são obrigatórios.' });
    }
    const usuario = await usuarioService.loginGoogleUsuario({ nome, email, telefone });
    res.json({ mensagem: 'Login com Google realizado com sucesso!', usuario });
  } catch (erro) {
    console.error('Erro ao fazer login com Google:', erro);
    res.status(500).json({ erro: erro.message || 'Erro ao fazer login com Google.' });
  }
}

// GET /api/usuarios
export async function listarUsuarios(_req, res) {
  try {
    const usuarios = await usuarioService.listarUsuarios();
    res.json(usuarios);
  } catch (erro) {
    console.error('Erro ao listar usuários:', erro);
    res.status(500).json({ erro: 'Erro ao listar usuários.' });
  }
}
