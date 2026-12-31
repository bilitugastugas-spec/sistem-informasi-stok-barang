import { Router } from 'express';
import * as categoryController from '../controllers/categoryController.js';
import { authenticateToken, authorizeRoles } from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticateToken);

router.get('/', categoryController.getCategories);
router.get('/:id', categoryController.getCategory);
router.post('/', authorizeRoles('Admin'), categoryController.createCategory);
router.put('/:id', authorizeRoles('Admin'), categoryController.updateCategory);
router.delete('/:id', authorizeRoles('Admin'), categoryController.deleteCategory);

export default router;
