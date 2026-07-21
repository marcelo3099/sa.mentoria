import { GoogleGenAI } from '@google/genai';
import TrilhaAprendizagem from '../models/TrilhaAprendizagem.js';
import AvaliacaoDiagnostica from '../models/AvaliacaoDiagnostica.js';
import { getMockData, mapMockCronograma, mapMockQuestoes } from '../services/mockFallback.js';

const LETRA_PARA_INDICE = { a: 0, b: 1, c: 2, d: 3 };

const PROMPT_PLANO_E_DIAGNOSTICO = `Você é um especialista em educação e design instrucional.

Com base no assunto e nas anotações do aluno abaixo, gere um plano de estudos progressivo E uma avaliação diagnóstica com exatamente 5 questões de múltipla escolha, no formato JSON:

ASSUNTO:
{subject}

ANOTAÇÕES DO ALUNO:
{notes}

Retorne EXATAMENTE este JSON (sem explicações adicionais):
{
  "titulo": "Título objetivo do plano de estudos",
  "descricao": "Descrição geral do que o aluno vai aprender",
  "topico": "Nome do tópico principal",
  "etapas": [
    {
      "ordem": 1,
      "titulo": "Título da etapa",
      "descricao": "O que será estudado nessa etapa e por quê",
      "habilidade": "Habilidade desenvolvida (ex: compreensão, análise, síntese)"
    }
  ],
  "diagnostico": [
    {
      "enunciado": "Pergunta clara e objetiva sobre o assunto",
      "opcoes": ["Alternativa A", "Alternativa B", "Alternativa C", "Alternativa D"],
      "correta": 2,
      "topico": "Nome do tópico avaliado",
      "habilidade": "Habilidade avaliada",
      "dificuldade": "iniciante|intermediario|avancado",
      "explicacao": "Explicação breve da resposta correta"
    }
  ]
}

IMPORTANTE:
- Gere entre 3 e 6 etapas, progredindo do nível iniciante ao avançado
- Gere EXATAMENTE 5 questões no diagnostico
- A posição da resposta correta (correta: 0-3) deve variar entre as questões
- Todas as opções devem ser plausíveis`;

const PROMPT_AVALIACAO_PROGRESSO = `Você é um especialista em educação e criação de avaliações diagnósticas.

Com base na etapa de um plano de estudos abaixo, gere UMA questão de múltipla escolha para verificar o progresso do aluno nessa etapa, no formato JSON:

ETAPA:
{content}

Retorne EXATAMENTE este JSON (sem explicações adicionais):
{
  "enunciado": "Pergunta clara e objetiva sobre a etapa",
  "opcoes": [
    "Alternativa A",
    "Alternativa B",
    "Alternativa C",
    "Alternativa D"
  ],
  "correta": 2,
  "topico": "Nome do tópico principal",
  "habilidade": "Habilidade avaliada (ex: compreensão, análise, síntese)",
  "dificuldade": "iniciante|intermediario|avancado",
  "explicacao": "Explicação breve da resposta correta"
}

IMPORTANTE:
- A posição da resposta correta (correta: 0-3) deve estar em qualquer posição aleatória
- Todas as opções devem ser plausíveis
- O enunciado deve ser claro e sem ambiguidades`;

export const criarPlanoComDiagnostico = async (req, res) => {
  try {
    const { subject, notes } = req.body;

    if (!subject || typeof subject !== 'string' || subject.trim().length === 0) {
      return res.status(400).json({
        erro: 'subject é obrigatório e deve ser uma string não-vazia'
      });
    }

    const prompt = PROMPT_PLANO_E_DIAGNOSTICO
      .replace('{subject}', subject)
      .replace('{notes}', notes || 'sem anotações');

    let planoData;
    let questoes;
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_KEY });
      const result = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt
      });
      const responseText = result.text;

      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('Não foi possível extrair JSON válido da resposta');
      }

      planoData = JSON.parse(jsonMatch[0]);

      if (
        !planoData.titulo ||
        !planoData.descricao ||
        !planoData.topico ||
        !Array.isArray(planoData.etapas) ||
        planoData.etapas.length === 0 ||
        !Array.isArray(planoData.diagnostico) ||
        planoData.diagnostico.length !== 5
      ) {
        throw new Error('Resposta da IA não contém todos os campos obrigatórios');
      }

      questoes = planoData.diagnostico;
    } catch (iaError) {
      console.warn('[FALLBACK] Falha ao chamar a IA para gerar o plano e diagnóstico, usando mock:', iaError.message);
      const mockData = getMockData(subject);
      planoData = mapMockCronograma(mockData);
      questoes = mapMockQuestoes(mockData, 5);
    }

    const plan = await TrilhaAprendizagem.create({
      titulo: planoData.titulo,
      descricao: planoData.descricao,
      topico: planoData.topico,
      etapas: planoData.etapas
    });

    const diagnosticoCriado = [];
    for (const q of questoes) {
      const avaliacao = await AvaliacaoDiagnostica.create({
        enunciado: q.enunciado,
        opcoes: q.opcoes,
        correta: q.correta,
        topico: q.topico,
        habilidade: q.habilidade,
        dificuldade: q.dificuldade,
        explicacao: q.explicacao || null,
        trilhaAprendizagemId: plan.id,
        tipo: 'diagnostica'
      });
      diagnosticoCriado.push(avaliacao.toJSON());
    }

    return res.status(201).json({
      mensagem: 'Plano e diagnóstico gerados com sucesso',
      plan: plan.toJSON(),
      diagnostico: diagnosticoCriado.map((a) => ({
        id: a.id,
        enunciado: a.enunciado,
        opcoes: a.opcoes,
        topico: a.topico,
        dificuldade: a.dificuldade
      }))
    });
  } catch (error) {
    console.error('Erro ao criar plano com diagnóstico:', error);
    return res.status(400).json({
      erro: 'Erro ao criar plano com diagnóstico',
      detalhes: error.message
    });
  }
};

