import { searchReceitas } from '../../services/receitaService.js';

// ==================== CONSTANTES E ELEMENTOS ====================
const btnIngredientes = document.querySelector(".botoes");
const contCentro = document.querySelector(".centro");
const divTxtBtn = document.querySelector(".txtEbtn");
const contEscondido = document.querySelector("#conteudoEscondido");
const listaResultados = document.querySelector("#listaResultados");

// Função para ajustar caminho de imagem baseado no ambiente
function ajustarCaminhoImagem(caminho) {
  if (!caminho) return '/imagens/icon.png';
  if (caminho.startsWith('http')) return caminho;
  
  const port = window.location.port;
  const isLiveServer = port === '5500' || port === '3001' || port === '5501' || 
                       (window.location.hostname === '127.0.0.1' && port !== '3000' && port !== '');
  
  if (isLiveServer && caminho.startsWith('/imagens/')) {
    return caminho.replace('/imagens/', '../public/imagens/');
  }
  
  return caminho;
}

// Mapeamento de receitas para imagens (fallback)
const receitasImagens = {
  // Receitas originais
  'Bowl de Açaí Nutritivo': '/imagens/bowlAcai.jpg',
  'Burger Artesanal': '/imagens/hamburguer.jpg',
  'Filé de Salmão Grelhado': '/imagens/salmãoGrelhado.jpg',
  'Salmão Grelhado com Vegetais': '/imagens/salmãoGrelhado.jpg',
  'Risoto Vegetariano': '/imagens/risotoVegetariano.png',
  'Salada Caesar Tradicional': '/imagens/saladaCaesar.jpg',
  'Risotto de Cogumelos': '/imagens/risotoCogumelo.png',
  'Smoothie Verde Detox': '/imagens/sucoDetox.jpg',
  'Frango Assado com Ervas': '/imagens/frango-assado-com-manteiga-e-ervas-2.jpeg',
  
  // Novas receitas do banco de dados
  'Macarrão à Carbonara': '/imagens/carbonara.jpg',
  'Frango ao Molho de Tomate com Queijo': '/imagens/frango-molho-vermelho-720x405.jpeg',
  'Omelete com Tomate e Queijo': '/imagens/SUPERAPETITE-2-14-02-23-780x470.jpg',
  'Lasanha de Frango': '/imagens/images.jpeg',
  'Frango Grelhado com Molho de Tomate': '/imagens/frangogrelhado.jpeg',
  'Macarrão com Frango e Queijo': '/imagens/macarrao-com-frango.jpg',
  'Frittata de Tomate e Queijo': '/imagens/recipeshandler.webp',
  'Risoto Cremoso de Frango com Batata e Requeijão': '/imagens/risotoVegetariano.png',
  
  // Receitas Vegetarianas
  'Risoto Vegetariano com Legumes': '/imagens/risotoVegetariano.png',
  'Salada Mediterrânea Vegetariana': '/imagens/saladaCaesar.jpg',
  'Omelete Vegetariano com Legumes': '/imagens/Omelete-vegano-de-legumes.webp',
  'Torta de Legumes Assada': '/imagens/thumbnail-torta-de-legumes.webp',
  
  // Receitas Veganas
  'Salada de Quinoa Vegana': '/imagens/saladaCaesar.jpg',
  'Curry de Legumes Vegano': '/imagens/bk-1938-ayu2807-1.webp',
  'Hambúrguer de Grão-de-bico Vegano': '/imagens/hamburguer.jpg',
  'Bowl Vegano de Abóbora e Quinoa': '/imagens/bowlAcai.jpg',
  
  // Receitas Sem Glúten
  'Salmão Grelhado com Quinoa': '/imagens/salmãoGrelhado.jpg',
  'Frango com Batata Doce Assada': '/imagens/frango.jpg',
  'Salada Caesar Sem Glúten': '/imagens/saladaCaesar.jpg',
  'Risoto de Legumes Sem Glúten': '/imagens/risotoVegetariano.png'
};

