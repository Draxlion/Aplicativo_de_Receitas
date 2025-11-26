// ===================== CONFIGURAÇÃO DA API DE IA =====================

// IMPORTANTE: Para usar IA real, você precisa de uma chave de API
// Opções disponíveis:

// 1. OPENAI (ChatGPT) - Mais avançada
// - Acesse: https://platform.openai.com/api-keys
// - Crie uma conta e gere uma chave
// - Substitua 'YOUR_OPENAI_API_KEY_HERE' pela sua chave real

// 2. ALTERNATIVAS GRATUITAS:
// - Hugging Face: https://huggingface.co/inference-api
// - Cohere: https://cohere.ai/
// - Anthropic Claude: https://console.anthropic.com/

const API_CONFIG = {
    // Configuração da OpenAI
    OPENAI: {
        apiKey: 'YOUR_OPENAI_API_KEY_HERE', // Substitua pela sua chave
        model: 'gpt-3.5-turbo', // ou 'gpt-4' para versão mais avançada
        maxTokens: 1000,
        temperature: 0.7
    },
    
    // Configuração alternativa (Hugging Face)
    HUGGING_FACE: {
        apiKey: 'YOUR_HUGGING_FACE_API_KEY_HERE',
        model: 'microsoft/DialoGPT-medium',
        apiUrl: 'https://api-inference.huggingface.co/models'
    },
    
    // Configuração para usar modo offline (fallback inteligente)
    OFFLINE_MODE: {
        enabled: true, // Sempre habilitado como fallback
        useAdvancedFallback: true // Usa sistema de fallback mais inteligente
    }
};

// Função para verificar se a API está configurada
function isAPIConfigured() {
    return API_CONFIG.OPENAI.apiKey !== 'YOUR_OPENAI_API_KEY_HERE' && 
           API_CONFIG.OPENAI.apiKey.length > 10;
}

// Função para obter configuração ativa
function getActiveConfig() {
    if (isAPIConfigured()) {
        return {
            provider: 'openai',
            config: API_CONFIG.OPENAI
        };
    } else {
        return {
            provider: 'offline',
            config: API_CONFIG.OFFLINE_MODE
        };
    }
}

// Exportar configurações
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { API_CONFIG, isAPIConfigured, getActiveConfig };
}
