import { Router } from 'express';
import {
  criarPlanoComDiagnostico,
  listarPlanos,
  obterPlanoPorId,
  submitDiagnosticoDoPlano,
  gerarAvaliacaoProgresso
} from '../controllers/PlanController.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';

const router = Router();

// Criar plano de estudos junto com a avaliação diagnóstica (5 questões)
router.post('/', authMiddleware, criarPlanoComDiagnostico);

// Listar todos os planos de estudos
router.get('/', authMiddleware, listarPlanos);

// Obter um plano específico, com diagnóstico e histórico de progresso
router.get('/:id', authMiddleware, obterPlanoPorId);

// Submeter respostas do diagnóstico deste plano
router.post('/:id/diagnostic/submit', authMiddleware, submitDiagnosticoDoPlano);

// Gerar avaliação de progresso de uma etapa específica do plano
router.post('/:id/progresso', authMiddleware, gerarAvaliacaoProgresso);

export default router;
