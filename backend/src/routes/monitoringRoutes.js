import { Router } from 'express';
import * as monitoringController from '../controllers/monitoringController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticateToken);

router.get('/stock', monitoringController.getStockMonitoring);

export default router;
