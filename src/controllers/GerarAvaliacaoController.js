import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

export const gerar = async (req, res) => {
  dotenv.config(); // Carrega variáveis do .env
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_KEY });
    const { tipo, dificuldade } = req.body;
    const trilha = {
      "titulo": "Formação JavaScript Avançado e Assíncrono",
      "descricao": "Trilha completa para dominar JavaScript do zero ao avançado, focando em conceitos modernos da linguagem, manipulação do DOM, requisições a APIs e arquitetura de código para o mercado de trabalho.",
      "competencias": [
        "Resolução de problemas lógicos utilizando algoritmos estruturados em JavaScript.",
        "Desenvolvimento de interfaces web dinâmicas e interativas com manipulação eficiente do DOM.",
        "Integração de aplicações web com serviços e APIs externas de forma assíncrona.",
        "Aplicação de boas práticas de programação e padrões de projeto modernos (ES6+)."
      ],
      "habilidades": [
        "Criar e manipular estruturas de dados complexas como arrays e objetos.",
        "Tratar eventos gerados pelo usuário em páginas web.",
        "Consumir APIs REST utilizando Fetch API e Axios.",
        "Gerenciar o fluxo assíncrono de dados com Promises e Async/Await.",
        "Modularizar código javascript para reutilização e manutenção."
      ],
      "topicos": [
        {
          "nome": "Fundamentos da Linguagem",
          "aulas": [
            "Variáveis (let, const) e Escopo",
            "Tipos de Dados e Operadores",
            "Estruturas Condicionais (if, switch)",
            "Laços de Repetição (for, while)"
          ]
        },
        {
          "nome": "JavaScript Moderno (ES6+)",
          "aulas": [
            "Arrow Functions",
            "Desestruturação (Destructuring)",
            "Operadores Rest e Spread",
            "Métodos de Array (map, filter, reduce)"
          ]
        },
        {
          "nome": "Manipulação de DOM",
          "aulas": [
            "Seleção de Elementos",
            "Eventos e Event Listeners",
            "Modificação de Estilos e Classes CSS",
            "Criação Dinâmica de Elementos HTML"
          ]
        },
        {
          "nome": "Programação Assíncrona",
          "aulas": [
            "Event Loop e Callbacks",
            "Trabalhando com Promises",
            "Async e Await",
            "Tratamento de Erros (try/catch)"
          ]
        },
        {
          "nome": "Comunicação com APIs",
          "aulas": [
            "Protocolo HTTP e Métodos (GET, POST)",
            "Requisições com Fetch API",
            "Formato JSON e Parsing de Dados"
          ]
        }
      ]
    };
    const system =
      'Você é um avaliador pedagógico. Gere avaliações em JSON estrito, sem texto fora do JSON. ' +
      'Cada questão deve ter: id (número sequencial), enunciado (text), opcoes (array com 4 alternativas), ' +
      'correta (0-3), topico (string), habilidade (string), difficuldade ("iniciante"|"intermediario"|"avancado"). ' +
      'O JSON raiz deve ter o formato: { "questoes": [...] }.';
    const user = `Gere uma avaliação ${tipo === 'diagnostica' ? 'DIAGNÓSTICA' : 'DE PROGRESSO'} ` +
      `com 2 questões objetivas, dificuldade predominante "${dificuldade}", ` +
      `para a trilha "${trilha.titulo}".\n` +
      `Descrição da trilha: ${trilha.descricao || 'sem descrição'}\n` +
      `Competências: ${JSON.stringify(trilha.competencias || [])}\n` +
      `Tópicos: ${JSON.stringify(trilha.topicos || [])}\n` +
      `Habilidades: ${JSON.stringify(trilha.habilidades || [])}\n` +
      `Distribua as questões entre os tópicos/habilidades. Apenas JSON na resposta.`;

    console.log(user)
    const novaAvaliação = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: system + user

    });
    console.log(novaAvaliação.text)
    res.status(200).json({
      mensagem: 'Avaliação criada com sucesso',
      avaliação: novaAvaliação.text,
    });
  } catch (err) {
    // Em caso de erro (ex: email duplicado), retorna erro 400
    res.status(400).json({
      erro: 'Erro ao criar avaliaçao',
      detalhes: err.message
    });
  }
};
