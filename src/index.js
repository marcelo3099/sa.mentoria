import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.join(__dirname, '..', '.env');

dotenv.config({ path: envPath });
console.log('[STARTUP] Carregando .env de:', envPath);

import express from 'express';
import cors from 'cors';
import sequelize from './config/sequelize.js';
import authRoutes from './routes/authRoutes.js';
import avaliacaoRoutes from './routes/avaliacaoRoutes.js';
import trilhaRoutes from './routes/trilhaRoutes.js';
import diagnosticaRoutes from './routes/diagnosticaRoutes.js';
import planRoutes from './routes/planRoutes.js';
import gerarAvaliacaoRoutes from './routes/gerarAvaliacaoRoutes.js';
import {
  helmetMiddleware,
  globalLimiter,
  authLimiter,
  getDataLimiter
} from './middlewares/securityMiddleware.js';

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares de Segurança
app.use(helmetMiddleware);
app.use(globalLimiter);

// CORS - Configuração flexível para desenvolvimento
const corsOptions = {
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true,
  optionsSuccessStatus: 200,
};
app.use(cors(corsOptions));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Servir arquivos estáticos (HTML, CSS, JS)
app.use(express.static(path.join(__dirname, '../public')));

// Rotas de autenticação com rate limiting
app.use('/api/auth', authLimiter, authRoutes);

// Rotas de avaliação diagnóstica
app.use('/api/avaliacoes', avaliacaoRoutes);

// Rotas de trilha de aprendizagem
app.use('/api/trilhas', trilhaRoutes);

// Rotas de geração de diagnósticas por assunto/anotações
app.use('/api/diagnosticas', diagnosticaRoutes);

// Rotas de plano de estudos (obter, gerar plano e avaliação de progresso)
app.use('/api/plans', planRoutes);

// Rota de geração de avaliação (controller enviado em aula)
app.use('/api/gerar-avaliacao', gerarAvaliacaoRoutes);

// Rota raiz
app.get('/', (req, res) => {
  res.json({
    message: 'API Mentoria SA - Backend Authentication',
    version: '1.0.0',
    database: 'SQLite',
    security: {
      helmet: 'ativo',
      cors: 'ativo',
      rateLimit: 'ativo',
    },
    endpoints: {
      auth: {
        register: 'POST /api/auth/register',
        login: 'POST /api/auth/login',
        profile: 'GET /api/auth/profile (requer token)',
        users: 'GET /api/auth/users (requer token)',
      },
      avaliacoes: {
        gerar: 'POST /api/avaliacoes/gerar (requer token)',
        listar: 'GET /api/avaliacoes (requer token)',
        obter: 'GET /api/avaliacoes/:id (requer token)',
        atualizar: 'PUT /api/avaliacoes/:id (requer token)',
        deletar: 'DELETE /api/avaliacoes/:id (requer token)',
        verificar: 'POST /api/avaliacoes/verificar-resposta (requer token)',
      },
      trilhas: {
        gerar: 'POST /api/trilhas/gerar (requer token)',
        listar: 'GET /api/trilhas (requer token)',
        obter: 'GET /api/trilhas/:id (requer token)',
        atualizar: 'PUT /api/trilhas/:id (requer token)',
        deletar: 'DELETE /api/trilhas/:id (requer token)',
      },
      diagnosticas: {
        gerar: 'POST /api/diagnosticas (requer token) - body: { subject, notes }',
      },
      plans: {
        criar: 'POST /api/plans (requer token) - body: { subject, notes } - gera plano + 5 questões de diagnóstico',
        listar: 'GET /api/plans (requer token)',
        obter: 'GET /api/plans/:id (requer token) - retorna plano, diagnóstico, histórico de progresso e evolução',
        submeterDiagnostico: 'POST /api/plans/:id/diagnostic/submit (requer token) - body: { respostas: [{ avaliacaoId, resposta }] }',
        gerarAvaliacaoProgresso: 'POST /api/plans/:id/progresso (requer token) - body: { etapaOrdem }',
      }
    },
  });
});

// Rota 404
app.use((req, res) => {
  res.status(404).json({
    erro: 'Rota não encontrada',
  });
});

// Middleware de erro global
app.use((err, req, res, next) => {
  console.error('Erro:', err);

  if (err.status === 429) {
    return res.status(429).json({
      erro: 'Muitas requisições, tente novamente mais tarde',
    });
  }

  res.status(400).json({
    erro: 'Erro interno do servidor',
    detalhes: err.message
  });
});

// Inicializar banco de dados e servidor
async function startServer() {
  try {
    await sequelize.authenticate();
    console.log('✓ Banco de dados conectado com sucesso');

    await sequelize.sync({ alter: true });
    console.log('✓ Tabelas sincronizadas');

    app.listen(PORT, () => {
      console.log(`\n🚀 Servidor rodando em http://localhost:${PORT}`);
      console.log(`\nSegurança:`);
      console.log(`  ✓ Helmet (headers de segurança)`);
      console.log(`  ✓ CORS (controle de origem)`);
      console.log(`  ✓ Rate Limiting (proteção contra abuso)`);
      console.log(`\nEndpoints:`);
      console.log(`  📝 POST /api/auth/register`);
      console.log(`  🔑 POST /api/auth/login`);
      console.log(`  👤 GET /api/auth/profile (requer token)`);
      console.log(`  👥 GET /api/auth/users (requer token)`);
      console.log(`\n📊 Banco de dados: mentoria.db\n`);
    });
  } catch (error) {
    console.error('Erro ao iniciar servidor:', error);
    process.exit(1);
  }
}

startServer();
