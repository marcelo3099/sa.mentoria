const API_URL = 'http://localhost:3000/api';
let currentUser = null;
let token = null;
let planoAtual = null;
let diagQuestoesAtual = [];

function showMessage(message, type = 'success') {
    const messageEl = document.getElementById('message');
    messageEl.textContent = message;
    messageEl.className = `message ${type}`;
    setTimeout(() => {
        messageEl.className = 'message';
    }, 3000);
}

function hideAllContainers() {
    document.getElementById('planosContainer').style.display = 'none';
    document.getElementById('novoPlanoForm').style.display = 'none';
    document.getElementById('planoDetalheContainer').style.display = 'none';
    document.getElementById('avaliacoesContainer').style.display = 'none';
    document.getElementById('novaAvaliacaoForm').style.display = 'none';
    document.getElementById('avaliacaoDetalheContainer').style.display = 'none';
    document.getElementById('trilhasContainer').style.display = 'none';
    document.getElementById('novaTrilhaForm').style.display = 'none';
    document.getElementById('trilhaDetalheContainer').style.display = 'none';
}

function switchSection(sectionId) {
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.getElementById(sectionId).classList.add('active');
}

async function login() {
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;

    if (!email || !password) {
        showMessage('Preencha todos os campos', 'error');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (response.ok) {
            token = data.token;
            currentUser = data.user;
            document.getElementById('userName').textContent = currentUser.name;
            switchSection('dashboardSection');
            loadPlanos();
            showMessage('Login realizado com sucesso!');
        } else {
            showMessage(data.erro || 'Erro no login', 'error');
        }
    } catch (error) {
        showMessage('Erro ao conectar com o servidor', 'error');
        console.error(error);
    }
}

async function register() {
    const name = document.getElementById('registerName').value;
    const email = document.getElementById('registerEmail').value;
    const password = document.getElementById('registerPassword').value;

    if (!name || !email || !password) {
        showMessage('Preencha todos os campos', 'error');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password })
        });

        const data = await response.json();

        if (response.ok) {
            showMessage('Conta criada! Faça login para continuar');
            switchSection('loginSection');
            document.getElementById('loginEmail').value = email;
        } else {
            showMessage(data.erro || 'Erro ao criar conta', 'error');
        }
    } catch (error) {
        showMessage('Erro ao conectar com o servidor', 'error');
    }
}

function logout() {
    token = null;
    currentUser = null;
    planoAtual = null;
    document.getElementById('loginEmail').value = '';
    document.getElementById('loginPassword').value = '';
    switchSection('loginSection');
    showMessage('Desconectado com sucesso!');
}

// ---------- LISTA DE PLANOS ----------

async function loadPlanos() {
    if (!token) return;

    hideAllContainers();
    document.getElementById('planosContainer').style.display = 'block';

    try {
        const response = await fetch(`${API_URL}/plans`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        const data = await response.json();

        const lista = document.getElementById('planosList');
        lista.innerHTML = '';

        if (response.ok && data.plans && data.plans.length > 0) {
            data.plans.forEach(p => {
                const card = document.createElement('div');
                card.className = 'question-card';

                const tituloDiv = document.createElement('div');
                tituloDiv.className = 'question-text';
                tituloDiv.textContent = p.titulo;

                const topicoP = document.createElement('p');
                topicoP.innerHTML = `<strong>Tópico:</strong> `;
                topicoP.appendChild(document.createTextNode(p.topico));

                const statusP = document.createElement('p');
                statusP.innerHTML = `<strong>Diagnóstico:</strong> `;
                statusP.appendChild(document.createTextNode(p.diagnosticoRespondido ? 'respondido' : 'pendente'));

                const btn = document.createElement('button');
                btn.textContent = 'Abrir Plano';
                btn.addEventListener('click', () => loadPlano(p.id));

                card.appendChild(tituloDiv);
                card.appendChild(topicoP);
                card.appendChild(statusP);
                card.appendChild(btn);
                lista.appendChild(card);
            });
        } else {
            lista.innerHTML = '<p style="text-align: center; color: #666;">Nenhum plano ainda. Crie o primeiro!</p>';
        }
    } catch (error) {
        showMessage('Erro ao carregar planos', 'error');
    }
}

function showNovoPlanoForm() {
    hideAllContainers();
    document.getElementById('novoPlanoForm').style.display = 'block';
    document.getElementById('planSubject').value = '';
    document.getElementById('planNotes').value = '';
}

function cancelNovoPlano() {
    loadPlanos();
}

async function gerarPlano() {
    const subject = document.getElementById('planSubject').value;
    const notes = document.getElementById('planNotes').value;

    if (!subject) {
        showMessage('Preencha o assunto', 'error');
        return;
    }

    const btn = document.getElementById('btnGerarPlano');
    btn.disabled = true;
    btn.textContent = 'Gerando com IA... aguarde';

    try {
        const response = await fetch(`${API_URL}/plans`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ subject, notes })
        });

        const data = await response.json();

        if (response.ok) {
            showMessage('Plano e diagnóstico gerados pela IA com sucesso!');
            loadPlano(data.plan.id);
        } else {
            showMessage(data.erro || 'Erro ao gerar plano', 'error');
        }
    } catch (error) {
        showMessage('Erro ao conectar com o servidor', 'error');
    } finally {
        btn.disabled = false;
        btn.textContent = 'Gerar com IA';
    }
}

