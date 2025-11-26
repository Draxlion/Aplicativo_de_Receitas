import { ReceitaDAO } from '../dao/receitaDAO.js';

export async function buscarReceitas(filtros) {
  // filtros = { q, tipo, restricao, tempoMax, ingredientes, limit }
  return ReceitaDAO.search(filtros);
}

export async function sugerirTermos(q, limit = 10) {
  return ReceitaDAO.suggest({ q, limit });
}

export async function buscarReceitaPorId(receita_id) {
  return ReceitaDAO.findById(receita_id);
}

export async function buscarReceitaPorTitulo(titulo) {
  return ReceitaDAO.findByTitle(titulo);
}
