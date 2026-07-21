import { Router } from 'express';
import {
  gerarAvaliacaoPelaIA,
  obterAvaliacaoPorId,
  listarAvaliacoes,
  atualizarAvaliacao,
  deletarAvaliacao,
  verificarResposta
} from '../controllers/AvaliacaoDiagnosticaController.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';

const router = Router();

// Gerar nova avaliação pela IA
router.post('/gerar', authMiddleware, gerarAvaliacaoPelaIA);

// Obter avaliação por ID
router.get('/:id', authMiddleware, obterAvaliacaoPorId);

// Listar todas as avaliações (com filtros opcionais)
router.get('/', authMiddleware, listarAvaliacoes);

// Atualizar avaliação
router.put('/:id', authMiddleware, atualizarAvaliacao);

// Deletar avaliação
router.delete('/:id', authMiddleware, deletarAvaliacao);

// Verificar resposta selecionada
router.post('/verificar-resposta', authMiddleware, verificarResposta);

export default router;