// ---------- DETALHE DO PLANO ----------

async function loadPlano(id) {
    hideAllContainers();
    document.getElementById('planoDetalheContainer').style.display = 'block';

    try {
        const response = await fetch(`${API_URL}/plans/${id}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        const data = await response.json();

        if (!response.ok) {
            showMessage(data.erro || 'Erro ao carregar plano', 'error');
            return;
        }

        planoAtual = data.plan;
        renderPlanoInfo(data.plan);

        if (!data.plan.diagnosticoRespondido) {
            diagQuestoesAtual = data.diagnostico;
            renderPlanoDiagnostico(data.diagnostico);
            document.getElementById('planoDiagnosticoStep').style.display = 'block';
            document.getElementById('planoResultadoStep').style.display = 'none';
            document.getElementById('planoEtapasStep').style.display = 'none';
        } else {
            document.getElementById('planoDiagnosticoStep').style.display = 'none';
            renderPlanoResultado(data.plan.diagnosticoResultado);
            document.getElementById('planoResultadoStep').style.display = 'block';
            renderPlanoEvolucao(data.evolucao);
            renderPlanoEtapas(data.plan, data.historicoProgresso);
            document.getElementById('planoEtapasStep').style.display = 'block';
        }
    } catch (error) {
        showMessage('Erro ao conectar com o servidor', 'error');
    }
}

function renderPlanoInfo(plan) {
    const info = document.getElementById('planoInfo');
    info.innerHTML = '';

    const tituloH = document.createElement('h2');
    tituloH.textContent = plan.titulo;

    const descP = document.createElement('p');
    descP.textContent = plan.descricao;
    descP.style.marginBottom = '20px';

    info.appendChild(tituloH);
    info.appendChild(descP);
}

function renderPlanoDiagnostico(questoes) {
    const letras = ['a', 'b', 'c', 'd'];
    const lista = document.getElementById('planoDiagQuestoesList');
    lista.innerHTML = '';

    questoes.forEach((q, index) => {
        const card = document.createElement('div');
        card.className = 'question-card';

        const questionText = document.createElement('div');
        questionText.className = 'question-text';
        questionText.textContent = `${index + 1}. ${q.enunciado}`;
        card.appendChild(questionText);

        q.opcoes.forEach((opcao, i) => {
            const optionDiv = document.createElement('div');
            optionDiv.className = 'option';

            const radio = document.createElement('input');
            radio.type = 'radio';
            radio.name = `questao-${q.id}`;
            radio.value = letras[i];
            radio.id = `questao-${q.id}-${letras[i]}`;

            const label = document.createElement('label');
            label.setAttribute('for', radio.id);
            label.textContent = `${letras[i].toUpperCase()}) ${opcao}`;

            optionDiv.appendChild(radio);
            optionDiv.appendChild(label);
            card.appendChild(optionDiv);
        });

        lista.appendChild(card);
    });
}

async function enviarDiagnosticoPlano() {
    const respostas = diagQuestoesAtual.map(q => {
        const selecionado = document.querySelector(`input[name="questao-${q.id}"]:checked`);
        return { avaliacaoId: q.id, resposta: selecionado ? selecionado.value : null };
    });

    if (respostas.some(r => !r.resposta)) {
        showMessage('Responda todas as questões', 'error');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/plans/${planoAtual.id}/diagnostic/submit`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ respostas })
        });

        const data = await response.json();

        if (response.ok) {
            showMessage('Diagnóstico avaliado com sucesso!');
            loadPlano(planoAtual.id);
        } else {
            showMessage(data.erro || 'Erro ao enviar respostas', 'error');
        }
    } catch (error) {
        showMessage('Erro ao conectar com o servidor', 'error');
    }
}

