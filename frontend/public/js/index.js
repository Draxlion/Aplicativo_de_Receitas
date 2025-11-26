// ===================== CONFIGURAÇÃO DA API =====================
// URL base do backend - ajuste se necessário
// Se estiver usando Live Server (porta diferente de 3000), sempre usa o backend na porta 3000
const BACKEND_URL = 'http://localhost:3000';
const API_BASE_URL = window.location.port !== '3000' && (window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost')
  ? BACKEND_URL
  : (window.location.port === '3000' ? '' : BACKEND_URL);

// Modal de Segurança - inicializa quando o DOM estiver pronto
function inicializarModal() {
  const openModalButton = document.querySelector("#open-modal");
  const segurança = document.querySelector("#segurança");
  const fade = document.querySelector("#fadeModal");

  if (openModalButton && segurança && fade) {
    const toggleModal = () => {
      segurança.classList.toggle("hide");
      fade.classList.toggle("hide");
    };

    [openModalButton, fade].forEach((el) => {
      el.addEventListener("click", toggleModal);
    });
  }
}

// Inicializa modal quando DOM estiver pronto
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', inicializarModal);
} else {
  inicializarModal();
}

// Função para inicializar a aplicação
function inicializarApp() {
  const btnEntrar = document.getElementById('btn-entrar');
  const btnCadastrar = document.getElementById('btn-cadastrar');
  const loginDiv = document.getElementById('login');
  const cadastroDiv = document.getElementById('cadastro');

  const switchTabs = (activeTab, inactiveTab, activeDiv, inactiveDiv) => {
    activeTab.classList.add('active');
    inactiveTab.classList.remove('active');
    activeDiv.classList.remove('hide');
    inactiveDiv.classList.add('hide');
  };

  // Garante que apenas o login está visível ao carregar a página
  if (loginDiv && cadastroDiv) {
    loginDiv.classList.remove('hide');
    cadastroDiv.classList.add('hide');
  }
  if (btnEntrar && btnCadastrar) {
    btnEntrar.classList.add('active');
    btnCadastrar.classList.remove('active');
  }

  // Limpa campos ao fazer logout
  const usuarioLogado = localStorage.getItem('usuarioLogado');
  if (!usuarioLogado) {
    // Limpa campos de login se não houver usuário logado
    const emailInput = loginDiv?.querySelector('input[type="email"]');
    const senhaInput = loginDiv?.querySelector('input[type="password"]');
    if (emailInput) emailInput.value = '';
    if (senhaInput) senhaInput.value = '';
  }

  btnEntrar?.addEventListener('click', () => {
    switchTabs(btnEntrar, btnCadastrar, loginDiv, cadastroDiv);
  });

  btnCadastrar?.addEventListener('click', () => {
    switchTabs(btnCadastrar, btnEntrar, cadastroDiv, loginDiv);
  });

  // ===================== CADASTRO =====================
  const btnCadastro = document.querySelector('#cadastro .laranja');
  if (!btnCadastro) {
    console.error('Botão de cadastro não encontrado! Verifique se o elemento existe.');
    return;
  }
  btnCadastro.addEventListener('click', async (e) => {
    e.preventDefault();

    const nome = document.querySelector('#cadastro input[name="nome"]').value.trim();
    const email = document.querySelector('#cadastro input[name="email"]').value.trim();
    const telefone = document.querySelector('#cadastro input[name="telefone"]').value.trim();
    const senha = document.querySelector('#cadastro input[name="senha"]').value.trim();

    if (!nome || !email || !senha) {
      alert('Preencha todos os campos obrigatórios.');
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/usuarios/cadastrar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nome, email, telefone, senha })
      });

      let data;
      try {
        const text = await response.text();
        data = text ? JSON.parse(text) : {};
      } catch (e) {
        console.error('Erro ao parsear JSON:', e);
        data = { erro: 'Erro ao processar resposta do servidor.' };
      }

      if (response.ok) {
        alert('✅ Usuário cadastrado com sucesso!');
        // Limpa os campos após cadastro bem-sucedido
        document.querySelector('#cadastro input[name="nome"]').value = '';
        document.querySelector('#cadastro input[name="email"]').value = '';
        document.querySelector('#cadastro input[name="telefone"]').value = '';
        document.querySelector('#cadastro input[name="senha"]').value = '';
        
        btnEntrar.click();
      } else {
        alert(`⚠️ Erro: ${data.erro || data.mensagem || 'Falha ao cadastrar.'}`);
      }
    } catch (error) {
      console.error('Erro na requisição:', error);
      if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
        alert('❌ Não foi possível conectar ao servidor.\n\nCertifique-se de que o backend está rodando na porta 3000.\nExecute: npm start na pasta backend');
      } else {
        alert(`❌ Erro: ${error.message || 'Não foi possível conectar ao servidor.'}`);
      }
    }
  });

  // ===================== LOGIN =====================
  const btnLogin = document.querySelector('#login .laranja');
  if (!btnLogin) {
    console.error('Botão de login não encontrado!');
    return;
  }
  btnLogin.addEventListener('click', async (e) => {
    e.preventDefault();

    const email = document.querySelector('#login input[type="email"]').value.trim();
    const senha = document.querySelector('#login input[type="password"]').value.trim();

    if (!email || !senha) {
      alert('Informe seu email e senha.');
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/usuarios/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, senha })
      });

      let data;
      try {
        const text = await response.text();
        data = text ? JSON.parse(text) : {};
      } catch (e) {
        console.error('Erro ao parsear JSON:', e);
        data = { erro: 'Erro ao processar resposta do servidor.' };
      }

      if (response.ok) {
        alert(`🎉 Bem-vindo, ${data.usuario?.nome || 'usuário'}!`);
        // Armazena temporariamente os dados do usuário (se desejar)
        localStorage.setItem('usuarioLogado', JSON.stringify(data.usuario));
        // Redireciona para a tela inicial no servidor backend
        // Sempre redireciona para o backend na porta 3000 para garantir que funcione
        const backendUrl = 'http://localhost:3000';
        window.location.href = `${backendUrl}/telaInicial.html`;
      } else {
        alert(`⚠️ Erro: ${data.erro || 'Email ou senha incorretos.'}`);
      }
    } catch (error) {
      console.error('Erro na requisição:', error);
      if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
        alert('❌ Não foi possível conectar ao servidor.\n\nCertifique-se de que o backend está rodando na porta 3000.\nExecute: npm start na pasta backend');
      } else {
        alert(`❌ Erro: ${error.message || 'Não foi possível conectar ao servidor.'}`);
      }
    }
  });
}

