import { Router } from 'express';
import * as dashboard from '../controllers/dashboardController';
import { requireAuth } from '../middleware/requireAuth';

export const dashboardRouter = Router();
dashboardRouter.use(requireAuth);

dashboardRouter.get('/summary', dashboard.summary);
dashboardRouter.get('/monthly', dashboard.monthly);
