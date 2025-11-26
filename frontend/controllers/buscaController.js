// --- Funções utilitárias --- //
function debounce(fn, ms) {
  let t;
  return (...a) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...a), ms);
  };
}

function normalize(s) {
  return (s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

// --- Elementos do DOM --- //
const input = document.getElementById('buscarReceita');
const lista = document.querySelector('#listaResultados');        
const sugestoes = document.querySelector('#listaSugestoes');   
const contador = document.querySelector('#contadorReceitas');

// --- Renderização de resultados --- //
function renderReceitas(receitas) {
  if (!lista) return;
  lista.innerHTML = '';

  if (!receitas || receitas.length === 0) {
    lista.innerHTML = '<p class="nenhum">Nenhuma receita encontrada.</p>';
    if (contador) contador.textContent = 'Receitas encontradas (0)';
    return;
  }

  receitas.forEach(r => {
    const li = document.createElement('li');
    li.className = 'cardReceita';
    li.innerHTML = `
      <h3>${r.titulo}</h3>
      <p>${r.descricao || ''}</p>
      <small>${r.tempo_preparo ? r.tempo_preparo + ' min' : ''} • ${r.tipo || ''} • ${r.restricao || 'nenhuma'}</small>
    `;
    lista.appendChild(li);
  });

  if (contador) contador.textContent = `Receitas encontradas (${receitas.length})`;
}

function renderSugestoes({ ingredientes = [], receitas = [] }) {
  if (!sugestoes) return;
  sugestoes.innerHTML = '';

  const todas = [
    ...receitas.map(t => ({ tipo: 'receita', termo: t })),
    ...ingredientes.map(t => ({ tipo: 'ingrediente', termo: t }))
  ];

  todas.forEach(s => {
    const li = document.createElement('li');
    li.textContent = s.termo;
    li.dataset.tipo = s.tipo;
    li.addEventListener('click', () => {
      input.value = s.termo;
      doSearch(s.termo);
      sugestoes.innerHTML = '';
    });
    sugestoes.appendChild(li);
  });
}

// --- Comunicação com backend --- //
async function searchReceitas({ q }) {
  try {
    const res = await fetch(`/api/receitas/search?q=${encodeURIComponent(q)}`);
    if (!res.ok) throw new Error('Erro HTTP ' + res.status);
    const data = await res.json();
    return data; // array direto
  } catch (e) {
    console.error('Erro ao buscar receitas:', e);
    return [];
  }
}

async function suggest(q) {
  try {
    const res = await fetch(`/api/receitas/suggest?q=${encodeURIComponent(q)}`);
    if (!res.ok) throw new Error('Erro HTTP ' + res.status);
    return await res.json();
  } catch (e) {
    console.error('Erro ao buscar sugestões:', e);
    return { ingredientes: [], receitas: [] };
  }
}

// --- Funções principais --- //
async function doSearch(q) {
  const receitas = await searchReceitas({ q });
  renderReceitas(receitas);
}

async function doSuggest(q) {
  const data = await suggest(q);
  renderSugestoes(data);
}

// --- Eventos --- //
if (input) {
  input.addEventListener('input', debounce(async (ev) => {
    const q = ev.target.value.trim();
    if (!q) {
      lista.innerHTML = '';
      if (sugestoes) sugestoes.innerHTML = '';
      if (contador) contador.textContent = 'Receitas encontradas (0)';
      return;
    }
    doSuggest(q);
    doSearch(q);
  }, 200));
}

document.querySelectorAll('[data-busca-rapida]').forEach(btn => {
  btn.addEventListener('click', () => {
    const termo = btn.getAttribute('data-busca-rapida');
    if (input) input.value = termo;
    doSearch(termo);
  });
});
