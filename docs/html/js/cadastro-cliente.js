/**
 * MIX-PROMOÇÃO - CADASTRO DE CLIENTE
 * Gerencia validação de senhas, força da senha, máscaras, busca de CEP via ViaCEP e envio AJAX.
 */
document.addEventListener("DOMContentLoaded", () => {
  // 1. Se houver token/clienteId, buscar dados do cliente e preencher o formulário (modo edição de perfil)
  (async function prefillIfLogged() {
    try {
      const token = localStorage.getItem('token');
      const clienteId = localStorage.getItem('clienteId') || localStorage.getItem('id');
      if (!token || !clienteId) return;

      const apiBase = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
        ? `${window.location.protocol}//${window.location.hostname}:3000`
        : window.location.origin;

      let res;
      try {
        res = await fetch(`${apiBase}/api/cliente/me`, { headers: { 'Authorization': 'Bearer ' + token } });
      } catch (e) {
        res = await fetch(`${apiBase}/api/cliente/${clienteId}`, { headers: { 'Authorization': 'Bearer ' + token } });
      }
      if (!res || !res.ok) return;

      const json = await res.json();
      if (!json.sucesso) return;
      const data = json;

      // Preencher campos
      const map = {
        nome: 'nome',
        cpf: 'cpf',
        data_nascimento: 'dataNascimento',
        email: 'email',
        telefone: 'telefone',
        cep: 'cep',
        rua: 'rua',
        numero: 'numero',
        complemento: 'complemento',
        bairro: 'bairro',
        cidade: 'cidade',
        estado: 'estado'
      };

      Object.keys(map).forEach(k => {
        if (data[k] !== undefined && document.getElementById(map[k])) {
          if (k === 'data_nascimento') {
            document.getElementById(map[k]).value = data[k] ? new Date(data[k]).toISOString().split('T')[0] : '';
          } else {
            document.getElementById(map[k]).value = data[k] || '';
          }
        }
      });

      // Foto: usar fotoBase64 se disponível, senão tentar buscar /foto
      const previewImg = document.getElementById('fotoCirculoPreview');
      const icone = document.getElementById('iconeFotoCirculo');
      if (data.fotoBase64) {
        if (previewImg) {
          previewImg.src = `data:${data.fotoMime || 'image/jpeg'};base64,${data.fotoBase64}`;
          previewImg.style.display = 'block';
        }
        if (icone) icone.style.display = 'none';
      } else {
        try {
          const fotoRes = await fetch(`${apiBase}/api/cliente/${clienteId}/foto`, { headers: { 'Authorization': 'Bearer ' + token } });
          if (fotoRes.ok) {
            const blob = await fotoRes.blob();
            const url = URL.createObjectURL(blob);
            if (previewImg) {
              previewImg.src = url;
              previewImg.style.display = 'block';
            }
            if (icone) icone.style.display = 'none';
          }
        } catch (e) {
          /* ignorar */
        }
      }
    } catch (e) {
      console.warn('Não foi possível preencher dados do cliente', e);
    }
  })();

  // 2. Elementos de senha e visibilidade
  const senhaInput = document.getElementById("senha");
  const confirmarSenhaInput = document.getElementById("confirmaSenha");
  const toggleSenha = document.getElementById("toggleSenha");
  const toggleConfirmarSenha = document.getElementById("toggleConfirmarSenha");
  const msgSenha = document.getElementById("mensagemSenha");

  // Mostrar/ocultar senha principal
  if (toggleSenha && senhaInput) {
    toggleSenha.addEventListener("click", () => {
      const isPassword = senhaInput.type === "password";
      senhaInput.type = isPassword ? "text" : "password";
      const icon = toggleSenha.querySelector("i") || toggleSenha;
      icon.classList.toggle('fa-eye', !isPassword);
      icon.classList.toggle('fa-eye-slash', isPassword);
    });
  }

  // Mostrar/ocultar confirmação de senha
  if (toggleConfirmarSenha && confirmarSenhaInput) {
    toggleConfirmarSenha.addEventListener("click", () => {
      const isPassword = confirmarSenhaInput.type === "password";
      confirmarSenhaInput.type = isPassword ? "text" : "password";
      const icon = toggleConfirmarSenha.querySelector("i") || toggleConfirmarSenha;
      icon.classList.toggle('fa-eye', !isPassword);
      icon.classList.toggle('fa-eye-slash', isPassword);
    });
  }

  // Medidor de força de senha
  function medirForcaSenha(senha) {
    if (!senha) return 0;
    let forca = 0;
    if (senha.length >= 6) forca++;
    if (senha.length >= 9) forca++;
    if (/[A-Z]/.test(senha) && /[a-z]/.test(senha)) forca++;
    if (/[0-9]/.test(senha)) forca++;
    if (/[^A-Za-z0-9]/.test(senha)) forca++;
    return forca;
  }

  function atualizarMedidorSenha() {
    const senha = senhaInput ? senhaInput.value : '';
    const barra = document.getElementById('medidorSenhaBarra');
    const texto = document.getElementById('medidorSenhaTexto');
    if (!barra || !texto) return;

    if (!senha) {
      barra.style.width = '0%';
      barra.style.background = '#ef4444';
      texto.textContent = 'Nenhuma';
      texto.style.color = '#94a3b8';
      return;
    }

    const forca = medirForcaSenha(senha);
    let cor = '#ef4444', label = 'Muito Fraca', perc = 20;
    if (forca === 2) { cor = '#f97316'; label = 'Fraca'; perc = 40; }
    else if (forca === 3) { cor = '#f59e0b'; label = 'Razoável'; perc = 60; }
    else if (forca === 4) { cor = '#10b981'; label = 'Forte'; perc = 80; }
    else if (forca >= 5) { cor = '#059669'; label = 'Excelente'; perc = 100; }

    barra.style.width = perc + '%';
    barra.style.background = cor;
    texto.textContent = label;
    texto.style.color = cor;
  }

  // Validação em tempo real das senhas
  function validarSenhas() {
    if (!senhaInput || !confirmarSenhaInput) return true;
    const s1 = senhaInput.value;
    const s2 = confirmarSenhaInput.value;

    if (!msgSenha) return true;

    if (s1.length > 0 && s1.length < 6) {
      msgSenha.textContent = "A senha deve ter no mínimo 6 caracteres.";
      msgSenha.style.color = "#ef4444";
      return false;
    }

    if (s2.length > 0) {
      if (s1 !== s2) {
        msgSenha.textContent = "As senhas não coincidem.";
        msgSenha.style.color = "#ef4444";
        return false;
      } else {
        msgSenha.textContent = "Senhas coincidem perfeitamente!";
        msgSenha.style.color = "#10b981";
        return true;
      }
    } else {
      msgSenha.textContent = "";
      return s1.length >= 6;
    }
  }

  if (senhaInput) {
    senhaInput.addEventListener("input", () => {
      atualizarMedidorSenha();
      validarSenhas();
    });
  }
  if (confirmarSenhaInput) {
    confirmarSenhaInput.addEventListener("input", validarSenhas);
  }

  // 3. Máscara de CPF
  const cpfInput = document.getElementById("cpf");
  if (cpfInput) {
    cpfInput.addEventListener("input", () => {
      let v = cpfInput.value.replace(/\D/g, "");
      if (v.length > 11) v = v.substring(0, 11);
      v = v.replace(/(\d{3})(\d)/, "$1.$2");
      v = v.replace(/(\d{3})(\d)/, "$1.$2");
      v = v.replace(/(\d{3})(\d{1,2})$/, "$1-$2");
      cpfInput.value = v;
    });
  }

  // 4. Máscara de Telefone / Celular
  const telInput = document.getElementById("telefone");
  if (telInput) {
    telInput.addEventListener("input", () => {
      let v = telInput.value.replace(/\D/g, "");
      if (v.length > 11) v = v.substring(0, 11);
      if (v.length > 10) {
        v = v.replace(/^(\d{2})(\d{5})(\d{4})$/, "($1) $2-$3");
      } else if (v.length > 5) {
        v = v.replace(/^(\d{2})(\d{4})(\d{0,4})$/, "($1) $2-$3");
      } else if (v.length > 2) {
        v = v.replace(/^(\d{2})(\d{0,5})$/, "($1) $2");
      } else if (v.length > 0) {
        v = v.replace(/^(\d*)$/, "($1");
      }
      telInput.value = v;
    });
  }

  // 5. Máscara e Busca Automática de CEP (ViaCEP)
  const cepInput = document.getElementById("cep");
  const cepLoading = document.getElementById("cepLoading");
  const cepHint = document.getElementById("cepHint");

  async function consultarCep(cepLimpo) {
    if (cepLimpo.length !== 8) return;
    try {
      if (cepLoading) cepLoading.style.display = "inline-block";
      if (cepHint) {
        cepHint.textContent = "Buscando endereço automaticamente...";
        cepHint.style.color = "#38bdf8";
      }

      const response = await fetch(`https://viacep.com.br/ws/${cepLimpo}/json/`);
      if (!response.ok) throw new Error("Erro na requisição do CEP");

      const data = await response.json();
      if (data.erro) {
        if (cepHint) {
          cepHint.textContent = "CEP não encontrado. Preencha os campos manualmente.";
          cepHint.style.color = "#f59e0b";
        }
        return;
      }

      // Preenchimento dos campos retornados
      if (document.getElementById("rua") && data.logradouro) {
        document.getElementById("rua").value = data.logradouro;
      }
      if (document.getElementById("bairro") && data.bairro) {
        document.getElementById("bairro").value = data.bairro;
      }
      if (document.getElementById("cidade") && data.localidade) {
        document.getElementById("cidade").value = data.localidade;
      }
      if (document.getElementById("estado") && data.uf) {
        document.getElementById("estado").value = data.uf.toUpperCase();
      }

      if (cepHint) {
        cepHint.textContent = "Endereço localizado com sucesso!";
        cepHint.style.color = "#10b981";
      }

      // Foca automaticamente no campo de número
      const numeroInput = document.getElementById("numero");
      if (numeroInput) numeroInput.focus();

    } catch (err) {
      console.warn("Erro ao buscar ViaCEP:", err);
      if (cepHint) {
        cepHint.textContent = "Não foi possível carregar o CEP. Preencha manualmente.";
        cepHint.style.color = "#94a3b8";
      }
    } finally {
      if (cepLoading) cepLoading.style.display = "none";
    }
  }

  if (cepInput) {
    cepInput.addEventListener("input", () => {
      let v = cepInput.value.replace(/\D/g, "");
      if (v.length > 8) v = v.substring(0, 8);
      const cepLimpo = v;
      if (v.length > 5) {
        v = v.replace(/^(\d{5})(\d)/, "$1-$2");
      }
      cepInput.value = v;

      if (cepLimpo.length === 8) {
        consultarCep(cepLimpo);
      }
    });

    cepInput.addEventListener("blur", () => {
      const cepLimpo = cepInput.value.replace(/\D/g, "");
      if (cepLimpo.length === 8) {
        consultarCep(cepLimpo);
      }
    });
  }

  // 6. Mensagens de Notificação Toast
  function mostrarMensagemSucesso(msg) {
    let div = document.getElementById('mensagemCadastroSucesso');
    if (!div) {
      div = document.createElement('div');
      div.id = 'mensagemCadastroSucesso';
      div.className = 'mensagem-cadastro-sucesso';
      document.body.appendChild(div);
    }
    div.innerHTML = `<i class="fa-solid fa-circle-check" style="margin-right:8px;"></i> ${msg}`;
    div.style.display = 'block';
    setTimeout(() => { div.style.display = 'none'; }, 4000);
  }

  function mostrarMensagemErro(msg) {
    let div = document.getElementById('mensagemCadastroErro');
    if (!div) {
      div = document.createElement('div');
      div.id = 'mensagemCadastroErro';
      div.className = 'mensagem-cadastro-erro';
      document.body.appendChild(div);
    }
    div.innerHTML = `<i class="fa-solid fa-triangle-exclamation" style="margin-right:8px;"></i> ${msg}`;
    div.style.display = 'block';
    setTimeout(() => { div.style.display = 'none'; }, 4000);
  }

  // 7. Envio AJAX do formulário de cadastro
  const form = document.querySelector('.cadastro-form-novo') || document.getElementById('cadastroClienteForm');
  const btnSubmit = document.getElementById('btnSubmitCadastro') || (form ? form.querySelector('button[type="submit"]') : null);

  if (form) {
    form.addEventListener('submit', async function(e) {
      e.preventDefault();

      // Validação de senhas
      if (senhaInput && confirmarSenhaInput) {
        if (senhaInput.value.length < 6) {
          mostrarMensagemErro('A senha deve ter pelo menos 6 caracteres.');
          senhaInput.focus();
          return;
        }
        if (senhaInput.value !== confirmarSenhaInput.value) {
          mostrarMensagemErro('As senhas digitadas não coincidem.');
          confirmarSenhaInput.focus();
          return;
        }
      }

      // Validação dos termos se existir
      const termos = document.getElementById('aceitoTermos');
      if (termos && !termos.checked) {
        mostrarMensagemErro('Você precisa aceitar os termos para continuar.');
        termos.focus();
        return;
      }

      // Estado de carregamento do botão
      let originalBtnHtml = '';
      if (btnSubmit) {
        originalBtnHtml = btnSubmit.innerHTML;
        btnSubmit.disabled = true;
        btnSubmit.innerHTML = `<span class="btn-content"><i class="fa-solid fa-spinner fa-spin"></i><span>Criando sua conta...</span></span>`;
      }

      const formData = new FormData(form);

      // Ajuste: backend espera o campo 'foto', não 'fotoCliente'
      const fotoInput = document.getElementById('fotoCliente');
      if (fotoInput && fotoInput.files && fotoInput.files[0]) {
        formData.set('foto', fotoInput.files[0]);
        formData.delete('fotoCliente');
      }

      try {
        const backendUrl = (window.location.port === '5500' || window.location.port === '5501')
          ? 'http://localhost:3000/cliente/cadastro'
          : '/cliente/cadastro';

        const response = await fetch(backendUrl, {
          method: 'POST',
          body: formData
        });

        const result = await response.json();

        if (result.sucesso) {
          mostrarMensagemSucesso('Cadastro realizado com sucesso! Redirecionando...');
          form.reset();

          // Limpar preview da foto
          const previewImg = document.getElementById('fotoCirculoPreview');
          const icone = document.getElementById('iconeFotoCirculo');
          if (previewImg && icone) {
            previewImg.style.display = 'none';
            icone.style.display = 'block';
          }

          // Redireciona para o login do cliente
          setTimeout(() => {
            window.location.href = 'login-cliente.html';
          }, 2000);

        } else {
          mostrarMensagemErro('Erro ao cadastrar: ' + (result.mensagem || 'Verifique seus dados e tente novamente.'));
          if (btnSubmit) {
            btnSubmit.disabled = false;
            btnSubmit.innerHTML = originalBtnHtml;
          }
        }
      } catch (err) {
        console.error('Erro na requisição:', err);
        mostrarMensagemErro('Não foi possível conectar ao servidor. Tente novamente mais tarde.');
        if (btnSubmit) {
          btnSubmit.disabled = false;
          btnSubmit.innerHTML = originalBtnHtml;
        }
      }
    });
  }
});