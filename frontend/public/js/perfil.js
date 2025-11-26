// Função para inicializar o perfil
function inicializarPerfil() {
  const usuarioLogado = localStorage.getItem('usuarioLogado');
  
  if (usuarioLogado) {
    try {
      const usuario = JSON.parse(usuarioLogado);
      const nomeUsuario = usuario.nome || 'Usuário';
      const emailUsuario = usuario.email || '';
      
      // Atualiza o nome e email no perfil
      const nomeElement = document.querySelector('.textGroup h1');
      const textGroupParagrafos = document.querySelectorAll('.textGroup p[style*="color: #ffd7d4"]');
      const emailElement = textGroupParagrafos[0]; // Primeiro parágrafo é o email
      const bioElement = textGroupParagrafos[1]; // Segundo parágrafo é a bio
      
      if (nomeElement) {
        nomeElement.textContent = nomeUsuario;
      }
      if (emailElement && emailUsuario) {
        emailElement.textContent = emailUsuario;
      }
    } catch (error) {
      console.error('Erro ao carregar dados do usuário:', error);
    }
  } else {
    // Se não houver usuário logado, redireciona para login
    window.location.href = '/index.html';
    return;
  }

  // ==================== BOTÃO DE EDITAR PERFIL ====================
  const btnEditar = document.querySelector('.edita');
  let editando = false;
  
  if (btnEditar) {
    btnEditar.addEventListener('click', () => {
      const nomeElement = document.querySelector('.textGroup h1');
      const textGroupParagrafos = document.querySelectorAll('.textGroup p[style*="color: #ffd7d4"]');
      const emailElement = textGroupParagrafos[0]; // Primeiro parágrafo é o email
      const bioElement = textGroupParagrafos[1]; // Segundo parágrafo é a bio
      
      if (!editando) {
        // Habilita edição
        editando = true;
        
        if (nomeElement) {
          nomeElement.contentEditable = 'true';
          nomeElement.style.border = '1px solid #fff';
          nomeElement.style.borderRadius = '4px';
          nomeElement.style.padding = '4px';
          nomeElement.style.outline = 'none';
        }
        
        if (emailElement) {
          emailElement.contentEditable = 'true';
          emailElement.style.border = '1px solid #fff';
          emailElement.style.borderRadius = '4px';
          emailElement.style.padding = '4px';
          emailElement.style.outline = 'none';
        }
        
        if (bioElement) {
          bioElement.contentEditable = 'true';
          bioElement.style.border = '1px solid #fff';
          bioElement.style.borderRadius = '4px';
          bioElement.style.padding = '4px';
          bioElement.style.outline = 'none';
        }
        
        btnEditar.textContent = '✓';
        btnEditar.style.backgroundColor = '#4CAF50';
        btnEditar.title = 'Salvar alterações';
      } else {
        // Desabilita edição e salva
        editando = false;
        
        if (nomeElement) {
          nomeElement.contentEditable = 'false';
          nomeElement.style.border = 'none';
          nomeElement.style.padding = '0';
        }
        
        if (emailElement) {
          emailElement.contentEditable = 'false';
          emailElement.style.border = 'none';
          emailElement.style.padding = '0';
        }
        
        if (bioElement) {
          bioElement.contentEditable = 'false';
          bioElement.style.border = 'none';
          bioElement.style.padding = '0';
        }
        
        btnEditar.textContent = '✎';
        btnEditar.style.backgroundColor = '';
        btnEditar.title = 'Editar perfil';
        
        // Atualiza localStorage
        if (usuarioLogado) {
          try {
            const usuario = JSON.parse(usuarioLogado);
            usuario.nome = nomeElement ? nomeElement.textContent.trim() : usuario.nome;
            usuario.email = emailElement ? emailElement.textContent.trim() : usuario.email;
            localStorage.setItem('usuarioLogado', JSON.stringify(usuario));
            alert('✅ Perfil atualizado com sucesso!');
          } catch (error) {
            console.error('Erro ao salvar perfil:', error);
            alert('⚠️ Erro ao salvar perfil. Tente novamente.');
          }
        }
      }
    });
  }

  // ==================== FUNÇÃO PARA EXIBIR LIMITAÇÕES ====================
  function exibirLimitacoes() {
    const limitacoesSalvas = localStorage.getItem('limitacoesUsuario');
    const containerLimitacoes = document.getElementById('limitacoesSelecionadas');
    const listaLimitacoes = document.getElementById('listaLimitacoes');
    
    if (!containerLimitacoes || !listaLimitacoes) return;
    
    if (limitacoesSalvas) {
      try {
        const limitacoes = JSON.parse(limitacoesSalvas);
        
        if (limitacoes.length > 0) {
          listaLimitacoes.innerHTML = '';
          limitacoes.forEach(lim => {
            const badge = document.createElement('span');
            badge.className = 'badge-limite';
            badge.style.cssText = 'background-color: #fff3cd; color: #856404; padding: 6px 12px; border-radius: 20px; font-size: 14px; display: inline-flex; align-items: center; gap: 6px; border: 1px solid #ffc107;';
            badge.innerHTML = `<i class="fas fa-check-circle" style="font-size: 12px;"></i> ${lim}`;
            listaLimitacoes.appendChild(badge);
          });
          containerLimitacoes.style.display = 'block';
        } else {
          containerLimitacoes.style.display = 'none';
        }
      } catch (error) {
        console.error('Erro ao carregar limitações:', error);
        containerLimitacoes.style.display = 'none';
      }
    } else {
      containerLimitacoes.style.display = 'none';
    }
  }

  // Carrega as limitações ao iniciar a página
  exibirLimitacoes();

  // ==================== CONFIGURAR LIMITAÇÕES ====================
  const btnConfig = document.querySelector(".btnConfig");
  const configureBox = document.querySelector(".configure");
  const configLimitacoes = document.querySelector(".configLimitacoes");
  const btnCancelar = document.querySelector(".btnBranco");
  const btnSalvar = document.querySelector(".configLimitacoes .btnLaranja");

  if (btnConfig && configureBox && configLimitacoes) {
    btnConfig.addEventListener("click", () => {
      configureBox.style.display = "none";
      configLimitacoes.style.display = "block";
      btnConfig.style.display = "none";
      
      // Carrega as limitações salvas e marca os checkboxes correspondentes
      const limitacoesSalvas = localStorage.getItem('limitacoesUsuario');
      if (limitacoesSalvas) {
        try {
          const limitacoes = JSON.parse(limitacoesSalvas);
          
          // Mapeamento inverso: nome -> ID do checkbox
          const mapeamentoNomeParaId = {
            'Doença Celíaca': 'checkCeliaca',
            'Diabetes': 'checkDiabetes',
            'Intolerância à Lactose': 'checkLactose',
            'Hipertensão': 'checkHipertensao',
            'Problemas Renais': 'checkProbRenal',
            'Alergias Alimentares': 'checkAlergias',
            'Alergia a Nozes e Castanhas': 'checkNozes',
            'Alergia a Peixes e Frutos do Mar': 'checkPeixes',
            'Alergia a Carnes Vermelhas': 'checkCarnes',
            'Alergia a Ovos': 'checkOvos',
            'Alergia a Soja': 'checkSoja'
          };
          
          // Desmarca todos primeiro
          Object.values(mapeamentoNomeParaId).forEach(id => {
            const checkbox = document.querySelector(`#${id}`);
            if (checkbox) checkbox.checked = false;
          });
          
          // Marca os checkboxes das limitações salvas
          limitacoes.forEach(nome => {
            const id = mapeamentoNomeParaId[nome];
            if (id) {
              const checkbox = document.querySelector(`#${id}`);
              if (checkbox) checkbox.checked = true;
            }
          });
        } catch (error) {
          console.error('Erro ao carregar limitações:', error);
        }
      }
    });
  }

  if (btnCancelar && configureBox && configLimitacoes && btnConfig) {
    btnCancelar.addEventListener("click", () => {
      configLimitacoes.style.display = "none";
      configureBox.style.display = "block";
      btnConfig.style.display = "block";
    });
  }

  if (btnSalvar && configLimitacoes && configureBox && btnConfig) {
    btnSalvar.addEventListener("click", () => {
      // Limpa todas as restrições visíveis
      document.querySelectorAll(".restAlimentar").forEach(div => {
        div.classList.add("hide");
      });

      document.querySelectorAll(".restSelecionadas").forEach(div => {
        div.classList.add("hide");
      });

      // Mapeamento de checkboxes para nomes amigáveis
      const mapeamentoLimitacoes = {
        celiaca: { nome: 'Doença Celíaca', elemento: document.querySelector("#checkCeliaca") },
        diabetes: { nome: 'Diabetes', elemento: document.querySelector("#checkDiabetes") },
        lactose: { nome: 'Intolerância à Lactose', elemento: document.querySelector("#checkLactose") },
        hipertensao: { nome: 'Hipertensão', elemento: document.querySelector("#checkHipertensao") },
        probRenal: { nome: 'Problemas Renais', elemento: document.querySelector("#checkProbRenal") },
        alergias: { nome: 'Alergias Alimentares', elemento: document.querySelector("#checkAlergias") },
        nozes: { nome: 'Alergia a Nozes e Castanhas', elemento: document.querySelector("#checkNozes") },
        peixes: { nome: 'Alergia a Peixes e Frutos do Mar', elemento: document.querySelector("#checkPeixes") },
        carnes: { nome: 'Alergia a Carnes Vermelhas', elemento: document.querySelector("#checkCarnes") },
        ovos: { nome: 'Alergia a Ovos', elemento: document.querySelector("#checkOvos") },
        soja: { nome: 'Alergia a Soja', elemento: document.querySelector("#checkSoja") }
      };

      // Coleta as limitações selecionadas
      const limitacoesSelecionadas = [];
      const checks = {};

      Object.keys(mapeamentoLimitacoes).forEach(key => {
        const item = mapeamentoLimitacoes[key];
        checks[key] = item.elemento;
        if (item.elemento?.checked) {
          limitacoesSelecionadas.push(item.nome);
        }
      });

      // Salva as limitações no localStorage
      localStorage.setItem('limitacoesUsuario', JSON.stringify(limitacoesSelecionadas));

      // Aplica a lógica de mostrar/ocultar baseado nos checkboxes
      if (checks.celiaca?.checked) {
        document.querySelector("#semGlutem")?.classList.remove("hide");
        document.querySelector("#restCeliaca")?.classList.remove("hide");
      }
      if (checks.diabetes?.checked) {
        document.querySelector("#baixoAcucar")?.classList.remove("hide");
        document.querySelector("#baixoCarbo")?.classList.remove("hide");
        document.querySelector("#semAcucarRef")?.classList.remove("hide");
        document.querySelector("#restDiabetes")?.classList.remove("hide");
      }
      if (checks.lactose?.checked) {
        document.querySelector("#semLactose")?.classList.remove("hide");
        document.querySelector("#semLeite")?.classList.remove("hide");
        document.querySelector("#semQueijo")?.classList.remove("hide");
        document.querySelector("#semManteiga")?.classList.remove("hide");
        document.querySelector("#restLactose")?.classList.remove("hide");
      }
      if (checks.hipertensao?.checked) {
        document.querySelector("#baixoSodio")?.classList.remove("hide");
        document.querySelector("#dashDiet")?.classList.remove("hide");
        document.querySelector("#restHipertensao")?.classList.remove("hide");
      }
      if (checks.probRenal?.checked) {
        document.querySelector("#baixaProteina")?.classList.remove("hide");
        document.querySelector("#baixoPotassio")?.classList.remove("hide");
        document.querySelector("#baixoFosforo")?.classList.remove("hide");
        document.querySelector("#restProbRenal")?.classList.remove("hide");
      }
      if (checks.alergias?.checked) {
        document.querySelector("#alergGeral")?.classList.remove("hide");
        document.querySelector("#restAlergia")?.classList.remove("hide");
      }
      if (checks.nozes?.checked) {
        document.querySelector("#alergNozes")?.classList.remove("hide");
        document.querySelector("#restNozes")?.classList.remove("hide");
      }
      if (checks.peixes?.checked) {
        document.querySelector("#alergPeixes")?.classList.remove("hide");
        document.querySelector("#restPeixes")?.classList.remove("hide");
      }
      if (checks.carnes?.checked) {
        document.querySelector("#alergCarnes")?.classList.remove("hide");
        document.querySelector("#restCarnes")?.classList.remove("hide");
      }
      if (checks.ovos?.checked) {
        document.querySelector("#alergOvos")?.classList.remove("hide");
        document.querySelector("#restOvos")?.classList.remove("hide");
      }
      if (checks.soja?.checked) {
        document.querySelector("#alergSoja")?.classList.remove("hide");
        document.querySelector("#restSoja")?.classList.remove("hide");
      }

      // Fecha o painel de configurações
      configLimitacoes.style.display = "none";
      configureBox.style.display = "block";
      btnConfig.style.display = "block";
      
      // Atualiza a exibição das limitações
      exibirLimitacoes();
      
      // Mostra mensagem de sucesso
      alert('✅ Configurações salvas com sucesso!');
    });
  }

  // ==================== MODAL SEGURANÇA ====================
  const openModalButton = document.querySelector("#open-modal");
  const segurança = document.querySelector("#segurança");
  const fade = document.querySelector("#fadeModal");

  const toggleModal = () => {
    segurança.classList.toggle("hide");
    fade.classList.toggle("hide");
  };

  if (openModalButton && fade) {
    [openModalButton, fade].forEach((el) => {
      el.addEventListener("click", () => toggleModal());
    });
  }

  // ==================== SÍMBOLOS LUCIDE ====================
  if (typeof lucide !== 'undefined') {
    lucide.createIcons();
  }

  // ==================== BOTÕES VER RECEITA ====================
  const botoesVerReceita = document.querySelectorAll('.btnVerReceita');
  botoesVerReceita.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      // Encontra o título da receita no elemento pai
      const receitaContainer = btn.closest('.receitasSalvas');
      if (receitaContainer) {
        const tituloElement = receitaContainer.querySelector('.infoRS p b');
        if (tituloElement) {
          const tituloReceita = tituloElement.textContent.trim();
          // Redireciona para a página da receita
          const tituloEncoded = encodeURIComponent(tituloReceita);
          window.location.href = `/receita.html?titulo=${tituloEncoded}`;
        }
      }
    });
  });

  // ==================== LOGOUT ====================
  const btnSair = document.querySelector('.saida');
  if (btnSair) {
    btnSair.addEventListener('click', (e) => {
      e.preventDefault();
      localStorage.removeItem('usuarioLogado');
      window.location.href = '/index.html';
    });
  }
}

// Executa quando o DOM estiver pronto ou imediatamente se já estiver pronto
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', inicializarPerfil);
} else {
  // DOM já está pronto, executa imediatamente
  inicializarPerfil();
}