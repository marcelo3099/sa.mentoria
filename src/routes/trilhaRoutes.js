import { Router } from 'express';
import {
  gerarTrilhaPelaIA,
  obterTrilhaPorId,
  listarTrilhas,
  atualizarTrilha,
  deletarTrilha
} from '../controllers/TrilhaAprendizagemController.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';

const router = Router();

// Gerar nova trilha pela IA
router.post('/gerar', authMiddleware, gerarTrilhaPelaIA);

// Obter trilha por ID
router.get('/:id', authMiddleware, obterTrilhaPorId);

// Listar todas as trilhas (com filtro opcional por tópico)
router.get('/', authMiddleware, listarTrilhas);

// Atualizar trilha
router.put('/:id', authMiddleware, atualizarTrilha);

// Deletar trilha
router.delete('/:id', authMiddleware, deletarTrilha);

export default router;