export const submitDiagnosticoDoPlano = async (req, res) => {
  try {
    const { id } = req.params;
    const { respostas } = req.body;

    const plan = await TrilhaAprendizagem.findByPk(id);

    if (!plan) {
      return res.status(404).json({
        erro: `Plano com id ${id} não encontrado`
      });
    }

    if (plan.diagnosticoRespondido) {
      return res.status(409).json({
        erro: 'Diagnóstico deste plano já foi respondido'
      });
    }

    if (!Array.isArray(respostas) || respostas.length === 0) {
      return res.status(400).json({
        erro: 'respostas deve ser um array, ex: [{ "avaliacaoId": 1, "resposta": "a" }]'
      });
    }

    const resultados = [];

    for (const r of respostas) {
      const { avaliacaoId, resposta } = r;
      const indice = typeof resposta === 'number'
        ? resposta
        : LETRA_PARA_INDICE[String(resposta).toLowerCase()];

      if (!avaliacaoId || indice === undefined) {
        return res.status(400).json({
          erro: 'Cada resposta deve ter avaliacaoId e resposta (letras a-d ou números 0-3)'
        });
      }

      const avaliacao = await AvaliacaoDiagnostica.findByPk(avaliacaoId);

      if (!avaliacao || avaliacao.trilhaAprendizagemId !== plan.id || avaliacao.tipo !== 'diagnostica') {
        return res.status(400).json({
          erro: `Avaliação com id ${avaliacaoId} não pertence ao diagnóstico deste plano`
        });
      }

      avaliacao.resposta = indice;
      await avaliacao.save();

      resultados.push({
        avaliacaoId,
        topico: avaliacao.topico,
        habilidade: avaliacao.habilidade,
        acertou: indice === avaliacao.correta,
        respostaCorreta: avaliacao.opcoes[avaliacao.correta],
        explicacao: avaliacao.explicacao
      });
    }

    const acertos = resultados.filter(r => r.acertou).length;
    const total = resultados.length;
    const percentual = Math.round((acertos / total) * 100);

    let nivel;
    if (percentual >= 80) {
      nivel = 'avancado';
    } else if (percentual >= 50) {
      nivel = 'intermediario';
    } else {
      nivel = 'iniciante';
    }

    const topicosParaReforcar = resultados.filter(r => !r.acertou).map(r => `${r.topico} (${r.habilidade})`);
    const recomendacao = topicosParaReforcar.length > 0
      ? `Seu desempenho foi ${percentual}% (nível ${nivel}). Recomendamos focar em: ${topicosParaReforcar.join(', ')}.`
      : `Seu desempenho foi ${percentual}% (nível ${nivel}). Parabéns, você acertou todas as questões!`;

    const resultado = { acertos, total, percentual, nivel, recomendacao };

    plan.diagnosticoRespondido = true;
    plan.diagnosticoResultado = resultado;
    await plan.save();

    return res.status(201).json({
      mensagem: 'Diagnóstico avaliado com sucesso',
      resultado: { ...resultado, detalhes: resultados }
    });
  } catch (error) {
    console.error('Erro ao submeter diagnóstico do plano:', error);
    return res.status(400).json({
      erro: 'Erro ao submeter diagnóstico do plano',
      detalhes: error.message
    });
  }
};

