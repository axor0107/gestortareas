import { Router } from 'express';
import { completeTask, createTask, deleteTask, listTasks, updateTask } from '../controllers/taskController.js';
import { validateObjectId } from '../middleware/validateObjectId.js';

const router = Router();

router.get('/', listTasks);
router.get('/pending', (req, res, next) => {
  req.statusOverride = 'pendiente';
  next();
}, listTasks);
router.get('/completed', (req, res, next) => {
  req.statusOverride = 'listo';
  next();
}, listTasks);
router.post('/', createTask);
router.patch('/:id', validateObjectId(), updateTask);
router.patch('/:id/complete', validateObjectId(), completeTask);
router.post('/:id/complete', validateObjectId(), completeTask);
router.delete('/:id', validateObjectId(), deleteTask);

export default router;
