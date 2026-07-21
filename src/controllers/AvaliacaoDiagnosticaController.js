import { GoogleGenAI } from '@google/genai';
import AvaliacaoDiagnostica from '../models/AvaliacaoDiagnostica.js';
import { getMockData, mapMockQuestoes } from '../services/mockFallback.js';

const PROMPT_AVALIACAO = `Você é um especialista em educação e criação de avaliações diagnósticas.

Com base no seguinte conteúdo, gere UMA questão de múltipla escolha no formato JSON:

CONTEÚDO:
{content}

Retorne EXATAMENTE este JSON (sem explicações adicionais):
{
  "enunciado": "Pergunta clara e objetiva sobre o conteúdo",
  "opcoes": [
    "Alternativa A (incorreta)",
    "Alternativa B (incorreta)",
    "Alternativa C (correta)",
    "Alternativa D (incorreta)"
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
- O enunciado deve ser claro e sem ambiguidades
- A explicação deve ajudar no aprendizado`;

const PROMPT_DIAGNOSTICA_MULTIPLA = `Você é um especialista em educação e criação de avaliações diagnósticas.

Com base no assunto e nas anotações do aluno abaixo, gere EXATAMENTE 3 questões de múltipla escolha, cada uma cobrindo um aspecto diferente do conteúdo, no formato JSON:

CONTEÚDO:
{content}

Retorne EXATAMENTE este JSON (um array com 3 objetos, sem explicações adicionais):
[
  {
    "enunciado": "Pergunta clara e objetiva sobre o conteúdo",
    "opcoes": ["Alternativa A", "Alternativa B", "Alternativa C", "Alternativa D"],
    "correta": 2,
    "topico": "Nome do tópico principal",
    "habilidade": "Habilidade avaliada (ex: compreensão, análise, síntese)",
    "dificuldade": "iniciante|intermediario|avancado",
    "explicacao": "Explicação breve da resposta correta"
  }
]

IMPORTANTE:
- Gere exatamente 3 questões
- A posição da resposta correta (correta: 0-3) deve variar entre as questões
- Todas as opções devem ser plausíveis
- Cada questão deve avaliar um aspecto diferente do conteúdo`;

export const gerarDiagnosticaPorAssunto = async (req, res) => {
  try {
    const { subject, notes } = req.body;

    if (!subject || typeof subject !== 'string' || subject.trim().length === 0) {
      return res.status(400).json({
        erro: 'subject é obrigatório e deve ser uma string não-vazia'
      });
    }

    if (!notes || typeof notes !== 'string' || notes.trim().length === 0) {
      return res.status(400).json({
        erro: 'notes é obrigatório e deve ser uma string não-vazia'
      });
    }

    const content = `Assunto: ${subject}\n\nAnotações do aluno:\n${notes}`;
    const prompt = PROMPT_DIAGNOSTICA_MULTIPLA.replace('{content}', content);

    let questoes;
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_KEY });
      const result = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt
      });
      const responseText = result.text;

      const jsonMatch = responseText.match(/\[[\s\S]*\]/);
      if (!jsonMatch) {
        throw new Error('Não foi possível extrair JSON válido da resposta');
      }

      questoes = JSON.parse(jsonMatch[0]);

      if (!Array.isArray(questoes) || questoes.length !== 3) {
        throw new Error('A IA deve retornar exatamente 3 questões');
      }
    } catch (iaError) {
      console.warn('[FALLBACK] Falha ao chamar a IA para gerar diagnóstica, usando mock:', iaError.message);
      const mockData = getMockData(subject);
      questoes = mapMockQuestoes(mockData, 3);
    }

    const avaliacoesCriadas = [];
    for (const q of questoes) {
      if (!q.enunciado || !Array.isArray(q.opcoes) || q.opcoes.length !== 4 ||
          typeof q.correta !== 'number' || !q.topico || !q.habilidade || !q.dificuldade) {
        throw new Error('Uma das questões retornadas pela IA está incompleta');
      }

      const avaliacao = await AvaliacaoDiagnostica.create({
        enunciado: q.enunciado,
        opcoes: q.opcoes,
        correta: q.correta,
        topico: q.topico,
        habilidade: q.habilidade,
        dificuldade: q.dificuldade,
        explicacao: q.explicacao || null
      });

      avaliacoesCriadas.push(avaliacao.toJSON());
    }

    return res.status(201).json({
      mensagem: 'Diagnóstica gerada com sucesso',
      questoes: avaliacoesCriadas.map((a, index) => ({
        numero: index + 1,
        id: a.id,
        enunciado: a.enunciado,
        opcoes: a.opcoes,
        topico: a.topico,
        dificuldade: a.dificuldade
      }))
    });
  } catch (error) {
    console.error('Erro ao gerar diagnóstica:', error);
    return res.status(400).json({
      erro: 'Erro ao gerar diagnóstica',
      detalhes: error.message
    });
  }
};

