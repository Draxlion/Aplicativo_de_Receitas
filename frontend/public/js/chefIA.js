// ===================== CHEF IA - Sistema de Inteligência Artificial REAL =====================

class ChefIA {
    constructor() {
        this.conversationHistory = [];
        // Carrega o nome do usuário do localStorage
        const usuarioLogado = localStorage.getItem('usuarioLogado');
        if (usuarioLogado) {
            try {
                const usuario = JSON.parse(usuarioLogado);
                this.currentUser = usuario.nome || "Usuário";
            } catch (error) {
                this.currentUser = "Usuário";
            }
        } else {
            this.currentUser = "Usuário";
        }
        this.isTyping = false;
        this.aiService = new AIService();
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.startConversation();
        this.updateTime();
        setInterval(() => this.updateTime(), 60000); // Atualiza a cada minuto
    }

    setupEventListeners() {
        // Botão de envio
        const sendButton = document.querySelector('.send');
        const inputField = document.querySelector('.inputChef');
        
        sendButton.addEventListener('click', () => this.sendMessage());
        inputField.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.sendMessage();
            }
        });

        // Botões de sugestões rápidas
        const quickButtons = document.querySelectorAll('.botoesRapidos button, .botoes button');
        quickButtons.forEach(button => {
            button.addEventListener('click', () => {
                const suggestion = button.textContent.trim();
                this.sendSuggestion(suggestion);
            });
        });
    }

    startConversation() {
        // Mensagem de boas-vindas já está no HTML, apenas adiciona interatividade
        this.addTypingIndicator();
        setTimeout(() => {
            this.removeTypingIndicator();
        }, 1000);
    }

    async sendMessage() {
        const inputField = document.querySelector('.inputChef');
        const message = inputField.value.trim();
        
        if (!message) return;

        // Adiciona mensagem do usuário
        this.addUserMessage(message);
        inputField.value = '';

        // Simula processamento da IA
        this.addTypingIndicator();
        
        setTimeout(() => {
            this.removeTypingIndicator();
            this.processUserMessage(message);
        }, 1500 + Math.random() * 1000); // Simula tempo de processamento
    }

    sendSuggestion(suggestion) {
        const inputField = document.querySelector('.inputChef');
        inputField.value = suggestion;
        this.sendMessage();
    }

    addUserMessage(message) {
        const chatContainer = document.querySelector('.chat-container');
        const userMessage = this.createUserMessageElement(message);
        chatContainer.appendChild(userMessage);
        this.scrollToBottom();
    }

    addTypingIndicator() {
        if (this.isTyping) return;
        
        this.isTyping = true;
        const chatContainer = document.querySelector('.chat-container');
        const typingElement = this.createTypingElement();
        chatContainer.appendChild(typingElement);
        this.scrollToBottom();
    }

    removeTypingIndicator() {
        const typingElement = document.querySelector('.typing-indicator');
        if (typingElement) {
            typingElement.remove();
        }
        this.isTyping = false;
    }

    async processUserMessage(message) {
        try {
            // Adiciona mensagem do usuário ao histórico
            this.conversationHistory.push({
                role: 'user',
                content: message
            });

            // Chama a IA real
            const response = await this.aiService.sendMessage(message, this.conversationHistory);
            
            // Adiciona resposta da IA ao histórico
            this.conversationHistory.push({
                role: 'assistant',
                content: response
            });

            // Limita o histórico para não sobrecarregar
            if (this.conversationHistory.length > 20) {
                this.conversationHistory = this.conversationHistory.slice(-20);
            }

            this.addAIMessage(response);
        } catch (error) {
            console.error('Erro ao processar mensagem:', error);
            this.addAIMessage('Desculpe, ocorreu um erro. Tente novamente em alguns instantes.');
        }
    }

    // Método removido - agora usamos IA real através do aiService

    // Métodos antigos removidos - agora usamos IA real

    // Todos os métodos de geração de resposta foram removidos
    // Agora usamos IA real através do aiService

    createUserMessageElement(message) {
        const messageDiv = document.createElement('div');
        messageDiv.className = 'resposta-container';
        messageDiv.innerHTML = `
            <div class="resposta">${message}</div>
            <div class="hora">${this.getCurrentTime()}</div>
        `;
        return messageDiv;
    }

    createTypingElement() {
        const typingDiv = document.createElement('div');
        typingDiv.className = 'message chef typing-indicator';
        typingDiv.innerHTML = `
            <div class="icon"><img src="/imagens/chapeuzinho.png" alt="Chef IA" /></div>
            <div class="content">
                <p>Chef IA está digitando<span class="dots">...</span></p>
            </div>
        `;
        return typingDiv;
    }

    addAIMessage(response) {
        const chatContainer = document.querySelector('.chat-container');
        const aiMessage = this.createAIMessageElement(response);
        chatContainer.appendChild(aiMessage);
        this.scrollToBottom();
    }

    createAIMessageElement(response) {
        const messageDiv = document.createElement('div');
        messageDiv.className = 'message chef';
        messageDiv.innerHTML = `
            <div class="icon"><img src="/imagens/chapeuzinho.png" alt="Chef IA" /></div>
            <div class="content">
                ${response}
            </div>
            <div class="hora">${this.getCurrentTime()}</div>
        `;
        return messageDiv;
    }

    // Métodos de criação de cards removidos - IA real retorna texto formatado

    getCurrentTime() {
        const now = new Date();
        return now.toLocaleTimeString('pt-BR', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
    }

    updateTime() {
        const timeElements = document.querySelectorAll('#hora-atual');
        timeElements.forEach(element => {
            element.textContent = this.getCurrentTime();
        });
    }

    scrollToBottom() {
        const chatContainer = document.querySelector('.chat-container');
        chatContainer.scrollTop = chatContainer.scrollHeight;
    }
}

