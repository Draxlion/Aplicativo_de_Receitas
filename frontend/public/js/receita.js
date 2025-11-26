import { getReceitaById, getReceitaPorTitulo } from '../../services/receitaService.js';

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

// Mapeamento de receitas hardcoded para imagens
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
    'Frango Assado com Ervas': '/imagens/frango.jpg',
    
    // Novas receitas do banco de dados
    'Macarrão à Carbonara': '/imagens/carbonara.jpg',
    'Frango ao Molho de Tomate com Queijo': '/imagens/frango.jpg',
    'Omelete com Tomate e Queijo': '/imagens/icon.png',
    'Lasanha de Frango': '/imagens/lasanhaFrango.jpg',
    'Frango Grelhado com Molho de Tomate': '/imagens/frango.jpg',
    'Macarrão com Frango e Queijo': '/imagens/frango.jpg',
    'Frittata de Tomate e Queijo': '/imagens/icon.png',
    'Risoto Cremoso de Frango com Batata e Requeijão': '/imagens/risotoVegetariano.png',
    
    // Receitas Vegetarianas
    'Risoto Vegetariano com Legumes': '/imagens/risotoVegetariano.png',
    'Salada Mediterrânea Vegetariana': '/imagens/saladaCaesar.jpg',
    'Omelete Vegetariano com Legumes': '/imagens/icon.png',
    'Torta de Legumes Assada': '/imagens/icon.png',
    
    // Receitas Veganas
    'Salada de Quinoa Vegana': '/imagens/saladaCaesar.jpg',
    'Curry de Legumes Vegano': '/imagens/icon.png',
    'Hambúrguer de Grão-de-bico Vegano': '/imagens/hamburguer.jpg',
    'Bowl Vegano de Abóbora e Quinoa': '/imagens/bowlAcai.jpg',
    
    // Receitas Sem Glúten
    'Salmão Grelhado com Quinoa': '/imagens/salmãoGrelhado.jpg',
    'Frango com Batata Doce Assada': '/imagens/frango.jpg',
    'Salada Caesar Sem Glúten': '/imagens/saladaCaesar.jpg',
    'Risoto de Legumes Sem Glúten': '/imagens/risotoVegetariano.png'
};

// Mapeamento de receitas para notas (avaliação)
const receitasNotas = {
    'Bowl de Açaí Nutritivo': '⭐ 4.8',
    'Burger Artesanal': '⭐ 4.7',
    'Filé de Salmão Grelhado': '⭐ 5.0',
    'Salmão Grelhado com Vegetais': '⭐ 5.0',
    'Risoto Vegetariano': '⭐ 4.3'
};

// Mapeamento completo de receitas hardcoded com todos os dados
const receitasCompletas = {
    'Bowl de Açaí Nutritivo': {
        titulo: 'Bowl de Açaí Nutritivo',
        descricao: 'Um bowl delicioso e nutritivo de açaí, perfeito para começar o dia com energia. Rico em antioxidantes e super refrescante!',
        tempo_preparo: 10,
        tipo: 'bebida',
        restricao: 'vegano',
        ingredientes: ['açaí congelado', 'banana', 'granola', 'mel', 'frutas frescas', 'leite de coco']
    },
    'Burger Artesanal': {
        titulo: 'Burger Artesanal',
        descricao: 'Um hambúrguer artesanal suculento e saboroso, feito com ingredientes selecionados. A combinação perfeita de texturas e sabores!',
        tempo_preparo: 15,
        tipo: 'prato principal',
        restricao: 'nenhuma',
        ingredientes: ['carne moída', 'pão de hambúrguer', 'queijo', 'alface', 'tomate', 'cebola', 'picles', 'molho especial']
    },
    'Filé de Salmão Grelhado': {
        titulo: 'Filé de Salmão Grelhado',
        descricao: 'Salmão grelhado no ponto perfeito, macio por dentro e dourado por fora. Uma receita elegante e cheia de sabor!',
        tempo_preparo: 20,
        tipo: 'prato principal',
        restricao: 'nenhuma',
        ingredientes: ['filé de salmão', 'limão', 'alho', 'alecrim', 'azeite', 'sal', 'pimenta', 'vegetais grelhados']
    },
    'Risoto Vegetariano': {
        titulo: 'Risoto Vegetariano',
        descricao: 'Um risoto cremoso e reconfortante, preparado com arroz arbóreo e ingredientes vegetais frescos. Uma explosão de sabores!',
        tempo_preparo: 35,
        tipo: 'prato principal',
        restricao: 'vegetariano',
        ingredientes: ['arroz arbóreo', 'caldo de legumes', 'cebola', 'alho', 'cogumelos', 'queijo parmesão', 'vinho branco', 'manteiga']
    }
};

