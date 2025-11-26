import { get } from './api.js';

// Busca por nome da receita e/ou ingrediente
export async function searchReceitas({ q = '', tempoMax, tipo, restricao, ingredientes = [] } = {}) {
  const params = {};
  if (q && q.trim()) params.q = q.trim();
  if (tempoMax !== undefined && tempoMax !== null) params.tempoMax = tempoMax;
  if (tipo && tipo.trim()) params.tipo = tipo.trim();
  if (restricao && restricao.trim()) params.restricao = restricao.trim();
  if (Array.isArray(ingredientes) && ingredientes.length > 0) {
    const ingredientesLimpos = ingredientes.filter(ing => ing && ing.trim());
    if (ingredientesLimpos.length > 0) {
      params.ingredientes = ingredientesLimpos.join(',');
    }
  }
  console.log('Parâmetros finais para busca:', params);
  return get('/api/receitas/search', params);
}

export async function suggest(q) {
  if (!q) return { ingredientes: [], receitas: [] };
  return get('/api/receitas/suggest', { q }); // { ingredientes:[], receitas:[] }
}

// Configuração da URL base da API
const BACKEND_URL = 'http://localhost:3000';
const API_BASE_URL = window.location.port !== '3000' && (window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost')
  ? BACKEND_URL
  : (window.location.port === '3000' ? '' : BACKEND_URL);

export async function getReceitaById(receita_id) {
  const url = `${API_BASE_URL}/api/receitas/${receita_id}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Erro HTTP ${response.status}`);
  return response.json();
}

export async function getReceitaPorTitulo(titulo) {
  return get('/api/receitas/busca/titulo', { titulo });
}