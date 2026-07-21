import { Router } from 'express';
import { gerarDiagnosticaPorAssunto } from '../controllers/AvaliacaoDiagnosticaController.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';

const router = Router();

// Gerar 3 questões diagnósticas a partir de um assunto e anotações
router.post('/', authMiddleware, gerarDiagnosticaPorAssunto);

export default router;