const CORES_NIVEL = {
    iniciante: '#f59e0b',
    intermediario: '#6366f1',
    avancado: '#10b981'
};

function renderPlanoResultado(resultado) {
    const resumo = document.getElementById('planoResultadoResumo');
    resumo.innerHTML = '';

    const statAcertos = document.createElement('div');
    statAcertos.className = 'stat';
    statAcertos.innerHTML = `<div class="stat-value">${resultado.acertos}/${resultado.total}</div><div class="stat-label">Acertos</div>`;

    const statNivel = document.createElement('div');
    statNivel.className = 'stat';
    statNivel.innerHTML = `<div class="stat-value">${resultado.percentual}%</div><div class="stat-label">Nível: ${resultado.nivel}</div>`;

    resumo.appendChild(statAcertos);
    resumo.appendChild(statNivel);

    const cor = CORES_NIVEL[resultado.nivel] || '#6366f1';
    const trackExistente = document.getElementById('planoProgressBarTrack');
    if (trackExistente) trackExistente.remove();

    const track = document.createElement('div');
    track.id = 'planoProgressBarTrack';
    track.className = 'progress-bar-track';

    const fill = document.createElement('div');
    fill.className = 'progress-bar-fill';
    fill.style.width = `${resultado.percentual}%`;
    fill.style.background = cor;

    track.appendChild(fill);
    resumo.insertAdjacentElement('afterend', track);

    document.getElementById('planoRecomendacao').textContent = resultado.recomendacao;
}

function renderPlanoEvolucao(evolucao) {
    const resumo = document.getElementById('planoEvolucaoResumo');
    resumo.innerHTML = '';

    const statEtapas = document.createElement('div');
    statEtapas.className = 'stat';
    statEtapas.innerHTML = `<div class="stat-value">${evolucao.etapasComProgresso}/${evolucao.totalEtapas}</div><div class="stat-label">Etapas com avaliação de progresso</div>`;

    const statNivel = document.createElement('div');
    statNivel.className = 'stat';
    statNivel.innerHTML = `<div class="stat-value">${evolucao.percentualConcluido}%</div><div class="stat-label">Concluído (nível diagnóstico: ${evolucao.nivelDiagnostico || '-'})</div>`;

    resumo.appendChild(statEtapas);
    resumo.appendChild(statNivel);

    const fill = document.getElementById('planoEvolucaoBarraFill');
    fill.style.width = `${evolucao.percentualConcluido}%`;
    fill.style.background = '#10b981';
}

function renderPlanoEtapas(plan, historicoProgresso) {
    const lista = document.getElementById('planoEtapasList');
    lista.innerHTML = '';

    plan.etapas.forEach(etapa => {
        const card = document.createElement('div');
        card.className = 'question-card';

        const tituloDiv = document.createElement('div');
        tituloDiv.className = 'question-text';
        tituloDiv.textContent = `Etapa ${etapa.ordem}: ${etapa.titulo}`;

        const descP = document.createElement('p');
        descP.textContent = etapa.descricao;
        descP.style.marginBottom = '10px';

        const btn = document.createElement('button');
        btn.textContent = 'Gerar avaliação de progresso desta etapa';
        btn.addEventListener('click', () => gerarProgresso(etapa.ordem));

        card.appendChild(tituloDiv);
        card.appendChild(descP);
        card.appendChild(btn);
        lista.appendChild(card);
    });

    renderHistoricoProgresso(historicoProgresso);
}

