// Entidade Receita (domínio)
export class Receita {
  constructor({ receita_id, titulo, descricao, tempo_preparo, tipo, restricao, ingredientes = [] }) {
    this.id = receita_id ?? null;
    this.titulo = titulo;
    this.descricao = descricao ?? '';
    this.tempo_preparo = tempo_preparo ?? null;
    this.tipo = tipo ?? 'prato principal';
    this.restricao = restricao ?? 'nenhuma';
    this.ingredientes = ingredientes;
  }
}