// ==================== FUNÇÕES AUXILIARES ====================
function normalize(s) {
  return (s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function obterImagemReceita(titulo) {
  if (!titulo) return ajustarCaminhoImagem('/imagens/icon.png');
  
  let caminhoImagem = '/imagens/icon.png'; // Default
  
  // Tenta encontrar correspondência exata (case-insensitive)
  const tituloLower = normalize(titulo);
  for (const [key, img] of Object.entries(receitasImagens)) {
    if (normalize(key) === tituloLower) {
      caminhoImagem = img;
      return ajustarCaminhoImagem(caminhoImagem);
    }
  }
  
  // Tenta correspondência parcial por palavras-chave
  const palavras = tituloLower.split(/\s+/);
  for (const [key, img] of Object.entries(receitasImagens)) {
    const keyLower = normalize(key);
    // Verifica se alguma palavra principal está presente
    if (palavras.some(p => keyLower.includes(p) && p.length > 3)) {
      caminhoImagem = img;
      return ajustarCaminhoImagem(caminhoImagem);
    }
    if (tituloLower.includes(keyLower) || keyLower.includes(tituloLower)) {
      caminhoImagem = img;
      return ajustarCaminhoImagem(caminhoImagem);
    }
  }
  
  // Fallback: tenta encontrar por ingrediente principal
  if (tituloLower.includes('frango')) caminhoImagem = '/imagens/frango.jpg';
  else if (tituloLower.includes('carbonara') || tituloLower.includes('macarrão') || tituloLower.includes('massa')) caminhoImagem = '/imagens/carbonara.jpg';
  else if (tituloLower.includes('risoto') || tituloLower.includes('risotto')) caminhoImagem = '/imagens/risotoVegetariano.png';
  else if (tituloLower.includes('salmão')) caminhoImagem = '/imagens/salmãoGrelhado.jpg';
  else if (tituloLower.includes('salada')) caminhoImagem = '/imagens/saladaCaesar.jpg';
  else if (tituloLower.includes('smoothie') || tituloLower.includes('suco')) caminhoImagem = '/imagens/sucoDetox.jpg';
  else if (tituloLower.includes('açaí') || tituloLower.includes('bowl')) caminhoImagem = '/imagens/bowlAcai.jpg';
  else if (tituloLower.includes('vegetariano') || tituloLower.includes('vegetariana')) caminhoImagem = '/imagens/risotoVegetariano.png';
  else if (tituloLower.includes('vegano') || tituloLower.includes('vegana')) caminhoImagem = '/imagens/saladaCaesar.jpg';
  else if (tituloLower.includes('sem glúten') || tituloLower.includes('sem gluten')) caminhoImagem = '/imagens/icon.png';
  else if (tituloLower.includes('quinoa')) caminhoImagem = '/imagens/saladaCaesar.jpg';
  else if (tituloLower.includes('hambúrguer') || tituloLower.includes('hamburguer')) caminhoImagem = '/imagens/hamburguer.jpg';
  
  return ajustarCaminhoImagem(caminhoImagem);
}

function calcularMatchScore(ingredientesReceita, ingredientesBusca) {
  if (!ingredientesBusca || ingredientesBusca.length === 0) return 100;
  
  const receitaIng = ingredientesReceita.map(i => normalize(i));
  const buscaIng = ingredientesBusca.map(i => normalize(i));
  
  let matches = 0;
  buscaIng.forEach(buscarIng => {
    const encontrado = receitaIng.some(receitaIng => {
      return receitaIng.includes(buscarIng) || buscarIng.includes(receitaIng);
    });
    if (encontrado) matches++;
  });
  
  return Math.round((matches / buscaIng.length) * 100);
}

// ==================== RENDERIZAÇÃO DE RECEITAS ====================
function renderizarReceitas(receitas, query = '') {
  const container = listaResultados;
  const buscaIng = query ? query.split(/[,\s]+/).map(s => s.trim()).filter(Boolean) : [];
  
  if (!container) return;
  
  // Limpa o container
  container.innerHTML = '';
  
  // Oculta receitas hardcoded e mostra área de resultados
  if (contEscondido) {
    contEscondido.classList.add('hide');
    contEscondido.style.display = 'none'; // Garante que está oculto
  }
  if (contCentro) contCentro.classList.add('hide');
  if (btnIngredientes) btnIngredientes.classList.add('hide');
  
  if (divTxtBtn) {
    divTxtBtn.classList.remove('hide');
    const p = divTxtBtn.querySelector('p');
    if (p) {
      p.innerHTML = `<b>Receitas encontradas (${receitas.length})</b>`;
    }
  }
  
  container.classList.remove('hide');
  
  if (receitas.length === 0) {
    container.innerHTML = `
      <div style="text-align: center; padding: 40px 20px;">
        <img src="/imagens/lupa.png" alt="Busca" style="width: 80px; opacity: 0.3; margin-bottom: 16px;" />
        <p><b>Nenhuma receita encontrada</b></p>
        <p>Tente buscar com outros termos ou ingredientes.</p>
      </div>
    `;
    return;
  }
  
  // Remove receitas duplicadas baseado no título
  const receitasUnicas = [];
  const titulosVistos = new Set();
  
  receitas.forEach(receita => {
    const tituloNormalizado = normalize(receita.titulo || '');
    if (!titulosVistos.has(tituloNormalizado)) {
      titulosVistos.add(tituloNormalizado);
      receitasUnicas.push(receita);
    }
  });
  
  // Renderiza cada receita única
  receitasUnicas.forEach(receita => {
    const matchScore = calcularMatchScore(receita.ingredientes || [], buscaIng);
    const imagem = obterImagemReceita(receita.titulo);
    const tempo = receita.tempo_preparo ? `${receita.tempo_preparo} min` : 'N/A';
    const nota = '4.5'; // Default, pode ser adicionado ao banco depois
    const porcoes = '4'; // Default
    
    const ingredientesHTML = (receita.ingredientes || [])
      .slice(0, 4)
      .map(ing => `<span class="ingrediente">${ing}</span>`)
      .join('');
    
    const ingredientesExtras = receita.ingredientes && receita.ingredientes.length > 4 
      ? `<span class="ingrediente">+${receita.ingredientes.length - 4}</span>` 
      : '';
    
    const receitaCard = document.createElement('div');
    receitaCard.className = 'receitasEnc';
    receitaCard.style.cursor = 'pointer';
    receitaCard.innerHTML = `
      <img src="${imagem}" alt="${receita.titulo}" />
      <div class="info">
        <h3>${receita.titulo}</h3>
        <div class="detalhes">
          <span><i class="fas fa-star"></i> ${nota}</span>
          <span><i class="fas fa-clock"></i> ${tempo}</span>
          <span><i class="fas fa-user"></i> ${porcoes}</span>
        </div>
        <div class="ingredientes">
          ${ingredientesHTML}
          ${ingredientesExtras}
        </div>
      </div>
      <div class="match">
        <p>${matchScore}% match</p>
      </div>
    `;
    
    // Adiciona evento de clique para redirecionar para a página da receita
    receitaCard.addEventListener('click', () => {
      const titulo = encodeURIComponent(receita.titulo);
      // Ajusta o caminho baseado no ambiente
      const port = window.location.port;
      const isLiveServer = port === '5500' || port === '3001' || port === '5501' || 
                           (window.location.hostname === '127.0.0.1' && port !== '3000' && port !== '');
      const basePath = isLiveServer ? '../views/receita.html' : '/receita.html';
      window.location.href = `${basePath}?titulo=${titulo}`;
    });
    
    container.appendChild(receitaCard);
  });
  
  // Atualiza o contador com receitas únicas
  if (divTxtBtn) {
    const p = divTxtBtn.querySelector('p');
    if (p) {
      p.innerHTML = `<b>Receitas encontradas (${receitasUnicas.length})</b>`;
    }
  }
}

// ==================== BUSCA NO BACKEND ====================
async function buscarReceitasBackend(query, filters = {}) {
  try {
    showResultsArea();
    
    // A busca sempre acontece aqui, pois a validação já foi feita em executarBusca
    
    // Prepara filtros para a API
    const params = {
      q: query || '',
      tempoMax: filters.tempoMax,
      tipo: filters.tipo,
      restricao: filters.restricao,
      ingredientes: filters.ingredientes || []
    };
    
    // Remove parâmetros vazios
    if (!params.q) delete params.q;
    if (!params.tempoMax) delete params.tempoMax;
    if (!params.tipo) delete params.tipo;
    if (!params.restricao) delete params.restricao;
    if (!params.ingredientes || params.ingredientes.length === 0) delete params.ingredientes;
    
    console.log('Buscando receitas com parâmetros:', params);
    
    const receitas = await searchReceitas(params);
    
    console.log('Receitas retornadas:', receitas);
    
    // Garante que receitas seja um array
    const receitasArray = Array.isArray(receitas) ? receitas : (receitas?.receitas || []);
    
    // Remove duplicatas antes de renderizar (proteção extra)
    const receitasUnicas = receitasArray.filter((receita, index, self) =>
      index === self.findIndex(r => normalize(r.titulo || '') === normalize(receita.titulo || ''))
    );
    
    console.log(`Total receitas: ${receitasArray.length}, Únicas: ${receitasUnicas.length}`);
    
    // Renderiza as receitas encontradas
    renderizarReceitas(receitasUnicas, query);
    
  } catch (error) {
    console.error('Erro ao buscar receitas:', error);
    
    // Mostra mensagem de erro com detalhes
    if (listaResultados) {
      listaResultados.innerHTML = `
        <div style="text-align: center; padding: 40px 20px; color: #d43800;">
          <p><b>Erro ao buscar receitas</b></p>
          <p>${error.message || 'Tente novamente mais tarde.'}</p>
          <p style="font-size: 12px; margin-top: 10px;">Verifique se o servidor está rodando.</p>
        </div>
      `;
      listaResultados.classList.remove('hide');
    }
  }
}

function showResultsArea() {
  if (contCentro) contCentro.classList.add("hide");
  if (btnIngredientes) btnIngredientes.classList.add("hide");
  if (divTxtBtn) divTxtBtn.classList.remove("hide");
}

// ==================== INTEGRAÇÃO COM FILTROS ====================
(function () {
  const $ = (sel) => document.querySelector(sel);
  const pick = (...sels) => sels.map($).find(Boolean);

  const input = $("#buscarReceita");
  const btnsPop = document.querySelectorAll(".botoes button");

  // IDs/classe que batem com html
  const btnFiltros = pick("#btnFiltros", ".btn-filtros", "[data-open-filtros]");
  const painel = pick("#filtrosPainel", ".filtros-painel", "#offcanvasFiltros");
  const overlay = pick("#filtrosOverlay", ".filtros-overlay", ".overlay-filtros");
  const fechar = pick("#fecharFiltros", ".fp-close", "[data-close-filtros]");
  const selTipo = pick("#filtroTipo", ".filtro-tipo");
  const selRestricao = pick("#filtroRestricao", ".filtro-restricao");
  const inpTempoMax = pick("#filtroTempo", ".filtro-tempo");
  const inpIngredientes = pick("#filtroIngredientes", ".filtro-ingredientes");
  const btnAplicar = pick("#aplicarFiltros", "[data-apply-filtros]");
  const btnLimpar = pick("#limparFiltros", "[data-clear-filtros]");

  // Mapeamento de valores do HTML para valores do banco de dados
  const mapeamentoTipo = {
    'Café da Manhã': 'bebida',
    'Almoço': 'prato principal',
    'Lanche Rápido': 'prato principal',
    'Principal': 'prato principal',
    'Sobremesa': 'sobremesa',
    'Salada': 'salada'
  };

  const mapeamentoRestricao = {
    'Nenhuma': 'nenhuma',
    'Sem glúten': 'sem glúten',
    'Sem gluten': 'sem glúten', // Fallback para caso não tenha acento
    'Sem lactose': 'sem lactose',
    'Vegetariano': 'vegetariano',
    'Vegano': 'vegano'
  };

  function readFilters() {
    const tipoRaw = (selTipo?.value || "").trim();
    const tipo = mapeamentoTipo[tipoRaw] || tipoRaw || "";
    
    const restricaoRaw = (selRestricao?.value || "").trim();
    let restricao = mapeamentoRestricao[restricaoRaw] || restricaoRaw || "";
    
    // Garante que a restrição está no formato correto (lowercase e com acento)
    if (restricao) {
      restricao = restricao.toLowerCase().trim();
      // Normaliza variações comuns
      if (restricao === 'sem gluten' || restricao === 'sem glutem') {
        restricao = 'sem glúten';
      }
    }
    
    const tempoMaxRaw = (inpTempoMax?.value || "").trim();
    const tempoMax = tempoMaxRaw !== "" && !Number.isNaN(Number(tempoMaxRaw))
      ? Number(tempoMaxRaw) : undefined;

    let ingredientes = [];
    const ingRaw = (inpIngredientes?.value || "").trim();
    if (ingRaw) {
      ingredientes = ingRaw.split(",").map(s => s.trim()).filter(Boolean);
    }
    
    console.log('Filtros lidos:', { tipoRaw, tipo, restricaoRaw, restricao, tempoMax, ingredientes });
    
    return { tipo, restricao, tempoMax, ingredientes };
  }

  function debounce(fn, ms) {
    let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
  }

  // Função principal de busca
  async function executarBusca() {
    const query = (input?.value || "").trim();
    const filters = readFilters();
    
    // Se a query está vazia e não há filtros, não busca nada
    if (!query && (!filters.ingredientes || filters.ingredientes.length === 0) && 
        !filters.tipo && !filters.restricao && !filters.tempoMax) {
      // Volta ao estado inicial
      if (contCentro) contCentro.classList.remove('hide');
      if (btnIngredientes) btnIngredientes.classList.remove('hide');
      if (listaResultados) listaResultados.classList.add('hide');
      if (divTxtBtn) divTxtBtn.classList.add('hide');
      if (contEscondido) contEscondido.classList.add('hide');
      return;
    }
    
    // Se há query mas também há ingredientes nos filtros, remove a query dos ingredientes
    // para evitar busca dupla
    const filtersAjustados = { ...filters };
    if (query && filters.ingredientes && filters.ingredientes.length > 0) {
      // Se a query pode ser um ingrediente, adiciona aos ingredientes e remove da query
      // Caso contrário, mantém a query separada
      console.log('Query e ingredientes detectados - combinando busca');
    }
    
    await buscarReceitasBackend(query, filtersAjustados);
  }

  // ----- Busca por texto -----
  if (input) {
    input.addEventListener("input", debounce(async () => {
      await executarBusca();
    }, 300));
    
    // Permite busca ao pressionar Enter
    input.addEventListener("keypress", async (e) => {
      if (e.key === "Enter") {
        await executarBusca();
      }
    });
  }

  // ----- Ingredientes populares -----
  btnsPop.forEach(btn => {
    btn.addEventListener("click", async (ev) => {
      ev.stopPropagation(); 
      const txt = btn.textContent.trim();
      if (input) input.value = txt;
      await executarBusca();
    });
  });

  // ======= Abrir/fechar painel =======
  function openFilters() {
    if (!painel || !overlay) return;

    painel.classList.remove("hide");
    overlay.classList.remove("hide");

    const cs = getComputedStyle(painel);
    if (cs.position === "static") {
      painel.dataset._inline_position_fix = "1";
      Object.assign(painel.style, {
        position: "fixed",
        top: "0",
        right: "0",
        height: "100vh",
        width: "min(92vw, 420px)",
        maxWidth: "100%",
        background: "#fff",
        zIndex: "1001",
        overflowY: "auto",
        boxShadow: "-12px 0 24px rgba(0,0,0,.18)",
        padding: "16px"
      });
    }
    Object.assign(overlay.style, {
      position: "fixed",
      inset: "0",
      background: "rgba(0,0,0,.45)",
      backdropFilter: "blur(1px)",
      zIndex: "1000",
      display: "block"
    });

    painel.classList.add("open");
    overlay.classList.add("open");
    painel.setAttribute("aria-hidden", "false");
  }

  function closeFilters() {
    if (!painel || !overlay) return;
    painel.classList.remove("open");
    overlay.classList.remove("open");
    painel.setAttribute("aria-hidden", "true");
    overlay.style.display = "none";

    painel.classList.add("hide");
    overlay.classList.add("hide");

    if (painel.dataset._inline_position_fix === "1") {
      painel.removeAttribute("style");
      delete painel.dataset._inline_position_fix;
    }
  }

  btnFiltros?.addEventListener("click", openFilters);
  fechar?.addEventListener("click", closeFilters);
  overlay?.addEventListener("click", closeFilters);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeFilters(); });

  // ----- Aplicar / Limpar -----
  btnAplicar?.addEventListener("click", async () => {
    console.log('Aplicando filtros...');
    await executarBusca();
    closeFilters();
  });

  btnLimpar?.addEventListener("click", async () => {
    console.log('Limpando filtros...');
    if (selTipo) selTipo.value = "";
    if (selRestricao) selRestricao.value = "";
    if (inpTempoMax) inpTempoMax.value = "";
    if (inpIngredientes) inpIngredientes.value = "";
    await executarBusca();
  });

  // Aplicar busca quando filtros mudam (se não houver botão aplicar)
  [selTipo, selRestricao, inpTempoMax, inpIngredientes].forEach(el => {
    el?.addEventListener("change", debounce(async () => {
      console.log('Filtro alterado, aplicando busca...');
      await executarBusca();
    }, 500));
  });
})();