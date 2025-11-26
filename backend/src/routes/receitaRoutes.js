import { Router } from 'express';
import { buscarReceitas, sugerirTermos, buscarReceitaPorId, buscarReceitaPorTitulo, health } from '../controllers/receitaController.js';

const router = Router();

// Health desta área
router.get('/health', health);

// GET /api/receitas/search?q=...&tipo=...&restricao=...&tempoMax=30&ingredientes=tomate,queijo
router.get('/search', buscarReceitas);

// GET /api/receitas/suggest?q=fr
router.get('/suggest', sugerirTermos);

// GET /api/receitas/busca?titulo=...
router.get('/busca/titulo', buscarReceitaPorTitulo);

// GET /api/receitas/:id (deve ser a última para não capturar outras rotas)
router.get('/:id', buscarReceitaPorId);

export default router;
