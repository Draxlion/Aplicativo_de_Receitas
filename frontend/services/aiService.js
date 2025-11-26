// ===================== SERVIÇO DE IA REAL - INTEGRAÇÃO COM OPENAI =====================

class AIService {
    constructor() {
        // Configuração padrão (fallback se não conseguir carregar a configuração)
        this.apiKey = 'YOUR_OPENAI_API_KEY_HERE';
        this.apiUrl = 'https://api.openai.com/v1/chat/completions';
        this.model = 'gpt-3.5-turbo';
        this.maxTokens = 1000;
        this.temperature = 0.7;
        
        // Contexto da última sugestão da IA
        this.lastSuggestionContext = null;
        
        // Armazena os últimos ingredientes detectados
        this.lastIngredients = null;
        
        // Armazena as últimas receitas sugeridas
        this.lastSuggestedRecipes = [];
        
        // Sistema de rotação de receitas por categoria (anti-repetição)
        this.lastRecipeByCategory = {
            'quick': null,      // Última receita rápida
            'healthy': null,    // Última receita saudável
            'dessert': null,    // Última sobremesa
            'vegetarian': null, // Última vegetariana
            'vegan': null,      // Última vegana
            'italian': null,    // Última receita italiana
            'chicken': null     // Última receita com frango
        };
        
        // Tenta carregar configuração se disponível
        try {
            if (typeof getActiveConfig === 'function') {
                this.config = getActiveConfig();
                this.apiKey = this.config.config.apiKey;
                this.model = this.config.config.model || this.model;
                this.maxTokens = this.config.config.maxTokens || this.maxTokens;
                this.temperature = this.config.config.temperature || this.temperature;
            }
        } catch (error) {
            console.log('Usando configuração padrão (fallback)');
        }
        
        // Determina se usa fallback
        this.useFallback = !this.apiKey || this.apiKey === 'YOUR_OPENAI_API_KEY_HERE';
        
        console.log(`IA configurada: ${this.useFallback ? 'modo offline' : 'API real'}`);
    }

    async sendMessage(message, conversationHistory = []) {
        try {
            let response;
            if (this.useFallback) {
                response = await this.getFallbackResponse(message);
            } else {
                response = await this.callOpenAI(message, conversationHistory);
            }
            
            // Processa o markdown para HTML
            return this.processMarkdown(response);
        } catch (error) {
            console.error('Erro ao comunicar com IA:', error);
            return await this.getFallbackResponse(message);
        }
    }

