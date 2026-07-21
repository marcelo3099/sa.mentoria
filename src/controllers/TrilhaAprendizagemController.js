import { GoogleGenAI } from '@google/genai';
import TrilhaAprendizagem from '../models/TrilhaAprendizagem.js';

const PROMPT_TRILHA = `Você é um especialista em educação e design instrucional.

Com base no seguinte conteúdo/tópico, gere uma trilha de aprendizagem progressiva no formato JSON:

CONTEÚDO:
{content}

Retorne EXATAMENTE este JSON (sem explicações adicionais):
{
  "titulo": "Título objetivo da trilha",
  "descricao": "Descrição geral do que o aluno vai aprender",
  "topico": "Nome do tópico principal",
  "etapas": [
    {
      "ordem": 1,
      "titulo": "Título da etapa",
      "descricao": "O que será estudado nessa etapa e por quê",
      "habilidade": "Habilidade desenvolvida (ex: compreensão, análise, síntese)"
    }
  ]
}

IMPORTANTE:
- Gere entre 3 e 6 etapas
- As etapas devem progredir do nível iniciante ao avançado
- Cada etapa deve ser clara, objetiva e construir sobre a anterior
- "ordem" deve ser sequencial começando em 1`;

export const gerarTrilhaPelaIA = async (req, res) => {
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

    const prompt = PROMPT_TRILHA.replace('{content}', content);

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

    const trilhaData = JSON.parse(jsonMatch[0]);

    if (
      !trilhaData.titulo ||
      !trilhaData.descricao ||
      !trilhaData.topico ||
      !Array.isArray(trilhaData.etapas) ||
      trilhaData.etapas.length === 0
    ) {
      throw new Error('Resposta da IA não contém todos os campos obrigatórios');
    }

    const trilha = await TrilhaAprendizagem.create({
      titulo: trilhaData.titulo,
      descricao: trilhaData.descricao,
      topico: trilhaData.topico,
      etapas: trilhaData.etapas
    });

    return res.status(201).json({
      mensagem: 'Trilha de aprendizagem gerada com sucesso',
      trilha: trilha.toJSON()
    });
  } catch (error) {
    console.error('Erro ao gerar trilha:', error);
    return res.status(400).json({
      erro: 'Erro ao gerar trilha de aprendizagem',
      detalhes: error.message
    });
  }
};

export const obterTrilhaPorId = async (req, res) => {
  try {
    const { id } = req.params;

    const trilha = await TrilhaAprendizagem.findByPk(id);

    if (!trilha) {
      return res.status(404).json({
        erro: 'Trilha não encontrada'
      });
    }

    return res.status(200).json({
      trilha: trilha.toJSON()
    });
  } catch (error) {
    console.error('Erro ao obter trilha:', error);
    return res.status(400).json({
      erro: 'Erro ao obter trilha',
      detalhes: error.message
    });
  }
};

export const listarTrilhas = async (req, res) => {
  try {
    const { topico, page = 1, limit = 10 } = req.query;

    const where = {};
    if (topico) where.topico = topico;

    const offset = (page - 1) * limit;

    const { count, rows } = await TrilhaAprendizagem.findAndCountAll({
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
      trilhas: rows.map(t => t.toJSON())
    });
  } catch (error) {
    console.error('Erro ao listar trilhas:', error);
    return res.status(400).json({
      erro: 'Erro ao listar trilhas',
      detalhes: error.message
    });
  }
};

export const atualizarTrilha = async (req, res) => {
  try {
    const { id } = req.params;
    const { titulo, descricao, topico, etapas } = req.body;

    const trilha = await TrilhaAprendizagem.findByPk(id);

    if (!trilha) {
      return res.status(404).json({
        erro: 'Trilha não encontrada'
      });
    }

    if (titulo) trilha.titulo = titulo;
    if (descricao) trilha.descricao = descricao;
    if (topico) trilha.topico = topico;
    if (etapas) trilha.etapas = etapas;

    await trilha.save();

    return res.status(200).json({
      mensagem: 'Trilha atualizada com sucesso',
      trilha: trilha.toJSON()
    });
  } catch (error) {
    console.error('Erro ao atualizar trilha:', error);
    return res.status(400).json({
      erro: 'Erro ao atualizar trilha',
      detalhes: error.message
    });
  }
};

export const deletarTrilha = async (req, res) => {
  try {
    const { id } = req.params;

    const trilha = await TrilhaAprendizagem.findByPk(id);

    if (!trilha) {
      return res.status(404).json({
        erro: 'Trilha não encontrada'
      });
    }

    await trilha.destroy();

    return res.status(200).json({
      mensagem: 'Trilha deletada com sucesso'
    });
  } catch (error) {
    console.error('Erro ao deletar trilha:', error);
    return res.status(400).json({
      erro: 'Erro ao deletar trilha',
      detalhes: error.message
    });
  }
};
