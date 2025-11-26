// Função para inicializar filtros e display
function inicializarFiltrosLojas() {
  const divSupermercado2 = document.querySelector("#supermercado2");
  const divSupermercado3 = document.querySelector("#supermercado3");
  const divPadaria = document.querySelector("#padaria");
  const divPadaria2 = document.querySelector("#padaria2");
  const divPadaria3 = document.querySelector("#padaria3");
  const divAcougues = document.querySelector("#acougues");
  const divAcougues2 = document.querySelector("#acougues2");
  const divHorti = document.querySelector("#hortifruti");
  const btnTodos = document.querySelector("#btnTodos");
  const btnMercados = document.querySelector("#btnMercados");
  const btnPadarias = document.querySelector("#btnPadarias");
  const btnAcougues = document.querySelector("#btnAcougues");
  const btnHortifruti = document.querySelector("#btnHortifruti");

  if (!divSupermercado2 || !btnTodos) {
    console.error('Elementos da página de lojas não encontrados! Tentando novamente...');
    setTimeout(inicializarFiltrosLojas, 100);
    return;
  }

  // Remove a classe 'hide' para mostrar as lojas ao carregar
  divSupermercado2.classList.remove('hide');
  divSupermercado3.classList.remove('hide');
  divPadaria.classList.remove('hide');
  divPadaria2.classList.remove('hide');
  divPadaria3.classList.remove('hide');
  divAcougues.classList.remove('hide');
  divAcougues2.classList.remove('hide');
  divHorti.classList.remove('hide');
  
  // Garante que o botão "Todos" está ativo
  btnTodos.classList.add('ativo');
  btnTodos.classList.add('btnAtivo');


  btnTodos.addEventListener("click", () => {
    btnTodos.classList.add('btnAtivo');
    btnTodos.classList.add('ativo');
    btnMercados.classList.remove('btnAtivo');
    btnMercados.classList.remove('ativo');
    btnPadarias.classList.remove('btnAtivo');
    btnPadarias.classList.remove('ativo');
    btnAcougues.classList.remove('btnAtivo');
    btnAcougues.classList.remove('ativo');
    btnHortifruti.classList.remove('btnAtivo');
    btnHortifruti.classList.remove('ativo');

    // Remove hide de todas as lojas
    divSupermercado2.classList.remove('hide');
    divSupermercado3.classList.remove('hide');
    divPadaria.classList.remove('hide');
    divPadaria2.classList.remove('hide');
    divPadaria3.classList.remove('hide');
    divAcougues.classList.remove('hide');
    divAcougues2.classList.remove('hide');
    divHorti.classList.remove('hide');
  });

  btnMercados.addEventListener("click", () => {
    btnTodos.classList.remove('btnAtivo');
    btnTodos.classList.remove('ativo');
    btnMercados.classList.add('btnAtivo');
    btnMercados.classList.add('ativo');
    btnPadarias.classList.remove('btnAtivo');
    btnPadarias.classList.remove('ativo');
    btnAcougues.classList.remove('btnAtivo');
    btnAcougues.classList.remove('ativo');
    btnHortifruti.classList.remove('btnAtivo');
    btnHortifruti.classList.remove('ativo');

    // Mostra apenas supermercados
    divSupermercado2.classList.remove('hide');
    divSupermercado3.classList.remove('hide');
    divPadaria.classList.add('hide');
    divPadaria2.classList.add('hide');
    divPadaria3.classList.add('hide');
    divAcougues.classList.add('hide');
    divAcougues2.classList.add('hide');
    divHorti.classList.add('hide');
  });

  btnPadarias.addEventListener("click", () => {
    btnTodos.classList.remove('btnAtivo');
    btnTodos.classList.remove('ativo');
    btnMercados.classList.remove('btnAtivo');
    btnMercados.classList.remove('ativo');
    btnPadarias.classList.add('btnAtivo');
    btnPadarias.classList.add('ativo');
    btnAcougues.classList.remove('btnAtivo');
    btnAcougues.classList.remove('ativo');
    btnHortifruti.classList.remove('btnAtivo');
    btnHortifruti.classList.remove('ativo');

    // Mostra apenas padarias
    divSupermercado2.classList.add('hide');
    divSupermercado3.classList.add('hide');
    divPadaria.classList.remove('hide');
    divPadaria2.classList.remove('hide');
    divPadaria3.classList.remove('hide');
    divAcougues.classList.add('hide');
    divAcougues2.classList.add('hide');
    divHorti.classList.add('hide');
  });

  btnAcougues.addEventListener("click", () => {
    btnTodos.classList.remove('btnAtivo');
    btnTodos.classList.remove('ativo');
    btnMercados.classList.remove('btnAtivo');
    btnMercados.classList.remove('ativo');
    btnPadarias.classList.remove('btnAtivo');
    btnPadarias.classList.remove('ativo');
    btnAcougues.classList.add('btnAtivo');
    btnAcougues.classList.add('ativo');
    btnHortifruti.classList.remove('btnAtivo');
    btnHortifruti.classList.remove('ativo');

    // Mostra apenas açougues
    divSupermercado2.classList.add('hide');
    divSupermercado3.classList.add('hide');
    divPadaria.classList.add('hide');
    divPadaria2.classList.add('hide');
    divPadaria3.classList.add('hide');
    divAcougues.classList.remove('hide');
    divAcougues2.classList.remove('hide');
    divHorti.classList.add('hide');
  });

  btnHortifruti.addEventListener("click", () => {
    btnTodos.classList.remove('btnAtivo');
    btnTodos.classList.remove('ativo');
    btnMercados.classList.remove('btnAtivo');
    btnMercados.classList.remove('ativo');
    btnPadarias.classList.remove('btnAtivo');
    btnPadarias.classList.remove('ativo');
    btnAcougues.classList.remove('btnAtivo');
    btnAcougues.classList.remove('ativo');
    btnHortifruti.classList.add('btnAtivo');
    btnHortifruti.classList.add('ativo');

    // Mostra apenas hortifruti
    divSupermercado2.classList.add('hide');
    divSupermercado3.classList.add('hide');
    divPadaria.classList.add('hide');
    divPadaria2.classList.add('hide');
    divPadaria3.classList.add('hide');
    divAcougues.classList.add('hide');
    divAcougues2.classList.add('hide');
    divHorti.classList.remove('hide');
  });
}

