import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

// Helmet - Define HTTP headers de segurança
export const helmetMiddleware = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      connectSrc: ["'self'"],
    },
  },
  hsts: {
    maxAge: 31536000, // 1 ano
    includeSubDomains: true,
    preload: true,
  },
});

// Rate Limit global - 100 requisições por 15 minutos
export const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 100,
  message: { erro: 'Muitas requisições, tente novamente mais tarde' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate Limit para autenticação - 5 tentativas por 15 minutos
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 5,
  skip: (req) => req.method !== 'POST',
  message: { erro: 'Muitas tentativas de login/registro, tente novamente em 15 minutos' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate Limit para requisições GET - 30 por minuto
export const getDataLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minuto
  max: 30,
  skip: (req) => req.method !== 'GET',
  message: { erro: 'Muitas requisições de leitura, tente novamente mais tarde' },
  standardHeaders: true,
  legacyHeaders: false,
});