export const gerarAvaliacaoProgresso = async (req, res) => {
  try {
    const { id } = req.params;
    const { etapaOrdem } = req.body;

    const plan = await TrilhaAprendizagem.findByPk(id);

    if (!plan) {
      return res.status(404).json({
        erro: `Plano com id ${id} não encontrado`
      });
    }

    const etapa = plan.etapas.find((e) => e.ordem === etapaOrdem);

    if (!etapa) {
      return res.status(400).json({
        erro: `Etapa com ordem ${etapaOrdem} não encontrada neste plano`
      });
    }

    const content = `Título: ${etapa.titulo}\nDescrição: ${etapa.descricao}\nHabilidade: ${etapa.habilidade}`;
    const prompt = PROMPT_AVALIACAO_PROGRESSO.replace('{content}', content);

    let questaoData;
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_KEY });
      const result = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt
      });
      const responseText = result.text;

      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('Não foi possível extrair JSON válido da resposta');
      }

      questaoData = JSON.parse(jsonMatch[0]);

      if (!questaoData.enunciado || !Array.isArray(questaoData.opcoes) ||
          questaoData.opcoes.length !== 4 ||
          typeof questaoData.correta !== 'number' ||
          !questaoData.topico || !questaoData.habilidade || !questaoData.dificuldade) {
        throw new Error('Resposta da IA não contém todos os campos obrigatórios');
      }
    } catch (iaError) {
      console.warn('[FALLBACK] Falha ao chamar a IA para gerar avaliação de progresso, usando mock:', iaError.message);
      const mockData = getMockData(plan.topico);
      questaoData = mapMockQuestoes(mockData, 1)[0];
    }

    const avaliacao = await AvaliacaoDiagnostica.create({
      enunciado: questaoData.enunciado,
      opcoes: questaoData.opcoes,
      correta: questaoData.correta,
      topico: questaoData.topico,
      habilidade: questaoData.habilidade,
      dificuldade: questaoData.dificuldade,
      explicacao: questaoData.explicacao || null,
      trilhaAprendizagemId: plan.id,
      tipo: 'progresso',
      etapaOrdem
    });

    return res.status(201).json({
      mensagem: 'Avaliação de progresso gerada com sucesso',
      planId: plan.id,
      etapaOrdem,
      avaliacao: avaliacao.toJSON()
    });
  } catch (error) {
    console.error('Erro ao gerar avaliação de progresso:', error);
    return res.status(400).json({
      erro: 'Erro ao gerar avaliação de progresso',
      detalhes: error.message
    });
  }
};

export const listarPlanos = async (req, res) => {
  try {
    const plans = await TrilhaAprendizagem.findAll({
      order: [['createdAt', 'DESC']]
    });

    return res.status(200).json({
      plans: plans.map((p) => p.toJSON())
    });
  } catch (error) {
    console.error('Erro ao listar planos:', error);
    return res.status(400).json({
      erro: 'Erro ao listar planos',
      detalhes: error.message
    });
  }
};

export const obterPlanoPorId = async (req, res) => {
  try {
    const { id } = req.params;

    const plan = await TrilhaAprendizagem.findByPk(id);

    if (!plan) {
      return res.status(404).json({
        erro: `Plano com id ${id} não encontrado`
      });
    }

    const diagnostico = await AvaliacaoDiagnostica.findAll({
      where: { trilhaAprendizagemId: plan.id, tipo: 'diagnostica' },
      order: [['id', 'ASC']]
    });

    const historicoProgresso = await AvaliacaoDiagnostica.findAll({
      where: { trilhaAprendizagemId: plan.id, tipo: 'progresso' },
      order: [['createdAt', 'ASC']]
    });

    const totalEtapas = plan.etapas.length;
    const etapasComProgresso = new Set(historicoProgresso.map((a) => a.etapaOrdem)).size;
    const percentualConcluido = totalEtapas > 0
      ? Math.round((etapasComProgresso / totalEtapas) * 100)
      : 0;

    const evolucao = {
      totalEtapas,
      etapasComProgresso,
      percentualConcluido,
      nivelDiagnostico: plan.diagnosticoResultado ? plan.diagnosticoResultado.nivel : null
    };

    return res.status(200).json({
      plan: plan.toJSON(),
      diagnostico: diagnostico.map((a) => a.toJSON()),
      historicoProgresso: historicoProgresso.map((a) => a.toJSON()),
      evolucao
    });
  } catch (error) {
    console.error('Erro ao obter plano:', error);
    return res.status(400).json({
      erro: 'Erro ao obter plano',
      detalhes: error.message
    });
  }
};