// Função para formatar tipo de receita
function formatarTipo(tipo) {
    const tipos = {
        'prato principal': 'Prato Principal',
        'sobremesa': 'Sobremesa',
        'salada': 'Salada',
        'bebida': 'Bebida'
    };
    return tipos[tipo] || tipo;
}

// Função para formatar restrição
function formatarRestricao(restricao) {
    const restricoes = {
        'nenhuma': 'Nenhuma',
        'sem glúten': 'Sem Glúten',
        'sem lactose': 'Sem Lactose',
        'vegetariano': 'Vegetariano',
        'vegano': 'Vegano'
    };
    return restricoes[restricao] || restricao;
}

// Função para formatar tempo
function formatarTempo(tempo) {
    if (tempo === null || tempo === undefined || tempo === '') return 'Não informado';
    return `${tempo} min`;
}

// Função para obter imagem da receita
function obterImagemReceita(titulo) {
    if (!titulo) return ajustarCaminhoImagem('/imagens/icon.png');
    
    let caminhoImagem = '/imagens/icon.png'; // Default
    
    // Normaliza o título para comparação (remove acentos, converte para lowercase)
    function normalize(s) {
        return (s || "")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase();
    }
    
    const tituloLower = normalize(titulo);
    
    // Tenta encontrar correspondência exata (case-insensitive)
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

// Função para obter nota da receita
function obterNotaReceita(titulo) {
    return receitasNotas[titulo] || '⭐ 4.5';
}

// Função para exibir receita
function exibirReceita(receita) {
    const container = document.getElementById('receita-container');
    const loading = document.getElementById('loading');
    
    loading.style.display = 'none';
    container.style.display = 'block';

    // Verificar se há dados completos no mapeamento e usar se disponível
    const receitaCompleta = receitasCompletas[receita.titulo];
    const receitaParaExibir = receitaCompleta ? { ...receita, ...receitaCompleta } : receita;

    // Preencher dados da receita
    document.getElementById('receita-titulo').textContent = receitaParaExibir.titulo;
    document.getElementById('receita-descricao-texto').textContent = receitaParaExibir.descricao || 'Receita deliciosa para você preparar!';
    document.getElementById('receita-tempo').textContent = formatarTempo(receitaParaExibir.tempo_preparo);
    document.getElementById('receita-tempo-info').textContent = formatarTempo(receitaParaExibir.tempo_preparo);
    document.getElementById('receita-tipo').textContent = formatarTipo(receitaParaExibir.tipo);
    document.getElementById('receita-tipo-info').textContent = formatarTipo(receitaParaExibir.tipo);
    document.getElementById('receita-restricao').textContent = formatarRestricao(receitaParaExibir.restricao);
    document.getElementById('receita-nota').textContent = obterNotaReceita(receitaParaExibir.titulo);

    // Imagem
    const imagem = document.getElementById('receita-imagem');
    imagem.src = obterImagemReceita(receita.titulo);
    imagem.alt = receita.titulo;

    // Ingredientes - usar ingredientes da receita completa se disponível
    const ingredientesLista = document.getElementById('receita-ingredientes');
    ingredientesLista.innerHTML = '';
    
    let ingredientesParaExibir = receitaParaExibir.ingredientes || receita.ingredientes;
    
    if (ingredientesParaExibir && ingredientesParaExibir.length > 0) {
        ingredientesParaExibir.forEach(ingrediente => {
            const li = document.createElement('li');
            li.textContent = ingrediente;
            ingredientesLista.appendChild(li);
        });
    } else {
        const li = document.createElement('li');
        li.textContent = 'Ingredientes não disponíveis';
        li.style.color = '#999';
        ingredientesLista.appendChild(li);
    }
}

// Função para exibir erro
function exibirErro(mensagem) {
    const container = document.getElementById('receita-container');
    const loading = document.getElementById('loading');
    const erro = document.getElementById('erro-container');
    
    loading.style.display = 'none';
    container.style.display = 'none';
    erro.style.display = 'block';
    
    document.getElementById('erro-texto').textContent = mensagem;
}

// Função para criar receita mock quando não encontrada no banco
function criarReceitaMock(titulo, tempo, tipo, categoria) {
    // Verificar se existe uma receita completa cadastrada
    if (receitasCompletas[titulo]) {
        return {
            receita_id: null,
            ...receitasCompletas[titulo]
        };
    }

    // Se não encontrar, criar uma receita básica
    // Tentar extrair informações do título da tela inicial
    let tempoExtraido = tempo;
    let tipoExtraido = tipo || 'prato principal';
    let restricaoExtraida = 'nenhuma';
    let ingredientes = [];

    // Mapear informações baseadas no título se conhecido
    if (titulo.includes('Açaí') || titulo.includes('Bowl')) {
        tempoExtraido = 10;
        tipoExtraido = 'bebida';
        restricaoExtraida = 'vegano';
        ingredientes = ['açaí congelado', 'banana', 'granola', 'mel', 'frutas frescas'];
    } else if (titulo.includes('Burger') || titulo.includes('Hambúrguer')) {
        tempoExtraido = 15;
        tipoExtraido = 'prato principal';
        ingredientes = ['carne moída', 'pão de hambúrguer', 'queijo', 'alface', 'tomate'];
    } else if (titulo.includes('Salmão')) {
        tempoExtraido = 20;
        tipoExtraido = 'prato principal';
        ingredientes = ['filé de salmão', 'limão', 'alho', 'azeite', 'vegetais'];
    } else if (titulo.includes('Risoto') || titulo.includes('Risotto')) {
        tempoExtraido = 35;
        tipoExtraido = 'prato principal';
        restricaoExtraida = 'vegetariano';
        ingredientes = ['arroz arbóreo', 'caldo de legumes', 'cogumelos', 'queijo parmesão'];
    }

    return {
        receita_id: null,
        titulo: titulo,
        descricao: `Receita deliciosa de ${titulo}. Uma receita tradicional e saborosa que vai encantar seu paladar.`,
        tempo_preparo: tempoExtraido || tempo,
        tipo: tipoExtraido,
        restricao: restricaoExtraida,
        ingredientes: ingredientes
    };
}

// Função para carregar receita
async function carregarReceita() {
    const urlParams = new URLSearchParams(window.location.search);
    const receitaId = urlParams.get('id');
    const receitaTitulo = urlParams.get('titulo');

    try {
        let receita = null;

        if (receitaId) {
            // Buscar por ID
            receita = await getReceitaById(parseInt(receitaId, 10));
        } else if (receitaTitulo) {
            // Primeiro verificar se a receita está no mapeamento completo (receitas hardcoded)
            if (receitasCompletas[receitaTitulo]) {
                receita = {
                    receita_id: null,
                    ...receitasCompletas[receitaTitulo]
                };
            } else {
                // Se não encontrar no mapeamento, tentar buscar no banco
                try {
                    receita = await getReceitaPorTitulo(receitaTitulo);
                } catch (error) {
                    // Se não encontrar no banco, criar receita mock
                    const tempoMatch = receitaTitulo.match(/(\d+)\s*min/i);
                    const tempo = tempoMatch ? parseInt(tempoMatch[1]) : null;
                    receita = criarReceitaMock(receitaTitulo, tempo, null, null);
                }
            }
        } else {
            exibirErro('Nenhuma receita especificada.');
            return;
        }

        if (receita) {
            exibirReceita(receita);
        } else {
            exibirErro('Receita não encontrada.');
        }
    } catch (error) {
        console.error('Erro ao carregar receita:', error);
        
        // Tentar criar receita mock com título
        if (receitaTitulo) {
            // Primeiro verificar se está no mapeamento completo
            if (receitasCompletas[receitaTitulo]) {
                const receitaMock = {
                    receita_id: null,
                    ...receitasCompletas[receitaTitulo]
                };
                exibirReceita(receitaMock);
            } else {
                const tempoMatch = receitaTitulo.match(/(\d+)\s*min/i);
                const tempo = tempoMatch ? parseInt(tempoMatch[1]) : null;
                const receitaMock = criarReceitaMock(receitaTitulo, tempo, null, null);
                exibirReceita(receitaMock);
            }
        } else {
            exibirErro('Erro ao carregar a receita. Tente novamente.');
        }
    }

    // Botão de favoritar
    const btnFavorito = document.getElementById('btn-favorito');
    btnFavorito.addEventListener('click', () => {
        btnFavorito.classList.toggle('favoritado');
        const icon = btnFavorito.querySelector('i');
        if (btnFavorito.classList.contains('favoritado')) {
            icon.classList.remove('far');
            icon.classList.add('fas');
            alert('Receita favoritada! ❤️');
        } else {
            icon.classList.remove('fas');
            icon.classList.add('far');
        }
    });

    // Botão de compartilhar
    const btnCompartilhar = document.getElementById('btn-compartilhar');
    btnCompartilhar.addEventListener('click', () => {
        if (navigator.share) {
            navigator.share({
                title: document.getElementById('receita-titulo').textContent,
                text: `Confira esta receita: ${document.getElementById('receita-titulo').textContent}`,
                url: window.location.href
            }).catch(err => console.log('Erro ao compartilhar:', err));
        } else {
            // Fallback: copiar URL
            navigator.clipboard.writeText(window.location.href);
            alert('Link copiado para a área de transferência! 📋');
        }
    });
}

// Executa quando o DOM estiver pronto ou imediatamente se já estiver pronto
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', carregarReceita);
} else {
  // DOM já está pronto, executa imediatamente
  carregarReceita();
}