function renderHistoricoProgresso(historico) {
    const lista = document.getElementById('planoHistoricoProgresso');
    lista.innerHTML = '';

    if (!historico || historico.length === 0) {
        lista.innerHTML = '<p style="text-align: center; color: #666;">Nenhuma avaliação de progresso gerada ainda.</p>';
        return;
    }

    historico.forEach(a => {
        const card = document.createElement('div');
        card.className = 'question-card';

        const tituloDiv = document.createElement('div');
        tituloDiv.className = 'question-text';
        tituloDiv.textContent = `Etapa ${a.etapaOrdem}: ${a.enunciado}`;

        const opcaoCorretaP = document.createElement('p');
        opcaoCorretaP.innerHTML = `<strong>Resposta correta:</strong> `;
        opcaoCorretaP.appendChild(document.createTextNode(a.opcoes[a.correta]));

        const explicacaoP = document.createElement('p');
        explicacaoP.textContent = a.explicacao || '';

        card.appendChild(tituloDiv);
        card.appendChild(opcaoCorretaP);
        card.appendChild(explicacaoP);
        lista.appendChild(card);
    });
}

async function gerarProgresso(etapaOrdem) {
    try {
        const response = await fetch(`${API_URL}/plans/${planoAtual.id}/progresso`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ etapaOrdem })
        });

        const data = await response.json();

        if (response.ok) {
            showMessage('Avaliação de progresso gerada pela IA!');
            loadPlano(planoAtual.id);
        } else {
            showMessage(data.erro || 'Erro ao gerar avaliação de progresso', 'error');
        }
    } catch (error) {
        showMessage('Erro ao conectar com o servidor', 'error');
    }
}

// ---------- AVALIAÇÕES SOLTAS ----------

let avaliacaoAtual = null;