export const gerarAvaliacaoPelaIA = async (req, res) => {
  try {
    const { content } = req.body;

    if (!content || typeof content !== 'string' || content.trim().length === 0) {
      return res.status(400).json({
        erro: 'Content é obrigatório e deve ser uma string não-vazia'
      });
    }

    if (content.length < 50) {
      return res.status(400).json({
        erro: 'O conteúdo deve ter pelo menos 50 caracteres'
      });
    }

    const prompt = PROMPT_AVALIACAO.replace('{content}', content);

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

    const avaliacaoData = JSON.parse(jsonMatch[0]);

    if (!avaliacaoData.enunciado || !Array.isArray(avaliacaoData.opcoes) ||
        avaliacaoData.opcoes.length !== 4 ||
        typeof avaliacaoData.correta !== 'number' ||
        !avaliacaoData.topico || !avaliacaoData.habilidade || !avaliacaoData.dificuldade) {
      throw new Error('Resposta da IA não contém todos os campos obrigatórios');
    }

    const avaliacao = await AvaliacaoDiagnostica.create({
      enunciado: avaliacaoData.enunciado,
      opcoes: avaliacaoData.opcoes,
      correta: avaliacaoData.correta,
      topico: avaliacaoData.topico,
      habilidade: avaliacaoData.habilidade,
      dificuldade: avaliacaoData.dificuldade,
      explicacao: avaliacaoData.explicacao || null
    });

    return res.status(201).json({
      mensagem: 'Avaliação diagnóstica gerada com sucesso',
      avaliacao: avaliacao.toJSON()
    });
  } catch (error) {
    console.error('Erro ao gerar avaliação:', error);
    return res.status(400).json({
      erro: 'Erro ao gerar avaliação diagnóstica',
      detalhes: error.message
    });
  }
};

export const obterAvaliacaoPorId = async (req, res) => {
  try {
    const { id } = req.params;

    const avaliacao = await AvaliacaoDiagnostica.findByPk(id);

    if (!avaliacao) {
      return res.status(404).json({
        erro: 'Avaliação não encontrada'
      });
    }

    return res.status(200).json({
      avaliacao: avaliacao.toJSON()
    });
  } catch (error) {
    console.error('Erro ao obter avaliação:', error);
    return res.status(400).json({
      erro: 'Erro ao obter avaliação',
      detalhes: error.message
    });
  }
};

export const listarAvaliacoes = async (req, res) => {
  try {
    const { topico, dificuldade, page = 1, limit = 10 } = req.query;

    const where = {};
    if (topico) where.topico = topico;
    if (dificuldade) where.dificuldade = dificuldade;

    const offset = (page - 1) * limit;

    const { count, rows } = await AvaliacaoDiagnostica.findAndCountAll({
      where,
      offset: parseInt(offset),
      limit: parseInt(limit),
      order: [['createdAt', 'DESC']]
    });

    return res.status(200).json({
      count: rows.length,
      total: count,
      page: parseInt(page),
      pages: Math.ceil(count / limit),
      avaliacoes: rows.map(a => a.toJSON())
    });
  } catch (error) {
    console.error('Erro ao listar avaliações:', error);
    return res.status(400).json({
      erro: 'Erro ao listar avaliações',
      detalhes: error.message
    });
  }
};

export const deletarAvaliacao = async (req, res) => {
  try {
    const { id } = req.params;

    const avaliacao = await AvaliacaoDiagnostica.findByPk(id);

    if (!avaliacao) {
      return res.status(404).json({
        erro: 'Avaliação não encontrada'
      });
    }

    await avaliacao.destroy();

    return res.status(200).json({
      mensagem: 'Avaliação deletada com sucesso'
    });
  } catch (error) {
    console.error('Erro ao deletar avaliação:', error);
    return res.status(400).json({
      erro: 'Erro ao deletar avaliação',
      detalhes: error.message
    });
  }
};

export const atualizarAvaliacao = async (req, res) => {
  try {
    const { id } = req.params;
    const { enunciado, opcoes, correta, topico, habilidade, dificuldade, explicacao } = req.body;

    const avaliacao = await AvaliacaoDiagnostica.findByPk(id);

    if (!avaliacao) {
      return res.status(404).json({
        erro: 'Avaliação não encontrada'
      });
    }

    if (enunciado) avaliacao.enunciado = enunciado;
    if (opcoes) avaliacao.opcoes = opcoes;
    if (typeof correta === 'number') avaliacao.correta = correta;
    if (topico) avaliacao.topico = topico;
    if (habilidade) avaliacao.habilidade = habilidade;
    if (dificuldade) avaliacao.dificuldade = dificuldade;
    if (explicacao) avaliacao.explicacao = explicacao;

    await avaliacao.save();

    return res.status(200).json({
      mensagem: 'Avaliação atualizada com sucesso',
      avaliacao: avaliacao.toJSON()
    });
  } catch (error) {
    console.error('Erro ao atualizar avaliação:', error);
    return res.status(400).json({
      erro: 'Erro ao atualizar avaliação',
      detalhes: error.message
    });
  }
};

export const verificarResposta = async (req, res) => {
  try {
    const { id, respostaSelecionada } = req.body;

    if (typeof id !== 'number' || typeof respostaSelecionada !== 'number') {
      return res.status(400).json({
        erro: 'ID da avaliação e respostaSelecionada (0-3) são obrigatórios'
      });
    }

    const avaliacao = await AvaliacaoDiagnostica.findByPk(id);

    if (!avaliacao) {
      return res.status(404).json({
        erro: 'Avaliação não encontrada'
      });
    }

    const acertou = respostaSelecionada === avaliacao.correta;

    return res.status(200).json({
      acertou,
      respostaCorreta: avaliacao.correta,
      opcaoCorreta: avaliacao.opcoes[avaliacao.correta],
      explicacao: avaliacao.explicacao,
      mensagem: acertou ? 'Parabéns! Você acertou!' : 'Infelizmente você errou. Veja a explicação.'
    });
  } catch (error) {
    console.error('Erro ao verificar resposta:', error);
    return res.status(400).json({
      erro: 'Erro ao verificar resposta',
      detalhes: error.message
    });
  }
};
