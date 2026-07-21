import { Router } from 'express';
import { register, login, getProfile, getAllUsers } from '../controllers/AuthController.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.get('/profile', authMiddleware, getProfile);
router.get('/users', authMiddleware, getAllUsers);

export default router;
