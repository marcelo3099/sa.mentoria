import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const mocksDir = path.join(__dirname, '../../mocks');

const LETRA_PARA_INDICE = { A: 0, B: 1, C: 2, D: 3 };

function loadMockFile(filename) {
  const filePath = path.join(mocksDir, filename);
  const raw = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(raw);
}

export function getMockData(subject = '') {
  const isTypeScript = /typescript|\bts\b/i.test(subject);
  return isTypeScript ? loadMockFile('mockTSBack.json') : loadMockFile('mockJSBack.json');
}

export function mapMockQuestoes(mockData, count = 3) {
  return mockData.diagnosticAssessment.questoes.slice(0, count).map((q) => {
    const opcoes = q.alternativas.map((alt) => alt.replace(/^[A-D]\)\s*/, ''));
    const correta = LETRA_PARA_INDICE[q.respostaCorreta];

    return {
      enunciado: q.enunciado,
      opcoes,
      correta,
      topico: mockData.targetSubject,
      habilidade: 'Compreensão',
      dificuldade: 'intermediario',
      explicacao: q.explicacao
    };
  });
}

export function mapMockCronograma(mockData) {
  const etapas = mockData.studyPlan.cronograma.map((etapa, index) => ({
    ordem: index + 1,
    titulo: etapa.titulo,
    descricao: etapa.conteudos.join('; '),
    habilidade: 'Estudo',
    tempoEstimado: etapa.tempoEstimado
  }));

  return {
    titulo: `Plano de Estudos: ${mockData.targetSubject}`,
    descricao: `Trilha completa para o assunto "${mockData.targetSubject}", do nível iniciante ao avançado.`,
    topico: mockData.targetSubject,
    etapas
  };
}
