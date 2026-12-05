import { Router } from 'express';
import { createCategory, deleteCategory, listCategories, listTasksByCategory, updateCategory } from '../controllers/categoryController.js';
import { validateObjectId } from '../middleware/validateObjectId.js';

const router = Router();

router.get('/', listCategories);
router.post('/', createCategory);
router.patch('/:categoryId', validateObjectId('categoryId'), updateCategory);
router.delete('/:categoryId', validateObjectId('categoryId'), deleteCategory);
router.get('/:categoryId/tasks', validateObjectId('categoryId'), listTasksByCategory);

export default router;