// Função para abrir rotas
function abrirRota(endereco) {
  const url = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(endereco)}`;
  window.open(url, '_blank');
}

// Função para atualizar o mapa com base no endereço
function atualizarMapa(endereco) {
  const mapaIframe = document.getElementById('mapa-iframe');
  if (!mapaIframe || !endereco) return;

  // Usar o formato de busca do Google Maps Embed (sem necessidade de API key)
  const embedUrl = `https://www.google.com/maps?q=${encodeURIComponent(endereco)}&output=embed`;
  mapaIframe.src = embedUrl;
  
  // Scroll suave até o mapa
  setTimeout(() => {
    document.querySelector('.mapa-google').scrollIntoView({ 
      behavior: 'smooth', 
      block: 'start' 
    });
  }, 100);
}

// Executa filtros quando o DOM estiver pronto
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', inicializarFiltrosLojas);
} else {
  inicializarFiltrosLojas();
}

// Função para tornar todos os cards clicáveis
function inicializarCardsLojas() {
  const cards = document.querySelectorAll('.loja-card');
  
  if (cards.length === 0) {
    console.warn('Nenhum card de loja encontrado! Tentando novamente...');
    setTimeout(inicializarCardsLojas, 100);
    return;
  }
  
  console.log(`Encontrados ${cards.length} cards de lojas`);
  
  cards.forEach(card => {
    // Prevenir que os botões dentro do card acionem o clique do card
    const botoes = card.querySelectorAll('button');
    botoes.forEach(botao => {
      botao.addEventListener('click', (e) => {
        e.stopPropagation(); // Impede que o evento suba para o card
      });
    });

    // Adicionar evento de clique no card
    card.addEventListener('click', (e) => {
      // Só atualiza o mapa se não foi clicado em um botão
      if (e.target.tagName !== 'BUTTON' && !e.target.closest('button')) {
        // Tentar pegar o endereço do atributo data-endereco
        let endereco = card.getAttribute('data-endereco');
        
        console.log('Card clicado, endereço encontrado:', endereco);
        
        // Se não tiver data-endereco, tentar extrair do texto do card
        if (!endereco) {
          const enderecoElement = card.querySelector('.loja-info p');
          if (enderecoElement) {
            endereco = enderecoElement.textContent.trim();
            console.log('Endereço extraído do texto:', endereco);
          }
        }
        
        if (endereco) {
          console.log('Atualizando mapa com endereço:', endereco);
          atualizarMapa(endereco);
          
          // Adicionar efeito visual de seleção
          cards.forEach(c => c.classList.remove('selecionado'));
          card.classList.add('selecionado');
        } else {
          console.error('Endereço não encontrado para o card!');
        }
      }
    });
  });
}

// Executa quando o DOM estiver pronto ou imediatamente se já estiver pronto
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', inicializarCardsLojas);
} else {
  // DOM já está pronto, executa imediatamente
  inicializarCardsLojas();
}