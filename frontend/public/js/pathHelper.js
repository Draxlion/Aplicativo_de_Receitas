// Helper para ajustar caminhos baseado no ambiente (Live Server vs Backend)
// Este script deve ser incluído ANTES de qualquer CSS ou JS com caminhos absolutos
(function() {
  'use strict';
  
  // Detecta se está rodando no Live Server
  const port = window.location.port;
  const isLiveServer = port === '5500' || 
                       port === '3001' || 
                       port === '5501' ||
                       (window.location.hostname === '127.0.0.1' && port !== '3000' && port !== '');
  
  if (!isLiveServer) {
    // Se não for Live Server, não precisa ajustar nada (backend já serve corretamente)
    return;
  }
  
  // Função para ajustar um caminho
  function ajustarCaminho(caminho) {
    if (!caminho || typeof caminho !== 'string') return caminho;
    if (caminho.startsWith('http://') || caminho.startsWith('https://')) return caminho;
    if (caminho.startsWith('/css/')) return caminho.replace('/css/', '../public/css/');
    if (caminho.startsWith('/js/')) return caminho.replace('/js/', '../public/js/');
    if (caminho.startsWith('/imagens/')) return caminho.replace('/imagens/', '../public/imagens/');
    if (caminho.startsWith('/config/')) return caminho.replace('/config/', '../config/');
    if (caminho.startsWith('/services/')) return caminho.replace('/services/', '../services/');
    return caminho;
  }
  
  // Função para ajustar caminhos quando o DOM estiver pronto
  function ajustarTodosCaminhos() {
    // Ajusta todos os links de CSS
    document.querySelectorAll('link[rel="stylesheet"][href^="/"]').forEach(link => {
      const novoHref = ajustarCaminho(link.getAttribute('href'));
      if (novoHref !== link.getAttribute('href')) {
        link.setAttribute('href', novoHref);
      }
    });
    
    // Ajusta todos os scripts
    document.querySelectorAll('script[src^="/"]').forEach(script => {
      const novoSrc = ajustarCaminho(script.getAttribute('src'));
      if (novoSrc !== script.getAttribute('src')) {
        script.setAttribute('src', novoSrc);
      }
    });
    
    // Ajusta todas as imagens
    document.querySelectorAll('img[src^="/"]').forEach(img => {
      const novoSrc = ajustarCaminho(img.getAttribute('src'));
      if (novoSrc !== img.getAttribute('src')) {
        img.setAttribute('src', novoSrc);
      }
    });
  }
  
  // Executa imediatamente se o DOM já estiver carregado
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', ajustarTodosCaminhos);
  } else {
    ajustarTodosCaminhos();
  }
  
  // Ajusta caminhos que já existem no head
  ajustarTodosCaminhos();
})();