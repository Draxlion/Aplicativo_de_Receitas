// src/routes/usuarioRoutes.js
import { Router } from 'express';
import { cadastrarUsuario, loginUsuario, loginGoogleUsuario, listarUsuarios } from '../controllers/usuarioController.js';

const router = Router();
router.post('/cadastrar', cadastrarUsuario);
router.post('/login', loginUsuario);
router.post('/login-google', loginGoogleUsuario);
router.get('/', listarUsuarios);

export default router;
