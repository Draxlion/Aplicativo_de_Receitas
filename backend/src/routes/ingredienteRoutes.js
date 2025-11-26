import { Router } from 'express';
import { sugerirTermos } from '../controllers/receitaController.js';

const router = Router();

router.get('/suggest', sugerirTermos);

export default router;
