import { Router } from 'express';
import { gerar } from '../controllers/GerarAvaliacaoController.js';

const router = Router();

router.post('/', gerar);

export default router;
