import express from 'express';
import cors from 'cors';
import receitaRoutes from './routes/receitaRoutes.js';
import ingredienteRoutes from './routes/ingredienteRoutes.js';
import usuarioRoutes from './routes/usuarioRoutes.js';

const app = express();


app.use(cors());
app.use(express.json());

// Health root
app.get('/api/health', (_req, res) => res.json({ ok: true }));

// Domínios
app.use('/api/receitas', receitaRoutes);
app.use('/api/ingredientes', ingredienteRoutes);
app.use('/api/usuarios', usuarioRoutes);

export default app;
