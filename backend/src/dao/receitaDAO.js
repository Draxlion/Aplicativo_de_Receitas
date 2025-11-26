import { db } from '../config/db.js';

export const ReceitaDAO = {
  async search({ q, tipo, restricao, tempoMax, ingredientes, limit = 100 }) {
    let sql = `
      SELECT 
        r.receita_id, r.titulo, r.descricao, r.tempo_preparo, r.tipo, r.restricao,
        GROUP_CONCAT(i.nome ORDER BY i.nome SEPARATOR ', ') AS ingredientes
      FROM receitas r
      LEFT JOIN receita_ingredientes ri ON ri.receita_id = r.receita_id
      LEFT JOIN ingredientes i ON i.ingrediente_id = ri.ingrediente_id
      WHERE 1=1`;

    const params = [];

    if (q) {
      sql += ` AND (r.titulo LIKE ? OR i.nome LIKE ?)`;
      params.push('%' + q + '%', '%' + q + '%');
    }
    if (tipo) {
      sql += ` AND r.tipo = ?`;
      params.push(tipo);
    }
    if (restricao) {
      // Normaliza a restrição para garantir correspondência exata com o ENUM
      restricao = restricao.toLowerCase().trim();
      // Garante que o acento está correto
      if (restricao === 'sem gluten' || restricao === 'sem glutem') {
        restricao = 'sem glúten';
      }
      console.log('[ReceitaDAO.search] Buscando receitas com restrição:', restricao);
      sql += ` AND r.restricao = ?`;
      params.push(restricao);
    }
    if (tempoMax !== undefined && tempoMax !== null && tempoMax !== '') {
      sql += ` AND (r.tempo_preparo IS NULL OR r.tempo_preparo <= ?)`;
      params.push(Number(tempoMax));
    }
    if (Array.isArray(ingredientes) && ingredientes.length) {
      for (const ing of ingredientes) {
        sql += ` AND r.receita_id IN (
          SELECT ri2.receita_id
          FROM receita_ingredientes ri2
          INNER JOIN ingredientes i2 ON i2.ingrediente_id = ri2.ingrediente_id
          WHERE i2.nome LIKE ?
        )`;
        params.push('%' + ing + '%');
      }
    }

    sql += ` GROUP BY r.receita_id ORDER BY r.titulo ASC LIMIT ?`;
    params.push(Number(limit));

    const [rows] = await db.query(sql, params);

    return rows.map(r => ({
      receita_id: r.receita_id,
      titulo: r.titulo,
      descricao: r.descricao,
      tempo_preparo: r.tempo_preparo,
      tipo: r.tipo,
      restricao: r.restricao,
      ingredientes: (r.ingredientes || '').split(', ').filter(Boolean)
    }));
  },

  async suggest({ q, limit = 10 }) {
    const [ings]   = await db.query(
      `SELECT DISTINCT nome FROM ingredientes WHERE nome LIKE ? ORDER BY nome ASC LIMIT ?`,
      [q + '%', Number(limit)]
    );
    const [titles] = await db.query(
      `SELECT DISTINCT titulo FROM receitas WHERE titulo LIKE ? ORDER BY titulo ASC LIMIT ?`,
      [q + '%', Number(limit)]
    );

    return {
      ingredientes: ings.map(r => r.nome),
      receitas: titles.map(r => r.titulo)
    };
  },

  async findById(receita_id) {
    const [rows] = await db.query(
      `SELECT 
        r.receita_id, r.titulo, r.descricao, r.tempo_preparo, r.tipo, r.restricao,
        GROUP_CONCAT(i.nome ORDER BY i.nome SEPARATOR ', ') AS ingredientes
      FROM receitas r
      LEFT JOIN receita_ingredientes ri ON ri.receita_id = r.receita_id
      LEFT JOIN ingredientes i ON i.ingrediente_id = ri.ingrediente_id
      WHERE r.receita_id = ?
      GROUP BY r.receita_id`,
      [receita_id]
    );

    if (rows.length === 0) return null;

    const r = rows[0];
    return {
      receita_id: r.receita_id,
      titulo: r.titulo,
      descricao: r.descricao,
      tempo_preparo: r.tempo_preparo,
      tipo: r.tipo,
      restricao: r.restricao,
      ingredientes: (r.ingredientes || '').split(', ').filter(Boolean)
    };
  },

  async findByTitle(titulo) {
    const [rows] = await db.query(
      `SELECT 
        r.receita_id, r.titulo, r.descricao, r.tempo_preparo, r.tipo, r.restricao,
        GROUP_CONCAT(i.nome ORDER BY i.nome SEPARATOR ', ') AS ingredientes
      FROM receitas r
      LEFT JOIN receita_ingredientes ri ON ri.receita_id = r.receita_id
      LEFT JOIN ingredientes i ON i.ingrediente_id = ri.ingrediente_id
      WHERE r.titulo LIKE ?
      GROUP BY r.receita_id
      LIMIT 1`,
      ['%' + titulo + '%']
    );

    if (rows.length === 0) return null;

    const r = rows[0];
    return {
      receita_id: r.receita_id,
      titulo: r.titulo,
      descricao: r.descricao,
      tempo_preparo: r.tempo_preparo,
      tipo: r.tipo,
      restricao: r.restricao,
      ingredientes: (r.ingredientes || '').split(', ').filter(Boolean)
    };
  }
};
