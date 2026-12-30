import { Router } from 'express';
import * as auth from '../controllers/authController';
import { validate } from '../middleware/validate';
import { requireAuth } from '../middleware/requireAuth';
import { loginLimiter } from '../middleware/rateLimit';
import { loginSchema, registerSchema } from '../schemas';

export const authRouter = Router();

authRouter.post('/register', validate({ body: registerSchema }), auth.register);
authRouter.post('/login', loginLimiter, validate({ body: loginSchema }), auth.login);
authRouter.post('/logout', requireAuth, auth.logout);
authRouter.get('/me', requireAuth, auth.me);