// Executa quando o DOM estiver pronto ou imediatamente se já estiver pronto
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', inicializarApp);
} else {
  // DOM já está pronto, executa imediatamente
  inicializarApp();
}


// Atualiza a hora no rodapé
function atualizarHora() {
  const agora = new Date();
  const horas = agora.getHours().toString().padStart(2, '0');
  const minutos = agora.getMinutes().toString().padStart(2, '0');
  const el = document.getElementById("hora-atual");
  if (el) el.textContent = `${horas}:${minutos}`;
}
atualizarHora();
setInterval(atualizarHora, 60000);

// Abre rota no Google Maps
function abrirRota(destino) {
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(position => {
      const { latitude: lat, longitude: lon } = position.coords;
      const url = `https://www.google.com/maps/dir/?api=1&origin=${lat},${lon}&destination=${encodeURIComponent(destino)}`;
      window.open(url, '_blank');
    }, () => alert('Não foi possível obter sua localização.'));
  } else {
    alert('Seu navegador não suporta geolocalização.');
  }
}

// Botão de localizar no mapa
const btnLocalizar = document.getElementById('btnLocalizar');
if (btnLocalizar) {
  btnLocalizar.addEventListener('click', () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(position => {
        const { latitude: lat, longitude: lon } = position.coords;
        const iframe = document.querySelector('.mapa-google iframe');
        iframe.src = `https://www.google.com/maps/embed/v1/view?key=SUA_CHAVE_API&center=${lat},${lon}&zoom=14`;
      }, () => alert('Não foi possível obter sua localização.'));
    } else {
      alert('Seu navegador não suporta geolocalização.');
    }
  });
}
