import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import app from './src/app.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ==================== CONFIGURAÇÃO DE PASTAS ==================== //
const FRONT_ROOT = path.join(__dirname, '../frontend');
const PUBLIC_DIR = path.join(FRONT_ROOT, 'public');
const VIEWS_DIR  = path.join(FRONT_ROOT, 'views');

// ==================== INICIALIZAÇÃO DO SERVIDOR ==================== //
const server = express();

// Servir arquivos estáticos (CSS, JS, imagens, etc)
// express.static serve os arquivos diretamente na raiz (/, /css/, /js/, /imagens/)
// Os arquivos em frontend/public/imagens ficam acessíveis em /imagens/
// IMPORTANTE: express.static deve vir ANTES das rotas de API para não ser interceptado
server.use(express.static(PUBLIC_DIR));

// Servir pastas adicionais do frontend (config, services)
server.use('/config', express.static(path.join(FRONT_ROOT, 'config')));
server.use('/services', express.static(path.join(FRONT_ROOT, 'services')));

// Permitir acesso direto via /frontend/... (caso queira acessar pelo caminho completo)
server.use('/frontend', express.static(FRONT_ROOT));

// ==================== ROTAS DE API (BACKEND) - PRIMEIRO! ==================== //
// IMPORTANTE: Rotas de API devem vir ANTES das rotas de páginas para não serem capturadas
// O app.js já exporta rotas com prefixo /api, então usamos diretamente
server.use(app);

// ==================== ROTAS DE PÁGINAS ==================== //
// Mapa de páginas HTML (case-insensitive)
const pageMap = {
  index:        'index.html',
  telainicial:  'telaInicial.html',
  busca:        'busca.html',
  chefia:       'chefIA.html',
  lojas:        'lojas.html',
  perfil:       'perfil.html',
  receita:      'receita.html'
};

// Rota principal (home)
server.get(['/', '/index.html'], (_req, res) => {
  res.sendFile(path.join(VIEWS_DIR, pageMap.index));
});

// Rotas específicas para cada página (mais específicas primeiro)
server.get('/telaInicial.html', (req, res) => {
  const filePath = path.join(VIEWS_DIR, 'telaInicial.html');
  console.log(`📄 Tentando servir: ${filePath}`);
  console.log(`📁 VIEWS_DIR: ${VIEWS_DIR}`);
  res.sendFile(filePath, (err) => {
    if (err) {
      console.error('❌ Erro ao servir telaInicial.html:', err.message);
      console.error('❌ Caminho tentado:', filePath);
      res.status(404).send(`Página não encontrada. Erro: ${err.message}`);
    } else {
      console.log('✅ telaInicial.html servida com sucesso!');
    }
  });
});

server.get('/busca.html', (_req, res) => {
  res.sendFile(path.join(VIEWS_DIR, pageMap.busca));
});

server.get('/chefIA.html', (_req, res) => {
  res.sendFile(path.join(VIEWS_DIR, pageMap.chefia));
});

server.get('/lojas.html', (_req, res) => {
  res.sendFile(path.join(VIEWS_DIR, pageMap.lojas));
});

server.get('/perfil.html', (_req, res) => {
  res.sendFile(path.join(VIEWS_DIR, pageMap.perfil));
});

server.get('/receita.html', (_req, res) => {
  res.sendFile(path.join(VIEWS_DIR, pageMap.receita));
});

// Rota dinâmica que resolve qualquer uma das páginas acima (fallback)
server.get('/:page.html', (req, res, next) => {
  const key = (req.params.page || '').toLowerCase();
  const file = pageMap[key];
  if (!file) return next();
  res.sendFile(path.join(VIEWS_DIR, file));
});

// Também aceitar /:page sem .html (ex: /busca ou /perfil)
// IMPORTANTE: Esta rota não deve capturar arquivos estáticos (imagens, CSS, JS)
server.get('/:page', (req, res, next) => {
  const page = req.params.page || '';
  // Ignorar se for um arquivo estático conhecido
  if (page.includes('.') || page === 'imagens' || page === 'css' || page === 'js' || page === 'config' || page === 'services' || page === 'api') {
    return next();
  }
  const key = page.toLowerCase();
  const file = pageMap[key];
  if (!file) return next();
  res.sendFile(path.join(VIEWS_DIR, file));
});

// ==================== TRATAMENTO DE ERROS ==================== //
server.use((req, res) => {
  res.status(404).send('Página não encontrada.');
});

// ==================== EXECUÇÃO DO SERVIDOR ==================== //
const basePort = parseInt(process.env.PORT, 10) || 3000;
server.listen(basePort)
  .on('listening', () => {
    console.log(`✅ Servidor rodando em http://localhost:${basePort}`);
  })
  .on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.warn(`⚠️ Porta ${basePort} ocupada. Tente PORT=${basePort + 1}`);
    } else {
      console.error(err);
    }
  });