// ===================== INICIALIZAÇÃO =====================

let chefIA;

// Função para inicializar o ChefIA
function inicializarChefIA() {
    chefIA = new ChefIA();
    
    // Adiciona animação de digitação
    const style = document.createElement('style');
    style.textContent = `
        .typing-indicator .dots {
            animation: typing 1.5s infinite;
        }
        
        @keyframes typing {
            0%, 60%, 100% { opacity: 0; }
            30% { opacity: 1; }
        }
        
        .message {
            animation: slideIn 0.3s ease-out;
        }
        
        @keyframes slideIn {
            from {
                opacity: 0;
                transform: translateY(20px);
            }
            to {
                opacity: 1;
                transform: translateY(0);
            }
        }
    `;
    document.head.appendChild(style);
}

// Executa quando o DOM estiver pronto ou imediatamente se já estiver pronto
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', inicializarChefIA);
} else {
  // DOM já está pronto, executa imediatamente
  inicializarChefIA();
}

// ===================== FUNÇÕES GLOBAIS =====================

// Função para abrir modal de receita (pode ser expandida)
function openRecipeModal(recipeData) {
    // Implementar modal de receita completa
    console.log('Abrindo receita:', recipeData);
}

// Função para salvar receita favorita
function saveRecipe(recipeName) {
    // Implementar sistema de favoritos
    alert(`Receita "${recipeName}" salva nos favoritos! ❤️`);
}

// Função para compartilhar receita
function shareRecipe(recipeName) {
    if (navigator.share) {
        navigator.share({
            title: `Receita: ${recipeName}`,
            text: `Confira esta receita incrível do Chef IA!`,
            url: window.location.href
        });
    } else {
        // Fallback para navegadores que não suportam Web Share API
        navigator.clipboard.writeText(`Receita: ${recipeName} - ${window.location.href}`);
        alert('Link da receita copiado para a área de transferência!');
    }
}
