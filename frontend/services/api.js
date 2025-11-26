// Configuração da URL base da API
const BACKEND_URL = 'http://localhost:3000';
const API_BASE_URL = window.location.port !== '3000' && (window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost')
  ? BACKEND_URL
  : (window.location.port === '3000' ? '' : BACKEND_URL);

export async function get(url, params = {}) {
  // Remove valores undefined e null dos params
  const cleanParams = {};
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      cleanParams[key] = value;
    }
  }
  
  // Adiciona a URL base se necessário
  const urlCompleta = url.startsWith('http') ? url : `${API_BASE_URL}${url}`;
  const qs = new URLSearchParams(cleanParams).toString();
  const full = qs ? `${urlCompleta}?${qs}` : urlCompleta;
  
  console.log('Fazendo requisição para:', full);
  
  const r = await fetch(full);
  
  if (!r.ok) {
    const errorText = await r.text();
    console.error(`Erro HTTP ${r.status}:`, errorText);
    throw new Error(`Erro HTTP ${r.status}: ${errorText}`);
  }
  
  const data = await r.json();
  console.log('Resposta recebida:', data);
  return data;
}
