import * as receitaService from '../services/receitaService.js';

// GET /api/receitas/health
export async function health(_req, res) {
  try {
    // Verifica se há receitas no banco
    const receitas = await receitaService.buscarReceitas({ limit: 1 });
    res.json({ 
      ok: true, 
      feature: 'receitas',
      receitasCount: Array.isArray(receitas) ? receitas.length : 0,
      message: Array.isArray(receitas) && receitas.length === 0 
        ? 'Banco de dados vazio. Execute: mysql -u root -p receitas_app < backend/database/seed.sql'
        : 'OK'
    });
  } catch (error) {
    res.json({ 
      ok: false, 
      feature: 'receitas',
      error: error.message 
    });
  }
}

// GET /api/receitas/search
export async function buscarReceitas(req, res) {
  try {
    const q = (req.query.q ?? '').toString().trim();
    const tipo = (req.query.tipo ?? '').toString().trim();
    let restricao = (req.query.restricao ?? '').toString().trim();
    
    // Normaliza a restrição para garantir correspondência exata
    // Remove espaços extras e garante que acentos estejam corretos
    if (restricao) {
      restricao = restricao.toLowerCase();
      // Normaliza variações comuns
      if (restricao === 'sem gluten') restricao = 'sem glúten';
      if (restricao === 'sem glutem') restricao = 'sem glúten';
      console.log('[buscarReceitas] Restrição normalizada:', restricao);
    }

    // tempoMax -> number opcional
    let tempoMax = req.query.tempoMax;
    tempoMax = tempoMax !== undefined && String(tempoMax).trim() !== '' ? Number(tempoMax) : undefined;
    if (Number.isNaN(tempoMax)) tempoMax = undefined;

    // ingredientes pode vir como ingredientes=tomate,queijo OU ingredientes[]=tomate&ingredientes[]=queijo
    let ingredientes = [];
    const qIngArray = req.query['ingredientes[]'] ?? req.query.ingredientes;
    if (Array.isArray(qIngArray)) {
      ingredientes = qIngArray.flatMap(v => String(v).split(',')).map(s => s.trim()).filter(Boolean);
    } else if (typeof qIngArray === 'string') {
      ingredientes = qIngArray.split(',').map(s => s.trim()).filter(Boolean);
    }

    const limit = Math.min(Math.max(parseInt(req.query.limit ?? '100', 10), 1), 100);

    const filtros = { q, tipo, restricao, tempoMax, ingredientes, limit };
    
    console.log('[buscarReceitas] Filtros recebidos:', filtros);
    const receitas = await receitaService.buscarReceitas(filtros);
    console.log(`[buscarReceitas] ${receitas.length} receitas encontradas`);

    // Se array vazio, adiciona mensagem de ajuda
    if (Array.isArray(receitas) && receitas.length === 0) {
      console.warn('[buscarReceitas] ⚠️ Banco de dados vazio! Execute o seed.sql');
    }

    // Seu front aceita array puro ou {receitas:[]}. Mantive array puro.
    return res.json(receitas);
  } catch (erro) {
    console.error('[buscarReceitas] erro:', erro);
    return res.status(500).json({ erro: 'Erro ao buscar receitas.' });
  }
}

// GET /api/receitas/suggest
export async function sugerirTermos(req, res) {
  try {
    const q = (req.query.q ?? '').toString().trim();
    if (!q) return res.json({ ingredientes: [], receitas: [] });

    const limit = Math.min(Math.max(parseInt(req.query.limit ?? '10', 10), 1), 25);
    const sugestoes = await receitaService.sugerirTermos(q, limit);
    return res.json(sugestoes);
  } catch (erro) {
    console.error('[sugerirTermos] erro:', erro);
    return res.status(500).json({ erro: 'Erro ao gerar sugestões.' });
  }
}

// GET /api/receitas/:id
export async function buscarReceitaPorId(req, res) {
  try {
    const receita_id = parseInt(req.params.id, 10);
    if (Number.isNaN(receita_id)) {
      return res.status(400).json({ erro: 'ID de receita inválido.' });
    }

    const receita = await receitaService.buscarReceitaPorId(receita_id);
    if (!receita) {
      return res.status(404).json({ erro: 'Receita não encontrada.' });
    }

    return res.json(receita);
  } catch (erro) {
    console.error('[buscarReceitaPorId] erro:', erro);
    return res.status(500).json({ erro: 'Erro ao buscar receita.' });
  }
}

// GET /api/receitas/busca?titulo=...
export async function buscarReceitaPorTitulo(req, res) {
  try {
    const titulo = (req.query.titulo ?? '').toString().trim();
    if (!titulo) {
      return res.status(400).json({ erro: 'Título da receita é obrigatório.' });
    }

    const receita = await receitaService.buscarReceitaPorTitulo(titulo);
    if (!receita) {
      return res.status(404).json({ erro: 'Receita não encontrada.' });
    }

    return res.json(receita);
  } catch (erro) {
    console.error('[buscarReceitaPorTitulo] erro:', erro);
    return res.status(500).json({ erro: 'Erro ao buscar receita.' });
  }
}
