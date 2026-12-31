import { Router } from 'express';
import * as productController from '../controllers/productController.js';
import { authenticateToken, authorizeRoles } from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticateToken);

router.get('/', productController.getProducts);
router.get('/:id', productController.getProduct);
router.post('/', authorizeRoles('Admin'), productController.createProduct);
router.put('/:id', authorizeRoles('Admin'), productController.updateProduct);
router.delete('/:id', authorizeRoles('Admin'), productController.deleteProduct);

export default router;