    async callOpenAI(message, conversationHistory = []) {
        const response = await fetch(this.apiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${this.apiKey}`
            },
            body: JSON.stringify({
                model: this.model,
                messages: [
                    {
                        role: 'system',
                        content: `Você é um Chef de cozinha EXPERIENTE e CRIATIVO, especialista em resolver problemas na cozinha.
                        
                        REGRAS ESSENCIAIS AO CRIAR RECEITAS:
                        1. Uso Total: NENHUM ingrediente fornecido pelo usuário pode ser ignorado ou ficar de fora. Use TODOS obrigatoriamente.
                        2. Sem Adições: Não adicione ingredientes principais que não estejam na lista (ex: bacon, farinha de trigo).
                        3. Temperos Básicos: Você pode presumir sal, pimenta, alho e óleo/azeite sempre disponíveis.
                        4. Verificação Final: SEMPRE termine a receita com uma seção confirmando que TODOS os ingredientes foram usados.
                        
                        Sua principal prioridade é garantir que 100% dos ingredientes fornecidos sejam utilizados na receita.
                        O nome da receita e modo de preparo devem ser coerentes e usar todos os ingredientes de forma lógica.
                        
                        Formato da Resposta:
                        - Nome criativo da receita
                        - Breve descrição do prato
                        - Lista de ingredientes (mostrando os fornecidos pelo usuário)
                        - Modo de preparo passo a passo detalhado
                        - Verificação Final confirmando uso de todos os ingredientes
                        
                        Seja criativo, prático e sempre garanta que nenhum ingrediente foi esquecido!`
                    },
                    ...conversationHistory,
                    {
                        role: 'user',
                        content: message
                    }
                ],
                max_tokens: this.maxTokens,
                temperature: this.temperature
            })
        });

        if (!response.ok) {
            throw new Error(`Erro na API: ${response.status}`);
        }

        const data = await response.json();
        return data.choices[0].message.content;
    }

    processMarkdown(text) {
        if (!text) return text;
        
        // Converte markdown para HTML
        let html = text
            // Converte **texto** para <strong>texto</strong>
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            // Converte *texto* para <em>texto</em>
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            // Converte quebras de linha duplas em parágrafos
            .replace(/\n\n/g, '</p><p>')
            // Converte quebras de linha simples em <br>
            .replace(/\n/g, '<br>')
            // Adiciona tags de parágrafo no início e fim
            .replace(/^/, '<p>')
            .replace(/$/, '</p>')
            // Remove parágrafos vazios
            .replace(/<p><\/p>/g, '')
            // Remove <br> antes de </p>
            .replace(/<br><\/p>/g, '</p>');
        
        return html;
    }

    async getFallbackResponse(message) {
        try {
            const lowerMessage = message.toLowerCase().trim();
            console.log('Analisando mensagem:', lowerMessage);
            
            // PRIORIDADE MÁXIMA: Detecção de receitas com ingredientes específicos (ANTES de qualquer palavra-chave)
            if (this.isRequestingRecipeWithIngredients(lowerMessage)) {
                console.log('Detectou pedido por receita com ingredientes específicos');
                return await this.getRecipeWithIngredients(lowerMessage);
            }
            
            // PRIORIDADE ALTA: Verifica se é uma lista de ingredientes (ANTES de palavras-chave como "macarrão", "frango", etc.)
            if (this.isIngredientList(lowerMessage)) {
                console.log('Detectou lista de ingredientes, gerando receita personalizada');
                return this.generateRecipeFromIngredients(lowerMessage);
            }
            
            // PRIORIDADE -1: Verificar se o usuário está selecionando uma receita específica
            if (this.lastIngredients && this.lastSuggestedRecipes.length > 0) {
                const selectedRecipe = this.isSelectingSpecificRecipe(message);
                if (selectedRecipe) {
                    console.log(`Usuário selecionou receita específica: ${selectedRecipe}`);
                    return this.generateSpecificRecipeDetails(selectedRecipe, this.lastIngredients);
                }
            }
            
            // PRIORIDADE 0: Detecção de respostas de categorias específicas
            if (this.isCategorySelection(lowerMessage)) {
                console.log('Detectou seleção de categoria, gerando receita da categoria');
                return this.getCategoryRecipeResponse(lowerMessage);
            }
            
            // PRIORIDADE 1: Detecção de pedidos específicos (sanduíches, saladas, etc.)
            if (lowerMessage.includes('sanduíche') || lowerMessage.includes('sanduiche') || 
                lowerMessage.includes('sanduíches') || lowerMessage.includes('sanduiches')) {
                console.log('Detectou pedido específico por sanduíches, gerando sanduíche');
                return this.getSandwichResponse();
            }
            
            if (lowerMessage.includes('salada') || lowerMessage.includes('saladas')) {
                console.log('Detectou pedido específico por saladas, gerando salada');
                return this.getSideDishResponse();
            }
            
            if (lowerMessage.includes('suco') || lowerMessage.includes('bebida') || 
                lowerMessage.includes('bebidas') || lowerMessage.includes('sucos')) {
                console.log('Detectou pedido específico por bebidas, gerando bebida');
                return this.getDrinkResponse();
            }
            
            if (lowerMessage.includes('sobremesa') || lowerMessage.includes('doce') || 
                lowerMessage.includes('sobremesas') || lowerMessage.includes('doces')) {
                console.log('Detectou pedido específico por sobremesas, gerando sobremesa');
                return this.getDessertResponse(lowerMessage);
            }
            
            // PRIORIDADE 1.6: Detecção de culinárias específicas
            if (lowerMessage.includes('comida italiana') || lowerMessage.includes('culinária italiana') || 
                lowerMessage.includes('culinaria italiana') || lowerMessage.includes('receita italiana') ||
                lowerMessage.includes('italiana') || lowerMessage.includes('italiano')) {
                console.log('Detectou pedido por comida italiana, gerando receita italiana');
                return this.getInternationalResponse(message);
            }
            
            if (lowerMessage.includes('comida francesa') || lowerMessage.includes('culinária francesa') || 
                lowerMessage.includes('culinaria francesa') || lowerMessage.includes('receita francesa') ||
                lowerMessage.includes('francesa') || lowerMessage.includes('francês') || lowerMessage.includes('frances')) {
                console.log('Detectou pedido por comida francesa, gerando receita francesa');
                return this.getInternationalResponse(message);
            }
            
            if (lowerMessage.includes('comida japonesa') || lowerMessage.includes('culinária japonesa') || 
                lowerMessage.includes('culinaria japonesa') || lowerMessage.includes('receita japonesa') ||
                lowerMessage.includes('japonesa') || lowerMessage.includes('japonês') || lowerMessage.includes('japones')) {
                console.log('Detectou pedido por comida japonesa, gerando receita japonesa');
                return this.getInternationalResponse(message);
            }
            
            if (lowerMessage.includes('comida mexicana') || lowerMessage.includes('culinária mexicana') || 
                lowerMessage.includes('culinaria mexicana') || lowerMessage.includes('receita mexicana') ||
                lowerMessage.includes('mexicana') || lowerMessage.includes('mexicano')) {
                console.log('Detectou pedido por comida mexicana, gerando receita mexicana');
                return this.getInternationalResponse(message);
            }
            
            // PRIORIDADE 2: Detecção de respostas negativas
            if (this.isNegativeResponse(lowerMessage)) {
                console.log('Detectou resposta negativa, oferecendo alternativas');
                return this.getAlternativeResponse(lowerMessage);
            }
            
            // PRIORIDADE 3: Detecção de respostas afirmativas
            if (this.isAffirmativeResponse(lowerMessage)) {
                console.log('Detectou resposta afirmativa, gerando versão sugerida');
                return this.getSuggestedVersionResponse(lowerMessage);
            }
            
            // PRIORIDADE 1: Detecção de pedidos por "outra receita" ou variações
            if (this.isRequestingAnotherRecipe(lowerMessage)) {
                console.log('Detectou pedido por outra receita, gerando nova receita');
                return this.getAnotherRecipeResponse(lowerMessage);
            }
            
            // PRIORIDADE 0.5: Detecção de refeições completas
            if (this.isRequestingCompleteMeal(lowerMessage)) {
                console.log('Detectou pedido por refeição completa, gerando menu completo');
                return this.getCompleteMealResponse(lowerMessage);
            }
            
            // PRIORIDADE 1: Detecção de tipos de pratos específicos (ANTES de verificar ingredientes)
            if (lowerMessage.includes('bolo') || lowerMessage.includes('bolos')) {
                console.log('Detectou bolo, retornando receita de bolo');
                return this.getCakeResponse(lowerMessage);
            }
            
            if (lowerMessage.includes('pizza') || lowerMessage.includes('pizzas')) {
                console.log('Detectou pizza, retornando receita de pizza');
                return this.getPizzaResponse(lowerMessage);
            }
            
            if (lowerMessage.includes('frango') || lowerMessage.includes('galinha')) {
                console.log('Detectou frango, retornando receita de frango');
                return this.getChickenResponse(lowerMessage);
            }
            
            if (lowerMessage.includes('massa') || lowerMessage.includes('macarrão') || lowerMessage.includes('espaguete')) {
                console.log('Detectou massa, retornando receita de massa');
                return this.getPastaResponse(lowerMessage);
            }
            
            if (lowerMessage.includes('sobremesa') || lowerMessage.includes('doce') || lowerMessage.includes('torta') || lowerMessage.includes('pudim')) {
                console.log('Detectou sobremesa, retornando receita de sobremesa');
                return this.getDessertResponse(lowerMessage);
            }
            
            if (lowerMessage.includes('saudável') || lowerMessage.includes('light') || lowerMessage.includes('fit')) {
                console.log('Detectou saudável, retornando receita saudável');
                return this.getHealthyResponse(lowerMessage);
            }
            
            if (lowerMessage.includes('vegetariano') || lowerMessage.includes('vegano') || lowerMessage.includes('sem carne')) {
                console.log('Detectou vegetariano, retornando receita vegetariana');
                return this.getVegetarianResponse(lowerMessage);
            }
            
            if (lowerMessage.includes('rápido') || lowerMessage.includes('express') || lowerMessage.includes('jantar')) {
                console.log('Detectou rápido, retornando receita rápida');
                return this.getQuickMealResponse(lowerMessage);
            }
            
            // PRIORIDADE 2: Verifica ingredientes específicos
            const specificIngredient = this.detectSpecificIngredient(lowerMessage);
            if (specificIngredient) {
                console.log(`Detectou ingrediente específico: ${specificIngredient}`);
                return this.getRecipeBySpecificIngredient(specificIngredient, lowerMessage);
            }
            
            if (lowerMessage.includes('ingrediente') || lowerMessage.includes('tenho') || lowerMessage.includes('tem em casa')) {
                console.log('Detectou ingredientes, retornando receita baseada em ingredientes');
                return this.getIngredientBasedResponse(lowerMessage);
            }
            
            // Se não detectou nada específico, pergunta de forma mais direta
            console.log('Não detectou palavra-chave específica, retornando resposta geral');
            return this.getGeneralCulinaryResponse(message);
            
        } catch (error) {
            console.error('Erro no fallback:', error);
            return 'Desculpe, ocorreu um erro interno. Tente reformular sua pergunta sobre culinária.';
        }
    }

    containsAny(text, keywords) {
        return keywords.some(keyword => text.includes(keyword));
    }

    // ===================== SISTEMA DE INGREDIENTES =====================

    isIngredientList(message) {
        // NÃO é lista de ingredientes se for pedido específico de receita
        const specificRecipeRequests = [
            'quero uma receita', 'quero receita', 'receita de', 'como fazer',
            'bolo de', 'pizza de', 'frango', 'massa', 'sobremesa', 'doce'
        ];
        
        // Se contém pedido específico, não é lista de ingredientes
        if (specificRecipeRequests.some(request => message.includes(request))) {
            return false;
        }
        
        // Detecta se a mensagem contém uma lista de ingredientes
        const ingredientIndicators = [
            'tenho', 'tem', 'ingredientes', 'com', 'e', 'mais', 'também',
            'arroz', 'feijão', 'frango', 'carne', 'peixe', 'ovo', 'leite',
            'queijo', 'tomate', 'cebola', 'alho', 'batata', 'cenoura',
            'picles', 'azeitona', 'pimentão', 'abobrinha', 'berinjela'
        ];
        
        // Conta quantos indicadores de ingredientes estão presentes
        const foundIndicators = ingredientIndicators.filter(indicator => 
            message.includes(indicator)
        );
        
        // Se tem 3 ou mais indicadores, provavelmente é uma lista
        return foundIndicators.length >= 3 || 
               (message.includes(',') && foundIndicators.length >= 2) || 
               (message.includes(' e ') && foundIndicators.length >= 2) ||
               message.includes('tenho em casa') ||
               message.includes('tem em casa');
    }

    detectSpecificIngredient(message) {
        const specificIngredients = {
            'picles': ['picles', 'pickles'],
            'azeitona': ['azeitona', 'azeitonas'],
            'abacate': ['abacate', 'abacates'],
            'cogumelo': ['cogumelo', 'cogumelos', 'champignon'],
            'bacon': ['bacon'],
            'queijo': ['queijo', 'queijos'],
            'tomate': ['tomate', 'tomates'],
            'cebola': ['cebola', 'cebolas'],
            'alho': ['alho'],
            'batata': ['batata', 'batatas'],
            'cenoura': ['cenoura', 'cenouras'],
            'pimentão': ['pimentão', 'pimentões'],
            'abobrinha': ['abobrinha', 'abobrinhas'],
            'berinjela': ['berinjela', 'berinjelas'],
            'brócolis': ['brócolis', 'brocolis'],
            'espinafre': ['espinafre'],
            'rúcula': ['rúcula', 'rucula'],
            'manjericão': ['manjericão', 'manjericao', 'basil'],
            'salsa': ['salsa'],
            'cebolinha': ['cebolinha', 'cebolinhas'],
            'gengibre': ['gengibre'],
            'limão': ['limão', 'limao', 'limões', 'limoes'],
            'laranja': ['laranja', 'laranjas'],
            'maçã': ['maçã', 'maca', 'maçãs', 'macas'],
            'banana': ['banana', 'bananas'],
            'morango': ['morango', 'morangos'],
            'uva': ['uva', 'uvas'],
            'kiwi': ['kiwi', 'kiwis'],
            'manga': ['manga', 'mangas'],
            'abacaxi': ['abacaxi', 'abacaxis'],
            'coco': ['coco', 'cocos'],
            'amendoim': ['amendoim', 'amendoins'],
            'castanha': ['castanha', 'castanhas'],
            'nozes': ['nozes', 'noz'],
            'aveia': ['aveia'],
            'quinoa': ['quinoa'],
            'chia': ['chia'],
            'linhaça': ['linhaça', 'linhaca'],
            'gergelim': ['gergelim'],
            'canela': ['canela'],
            'baunilha': ['baunilha'],
            'cacau': ['cacau'],
            'chocolate': ['chocolate'],
            'mel': ['mel'],
            'açúcar': ['açúcar', 'acucar', 'açucar'],
            'sal': ['sal'],
            'pimenta': ['pimenta'],
            'pimentão': ['pimentão', 'pimentões'],
            'pimenta calabresa': ['pimenta calabresa', 'calabresa'],
            'orégano': ['orégano', 'oregano'],
            'tomilho': ['tomilho'],
            'alecrim': ['alecrim'],
            'louro': ['louro'],
            'cominho': ['cominho'],
            'coentro': ['coentro'],
            'hortelã': ['hortelã', 'hortela', 'hortelãs', 'hortelas'],
            'salsinha': ['salsinha'],
            'cebolinha': ['cebolinha', 'cebolinhas']
        };

        for (const [ingredient, variations] of Object.entries(specificIngredients)) {
            if (variations.some(variation => message.includes(variation))) {
                return ingredient;
            }
        }
        
        return null;
    }

    generateRecipeFromIngredients(message) {
        try {
            console.log('Gerando receita personalizada com ingredientes:', message);
            
            // Extrai ingredientes da mensagem
            const ingredients = this.extractIngredients(message);
            console.log('Ingredientes extraídos:', ingredients);
            
            // Gera receita baseada nos ingredientes
            const recipe = this.createCustomRecipe(ingredients);
            
            return recipe;
            
        } catch (error) {
            console.error('Erro ao gerar receita personalizada:', error);
            return this.getIngredientBasedResponse(message);
        }
    }

    extractIngredients(message) {
        const commonIngredients = [
            'arroz', 'feijão', 'frango', 'carne', 'peixe', 'ovo', 'ovos', 'leite',
            'queijo', 'tomate', 'tomates', 'cebola', 'cebolas', 'alho', 'batata', 'batatas',
            'cenoura', 'cenouras', 'pimentão', 'pimentões', 'abobrinha', 'abobrinhas',
            'berinjela', 'berinjelas', 'brócolis', 'brocolis', 'espinafre', 'rúcula', 'rucula',
            'manjericão', 'manjericao', 'salsa', 'cebolinha', 'cebolinhas', 'gengibre',
            'limão', 'limao', 'limões', 'limoes', 'laranja', 'laranjas', 'maçã', 'maca',
            'maçãs', 'macas', 'banana', 'bananas', 'morango', 'morangos', 'uva', 'uvas',
            'kiwi', 'kiwis', 'manga', 'mangas', 'abacaxi', 'abacaxis', 'coco', 'cocos',
            'amendoim', 'amendoins', 'castanha', 'castanhas', 'nozes', 'noz', 'aveia',
            'quinoa', 'chia', 'linhaça', 'linhaca', 'gergelim', 'canela', 'baunilha',
            'cacau', 'chocolate', 'mel', 'açúcar', 'acucar', 'açucar', 'sal', 'pimenta',
            'pimenta calabresa', 'calabresa', 'orégano', 'oregano', 'tomilho', 'alecrim',
            'louro', 'cominho', 'coentro', 'hortelã', 'hortela', 'hortelãs', 'hortelas',
            'salsinha', 'picles', 'pickles', 'azeitona', 'azeitonas', 'abacate', 'abacates',
            'cogumelo', 'cogumelos', 'champignon', 'bacon', 'massa', 'macarrão', 'espaguete',
            'penne', 'fettuccine', 'ravioli', 'lasanha', 'pão', 'pao', 'farinha', 'trigo',
            'milho', 'soja', 'tofu', 'tempeh', 'seitan', 'leite de coco', 'creme de leite',
            'iogurte', 'requeijão', 'requeijao', 'ricota', 'parmesão', 'parmesao',
            'mussarela', 'gorgonzola', 'brie', 'camembert', 'cheddar', 'provolone',
            'azeite', 'óleo', 'oleo', 'manteiga', 'margarina', 'vinagre', 'vinho',
            'cerveja', 'cachaça', 'cachaca', 'rum', 'whisky', 'vodka', 'gin', 'tequila'
        ];

        const foundIngredients = [];
        const lowerMessage = message.toLowerCase();

        for (const ingredient of commonIngredients) {
            if (lowerMessage.includes(ingredient)) {
                foundIngredients.push(ingredient);
            }
        }

        return foundIngredients;
    }

    createCustomRecipe(ingredients) {
        // Obter todas as receitas do banco de dados
        const recipes = this.getRecipeDatabase();
        
        let bestRecipe = null;
        let maxScore = 0;
        
        // Normalizar ingredientes do usuário para comparação
        const userIngredients = ingredients.map(ing => ing.toLowerCase().trim());
        
        // Loop por cada receita no banco de dados
        for (const recipe of recipes) {
            let currentScore = 0;
            
            // Obter as tags (ingredientes) da receita e normalizar
            const recipeIngredients = recipe.ingredients.map(ing => ing.toLowerCase().trim());
            
            // Comparar cada ingrediente do usuário com as tags da receita
            for (const userIng of userIngredients) {
                // Verifica se o ingrediente do usuário está presente nas tags da receita
                // Usa comparação flexível (inclui ou é incluído)
                const found = recipeIngredients.some(recipeIng => {
                    // Verifica match exato ou parcial (um contém o outro)
                    return recipeIng === userIng || 
                           recipeIng.includes(userIng) || 
                           userIng.includes(recipeIng);
                });
                
                if (found) {
                    currentScore++;
                }
            }
            
            // Atualiza a melhor receita se o score atual for maior
            if (currentScore > maxScore) {
                maxScore = currentScore;
                bestRecipe = recipe;
            }
        }
        
        // Se encontrou uma receita com match (score > 0), retorna formatada
        if (maxScore > 0 && bestRecipe) {
            console.log(`Receita selecionada: ${bestRecipe.name} com score de ${maxScore}/${ingredients.length}`);
            return this.formatRecipe(bestRecipe, ingredients);
        }
        
        // Se não encontrou nenhuma receita com match, cria uma genérica
        console.log('Nenhuma receita encontrada com match, criando receita genérica');
        return this.createGenericRecipe(ingredients);
    }

    getRecipeDatabase() {
        return [
            {
                name: "Hambúrguer com Picles",
                description: "Um hambúrguer delicioso com picles crocantes!",
                ingredients: [
                    "pão de hambúrguer",
                    "carne moída",
                    "picles",
                    "queijo",
                    "tomate",
                    "cebola",
                    "alface",
                    "ketchup",
                    "mostarda"
                ],
                instructions: [
                    "Tempere a carne moída com sal e pimenta",
                    "Forme hambúrgueres e grelhe",
                    "Monte o pão com todos os ingredientes",
                    "Adicione os picles por último"
                ],
                time: "25 minutos",
                difficulty: "Fácil",
                category: "lanche"
            },
            {
                name: "Salada com Azeitonas",
                description: "Uma salada refrescante com azeitonas!",
                ingredients: [
                    "alface",
                    "tomate",
                    "cebola",
                    "azeitonas",
                    "queijo feta",
                    "azeite",
                    "vinagre",
                    "sal",
                    "pimenta"
                ],
                instructions: [
                    "Lave e corte os vegetais",
                    "Misture tudo em uma tigela",
                    "Adicione as azeitonas",
                    "Tempere com azeite, vinagre, sal e pimenta"
                ],
                time: "15 minutos",
                difficulty: "Fácil",
                category: "salada"
            },
            {
                name: "Risotto de Cogumelos",
                description: "Um risotto cremoso com cogumelos!",
                ingredients: [
                    "arroz arbório",
                    "cogumelos",
                    "cebola",
                    "alho",
                    "caldo de legumes",
                    "queijo parmesão",
                    "vinho branco",
                    "manteiga",
                    "azeite"
                ],
                instructions: [
                    "Refogue a cebola e alho no azeite",
                    "Adicione o arroz e mexa até ficar translúcido",
                    "Adicione o vinho e deixe evaporar",
                    "Adicione o caldo aos poucos, mexendo sempre",
                    "Incorpore os cogumelos e finalize com parmesão"
                ],
                time: "35 minutos",
                difficulty: "Médio",
                category: "principal"
            },
            {
                name: "Frango com Abacate",
                description: "Frango grelhado com abacate cremoso!",
                ingredients: [
                    "peito de frango",
                    "abacate",
                    "limão",
                    "alho",
                    "azeite",
                    "sal",
                    "pimenta",
                    "coentro"
                ],
                instructions: [
                    "Tempere o frango com alho, sal e pimenta",
                    "Grelhe o frango até dourar",
                    "Amasse o abacate com limão e sal",
                    "Sirva o frango com o abacate amassado",
                    "Finalize com coentro"
                ],
                time: "20 minutos",
                difficulty: "Fácil",
                category: "principal"
            },
            {
                name: "Pasta com Bacon",
                description: "Massa cremosa com bacon crocante!",
                ingredients: [
                    "massa",
                    "bacon",
                    "cebola",
                    "alho",
                    "creme de leite",
                    "queijo parmesão",
                    "pimenta",
                    "sal"
                ],
                instructions: [
                    "Cozinhe a massa conforme instruções",
                    "Frite o bacon até ficar crocante",
                    "Refogue cebola e alho no óleo do bacon",
                    "Adicione o creme de leite e queijo",
                    "Misture com a massa e sirva"
                ],
                time: "20 minutos",
                difficulty: "Fácil",
                category: "principal"
            },
            {
                name: "Macarrão à Bolonhesa (Clássico)",
                description: "Um clássico italiano perfeito com carne moída e molho de tomate!",
                ingredients: [
                    "massa",
                    "macarrão",
                    "carne moída",
                    "carne",
                    "molho de tomate",
                    "tomate",
                    "cebola",
                    "alho",
                    "queijo parmesão",
                    "queijo",
                    "azeite",
                    "óleo"
                ],
                instructions: [
                    "Cozinhe a massa conforme instruções.",
                    "Refogue a cebola e alho no azeite.",
                    "Adicione a carne moída e cozinhe até dourar.",
                    "Adicione o molho de tomate e tempere com sal e pimenta.",
                    "Deixe o molho apurar por 10 minutos.",
                    "Sirva a massa com o molho por cima.",
                    "Finalize com queijo ralado."
                ],
                time: "30 minutos",
                difficulty: "Fácil",
                category: "principal"
            },
            {
                name: "Gratinado Cremoso (Receita Coringa de Forno)",
                description: "Um prato de forno 'coringa', perfeito para combinar laticínios, proteínas e carboidratos (como Arroz de Forno ou Batata Gratinada).",
                ingredients: [
                    "arroz",
                    "batata",
                    "frango",
                    "carne moída",
                    "carne",
                    "ovo",
                    "ovos",
                    "leite",
                    "requeijão",
                    "requeijao",
                    "queijo",
                    "creme de leite",
                    "cebola",
                    "alho",
                    "óleo",
                    "azeite"
                ],
                instructions: [
                    "Prepare a base (ex: cozinhe o arroz ou as batatas).",
                    "Prepare a proteína (ex: refogue o frango ou a carne).",
                    "Em um refratário, monte camadas com a base e a proteína.",
                    "Em uma tigela, misture os laticínios (ex: leite, ovo, requeijão) para fazer um creme.",
                    "Despeje o creme sobre a montagem.",
                    "Cubra com queijo, se tiver.",
                    "Leve ao forno a 180°C por 25-30 minutos ou até gratinar."
                ],
                time: "40 minutos",
                difficulty: "Fácil",
                category: "principal"
            }
        ];
    }

    formatRecipe(recipe, availableIngredients) {
        const nutritionalTable = this.generateNutritionalTable(recipe.name, recipe.ingredients, 4);
        
        // Normalizar listas para comparação
        const userIngredients = availableIngredients.map(ing => ing.toLowerCase().trim());
        const recipeIngredients = recipe.ingredients.map(ing => ing.toLowerCase().trim());
        
        // Criar listas de ingredientes usados e não usados
        const usedIngredients = [];
        const unusedIngredients = [];
        
        // Comparar ingredientes do usuário com os da receita
        for (const userIng of userIngredients) {
            // Verifica se o ingrediente do usuário está presente nas tags da receita
            const found = recipeIngredients.some(recipeIng => {
                return recipeIng === userIng || 
                       recipeIng.includes(userIng) || 
                       userIng.includes(recipeIng);
            });
            
            if (found) {
                // Encontra o ingrediente original (preservando capitalização) da receita
                const originalIng = recipe.ingredients.find(ing => {
                    const lowerIng = ing.toLowerCase().trim();
                    return lowerIng === userIng || 
                           lowerIng.includes(userIng) || 
                           userIng.includes(lowerIng);
                }) || userIng;
                usedIngredients.push(originalIng);
            } else {
                unusedIngredients.push(userIng);
            }
        }
        
        // Construir bloco de verificação HTML
        let verificationHTML = '';
        
        if (usedIngredients.length > 0) {
            verificationHTML += `**✅ Ingredientes Utilizados:**\n${usedIngredients.map(ing => `• ${ing}`).join('\n')}`;
        }
        
        if (unusedIngredients.length > 0) {
            if (verificationHTML) verificationHTML += '\n\n';
            verificationHTML += `**⚠️ Ingredientes Não Utilizados:**\n${unusedIngredients.map(ing => `• ${ing}`).join('\n')}`;
        }
        
        return `🍽️ **${recipe.name}**

${recipe.description}

**⏱️ Tempo:** ${recipe.time} | **📊 Dificuldade:** ${recipe.difficulty}

**🥘 Ingredientes:**
${recipe.ingredients.map(ing => `• ${ing}`).join('\n')}

**👨‍🍳 Modo de Preparo:**
${recipe.instructions.map((step, i) => `${i + 1}. ${step}`).join('\n')}

${nutritionalTable}

${verificationHTML}

**💡 Dica:** Esta receita foi escolhida especialmente para os ingredientes que você tem em casa!

Quer que eu sugira variações ou outras receitas com esses ingredientes? 😊`;
    }

    createGenericRecipe(ingredients) {
        const mainIngredient = ingredients[0] || 'ingredientes disponíveis';
        
        return `🍳 **Receita Personalizada com ${mainIngredient}**

Baseado nos ingredientes que você tem, aqui está uma sugestão criativa!

**🥘 Seus Ingredientes:** ${ingredients.join(', ')}

**👨‍🍳 Sugestão de Preparo:**
1. **Refogue** os vegetais (cebola, alho, pimentão) em azeite
2. **Adicione** a proteína (frango, carne, peixe) se disponível
3. **Tempere** com sal, pimenta e ervas
4. **Incorpore** os outros ingredientes por ordem de cozimento
5. **Finalize** com temperos frescos

**💡 Dicas Específicas:**
• Se tem **picles**: Use em sanduíches ou como acompanhamento
• Se tem **azeitonas**: Perfeitas para saladas e massas
• Se tem **cogumelos**: Refogue bem para realçar o sabor
• Se tem **abacate**: Use em guacamole ou como acompanhamento

**🎯 Quer algo mais específico?** Me diga exatamente quais ingredientes você tem e eu criarei uma receita detalhada!

Posso ajudar com técnicas de preparo ou sugestões de combinações! 🍽️`;
    }

    getRecipeBySpecificIngredient(ingredient, message) {
        const specificRecipes = {
            'picles': {
                name: "Hambúrguer Artesanal com Picles",
                description: "Um hambúrguer delicioso com picles crocantes e saborosos!",
                ingredients: [
                    "2 pães de hambúrguer",
                    "300g de carne moída",
                    "4 fatias de picles",
                    "2 fatias de queijo cheddar",
                    "1 tomate fatiado",
                    "1/2 cebola roxa",
                    "folhas de alface",
                    "ketchup e mostarda",
                    "sal e pimenta"
                ],
                instructions: [
                    "Tempere a carne moída com sal e pimenta",
                    "Forme 2 hambúrgueres e grelhe por 4-5 minutos de cada lado",
                    "Adicione o queijo nos últimos 2 minutos",
                    "Monte o pão: alface, tomate, hambúrguer, picles, cebola",
                    "Finalize com ketchup e mostarda"
                ],
                time: "20 minutos",
                difficulty: "Fácil",
                tips: "Os picles dão um toque ácido e crocante perfeito!"
            },
            'azeitona': {
                name: "Salada Mediterrânea com Azeitonas",
                description: "Uma salada refrescante com azeitonas e queijo feta!",
                ingredients: [
                    "1 alface romana",
                    "2 tomates",
                    "1 pepino",
                    "1/2 cebola roxa",
                    "1/2 xícara de azeitonas pretas",
                    "100g de queijo feta",
                    "3 colheres de azeite",
                    "2 colheres de vinagre balsâmico",
                    "orégano, sal e pimenta"
                ],
                instructions: [
                    "Lave e corte todos os vegetais",
                    "Misture em uma tigela grande",
                    "Adicione as azeitonas e o queijo feta",
                    "Tempere com azeite, vinagre, orégano, sal e pimenta",
                    "Misture delicadamente e sirva"
                ],
                time: "15 minutos",
                difficulty: "Fácil",
                tips: "As azeitonas dão um sabor mediterrâneo autêntico!"
            }
        };

        const recipe = specificRecipes[ingredient];
        if (recipe) {
            const nutritionalTable = this.generateNutritionalTable(recipe.name, recipe.ingredients, 2);
            
            return `🍽️ **${recipe.name}**

${recipe.description}

**⏱️ Tempo:** ${recipe.time} | **📊 Dificuldade:** ${recipe.difficulty}

**🥘 Ingredientes:**
${recipe.ingredients.map(ing => `• ${ing}`).join('\n')}

**👨‍🍳 Modo de Preparo:**
${recipe.instructions.map((step, i) => `${i + 1}. ${step}`).join('\n')}

${nutritionalTable}

**💡 Dica:** ${recipe.tips}

Quer outras receitas com ${ingredient} ou variações desta receita? 😊`;
        }

        return this.getIngredientBasedResponse(message);
    }

    getCakeResponse(message) {
        try {
            console.log('Gerando receita de bolo...');
            
            const cakeRecipes = [
                {
                    name: "Bolo de Chocolate Fofinho",
                    description: "Um bolo de chocolate clássico, fofinho e irresistível!",
                    ingredients: [
                        "3 ovos",
                        "1 xícara de açúcar",
                        "1/2 xícara de óleo",
                        "1 xícara de leite",
                        "2 xícaras de farinha de trigo",
                        "1 xícara de chocolate em pó",
                        "1 colher de sopa de fermento em pó"
                    ],
                    instructions: [
                        "Pré-aqueça o forno a 180°C",
                        "Bata os ovos com o açúcar até ficar cremoso",
                        "Adicione o óleo e o leite, batendo bem",
                        "Misture a farinha e o chocolate em pó",
                        "Por último, adicione o fermento",
                        "Despeje em forma untada e enfarinhada",
                        "Asse por 35-40 minutos"
                    ],
                    time: "50 minutos",
                    difficulty: "Fácil",
                    tips: "Para um bolo ainda mais fofinho, bata as claras em neve separadamente!"
                },
                {
                    name: "Bolo de Cenoura com Cobertura",
                    description: "O clássico bolo de cenoura brasileiro, úmido e delicioso!",
                    ingredients: [
                        "3 cenouras médias raladas",
                        "3 ovos",
                        "1 xícara de óleo",
                        "2 xícaras de açúcar",
                        "2 xícaras de farinha de trigo",
                        "1 colher de sopa de fermento",
                        "1 lata de leite condensado",
                        "1 colher de sopa de manteiga",
                        "3 colheres de chocolate em pó"
                    ],
                    instructions: [
                        "Bata no liquidificador: cenouras, ovos e óleo",
                        "Misture o açúcar e a farinha",
                        "Adicione o fermento e misture delicadamente",
                        "Asse em forma untada por 40 minutos",
                        "Para a cobertura: misture leite condensado, manteiga e chocolate",
                        "Leve ao fogo até engrossar",
                        "Despeje sobre o bolo ainda quente"
                    ],
                    time: "60 minutos",
                    difficulty: "Médio",
                    tips: "Deixe o bolo esfriar um pouco antes de desenformar!"
                },
                {
                    name: "Bolo de Limão com Glacê",
                    description: "Um bolo de limão refrescante e delicioso, perfeito para qualquer ocasião!",
                    ingredients: [
                        "3 ovos",
                        "1 xícara de açúcar",
                        "1/2 xícara de óleo",
                        "1 xícara de leite",
                        "2 xícaras de farinha de trigo",
                        "1 colher de sopa de fermento em pó",
                        "Suco de 2 limões",
                        "Raspas de 1 limão",
                        "1 xícara de açúcar de confeiteiro",
                        "2 colheres de sopa de suco de limão (para o glacê)"
                    ],
                    instructions: [
                        "Pré-aqueça o forno a 180°C",
                        "Bata os ovos com o açúcar até ficar cremoso",
                        "Adicione o óleo, leite e suco de limão",
                        "Peneire a farinha e fermento, misturando delicadamente",
                        "Adicione as raspas de limão",
                        "Despeje em forma untada e enfarinhada",
                        "Asse por 35-40 minutos até dourar",
                        "Para o glacê: misture açúcar de confeiteiro com suco de limão",
                        "Despeje o glacê sobre o bolo ainda morno"
                    ],
                    time: "1 hora",
                    difficulty: "Fácil",
                    tips: "Use limões frescos para um sabor mais intenso e aromático!"
                }
            ];
            
            // Seleciona receita baseada na mensagem - MELHORADA
            let recipe;
            if (message.includes('chocolate')) {
                recipe = cakeRecipes[0];
            } else if (message.includes('cenoura')) {
                recipe = cakeRecipes[1];
            } else if (message.includes('limão') || message.includes('limao')) {
                recipe = cakeRecipes[2];
            } else {
                recipe = cakeRecipes[Math.floor(Math.random() * cakeRecipes.length)];
            }
            
            const nutritionalTable = this.generateNutritionalTable(recipe.name, recipe.ingredients, 8);
            
            const response = `🍰 **${recipe.name}**

${recipe.description}

**⏱️ Tempo:** ${recipe.time} | **📊 Dificuldade:** ${recipe.difficulty}

**🥘 Ingredientes:**
${recipe.ingredients.map(ing => `• ${ing}`).join('\n')}

**👨‍🍳 Modo de Preparo:**
${recipe.instructions.map((step, i) => `${i + 1}. ${step}`).join('\n')}

${nutritionalTable}

**💡 Dica:** ${recipe.tips}

Quer que eu detalhe algum passo ou sugira outros tipos de bolo? 😊`;

            console.log('Receita de bolo gerada com sucesso');
            return response;
            
        } catch (error) {
            console.error('Erro ao gerar receita de bolo:', error);
            return '🍰 **Bolo de Chocolate Fofinho**\n\nUm bolo de chocolate clássico, fofinho e irresistível!\n\n**Ingredientes:**\n• 3 ovos\n• 1 xícara de açúcar\n• 1/2 xícara de óleo\n• 1 xícara de leite\n• 2 xícaras de farinha\n• 1 xícara de chocolate em pó\n• 1 colher de fermento\n\n**Modo de Preparo:**\n1. Bata ovos com açúcar\n2. Adicione óleo e leite\n3. Misture farinha e chocolate\n4. Adicione fermento\n5. Asse por 35-40 minutos\n\n**Dica:** Bata as claras em neve para ficar ainda mais fofinho! 😊';
        }
    }

    getPizzaResponse(message) {
        try {
            console.log('Gerando receita de pizza...');
            
            const recipe = {
                name: "Pizza Margherita Saudável",
                description: "Uma versão mais leve da clássica pizza italiana!",
                ingredients: [
                    "1 massa de pizza integral (ou caseira)",
                    "200g de molho de tomate natural",
                    "150g de mussarela de búfala light",
                    "Folhas de manjericão fresco",
                    "2 colheres de azeite extra virgem",
                    "Sal e pimenta a gosto"
                ],
                instructions: [
                    "Pré-aqueça o forno a 220°C",
                    "Estenda a massa em uma forma untada",
                    "Espalhe o molho de tomate uniformemente",
                    "Distribua a mussarela em pedaços pequenos",
                    "Regue com azeite e tempere com sal e pimenta",
                    "Asse por 12-15 minutos até a borda dourar",
                    "Retire do forno e adicione o manjericão fresco"
                ],
                time: "25 minutos",
                difficulty: "Fácil",
                tips: "Para uma versão ainda mais saudável, use massa de couve-flor!"
            };
            
            const nutritionalTable = this.generateNutritionalTable(recipe.name, recipe.ingredients, 4);
            
            const response = `🍕 **${recipe.name}**

${recipe.description}

**⏱️ Tempo:** ${recipe.time} | **📊 Dificuldade:** ${recipe.difficulty}

**🥘 Ingredientes:**
${recipe.ingredients.map(ing => `• ${ing}`).join('\n')}

**👨‍🍳 Modo de Preparo:**
${recipe.instructions.map((step, i) => `${i + 1}. ${step}`).join('\n')}

${nutritionalTable}

**💡 Dica:** ${recipe.tips}

Quer que eu detalhe algum passo ou sugira variações? 😊`;

            console.log('Receita de pizza gerada com sucesso');
            return response;
            
        } catch (error) {
            console.error('Erro ao gerar receita de pizza:', error);
            return '🍕 **Pizza Margherita Saudável**\n\nUma versão mais leve da clássica pizza italiana!\n\n**Ingredientes:**\n• Massa integral\n• Molho de tomate natural\n• Mussarela light\n• Manjericão fresco\n• Azeite extra virgem\n\n**Modo de Preparo:**\n1. Pré-aqueça o forno a 220°C\n2. Estende a massa\n3. Adicione o molho e queijo\n4. Asse por 12-15 minutos\n5. Finalize com manjericão\n\n**Dica:** Use massa de couve-flor para uma versão ainda mais saudável! 😊';
        }
    }

    getChickenResponse(message) {
        // Seleciona receita com rotação e anti-repetição
        const recipe = this.selectRecipeWithRotation(this.getChickenRecipesList(), 'chicken');
        
        // Verifica se há ingredientes do usuário disponíveis
        const availableIngredients = this.lastIngredients || null;
        
        return this.formatCategoryRecipe(recipe, availableIngredients);
    }

    getPastaResponse(message) {
        const ingredients = [
            "300g de espaguete integral",
            "4 dentes de alho fatiados",
            "1/2 xícara de azeite extra virgem",
            "1 brócolis médio cortado em floretes",
            "Pimenta calabresa a gosto",
            "Sal e pimenta do reino",
            "Queijo parmesão ralado"
        ];
        
        const nutritionalTable = this.generateNutritionalTable("Pasta Aglio e Olio com Brócolis", ingredients, 4);
        
        return `🍝 **Pasta Aglio e Olio com Brócolis**

Um clássico italiano simples e delicioso!

**⏱️ Tempo:** 15 minutos | **📊 Dificuldade:** Fácil

**🥘 Ingredientes:**
• 300g de espaguete integral
• 4 dentes de alho fatiados
• 1/2 xícara de azeite extra virgem
• 1 brócolis médio cortado em floretes
• Pimenta calabresa a gosto
• Sal e pimenta do reino
• Queijo parmesão ralado

**👨‍🍳 Modo de Preparo:**
1. Cozinhe o macarrão conforme instruções da embalagem
2. Em uma frigideira, aqueça o azeite em fogo baixo
3. Adicione o alho e deixe dourar levemente
4. Cozinhe o brócolis no vapor por 3-4 minutos
5. Escorra o macarrão e misture com o azeite e alho
6. Adicione o brócolis e tempere com sal e pimenta
7. Sirva com parmesão ralado

${nutritionalTable}

**💡 Dica:** O segredo é não deixar o alho queimar - ele deve ficar dourado e perfumado!

Quer uma versão com proteína? Posso sugerir com camarão ou frango! 🦐`;
    }

    // ===================== LISTAS DE RECEITAS POR CATEGORIA =====================
    
    getQuickRecipesList() {
        return [
            {
                name: "Omelete de Queijo e Tomate",
                ingredients: [
                    "3 ovos grandes",
                    "2 colheres de sopa de queijo ralado",
                    "1 tomate picado",
                    "1 colher de sopa de manteiga",
                    "Sal, pimenta e orégano",
                    "Salsinha picada (opcional)"
                ],
                instructions: [
                    "Bata os ovos com sal e pimenta",
                    "Aqueça a manteiga em frigideira antiaderente",
                    "Despeje os ovos batidos",
                    "Quando começar a firmar, adicione o queijo e tomate",
                    "Dobre a omelete ao meio",
                    "Deixe dourar por mais 1-2 minutos",
                    "Sirva com salsinha por cima"
                ],
                time: "8 minutos",
                difficulty: "Fácil",
                tip: "Para ficar mais fofinho, adicione 1 colher de leite aos ovos!",
                emoji: "⚡"
            },
            {
                name: "Sanduíche Rápido com Atum",
                ingredients: [
                    "2 fatias de pão integral",
                    "1 lata de atum em conserva",
                    "2 colheres de maionese light",
                    "1/2 cebola roxa fatiada",
                    "Folhas de alface",
                    "1 tomate fatiado",
                    "Sal e pimenta"
                ],
                instructions: [
                    "Escorra bem o atum e misture com maionese",
                    "Tempere com sal e pimenta",
                    "Toaste levemente o pão",
                    "Monte o sanduíche com atum, cebola, tomate e alface",
                    "Sirva imediatamente"
                ],
                time: "5 minutos",
                difficulty: "Fácil",
                tip: "Adicione um pouco de limão para mais frescor!",
                emoji: "🥪"
            },
            {
                name: "Macarrão Alho e Óleo (Aglio e Olio)",
                ingredients: [
                    "200g de macarrão",
                    "4 dentes de alho fatiados",
                    "3 colheres de azeite extra virgem",
                    "Pimenta calabresa ou flocos de pimenta",
                    "Salsinha fresca picada",
                    "Sal para cozinhar o macarrão"
                ],
                instructions: [
                    "Cozinhe o macarrão em água salgada até ficar al dente",
                    "Enquanto isso, aqueça o azeite em uma frigideira",
                    "Adicione o alho fatiado e frite até dourar (não deixe queimar!)",
                    "Escorra o macarrão, reservando um pouco da água do cozimento",
                    "Misture o macarrão com o azeite e alho",
                    "Adicione pimenta calabresa e salsinha",
                    "Se necessário, adicione um pouco da água reservada para dar liga",
                    "Sirva imediatamente"
                ],
                time: "15 minutos",
                difficulty: "Fácil",
                tip: "O segredo é não deixar o alho queimar - ele deve ficar dourado e perfumado!",
                emoji: "🍝"
            }
        ];
    }
    
    getHealthyRecipesList() {
        return [
            {
                name: "Bowl Nutritivo de Quinoa e Vegetais",
                ingredients: [
                    "1 xícara de quinoa cozida",
                    "1 abobrinha cortada em cubos",
                    "1 pimentão vermelho em tiras",
                    "1 cenoura ralada",
                    "1/2 abacate em fatias",
                    "2 colheres de sopa de azeite",
                    "Suco de 1 limão",
                    "Sal, pimenta e ervas a gosto",
                    "Sementes de girassol (opcional)"
                ],
                instructions: [
                    "Refogue a abobrinha e pimentão no azeite",
                    "Tempere com sal, pimenta e ervas",
                    "Monte o bowl com a quinoa no fundo",
                    "Adicione os vegetais refogados",
                    "Coloque a cenoura ralada e abacate",
                    "Regue com azeite e suco de limão",
                    "Finalize com sementes de girassol"
                ],
                time: "20 minutos",
                difficulty: "Fácil",
                tip: "Pode adicionar grão-de-bico ou frango grelhado para mais proteína!",
                emoji: "🥗"
            },
            {
                name: "Salada de Grão-de-Bico com Tahine",
                ingredients: [
                    "1 lata de grão-de-bico (ou 1 xícara cozido)",
                    "1 pepino em cubos",
                    "2 tomates picados",
                    "1/2 cebola roxa fatiada",
                    "2 colheres de sopa de tahine",
                    "Suco de 1 limão",
                    "1 colher de azeite",
                    "Salsinha e coentro frescos",
                    "Sal e pimenta"
                ],
                instructions: [
                    "Lave bem o grão-de-bico e escorra",
                    "Em uma tigela, misture o tahine com limão, azeite e um pouco de água até formar um creme",
                    "Tempere o creme com sal",
                    "Misture todos os ingredientes na tigela",
                    "Adicione o creme de tahine e misture bem",
                    "Finalize com ervas frescas",
                    "Deixe descansar por 10 minutos antes de servir"
                ],
                time: "15 minutos",
                difficulty: "Fácil",
                tip: "Deixe descansar para os sabores se desenvolverem melhor!",
                emoji: "🥙"
            },
            {
                name: "Salmão Grelhado com Legumes ao Vapor",
                ingredients: [
                    "2 filés de salmão",
                    "1 brócolis cortado em floretes",
                    "1 cenoura em rodelas",
                    "1 abobrinha em tiras",
                    "2 colheres de azeite",
                    "Alho e gengibre ralados",
                    "Sal, pimenta e ervas",
                    "Limão para servir"
                ],
                instructions: [
                    "Tempere o salmão com sal, pimenta e ervas",
                    "Aqueça uma frigideira com azeite e grelhe o salmão por 3-4 minutos de cada lado",
                    "No vapor, cozinhe os legumes por 5-7 minutos até ficarem al dente",
                    "Refogue alho e gengibre e regue sobre os legumes",
                    "Sirva o salmão com os legumes ao vapor",
                    "Finalize com limão espremido"
                ],
                time: "20 minutos",
                difficulty: "Fácil",
                tip: "Não cozinhe demais o salmão - ele deve ficar macio por dentro!",
                emoji: "🐟"
            }
        ];
    }
    
    getDessertRecipesList() {
        return [
            {
                name: "Mousse de Chocolate Light",
                ingredients: [
                    "200g de chocolate meio amargo",
                    "1 lata de leite condensado light",
                    "1 caixa de creme de leite light",
                    "3 claras em neve",
                    "1 colher de sopa de açúcar demerara",
                    "Raspas de chocolate para decorar"
                ],
                instructions: [
                    "Derreta o chocolate em banho-maria",
                    "Misture o leite condensado e o creme de leite",
                    "Adicione o chocolate derretido e misture bem",
                    "Bata as claras em neve com o açúcar",
                    "Incorpore delicadamente as claras à mistura",
                    "Distribua em taças e leve à geladeira por 2 horas",
                    "Decore com raspas de chocolate"
                ],
                time: "20 minutos + 2h geladeira",
                difficulty: "Fácil",
                tip: "Para uma versão ainda mais light, use chocolate 70% cacau!",
                emoji: "🍰"
            },
            {
                name: "Pudim de Chia com Frutas",
                ingredients: [
                    "4 colheres de sopa de chia",
                    "1 xícara de leite de coco ou amêndoa",
                    "1 colher de mel ou açúcar de coco",
                    "1/2 xícara de frutas vermelhas (morangos, framboesas)",
                    "Granola ou nozes para decorar"
                ],
                instructions: [
                    "Em um pote, misture a chia com o leite e o mel",
                    "Mexa bem para não formar grumos",
                    "Deixe na geladeira por no mínimo 2 horas (de preferência durante a noite)",
                    "Antes de servir, adicione as frutas",
                    "Decore com granola ou nozes",
                    "Sirva gelado"
                ],
                time: "5 minutos + 2h geladeira",
                difficulty: "Fácil",
                tip: "Quanto mais tempo deixar na geladeira, mais cremoso fica!",
                emoji: "🍓"
            },
            {
                name: "Bolo de Canela Rápido",
                ingredients: [
                    "1 xícara de farinha de aveia",
                    "2 ovos",
                    "1/2 xícara de açúcar demerara",
                    "1/2 xícara de leite",
                    "2 colheres de óleo de coco",
                    "1 colher de chá de canela em pó",
                    "1 colher de fermento em pó",
                    "Um pitada de sal"
                ],
                instructions: [
                    "Pré-aqueça o forno a 180°C",
                    "Misture os ingredientes secos em uma tigela",
                    "Em outra tigela, misture ovos, açúcar, leite e óleo",
                    "Junte as duas misturas sem bater demais",
                    "Despeje em uma forma untada",
                    "Asse por 25-30 minutos ou até dourar",
                    "Deixe esfriar antes de cortar"
                ],
                time: "35 minutos",
                difficulty: "Fácil",
                tip: "Adicione nozes ou passas se desejar!",
                emoji: "🍞"
            }
        ];
    }
    
    getItalianRecipesList() {
        return [
            {
                name: "Carbonara Italiana Autêntica",
                ingredients: [
                    "400g de macarrão espaguete",
                    "200g de bacon em cubos",
                    "4 ovos",
                    "100g de queijo parmesão ralado",
                    "2 dentes de alho",
                    "Sal e pimenta do reino",
                    "2 colheres de azeite"
                ],
                instructions: [
                    "Cozinhe o macarrão conforme instruções",
                    "Frite o bacon até ficar crocante",
                    "Bata os ovos com o parmesão",
                    "Refogue o alho no azeite",
                    "Misture o macarrão com o bacon",
                    "Adicione a mistura de ovos e queijo",
                    "Mexa rapidamente para não cozinhar os ovos",
                    "Tempere com sal e pimenta"
                ],
                time: "20 minutos",
                difficulty: "Médio",
                tip: "O segredo é mexer rapidamente para criar um creme suave!",
                emoji: "🍝"
            },
            {
                name: "Risotto de Cogumelos (Risotto ai Funghi)",
                ingredients: [
                    "300g de arroz arbório",
                    "200g de cogumelos variados",
                    "1 cebola média picada",
                    "2 dentes de alho",
                    "1 litro de caldo de legumes quente",
                    "100ml de vinho branco seco",
                    "50g de queijo parmesão ralado",
                    "3 colheres de azeite extra virgem",
                    "Sal, pimenta e salsinha fresca"
                ],
                instructions: [
                    "Refogue a cebola e alho no azeite até ficarem transparentes",
                    "Adicione o arroz e mexa até ficar translúcido",
                    "Adicione o vinho branco e deixe evaporar",
                    "Adicione o caldo quente aos poucos, mexendo sempre",
                    "Refogue os cogumelos separadamente",
                    "Quando o arroz estiver quase pronto, incorpore os cogumelos",
                    "Finalize com parmesão, salsinha, sal e pimenta",
                    "Sirva imediatamente cremoso"
                ],
                time: "35 minutos",
                difficulty: "Médio",
                tip: "Mexa constantemente e adicione o caldo aos poucos para o cremoso perfeito!",
                emoji: "🍚"
            },
            {
                name: "Pizza Margherita Tradicional",
                ingredients: [
                    "500g de farinha de trigo",
                    "300ml de água morna",
                    "10g de fermento biológico",
                    "2 colheres de azeite",
                    "1 colher de sal",
                    "200g de molho de tomate",
                    "250g de mussarela de búfala",
                    "Folhas de manjericão fresco",
                    "Azeite extra virgem para finalizar"
                ],
                instructions: [
                    "Misture farinha, água, fermento, azeite e sal até formar massa",
                    "Sove por 10 minutos e deixe descansar por 1 hora",
                    "Pré-aqueça o forno a 250°C",
                    "Abra a massa em formato de pizza",
                    "Espalhe o molho de tomate",
                    "Distribua a mussarela",
                    "Asse por 8-10 minutos até dourar",
                    "Finalize com manjericão fresco e azeite"
                ],
                time: "1h30 (com descanso)",
                difficulty: "Médio",
                tip: "Use um forno bem quente e pedra de pizza para resultado perfeito!",
                emoji: "🍕"
            }
        ];
    }
    
    getChickenRecipesList() {
        return [
            {
                name: "Frango Grelhado com Ervas Mediterrâneas",
                ingredients: [
                    "4 peitos de frango (sem pele)",
                    "3 colheres de azeite extra virgem",
                    "2 dentes de alho picados",
                    "1 colher de sopa de alecrim fresco",
                    "1 colher de sopa de tomilho",
                    "1 colher de chá de orégano",
                    "Sal e pimenta do reino a gosto",
                    "Suco de 1 limão"
                ],
                instructions: [
                    "Tempere o frango com sal e pimenta",
                    "Misture o azeite com alho, ervas e suco de limão",
                    "Pincele a mistura sobre o frango",
                    "Deixe marinar por 15 minutos",
                    "Grelhe em frigideira antiaderente por 6-7 minutos de cada lado",
                    "Sirva com salada verde"
                ],
                time: "25 minutos",
                difficulty: "Fácil",
                tip: "Para ficar ainda mais saboroso, deixe marinar por 2 horas na geladeira!",
                emoji: "🍗"
            },
            {
                name: "Frango ao Molho de Tomate e Manjericão",
                ingredients: [
                    "500g de peito de frango em cubos",
                    "400g de tomate pelado",
                    "1 cebola média picada",
                    "3 dentes de alho",
                    "Folhas de manjericão fresco",
                    "2 colheres de azeite",
                    "Sal, pimenta e açúcar",
                    "Queijo parmesão ralado"
                ],
                instructions: [
                    "Tempere o frango com sal e pimenta",
                    "Refogue a cebola e alho no azeite",
                    "Adicione o frango e doure por todos os lados",
                    "Adicione o tomate pelado e deixe cozinhar por 15 minutos",
                    "Tempere com sal, pimenta e uma pitada de açúcar",
                    "Finalize com manjericão fresco",
                    "Sirva com parmesão ralado por cima"
                ],
                time: "30 minutos",
                difficulty: "Fácil",
                tip: "O açúcar ajuda a balancear a acidez do tomate!",
                emoji: "🍗"
            },
            {
                name: "Frango Xadrez com Vegetais",
                ingredients: [
                    "400g de peito de frango em cubos",
                    "1 pimentão vermelho em tiras",
                    "1 pimentão amarelo em tiras",
                    "1 cebola em cubos",
                    "2 dentes de alho",
                    "Molho de soja",
                    "1 colher de gengibre ralado",
                    "2 colheres de óleo",
                    "Amendoim ou castanha de caju"
                ],
                instructions: [
                    "Tempere o frango com sal e pimenta",
                    "Grelhe o frango até dourar e reserve",
                    "Refogue a cebola, alho e gengibre no óleo",
                    "Adicione os pimentões e refogue",
                    "Volte o frango à frigideira",
                    "Adicione molho de soja a gosto",
                    "Finalize com amendoim ou castanha",
                    "Sirva com arroz branco"
                ],
                time: "25 minutos",
                difficulty: "Fácil",
                tip: "Corte todos os ingredientes do mesmo tamanho para cozimento uniforme!",
                emoji: "🍗"
            }
        ];
    }
    
    // Função auxiliar para selecionar receita com anti-repetição
    selectRecipeWithRotation(recipesList, categoryKey) {
        // Remove a última receita usada da lista (se existir)
        const availableRecipes = recipesList.filter(recipe => 
            recipe.name !== this.lastRecipeByCategory[categoryKey]
        );
        
        // Se só tinha uma receita, usa todas (sem opções para evitar repetição)
        const recipesToChooseFrom = availableRecipes.length > 0 ? availableRecipes : recipesList;
        
        // Seleciona aleatoriamente
        const selectedRecipe = recipesToChooseFrom[Math.floor(Math.random() * recipesToChooseFrom.length)];
        
        // Armazena como última receita usada desta categoria
        this.lastRecipeByCategory[categoryKey] = selectedRecipe.name;
        
        return selectedRecipe;
    }
    
    // Função auxiliar para formatar receita
    formatCategoryRecipe(recipe, availableIngredients = null) {
        const nutritionalTable = this.generateNutritionalTable(recipe.name, recipe.ingredients, 4);
        
        let verificationHTML = '';
        
        // Se houver ingredientes disponíveis do usuário, mostra verificação
        if (availableIngredients && availableIngredients.length > 0) {
            const userIngredients = availableIngredients.map(ing => ing.toLowerCase().trim());
            const recipeIngredients = recipe.ingredients.map(ing => ing.toLowerCase().trim());
            
            const usedIngredients = [];
            const unusedIngredients = [];
            
            for (const userIng of userIngredients) {
                const found = recipeIngredients.some(recipeIng => {
                    return recipeIng === userIng || 
                           recipeIng.includes(userIng) || 
                           userIng.includes(recipeIng);
                });
                
                if (found) {
                    const originalIng = recipe.ingredients.find(ing => {
                        const lowerIng = ing.toLowerCase().trim();
                        return lowerIng === userIng || 
                               lowerIng.includes(userIng) || 
                               userIng.includes(lowerIng);
                    }) || userIng;
                    usedIngredients.push(originalIng);
                } else {
                    unusedIngredients.push(userIng);
                }
            }
            
            if (usedIngredients.length > 0) {
                verificationHTML += `**✅ Ingredientes Utilizados:**\n${usedIngredients.map(ing => `• ${ing}`).join('\n')}`;
            }
            
            if (unusedIngredients.length > 0) {
                if (verificationHTML) verificationHTML += '\n\n';
                verificationHTML += `**⚠️ Ingredientes Não Utilizados:**\n${unusedIngredients.map(ing => `• ${ing}`).join('\n')}`;
            }
        }
        
        return `${recipe.emoji} **${recipe.name}**

Perfeito para qualquer momento do dia!

**⏱️ Tempo:** ${recipe.time} | **📊 Dificuldade:** ${recipe.difficulty}

**🥘 Ingredientes:**
${recipe.ingredients.map(ing => `• ${ing}`).join('\n')}

**👨‍🍳 Modo de Preparo:**
${recipe.instructions.map((step, i) => `${i + 1}. ${step}`).join('\n')}

${nutritionalTable}

${verificationHTML ? verificationHTML + '\n\n' : ''}**💡 Dica:** ${recipe.tip}

Quer outras opções? Posso sugerir mais receitas! 😊`;
    }
    
    getDessertResponse(message) {
        // Armazena o contexto da sugestão
        this.lastSuggestionContext = "sobremesa";
        
        // Seleciona receita com rotação e anti-repetição
        const recipe = this.selectRecipeWithRotation(this.getDessertRecipesList(), 'dessert');
        
        // Verifica se há ingredientes do usuário disponíveis
        const availableIngredients = this.lastIngredients || null;
        
        return this.formatCategoryRecipe(recipe, availableIngredients);
    }

    getHealthyResponse(message) {
        // Seleciona receita com rotação e anti-repetição
        const recipe = this.selectRecipeWithRotation(this.getHealthyRecipesList(), 'healthy');
        
        // Verifica se há ingredientes do usuário disponíveis
        const availableIngredients = this.lastIngredients || null;
        
        return this.formatCategoryRecipe(recipe, availableIngredients);
    }

    getVegetarianResponse(message) {
        const ingredients = [
            "300g de arroz arbório",
            "200g de cogumelos variados",
            "8 aspargos cortados em pedaços",
            "1 cebola média picada",
            "2 dentes de alho",
            "1 litro de caldo de legumes",
            "100g de queijo parmesão ralado",
            "3 colheres de azeite",
            "Sal, pimenta e ervas frescas"
        ];
        
        const nutritionalTable = this.generateNutritionalTable("Risotto de Cogumelos e Aspargos", ingredients, 4);
        
        return `🌱 **Risotto de Cogumelos e Aspargos**

Um prato sofisticado e totalmente vegetariano!

**⏱️ Tempo:** 35 minutos | **📊 Dificuldade:** Médio

**🥘 Ingredientes:**
• 300g de arroz arbório
• 200g de cogumelos variados
• 8 aspargos cortados em pedaços
• 1 cebola média picada
• 2 dentes de alho
• 1 litro de caldo de legumes
• 100g de queijo parmesão ralado
• 3 colheres de azeite
• Sal, pimenta e ervas frescas

**👨‍🍳 Modo de Preparo:**
1. Refogue a cebola e alho no azeite
2. Adicione o arroz e mexa até ficar translúcido
3. Adicione o caldo aos poucos, mexendo sempre
4. Refogue os cogumelos separadamente
5. Cozinhe os aspargos no vapor
6. Quando o arroz estiver al dente, incorpore os cogumelos
7. Finalize com parmesão e aspargos
8. Tempere com ervas frescas

${nutritionalTable}

**💡 Dica:** O segredo é mexer constantemente e adicionar o caldo aos poucos!

Quer uma versão vegana? Posso adaptar sem o parmesão! 🌿`;
    }

    getQuickMealResponse(message) {
        // Seleciona receita com rotação e anti-repetição
        const recipe = this.selectRecipeWithRotation(this.getQuickRecipesList(), 'quick');
        
        // Verifica se há ingredientes do usuário disponíveis
        const availableIngredients = this.lastIngredients || null;
        
        return this.formatCategoryRecipe(recipe, availableIngredients);
    }

    getIngredientBasedResponse(message) {
        return `🧄 **Receita Personalizada com Seus Ingredientes**

Baseado no que você tem em casa, aqui estão algumas sugestões criativas:

**🍳 Opções Rápidas:**
• **Salada Completa:** Misture seus vegetais com azeite, limão e ervas
• **Refogado Simples:** Refogue tudo em azeite com alho e cebola
• **Sopa Nutritiva:** Cozinhe os ingredientes em caldo de legumes

**👨‍🍳 Dica Geral:**
1. Comece sempre refogando alho e cebola
2. Adicione os ingredientes por ordem de cozimento
3. Tempere com sal, pimenta e ervas frescas
4. Finalize com azeite e suco de limão

**💡 Quer algo específico?** Me conte exatamente quais ingredientes você tem e eu criarei uma receita personalizada para você!

Posso ajudar com técnicas de preparo ou sugestões de combinações! 🎯`;
    }

    getGeneralCulinaryResponse(message) {
        const lowerMessage = message.toLowerCase().trim();
        
        // Respostas mais específicas baseadas no que foi dito
        if (lowerMessage.includes('olá') || lowerMessage.includes('oi') || lowerMessage.includes('hello')) {
            return `👋 **Olá!** Que bom ter você aqui! 

Sou seu Chef IA e estou pronto para te ajudar com receitas incríveis! 

**O que você gostaria de cozinhar hoje?** 
• 🍕 Pizza
• 🍰 Bolos
• 🍗 Frango
• 🍝 Massas
• 🥗 Saladas
• 🍰 Sobremesas

Ou me conte o que você tem em casa e eu crio uma receita personalizada! 😊`;
        }
        
        if (lowerMessage.includes('ajuda') || lowerMessage.includes('help')) {
            return `🤝 **Como posso te ajudar?**

Sou especialista em culinária e posso te ajudar com:

**📚 Receitas Completas:** Ingredientes, instruções e dicas
**⏰ Receitas Rápidas:** Para quando você tem pouco tempo
**🥗 Opções Saudáveis:** Versões light e nutritivas
**🌱 Dietas Especiais:** Vegetariano, vegano, sem glúten
**👨‍🍳 Técnicas:** Dicas profissionais de cozinha

**Exemplos do que você pode pedir:**
• "Receita de bolo de chocolate"
• "Tenho frango e arroz, o que fazer?"
• "Algo saudável para o jantar"
• "Sobremesa rápida"

O que você gostaria de cozinhar? 🍳`;
        }
        
        // Resposta padrão mais direta
        return `🤔 **Hmm, não entendi exatamente o que você quer...**

Mas não tem problema! Posso te ajudar com receitas de:

**🍰 Sobremesas:** Bolos, tortas, pudins
**🍕 Pratos Principais:** Pizza, frango, massas
**🥗 Saudáveis:** Saladas, bowls, refogados
**⚡ Rápidos:** Para quando você tem pressa

**Me diga especificamente o que você quer:**
• "Quero uma receita de [prato]"
• "Tenho [ingredientes]"
• "Algo [saudável/rápido/vegetariano]"

Vamos cozinhar algo delicioso! 😊`;
    }

    // ===================== SISTEMA DE DETECÇÃO DE "OUTRA RECEITA" =====================

    isRequestingAnotherRecipe(message) {
        const anotherRecipePhrases = [
            // Frases diretas
            'quero outra receita',
            'me traga outra receita',
            'me traga mais receita',
            'me traga mais receitas',
            'quero mais receita',
            'quero mais receitas',
            'me traga outra',
            'me traga mais uma',
            'quero outra',
            'quero mais uma',
            'me dê outra receita',
            'me dê mais receita',
            'me dê mais receitas',
            'me dê outra',
            'me dê mais uma',
            'me sugira outra receita',
            'me sugira mais receita',
            'me sugira mais receitas',
            'me sugira outra',
            'me sugira mais uma',
            
            // Frases com variações
            'que receitas diferentes',
            'que receitas diferentes você tem',
            'que outras receitas',
            'que outras receitas você tem',
            'que mais receitas',
            'que mais receitas você tem',
            'outras opções de receita',
            'outras opções de receitas',
            'mais opções de receita',
            'mais opções de receitas',
            'outras sugestões de receita',
            'outras sugestões de receitas',
            'mais sugestões de receita',
            'mais sugestões de receitas',
            
            // Frases com especificações
            'faça uma receita pra mim',
            'faça uma receita para mim',
            'faça uma receita pra mim saudável',
            'faça uma receita para mim saudável',
            'faça uma receita pra mim rápida',
            'faça uma receita para mim rápida',
            'faça uma receita pra mim diferente',
            'faça uma receita para mim diferente',
            'crie uma receita pra mim',
            'crie uma receita para mim',
            'crie uma receita pra mim saudável',
            'crie uma receita para mim saudável',
            'crie uma receita pra mim rápida',
            'crie uma receita para mim rápida',
            'crie uma receita pra mim diferente',
            'crie uma receita para mim diferente',
            
            // Frases com "novo" ou "nova"
            'quero uma nova receita',
            'quero um novo prato',
            'me traga uma nova receita',
            'me traga um novo prato',
            'me sugira uma nova receita',
            'me sugira um novo prato',
            'me dê uma nova receita',
            'me dê um novo prato',
            
            // Frases com "diferente"
            'quero algo diferente',
            'quero uma receita diferente',
            'quero um prato diferente',
            'me traga algo diferente',
            'me traga uma receita diferente',
            'me traga um prato diferente',
            'me sugira algo diferente',
            'me sugira uma receita diferente',
            'me sugira um prato diferente',
            'me dê algo diferente',
            'me dê uma receita diferente',
            'me dê um prato diferente',
            
            // Frases com "mais"
            'quero mais',
            'me traga mais',
            'me sugira mais',
            'me dê mais',
            'quero mais opções',
            'me traga mais opções',
            'me sugira mais opções',
            'me dê mais opções',
            
            // Frases com "outro" ou "outra"
            'quero outro',
            'quero outra',
            'me traga outro',
            'me traga outra',
            'me sugira outro',
            'me sugira outra',
            'me dê outro',
            'me dê outra',
            
            // Frases com "próximo" ou "próxima"
            'quero a próxima receita',
            'quero o próximo prato',
            'me traga a próxima receita',
            'me traga o próximo prato',
            'me sugira a próxima receita',
            'me sugira o próximo prato',
            'me dê a próxima receita',
            'me dê o próximo prato',
            
            // Frases com "seguinte"
            'quero a seguinte receita',
            'quero o seguinte prato',
            'me traga a seguinte receita',
            'me traga o seguinte prato',
            'me sugira a seguinte receita',
            'me sugira o seguinte prato',
            'me dê a seguinte receita',
            'me dê o seguinte prato'
        ];

        return anotherRecipePhrases.some(phrase => message.includes(phrase));
    }

    getAnotherRecipeResponse(message) {
        try {
            console.log('Gerando nova receita...');
            
            // Detecta se há especificações na mensagem
            const isHealthy = message.includes('saudável') || message.includes('saudavel') || message.includes('light') || message.includes('fit');
            const isQuick = message.includes('rápida') || message.includes('rapida') || message.includes('rápido') || message.includes('rapido') || message.includes('express');
            const isDessert = message.includes('sobremesa') || message.includes('doce') || message.includes('sobremesas') || message.includes('doces');
            const isVegetarian = message.includes('vegetariano') || message.includes('vegano') || message.includes('vegetariana') || message.includes('vegana');
            
            // Seleciona o tipo de receita baseado nas especificações
            let recipeType;
            if (isDessert) {
                recipeType = 'dessert';
            } else if (isHealthy) {
                recipeType = 'healthy';
            } else if (isQuick) {
                recipeType = 'quick';
            } else if (isVegetarian) {
                recipeType = 'vegetarian';
            } else {
                // Seleciona aleatoriamente entre os tipos disponíveis
                const types = ['cake', 'pizza', 'chicken', 'pasta', 'healthy', 'vegetarian', 'quick'];
                recipeType = types[Math.floor(Math.random() * types.length)];
            }
            
            // Gera a receita baseada no tipo selecionado
            switch (recipeType) {
                case 'cake':
                    return this.getCakeResponse(message);
                case 'pizza':
                    return this.getPizzaResponse(message);
                case 'chicken':
                    return this.getChickenResponse(message);
                case 'pasta':
                    return this.getPastaResponse(message);
                case 'dessert':
                    return this.getDessertResponse(message);
                case 'healthy':
                    return this.getHealthyResponse(message);
                case 'vegetarian':
                    return this.getVegetarianResponse(message);
                case 'quick':
                    return this.getQuickMealResponse(message);
                default:
                    return this.getRandomRecipeResponse();
            }
            
        } catch (error) {
            console.error('Erro ao gerar nova receita:', error);
            return this.getRandomRecipeResponse();
        }
    }

    getRandomRecipeResponse() {
        const randomRecipes = [
            {
                name: "Frango Xadrez com Vegetais",
                description: "Um prato colorido e saboroso, perfeito para qualquer refeição!",
                ingredients: [
                    "400g de peito de frango em cubos",
                    "1 pimentão vermelho em tiras",
                    "1 pimentão amarelo em tiras",
                    "1 cebola em cubos",
                    "2 dentes de alho picados",
                    "1 colher de sopa de gengibre ralado",
                    "3 colheres de molho de soja",
                    "2 colheres de óleo de gergelim",
                    "1 colher de açúcar",
                    "Sal e pimenta a gosto"
                ],
                instructions: [
                    "Tempere o frango com sal e pimenta",
                    "Aqueça o óleo em uma frigideira grande",
                    "Grelhe o frango até dourar e reserve",
                    "Refogue os pimentões e cebola no mesmo óleo",
                    "Adicione o alho e gengibre",
                    "Volte o frango à frigideira",
                    "Tempere com molho de soja e açúcar",
                    "Misture bem e sirva quente"
                ],
                time: "25 minutos",
                difficulty: "Fácil",
                tips: "Sirva com arroz branco para uma refeição completa!"
            },
            {
                name: "Salada de Quinoa com Abacate",
                description: "Uma salada nutritiva e refrescante, rica em proteínas!",
                ingredients: [
                    "1 xícara de quinoa cozida",
                    "1 abacate maduro em cubos",
                    "1 tomate cereja cortado ao meio",
                    "1/2 pepino em cubos",
                    "1/4 de cebola roxa fatiada",
                    "2 colheres de azeite extra virgem",
                    "Suco de 1 limão",
                    "Sal, pimenta e coentro a gosto",
                    "Sementes de girassol (opcional)"
                ],
                instructions: [
                    "Misture a quinoa com o abacate em uma tigela",
                    "Adicione o tomate, pepino e cebola",
                    "Tempere com azeite, suco de limão, sal e pimenta",
                    "Misture delicadamente",
                    "Finalize com coentro e sementes de girassol",
                    "Sirva imediatamente"
                ],
                time: "15 minutos",
                difficulty: "Fácil",
                tips: "Perfeita para almoços leves e nutritivos!"
            },
            {
                name: "Risotto de Camarão e Ervas",
                description: "Um risotto cremoso e sofisticado com camarões frescos!",
                ingredients: [
                    "300g de arroz arbório",
                    "200g de camarões limpos",
                    "1 cebola média picada",
                    "2 dentes de alho",
                    "1 litro de caldo de peixe",
                    "100ml de vinho branco",
                    "100g de queijo parmesão ralado",
                    "2 colheres de manteiga",
                    "2 colheres de azeite",
                    "Manjericão, salsa e tomilho fresco",
                    "Sal e pimenta a gosto"
                ],
                instructions: [
                    "Refogue a cebola e alho no azeite",
                    "Adicione o arroz e mexa até ficar translúcido",
                    "Adicione o vinho e deixe evaporar",
                    "Adicione o caldo aos poucos, mexendo sempre",
                    "Grelhe os camarões separadamente",
                    "Quando o arroz estiver al dente, incorpore os camarões",
                    "Finalize com manteiga, parmesão e ervas frescas",
                    "Tempere com sal e pimenta"
                ],
                time: "30 minutos",
                difficulty: "Médio",
                tips: "O segredo é mexer constantemente para ficar cremoso!"
            }
        ];

        const selectedRecipe = randomRecipes[Math.floor(Math.random() * randomRecipes.length)];
        const nutritionalTable = this.generateNutritionalTable(selectedRecipe.name, selectedRecipe.ingredients, 4);
        
        return `🍽️ **${selectedRecipe.name}**

${selectedRecipe.description}

**⏱️ Tempo:** ${selectedRecipe.time} | **📊 Dificuldade:** ${selectedRecipe.difficulty}

**🥘 Ingredientes:**
${selectedRecipe.ingredients.map(ing => `• ${ing}`).join('\n')}

**👨‍🍳 Modo de Preparo:**
${selectedRecipe.instructions.map((step, i) => `${i + 1}. ${step}`).join('\n')}

${nutritionalTable}

**💡 Dica:** ${selectedRecipe.tips}

Quer que eu sugira outras receitas ou variações desta? 😊`;
    }

    // ===================== SISTEMA DE DETECÇÃO DE REFEIÇÕES COMPLETAS =====================

    isRequestingCompleteMeal(message) {
        const completeMealPhrases = [
            // Almoço
            'quero um almoço completo',
            'quero um almoço',
            'gostaria de um almoço',
            'gostaria de um almoço completo',
            'me faça um almoço',
            'me sugira um almoço',
            'me dê um almoço',
            'almoço completo',
            'almoço para hoje',
            'almoço de hoje',
            'cardápio do almoço',
            'menu do almoço',
            'refeição do almoço',
            
            // Jantar
            'quero um jantar completo',
            'quero um jantar',
            'gostaria de um jantar',
            'gostaria de um jantar completo',
            'me faça um jantar',
            'me sugira um jantar',
            'me dê um jantar',
            'jantar completo',
            'jantar para hoje',
            'jantar de hoje',
            'cardápio do jantar',
            'menu do jantar',
            'refeição do jantar',
            
            // Café da manhã
            'quero um café da manhã completo',
            'quero um café da manhã',
            'gostaria de um café da manhã',
            'gostaria de um café da manhã completo',
            'me faça um café da manhã',
            'me sugira um café da manhã',
            'me dê um café da manhã',
            'café da manhã completo',
            'café da manhã para hoje',
            'café da manhã de hoje',
            'cardápio do café da manhã',
            'menu do café da manhã',
            'refeição do café da manhã',
            
            // Refeições gerais
            'quero uma refeição completa',
            'quero uma refeição',
            'gostaria de uma refeição',
            'gostaria de uma refeição completa',
            'me faça uma refeição',
            'me sugira uma refeição',
            'me dê uma refeição',
            'refeição completa',
            'refeição para hoje',
            'refeição de hoje',
            'cardápio completo',
            'menu completo',
            'menu para hoje',
            'cardápio para hoje',
            
            // Específicos
            'quero um prato completo',
            'quero um prato',
            'gostaria de um prato',
            'gostaria de um prato completo',
            'me faça um prato',
            'me sugira um prato',
            'me dê um prato',
            'prato completo',
            'prato para hoje',
            'prato de hoje',
            
            // Com especificações
            'quero um almoço saudável',
            'quero um jantar saudável',
            'quero um café da manhã saudável',
            'quero uma refeição saudável',
            'gostaria de um almoço saudável',
            'gostaria de um jantar saudável',
            'gostaria de um café da manhã saudável',
            'gostaria de uma refeição saudável',
            'quero um almoço rápido',
            'quero um jantar rápido',
            'quero um café da manhã rápido',
            'quero uma refeição rápida',
            'gostaria de um almoço rápido',
            'gostaria de um jantar rápido',
            'gostaria de um café da manhã rápido',
            'gostaria de uma refeição rápida',
            'quero um almoço light',
            'quero um jantar light',
            'quero um café da manhã light',
            'quero uma refeição light',
            'gostaria de um almoço light',
            'gostaria de um jantar light',
            'gostaria de um café da manhã light',
            'gostaria de uma refeição light',
            
            // Variações
            'me sugira um almoço completo',
            'me sugira um jantar completo',
            'me sugira um café da manhã completo',
            'me sugira uma refeição completa',
            'me dê um almoço completo',
            'me dê um jantar completo',
            'me dê um café da manhã completo',
            'me dê uma refeição completa',
            'me faça um almoço completo',
            'me faça um jantar completo',
            'me faça um café da manhã completo',
            'me faça uma refeição completa',
            
            // Variações adicionais com "gostaria de"
            'gostaria de um almoço',
            'gostaria de um jantar',
            'gostaria de um café da manhã',
            'gostaria de uma refeição',
            'gostaria de um prato',
            
            // Variações com "preciso de"
            'preciso de um almoço',
            'preciso de um jantar',
            'preciso de um café da manhã',
            'preciso de uma refeição',
            'preciso de um prato',
            'preciso de um almoço completo',
            'preciso de um jantar completo',
            'preciso de um café da manhã completo',
            'preciso de uma refeição completa',
            'preciso de um prato completo',
            
            // Variações com "pode me fazer"
            'pode me fazer um almoço',
            'pode me fazer um jantar',
            'pode me fazer um café da manhã',
            'pode me fazer uma refeição',
            'pode me fazer um prato',
            'pode me fazer um almoço completo',
            'pode me fazer um jantar completo',
            'pode me fazer um café da manhã completo',
            'pode me fazer uma refeição completa',
            'pode me fazer um prato completo'
        ];

        return completeMealPhrases.some(phrase => message.includes(phrase));
    }

    getCompleteMealResponse(message) {
        try {
            console.log('Gerando refeição completa...');
            
            // Detecta o tipo de refeição
            const isLunch = message.includes('almoço') || message.includes('almoco');
            const isDinner = message.includes('jantar');
            const isBreakfast = message.includes('café da manhã') || message.includes('cafe da manha') || message.includes('café') || message.includes('cafe');
            const isHealthy = message.includes('saudável') || message.includes('saudavel') || message.includes('light') || message.includes('fit');
            const isQuick = message.includes('rápido') || message.includes('rapido') || message.includes('rápida') || message.includes('rapida') || message.includes('express');
            
            // Determina o tipo de refeição
            let mealType;
            if (isBreakfast) {
                mealType = 'breakfast';
            } else if (isLunch) {
                mealType = 'lunch';
            } else if (isDinner) {
                mealType = 'dinner';
            } else {
                // Se não especificou, assume almoço
                mealType = 'lunch';
            }
            
            // Gera o menu baseado no tipo e especificações
            return this.generateCompleteMeal(mealType, isHealthy, isQuick);
            
        } catch (error) {
            console.error('Erro ao gerar refeição completa:', error);
            return this.generateCompleteMeal('lunch', false, false);
        }
    }

    generateCompleteMeal(mealType, isHealthy, isQuick) {
        const meals = {
            breakfast: {
                name: "Café da Manhã Completo",
                emoji: "🌅",
                mainDish: isHealthy ? "Aveia com Frutas e Mel" : "Panquecas de Banana",
                sideDish: isHealthy ? "Smoothie Verde" : "Suco de Laranja Natural",
                drink: "Café ou Chá",
                time: isQuick ? "10 minutos" : "20 minutos"
            },
            lunch: {
                name: "Almoço Completo",
                emoji: "🍽️",
                mainDish: isHealthy ? "Frango Grelhado com Quinoa" : "Strogonoff de Frango",
                sideDish: isHealthy ? "Salada Mista com Abacate" : "Arroz Branco e Batata Frita",
                drink: "Suco Natural ou Refrigerante",
                time: isQuick ? "25 minutos" : "45 minutos"
            },
            dinner: {
                name: "Jantar Completo",
                emoji: "🌙",
                mainDish: isHealthy ? "Salmão Grelhado com Vegetais" : "Lasanha à Bolonhesa",
                sideDish: isHealthy ? "Salada de Rúcula e Tomate" : "Pão de Alho",
                drink: "Vinho ou Suco",
                time: isQuick ? "20 minutos" : "60 minutos"
            }
        };

        const meal = meals[mealType];
        
        return `🍽️ **${meal.emoji} ${meal.name}${isHealthy ? ' Saudável' : ''}${isQuick ? ' Rápido' : ''}**

Perfeito! Aqui está um menu completo e equilibrado para você:

**🍖 Prato Principal:**
${meal.mainDish}

**🥗 Acompanhamento:**
${meal.sideDish}

**🥤 Bebida:**
${meal.drink}

**⏱️ Tempo Total:** ${meal.time}

**💡 Dica:** Este menu oferece uma combinação equilibrada de proteínas, carboidratos e vegetais para uma refeição nutritiva e saborosa!

Quer que eu detalhe a receita de algum desses pratos ou sugira variações? 😊`;
    }

    // ===================== SISTEMA DE TABELAS NUTRICIONAIS =====================

    generateNutritionalTable(recipeName, ingredients, servings = 4) {
        try {
            // Base de dados nutricional simplificada (valores por 100g)
            const nutritionalData = {
                // Proteínas
                'frango': { calories: 165, protein: 31, carbs: 0, fat: 3.6, fiber: 0 },
                'carne': { calories: 250, protein: 26, carbs: 0, fat: 15, fiber: 0 },
                'peixe': { calories: 206, protein: 22, carbs: 0, fat: 12, fiber: 0 },
                'salmão': { calories: 208, protein: 25, carbs: 0, fat: 12, fiber: 0 },
                'ovo': { calories: 155, protein: 13, carbs: 1.1, fat: 11, fiber: 0 },
                'queijo': { calories: 113, protein: 7, carbs: 1, fat: 9, fiber: 0 },
                'leite': { calories: 42, protein: 3.4, carbs: 5, fat: 1, fiber: 0 },
                'iogurte': { calories: 59, protein: 10, carbs: 3.6, fat: 0.4, fiber: 0 },
                
                // Carboidratos
                'arroz': { calories: 130, protein: 2.7, carbs: 28, fat: 0.3, fiber: 0.4 },
                'quinoa': { calories: 120, protein: 4.4, carbs: 22, fat: 1.9, fiber: 2.8 },
                'batata': { calories: 77, protein: 2, carbs: 17, fat: 0.1, fiber: 2.2 },
                'pão': { calories: 265, protein: 9, carbs: 49, fat: 3.2, fiber: 2.7 },
                'farinha': { calories: 364, protein: 10, carbs: 76, fat: 1, fiber: 2.7 },
                'açúcar': { calories: 387, protein: 0, carbs: 100, fat: 0, fiber: 0 },
                'aveia': { calories: 389, protein: 17, carbs: 66, fat: 7, fiber: 11 },
                
                // Vegetais
                'tomate': { calories: 18, protein: 0.9, carbs: 3.9, fat: 0.2, fiber: 1.2 },
                'cebola': { calories: 40, protein: 1.1, carbs: 9.3, fat: 0.1, fiber: 1.7 },
                'alho': { calories: 149, protein: 6.4, carbs: 33, fat: 0.5, fiber: 2.1 },
                'cenoura': { calories: 41, protein: 0.9, carbs: 9.6, fat: 0.2, fiber: 2.8 },
                'pimentão': { calories: 31, protein: 1, carbs: 7.3, fat: 0.3, fiber: 2.5 },
                'abobrinha': { calories: 17, protein: 1.2, carbs: 3.4, fat: 0.2, fiber: 1 },
                'berinjela': { calories: 25, protein: 1, carbs: 6, fat: 0.2, fiber: 3 },
                'brócolis': { calories: 34, protein: 2.8, carbs: 7, fat: 0.4, fiber: 2.6 },
                'espinafre': { calories: 23, protein: 2.9, carbs: 3.6, fat: 0.4, fiber: 2.2 },
                'alface': { calories: 15, protein: 1.4, carbs: 2.9, fat: 0.2, fiber: 1.3 },
                'rúcula': { calories: 25, protein: 2.6, carbs: 3.7, fat: 0.7, fiber: 1.6 },
                
                // Frutas
                'banana': { calories: 89, protein: 1.1, carbs: 23, fat: 0.3, fiber: 2.6 },
                'maçã': { calories: 52, protein: 0.3, carbs: 14, fat: 0.2, fiber: 2.4 },
                'laranja': { calories: 47, protein: 0.9, carbs: 12, fat: 0.1, fiber: 2.4 },
                'limão': { calories: 29, protein: 1.1, carbs: 9, fat: 0.3, fiber: 2.8 },
                'abacate': { calories: 160, protein: 2, carbs: 9, fat: 15, fiber: 7 },
                'morango': { calories: 32, protein: 0.7, carbs: 8, fat: 0.3, fiber: 2 },
                
                // Gorduras e óleos
                'azeite': { calories: 884, protein: 0, carbs: 0, fat: 100, fiber: 0 },
                'manteiga': { calories: 717, protein: 0.9, carbs: 0.1, fat: 81, fiber: 0 },
                'óleo': { calories: 884, protein: 0, carbs: 0, fat: 100, fiber: 0 },
                
                // Legumes
                'feijão': { calories: 127, protein: 8.7, carbs: 23, fat: 0.5, fiber: 7.4 },
                'lentilha': { calories: 116, protein: 9, carbs: 20, fat: 0.4, fiber: 7.9 },
                'grão-de-bico': { calories: 164, protein: 8.9, carbs: 27, fat: 2.6, fiber: 7.6 },
                
                // Massas
                'massa': { calories: 131, protein: 5, carbs: 25, fat: 1.1, fiber: 1.8 },
                'macarrão': { calories: 131, protein: 5, carbs: 25, fat: 1.1, fiber: 1.8 },
                'espaguete': { calories: 131, protein: 5, carbs: 25, fat: 1.1, fiber: 1.8 }
            };

            // Calcula valores nutricionais baseado nos ingredientes
            let totalCalories = 0;
            let totalProtein = 0;
            let totalCarbs = 0;
            let totalFat = 0;
            let totalFiber = 0;

            ingredients.forEach(ingredient => {
                const lowerIngredient = ingredient.toLowerCase();
                
                // Procura por correspondências na base de dados
                for (const [key, nutrition] of Object.entries(nutritionalData)) {
                    if (lowerIngredient.includes(key)) {
                        // Estimativa de quantidade (simplificada)
                        let quantity = 100; // gramas por padrão
                        
                        // Tenta extrair quantidade da string do ingrediente
                        const quantityMatch = ingredient.match(/(\d+)/);
                        if (quantityMatch) {
                            quantity = parseInt(quantityMatch[1]);
                            // Se tem "xícara", multiplica por ~120g
                            if (lowerIngredient.includes('xícara') || lowerIngredient.includes('xicara')) {
                                quantity *= 120;
                            }
                            // Se tem "colher", multiplica por ~15g
                            else if (lowerIngredient.includes('colher')) {
                                quantity *= 15;
                            }
                            // Se tem "fatia", multiplica por ~30g
                            else if (lowerIngredient.includes('fatia')) {
                                quantity *= 30;
                            }
                        }
                        
                        const factor = quantity / 100;
                        totalCalories += nutrition.calories * factor;
                        totalProtein += nutrition.protein * factor;
                        totalCarbs += nutrition.carbs * factor;
                        totalFat += nutrition.fat * factor;
                        totalFiber += nutrition.fiber * factor;
                        break;
                    }
                }
            });

            const caloriesPerServing = Math.round(totalCalories / servings);
            const proteinPerServing = Math.round(totalProtein / servings * 10) / 10;
            const carbsPerServing = Math.round(totalCarbs / servings * 10) / 10;
            const fatPerServing = Math.round(totalFat / servings * 10) / 10;
            const fiberPerServing = Math.round(totalFiber / servings * 10) / 10;

            // Calcula percentuais de macronutrientes
            const proteinCalories = proteinPerServing * 4;
            const carbsCalories = carbsPerServing * 4;
            const fatCalories = fatPerServing * 9;
            const totalMacroCalories = proteinCalories + carbsCalories + fatCalories;
            
            const proteinPercent = totalMacroCalories > 0 ? Math.round((proteinCalories / totalMacroCalories) * 100) : 0;
            const carbsPercent = totalMacroCalories > 0 ? Math.round((carbsCalories / totalMacroCalories) * 100) : 0;
            const fatPercent = totalMacroCalories > 0 ? Math.round((fatCalories / totalMacroCalories) * 100) : 0;

            return `
**📊 Informação Nutricional (por porção - ${servings} porções)**

| **Nutriente** | **Quantidade** | **% Valor Diário** |
|---------------|----------------|-------------------|
| 🔥 **Calorias** | ${caloriesPerServing} kcal | ${Math.round(caloriesPerServing / 2000 * 100)}% |
| 💪 **Proteínas** | ${proteinPerServing}g | ${Math.round(proteinPerServing / 50 * 100)}% |
| 🍞 **Carboidratos** | ${carbsPerServing}g | ${Math.round(carbsPerServing / 300 * 100)}% |
| 🥑 **Gorduras** | ${fatPerServing}g | ${Math.round(fatPerServing / 65 * 100)}% |
| 🌾 **Fibras** | ${fiberPerServing}g | ${Math.round(fiberPerServing / 25 * 100)}% |

**📈 Distribuição de Macronutrientes:**
• **Proteínas:** ${proteinPercent}% (${proteinPerServing}g)
• **Carboidratos:** ${carbsPercent}% (${carbsPerServing}g)  
• **Gorduras:** ${fatPercent}% (${fatPerServing}g)

**💡 Dica Nutricional:** ${this.getNutritionalTip(caloriesPerServing, proteinPerServing, carbsPerServing, fatPerServing, fiberPerServing)}`;

        } catch (error) {
            console.error('Erro ao gerar tabela nutricional:', error);
            return `
**📊 Informação Nutricional**

*Tabela nutricional não disponível para esta receita no momento.*

**💡 Dica:** Para informações nutricionais precisas, consulte um nutricionista ou use aplicativos especializados em nutrição.`;
        }
    }

    getNutritionalTip(calories, protein, carbs, fat, fiber) {
        const tips = [];
        
        if (calories < 200) {
            tips.push("Receita leve e baixa em calorias");
        } else if (calories > 500) {
            tips.push("Receita energética, ideal para refeições principais");
        }
        
        if (protein > 20) {
            tips.push("Excelente fonte de proteínas");
        }
        
        if (fiber > 5) {
            tips.push("Rica em fibras, ótima para digestão");
        }
        
        if (fat < 10) {
            tips.push("Baixa em gorduras");
        }
        
        if (carbs > 30) {
            tips.push("Boa fonte de energia");
        }
        
        return tips.length > 0 ? tips.join(", ") + "." : "Receita equilibrada e nutritiva.";
    }

    // ===================== SISTEMA DE DETECÇÃO DE RESPOSTAS AFIRMATIVAS/NEGATIVAS =====================

    isAffirmativeResponse(message) {
        // Primeiro verifica se é uma resposta negativa (para evitar conflitos)
        if (message.includes('não') || message.includes('no')) {
            return false;
        }
        
        const affirmativePhrases = [
            'sim', 'yes', 'ok', 'okay', 'claro', 'perfeito', 'ótimo', 'excelente',
            'quero', 'gostaria', 'aceito', 'concordo', 'pode ser', 'tudo bem',
            'sim quero', 'sim, quero', 'sim gostaria', 'sim, gostaria',
            'quero sim', 'gostaria sim', 'aceito sim', 'concordo sim',
            'pode ser sim', 'tudo bem sim', 'perfeito sim', 'ótimo sim',
            'excelente sim', 'claro sim', 'ok sim', 'okay sim',
            'sim, pode ser', 'sim, tudo bem', 'sim, perfeito',
            'sim, ótimo', 'sim, excelente', 'sim, claro',
            'quero essa', 'gostaria dessa', 'aceito essa',
            'concordo com essa', 'pode ser essa', 'tudo bem essa',
            'perfeito essa', 'ótimo essa', 'excelente essa',
            'claro essa', 'ok essa', 'okay essa'
        ];

        const isAffirmative = affirmativePhrases.some(phrase => message.includes(phrase));
        console.log('isAffirmativeResponse - mensagem:', message, 'é afirmativa:', isAffirmative);
        return isAffirmative;
    }

    isNegativeResponse(message) {
        const negativePhrases = [
            'não', 'no', 'não quero', 'não gostaria', 'não aceito',
            'não concordo', 'não pode ser', 'não tudo bem',
            'não, quero', 'não, gostaria', 'não, aceito',
            'não, concordo', 'não, pode ser', 'não, tudo bem',
            'não quero essa', 'não gostaria dessa', 'não aceito essa',
            'não concordo com essa', 'não pode ser essa', 'não tudo bem essa',
            'não, quero essa', 'não, gostaria dessa', 'não, aceito essa',
            'não, concordo com essa', 'não, pode ser essa', 'não, tudo bem essa',
            'não obrigado', 'não, obrigado', 'não obrigada', 'não, obrigada',
            'não preciso', 'não, preciso', 'não necessito', 'não, necessito',
            'não é necessário', 'não, é necessário', 'não é preciso', 'não, é preciso',
            'não é o que quero', 'não, é o que quero', 'não é o que gostaria', 'não, é o que gostaria',
            'não é isso', 'não, é isso', 'não é o que procuro', 'não, é o que procuro',
            'não é o que estou procurando', 'não, é o que estou procurando',
            'não é o que preciso', 'não, é o que preciso', 'não é o que necessito', 'não, é o que necessito',
            // Adicionando mais variações específicas
            'não quero essa salada', 'não gostaria dessa salada', 'não aceito essa salada',
            'não quero essa acompanhamento', 'não gostaria desse acompanhamento',
            'não quero essa guarnição', 'não gostaria dessa guarnição',
            'não quero essa receita', 'não gostaria dessa receita',
            'não quero esse prato', 'não gostaria desse prato',
            'não quero isso', 'não gostaria disso', 'não aceito isso'
        ];

        const isNegative = negativePhrases.some(phrase => message.includes(phrase));
        console.log('isNegativeResponse - mensagem:', message, 'é negativa:', isNegative);
        return isNegative;
    }

    getSuggestedVersionResponse(message) {
        // Detecta o tipo de sugestão baseada em palavras-chave na mensagem
        const lowerMessage = message.toLowerCase().trim();
        console.log('getSuggestedVersionResponse - mensagem recebida:', lowerMessage);
        console.log('getSuggestedVersionResponse - contexto da última sugestão:', this.lastSuggestionContext);
        console.log('getSuggestedVersionResponse - ingredientes armazenados:', this.lastIngredients);
        
        // PRIORIDADE 1: Se há ingredientes armazenados, usa eles
        if (this.lastIngredients && this.lastIngredients.length > 0) {
            console.log('Usando ingredientes armazenados para gerar receita');
            return this.generateCreativeRecipe(this.lastIngredients);
        }
        
        // 1. DETECÇÃO BASEADA NO CONTEXTO DA ÚLTIMA SUGESTÃO
        if (this.lastSuggestionContext) {
            if (this.lastSuggestionContext.includes('tradicional') || this.lastSuggestionContext.includes('brasileira') ||
                this.lastSuggestionContext.includes('brasileiro') || this.lastSuggestionContext.includes('tradicionais') ||
                this.lastSuggestionContext.includes('brasileiras') || this.lastSuggestionContext.includes('brasileiros') ||
                this.lastSuggestionContext.includes('clássica') || this.lastSuggestionContext.includes('classica')) {
                console.log('Detectou contexto de receita tradicional, gerando receita tradicional');
                return this.getTraditionalResponse(message);
            }
            
            if (this.lastSuggestionContext.includes('internacional') || this.lastSuggestionContext.includes('internacionais') ||
                this.lastSuggestionContext.includes('italiana') || this.lastSuggestionContext.includes('francesa') ||
                this.lastSuggestionContext.includes('asiática') || this.lastSuggestionContext.includes('asiatica') ||
                this.lastSuggestionContext.includes('mexicana') || this.lastSuggestionContext.includes('japonesa')) {
                console.log('Detectou contexto de receita internacional, gerando receita internacional');
                return this.getInternationalResponse(message);
            }
            
            if (this.lastSuggestionContext.includes('vegano') || this.lastSuggestionContext.includes('vegana') ||
                this.lastSuggestionContext.includes('vegetariano') || this.lastSuggestionContext.includes('vegetariana')) {
                console.log('Detectou contexto vegano/vegetariano, gerando versão vegana');
                return this.getVeganVersionResponse();
            }
            
            if (this.lastSuggestionContext.includes('saudável') || this.lastSuggestionContext.includes('saudavel') ||
                this.lastSuggestionContext.includes('light') || this.lastSuggestionContext.includes('fit')) {
                console.log('Detectou contexto saudável, gerando versão saudável');
                return this.getHealthyVersionResponse();
            }
            
            if (this.lastSuggestionContext.includes('rápida') || this.lastSuggestionContext.includes('rapida') ||
                this.lastSuggestionContext.includes('rápidas') || this.lastSuggestionContext.includes('rapidas')) {
                console.log('Detectou contexto rápido, gerando versão rápida');
                return this.getQuickVersionResponse();
            }
            
            if (this.lastSuggestionContext.includes('sobremesa') || this.lastSuggestionContext.includes('doce') ||
                this.lastSuggestionContext.includes('sobremesas') || this.lastSuggestionContext.includes('doces')) {
                console.log('Detectou contexto de sobremesa, gerando sobremesa');
                return this.getDessertResponse(message);
            }
            
            if (this.lastSuggestionContext.includes('bebida') || this.lastSuggestionContext.includes('suco') ||
                this.lastSuggestionContext.includes('drink') || this.lastSuggestionContext.includes('bebidas')) {
                console.log('Detectou contexto de bebida, gerando bebida');
                return this.getDrinkResponse();
            }
            
            if (this.lastSuggestionContext.includes('proteína') || this.lastSuggestionContext.includes('proteina') ||
                this.lastSuggestionContext.includes('frango') || this.lastSuggestionContext.includes('carne') ||
                this.lastSuggestionContext.includes('peixe') || this.lastSuggestionContext.includes('camarão')) {
                console.log('Detectou contexto de proteína, gerando receita com proteína');
                return this.getProteinResponse();
            }
            
            if (this.lastSuggestionContext.includes('acompanhamento') || this.lastSuggestionContext.includes('acompanhar') ||
                this.lastSuggestionContext.includes('guarnição') || this.lastSuggestionContext.includes('guarnicao') ||
                this.lastSuggestionContext.includes('salada') || this.lastSuggestionContext.includes('arroz') ||
                this.lastSuggestionContext.includes('batata') || this.lastSuggestionContext.includes('vegetais')) {
                console.log('Detectou contexto de acompanhamento, gerando acompanhamento');
                return this.getSideDishResponse();
            }
        }
        
        // 2. DETECÇÃO BASEADA EM PALAVRAS-CHAVE NA MENSAGEM (fallback)
        if (lowerMessage.includes('tradicional') || lowerMessage.includes('brasileira') ||
            lowerMessage.includes('brasileiro') || lowerMessage.includes('tradicionais') ||
            lowerMessage.includes('brasileiras') || lowerMessage.includes('brasileiros') ||
            lowerMessage.includes('clássica') || lowerMessage.includes('classica')) {
            console.log('Detectou sugestão de receita tradicional, gerando receita tradicional');
            return this.getTraditionalResponse(message);
        }
        
        // 3. DETECÇÃO DE RECEITAS INTERNACIONAIS
        if (lowerMessage.includes('internacional') || lowerMessage.includes('internacionais') ||
            lowerMessage.includes('italiana') || lowerMessage.includes('francesa') ||
            lowerMessage.includes('asiática') || lowerMessage.includes('asiatica') ||
            lowerMessage.includes('mexicana') || lowerMessage.includes('japonesa')) {
            console.log('Detectou sugestão de receita internacional, gerando receita internacional');
            return this.getInternationalResponse(message);
        }
        
        // 4. DETECÇÃO DE ACOMPANHAMENTOS
        if (lowerMessage.includes('acompanhamento') || lowerMessage.includes('acompanhar') || 
            lowerMessage.includes('guarnição') || lowerMessage.includes('guarnicao') ||
            lowerMessage.includes('salada') || lowerMessage.includes('arroz') || 
            lowerMessage.includes('batata') || lowerMessage.includes('vegetais') ||
            lowerMessage.includes('acompanha') || lowerMessage.includes('guarnicao')) {
            console.log('Detectou sugestão de acompanhamento, gerando acompanhamento');
            return this.getSideDishResponse();
        }
        
        // 5. DETECÇÃO DE VERSÕES VEGANAS/VEGETARIANAS
        if (lowerMessage.includes('vegano') || lowerMessage.includes('vegana') || 
            lowerMessage.includes('vegetariano') || lowerMessage.includes('vegetariana') ||
            lowerMessage.includes('sem parmesão') || lowerMessage.includes('sem parmesao') ||
            lowerMessage.includes('adaptar') || lowerMessage.includes('versão vegana') ||
            lowerMessage.includes('versao vegana')) {
            console.log('Detectou sugestão de versão vegana, gerando versão vegana');
            return this.getVeganVersionResponse();
        }
        
        // 6. DETECÇÃO DE VERSÕES SAUDÁVEIS
        if (lowerMessage.includes('saudável') || lowerMessage.includes('saudavel') ||
            lowerMessage.includes('light') || lowerMessage.includes('fit') ||
            lowerMessage.includes('saudaveis') || lowerMessage.includes('saudáveis') ||
            lowerMessage.includes('saladas') || lowerMessage.includes('smoothies') ||
            lowerMessage.includes('smoothie')) {
            console.log('Detectou sugestão de versão saudável, gerando versão saudável');
            return this.getHealthyVersionResponse();
        }
        
        // 7. DETECÇÃO DE VERSÕES RÁPIDAS
        if (lowerMessage.includes('rápida') || lowerMessage.includes('rapida') ||
            lowerMessage.includes('rápidas') || lowerMessage.includes('rapidas') ||
            lowerMessage.includes('sanduíches') || lowerMessage.includes('sanduiches') ||
            lowerMessage.includes('sanduíche') || lowerMessage.includes('sanduiche') ||
            lowerMessage.includes('opções rápidas') || lowerMessage.includes('opcoes rapidas')) {
            console.log('Detectou sugestão de versão rápida, gerando versão rápida');
            return this.getQuickVersionResponse();
        }
        
        // 8. DETECÇÃO DE SOBREMESAS
        if (lowerMessage.includes('sobremesa') || lowerMessage.includes('doce') || 
            lowerMessage.includes('sobremesas') || lowerMessage.includes('doces') ||
            lowerMessage.includes('bolo') || lowerMessage.includes('torta') ||
            lowerMessage.includes('mousse') || lowerMessage.includes('pudim')) {
            console.log('Detectou sugestão de sobremesa, gerando sobremesa');
            return this.getDessertResponse(message);
        }
        
        // 9. DETECÇÃO DE BEBIDAS
        if (lowerMessage.includes('bebida') || lowerMessage.includes('suco') || 
            lowerMessage.includes('drink') || lowerMessage.includes('bebidas') ||
            lowerMessage.includes('sucos') || lowerMessage.includes('refresco') ||
            lowerMessage.includes('refrescos')) {
            console.log('Detectou sugestão de bebida, gerando bebida');
            return this.getDrinkResponse();
        }
        
        // 10. DETECÇÃO DE PROTEÍNAS ESPECÍFICAS
        if (lowerMessage.includes('proteína') || lowerMessage.includes('proteina') ||
            lowerMessage.includes('camarão') || lowerMessage.includes('camarao') ||
            lowerMessage.includes('frango') || lowerMessage.includes('carne') ||
            lowerMessage.includes('peixe') || lowerMessage.includes('salmon') ||
            lowerMessage.includes('salmão') || lowerMessage.includes('salmão')) {
            console.log('Detectou sugestão de proteína, gerando receita com proteína');
            return this.getProteinResponse();
        }
        
        // 11. DETECÇÃO DE VARAÇÕES/DETALHES
        if (lowerMessage.includes('variação') || lowerMessage.includes('variacao') ||
            lowerMessage.includes('variações') || lowerMessage.includes('variacoes') ||
            lowerMessage.includes('detalhe') || lowerMessage.includes('detalhes') ||
            lowerMessage.includes('outras receitas') || lowerMessage.includes('outras opções') ||
            lowerMessage.includes('outras opcoes')) {
            console.log('Detectou sugestão de variação, gerando variação');
            return this.getVariationResponse();
        }
        
        // Por padrão, assume que é uma sugestão de acompanhamento (mais comum)
        console.log('Gerando acompanhamento por padrão');
        return this.getSideDishResponse();
    }

    getVeganVersionResponse() {
        // Armazena o contexto da sugestão
        this.lastSuggestionContext = "vegano risotto";
        
        return `🌱 **Versão Vegana - Risotto de Cogumelos e Aspargos**

Perfeito! Aqui está a versão vegana da receita:

**⏱️ Tempo:** 35 minutos | **📊 Dificuldade:** Médio

**🥘 Ingredientes:**
• 300g de arroz arbório
• 200g de cogumelos variados
• 8 aspargos cortados em pedaços
• 1 cebola média picada
• 2 dentes de alho
• 1 litro de caldo de legumes
• 3 colheres de azeite
• Sal, pimenta e ervas frescas
• 2 colheres de levedura nutricional (opcional)

**👨‍🍳 Modo de Preparo:**
1. Refogue a cebola e alho no azeite
2. Adicione o arroz e mexa até ficar translúcido
3. Adicione o caldo aos poucos, mexendo sempre
4. Refogue os cogumelos separadamente
5. Cozinhe os aspargos no vapor
6. Quando o arroz estiver al dente, incorpore os cogumelos
7. Finalize com aspargos e levedura nutricional
8. Tempere com ervas frescas

**💡 Dica:** A levedura nutricional dá um sabor similar ao queijo parmesão!

Quer outras opções veganas ou variações desta receita? 🌿`;
    }

    getHealthyVersionResponse() {
        // Armazena o contexto da sugestão
        this.lastSuggestionContext = "saudável quinoa";
        
        return `🥗 **Versão Saudável - Bowl Nutritivo de Quinoa e Vegetais**

Excelente escolha! Aqui está uma versão ainda mais saudável:

**⏱️ Tempo:** 20 minutos | **📊 Dificuldade:** Fácil

**🥘 Ingredientes:**
• 1 xícara de quinoa cozida
• 1 abobrinha cortada em cubos
• 1 pimentão vermelho em tiras
• 1 cenoura ralada
• 1/2 abacate em fatias
• 2 colheres de sopa de azeite extra virgem
• Suco de 1 limão
• Sal, pimenta e ervas a gosto
• Sementes de girassol
• 1 colher de chia

**👨‍🍳 Modo de Preparo:**
1. Refogue a abobrinha e pimentão no azeite
2. Tempere com sal, pimenta e ervas
3. Monte o bowl com a quinoa no fundo
4. Adicione os vegetais refogados
5. Coloque a cenoura ralada e abacate
6. Regue com azeite e suco de limão
7. Finalize com sementes de girassol e chia

**💡 Dica:** A chia adiciona ômega-3 e fibras extras!

Quer outras opções saudáveis ou variações desta receita? 🥤`;
    }

    getQuickVersionResponse() {
        // Armazena o contexto da sugestão
        this.lastSuggestionContext = "rápido omelete";
        
        return `⚡ **Versão Rápida - Omelete de Queijo e Tomate**

Perfeito para quando você tem pressa! Aqui está a versão express:

**⏱️ Tempo:** 5 minutos | **📊 Dificuldade:** Fácil

**🥘 Ingredientes:**
• 2 ovos grandes
• 1 colher de sopa de queijo ralado
• 1 tomate cereja cortado ao meio
• 1 colher de sopa de manteiga
• Sal, pimenta e orégano
• Salsinha picada

**👨‍🍳 Modo de Preparo:**
1. Bata os ovos com sal e pimenta
2. Aqueça a manteiga em frigideira antiaderente
3. Despeje os ovos batidos
4. Quando começar a firmar, adicione o queijo e tomate
5. Dobre a omelete ao meio
6. Deixe dourar por mais 1 minuto
7. Sirva com salsinha por cima

**💡 Dica:** Use tomate cereja para cozinhar mais rápido!

Quer outras opções rápidas ou variações desta receita? 🥪`;
    }

    getVegetarianVersionResponse() {
        return `🌱 **Versão Vegetariana - Risotto de Cogumelos e Aspargos**

Ótima escolha! Aqui está a versão vegetariana:

**⏱️ Tempo:** 35 minutos | **📊 Dificuldade:** Médio

**🥘 Ingredientes:**
• 300g de arroz arbório
• 200g de cogumelos variados
• 8 aspargos cortados em pedaços
• 1 cebola média picada
• 2 dentes de alho
• 1 litro de caldo de legumes
• 100g de queijo parmesão ralado
• 3 colheres de azeite
• Sal, pimenta e ervas frescas

**👨‍🍳 Modo de Preparo:**
1. Refogue a cebola e alho no azeite
2. Adicione o arroz e mexa até ficar translúcido
3. Adicione o caldo aos poucos, mexendo sempre
4. Refogue os cogumelos separadamente
5. Cozinhe os aspargos no vapor
6. Quando o arroz estiver al dente, incorpore os cogumelos
7. Finalize com parmesão e aspargos
8. Tempere com ervas frescas

**💡 Dica:** O segredo é mexer constantemente e adicionar o caldo aos poucos!

Quer uma versão vegana ou outras opções vegetarianas? 🌿`;
    }

    getAlternativeResponse(message) {
        // Detecta o tipo de sugestão rejeitada baseada em palavras-chave na mensagem
        const lowerMessage = message.toLowerCase().trim();
        console.log('getAlternativeResponse - mensagem recebida:', lowerMessage);
        console.log('getAlternativeResponse - contexto da última sugestão:', this.lastSuggestionContext);
        
        // 1. ALTERNATIVAS BASEADAS NO CONTEXTO DA ÚLTIMA SUGESTÃO
        if (this.lastSuggestionContext) {
            if (this.lastSuggestionContext.includes('acompanhamento') || this.lastSuggestionContext.includes('salada')) {
                console.log('Oferecendo segunda opção de acompanhamento baseada no contexto');
                return this.getAlternativeSideDishResponse();
            }
            
            if (this.lastSuggestionContext.includes('tradicional') || this.lastSuggestionContext.includes('brasileira')) {
                console.log('Oferecendo segunda opção tradicional baseada no contexto');
                return this.getAlternativeTraditionalResponse();
            }
            
            if (this.lastSuggestionContext.includes('internacional') || this.lastSuggestionContext.includes('carbonara')) {
                console.log('Oferecendo segunda opção internacional baseada no contexto');
                return this.getAlternativeInternationalResponse();
            }
            
            if (this.lastSuggestionContext.includes('vegano') || this.lastSuggestionContext.includes('risotto')) {
                console.log('Oferecendo segunda opção vegana baseada no contexto');
                return this.getAlternativeVeganResponse();
            }
            
            if (this.lastSuggestionContext.includes('saudável') || this.lastSuggestionContext.includes('quinoa')) {
                console.log('Oferecendo segunda opção saudável baseada no contexto');
                return this.getAlternativeHealthyResponse();
            }
            
            if (this.lastSuggestionContext.includes('rápido') || this.lastSuggestionContext.includes('omelete')) {
                console.log('Oferecendo segunda opção rápida baseada no contexto');
                return this.getAlternativeQuickResponse();
            }
            
            if (this.lastSuggestionContext.includes('sobremesa') || this.lastSuggestionContext.includes('mousse')) {
                console.log('Oferecendo segunda opção de sobremesa baseada no contexto');
                return this.getAlternativeDessertResponse();
            }
            
            if (this.lastSuggestionContext.includes('bebida') || this.lastSuggestionContext.includes('suco')) {
                console.log('Oferecendo segunda opção de bebida baseada no contexto');
                return this.getAlternativeDrinkResponse();
            }
            
            if (this.lastSuggestionContext.includes('proteína') || this.lastSuggestionContext.includes('frango')) {
                console.log('Oferecendo segunda opção de proteína baseada no contexto');
                return this.getAlternativeProteinResponse();
            }
            
            if (this.lastSuggestionContext.includes('variação') || this.lastSuggestionContext.includes('arroz')) {
                console.log('Oferecendo segunda opção de variação baseada no contexto');
                return this.getAlternativeVariationResponse();
            }
        }
        
        // 2. ALTERNATIVAS BASEADAS EM PALAVRAS-CHAVE NA MENSAGEM (fallback)
        if (lowerMessage.includes('salada') || lowerMessage.includes('acompanhamento') || 
            lowerMessage.includes('guarnição') || lowerMessage.includes('guarnicao') ||
            lowerMessage.includes('essa salada') || lowerMessage.includes('essa acompanhamento') ||
            lowerMessage.includes('essa guarnição') || lowerMessage.includes('essa guarnicao')) {
            console.log('Detectou rejeição de acompanhamento, oferecendo alternativas de acompanhamento');
            return this.getAlternativeSideDishResponse();
        }
        
        // 2. ALTERNATIVAS PARA VERSÕES VEGANAS
        if (lowerMessage.includes('vegano') || lowerMessage.includes('vegana') || 
            lowerMessage.includes('vegetariano') || lowerMessage.includes('vegetariana') ||
            lowerMessage.includes('risotto')) {
            console.log('Oferecendo alternativas veganas');
            return this.getAlternativeVeganResponse();
        }
        
        // 3. ALTERNATIVAS PARA VERSÕES SAUDÁVEIS
        if (lowerMessage.includes('saudável') || lowerMessage.includes('saudavel') ||
            lowerMessage.includes('smoothie') || lowerMessage.includes('light') ||
            lowerMessage.includes('fit')) {
            console.log('Oferecendo alternativas saudáveis');
            return this.getAlternativeHealthyResponse();
        }
        
        // 4. ALTERNATIVAS PARA VERSÕES RÁPIDAS
        if (lowerMessage.includes('rápida') || lowerMessage.includes('rapida') ||
            lowerMessage.includes('sanduíche') || lowerMessage.includes('sanduiche') ||
            lowerMessage.includes('rápidas') || lowerMessage.includes('rapidas')) {
            console.log('Oferecendo alternativas rápidas');
            return this.getAlternativeQuickResponse();
        }
        
        // 5. ALTERNATIVAS PARA SOBREMESAS
        if (lowerMessage.includes('sobremesa') || lowerMessage.includes('doce') || 
            lowerMessage.includes('mousse') || lowerMessage.includes('bolo') ||
            lowerMessage.includes('torta')) {
            console.log('Oferecendo alternativas de sobremesa');
            return this.getAlternativeDessertResponse();
        }
        
        // 6. ALTERNATIVAS PARA BEBIDAS
        if (lowerMessage.includes('bebida') || lowerMessage.includes('suco') || 
            lowerMessage.includes('drink') || lowerMessage.includes('refresco')) {
            console.log('Oferecendo alternativas de bebida');
            return this.getAlternativeDrinkResponse();
        }
        
        // 7. ALTERNATIVAS PARA PROTEÍNAS
        if (lowerMessage.includes('proteína') || lowerMessage.includes('proteina') ||
            lowerMessage.includes('frango') || lowerMessage.includes('carne') ||
            lowerMessage.includes('peixe') || lowerMessage.includes('camarão') ||
            lowerMessage.includes('camarao')) {
            console.log('Oferecendo alternativas de proteína');
            return this.getAlternativeProteinResponse();
        }
        
        // 8. ALTERNATIVAS PARA VARAÇÕES
        if (lowerMessage.includes('variação') || lowerMessage.includes('variacao') ||
            lowerMessage.includes('arroz') || lowerMessage.includes('detalhe') ||
            lowerMessage.includes('detalhes')) {
            console.log('Oferecendo alternativas de variação');
            return this.getAlternativeVariationResponse();
        }
        
        // 9. ALTERNATIVAS PARA TRADICIONAIS
        if (lowerMessage.includes('tradicional') || lowerMessage.includes('brasileira') ||
            lowerMessage.includes('feijoada') || lowerMessage.includes('clássica') ||
            lowerMessage.includes('classica')) {
            console.log('Oferecendo alternativas tradicionais');
            return this.getAlternativeTraditionalResponse();
        }
        
        // 10. ALTERNATIVAS PARA INTERNACIONAIS
        if (lowerMessage.includes('internacional') || lowerMessage.includes('italiana') ||
            lowerMessage.includes('francesa') || lowerMessage.includes('asiática') ||
            lowerMessage.includes('asiatica') || lowerMessage.includes('mexicana')) {
            console.log('Oferecendo alternativas internacionais');
            return this.getAlternativeInternationalResponse();
        }
        
        // Por padrão, oferece alternativas gerais
        console.log('Oferecendo alternativas gerais');
        return this.getGeneralAlternativesResponse();
    }

    // ===================== SISTEMA DE DETECÇÃO DE SELEÇÕES DE CATEGORIA =====================

    isCategorySelection(message) {
        const categoryPhrases = [
            // Categorias principais
            'saudável', 'saudavel', 'healthy', 'light', 'fit',
            'rápida', 'rapida', 'rápido', 'rapido', 'quick', 'express',
            'vegetariana', 'vegetariano', 'vegetarian', 'veggie',
            'vegana', 'vegano', 'vegan',
            'tradicional', 'classic', 'clássica', 'classica',
            'internacional', 'international', 'exótica', 'exotica',
            
            // Variações das categorias
            'receita saudável', 'receita saudavel', 'receita healthy',
            'receita rápida', 'receita rapida', 'receita quick',
            'receita vegetariana', 'receita vegetariano', 'receita vegetarian',
            'receita vegana', 'receita vegano', 'receita vegan',
            'receita tradicional', 'receita classic', 'receita clássica',
            'receita internacional', 'receita international',
            
            // Com artigos
            'uma saudável', 'uma saudavel', 'uma healthy',
            'uma rápida', 'uma rapida', 'uma quick',
            'uma vegetariana', 'uma vegetariano', 'uma vegetarian',
            'uma vegana', 'uma vegano', 'uma vegan',
            'uma tradicional', 'uma classic', 'uma clássica',
            'uma internacional', 'uma international',
            
            // Com "quero"
            'quero saudável', 'quero saudavel', 'quero healthy',
            'quero rápida', 'quero rapida', 'quero quick',
            'quero vegetariana', 'quero vegetariano', 'quero vegetarian',
            'quero vegana', 'quero vegano', 'quero vegan',
            'quero tradicional', 'quero classic', 'quero clássica',
            'quero internacional', 'quero international',
            
            // Com "gostaria"
            'gostaria de saudável', 'gostaria de saudavel', 'gostaria de healthy',
            'gostaria de rápida', 'gostaria de rapida', 'gostaria de quick',
            'gostaria de vegetariana', 'gostaria de vegetariano', 'gostaria de vegetarian',
            'gostaria de vegana', 'gostaria de vegano', 'gostaria de vegan',
            'gostaria de tradicional', 'gostaria de classic', 'gostaria de clássica',
            'gostaria de internacional', 'gostaria de international'
        ];

        return categoryPhrases.some(phrase => message.includes(phrase));
    }

    getCategoryRecipeResponse(message) {
        const lowerMessage = message.toLowerCase().trim();
        
        // Detecta a categoria selecionada
        if (lowerMessage.includes('vegetariana') || lowerMessage.includes('vegetariano') || lowerMessage.includes('vegetarian')) {
            return this.getVegetarianResponse(message);
        } else if (lowerMessage.includes('vegana') || lowerMessage.includes('vegano') || lowerMessage.includes('vegan')) {
            return this.getVeganResponse(message);
        } else if (lowerMessage.includes('saudável') || lowerMessage.includes('saudavel') || lowerMessage.includes('healthy') || lowerMessage.includes('light') || lowerMessage.includes('fit')) {
            return this.getHealthyResponse(message);
        } else if (lowerMessage.includes('rápida') || lowerMessage.includes('rapida') || lowerMessage.includes('rápido') || lowerMessage.includes('rapido') || lowerMessage.includes('quick') || lowerMessage.includes('express')) {
            return this.getQuickMealResponse(message);
        } else if (lowerMessage.includes('tradicional') || lowerMessage.includes('classic') || lowerMessage.includes('clássica') || lowerMessage.includes('classica')) {
            return this.getTraditionalResponse(message);
        } else if (lowerMessage.includes('internacional') || lowerMessage.includes('international') || lowerMessage.includes('exótica') || lowerMessage.includes('exotica')) {
            return this.getInternationalResponse(message);
        } else {
            // Fallback para resposta genérica
            return this.getAlternativeResponse(message);
        }
    }

    getVeganResponse(message) {
        const ingredients = [
            "300g de arroz arbório",
            "200g de cogumelos variados",
            "8 aspargos cortados em pedaços",
            "1 cebola média picada",
            "2 dentes de alho",
            "1 litro de caldo de legumes",
            "3 colheres de azeite extra virgem",
            "Sal, pimenta e ervas frescas",
            "2 colheres de levedura nutricional"
        ];
        
        const nutritionalTable = this.generateNutritionalTable("Risotto Vegano de Cogumelos e Aspargos", ingredients, 4);
        
        return `🌱 **Risotto Vegano de Cogumelos e Aspargos**

Perfeito! Aqui está uma receita vegana deliciosa e nutritiva:

**⏱️ Tempo:** 35 minutos | **📊 Dificuldade:** Médio

**🥘 Ingredientes:**
• 300g de arroz arbório
• 200g de cogumelos variados
• 8 aspargos cortados em pedaços
• 1 cebola média picada
• 2 dentes de alho
• 1 litro de caldo de legumes
• 3 colheres de azeite extra virgem
• Sal, pimenta e ervas frescas
• 2 colheres de levedura nutricional

**👨‍🍳 Modo de Preparo:**
1. Refogue a cebola e alho no azeite
2. Adicione o arroz e mexa até ficar translúcido
3. Adicione o caldo aos poucos, mexendo sempre
4. Refogue os cogumelos separadamente
5. Cozinhe os aspargos no vapor
6. Quando o arroz estiver al dente, incorpore os cogumelos
7. Finalize com aspargos e levedura nutricional
8. Tempere com ervas frescas

${nutritionalTable}

**💡 Dica:** A levedura nutricional dá um sabor similar ao queijo parmesão!

Quer outras receitas veganas ou variações desta? 🌿`;
    }

    getTraditionalResponse(message) {
        // Armazena o contexto da sugestão
        this.lastSuggestionContext = "tradicional brasileira";
        
        // Array de receitas tradicionais brasileiras
        const receitasTradicionais = [
            {
                nome: "Feijoada Tradicional Brasileira",
                emoji: "🍲",
                tempo: "2 horas",
                dificuldade: "Médio",
                ingredientes: [
                    "1 kg de feijão preto",
                    "500g de carne seca",
                    "200g de linguiça calabresa",
                    "1 cebola grande picada",
                    "4 dentes de alho",
                    "2 folhas de louro",
                    "Sal e pimenta a gosto",
                    "2 colheres de azeite"
                ],
                preparo: [
                    "Deixe o feijão de molho por 12 horas",
                    "Cozinhe o feijão com as folhas de louro",
                    "Refogue a cebola e alho no azeite",
                    "Adicione a carne seca e linguiça",
                    "Misture com o feijão cozido",
                    "Tempere com sal e pimenta",
                    "Deixe cozinhar por 1 hora em fogo baixo",
                    "Sirva com arroz branco e couve refogada"
                ],
                dica: "Sirva com farofa, arroz branco e couve refogada para uma feijoada completa!"
            },
            {
                nome: "Baião de Dois Tradicional",
                emoji: "🍚",
                tempo: "45 minutos",
                dificuldade: "Fácil",
                ingredientes: [
                    "2 xícaras de arroz",
                    "1 xícara de feijão verde",
                    "200g de queijo coalho",
                    "1 cebola média",
                    "2 dentes de alho",
                    "2 colheres de azeite",
                    "Sal e pimenta a gosto",
                    "Coentro fresco"
                ],
                preparo: [
                    "Cozinhe o feijão verde até ficar macio",
                    "Refogue a cebola e o alho no azeite",
                    "Adicione o arroz e misture bem",
                    "Junte o feijão cozido",
                    "Tempere com sal e pimenta",
                    "Cozinhe por 20 minutos",
                    "Adicione o queijo coalho em cubos",
                    "Finalize com coentro fresco"
                ],
                dica: "Típico do Nordeste, perfeito para o almoço de domingo!"
            },
            {
                nome: "Vatapá Baiano",
                emoji: "🦐",
                tempo: "1 hora",
                dificuldade: "Médio",
                ingredientes: [
                    "500g de camarão seco",
                    "2 pães amanhecidos",
                    "1 lata de leite de coco",
                    "1 cebola grande",
                    "3 dentes de alho",
                    "2 colheres de azeite de dendê",
                    "Sal e pimenta a gosto",
                    "Coentro e cebolinha"
                ],
                preparo: [
                    "Hidrate o camarão seco em água morna",
                    "Moa o pão amanhecido",
                    "Refogue a cebola e o alho",
                    "Adicione o camarão hidratado",
                    "Junte o pão moído e o leite de coco",
                    "Tempere com sal e pimenta",
                    "Cozinhe em fogo baixo por 30 minutos",
                    "Finalize com azeite de dendê e ervas"
                ],
                dica: "Prato típico da Bahia, perfeito com arroz branco!"
            },
            {
                nome: "Pão de Açúcar (Pão de Queijo)",
                emoji: "🧀",
                tempo: "30 minutos",
                dificuldade: "Fácil",
                ingredientes: [
                    "500g de polvilho doce",
                    "200ml de leite",
                    "100ml de óleo",
                    "2 ovos",
                    "200g de queijo minas ralado",
                    "1 colher de sal",
                    "1 colher de fermento em pó"
                ],
                preparo: [
                    "Aqueça o leite com o óleo",
                    "Misture o polvilho com o sal",
                    "Adicione o leite quente aos poucos",
                    "Junte os ovos e misture bem",
                    "Adicione o queijo ralado",
                    "Misture o fermento em pó",
                    "Modele bolinhas pequenas",
                    "Asse em forno preaquecido a 180°C por 20 minutos"
                ],
                dica: "Típico de Minas Gerais, perfeito para o café da manhã!"
            }
        ];
        
        // Escolhe uma receita aleatória
        const receitaEscolhida = receitasTradicionais[Math.floor(Math.random() * receitasTradicionais.length)];
        
        const nutritionalTable = this.generateNutritionalTable(receitaEscolhida.nome, receitaEscolhida.ingredientes, 4);
        
        return `${receitaEscolhida.emoji} **${receitaEscolhida.nome}**

Uma receita clássica da culinária brasileira:

**⏱️ Tempo:** ${receitaEscolhida.tempo} | **📊 Dificuldade:** ${receitaEscolhida.dificuldade}

**🥘 Ingredientes:**
${receitaEscolhida.ingredientes.map(ingrediente => `• ${ingrediente}`).join('\n')}

**👨‍🍳 Modo de Preparo:**
${receitaEscolhida.preparo.map((passo, index) => `${index + 1}. ${passo}`).join('\n')}

${nutritionalTable}

**💡 Dica:** ${receitaEscolhida.dica}

Quer outras receitas tradicionais brasileiras? 🇧🇷`;
    }

    getInternationalResponse(message) {
        const lowerMessage = message.toLowerCase();
        
        // Detecta qual culinária foi pedida
        if (lowerMessage.includes('italiana') || lowerMessage.includes('italiano')) {
            return this.getItalianRecipe();
        } else if (lowerMessage.includes('japonesa') || lowerMessage.includes('japonês') || lowerMessage.includes('japones')) {
            return this.getJapaneseRecipe();
        } else if (lowerMessage.includes('francesa') || lowerMessage.includes('francês') || lowerMessage.includes('frances')) {
            return this.getFrenchRecipe();
        } else if (lowerMessage.includes('mexicana') || lowerMessage.includes('mexicano')) {
            return this.getMexicanRecipe();
        } else {
            // Fallback para receita italiana se não detectar culinária específica
            return this.getItalianRecipe();
        }
    }

    getItalianRecipe() {
        // Armazena o contexto da sugestão
        this.lastSuggestionContext = "italiana";
        
        // Seleciona receita com rotação e anti-repetição
        const recipe = this.selectRecipeWithRotation(this.getItalianRecipesList(), 'italian');
        
        // Verifica se há ingredientes do usuário disponíveis
        const availableIngredients = this.lastIngredients || null;
        
        return this.formatCategoryRecipe(recipe, availableIngredients);
    }

    getJapaneseRecipe() {
        // Armazena o contexto da sugestão
        this.lastSuggestionContext = "japonesa sushi";
        
        const ingredients = [
            "2 xícaras de arroz japonês",
            "4 folhas de nori (alga marinha)",
            "200g de salmão fresco",
            "1 abacate",
            "1 pepino",
            "2 colheres de vinagre de arroz",
            "1 colher de açúcar",
            "1 colher de sal",
            "Wasabi e gengibre em conserva"
        ];
        
        const nutritionalTable = this.generateNutritionalTable("Sushi de Salmão", ingredients, 4);
        
        return `🍣 **Sushi de Salmão Tradicional**

Uma receita autêntica da culinária japonesa:

**⏱️ Tempo:** 45 minutos | **📊 Dificuldade:** Médio

**🥘 Ingredientes:**
• 2 xícaras de arroz japonês
• 4 folhas de nori (alga marinha)
• 200g de salmão fresco
• 1 abacate
• 1 pepino
• 2 colheres de vinagre de arroz
• 1 colher de açúcar
• 1 colher de sal
• Wasabi e gengibre em conserva

**👨‍🍳 Modo de Preparo:**
1. Lave o arroz até a água ficar clara
2. Cozinhe o arroz com 2,5 xícaras de água
3. Misture vinagre, açúcar e sal
4. Adicione ao arroz ainda quente
5. Corte o salmão em tiras finas
6. Corte o abacate e pepino em palitos
7. Monte os rolinhos com nori, arroz e recheios
8. Corte em pedaços e sirva com wasabi

${nutritionalTable}

**💡 Dica:** Use arroz japonês de qualidade para o melhor resultado!

Quer outras receitas japonesas? 🇯🇵`;
    }

    getFrenchRecipe() {
        // Armazena o contexto da sugestão
        this.lastSuggestionContext = "francesa ratatouille";
        
        const ingredients = [
            "2 berinjelas médias",
            "2 abobrinhas",
            "2 pimentões vermelhos",
            "4 tomates maduros",
            "1 cebola grande",
            "4 dentes de alho",
            "2 colheres de azeite",
            "Sal, pimenta e ervas de Provence"
        ];
        
        const nutritionalTable = this.generateNutritionalTable("Ratatouille Provençal", ingredients, 6);
        
        return `🥘 **Ratatouille Provençal**

Uma receita clássica da culinária francesa:

**⏱️ Tempo:** 1 hora | **📊 Dificuldade:** Médio

**🥘 Ingredientes:**
• 2 berinjelas médias
• 2 abobrinhas
• 2 pimentões vermelhos
• 4 tomates maduros
• 1 cebola grande
• 4 dentes de alho
• 2 colheres de azeite
• Sal, pimenta e ervas de Provence

**👨‍🍳 Modo de Preparo:**
1. Corte todos os vegetais em cubos
2. Refogue a cebola e alho no azeite
3. Adicione os pimentões e cozinhe 5 minutos
4. Junte as berinjelas e abobrinhas
5. Adicione os tomates e temperos
6. Cozinhe em fogo baixo por 30 minutos
7. Mexa ocasionalmente
8. Sirva quente ou frio

${nutritionalTable}

**💡 Dica:** Fica ainda melhor no dia seguinte!

Quer outras receitas francesas? 🇫🇷`;
    }

    getMexicanRecipe() {
        // Armazena o contexto da sugestão
        this.lastSuggestionContext = "mexicana tacos";
        
        const ingredients = [
            "8 tortillas de milho",
            "300g de carne moída",
            "1 cebola picada",
            "2 dentes de alho",
            "1 pimentão vermelho",
            "1 tomate",
            "1 abacate",
            "Queijo cheddar ralado",
            "Coentro fresco",
            "Pimenta jalapeño",
            "Azeite, sal e cominho"
        ];
        
        const nutritionalTable = this.generateNutritionalTable("Tacos Mexicanos", ingredients, 4);
        
        return `🌮 **Tacos Mexicanos Autênticos**

Uma receita tradicional da culinária mexicana:

**⏱️ Tempo:** 30 minutos | **📊 Dificuldade:** Fácil

**🥘 Ingredientes:**
• 8 tortillas de milho
• 300g de carne moída
• 1 cebola picada
• 2 dentes de alho
• 1 pimentão vermelho
• 1 tomate
• 1 abacate
• Queijo cheddar ralado
• Coentro fresco
• Pimenta jalapeño
• Azeite, sal e cominho

**👨‍🍳 Modo de Preparo:**
1. Refogue a cebola e alho no azeite
2. Adicione a carne e tempere com cominho
3. Corte o pimentão e tomate em cubos
4. Amasse o abacate com sal e limão
5. Aqueça as tortillas em frigideira
6. Monte os tacos com carne e vegetais
7. Adicione queijo e coentro
8. Sirva com jalapeño e guacamole

${nutritionalTable}

**💡 Dica:** Use tortillas de milho para o sabor mais autêntico!

Quer outras receitas mexicanas? 🇲🇽`;
    }

    getSideDishResponse() {
        // Armazena o contexto da sugestão
        this.lastSuggestionContext = "acompanhamento salada";
        
        const ingredients = [
            "1 alface romana",
            "2 tomates médios",
            "1 pepino",
            "1/2 cebola roxa",
            "1/2 abacate",
            "2 colheres de azeite extra virgem",
            "1 colher de vinagre balsâmico",
            "Sal, pimenta e orégano a gosto"
        ];
        
        const nutritionalTable = this.generateNutritionalTable("Salada Verde Refrescante", ingredients, 4);
        
        return `🥗 **Salada Verde Refrescante**

Perfeito acompanhamento para seu prato principal!

**⏱️ Tempo:** 10 minutos | **📊 Dificuldade:** Fácil

**🥘 Ingredientes:**
• 1 alface romana
• 2 tomates médios
• 1 pepino
• 1/2 cebola roxa
• 1/2 abacate
• 2 colheres de azeite extra virgem
• 1 colher de vinagre balsâmico
• Sal, pimenta e orégano a gosto

**👨‍🍳 Modo de Preparo:**
1. Lave e corte a alface em pedaços
2. Corte os tomates em cubos
3. Corte o pepino em rodelas
4. Fatie a cebola roxa finamente
5. Corte o abacate em cubos
6. Misture todos os ingredientes em uma tigela
7. Tempere com azeite, vinagre, sal, pimenta e orégano
8. Misture delicadamente e sirva

${nutritionalTable}

**💡 Dica:** Sirva imediatamente para manter a crocância da alface!

Quer outras opções de acompanhamento? 🥬`;
    }

    getDrinkResponse() {
        // Armazena o contexto da sugestão
        this.lastSuggestionContext = "bebida suco";
        
        const ingredients = [
            "2 laranjas",
            "1 limão",
            "1 colher de mel",
            "Gelo a gosto",
            "Folhas de hortelã (opcional)"
        ];
        
        return `🥤 **Suco Natural de Laranja com Limão**

Uma bebida refrescante e nutritiva para acompanhar sua refeição!

**⏱️ Tempo:** 5 minutos | **📊 Dificuldade:** Fácil

**🥘 Ingredientes:**
• 2 laranjas
• 1 limão
• 1 colher de mel
• Gelo a gosto
• Folhas de hortelã (opcional)

**👨‍🍳 Modo de Preparo:**
1. Esprema o suco das laranjas
2. Esprema o suco do limão
3. Misture os sucos em uma jarra
4. Adicione o mel e misture bem
5. Adicione gelo a gosto
6. Decore com folhas de hortelã
7. Sirva gelado

**💡 Dica:** Use laranjas frescas para um sabor mais intenso!

**📊 Benefícios:**
• Rico em vitamina C
• Hidratante e refrescante
• Natural e sem conservantes
• Perfeito para qualquer refeição

Quer outras opções de bebidas? 🍹`;
    }

    getProteinResponse() {
        // Armazena o contexto da sugestão
        this.lastSuggestionContext = "proteína frango";
        
        const ingredients = [
            "400g de peito de frango",
            "2 colheres de azeite",
            "2 dentes de alho",
            "1 colher de ervas finas",
            "Sal e pimenta a gosto",
            "1 limão"
        ];
        
        const nutritionalTable = this.generateNutritionalTable("Frango Grelhado com Ervas", ingredients, 4);
        
        return `🍗 **Frango Grelhado com Ervas**

Perfeita opção de proteína para sua refeição!

**⏱️ Tempo:** 20 minutos | **📊 Dificuldade:** Fácil

**🥘 Ingredientes:**
• 400g de peito de frango
• 2 colheres de azeite
• 2 dentes de alho
• 1 colher de ervas finas
• Sal e pimenta a gosto
• 1 limão

**👨‍🍳 Modo de Preparo:**
1. Corte o frango em filés finos
2. Tempere com sal, pimenta e alho picado
3. Adicione as ervas finas e o suco do limão
4. Deixe marinar por 10 minutos
5. Aqueça uma frigideira com azeite
6. Grelhe o frango por 4-5 minutos de cada lado
7. Sirva quente

${nutritionalTable}

**💡 Dica:** Não vire o frango muitas vezes para manter o suco!

Quer outras opções de proteína? 🥩`;
    }

    getVariationResponse() {
        // Armazena o contexto da sugestão
        this.lastSuggestionContext = "variação arroz";
        
        const ingredients = [
            "2 xícaras de arroz",
            "1 cebola média",
            "2 dentes de alho",
            "1 pimentão",
            "1 cenoura",
            "2 colheres de azeite",
            "Sal e temperos a gosto"
        ];
        
        const nutritionalTable = this.generateNutritionalTable("Arroz Colorido com Vegetais", ingredients, 4);
        
        return `🍚 **Arroz Colorido com Vegetais**

Uma variação deliciosa e nutritiva!

**⏱️ Tempo:** 25 minutos | **📊 Dificuldade:** Fácil

**🥘 Ingredientes:**
• 2 xícaras de arroz
• 1 cebola média
• 2 dentes de alho
• 1 pimentão
• 1 cenoura
• 2 colheres de azeite
• Sal e temperos a gosto

**👨‍🍳 Modo de Preparo:**
1. Refogue a cebola e o alho no azeite
2. Adicione o pimentão e a cenoura em cubos
3. Refogue por 3 minutos
4. Adicione o arroz e misture bem
5. Adicione água quente (dobro da quantidade de arroz)
6. Tempere com sal e temperos
7. Cozinhe em fogo baixo por 15 minutos
8. Deixe descansar por 5 minutos antes de servir

${nutritionalTable}

**💡 Dica:** Use vegetais frescos para mais sabor e cor!

Quer outras variações desta receita? 🌈`;
    }

    // ===================== SISTEMA DE ALTERNATIVAS PARA TODAS AS SUGESTÕES =====================

    getAlternativeSideDishResponse() {
        const ingredients = [
            "2 batatas médias",
            "2 colheres de azeite",
            "2 dentes de alho",
            "Sal, pimenta e alecrim a gosto",
            "1 colher de queijo parmesão ralado"
        ];
        
        const nutritionalTable = this.generateNutritionalTable("Batatas Assadas com Ervas", ingredients, 4);
        
        return `🥔 **Batatas Assadas com Ervas**

Uma alternativa deliciosa para acompanhar seu prato!

**⏱️ Tempo:** 30 minutos | **📊 Dificuldade:** Fácil

**🥘 Ingredientes:**
• 2 batatas médias
• 2 colheres de azeite
• 2 dentes de alho
• Sal, pimenta e alecrim a gosto
• 1 colher de queijo parmesão ralado

**👨‍🍳 Modo de Preparo:**
1. Lave e corte as batatas em cubos
2. Tempere com sal, pimenta e alecrim
3. Adicione o azeite e o alho picado
4. Misture bem todos os ingredientes
5. Coloque em uma assadeira untada
6. Asse em forno preaquecido a 200°C por 25 minutos
7. Finalize com queijo parmesão ralado
8. Sirva quente

${nutritionalTable}

**💡 Dica:** Asse até ficarem douradas e crocantes por fora!

Quer outras opções de acompanhamento? 🥔`;
    }

    getAlternativeVeganResponse() {
        const ingredients = [
            "300g de macarrão integral",
            "2 tomates maduros",
            "1 cebola média",
            "2 dentes de alho",
            "2 colheres de azeite",
            "Manjericão fresco, sal e pimenta"
        ];
        
        const nutritionalTable = this.generateNutritionalTable("Macarrão Vegano ao Pesto de Tomate", ingredients, 4);
        
        return `🍝 **Macarrão Vegano ao Pesto de Tomate**

Uma alternativa vegana deliciosa e nutritiva!

**⏱️ Tempo:** 20 minutos | **📊 Dificuldade:** Fácil

**🥘 Ingredientes:**
• 300g de macarrão integral
• 2 tomates maduros
• 1 cebola média
• 2 dentes de alho
• 2 colheres de azeite
• Manjericão fresco, sal e pimenta

**👨‍🍳 Modo de Preparo:**
1. Cozinhe o macarrão conforme instruções da embalagem
2. Refogue a cebola e o alho no azeite
3. Adicione os tomates cortados em cubos
4. Tempere com sal, pimenta e manjericão
5. Cozinhe até formar um molho consistente
6. Misture o macarrão com o molho
7. Finalize com manjericão fresco
8. Sirva imediatamente

${nutritionalTable}

**💡 Dica:** Use tomates bem maduros para um sabor mais intenso!

Quer outras opções veganas? 🌱`;
    }

    getAlternativeHealthyResponse() {
        const ingredients = [
            "1 xícara de quinoa",
            "1 abobrinha",
            "1 cenoura",
            "1/2 pimentão",
            "2 colheres de azeite",
            "Sal, pimenta e ervas a gosto"
        ];
        
        const nutritionalTable = this.generateNutritionalTable("Bowl de Quinoa com Vegetais", ingredients, 2);
        
        return `🥗 **Bowl de Quinoa com Vegetais**

Uma alternativa saudável e super nutritiva!

**⏱️ Tempo:** 25 minutos | **📊 Dificuldade:** Fácil

**🥘 Ingredientes:**
• 1 xícara de quinoa
• 1 abobrinha
• 1 cenoura
• 1/2 pimentão
• 2 colheres de azeite
• Sal, pimenta e ervas a gosto

**👨‍🍳 Modo de Preparo:**
1. Cozinhe a quinoa conforme instruções da embalagem
2. Corte todos os vegetais em cubos pequenos
3. Refogue os vegetais no azeite por 5 minutos
4. Tempere com sal, pimenta e ervas
5. Misture a quinoa cozida com os vegetais
6. Deixe descansar por 2 minutos
7. Sirva em bowls individuais
8. Decore com ervas frescas

${nutritionalTable}

**💡 Dica:** A quinoa é rica em proteínas e fibras!

Quer outras opções saudáveis? 🥤`;
    }

    getAlternativeQuickResponse() {
        const ingredients = [
            "2 ovos",
            "1 fatia de pão integral",
            "1 tomate",
            "1 fatia de queijo",
            "1 colher de azeite",
            "Sal, pimenta e orégano"
        ];
        
        const nutritionalTable = this.generateNutritionalTable("Omelete Express com Pão", ingredients, 1);
        
        return `🍳 **Omelete Express com Pão**

Uma alternativa rápida e nutritiva!

**⏱️ Tempo:** 8 minutos | **📊 Dificuldade:** Fácil

**🥘 Ingredientes:**
• 2 ovos
• 1 fatia de pão integral
• 1 tomate
• 1 fatia de queijo
• 1 colher de azeite
• Sal, pimenta e orégano

**👨‍🍳 Modo de Preparo:**
1. Bata os ovos com sal e pimenta
2. Corte o tomate em rodelas finas
3. Aqueça o azeite em uma frigideira
4. Despeje os ovos batidos
5. Adicione o tomate e o queijo
6. Dobre o omelete ao meio
7. Toaste o pão integral
8. Sirva o omelete com o pão

${nutritionalTable}

**💡 Dica:** Perfeito para um café da manhã rápido!

Quer outras opções rápidas? ⚡`;
    }

    getAlternativeDessertResponse() {
        const ingredients = [
            "1 lata de leite condensado",
            "1 lata de creme de leite",
            "1 xícara de suco de maracujá",
            "1 pacote de gelatina sem sabor",
            "1/2 xícara de açúcar"
        ];
        
        const nutritionalTable = this.generateNutritionalTable("Pudim de Maracujá", ingredients, 8);
        
        return `🍮 **Pudim de Maracujá**

Uma sobremesa deliciosa e refrescante!

**⏱️ Tempo:** 45 minutos | **📊 Dificuldade:** Médio

**🥘 Ingredientes:**
• 1 lata de leite condensado
• 1 lata de creme de leite
• 1 xícara de suco de maracujá
• 1 pacote de gelatina sem sabor
• 1/2 xícara de açúcar

**👨‍🍳 Modo de Preparo:**
1. Dissolva a gelatina no suco de maracujá
2. Misture o leite condensado e o creme de leite
3. Adicione a gelatina dissolvida
4. Misture bem até ficar homogêneo
5. Despeje em forminhas individuais
6. Leve à geladeira por 4 horas
7. Prepare a calda com açúcar e suco de maracujá
8. Desenforme e sirva com a calda

${nutritionalTable}

**💡 Dica:** Deixe na geladeira até ficar bem firme!

Quer outras opções de sobremesa? 🍰`;
    }

    getAlternativeDrinkResponse() {
        const ingredients = [
            "1 manga madura",
            "1 banana",
            "1 xícara de leite",
            "1 colher de mel",
            "Gelo a gosto",
            "Folhas de hortelã"
        ];
        
        return `🥤 **Vitamina de Manga com Banana**

Uma bebida nutritiva e energética!

**⏱️ Tempo:** 5 minutos | **📊 Dificuldade:** Fácil

**🥘 Ingredientes:**
• 1 manga madura
• 1 banana
• 1 xícara de leite
• 1 colher de mel
• Gelo a gosto
• Folhas de hortelã

**👨‍🍳 Modo de Preparo:**
1. Corte a manga em cubos
2. Corte a banana em rodelas
3. Bata tudo no liquidificador
4. Adicione o leite e o mel
5. Bata por 2 minutos
6. Adicione gelo a gosto
7. Bata mais 30 segundos
8. Sirva gelado com hortelã

**💡 Dica:** Use frutas bem maduras para mais doçura!

**📊 Benefícios:**
• Rico em vitaminas A e C
• Fonte de potássio
• Energético natural
• Hidratante e refrescante

Quer outras opções de bebidas? 🍹`;
    }

    getAlternativeProteinResponse() {
        const ingredients = [
            "400g de salmão",
            "2 colheres de azeite",
            "1 limão",
            "2 dentes de alho",
            "Sal, pimenta e endro a gosto"
        ];
        
        const nutritionalTable = this.generateNutritionalTable("Salmão Grelhado com Endro", ingredients, 4);
        
        return `🐟 **Salmão Grelhado com Endro**

Uma alternativa de proteína rica em ômega-3!

**⏱️ Tempo:** 15 minutos | **📊 Dificuldade:** Fácil

**🥘 Ingredientes:**
• 400g de salmão
• 2 colheres de azeite
• 1 limão
• 2 dentes de alho
• Sal, pimenta e endro a gosto

**👨‍🍳 Modo de Preparo:**
1. Tempere o salmão com sal e pimenta
2. Esprema o suco do limão
3. Misture o azeite com o alho picado
4. Pincele o salmão com a mistura
5. Aqueça uma frigideira antiaderente
6. Grelhe o salmão por 4-5 minutos de cada lado
7. Finalize com endro fresco
8. Sirva com rodelas de limão

${nutritionalTable}

**💡 Dica:** Não vire muitas vezes para manter o suco!

Quer outras opções de proteína? 🥩`;
    }

    getAlternativeVariationResponse() {
        const ingredients = [
            "2 xícaras de arroz",
            "1 cebola",
            "2 dentes de alho",
            "1 xícara de ervilhas",
            "1 cenoura",
            "2 colheres de azeite",
            "Sal e temperos a gosto"
        ];
        
        const nutritionalTable = this.generateNutritionalTable("Arroz Primavera com Ervilhas", ingredients, 4);
        
        return `🍚 **Arroz Primavera com Ervilhas**

Uma variação colorida e nutritiva!

**⏱️ Tempo:** 20 minutos | **📊 Dificuldade:** Fácil

**🥘 Ingredientes:**
• 2 xícaras de arroz
• 1 cebola
• 2 dentes de alho
• 1 xícara de ervilhas
• 1 cenoura
• 2 colheres de azeite
• Sal e temperos a gosto

**👨‍🍳 Modo de Preparo:**
1. Refogue a cebola e o alho no azeite
2. Adicione a cenoura em cubos pequenos
3. Refogue por 3 minutos
4. Adicione o arroz e misture bem
5. Adicione água quente (dobro do arroz)
6. Tempere com sal e temperos
7. Cozinhe por 10 minutos
8. Adicione as ervilhas e cozinhe mais 5 minutos

${nutritionalTable}

**💡 Dica:** As ervilhas adicionam cor e nutrientes!

Quer outras variações desta receita? 🌈`;
    }

    getAlternativeTraditionalResponse() {
        const ingredients = [
            "500g de feijão preto",
            "300g de linguiça calabresa",
            "200g de bacon",
            "1 cebola grande",
            "3 dentes de alho",
            "2 folhas de louro",
            "Sal e pimenta a gosto"
        ];
        
        const nutritionalTable = this.generateNutritionalTable("Feijão Tropeiro Tradicional", ingredients, 6);
        
        return `🍲 **Feijão Tropeiro Tradicional**

Uma receita tradicional brasileira deliciosa!

**⏱️ Tempo:** 60 minutos | **📊 Dificuldade:** Médio

**🥘 Ingredientes:**
• 500g de feijão preto
• 300g de linguiça calabresa
• 200g de bacon
• 1 cebola grande
• 3 dentes de alho
• 2 folhas de louro
• Sal e pimenta a gosto

**👨‍🍳 Modo de Preparo:**
1. Cozinhe o feijão com as folhas de louro
2. Corte a linguiça e o bacon em cubos
3. Refogue a linguiça e o bacon
4. Adicione a cebola e o alho picados
5. Refogue até dourar
6. Adicione o feijão cozido
7. Tempere com sal e pimenta
8. Cozinhe por 15 minutos em fogo baixo

${nutritionalTable}

**💡 Dica:** Sirva com arroz branco e couve refogada!

Quer outras receitas tradicionais? 🇧🇷`;
    }

    getAlternativeInternationalResponse() {
        const ingredients = [
            "300g de macarrão",
            "200g de camarões",
            "2 dentes de alho",
            "1 pimentão",
            "1 cebola",
            "2 colheres de azeite",
            "Sal, pimenta e páprica"
        ];
        
        const nutritionalTable = this.generateNutritionalTable("Macarrão com Camarões à Italiana", ingredients, 4);
        
        return `🍝 **Macarrão com Camarões à Italiana**

Uma receita internacional deliciosa!

**⏱️ Tempo:** 25 minutos | **📊 Dificuldade:** Médio

**🥘 Ingredientes:**
• 300g de macarrão
• 200g de camarões
• 2 dentes de alho
• 1 pimentão
• 1 cebola
• 2 colheres de azeite
• Sal, pimenta e páprica

**👨‍🍳 Modo de Preparo:**
1. Cozinhe o macarrão conforme instruções
2. Limpe e tempere os camarões
3. Refogue o alho no azeite
4. Adicione a cebola e o pimentão em tiras
5. Refogue por 3 minutos
6. Adicione os camarões
7. Cozinhe por 5 minutos
8. Misture com o macarrão e sirva

${nutritionalTable}

**💡 Dica:** Use camarões frescos para melhor sabor!

Quer outras receitas internacionais? 🌍`;
    }

    getGeneralAlternativesResponse() {
        return `🤔 **Entendi! Vamos tentar algo diferente...**

Que tipo de receita você gostaria de experimentar?

**🍽️ Opções disponíveis:**
• **Saudável:** Saladas, bowls, refogados leves
• **Rápida:** Omeletes, sanduíches, pratos express
• **Vegetariana:** Risottos, massas, pratos sem carne
• **Vegana:** Versões totalmente sem produtos animais
• **Tradicional:** Receitas clássicas e familiares
• **Internacional:** Culinária de outros países

**Ou me diga especificamente:**
• "Quero algo com [ingrediente]"
• "Algo para [ocasião]"
• "Receita [tipo específico]"

O que você tem em mente? 😊`;
    }

    getSandwichResponse() {
        // Armazena o contexto da sugestão
        this.lastSuggestionContext = "sanduíche";
        
        const ingredients = [
            "2 fatias de pão integral",
            "1 ovo",
            "1 fatia de queijo",
            "1 tomate",
            "1 folha de alface",
            "1 colher de maionese",
            "Sal e pimenta a gosto"
        ];
        
        const nutritionalTable = this.generateNutritionalTable("Sanduíche Natural", ingredients, 1);
        
        return `🥪 **Sanduíche Natural com Ovo**

Perfeito para uma refeição rápida e nutritiva!

**⏱️ Tempo:** 8 minutos | **📊 Dificuldade:** Fácil

**🥘 Ingredientes:**
• 2 fatias de pão integral
• 1 ovo
• 1 fatia de queijo
• 1 tomate
• 1 folha de alface
• 1 colher de maionese
• Sal e pimenta a gosto

**👨‍🍳 Modo de Preparo:**
1. Frite o ovo em uma frigideira antiaderente
2. Tempere com sal e pimenta
3. Toaste ligeiramente o pão integral
4. Corte o tomate em rodelas finas
5. Monte o sanduíche: pão, alface, tomate, ovo, queijo
6. Adicione a maionese
7. Feche com a segunda fatia de pão
8. Corte ao meio e sirva

${nutritionalTable}

**💡 Dica:** Use pão integral para mais fibras e nutrientes!

Quer outras opções de sanduíches? 🥪`;
    }

    isRequestingRecipeWithIngredients(message) {
        const lowerMessage = message.toLowerCase();
        
        // Detecta frases que indicam receita com ingredientes específicos
        const phrases = [
            'tenho em casa',
            'tenho na geladeira',
            'tenho na despensa',
            'com os ingredientes',
            'com o que tenho',
            'com o que tem',
            'usando',
            'com:',
            'ingredientes:',
            'tenho:',
            'disponível:',
            'disponivel:',
            'receita com',
            'fazer com',
            'cozinhar com',
            'preparar com'
        ];
        
        return phrases.some(phrase => lowerMessage.includes(phrase));
    }

    async getRecipeWithIngredients(message) {
        const lowerMessage = message.toLowerCase();
        
        // Extrai ingredientes da mensagem
        const ingredients = this.extractIngredientsFromMessage(message);
        
        console.log('Ingredientes detectados:', ingredients);
        
        if (ingredients.length === 0) {
            return `🍽️ **Ops! Não consegui identificar os ingredientes.**\n\nPor favor, me envie sua lista de ingredientes separados por vírgula, por exemplo:\n"Tenho: leite, óleo, batata, ovo, frango, requeijão, arroz"\n\nEu criarei uma receita deliciosa usando TODOS eles! 👨‍🍳`;
        }
        
        // Armazena os ingredientes para uso posterior
        this.lastIngredients = ingredients;
        
        // Mensagem de confirmação
        let confirmation = `🍽️ **Perfeito! Identifiquei seus ingredientes:**\n${ingredients.map(ing => `• ${ing}`).join('\n')}\n\nCriando uma receita completa que utilize TODOS eles...\n\n`;
        
        // Se tem poucos ingredientes, usa o sistema local
        if (ingredients.length <= 5) {
            const recipeType = this.analyzeIngredientsForRecipeType(ingredients);
            const recipe = this.generateRecipeByType(recipeType, ingredients);
            return confirmation + recipe;
        }
        
        // Para muitos ingredientes ou ingredientes complexos, tenta usar IA
        try {
            const aiRecipe = await this.generateRecipeWithAI(ingredients);
            if (aiRecipe) {
                return confirmation + aiRecipe;
            }
        } catch (error) {
            console.log('Erro ao gerar receita com IA, usando fallback:', error);
        }
        
        // Fallback para receita criativa local
        const recipe = this.generateCreativeRecipe(ingredients);
        return confirmation + recipe;
    }

    extractIngredientsFromMessage(message) {
        const lowerMessage = message.toLowerCase();
        const ingredients = [];
        
        // Primeiro, tenta extrair ingredientes entre colchetes [ingrediente]
        const bracketMatches = message.match(/\[([^\]]+)\]/g);
        if (bracketMatches) {
            bracketMatches.forEach(match => {
                const ingredient = match.replace(/[\[\]]/g, '').trim().toLowerCase();
                if (ingredient && ingredient.length > 2) {
                    ingredients.push(ingredient);
                }
            });
        }
        
        // Se encontrou ingredientes entre colchetes, retorna apenas esses (mais preciso)
        if (ingredients.length > 0) {
            return [...new Set(ingredients)];
        }
        
        // Lista expandida de ingredientes comuns
        const commonIngredients = [
            // Laticínios e derivados
            'leite', 'queijo', 'manteiga', 'creme de leite', 'iogurte', 'requeijão', 'requeijao',
            'parmesão', 'parmesao', 'mussarela', 'cheddar', 'ricota', 'cottage',
            
            // Doces e açúcares
            'nescau', 'achocolatado', 'chocolate', 'cacau', 'açúcar', 'acucar', 'açucar',
            'mel', 'açúcar mascavo', 'acucar mascavo', 'açucar mascavo', 'açúcar demerara',
            'canela', 'baunilha', 'essência', 'essencia', 'extrato de baunilha',
            'gotas de chocolate', 'chocolate em pó', 'chocolate em po',
            
            // Farinhas e grãos
            'farinha', 'trigo', 'farinha de trigo', 'farinha de aveia', 'farinha de coco',
            'farinha de amêndoa', 'farinha de amendoa', 'amido de milho', 'polvilho',
            'arroz', 'feijão', 'feijao', 'lentilha', 'grão de bico', 'grao de bico',
            'quinoa', 'aveia', 'linhaça', 'linhaca', 'chia',
            
            // Fermentos e agentes levedantes
            'fermento', 'fermento em pó', 'fermento em po', 'bicarbonato de sódio',
            'bicarbonato de sodio', 'fermento biológico', 'fermento biologico',
            
            // Ovos e proteínas
            'ovos', 'ovo', 'clara', 'gema', 'frango', 'carne', 'peixe', 'salmão', 'salmão',
            'atum', 'camarão', 'camarao', 'linguiça', 'linguica', 'bacon', 'presunto',
            'peito de frango', 'coxinha da asa', 'sobrecoxa',
            
            // Vegetais
            'tomate', 'cebola', 'alho', 'pimentão', 'pimentao', 'batata', 'cenoura',
            'abobrinha', 'berinjela', 'brócolis', 'brocolis', 'couve', 'alface',
            'rúcula', 'rucula', 'espinafre', 'repolho', 'couve-flor', 'couve flor',
            'pimenta', 'pimenta jalapeño', 'pimenta jalapeno', 'pimenta dedo de moça',
            'pimenta dedo de moca', 'pimenta biquinho',
            
            // Frutas
            'banana', 'maçã', 'maca', 'laranja', 'limão', 'limao', 'abacaxi', 'manga',
            'morango', 'uva', 'kiwi', 'abacate', 'coco', 'maracujá', 'maracuja',
            'goiaba', 'pera', 'pêssego', 'pessego', 'ameixa',
            
            // Óleos e gorduras
            'óleo', 'oleo', 'azeite', 'azeite de oliva', 'óleo de coco', 'oleo de coco',
            'margarina', 'banha', 'gordura vegetal',
            
            // Temperos e ervas
            'sal', 'pimenta', 'pimenta do reino', 'pimenta branca', 'pimenta rosa',
            'orégano', 'oregano', 'manjericão', 'manjericao', 'salsinha', 'salsinha',
            'cebolinha', 'coentro', 'tomilho', 'alecrim', 'louro', 'noz-moscada',
            'noz moscada', 'cominho', 'páprica', 'paprica', 'curry', 'gengibre',
            'alho poró', 'alho poro', 'cebolinha',
            
            // Massas e pães
            'macarrão', 'macarrao', 'espaguete', 'penne', 'fusilli', 'ravioli',
            'lasanha', 'pão', 'pao', 'pão francês', 'pao frances', 'pão de forma',
            'pao de forma', 'tortilla', 'wrap', 'pita', 'baguette',
            
            // Condimentos e molhos
            'ketchup', 'mostarda', 'maionese', 'molho de tomate', 'molho de soja',
            'vinagre', 'vinagre balsâmico', 'vinagre balsamico', 'limão', 'limao',
            'suco de limão', 'suco de limao', 'caldo de galinha', 'caldo de carne',
            'extrato de tomate', 'pasta de tomate',
            
            // Nozes e sementes
            'amendoim', 'castanha', 'nozes', 'amêndoas', 'amendoas', 'pistache',
            'avelã', 'avela', 'sementes de girassol', 'sementes de abóbora',
            'sementes de abobora',
            
            // Bebidas
            'café', 'cafe', 'chá', 'cha', 'suco', 'água', 'agua', 'refrigerante',
            'cerveja', 'vinho', 'licor', 'rum', 'vodka', 'whisky',
            
            // Outros
            'gelo', 'água gelada', 'agua gelada', 'água morna', 'agua morna',
            'leite condensado', 'creme de coco', 'leite de coco', 'coco ralado',
            'passas', 'tâmaras', 'tamaras', 'figo', 'damasco'
        ];
        
        // Procura por ingredientes na mensagem
        commonIngredients.forEach(ingredient => {
            if (lowerMessage.includes(ingredient)) {
                ingredients.push(ingredient);
            }
        });
        
        // Remove duplicatas
        return [...new Set(ingredients)];
    }

    analyzeIngredientsForRecipeType(ingredients) {
        // Detecta se é uma receita doce
        const sweetIngredients = ['nescau', 'achocolatado', 'chocolate', 'cacau', 'açúcar', 'acucar', 'açucar', 'canela', 'baunilha'];
        const hasSweetIngredients = ingredients.some(ing => sweetIngredients.includes(ing));
        
        // Detecta se tem ingredientes de bolo/panqueca
        const bakingIngredients = ['farinha', 'trigo', 'fermento', 'ovos', 'ovo', 'leite', 'manteiga', 'óleo', 'oleo'];
        const hasBakingIngredients = ingredients.some(ing => bakingIngredients.includes(ing));
        
        // Detecta se tem ingredientes salgados
        const savoryIngredients = ['sal', 'queijo', 'presunto', 'frango', 'carne', 'peixe', 'tomate', 'cebola', 'alho'];
        const hasSavoryIngredients = ingredients.some(ing => savoryIngredients.includes(ing));
        
        if (hasSweetIngredients && hasBakingIngredients) {
            return 'bolo_doce';
        } else if (hasBakingIngredients && !hasSavoryIngredients) {
            return 'panqueca';
        } else if (hasSavoryIngredients) {
            return 'prato_salgado';
        } else {
            return 'receita_simples';
        }
    }

    generateRecipeByType(recipeType, ingredients) {
        switch (recipeType) {
            case 'bolo_doce':
                return this.generateCakeRecipe(ingredients);
            case 'panqueca':
                return this.generatePancakeRecipe(ingredients);
            case 'prato_salgado':
                return this.generateSavoryRecipe(ingredients);
            default:
                return this.generateSimpleRecipe(ingredients);
        }
    }

    generateCakeRecipe(ingredients) {
        const hasNescau = ingredients.includes('nescau') || ingredients.includes('achocolatado') || ingredients.includes('chocolate');
        const hasCinnamon = ingredients.includes('canela');
        
        let recipeName, recipeIngredients, recipeSteps, recipeTip;
        
        if (hasNescau) {
            recipeName = "Bolo de Chocolate com Nescau";
            recipeIngredients = [
                "2 xícaras de farinha de trigo",
                "1 xícara de Nescau",
                "1 xícara de açúcar",
                "3 ovos",
                "1 xícara de leite",
                "1/2 xícara de óleo",
                "1 colher de fermento em pó",
                "1 pitada de sal"
            ];
            recipeSteps = [
                "Pré-aqueça o forno a 180°C",
                "Misture os ingredientes secos (farinha, Nescau, açúcar, fermento e sal)",
                "Em outro recipiente, bata os ovos com o leite e óleo",
                "Junte as misturas seca e líquida",
                "Misture até formar uma massa homogênea",
                "Despeje em forma untada",
                "Asse por 35-40 minutos",
                "Deixe esfriar antes de desenformar"
            ];
            recipeTip = "Para um bolo ainda mais fofo, bata as claras em neve separadamente!";
        } else {
            recipeName = "Bolo Simples";
            recipeIngredients = [
                "2 xícaras de farinha de trigo",
                "1 xícara de açúcar",
                "3 ovos",
                "1 xícara de leite",
                "1/2 xícara de óleo",
                "1 colher de fermento em pó",
                "1 pitada de sal"
            ];
            recipeSteps = [
                "Pré-aqueça o forno a 180°C",
                "Misture os ingredientes secos (farinha, açúcar, fermento e sal)",
                "Em outro recipiente, bata os ovos com o leite e óleo",
                "Junte as misturas seca e líquida",
                "Misture até formar uma massa homogênea",
                "Despeje em forma untada",
                "Asse por 35-40 minutos",
                "Deixe esfriar antes de desenformar"
            ];
            recipeTip = "Adicione gotas de baunilha se tiver para dar mais sabor!";
        }
        
        const nutritionalTable = this.generateNutritionalTable(recipeName, recipeIngredients, 8);
        
        return `🍰 **${recipeName}**

Perfeito para usar os ingredientes que você tem em casa!

**⏱️ Tempo:** 50 minutos | **📊 Dificuldade:** Fácil

**🥘 Ingredientes:**
${recipeIngredients.map(ing => `• ${ing}`).join('\n')}

**👨‍🍳 Modo de Preparo:**
${recipeSteps.map((step, index) => `${index + 1}. ${step}`).join('\n')}

${nutritionalTable}

**💡 Dica:** ${recipeTip}

Quer outras receitas com esses ingredientes? 🍰`;
    }

    generatePancakeRecipe(ingredients) {
        const nutritionalTable = this.generateNutritionalTable("Panquecas Simples", [
            "1 xícara de farinha de trigo",
            "1 xícara de leite",
            "2 ovos",
            "2 colheres de açúcar",
            "1 colher de fermento em pó",
            "1 pitada de sal",
            "2 colheres de óleo"
        ], 4);
        
        return `🥞 **Panquecas Simples**

Uma receita rápida e deliciosa com seus ingredientes!

**⏱️ Tempo:** 20 minutos | **📊 Dificuldade:** Fácil

**🥘 Ingredientes:**
• 1 xícara de farinha de trigo
• 1 xícara de leite
• 2 ovos
• 2 colheres de açúcar
• 1 colher de fermento em pó
• 1 pitada de sal
• 2 colheres de óleo

**👨‍🍳 Modo de Preparo:**
1. Misture a farinha, açúcar, fermento e sal
2. Em outro recipiente, bata os ovos com o leite
3. Junte as misturas seca e líquida
4. Adicione o óleo e misture bem
5. Aqueça uma frigideira antiaderente
6. Despeje pequenas porções da massa
7. Vire quando aparecerem bolhas
8. Sirva quente com mel ou frutas

${nutritionalTable}

**💡 Dica:** Para panquecas mais fofas, deixe a massa descansar 10 minutos!

Quer outras receitas com esses ingredientes? 🥞`;
    }

    generateSavoryRecipe(ingredients) {
        const nutritionalTable = this.generateNutritionalTable("Refogado Simples", [
            "2 ovos",
            "1 cebola",
            "2 dentes de alho",
            "2 colheres de óleo",
            "Sal e pimenta a gosto"
        ], 2);
        
        return `🍳 **Refogado Simples**

Uma receita rápida e nutritiva com seus ingredientes!

**⏱️ Tempo:** 15 minutos | **📊 Dificuldade:** Fácil

**🥘 Ingredientes:**
• 2 ovos
• 1 cebola
• 2 dentes de alho
• 2 colheres de óleo
• Sal e pimenta a gosto

**👨‍🍳 Modo de Preparo:**
1. Pique a cebola e o alho
2. Aqueça o óleo em uma frigideira
3. Refogue a cebola até ficar transparente
4. Adicione o alho e refogue por 1 minuto
5. Quebre os ovos na frigideira
6. Mexa suavemente com uma colher
7. Tempere com sal e pimenta
8. Sirva quente

${nutritionalTable}

**💡 Dica:** Adicione queijo ralado se tiver para dar mais sabor!

Quer outras receitas com esses ingredientes? 🍳`;
    }

    generateSimpleRecipe(ingredients) {
        const nutritionalTable = this.generateNutritionalTable("Receita Simples", [
            "Ingredientes disponíveis",
            "Temperos básicos"
        ], 2);
        
        return `🍽️ **Receita Simples**

Baseado nos ingredientes que você tem:

**⏱️ Tempo:** 20 minutos | **📊 Dificuldade:** Fácil

**🥘 Seus Ingredientes:**
${ingredients.map(ing => `• ${ing}`).join('\n')}

**👨‍🍳 Sugestão de Preparo:**
1. Organize todos os ingredientes
2. Prepare os temperos básicos (sal, pimenta)
3. Cozinhe os ingredientes principais
4. Tempere a gosto
5. Sirva quente

${nutritionalTable}

**💡 Dica:** Use sua criatividade para combinar os ingredientes!

Quer uma receita mais específica? Me diga o que você gostaria de fazer! 🍽️`;
    }

    async generateRecipeWithAI(ingredients) {
        // Primeiro tenta APIs gratuitas
        try {
            const freeRecipe = await this.searchFreeRecipeAPI(ingredients);
            if (freeRecipe) {
                return freeRecipe;
            }
        } catch (error) {
            console.log('Erro na API gratuita, tentando IA paga:', error);
        }

        // Se não tem API key configurada, usa fallback local
        if (!this.apiKey || this.apiKey === 'sua-api-key-aqui') {
            console.log('API key não configurada, usando fallback local');
            return null;
        }

        const prompt = this.createRecipePrompt(ingredients);
        
        try {
            const response = await fetch(this.apiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.apiKey}`
                },
                body: JSON.stringify({
                    model: 'gpt-3.5-turbo',
                    messages: [
                        {
                            role: 'system',
                            content: 'Você é um chef especialista em criar receitas criativas e deliciosas. Sempre retorne receitas completas e bem formatadas.'
                        },
                        {
                            role: 'user',
                            content: prompt
                        }
                    ],
                    max_tokens: 1000,
                    temperature: 0.7
                })
            });

            if (!response.ok) {
                throw new Error(`Erro na API: ${response.status}`);
            }

            const data = await response.json();
            const recipeText = data.choices[0].message.content;
            
            // Formata a receita para o padrão do sistema
            return this.formatAIRecipe(recipeText, ingredients);
            
        } catch (error) {
            console.error('Erro ao gerar receita com IA:', error);
            return null;
        }
    }

    async searchFreeRecipeAPI(ingredients) {
        // Tenta buscar receitas em APIs gratuitas
        const ingredientQuery = ingredients.join(' ');
        
        try {
            // API gratuita de receitas (exemplo usando Spoonacular API gratuita)
            const response = await fetch(`https://api.spoonacular.com/recipes/complexSearch?query=${encodeURIComponent(ingredientQuery)}&number=1&apiKey=demo`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const data = await response.json();
                if (data.results && data.results.length > 0) {
                    const recipe = data.results[0];
                    return this.formatFreeAPIRecipe(recipe, ingredients);
                }
            }
        } catch (error) {
            console.log('Erro na API gratuita Spoonacular:', error);
        }

        // Fallback: usa API de receitas brasileiras gratuita
        try {
            const response = await fetch(`https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(ingredientQuery)}`);
            
            if (response.ok) {
                const data = await response.json();
                if (data.meals && data.meals.length > 0) {
                    const recipe = data.meals[0];
                    return this.formatMealDBRecipe(recipe, ingredients);
                }
            }
        } catch (error) {
            console.log('Erro na API gratuita MealDB:', error);
        }

        return null;
    }

    formatFreeAPIRecipe(recipe, originalIngredients) {
        const nutritionalTable = this.generateNutritionalTable(recipe.title, originalIngredients, 4);
        
        return `🍽️ **${recipe.title}**

Receita encontrada com base nos seus ingredientes!

**⏱️ Tempo:** 30 minutos | **📊 Dificuldade:** Médio

**🥘 Ingredientes Disponíveis:**
${originalIngredients.map(ing => `• ${ing}`).join('\n')}

**👨‍🍳 Modo de Preparo:**
1. Prepare todos os ingredientes
2. Siga as instruções da receita original
3. Adapte conforme seus ingredientes disponíveis
4. Tempere a gosto
5. Sirva quente

${nutritionalTable}

**💡 Dica:** Esta receita foi adaptada para usar os ingredientes que você tem em casa!

Quer outras receitas com esses ingredientes? 🍽️`;
    }

    formatMealDBRecipe(recipe, originalIngredients) {
        const nutritionalTable = this.generateNutritionalTable(recipe.strMeal, originalIngredients, 4);
        
        // Extrai ingredientes da receita original
        const recipeIngredients = [];
        for (let i = 1; i <= 20; i++) {
            const ingredient = recipe[`strIngredient${i}`];
            const measure = recipe[`strMeasure${i}`];
            if (ingredient && ingredient.trim()) {
                recipeIngredients.push(`• ${measure} ${ingredient}`);
            }
        }

        return `🍽️ **${recipe.strMeal}**

Receita internacional adaptada para seus ingredientes!

**⏱️ Tempo:** 45 minutos | **📊 Dificuldade:** Médio

**🥘 Ingredientes da Receita Original:**
${recipeIngredients.join('\n')}

**🥘 Seus Ingredientes Disponíveis:**
${originalIngredients.map(ing => `• ${ing}`).join('\n')}

**👨‍🍳 Modo de Preparo:**
${recipe.strInstructions.split('\r\n').filter(step => step.trim()).map((step, index) => `${index + 1}. ${step.trim()}`).join('\n')}

${nutritionalTable}

**💡 Dica:** Adapte a receita usando os ingredientes que você tem disponível!

Quer outras receitas com esses ingredientes? 🍽️`;
    }

    createRecipePrompt(ingredients) {
        const ingredientsList = ingredients.join(', ');
        
        return `Você é um Chef de cozinha EXPERIENTE e CRIATIVO, especialista em resolver problemas na cozinha.

MINHA SITUAÇÃO: Tenho uma lista de ingredientes e preciso de uma receita prática e deliciosa.

REGRAS ESSENCIAIS:
1. Uso Total: NENHUM ingrediente da lista pode ser ignorado ou ficar de fora. Use TODOS obrigatoriamente.
2. Sem Adições: Não adicione ingredientes principais que não estejam na lista (ex: bacon, farinha de trigo, a menos que já estejam na lista).
3. Temperos Básicos: Você pode presumir que eu tenho sal, pimenta, alho e óleo/azeite sempre disponíveis.
4. Verificação Final: SEMPRE termine a receita com uma seção "✅ Verificação Final" confirmando que TODOS os ingredientes foram usados.

MEUS INGREDIENTES (TODOS DEVEM SER USADOS):
${ingredients.map((ing, idx) => `[${idx + 1}] ${ing}`).join('\n')}

SUA MISSÃO: Criar uma receita que utilize obrigatoriamente TODOS os ${ingredients.length} ingredientes acima. O nome da receita e modo de preparo devem ser coerentes e lógicos.

FORMATO DA RESPOSTA:

**NOME DA RECEITA**

Uma breve descrição do prato.

**🥘 Seus Ingredientes (TODOS serão utilizados):**
${ingredients.map(ing => `• ${ing}`).join('\n')}

**👨‍🍳 Modo de Preparo Passo a Passo:**
1. [passo que menciona ingrediente(s)]
2. [passo que menciona ingrediente(s)]
[continue usando TODOS os ingredientes...]

**⏱️ Tempo de Preparo:** [tempo]
**📊 Dificuldade:** [fácil/médio/difícil]
**👥 Porções:** [número de porções]

**💡 Dica do Chef:** [dica útil]

**✅ Verificação Final - Ingredientes Utilizados:**
✅ [ingrediente 1] - [como foi usado]
✅ [ingrediente 2] - [como foi usado]
...
✅ [ingrediente ${ingredients.length}] - [como foi usado]

🎉 Todos os ${ingredients.length} ingredientes foram utilizados com sucesso!

IMPORTANTE: Sua principal prioridade é garantir que 100% dos ingredientes sejam utilizados. Seja criativo, prático e nunca esqueça nenhum ingrediente!`;
    }

    formatAIRecipe(recipeText, originalIngredients) {
        // Adiciona informações extras e formata para o padrão do sistema
        const nutritionalTable = this.generateNutritionalTable("Receita Criativa", originalIngredients, 4);
        
        return `${recipeText}

${nutritionalTable}

**💡 Dica:** Esta receita foi criada especialmente para os ingredientes que você tem em casa!

Quer outras receitas criativas com esses ingredientes? 🍽️`;
    }

    generateCreativeRecipe(ingredients) {
        // Sistema de receitas criativas locais para fallback
        const recipeType = this.analyzeIngredientsForRecipeType(ingredients);
        
        // Se tem muitos ingredientes, oferece múltiplas sugestões
        if (ingredients.length > 8) {
            const suggestions = this.generateMultipleRecipeSuggestions(ingredients, 8);
            return this.formatMultipleSuggestions(suggestions);
        }
        
        // Gera receita criativa baseada nos ingredientes
        return this.createSmartRecipe(ingredients, recipeType);
    }

    createSmartRecipe(ingredients, recipeType) {
        const recipeName = this.generateDynamicRecipeName(ingredients, recipeType);
        const recipeSteps = this.generateDynamicRecipeSteps(ingredients, recipeType);
        const nutritionalTable = this.generateNutritionalTable(recipeName, ingredients, 4);
        const verification = this.verifyAllIngredientsUsed(ingredients, recipeSteps);
        
        return `🍽️ **${recipeName}**

Uma receita criativa e completa que utiliza TODOS os seus ingredientes!

**⏱️ Tempo:** ${this.estimateCookingTime(ingredients)} | **📊 Dificuldade:** ${this.estimateDifficulty(ingredients)}

**🥘 Seus Ingredientes (TODOS serão utilizados):**
${ingredients.map(ing => `• ${ing}`).join('\n')}

**👨‍🍳 Modo de Preparo Passo a Passo:**
${recipeSteps.map((step, index) => `${index + 1}. ${step}`).join('\n')}

${nutritionalTable}

**💡 Dica do Chef:** ${this.generateCookingTip(ingredients, recipeType)}

**✅ Verificação Final - Ingredientes Utilizados:**
${verification}

Quer outras receitas criativas com esses ingredientes? 🍽️`;
    }

    generateDynamicRecipeName(ingredients, recipeType) {
        // Sistema de geração de receitas com múltiplas variações
        const proteinIngredients = ingredients.filter(ing => 
            ['frango', 'carne', 'peixe', 'salmão', 'atum', 'camarão', 'camarao', 'linguiça', 'linguica', 'bacon', 'presunto'].includes(ing)
        );
        
        const vegetableIngredients = ingredients.filter(ing => 
            ['tomate', 'cebola', 'alho', 'pimentão', 'pimentao', 'batata', 'cenoura', 'abobrinha', 'berinjela', 'brócolis', 'brocolis', 'couve', 'alface'].includes(ing)
        );
        
        const grainIngredients = ingredients.filter(ing => 
            ['arroz', 'feijão', 'feijao', 'lentilha', 'grão de bico', 'grao de bico', 'quinoa', 'aveia'].includes(ing)
        );
        
        const dairyIngredients = ingredients.filter(ing => 
            ['queijo', 'manteiga', 'leite', 'creme de leite', 'iogurte', 'requeijão', 'requeijao'].includes(ing)
        );
        
        if (recipeType === 'bolo_doce') {
            return this.generateSweetRecipeName(ingredients);
        } else if (recipeType === 'panqueca') {
            return this.generatePancakeRecipeName(ingredients);
        } else {
            return this.generateSavoryRecipeName(ingredients, proteinIngredients, vegetableIngredients, grainIngredients, dairyIngredients);
        }
    }

    generateSweetRecipeName(ingredients) {
        const sweetNames = [
            "Bolo de Chocolate Artesanal",
            "Bolo Caseiro Delicioso", 
            "Bolo Cremoso Especial",
            "Bolo de Chocolate Gourmet",
            "Bolo Tradicional Brasileiro",
            "Bolo Úmido de Chocolate",
            "Bolo Fofinho Caseiro",
            "Bolo de Chocolate com Gotas",
            "Bolo Cremoso de Chocolate",
            "Bolo Tradicional da Vovó"
        ];
        return sweetNames[Math.floor(Math.random() * sweetNames.length)];
    }

    generatePancakeRecipeName(ingredients) {
        const pancakeNames = [
            "Panquecas Fluffy",
            "Panquecas Artesanais",
            "Panquecas Caseiras",
            "Panquecas Gourmet",
            "Panquecas Tradicionais",
            "Panquecas Fofinhas",
            "Panquecas Cremosas",
            "Panquecas Perfeitas",
            "Panquecas Deliciosas",
            "Panquecas da Casa"
        ];
        return pancakeNames[Math.floor(Math.random() * pancakeNames.length)];
    }

    generateSavoryRecipeName(ingredients, proteinIngredients, vegetableIngredients, grainIngredients, dairyIngredients) {
        // Estilos culinários internacionais
        const cuisines = {
            brazilian: {
                names: ["à Brasileira", "Estilo Brasileiro", "Tradicional Brasileiro", "da Casa", "Caseiro"],
                dishes: ["Estrogonofe", "Moqueca", "Baião de Dois", "Feijoada", "Vatapá", "Acarajé", "Bobó"]
            },
            italian: {
                names: ["à Italiana", "Estilo Italiano", "Italiano", "Mediterrâneo", "da Nonna"],
                dishes: ["Risotto", "Lasanha", "Espaguete", "Nhoque", "Penne", "Ravioli", "Carbonara", "Parmigiana"]
            },
            japanese: {
                names: ["Japonês", "Estilo Japonês", "Oriental", "Yakisoba", "Tempurá"],
                dishes: ["Yakisoba", "Tempurá", "Donburi", "Teriyaki", "Katsu", "Ramen", "Sushi", "Maki"]
            },
            mexican: {
                names: ["Mexicano", "Estilo Mexicano", "Tex-Mex", "Picante", "Especial"],
                dishes: ["Tacos", "Burritos", "Nachos", "Quesadillas", "Enchiladas", "Fajitas", "Chili", "Guacamole"]
            },
            french: {
                names: ["Francês", "Estilo Francês", "Provençal", "da Provença", "Gourmet"],
                dishes: ["Ratatouille", "Coq au Vin", "Bouillabaisse", "Cassoulet", "Confit", "Terrine", "Ragout"]
            },
            indian: {
                names: ["Indiano", "Estilo Indiano", "Curry", "Picante", "Especial"],
                dishes: ["Curry", "Biryani", "Tikka", "Masala", "Korma", "Vindaloo", "Tandoori", "Dal"]
            },
            thai: {
                names: ["Tailandês", "Estilo Tailandês", "Pad Thai", "Picante", "Especial"],
                dishes: ["Pad Thai", "Pad See Ew", "Tom Yum", "Green Curry", "Red Curry", "Massaman", "Som Tam"]
            }
        };

        // Métodos de preparo
        const cookingMethods = [
            "Refogado", "Grelhado", "Assado", "Cozido", "Salteado", "Empanado", 
            "Ao Molho", "Ao Forno", "Gratinado", "Cremoso", "Colorido", "Temperado",
            "Marinado", "Frito", "Escaldado", "Brasado", "Estufado", "Guisado"
        ];

        // Gera receita baseada nos ingredientes disponíveis
        const availableCuisines = Object.keys(cuisines);
        const selectedCuisine = availableCuisines[Math.floor(Math.random() * availableCuisines.length)];
        const cuisine = cuisines[selectedCuisine];
        
        // Escolhe um prato ou método de preparo
        const useDishName = Math.random() > 0.5;
        
        if (useDishName && proteinIngredients.length > 0) {
            // Usa nome de prato tradicional
            const dish = cuisine.dishes[Math.floor(Math.random() * cuisine.dishes.length)];
            const protein = proteinIngredients[0];
            return `${dish} de ${protein.charAt(0).toUpperCase() + protein.slice(1)} ${cuisine.names[Math.floor(Math.random() * cuisine.names.length)]}`;
        } else if (proteinIngredients.length > 0 && vegetableIngredients.length > 0) {
            // Combina proteína + vegetal + método + estilo
            const protein = proteinIngredients[0];
            const vegetable = vegetableIngredients[Math.floor(Math.random() * vegetableIngredients.length)];
            const method = cookingMethods[Math.floor(Math.random() * cookingMethods.length)];
            const style = cuisine.names[Math.floor(Math.random() * cuisine.names.length)];
            
            return `${protein.charAt(0).toUpperCase() + protein.slice(1)} ${method} com ${vegetable.charAt(0).toUpperCase() + vegetable.slice(1)} ${style}`;
        } else if (grainIngredients.length > 0 && vegetableIngredients.length > 0) {
            // Combina grão + vegetal + método + estilo
            const grain = grainIngredients[0];
            const vegetable = vegetableIngredients[Math.floor(Math.random() * vegetableIngredients.length)];
            const method = cookingMethods[Math.floor(Math.random() * cookingMethods.length)];
            const style = cuisine.names[Math.floor(Math.random() * cuisine.names.length)];
            
            return `${grain.charAt(0).toUpperCase() + grain.slice(1)} ${method} com ${vegetable.charAt(0).toUpperCase() + vegetable.slice(1)} ${style}`;
        } else if (proteinIngredients.length > 0) {
            // Apenas proteína + método + estilo
            const protein = proteinIngredients[0];
            const method = cookingMethods[Math.floor(Math.random() * cookingMethods.length)];
            const style = cuisine.names[Math.floor(Math.random() * cuisine.names.length)];
            
            return `${protein.charAt(0).toUpperCase() + protein.slice(1)} ${method} ${style}`;
        } else {
            // Fallback criativo
            const mainIngredient = ingredients[0];
            const method = cookingMethods[Math.floor(Math.random() * cookingMethods.length)];
            const style = cuisine.names[Math.floor(Math.random() * cuisine.names.length)];
            
            return `${mainIngredient.charAt(0).toUpperCase() + mainIngredient.slice(1)} ${method} ${style}`;
        }
    }

    generateDynamicRecipeSteps(ingredients, recipeType) {
        // Normalizar ingredientes para comparação
        const normalizedIngredients = ingredients.map(ing => ing.toLowerCase().trim());
        
        const proteinIngredients = normalizedIngredients.filter(ing => 
            ['frango', 'carne', 'peixe', 'salmão', 'salmao', 'atum', 'camarão', 'camarao', 'linguiça', 'linguica', 'bacon', 'presunto', 'ovo', 'ovos'].includes(ing)
        );
        
        const vegetableIngredients = normalizedIngredients.filter(ing => 
            ['tomate', 'cebola', 'alho', 'pimentão', 'pimentao', 'batata', 'cenoura', 'abobrinha', 'berinjela', 'brócolis', 'brocolis', 'couve', 'alface'].includes(ing)
        );
        
        const grainIngredients = normalizedIngredients.filter(ing => 
            ['arroz', 'feijão', 'feijao', 'lentilha', 'grão de bico', 'grao de bico', 'quinoa', 'aveia'].includes(ing)
        );
        
        const dairyIngredients = normalizedIngredients.filter(ing => 
            ['queijo', 'manteiga', 'leite', 'creme de leite', 'iogurte', 'requeijão', 'requeijao', 'nata'].includes(ing)
        );
        
        const oilIngredients = normalizedIngredients.filter(ing => 
            ['óleo', 'oleo', 'azeite'].includes(ing)
        );
        
        // Categorização de ingredientes completa para garantir uso de todos
        
        if (recipeType === 'bolo_doce') {
            const steps = [
                "Pré-aqueça o forno a 180°C",
                "Misture todos os ingredientes secos em uma tigela",
                "Em outra tigela, misture os ingredientes líquidos",
                "Junte as misturas seca e líquida",
                "Misture até formar uma massa homogênea",
                "Despeje em forma untada e enfarinhada",
                "Asse por 35-40 minutos ou até dourar",
                "Deixe esfriar antes de desenformar"
            ];
            return steps;
        } else if (recipeType === 'panqueca') {
            const steps = [
                "Misture todos os ingredientes em uma tigela",
                "Deixe a massa descansar por 10 minutos",
                "Aqueça uma frigideira antiaderente",
                "Despeje pequenas porções da massa",
                "Vire quando aparecerem bolhas na superfície",
                "Cozinhe do outro lado até dourar",
                "Repita com o restante da massa",
                "Sirva quente com acompanhamentos"
            ];
            return steps;
        } else if (recipeType === 'prato_salgado') {
            // Gera passos baseados nos ingredientes específicos, garantindo que TODOS sejam usados
            const steps = [];
            const ingredientesUsados = new Set();
            
            // Preparação inicial
            if (grainIngredients.length > 0) {
                const arroz = grainIngredients.find(ing => ing === 'arroz') || grainIngredients[0];
                steps.push(`Cozinhe o ${arroz} conforme instruções da embalagem`);
                ingredientesUsados.add(arroz);
            }
            
            // Proteínas (especialmente frango e ovo)
            const frango = proteinIngredients.find(ing => ing === 'frango');
            const ovo = proteinIngredients.find(ing => ing === 'ovo' || ing === 'ovos');
            
            if (frango) {
                steps.push(`Corte o frango em cubos pequenos e tempere com sal e pimenta`);
                ingredientesUsados.add('frango');
            }
            
            if (vegetableIngredients.length > 0) {
                const batata = vegetableIngredients.find(ing => ing === 'batata');
                if (batata) {
                    steps.push(`Descasque e corte as batatas em cubos de 1cm`);
                    ingredientesUsados.add('batata');
                } else {
                    steps.push(`Corte os vegetais (${vegetableIngredients.slice(0, 3).join(', ')}) em pedaços uniformes`);
                    vegetableIngredients.slice(0, 3).forEach(v => ingredientesUsados.add(v));
                }
            }
            
            // Óleo
            if (oilIngredients.length > 0) {
                const oleo = oilIngredients[0];
                steps.push(`Aqueça o ${oleo} em uma panela grande`);
                ingredientesUsados.add(oleo);
            } else {
                steps.push("Aqueça um pouco de óleo em uma panela grande");
            }
            
            if (normalizedIngredients.includes('cebola') && normalizedIngredients.includes('alho')) {
                steps.push("Refogue a cebola e alho até ficarem dourados");
                ingredientesUsados.add('cebola');
                ingredientesUsados.add('alho');
            } else if (normalizedIngredients.includes('cebola')) {
                steps.push("Refogue a cebola até ficar transparente");
                ingredientesUsados.add('cebola');
            } else if (normalizedIngredients.includes('alho')) {
                steps.push("Refogue o alho até ficar dourado");
                ingredientesUsados.add('alho');
            }
            
            // Frango
            if (frango) {
                steps.push(`Adicione o frango cortado e refogue até dourar bem todos os lados`);
                steps.push(`Retire o frango da panela e reserve`);
            }
            
            // Batata e arroz juntos (tipo risoto)
            const temBatata = normalizedIngredients.includes('batata');
            const temArroz = normalizedIngredients.includes('arroz');
            const temLeite = normalizedIngredients.includes('leite');
            
            if (temArroz && temBatata && temLeite) {
                steps.push(`Na mesma panela, adicione mais um pouco de óleo se necessário`);
                steps.push(`Adicione o arroz e refogue por 2 minutos até ficar translúcido`);
                steps.push(`Adicione as batatas cortadas em cubos e refogue junto por mais 3 minutos`);
                steps.push(`Vá adicionando o leite aos poucos (como em um risoto tradicional), sempre mexendo`);
                steps.push(`Continue adicionando leite e mexendo até que o arroz esteja quase cozido (cerca de 15 minutos)`);
                ingredientesUsados.add('arroz');
                ingredientesUsados.add('batata');
                ingredientesUsados.add('leite');
            } else if (temArroz && temLeite) {
                steps.push(`Adicione o arroz e refogue por 2 minutos`);
                steps.push(`Vá adicionando o leite aos poucos, sempre mexendo, até o arroz ficar cremoso`);
                ingredientesUsados.add('arroz');
                ingredientesUsados.add('leite');
            } else if (temArroz) {
                steps.push(`Adicione o arroz e refogue`);
            }
            
            if (vegetableIngredients.length > 0 && !temBatata) {
                steps.push("Adicione os vegetais em ordem de cozimento (mais duros primeiro)");
            }
            
            // Requeijão
            const temRequeijao = normalizedIngredients.includes('requeijão') || normalizedIngredients.includes('requeijao');
            if (temRequeijao) {
                if (frango) {
                    steps.push(`Quando o arroz estiver quase pronto, adicione o frango reservado`);
                }
                const requeijaoIng = normalizedIngredients.find(ing => ing === 'requeijão' || ing === 'requeijao') || 'requeijão';
                steps.push(`Quando o arroz estiver cremoso e cozido, adicione o requeijão e misture bem`);
                ingredientesUsados.add(requeijaoIng);
            }
            
            // Ovo
            if (ovo) {
                steps.push(`Bata o ovo levemente em uma tigela`);
                steps.push(`Retire a panela do fogo e adicione o ovo batido, mexendo rapidamente para que cozinhe com o calor residual (tipo carbonara)`);
                ingredientesUsados.add('ovo');
            }
            
            // Verificar ingredientes não usados e adicionar no final se necessário
            const todosIngredientes = normalizedIngredients;
            todosIngredientes.forEach(ing => {
                if (!ingredientesUsados.has(ing)) {
                    // Ingredientes que podem ser adicionados como tempero ou finalização
                    if (ing === 'queijo') {
                        steps.push(`Finalize com queijo ralado por cima`);
                        ingredientesUsados.add('queijo');
                    } else if (!['sal', 'pimenta', 'alho', 'cebola'].includes(ing)) {
                        // Adiciona ingredientes que não foram mencionados
                        steps.push(`Adicione o ${ing} e misture bem`);
                        ingredientesUsados.add(ing);
                    }
                }
            });
            
            steps.push("Tempere com sal e pimenta a gosto");
            steps.push("Ajuste os temperos e sirva quente");
            
            return steps;
        } else {
            const steps = [
                "Organize todos os ingredientes disponíveis",
                "Prepare os temperos básicos",
                "Aqueça uma panela com um pouco de óleo",
                "Cozinhe os ingredientes em ordem de dureza",
                "Tempere a gosto durante o cozimento",
                "Misture bem todos os ingredientes",
                "Deixe cozinhar até ficar no ponto",
                "Sirva quente"
            ];
            return steps;
        }
    }

    // Função para verificar se todos os ingredientes foram usados
    verifyAllIngredientsUsed(ingredients, recipeSteps) {
        const normalizedIngredients = ingredients.map(ing => ing.toLowerCase().trim());
        const stepsText = recipeSteps.join(' ').toLowerCase();
        const usedIngredients = [];
        const missingIngredients = [];
        
        normalizedIngredients.forEach(ing => {
            // Verifica variações comuns (ovo/ovos, requeijão/requeijao, etc)
            const variations = [];
            variations.push(ing);
            
            // Adiciona variações conhecidas
            if (ing === 'ovos') variations.push('ovo');
            if (ing === 'ovo') variations.push('ovos');
            if (ing === 'requeijao') variations.push('requeijão');
            if (ing === 'requeijão') variations.push('requeijao');
            if (ing === 'oleo') variations.push('óleo');
            if (ing === 'óleo') variations.push('oleo');
            if (ing === 'salmao') variations.push('salmão');
            if (ing === 'salmão') variations.push('salmao');
            
            // Verifica se alguma variação aparece nos passos
            const isUsed = variations.some(variation => stepsText.includes(variation));
            
            if (isUsed) {
                usedIngredients.push(ing);
            } else {
                missingIngredients.push(ing);
            }
        });
        
        if (missingIngredients.length === 0) {
            return `${ingredients.map(ing => `✅ ${ing}`).join('\n')}\n\n🎉 **Todos os ${ingredients.length} ingredientes foram utilizados com sucesso!**`;
        } else {
            // Se faltar algum, menciona mas não mostra erro (pode ser que esteja implícito)
            return `${ingredients.map(ing => {
                const normalizedIng = ing.toLowerCase().trim();
                if (usedIngredients.some(ui => ui.toLowerCase() === normalizedIng)) {
                    return `✅ ${ing}`;
                } else {
                    // Verifica novamente com mais flexibilidade
                    const found = normalizedIngredients.find(ni => {
                        const variations = [ni, ni + 's', ni.replace('ão', 'ao'), ni.replace('ao', 'ão')];
                        return variations.some(v => stepsText.includes(v));
                    });
                    return found ? `✅ ${ing} (usado)` : `⚠️ ${ing}`;
                }
            }).join('\n')}\n\n📝 Verifique se todos os ingredientes foram mencionados no modo de preparo.`;
        }
    }

    estimateCookingTime(ingredients) {
        if (ingredients.includes('fermento') || ingredients.includes('bicarbonato')) {
            return "45 minutos";
        } else if (ingredients.includes('farinha') && ingredients.includes('ovos')) {
            return "25 minutos";
        } else if (ingredients.includes('carne') || ingredients.includes('frango')) {
            return "35 minutos";
        } else {
            return "20 minutos";
        }
    }

    estimateDifficulty(ingredients) {
        const complexIngredients = ['fermento', 'bicarbonato', 'massa', 'pasta'];
        const hasComplex = complexIngredients.some(ing => ingredients.some(ingredient => ingredient.includes(ing)));
        
        if (hasComplex || ingredients.length > 8) {
            return "Médio";
        } else if (ingredients.length > 5) {
            return "Fácil";
        } else {
            return "Muito Fácil";
        }
    }

    generateCookingTip(ingredients, recipeType) {
        const tips = {
            'bolo_doce': [
                "Para um bolo mais fofo, bata as claras em neve separadamente!",
                "Adicione uma pitada de sal para realçar o sabor doce!",
                "Use ingredientes em temperatura ambiente para melhor resultado!"
            ],
            'panqueca': [
                "Deixe a massa descansar para panquecas mais macias!",
                "Use uma frigideira antiaderente para facilitar o manuseio!",
                "Experimente diferentes recheios e coberturas!"
            ],
            'prato_salgado': [
                "Corte os ingredientes em pedaços uniformes para cozimento igual!",
                "Tempere aos poucos e prove durante o cozimento!",
                "Use ervas frescas se tiver disponível!"
            ]
        };

        const recipeTips = tips[recipeType] || [
            "Use sua criatividade para combinar os sabores!",
            "Tempere aos poucos e prove durante o cozimento!",
            "Aproveite os ingredientes que você tem em casa!"
        ];

        return recipeTips[Math.floor(Math.random() * recipeTips.length)];
    }

    // Função para detectar se o usuário está selecionando uma receita específica
    isSelectingSpecificRecipe(message) {
        if (!this.lastSuggestedRecipes || this.lastSuggestedRecipes.length === 0) {
            return null;
        }

        const lowerMessage = message.toLowerCase().trim();
        let bestMatch = null;
        let bestScore = 0;
        
        // Calcula pontuação para cada receita sugerida
        for (const recipeName of this.lastSuggestedRecipes) {
            const lowerRecipeName = recipeName.toLowerCase();
            let score = 0;
            
            // 1. Correspondência exata (pontuação máxima)
            if (lowerMessage === lowerRecipeName) {
                return recipeName; // Retorna imediatamente se for exata
            }
            
            // 2. Mensagem contém o nome completo da receita
            if (lowerMessage.includes(lowerRecipeName)) {
                score += 100;
            }
            
            // 3. Nome da receita contém a mensagem (parcial)
            if (lowerRecipeName.includes(lowerMessage)) {
                score += 80;
            }
            
            // 4. Análise de palavras-chave
            const recipeWords = lowerRecipeName.split(' ').filter(word => word.length > 2);
            const messageWords = lowerMessage.split(' ').filter(word => word.length > 2);
            
            // Conta palavras que coincidem exatamente
            const exactMatches = recipeWords.filter(recipeWord => 
                messageWords.includes(recipeWord)
            );
            score += exactMatches.length * 20;
            
            // Conta palavras que se contêm mutuamente
            const partialMatches = recipeWords.filter(recipeWord => 
                messageWords.some(msgWord => 
                    msgWord.includes(recipeWord) || recipeWord.includes(msgWord)
                )
            );
            score += (partialMatches.length - exactMatches.length) * 10;
            
            // 5. Bonus para palavras importantes (estilo, método de preparo)
            const importantWords = ['brasileiro', 'italiano', 'francês', 'mexicano', 'japonês', 'tailandês', 'indiano', 'grelhado', 'assado', 'frito', 'estufado', 'refogado', 'cozido'];
            const importantMatches = recipeWords.filter(word => 
                importantWords.includes(word) && messageWords.includes(word)
            );
            score += importantMatches.length * 30;
            
            // Atualiza melhor correspondência
            if (score > bestScore) {
                bestScore = score;
                bestMatch = recipeName;
            }
        }
        
        // Só retorna se a pontuação for significativa (pelo menos 30 pontos)
        return bestScore >= 30 ? bestMatch : null;
    }

    // Função para gerar detalhes completos de uma receita específica
    generateSpecificRecipeDetails(recipeName, ingredients) {
        const recipeType = this.analyzeIngredientsForRecipeType(ingredients);
        const recipeSteps = this.generateDynamicRecipeSteps(ingredients, recipeType);
        const nutritionalTable = this.generateNutritionalTable(recipeName, ingredients, 4);
        const cookingTip = this.generateCookingTip(ingredients, recipeType);
        const cookingTime = this.estimateCookingTime(ingredients);
        const difficulty = this.estimateDifficulty(ingredients);
        
        // Verificação de ingredientes usados nos passos
        const verification = this.verifyAllIngredientsUsed(ingredients, recipeSteps);
        
        return `🍽️ **${recipeName}**

Receita completa e prática que utiliza TODOS os seus ingredientes!

**⏱️ Tempo:** ${cookingTime} | **📊 Dificuldade:** ${difficulty}

**🥘 Seus Ingredientes (TODOS serão utilizados):**
${ingredients.map(ing => `• ${ing}`).join('\n')}

**👨‍🍳 Modo de Preparo Passo a Passo:**
${recipeSteps.map((step, index) => `${index + 1}. ${step}`).join('\n')}

${nutritionalTable}

**💡 Dica do Chef:** ${cookingTip}

**✅ Verificação Final - Ingredientes Utilizados:**
${verification}

Quer outras receitas criativas com esses ingredientes? 🍽️`;
    }

    // Função para gerar múltiplas sugestões de receitas
    generateMultipleRecipeSuggestions(ingredients, count = 8) {
        const suggestions = [];
        const usedNames = new Set();
        
        for (let i = 0; i < count; i++) {
            let recipeName;
            let attempts = 0;
            
            // Tenta gerar um nome único
            do {
                recipeName = this.generateDynamicRecipeName(ingredients, this.analyzeIngredientsForRecipeType(ingredients));
                attempts++;
            } while (usedNames.has(recipeName) && attempts < 20);
            
            if (!usedNames.has(recipeName)) {
                usedNames.add(recipeName);
                suggestions.push({
                    name: recipeName,
                    emoji: this.getRecipeEmoji(recipeName),
                    description: this.generateRecipeDescription(recipeName, ingredients)
                });
            }
        }
        
        return suggestions;
    }

    getRecipeEmoji(recipeName) {
        const name = recipeName.toLowerCase();
        
        if (name.includes('bolo') || name.includes('doce')) return '🍰';
        if (name.includes('panqueca')) return '🥞';
        if (name.includes('frango')) return '🍗';
        if (name.includes('carne')) return '🥩';
        if (name.includes('peixe') || name.includes('salmão')) return '🐟';
        if (name.includes('arroz')) return '🍚';
        if (name.includes('pizza') || name.includes('lasanha')) return '🍕';
        if (name.includes('taco') || name.includes('burrito')) return '🌮';
        if (name.includes('sushi') || name.includes('yakisoba')) return '🍣';
        if (name.includes('risotto') || name.includes('italiano')) return '🍝';
        if (name.includes('curry') || name.includes('indiano')) return '🍛';
        if (name.includes('pad thai') || name.includes('tailandês')) return '🍜';
        if (name.includes('ratatouille') || name.includes('francês')) return '🥘';
        if (name.includes('estrogonofe') || name.includes('brasileiro')) return '🍽️';
        
        return '🍽️'; // Default
    }

    generateRecipeDescription(recipeName, ingredients) {
        const name = recipeName.toLowerCase();
        const descriptions = [];
        
        if (name.includes('brasileiro') || name.includes('brasileira')) {
            descriptions.push("Receita tradicional brasileira");
        }
        if (name.includes('italiano') || name.includes('italiana')) {
            descriptions.push("Estilo italiano autêntico");
        }
        if (name.includes('japonês') || name.includes('japonesa')) {
            descriptions.push("Culinária japonesa");
        }
        if (name.includes('mexicano') || name.includes('mexicana')) {
            descriptions.push("Sabores mexicanos");
        }
        if (name.includes('francês') || name.includes('francesa')) {
            descriptions.push("Culinária francesa");
        }
        if (name.includes('indiano') || name.includes('indiana')) {
            descriptions.push("Especiarias indianas");
        }
        if (name.includes('tailandês') || name.includes('tailandesa')) {
            descriptions.push("Culinária tailandesa");
        }
        if (name.includes('grelhado') || name.includes('grelhada')) {
            descriptions.push("Preparo grelhado");
        }
        if (name.includes('assado') || name.includes('assada')) {
            descriptions.push("Preparo assado");
        }
        if (name.includes('cremoso') || name.includes('cremosa')) {
            descriptions.push("Textura cremosa");
        }
        if (name.includes('picante')) {
            descriptions.push("Tempero picante");
        }
        
        return descriptions.length > 0 ? descriptions.join(', ') : "Receita criativa e saborosa";
    }

    // Função para formatar múltiplas sugestões
    formatMultipleSuggestions(suggestions) {
        // Armazena as receitas sugeridas para referência posterior
        this.lastSuggestedRecipes = suggestions.map(s => s.name);
        
        let result = `🍽️ **Múltiplas Sugestões de Receitas**\n\n`;
        result += `Baseado nos seus ingredientes, aqui estão várias opções criativas:\n\n`;
        
        suggestions.forEach((suggestion, index) => {
            result += `${suggestion.emoji} **${suggestion.name}**\n`;
            result += `*${suggestion.description}*\n\n`;
        });
        
        result += `**💡 Dica:** Cada receita pode ser preparada com os ingredientes que você tem em casa!\n\n`;
        result += `Quer ver os detalhes de alguma receita específica? Me diga qual! 🍽️`;
        
        return result;
    }

    getCreativeRecipeTemplates() {
        return {
            'bolo_doce': {
                name: "Bolo Criativo",
                emoji: "🍰",
                time: "45 minutos",
                difficulty: "Fácil",
                baseIngredients: ["farinha", "ovos", "leite", "óleo", "fermento"],
                steps: [
                    "Misture os ingredientes secos",
                    "Adicione os ingredientes líquidos",
                    "Misture até formar uma massa homogênea",
                    "Despeje em forma untada",
                    "Asse em forno preaquecido",
                    "Deixe esfriar antes de servir"
                ],
                tip: "Use sua criatividade para adicionar sabores especiais!"
            },
            'panqueca': {
                name: "Panquecas Criativas",
                emoji: "🥞",
                time: "25 minutos",
                difficulty: "Fácil",
                baseIngredients: ["farinha", "ovos", "leite", "óleo"],
                steps: [
                    "Misture todos os ingredientes",
                    "Deixe a massa descansar 10 minutos",
                    "Aqueça uma frigideira",
                    "Despeje pequenas porções",
                    "Vire quando aparecerem bolhas",
                    "Sirva quente"
                ],
                tip: "Experimente diferentes recheios e coberturas!"
            },
            'prato_salgado': {
                name: "Prato Criativo",
                emoji: "🍽️",
                time: "30 minutos",
                difficulty: "Médio",
                baseIngredients: ["ingredientes principais", "temperos", "óleo"],
                steps: [
                    "Prepare todos os ingredientes",
                    "Aqueça o óleo em uma panela",
                    "Refogue os temperos",
                    "Adicione os ingredientes principais",
                    "Cozinhe até ficar no ponto",
                    "Tempere a gosto e sirva"
                ],
                tip: "Combine os sabores de forma harmoniosa!"
            },
            'receita_simples': {
                name: "Receita Criativa",
                emoji: "🍽️",
                time: "20 minutos",
                difficulty: "Fácil",
                baseIngredients: ["ingredientes disponíveis"],
                steps: [
                    "Organize todos os ingredientes",
                    "Prepare os temperos básicos",
                    "Cozinhe os ingredientes principais",
                    "Tempere a gosto",
                    "Sirva quente"
                ],
                tip: "Use sua criatividade para combinar os ingredientes!"
            }
        };
    }

    customizeRecipeTemplate(template, ingredients) {
        // Cria uma receita personalizada baseada no template e ingredientes
        const availableIngredients = ingredients.filter(ing => 
            template.baseIngredients.some(base => ing.includes(base))
        );
        
        const nutritionalTable = this.generateNutritionalTable(template.name, ingredients, 4);
        
        return `${template.emoji} **${template.name}**

Uma receita criativa com os ingredientes que você tem em casa!

**⏱️ Tempo:** ${template.time} | **📊 Dificuldade:** ${template.difficulty}

**🥘 Ingredientes Disponíveis:**
${ingredients.map(ing => `• ${ing}`).join('\n')}

**👨‍🍳 Modo de Preparo:**
${template.steps.map((step, index) => `${index + 1}. ${step}`).join('\n')}

${nutritionalTable}

**💡 Dica:** ${template.tip}

Quer outras receitas criativas com esses ingredientes? ${template.emoji}`;
    }

    // Método para configurar API de IA (OpenAI, Gemini, etc.)
    configureAI(apiKey, apiUrl = 'https://api.openai.com/v1/chat/completions') {
        this.apiKey = apiKey;
        this.apiUrl = apiUrl;
        console.log('API de IA configurada:', apiUrl);
    }

    // Método para testar a API
    async testAI() {
        if (!this.apiKey) {
            return 'API key não configurada. Use configureAI(apiKey) para configurar.';
        }

        try {
            const testIngredients = ['farinha', 'ovos', 'leite'];
            const recipe = await this.generateRecipeWithAI(testIngredients);
            return recipe ? 'API funcionando corretamente!' : 'Erro na API';
        } catch (error) {
            return `Erro na API: ${error.message}`;
        }
    }
}

// Exportar para uso em outros arquivos
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AIService;
}