async function loadAvaliacoes() {
    if (!token) return;

    hideAllContainers();
    document.getElementById('avaliacoesContainer').style.display = 'block';

    try {
        const response = await fetch(`${API_URL}/avaliacoes`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        const data = await response.json();

        const lista = document.getElementById('avaliacoesList');
        lista.innerHTML = '';

        if (response.ok && data.avaliacoes && data.avaliacoes.length > 0) {
            data.avaliacoes.forEach(a => {
                const card = document.createElement('div');
                card.className = 'question-card';

                const enunciadoDiv = document.createElement('div');
                enunciadoDiv.className = 'question-text';
                enunciadoDiv.textContent = a.enunciado;

                const topicoP = document.createElement('p');
                topicoP.innerHTML = `<strong>Tópico:</strong> `;
                topicoP.appendChild(document.createTextNode(`${a.topico} (${a.dificuldade})`));

                const btn = document.createElement('button');
                btn.textContent = 'Responder';
                btn.addEventListener('click', () => loadAvaliacao(a.id));

                card.appendChild(enunciadoDiv);
                card.appendChild(topicoP);
                card.appendChild(btn);
                lista.appendChild(card);
            });
        } else {
            lista.innerHTML = '<p style="text-align: center; color: #666;">Nenhuma avaliação ainda. Crie a primeira!</p>';
        }
    } catch (error) {
        showMessage('Erro ao carregar avaliações', 'error');
    }
}

function showNovaAvaliacaoForm() {
    hideAllContainers();
    document.getElementById('novaAvaliacaoForm').style.display = 'block';
    document.getElementById('avaliacaoContent').value = '';
}

function cancelNovaAvaliacao() {
    loadAvaliacoes();
}

async function gerarAvaliacao() {
    const content = document.getElementById('avaliacaoContent').value;

    if (!content || content.length < 50) {
        showMessage('O conteúdo deve ter pelo menos 50 caracteres', 'error');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/avaliacoes/gerar`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ content })
        });

        const data = await response.json();

        if (response.ok) {
            showMessage('Avaliação gerada pela IA com sucesso!');
            loadAvaliacao(data.avaliacao.id);
        } else {
            showMessage(data.erro || 'Erro ao gerar avaliação', 'error');
        }
    } catch (error) {
        showMessage('Erro ao conectar com o servidor', 'error');
    }
}

async function loadAvaliacao(id) {
    hideAllContainers();
    document.getElementById('avaliacaoDetalheContainer').style.display = 'block';
    document.getElementById('avaliacaoResultado').style.display = 'none';

    try {
        const response = await fetch(`${API_URL}/avaliacoes/${id}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        const data = await response.json();

        if (!response.ok) {
            showMessage(data.erro || 'Erro ao carregar avaliação', 'error');
            return;
        }

        avaliacaoAtual = data.avaliacao;
        renderAvaliacaoDetalhe(data.avaliacao);
    } catch (error) {
        showMessage('Erro ao conectar com o servidor', 'error');
    }
}

function renderAvaliacaoDetalhe(avaliacao) {
    const card = document.getElementById('avaliacaoDetalheCard');
    card.innerHTML = '';

    const cardDiv = document.createElement('div');
    cardDiv.className = 'question-card';

    const enunciadoDiv = document.createElement('div');
    enunciadoDiv.className = 'question-text';
    enunciadoDiv.textContent = avaliacao.enunciado;
    cardDiv.appendChild(enunciadoDiv);

    avaliacao.opcoes.forEach((opcao, i) => {
        const optionDiv = document.createElement('div');
        optionDiv.className = 'option';

        const radio = document.createElement('input');
        radio.type = 'radio';
        radio.name = 'avaliacaoResposta';
        radio.value = i;
        radio.id = `avaliacaoResposta-${i}`;

        const label = document.createElement('label');
        label.setAttribute('for', radio.id);
        label.textContent = opcao;

        optionDiv.appendChild(radio);
        optionDiv.appendChild(label);
        cardDiv.appendChild(optionDiv);
    });

    card.appendChild(cardDiv);
}

async function verificarRespostaAvaliacao() {
    const selecionado = document.querySelector('input[name="avaliacaoResposta"]:checked');

    if (!selecionado) {
        showMessage('Escolha uma alternativa', 'error');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/avaliacoes/verificar-resposta`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                id: avaliacaoAtual.id,
                respostaSelecionada: parseInt(selecionado.value, 10)
            })
        });

        const data = await response.json();

        if (response.ok) {
            const resultadoDiv = document.getElementById('avaliacaoResultado');
            resultadoDiv.innerHTML = '';
            resultadoDiv.style.display = 'block';

            const mensagemP = document.createElement('p');
            mensagemP.textContent = data.mensagem;
            mensagemP.style.fontWeight = '600';
            mensagemP.style.marginBottom = '8px';

            const explicacaoP = document.createElement('p');
            explicacaoP.textContent = data.explicacao || '';

            resultadoDiv.appendChild(mensagemP);
            resultadoDiv.appendChild(explicacaoP);
        } else {
            showMessage(data.erro || 'Erro ao verificar resposta', 'error');
        }
    } catch (error) {
        showMessage('Erro ao conectar com o servidor', 'error');
    }
}

// ---------- TRILHAS ----------

let trilhaAtual = null;

async function loadTrilhas() {
    if (!token) return;

    hideAllContainers();
    document.getElementById('trilhasContainer').style.display = 'block';

    try {
        const response = await fetch(`${API_URL}/trilhas`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        const data = await response.json();

        const lista = document.getElementById('trilhasList');
        lista.innerHTML = '';

        if (response.ok && data.trilhas && data.trilhas.length > 0) {
            data.trilhas.forEach(t => {
                const card = document.createElement('div');
                card.className = 'question-card';

                const tituloDiv = document.createElement('div');
                tituloDiv.className = 'question-text';
                tituloDiv.textContent = t.titulo;

                const topicoP = document.createElement('p');
                topicoP.innerHTML = `<strong>Tópico:</strong> `;
                topicoP.appendChild(document.createTextNode(t.topico));

                const btn = document.createElement('button');
                btn.textContent = 'Ver Trilha';
                btn.addEventListener('click', () => loadTrilha(t.id));

                card.appendChild(tituloDiv);
                card.appendChild(topicoP);
                card.appendChild(btn);
                lista.appendChild(card);
            });
        } else {
            lista.innerHTML = '<p style="text-align: center; color: #666;">Nenhuma trilha ainda. Crie a primeira!</p>';
        }
    } catch (error) {
        showMessage('Erro ao carregar trilhas', 'error');
    }
}

function showNovaTrilhaForm() {
    hideAllContainers();
    document.getElementById('novaTrilhaForm').style.display = 'block';
    document.getElementById('trilhaContent').value = '';
}

function cancelNovaTrilha() {
    loadTrilhas();
}

async function gerarTrilha() {
    const content = document.getElementById('trilhaContent').value;

    if (!content || content.length < 50) {
        showMessage('O conteúdo deve ter pelo menos 50 caracteres', 'error');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/trilhas/gerar`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ content })
        });

        const data = await response.json();

        if (response.ok) {
            showMessage('Trilha gerada pela IA com sucesso!');
            loadTrilha(data.trilha.id);
        } else {
            showMessage(data.erro || 'Erro ao gerar trilha', 'error');
        }
    } catch (error) {
        showMessage('Erro ao conectar com o servidor', 'error');
    }
}

