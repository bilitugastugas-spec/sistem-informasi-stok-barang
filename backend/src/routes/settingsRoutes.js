import { Router } from 'express';
import * as settingsController from '../controllers/settingsController.js';
import { authenticateToken, authorizeRoles } from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticateToken);

router.get('/', settingsController.getSettings);
router.put('/', authorizeRoles('Admin'), settingsController.updateSettings);

export default router;
