// Função para carregar dados do usuário logado
function carregarDadosUsuario() {
  const usuarioLogado = localStorage.getItem('usuarioLogado');
  
  if (usuarioLogado) {
    try {
      const usuario = JSON.parse(usuarioLogado);
      const nomeUsuario = usuario.nome || 'Usuário';
      
      // Atualiza o nome no header da tela inicial
      const headerNome = document.querySelector('header h1');
      if (headerNome) {
        headerNome.textContent = `Olá, ${nomeUsuario}! 👋`;
      }
    } catch (error) {
      console.error('Erro ao carregar dados do usuário:', error);
    }
  } else {
    // Se não houver usuário logado, redireciona para login
    window.location.href = '/index.html';
  }
}

// Executa quando o DOM estiver pronto ou imediatamente se já estiver pronto
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', carregarDadosUsuario);
} else {
  // DOM já está pronto, executa imediatamente
  carregarDadosUsuario();
}