async function loadTrilha(id) {
    hideAllContainers();
    document.getElementById('trilhaDetalheContainer').style.display = 'block';

    try {
        const response = await fetch(`${API_URL}/trilhas/${id}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        const data = await response.json();

        if (!response.ok) {
            showMessage(data.erro || 'Erro ao carregar trilha', 'error');
            return;
        }

        trilhaAtual = data.trilha;
        renderTrilhaDetalhe(data.trilha);
    } catch (error) {
        showMessage('Erro ao conectar com o servidor', 'error');
    }
}

function renderTrilhaDetalhe(trilha) {
    const info = document.getElementById('trilhaDetalheInfo');
    info.innerHTML = '';

    const tituloH = document.createElement('h2');
    tituloH.textContent = trilha.titulo;

    const descP = document.createElement('p');
    descP.textContent = trilha.descricao;
    descP.style.marginBottom = '20px';

    info.appendChild(tituloH);
    info.appendChild(descP);

    const lista = document.getElementById('trilhaDetalheEtapas');
    lista.innerHTML = '';

    trilha.etapas.forEach(etapa => {
        const card = document.createElement('div');
        card.className = 'question-card';

        const tituloDiv = document.createElement('div');
        tituloDiv.className = 'question-text';
        tituloDiv.textContent = `Etapa ${etapa.ordem}: ${etapa.titulo}`;

        const descEtapaP = document.createElement('p');
        descEtapaP.textContent = etapa.descricao;

        card.appendChild(tituloDiv);
        card.appendChild(descEtapaP);
        lista.appendChild(card);
    });
}

async function deletarTrilhaAtual() {
    try {
        const response = await fetch(`${API_URL}/trilhas/${trilhaAtual.id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });

        const data = await response.json();

        if (response.ok) {
            showMessage('Trilha excluída com sucesso!');
            loadTrilhas();
        } else {
            showMessage(data.erro || 'Erro ao excluir trilha', 'error');
        }
    } catch (error) {
        showMessage('Erro ao conectar com o servidor', 'error');
    }
}

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('btnLogin').addEventListener('click', login);
    document.getElementById('btnGoToRegister').addEventListener('click', () => switchSection('registerSection'));
    document.getElementById('btnRegister').addEventListener('click', register);
    document.getElementById('btnGoToLogin').addEventListener('click', () => switchSection('loginSection'));

    document.getElementById('btnNavPlanos').addEventListener('click', loadPlanos);
    document.getElementById('btnLogout').addEventListener('click', logout);

    document.getElementById('btnNovoPlano').addEventListener('click', showNovoPlanoForm);
    document.getElementById('btnGerarPlano').addEventListener('click', gerarPlano);
    document.getElementById('btnCancelNovoPlano').addEventListener('click', cancelNovoPlano);

    document.getElementById('btnEnviarDiagnosticoPlano').addEventListener('click', enviarDiagnosticoPlano);
    document.getElementById('btnVoltarPlanos').addEventListener('click', loadPlanos);

    document.getElementById('btnNavAvaliacoes').addEventListener('click', loadAvaliacoes);
    document.getElementById('btnNovaAvaliacao').addEventListener('click', showNovaAvaliacaoForm);
    document.getElementById('btnGerarAvaliacao').addEventListener('click', gerarAvaliacao);
    document.getElementById('btnCancelNovaAvaliacao').addEventListener('click', cancelNovaAvaliacao);
    document.getElementById('btnVerificarResposta').addEventListener('click', verificarRespostaAvaliacao);
    document.getElementById('btnVoltarAvaliacoes').addEventListener('click', loadAvaliacoes);

    document.getElementById('btnNavTrilhas').addEventListener('click', loadTrilhas);
    document.getElementById('btnNovaTrilha').addEventListener('click', showNovaTrilhaForm);
    document.getElementById('btnGerarTrilha').addEventListener('click', gerarTrilha);
    document.getElementById('btnCancelNovaTrilha').addEventListener('click', cancelNovaTrilha);
    document.getElementById('btnDeletarTrilha').addEventListener('click', deletarTrilhaAtual);
    document.getElementById('btnVoltarTrilhas').addEventListener('click', loadTrilhas);
});
